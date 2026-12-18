#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
네이버 블로그 초안 → 사이트 아티클 변환
========================================
`work/blog-draft-N/post.md` + `images/` 를 읽어
`content/blog/<slug>/index.md` + `images/` 로 옮깁니다.

  - H1 제목, [[IMAGE:파일]] + *▲ 캡션* → ![캡션](images/파일.jpg)
  - "▶ YouTube 영상: URL" → @video[영상ID|YouTube 영상]
  - **Q. 질문** → ### 질문, **1. 제목** → ## 1. 제목
  - · 불릿 → - 불릿
  - PNG·JPG 이미지를 JPG로 변환(1200~2000px, 품질 86)해 복사
  - 뒤쪽의 '제작 근거 기록'·'임시저장 상태'·'태그' 블록은 잘라냄

사용법:
    python3 scripts/import_draft.py --draft ../blog-draft-5 --slug shortform-store-ad --category case
    python3 scripts/import_draft.py --draft ../blog-draft-5 --slug x --dry-run
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

try:
    from PIL import Image
except ImportError:  # 이미지 변환 없이 진행
    Image = None

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content" / "blog"
KST = timezone(timedelta(hours=9))

CUT_MARKERS = (
    "## 제작 근거 기록",
    "## 임시저장 상태",
    "## 발행 완료",
    "## 작업 ",
    "**태그(",
)
IMAGE_LINE = re.compile(r"^\[\[IMAGE:([^\s\]]+)[^\]]*\]\](.*)$")
SKIP_IMAGES = ("07-cta-banner",)  # 사이트 템플릿에 자체 CTA가 있어 배너는 쓰지 않음
CAPTION_LINE = re.compile(r"^\*▲\s*(.+?)\*?\s*$")
YT = re.compile(r"^▶\s*YouTube\s*영상\s*:\s*(\S+)")
YT_ID = re.compile(r"(?:youtu\.be/|watch\?v=|/embed/)([A-Za-z0-9_-]{11})")


def yt_id(url: str) -> str | None:
    m = YT_ID.search(url)
    return m.group(1) if m else None


def convert_body(raw: str) -> tuple[str, str]:
    """(title, markdown body)"""
    lines = raw.replace("\r\n", "\n").split("\n")

    title = ""
    while lines and not lines[0].strip():
        lines.pop(0)
    if lines and lines[0].startswith("# "):
        title = lines.pop(0)[2:].strip()

    # 앞쪽 메타 인용(> 네이버 블로그 임시저장용 …) 제거
    while lines and (not lines[0].strip() or lines[0].strip().startswith(">")):
        lines.pop(0)
    # 뒤쪽 기록 블록 자르기
    cut = len(lines)
    for idx, line in enumerate(lines):
        s = line.strip()
        if any(s.startswith(m) for m in CUT_MARKERS):
            cut = idx
            break
    lines = lines[:cut]

    out: list[str] = []
    i = 0
    while i < len(lines):
        s = lines[i].strip()

        m = IMAGE_LINE.match(s)
        if m:
            fname = m.group(1)
            stem = Path(fname).stem
            if any(stem.startswith(sk) for sk in SKIP_IMAGES):
                i += 1
                continue
            caption = ""
            # 다음 줄의 *▲ 캡션*
            j = i + 1
            while j < len(lines) and not lines[j].strip():
                j += 1
            if j < len(lines):
                cm = CAPTION_LINE.match(lines[j].strip())
                if cm:
                    caption = cm.group(1).strip()
                    i = j
            out.append(f"![{caption}](images/{stem}.jpg)")
            i += 1
            continue

        m = YT.match(s)
        if m:
            vid = yt_id(m.group(1))
            if vid:
                out.append(f"@video[{vid}|YouTube 영상]")
            i += 1
            continue

        if s.startswith("**Q.") and s.endswith("**"):
            out.append("### " + s.strip("*").replace("Q.", "", 1).strip())
            i += 1
            continue

        if re.match(r"^\*\*\d+\.\s", s) and s.endswith("**"):
            out.append("## " + s.strip("*"))
            i += 1
            continue

        if s.startswith("· "):
            out.append("- " + s[2:])
            i += 1
            continue

        # "클라이언트 : …" 같은 요약 줄은 목록으로
        km = re.match(r"^([가-힣A-Za-z][^:：]{0,18})\s*:\s*(.+)$", s)
        if km and not s.startswith(("|", "#", "!", "[")):
            out.append(f"- **{km.group(1).strip()}** — {km.group(2).strip()}")
            i += 1
            continue

        out.append(lines[i])
        i += 1

    # 연속 빈 줄 정리
    text = "\n".join(out)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    text = re.sub(r"^-{3,}$", "", text, flags=re.M)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return title, text


