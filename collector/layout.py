"""파일명: layout.py

역할: 독립 HTML의 공통 영역 동기화
주요 기능: 페이지별 메뉴 상태, 상대 경로, 헤더·푸터 치환
관련 파일: config/pages.json, collector/templates/header.html, collector/templates/footer.html
수정 시 주의사항: 공통 영역 경계 주석과 방송 독립 문서 예외를 유지합니다.
"""

import argparse
from html import escape
from pathlib import Path
from string import Template

from .validate import ROOT, read_json


def pages_config(root=ROOT):
    return read_json(root / "config/pages.json")


def page_paths(config):
    return [page for pages in config["groups"].values() for page in pages] + config["utility"] + config["standalone"]


def update_region(document, name, markup):
    start = f"  <!-- shared:{name} -->"
    end = f"  <!-- /shared:{name} -->"
    if document.count(start) != 1 or document.count(end) != 1:
        raise ValueError(f"Expected one shared {name} region")
    first, rest = document.split(start)
    _, last = rest.split(end)
    return f"{first}{start}\n{markup}\n{end}{last}"


def navigation(config, page, prefix, *, mobile=False):
    links = []
    for index, (label, href) in enumerate(config["navigation"], start=1):
        if page == href:
            current = ' aria-current="page"'
        elif page in config["groups"][href]:
            current = ' aria-current="location"'
        else:
            current = ""
        title = escape(label)
        if mobile:
            title = f'<span aria-hidden="true">{index:02}</span>{title}<span aria-hidden="true">→</span>'
        links.append(f'        <a href="{prefix}{href}"{current}>{title}</a>')
    return "\n".join(links)


def render_layout(root, page, config):
    path = root / page
    html = path.read_text(encoding="utf-8")
    if page in config["standalone"]:
        return html
    prefix = "../" * (len(Path(page).parts) - 1)
    templates = root / "collector/templates"
    header = Template((templates / "header.html").read_text(encoding="utf-8"))
    footer = Template((templates / "footer.html").read_text(encoding="utf-8"))
    html = update_region(html, "header", header.substitute(
        prefix=prefix,
        desktop=navigation(config, page, prefix),
        mobile=navigation(config, page, prefix, mobile=True),
    ).strip("\n"))
    return update_region(html, "footer", footer.substitute(prefix=prefix).strip("\n"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    config = pages_config()
    changed = []
    for page in page_paths(config):
        path = ROOT / page
        rendered = render_layout(ROOT, page, config)
        if path.read_text(encoding="utf-8") != rendered:
            changed.append(page)
            if not args.check:
                path.write_text(rendered, encoding="utf-8", newline="\n")
    if args.check and changed:
        parser.exit(1, "Shared layout is out of date: " + ", ".join(changed) + "\n")
    print(f"Checked {len(page_paths(config))} HTML documents ({len(changed)} changed)")


if __name__ == "__main__":
    main()
