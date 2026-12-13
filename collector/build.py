"""파일명: build.py

역할: 정적 사이트 빌드
주요 기능: 공개 허용 목록 복사, 로컬 링크 검증, 예시 JSON과 선수 검색 색인 발행
관련 파일: collector/layout.py, collector/validate.py, config/pages.json, .github/workflows/build-deploy.yml
수정 시 주의사항: 운영 자산 변경 시 ASSETS를 확인하고 문서·설정·참고 파일은 공개 목록에 추가하지 않습니다.
"""

import argparse
from datetime import UTC, datetime
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import shutil
from tempfile import NamedTemporaryFile, TemporaryDirectory
from urllib.parse import unquote, urlsplit

from .layout import page_paths, pages_config, render_layout
from .validate import ROOT, load_validated, read_json

ASSETS = (
    "assets/css/tokens.css",
    "assets/css/reset.css",
    "assets/css/base.css",
    "assets/css/components.css",
    "assets/css/pages/dashboard.css",
    "assets/css/pages/broadcast-output.css",
    "assets/css/pages/broadcast-studio.css",
    "assets/css/pages/catalog.css",
    "assets/css/pages/event-calendar.css",
    "assets/css/pages/news.css",
    "assets/css/pages/match-analysis.css",
    "assets/css/pages/patch.css",
    "assets/js/site.js",
    "assets/js/content.js",
    "assets/js/catalog.js",
    "assets/js/catalog-view.js",
    "assets/js/event-calendar.js",
    "assets/js/event-status.js",
    "assets/js/match-stats.js",
    "assets/js/match-view.js",
    "assets/js/broadcast/content.js",
    "assets/js/broadcast/render.js",
    "assets/js/broadcast/state.js",
    "assets/js/broadcast/studio.js",
    "assets/js/broadcast/presentation.js",
    "assets/js/pages/dashboard.js",
    "assets/js/pages/status.js",
    "assets/js/pages/players.js",
    "assets/js/pages/player.js",
    "assets/js/pages/classes.js",
    "assets/js/pages/events.js",
    "assets/js/pages/news-detail.js",
    "assets/js/pages/news-list.js",
    "assets/js/pages/owners.js",
    "assets/js/pages/owner.js",
    "assets/js/pages/match.js",
    "assets/js/pages/patch-list.js",
    "assets/js/pages/patch.js",
    "assets/vendor/jquery-3.7.1.min.js",
    "assets/vendor/jquery-LICENSE.txt",
    "assets/vendor/PretendardVariable.woff2",
    "assets/vendor/Pretendard-LICENSE.txt",
)

PLAYER_INDEXES = ("data/v1/players-001.json", "data/v1/players-002.json")
OWNER_RECORDS = "data/v1/owner-records.json"
DATA_STATUS = "data/v1/status.json"
INDEX_MAX_BYTES = 500_000


def owner_records(owners, matches):
    public_owners = [
        {key: value for key, value in owner.items() if key not in {"registered", "consented"}}
        for owner in owners if owner["registered"] is True and owner["consented"] is True
    ]
    allowed_keys = {owner["ownerKey"] for owner in public_owners}
    return {
        "schemaVersion": 1,
        "example": True,
        "owners": public_owners,
        "matches": [match for match in matches if match["ownerKey"] in allowed_keys],
    }


def encode_json(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def example_status(players, classes, records):
    counts = {"players": len(players), "classes": len(classes), "owners": len(records["owners"]),
              "matches": len(records["matches"]), "matchDetails": len(records["matches"])}
    return {"schemaVersion": 1, "mode": "example", "source": "example", "validUntil": None,
            "datasets": [{"id": key, "status": "unknown", "count": value, "attemptedAt": None,
                          "succeededAt": None, "nextAt": None, "expiresAt": None} for key, value in counts.items()]}


def player_indexes(players):
    ordered = sorted(players, key=lambda player: player["spid"])
    middle = (len(ordered) + 1) // 2
    indexes = {}
    for name, batch in zip(PLAYER_INDEXES, (ordered[:middle], ordered[middle:]), strict=True):
        encoded = (json.dumps(batch, ensure_ascii=False) + "\n").encode("utf-8")
        if len(encoded) > INDEX_MAX_BYTES:
            raise ValueError(f"Player search index exceeds {INDEX_MAX_BYTES} bytes: {name}")
        indexes[name] = encoded
    return indexes


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []

    def handle_starttag(self, tag, attributes):
        values = dict(attributes)
        if "id" in values:
            self.ids.add(values["id"])
        for key in ("href", "src", "data-content"):
            if key in values:
                self.links.append(values[key])


def resolve_local(path, reference, root):
    url = urlsplit(reference)
    if url.scheme == "https":
        return None, None
    if url.scheme or url.netloc or url.path.startswith("/") or "\\" in reference:
        raise ValueError(f"{path.name}: expected a relative URL, found {reference}")
    target = (path.parent / unquote(url.path)).resolve() if url.path else path
    if not target.is_relative_to(root) or not target.is_file():
        raise ValueError(f"{path.name}: missing or out-of-tree resource {reference}")
    return target, unquote(url.fragment)


def check_links(root, pages):
    documents = {}
    for page in pages:
        path = root / page
        document = PageLinks()
        document.feed(path.read_text(encoding="utf-8"))
        documents[path] = document
    for path, document in documents.items():
        for reference in document.links:
            target, anchor = resolve_local(path, reference, root)
            if anchor and target in documents and anchor not in documents[target].ids:
                raise ValueError(f"{path.name}: missing anchor {reference}")
    for asset in ASSETS:
        if asset.endswith(".css"):
            path = root / asset
            for reference in re.findall(r'url\(["\']?([^)"\']+)["\']?\)', path.read_text(encoding="utf-8")):
                resolve_local(path, reference, root)


def publish_file(source, destination):
    destination.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=destination.parent, delete=False) as temporary:
        pending = Path(temporary.name)
    try:
        shutil.copyfile(source, pending)
        os.replace(pending, destination)
    finally:
        pending.unlink(missing_ok=True)


