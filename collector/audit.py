"""파일명 audit.py

역할은 공개 산출물 전체를 허용 목록과 민감 데이터 정책으로 검사하는 것입니다.
관련 파일은 build.py, config/pages.json, 공개 Pages 워크플로입니다.
입출력은 산출물 디렉터리에서 검사 결과와 파일 수입니다.
수정 시 발견한 원문이나 값을 출력하지 않습니다.
"""

import argparse
from datetime import UTC, datetime
import re
from pathlib import Path

from .build import ASSETS, DATA_STATUS, OWNER_RECORDS, ROOT, example_resources, page_paths, pages_config
from .preview import validate_preview
from .validate import read_json

SHARD = re.compile(r"players-[0-9]{3}\.json\Z")
SECRET = re.compile(rb"-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|\b(?:ghp_|github_pat_|live_)[A-Za-z0-9_]{24,}")
BLOCKED_KEYS = {"ouid", "matchid", "matchinfo", "opponentnickname", "authorization", "classlinks",
                "apikey", "nexonapikey", "xnxopenapikey", "policyreference", "bundlesha256", "registered", "consented"}
SITE = "data/v1/site.json"
EDITORIAL = {"patches", "notices", "updates", "events"}
PROVENANCE = {"schemaVersion", "mode", "source", "validUntil"}


def contains_private_fields(data):
    if isinstance(data, dict):
        return any(re.sub(r"[^a-z0-9]", "", key.casefold()) in BLOCKED_KEYS or contains_private_fields(value)
                   for key, value in data.items())
    return isinstance(data, list) and any(contains_private_fields(value) for value in data)


def audit_production(site, records, status, shards):
    if (set(site) != PROVENANCE | EDITORIAL | {"example", "classes", "playerIndexes"}
            or set(records) != PROVENANCE | {"example", "owners", "matches"}
            or set(status) != PROVENANCE | {"datasets"}):
        raise ValueError("Unexpected operational JSON fields")
    if any(site[category] != [] for category in EDITORIAL):
        raise ValueError("Operational output includes unapproved editorial data")
    if any(artifact[key] != site[key] for artifact in (records, status) for key in PROVENANCE):
        raise ValueError("Operational output provenance does not match")
    if not site["validUntil"] or any(not isinstance(shard, list) for shard in shards):
        raise ValueError("Operational output lacks a deadline or search index")
    transfer = {key: site[key] for key in PROVENANCE}
    transfer.update(
        mode="private-preview", policy="local-only", classes=site["classes"],
        owners=records["owners"], matches=records["matches"], status=status["datasets"],
        players=[player for shard in shards for player in shard],
    )
    validate_preview(transfer, datetime.now(UTC))
    valid_until = datetime.fromisoformat(transfer["validUntil"])
    if any(row["count"] and (
        row["status"] not in {"ok", "stale", "error"} or not row["expiresAt"] or
        datetime.fromisoformat(row["expiresAt"]) < valid_until
    ) for row in status["datasets"]):
        raise ValueError("Operational records outlive their collection")


def audit(root, output, *, mode="example"):
    if any(path.is_symlink() for path in output.rglob("*")):
        raise ValueError("Build contains an unexpected symbolic link")
    site = read_json(output / SITE)
    indexes = site["playerIndexes"]
    if (not isinstance(indexes, list) or not indexes
            or any(not isinstance(name, str) or not SHARD.fullmatch(name) for name in indexes)
            or len(set(indexes)) != len(indexes)):
        raise ValueError("Unexpected player index names")
    pages = set(page_paths(pages_config(root)))
    shards = {"data/v1/" + name for name in indexes}
    expected = pages | set(ASSETS) | {SITE, DATA_STATUS, OWNER_RECORDS, ".nojekyll"} | shards
    files = {path.relative_to(output).as_posix() for path in output.rglob("*") if path.is_file()}
    if files != expected:
        raise ValueError("Build files do not match the public allowlist")
    status = read_json(output / DATA_STATUS)
    owners = read_json(output / OWNER_RECORDS)
    expected_example = mode == "example"
    if (status["mode"] != mode or site.get("mode", "example") != mode or owners.get("mode", "example") != mode
            or site["example"] is not expected_example or owners["example"] is not expected_example):
        raise ValueError("Build modes do not match")
    if mode == "production":
        audit_production(site, owners, status, [read_json(output / name) for name in sorted(shards)])
    elif any((output / name).read_bytes() != expected_body for name, expected_body in example_resources(root).items()):
        raise ValueError("Example output does not match the verified example source")
    for name in sorted(files):
        resource = output / name
        if name.endswith(".json") and contains_private_fields(read_json(resource)):
            raise ValueError("Build contains a restricted JSON field")
        if resource.suffix in {".html", ".css", ".js", ".json"} and SECRET.search(resource.read_bytes()):
            raise ValueError("Build contains a credential pattern")
    return len(files)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "dist")
    parser.add_argument("--mode", choices=("example", "production"), default="example")
    args = parser.parse_args()
    try:
        count = audit(ROOT, args.out, mode=args.mode)
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(1, f"Artifact check failed ({type(error).__name__}).\n")
    print(f"Artifact audit passed · {count} files · {args.mode}")


if __name__ == "__main__":
    main()
