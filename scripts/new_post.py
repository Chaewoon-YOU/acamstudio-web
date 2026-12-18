#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
새 블로그 글 폴더 뼈대 만들기
=============================
`content/blog/<slug>/index.md` 와 이미지 폴더를 만듭니다.

사용법:
    python3 scripts/new_post.py --slug my-case --title "제목" --category case --date 2026-12-20
    python3 scripts/new_post.py --slug trend-shortform --title "숏폼 트렌드" --category trend

카테고리: trend(트렌드 · 인사이트) / case(제작 케이스)
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content" / "blog"
KST = timezone(timedelta(hours=9))

TEMPLATE = """---
title: {title}
subtitle:
description: {description}
date: {date}
updated: {date}
category: {category}
tags: 영상제작, 수원 영상제작, 에이캠스튜디오
cover: cover.jpg
coverAlt: {title}
readingMinutes: 6
---

도입 문단 — 고객이 겪는 문제를 한 문장으로 짚고, 이 글이 무엇을 정리하는지 밝힙니다.

![대표 이미지 캡션](images/00-thumb-cta.jpg)

## 1. 프로젝트 요약

| 구분 | 내용 |
| --- | --- |
| 클라이언트 |  |
| 프로젝트 |  |
| 형식 |  |
| 채널 |  |

## 2. 본문

내용을 씁니다. **핵심 문장은 굵게** 남깁니다.

@video[유튜브영상ID|영상 설명 · 러닝타임]

## 3. 자주 묻는 질문

### 제작 기간은 얼마나 걸리나요?

내용을 씁니다.

## 4. 문의

- 전화 : 010-3270-8588
- 이메일 : acamstudio@naver.com
"""


def main() -> int:
    cfg = json.loads((CONTENT / "_config.json").read_text(encoding="utf-8"))
    cat_ids = [c["id"] for c in cfg["categories"]]

    ap = argparse.ArgumentParser(description="새 블로그 글 뼈대 만들기")
    ap.add_argument("--slug", required=True, help="URL 슬러그 (영문·숫자·하이픈)")
    ap.add_argument("--title", required=True)
    ap.add_argument("--description", default="", help="메타 description (150자 내외)")
    ap.add_argument("--category", default=cfg.get("defaultCategory", "case"), choices=cat_ids)
    ap.add_argument("--date", default=datetime.now(KST).strftime("%Y-%m-%d"))
    ap.add_argument("--force", action="store_true", help="이미 있으면 덮어쓰기")
    args = ap.parse_args()

    folder = CONTENT / args.slug
    target = folder / "index.md"
    if target.exists() and not args.force:
        print(f"이미 있습니다: {target}\n덮어쓰려면 --force", file=sys.stderr)
        return 1

    folder.mkdir(parents=True, exist_ok=True)
    (folder / "images").mkdir(exist_ok=True)
    target.write_text(
        TEMPLATE.format(
            title=args.title,
            description=args.description or args.title,
            date=args.date,
            category=args.category,
            readingMinutes=6,
        ),
        encoding="utf-8",
    )
    print(f"만들었습니다: {target.relative_to(ROOT)}")
    print("→ images/ 에 대표 이미지 00-thumb-cta.jpg (1200×675) 를 넣고 cover.jpg 로 복사하세요.")
    print("→ content/blog/_config.json 의 assetVersion 을 올리지 않아도 됩니다(빌드가 자동).")
    print("→ 그다음: python3 scripts/build_blog.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