def example_resources(root):
    data = load_validated(root / "content/site.json")
    players = data.pop("players")
    indexes = player_indexes(players)
    records = owner_records(data.pop("owners"), data.pop("matches"))
    status = example_status(players, data["classes"], records)
    data["playerIndexes"] = [Path(name).name for name in indexes]
    return {"data/v1/site.json": encode_json(data), OWNER_RECORDS: encode_json(records),
            DATA_STATUS: encode_json(status), **indexes}


def build(root, out, *, publication=None):
    root = root.resolve()
    out = out.resolve()
    if out == root or not out.is_relative_to(root):
        raise ValueError("The output must be a subdirectory of the project")
    if out.relative_to(root).parts[0] in {".git", ".github", "assets", "broadcast", "collector", "config", "content", "docs", "schemas", "tests"}:
        raise ValueError("Choose a separate output directory")
    parts = out.relative_to(root).parts
    if parts[0] == "fc-insight-backend":
        raise ValueError("The private workspace is not an output directory")
    if publication is not None:
        if len(parts) != 2 or parts[0] != ".release-dist" or out.exists():
            raise ValueError("Choose a new .release-dist/NAME directory for an approved local build")
        from .release import release_resources, validate_release
        resources = release_resources(*publication, datetime.now(UTC))
    else:
        if parts[0] == ".release-dist":
            raise ValueError("Choose a separate output for the example build")
        resources = example_resources(root)
    config = pages_config(root)
    pages = page_paths(config)
    allowed = set(pages) | set(ASSETS) | set(resources) | {".nojekyll"}
    if out.exists():
        for path in out.rglob("*"):
            if path.is_symlink() or (path.is_file() and path.relative_to(out).as_posix() not in allowed):
                raise ValueError(f"Unexpected output entry: {path.relative_to(out)}")

    out.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix=".fc-insight-build-", dir=out.parent) as directory:
        stage = Path(directory)
        for page in pages:
            dest = stage / page
            dest.parent.mkdir(parents=True, exist_ok=True)
            markup = render_layout(root, page, config)
            if publication is not None:
                markup = markup.replace('<html lang="ko">', '<html lang="ko" data-data-mode="production">', 1)
            dest.write_text(markup, encoding="utf-8", newline="\n")
        for asset in ASSETS:
            dest = stage / asset
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(root / asset, dest)
        for name, encoded in resources.items():
            dest = stage / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(encoded)
        (stage / ".nojekyll").touch()
        check_links(stage, pages)
        from .audit import audit
        audit(root, stage, mode="production" if publication is not None else "example")

        if publication is not None:
            validate_release(*publication, datetime.now(UTC))
            stage.rename(out)
        else:
            for name in sorted(allowed):
                publish_file(stage / name, out / name)
    return len(allowed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "dist")
    parser.add_argument("--bundle", type=Path)
    parser.add_argument("--approval", type=Path)
    args = parser.parse_args()
    if bool(args.bundle) != bool(args.approval):
        parser.error("--bundle and --approval must be provided together")
    try:
        publication = (read_json(args.bundle), read_json(args.approval)) if args.bundle else None
        count = build(ROOT, args.out, publication=publication)
    except (OSError, ValueError) as error:
        parser.exit(1, "Approved bundle validation or output failed.\n" if args.bundle else f"{error}\n")
    print(f"Built {count} public files in {args.out}")


if __name__ == "__main__":
    main()