def first_paragraph(body: str, limit: int = 150) -> str:
    for block in body.split("\n\n"):
        s = block.strip()
        if not s or s.startswith(("#", "!", "@", "|", "-")):
            continue
        s = re.sub(r"[*_`>]", "", s)
        s = re.sub(r"\s+", " ", s)
        return s[:limit].rstrip()
    return ""


def copy_images(draft: Path, dest: Path, skip: tuple[str, ...] = SKIP_IMAGES) -> None:
    src = draft / "images"
    if not src.exists():
        return
    dest.mkdir(parents=True, exist_ok=True)
    for f in sorted(src.iterdir()):
        if not f.is_file() or f.suffix.lower() not in (".png", ".jpg", ".jpeg"):
            continue
        if any(f.stem.startswith(s) for s in skip):
            continue
        target = dest / (f.stem + ".jpg")
        if Image is None:
            continue
        im = Image.open(f).convert("RGB")
        im.save(target, "JPEG", quality=86, optimize=True, progressive=True)
        print(f"  image {target.name} {im.size}")


def main() -> int:
    cfg = json.loads((CONTENT / "_config.json").read_text(encoding="utf-8"))
    cat_ids = [c["id"] for c in cfg["categories"]]

    ap = argparse.ArgumentParser(description="네이버 블로그 초안 → 사이트 아티클")
    ap.add_argument("--draft", required=True, help="초안 폴더 (post.md + images/)")
    ap.add_argument("--slug", required=True)
    ap.add_argument("--category", default=cfg.get("defaultCategory", "case"), choices=cat_ids)
    ap.add_argument("--title", default="", help="사이트용 제목 (없으면 초안 H1)")
    ap.add_argument("--description", default="")
    ap.add_argument("--tags", default="")
    ap.add_argument("--date", default=datetime.now(KST).strftime("%Y-%m-%d"))
    ap.add_argument("--dry-run", action="store_true", help="파일을 쓰지 않고 결과만 출력")
    args = ap.parse_args()

    draft = Path(args.draft).resolve()
    post = draft / "post.md"
    if not post.exists():
        print(f"post.md 가 없습니다: {post}", file=sys.stderr)
        return 1

    title, body = convert_body(post.read_text(encoding="utf-8"))
    title = args.title or title
    description = args.description or first_paragraph(body)

    front = "\n".join(
        [
            "---",
            f"title: {title}",
            "subtitle:",
            f"description: {description}",
            f"date: {args.date}",
            f"updated: {args.date}",
            f"category: {args.category}",
            f"tags: {args.tags or '영상제작, 수원 영상제작, 에이캠스튜디오'}",
            "cover: cover.jpg",
            f"coverAlt: {title}",
            "readingMinutes: 8",
            "---",
            "",
        ]
    )
    md = front + body + "\n"

    if args.dry_run:
        print(md)
        return 0

    folder = CONTENT / args.slug
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "index.md").write_text(md, encoding="utf-8")
    copy_images(draft, folder / "images")
    cover = folder / "images" / "00-thumb-cta.jpg"
    if cover.exists():
        (folder / "cover.jpg").write_bytes(cover.read_bytes())
    print(f"만들었습니다: {(folder / 'index.md').relative_to(ROOT)}")
    print("→ 이미지 캡션·굵게·내부 링크를 눈으로 확인하고, 필요 없는 기록은 지우세요.")
    print("→ python3 scripts/build_blog.py 로 빌드하세요.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
