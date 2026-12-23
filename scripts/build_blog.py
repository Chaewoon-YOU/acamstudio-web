#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ACAM STUDIO — 블로그(JOURNAL) 정적 생성기
=========================================
`content/blog/<slug>/index.md` 를 읽어 다음을 만든다.

  blog/index.html                  전체 글 목록 (+ 카테고리 탭)
  blog/category/<id>/index.html    카테고리별 목록
  blog/<slug>/index.html           글 상세
  blog/<slug>/images/*             본문 이미지 복사
  data/blog.json                   사이트·자동화가 읽는 글 목록 데이터
  rss.xml                          RSS 2.0 피드
  sitemap.xml                      홈 + /blog/ + 카테고리 + 전체 글

카테고리는 `content/blog/_config.json` 의 `categories` 에서 정의한다.
현재 두 개: trend(트렌드 · 인사이트 / Trend & Insight), case(제작 케이스 / Case Study).

의존성 없음(Python 3.8+ 표준 라이브러리만 사용).
새 글 추가 방법은 README.md 의 "블로그(JOURNAL)" 항목 참고.

사용법:
    python3 scripts/build_blog.py            # 전체 빌드
    python3 scripts/build_blog.py --check    # 파일을 쓰지 않고 검사만
"""

from __future__ import annotations

import argparse
import html
import json
import re
import shutil
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

try:
    from PIL import Image  # 이미지 크기 주입(CLS 방지). 없으면 생략
    HAS_PIL = True
except ImportError:
    HAS_PIL = False


ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content" / "blog"
OUT_BLOG = ROOT / "blog"
KST = timezone(timedelta(hours=9))

SITE_NAME = "에이캠스튜디오"
SITE_NAME_EN = "ACAM STUDIO"

# 한국어 묵독 기준: 공백 제외 분당 약 450~500자 (읽기 속도 연구·계산기 공통 기준값 500자의 보수적 중간값)
READING_CHARS_PER_MIN = 480

# 아티클 하단 CTA 가 가리키는 홈페이지 문의 폼 앵커
INQUIRY_ANCHOR = "/#inquiry"


# --------------------------------------------------------------------------
# 유틸
# --------------------------------------------------------------------------
def load_config() -> dict:
    cfg = json.loads((CONTENT / "_config.json").read_text(encoding="utf-8"))
    cfg.setdefault("baseUrl", "https://acamstudio.co.kr")
    cfg["baseUrl"] = cfg["baseUrl"].rstrip("/")
    cfg.setdefault("assetVersion", "1")
    cfg.setdefault("categories", [])
    return cfg


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def strip_tags(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s)


def slugify_heading(text: str) -> str:
    """한글 제목도 쓸 수 있는 앵커 id."""
    text = strip_tags(text).strip().lower()
    text = re.sub(r"[^\w\s가-힣-]", "", text)
    text = re.sub(r"\s+", "-", text)
    return text.strip("-") or "section"


def parse_frontmatter(raw: str) -> tuple[dict, str]:
    """아주 단순한 YAML frontmatter (`key: value` 한 줄) 파서."""
    if not raw.startswith("---"):
        return {}, raw
    parts = raw.split("---", 2)
    if len(parts) < 3:
        return {}, raw
    head, body = parts[1], parts[2]
    meta: dict = {}
    for line in head.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or ":" not in line:
            continue
        key, _, value = line.partition(":")
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        meta[key.strip()] = value
    return meta, body.lstrip("\n")


def parse_list(value: str) -> list[str]:
    if not value:
        return []
    return [t.strip() for t in re.split(r"[,，]", value) if t.strip()]


# --------------------------------------------------------------------------
# 인라인 마크다운
# --------------------------------------------------------------------------
def inline(text: str) -> str:
    """**굵게**, *기울임*, `코드`, [링크](url), ![이미지](src), 자동 링크."""
    out = esc(text)
    stash: list[str] = []

    def keep(fragment: str) -> str:
        stash.append(fragment)
        return f"\x00{len(stash) - 1}\x00"

    out = re.sub(
        r"!\[([^\]]*)\]\(([^)\s]+)\)",
        lambda m: keep(
            f'<img src="{m.group(2)}" alt="{m.group(1)}" loading="lazy" decoding="async">'
        ),
        out,
    )
    out = re.sub(
        r"\[([^\]]+)\]\(([^)\s]+)\)",
        lambda m: keep(f'<a href="{m.group(2)}">{m.group(1)}</a>'),
        out,
    )
    out = re.sub(r"`([^`]+)`", lambda m: keep(f"<code>{m.group(1)}</code>"), out)
    out = re.sub(r"\*\*\*(.+?)\*\*\*", r"<strong><em>\1</em></strong>", out)
    out = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", out)
    out = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", out)
    out = re.sub(r"__(.+?)__", r"<strong>\1</strong>", out)
    out = re.sub(
        r"(?<![\"'>=])(https?://[^\s<]+)",
        lambda m: keep(f'<a href="{m.group(1)}" target="_blank" rel="noopener">{m.group(1)}</a>'),
        out,
    )

    for _ in range(3):
        out = re.sub(r"\x00(\d+)\x00", lambda m: stash[int(m.group(1))], out)
    return out


# --------------------------------------------------------------------------
# 블록 마크다운
# --------------------------------------------------------------------------
TABLE_SEP = re.compile(r"^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$")
UL = re.compile(r"^[-*·•]\s+(.+)$")
OL = re.compile(r"^(\d+)[.)]\s+(.+)$")
HEADING = re.compile(r"^(#{2,4})\s+(.*)$")
VIDEO = re.compile(r"^@video\[([A-Za-z0-9_-]{6,})\|?(.*?)\]\s*$")
IMAGE_LINK = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")


def parse_image_line(line: str):
    """`![alt](src)` 한 줄을 (alt, src)로 분리한다.

    캡션(alt) 안에 `[링크](주소)`가 들어가도 되도록 대괄호 깊이를 세어 닫는 `]`를 찾는다.
    """
    s = line.strip()
    if not s.startswith("!["):
        return None
    depth = 0
    end = -1
    i = 2
    while i < len(s):
        ch = s[i]
        if ch == "[":
            depth += 1
        elif ch == "]":
            if depth == 0:
                end = i
                break
            depth -= 1
        i += 1
    if end < 0 or end + 1 >= len(s) or s[end + 1] != "(":
        return None
    close = s.find(")", end + 2)
    if close < 0:
        return None
    src = s[end + 2 : close]
    if not src or any(c.isspace() for c in src):
        return None
    if s[close + 1 :].strip():
        return None
    return s[2:end], src


def md_to_html(body: str) -> str:
    lines = body.replace("\r\n", "\n").split("\n")
    i, n = 0, len(lines)
    out: list[str] = []

    def starts_block(s: str) -> bool:
        return bool(
            not s
            or HEADING.match(s)
            or s in ("---", "***", "___")
            or s.startswith(">")
            or s.startswith("|")
            or UL.match(s)
            or OL.match(s)
            or VIDEO.match(s)
            or parse_image_line(s) is not None
        )

    while i < n:
        s = lines[i].strip()

        if not s:
            i += 1
            continue

        if s in ("---", "***", "___"):
            out.append("<hr>")
            i += 1
            continue

        m = HEADING.match(s)
        if m:
            level = len(m.group(1))
            text = m.group(2).strip()
            out.append(f'<h{level} id="{slugify_heading(text)}">{inline(text)}</h{level}>')
            i += 1
            continue

        m = VIDEO.match(s)
        if m:
            vid, caption = m.group(1), m.group(2).strip()
            cap = f'<figcaption>{inline(caption)}</figcaption>' if caption else ""
            out.append(
                '<figure class="video-card">'
                f'<a class="video-card__link" href="https://www.youtube.com/watch?v={vid}" '
                f'target="_blank" rel="noopener" aria-label="{esc(caption or "YouTube 영상 보기")}">'
                f'<img src="https://i.ytimg.com/vi/{vid}/maxresdefault.jpg" alt="{esc(caption)}" '
                'loading="lazy" decoding="async" '
                f'onerror="this.src=\'https://i.ytimg.com/vi/{vid}/hqdefault.jpg\'">'
                '<span class="video-card__play" aria-hidden="true"></span>'
                "</a>"
                f"{cap}"
                "</figure>"
            )
            i += 1
            continue

        image = parse_image_line(s)
        if image:
            alt, src = image
            caption = re.sub(r"^▲\s*", "", alt).strip()
            # alt 속성은 화면 낭독기용이므로 캡션 안의 마크다운 링크는 글자만 남긴다.
            plain_alt = IMAGE_LINK.sub(r"\1", alt)
            cap = f"<figcaption>▲ {inline(caption)}</figcaption>" if caption else ""
            out.append(
                '<figure class="prose__figure">'
                f'<img src="{src}" alt="{esc(plain_alt)}" loading="lazy" decoding="async">{cap}'
                "</figure>"
            )
            i += 1
            continue

        if s.startswith(">"):
            buf = []
            while i < n and lines[i].strip().startswith(">"):
                buf.append(lines[i].strip().lstrip(">").strip())
                i += 1
            out.append(f"<blockquote><p>{inline(' '.join(buf))}</p></blockquote>")
            continue

        if s.startswith("|") and i + 1 < n and TABLE_SEP.match(lines[i + 1].strip()):
            header = [c.strip() for c in s.strip("|").split("|")]
            i += 2
            rows = []
            while i < n and lines[i].strip().startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            thead = "".join(f"<th>{inline(c)}</th>" for c in header)
            tbody = "".join(
                "<tr>" + "".join(f"<td>{inline(c)}</td>" for c in row) + "</tr>" for row in rows
            )
            out.append(
                '<div class="prose__table"><table><thead><tr>'
                f"{thead}</tr></thead><tbody>{tbody}</tbody></table></div>"
            )
            continue

        if UL.match(s):
            items = []
            while i < n and UL.match(lines[i].strip()):
                items.append(f"<li>{inline(UL.match(lines[i].strip()).group(1))}</li>")
                i += 1
            out.append("<ul>" + "".join(items) + "</ul>")
            continue

        if OL.match(s):
            items = []
            while i < n and OL.match(lines[i].strip()):
                items.append(f"<li>{inline(OL.match(lines[i].strip()).group(2))}</li>")
                i += 1
            out.append("<ol>" + "".join(items) + "</ol>")
            continue

        buf = []
        while i < n and not starts_block(lines[i].strip()):
            buf.append(lines[i].strip())
            i += 1
        out.append(f"<p>{inline(' '.join(buf))}</p>")

    return "\n".join(out)


# --------------------------------------------------------------------------
# 글 목록 불러오기
# --------------------------------------------------------------------------
def resolve_category(cfg: dict, value: str) -> dict:
    cats = cfg["categories"]
    value = (value or "").strip()
    for c in cats:
        if value in (c["id"], c["ko"], c["en"]):
            return c
    default = cfg.get("defaultCategory") or (cats[0]["id"] if cats else "")
    for c in cats:
        if c["id"] == default:
            return c
    return {"id": value or "case", "ko": value or "제작 케이스", "en": "Case Study", "description": ""}


def estimate_reading_minutes(text: str) -> int:
    """본문 분량으로 읽는 시간을 계산한다.

    한국어 묵독 기준(공백 제외 분당 약 450~500자)으로 계산한다.
    기존에는 어절 수(단어) ÷ 420 을 썼는데, 한국어는 어절 하나가 3~4글자라
    실제보다 훨씬 짧게(3분 내외) 나왔다. 글자 수 기준으로 바꾼다.
    """
    chars = len(re.sub(r"\s+", "", text))
    return max(1, round(chars / READING_CHARS_PER_MIN))


FAQ_HEADING = re.compile(r"자주\s*묻는\s*질문|FAQ", re.IGNORECASE)


def _plain_inline(text: str) -> str:
    """FAQ 답변용으로 마크다운 인라인 문법을 걷어낸 평문."""
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"\*(.+?)\*", r"\1", text)
    text = re.sub(r"`([^`]+)`", r"\1", text)
    text = re.sub(r"^[-*·•]\s+", "", text)
    return re.sub(r"\s+", " ", text).strip()


def extract_faq(body_md: str) -> list[dict]:
    """본문의 '자주 묻는 질문' H2 섹션에서 H3 질문 + 이어지는 문단을 Q/A로 추출한다.

    FAQPage JSON-LD 스키마로 검색엔진·AI 답변에 구조화해 전달한다.
    """
    lines = body_md.replace("\r\n", "\n").split("\n")
    faqs: list[dict] = []
    in_faq = False
    question: str | None = None
    answer: list[str] = []

    def flush() -> None:
        nonlocal question, answer
        if question:
            text = _plain_inline(" ".join(answer))
            if text:
                faqs.append(
                    {
                        "@type": "Question",
                        "name": question,
                        "acceptedAnswer": {"@type": "Answer", "text": text},
                    }
                )
        question = None
        answer = []

    for raw in lines:
        s = raw.strip()
        m = re.match(r"^(#{2,4})\s+(.*)$", s)
        if m:
            level, title = len(m.group(1)), m.group(2).strip()
            if level == 2:
                flush()
                in_faq = bool(FAQ_HEADING.search(title))
            elif in_faq and level == 3:
                flush()
                question = _plain_inline(title)
            elif in_faq:
                flush()
            continue
        if in_faq and question is not None and s:
            if s.startswith(("@video", "![", "|", ">", "---")):
                continue
            answer.append(s)
    flush()
    return faqs


def inject_dims(html_body: str, folder: Path) -> str:
    """본문 이미지에 width/height 를 붙여 레이아웃 시프트(CLS)를 막는다."""
    if not HAS_PIL:
        return html_body

    def rep(m: re.Match) -> str:
        src = m.group(1)
        if not src.startswith("images/"):
            return m.group(0)
        path = folder / src
        if not path.exists():
            return m.group(0)
        try:
            with Image.open(path) as im:
                w, h = im.size
        except Exception:
            return m.group(0)
        return f'<img src="{src}" alt="{m.group(2)}" width="{w}" height="{h}"'

    return re.sub(r'<img src="([^"]+)" alt="([^"]*)"', rep, html_body)


def load_posts(cfg: dict) -> list[dict]:
    posts = []
    for folder in sorted(CONTENT.iterdir()):
        if not folder.is_dir():
            continue
        md = folder / "index.md"
        if not md.exists():
            continue
        meta, body = parse_frontmatter(md.read_text(encoding="utf-8"))
        slug = meta.get("slug") or folder.name
        date = meta.get("date", "")
        try:
            dt = datetime.strptime(date, "%Y-%m-%d").replace(tzinfo=KST)
        except ValueError:
            print(f"  ! {folder.name}: date(YYYY-MM-DD) 형식 오류 → '{date}'", file=sys.stderr)
            dt = datetime.now(KST)
        cat = resolve_category(cfg, meta.get("category", ""))
        cover = meta.get("cover", "cover.jpg")
        # cover 는 (1) 글 폴더 기준 파일명(cover.jpg), (2) 사이트 루트 경로(/assets/...),
        # (3) 절대 URL(https://...) 모두 허용한다.
        if cover.startswith(("http://", "https://")):
            cover_url = cover
            cover_path = cover
        elif cover.startswith("/"):
            cover_url = f"{cfg['baseUrl']}{cover}"
            cover_path = cover
        else:
            cover_url = f"{cfg['baseUrl']}/blog/{slug}/images/{cover}"
            cover_path = f"/blog/{slug}/images/{cover}"
        html_body = inject_dims(md_to_html(body), folder)
        text = strip_tags(html_body)
        reading = meta.get("readingMinutes") or estimate_reading_minutes(text)
        posts.append(
            {
                "slug": slug,
                "folder": folder,
                "body_md": body,
                "faqs": extract_faq(body),
                "title": meta.get("title", slug),
                "subtitle": meta.get("subtitle", ""),
                "description": meta.get("description", ""),
                "date": dt.strftime("%Y-%m-%d"),
                "date_dt": dt,
                "updated": meta.get("updated", "") or dt.strftime("%Y-%m-%d"),
                "category": cat["ko"],
                "category_en": cat["en"],
                "category_id": cat["id"],
                "tags": parse_list(meta.get("tags", "")),
                "cover": cover,
                "cover_alt": meta.get("coverAlt", meta.get("title", "")),
                "reading": reading,
                "body": html_body,
                "url": f"{cfg['baseUrl']}/blog/{slug}/",
                "path": f"/blog/{slug}/",
                "cover_url": cover_url,
                "cover_path": cover_path,
            }
        )
    posts.sort(key=lambda p: (p["date"], p["slug"]), reverse=True)
    return posts


def category_counts(cfg: dict, posts: list[dict]) -> dict[str, int]:
    return {c["id"]: sum(1 for p in posts if p["category_id"] == c["id"]) for c in cfg["categories"]}


# --------------------------------------------------------------------------
# 공통 HTML 조각
# --------------------------------------------------------------------------
def head_block(
    cfg: dict,
    *,
    title: str,
    description: str,
    canonical: str,
    og_image: str,
    og_type: str = "website",
    keywords: str = "",
    jsonld: list | None = None,
    published: str | None = None,
    modified: str | None = None,
) -> str:
    v = cfg["assetVersion"]
    ld = ""
    if jsonld:
        graph = {"@context": "https://schema.org", "@graph": jsonld}
        ld = (
            '<script type="application/ld+json">\n'
            + json.dumps(graph, ensure_ascii=False, indent=2)
            + "\n</script>"
        )
    article_meta = ""
    if published:
        article_meta += f'\n<meta property="article:published_time" content="{published}T09:00:00+09:00">'
        article_meta += f'\n<meta property="article:modified_time" content="{(modified or published)}T09:00:00+09:00">'
        article_meta += '\n<meta property="article:author" content="유채운">'
    keywords_meta = (
        f'\n<meta name="keywords" content="{esc(keywords)}">' if keywords else ""
    )
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">{keywords_meta}
<meta name="author" content="{esc(SITE_NAME)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0c0b09">
<link rel="canonical" href="{canonical}">
<link rel="alternate" type="application/rss+xml" title="{esc(SITE_NAME)} JOURNAL RSS" href="{cfg['baseUrl']}/rss.xml">

<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="{esc(SITE_NAME)} {SITE_NAME_EN}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{og_image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:locale" content="ko_KR">{article_meta}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(description)}">
<meta name="twitter:image" content="{og_image}">

<link rel="icon" href="/assets/img/favicon.png" sizes="512x512" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap">
<link rel="stylesheet" href="/assets/css/style.css?v={v}">
<link rel="stylesheet" href="/assets/css/blog.css?v={v}">

<script async src="https://www.googletagmanager.com/gtag/js?id={cfg.get('ga4', '')}"></script>
<script>
window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}
gtag('js',new Date());gtag('config','{cfg.get('ga4', '')}');
</script>
{ld}
</head>"""


def header_block(cfg: dict) -> str:
    return f"""<body class="blog-body">
<a class="skip" href="#main">본문으로 바로가기</a>

<header class="site-head is-scrolled" id="siteHead">
  <div class="site-head__inner">
    <button class="burger" id="burger" type="button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="drawer">
      <span></span><span></span>
    </button>
    <a class="brand" href="/" aria-label="에이캠스튜디오 홈">
      <img class="brand__logo" src="/assets/img/logo-white.png" alt="에이캠스튜디오 ACAM STUDIO" width="1200" height="372" decoding="async">
      <span class="brand__text">ACAM STUDIO</span>
    </a>
    <div class="site-head__right">
      <a class="head-cta" href="/#contact">프로젝트 문의 <i aria-hidden="true">↗</i></a>
    </div>
  </div>
</header>

<div class="drawer" id="drawer" hidden>
  <div class="drawer__inner">
    <div class="drawer__top">
      <span class="drawer__mark">ACAM STUDIO</span>
      <button class="drawer__close" id="drawerClose" type="button" aria-label="메뉴 닫기">✕</button>
    </div>
    <div class="drawer__grid">
      <nav class="drawer__nav" aria-label="주요 메뉴">
        <a href="/"><span>00</span>HOME<small>홈</small></a>
        <a href="/#fields"><span>01</span>FIELDS<small>분야</small></a>
        <a href="/#selected"><span>02</span>SHOWCASE<small>선택작</small></a>
        <a href="/#works"><span>03</span>PORTFOLIO<small>포트폴리오</small></a>
        <a href="/blog/"><span>04</span>JOURNAL<small>제작 노트</small></a>
        <a href="/#why"><span>05</span>WHY<small>에이캠인 이유</small></a>
        <a href="/#contact"><span>06</span>CONTACT<small>문의</small></a>
      </nav>
      <div class="drawer__side">
        <div class="drawer__meta">
          <p class="drawer__count"><b>JOURNAL</b></p>
          <p class="drawer__label">트렌드 · 인사이트 / 제작 케이스</p>
        </div>
      </div>
    </div>
    <div class="drawer__foot">
      <a href="tel:+821032708588">{cfg['phone']}</a>
      <a href="mailto:{cfg['email']}">{cfg['email']}</a>
      <a href="{cfg['instagram']}" target="_blank" rel="noopener">INSTAGRAM ↗</a> <a href="{cfg.get('youtube', 'https://www.youtube.com/@acamstudio9548')}" target="_blank" rel="noopener">YOUTUBE ↗</a>
    </div>
  </div>
</div>
"""


def footer_block(cfg: dict) -> str:
    v = cfg["assetVersion"]
    return f"""<footer class="site-foot">
  <div class="container">
    <p class="site-foot__quote">“Commit to the LORD whatever you do, and he will establish your plans.” — Proverbs 16 : 3</p>
    <div class="site-foot__top">
      <a class="brand brand--foot" href="/" aria-label="에이캠스튜디오 홈">
        <img class="brand__logo" src="/assets/img/logo-white.png" alt="에이캠스튜디오 ACAM STUDIO" width="1200" height="372" loading="lazy" decoding="async">
      </a>
      <nav class="site-foot__nav" aria-label="푸터 메뉴">
        <a href="/#fields">FIELDS</a>
        <a href="/#works">PORTFOLIO</a>
        <a href="/blog/">JOURNAL</a>
        <a href="/#why">WHY</a>
        <a href="/#clients">CLIENTS</a>
        <a href="/#career">CAREER</a>
        <a href="/#contact">CONTACT</a>
      </nav>
      <div class="site-foot__sns">
        <a href="{cfg['instagram']}" target="_blank" rel="noopener">INSTAGRAM ↗</a> <a href="{cfg.get('youtube', 'https://www.youtube.com/@acamstudio9548')}" target="_blank" rel="noopener">YOUTUBE ↗</a>
      </div>
    </div>
    <p class="site-foot__center">고객센터 : +82)10 - 3270 - 8588&nbsp;&nbsp;운영시간 : 평일 09:00 ~ 18:00 (토, 일 공휴일 휴무)</p>
    <p class="site-foot__area">수원·안산·수도권 기반, 전국·해외 프로젝트 수행 — 수원 영상제작 · 안산 영상제작 · 경기 영상제작 전문</p>
    <p class="site-foot__biz">상호명 : 에이캠스튜디오 | 대표 : 유채운 | 사업자등록번호 : 227-14-62670 | 주소 : {cfg['address']} | 연락처 : +82)10 - 3270 - 8588 | 이메일 : {cfg['email']}</p>
    <p class="site-foot__copy">© 2021–2026 ACAM STUDIO. All rights reserved.</p>
  </div>
</footer>

<script src="/assets/js/blog.js?v={v}" defer></script>
</body>
</html>
"""


def org_jsonld(cfg: dict) -> dict:
    return {
        "@type": "Organization",
        "@id": f"{cfg['baseUrl']}/#organization",
        "name": f"{SITE_NAME}",
        "alternateName": ["ACAM STUDIO", "ACAM Film", "에이캠"],
        "url": f"{cfg['baseUrl']}/",
        "logo": {
            "@type": "ImageObject",
            "url": f"{cfg['baseUrl']}/assets/img/favicon.png",
        },
    }


def tabs_html(cfg: dict, posts: list[dict], active: str | None) -> str:
    counts = category_counts(cfg, posts)
    items = [
        f'<a class="blog-tab{" is-active" if active is None else ""}" href="/blog/"'
        + (' aria-current="page"' if active is None else "")
        + f'>전체 <span>{len(posts)}</span></a>'
    ]
    for c in cfg["categories"]:
        on = active == c["id"]
        items.append(
            f'<a class="blog-tab{" is-active" if on else ""}" href="/blog/category/{c["id"]}/"'
            + (' aria-current="page"' if on else "")
            + f'>{esc(c["ko"])} <em>{esc(c["en"])}</em> <span>{counts.get(c["id"], 0)}</span></a>'
        )
    return '<nav class="blog-tabs" aria-label="글 카테고리">' + "".join(items) + "</nav>"


def cards_html(posts: list[dict]) -> str:
    if not posts:
        return (
            '<p class="blog-empty">이 카테고리의 첫 글을 준비하고 있습니다. '
            '<a href="/blog/">전체 글 보기 ↗</a></p>'
        )
    cards = []
    for p in posts:
        tags = "".join(f"<span>{esc(t)}</span>" for t in p["tags"][:3])
        cards.append(
            f"""      <article class="post-card">
        <a class="post-card__link" href="{p['path']}">
          <figure class="post-card__media">
            <img src="{p['cover_path']}" alt="{esc(p['cover_alt'])}" loading="lazy" decoding="async" width="1200" height="675">
          </figure>
          <div class="post-card__body">
            <p class="post-card__meta"><span class="post-card__cat post-card__cat--{p['category_id']}">{esc(p['category'])}</span><time datetime="{p['date']}">{p['date'].replace('-', '.')}</time><span>{p['reading']}분</span></p>
            <h2 class="post-card__title">{esc(p['title'])}</h2>
            <p class="post-card__desc">{esc(p['description'])}</p>
            <div class="post-card__tags">{tags}</div>
          </div>
        </a>
      </article>"""
        )
    return '<div class="post-grid">\n' + "\n".join(cards) + "\n      </div>"


def cta_block(cfg: dict) -> str:
    return f"""
  <section class="blog-cta">
    <div class="container">
      <div class="blog-cta__box">
        <p class="eyebrow"><i></i>NEXT PROJECT</p>
        <h2>영상·웹·디자인을 한 팀에서.<br>기획부터 배포까지 에이캠스튜디오가 맡습니다.</h2>
        <p>제품 자료와 필요한 결과물만 알려주시면 범위와 견적을 정리해 드립니다.</p>
        <div class="blog-cta__links">
          <a class="blog-btn blog-btn--gold" href="{cfg['baseUrl']}{INQUIRY_ANCHOR}">프로젝트 문의하기 <i aria-hidden="true">→</i></a>
          <a class="blog-btn" href="mailto:{cfg['email']}">{cfg['email']}</a>
          <a class="blog-btn" href="tel:+821032708588">010-3270-8588</a>
        </div>
      </div>
    </div>
  </section>"""


# --------------------------------------------------------------------------
# 페이지 생성
# --------------------------------------------------------------------------
def build_index(cfg: dict, posts: list[dict]) -> str:
    base = cfg["baseUrl"]
    item_list = [
        {"@type": "ListItem", "position": idx + 1, "url": p["url"], "name": p["title"]}
        for idx, p in enumerate(posts)
    ]
    jsonld = [
        {
            "@type": "Blog",
            "@id": f"{base}/blog/#blog",
            "name": f"{SITE_NAME} JOURNAL",
            "description": cfg["blogDescription"],
            "url": f"{base}/blog/",
            "inLanguage": "ko-KR",
            "publisher": {"@id": f"{base}/#organization"},
        },
        {"@type": "ItemList", "itemListElement": item_list, "numberOfItems": len(posts)},
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "홈", "item": f"{base}/"},
                {"@type": "ListItem", "position": 2, "name": "JOURNAL", "item": f"{base}/blog/"},
            ],
        },
        org_jsonld(cfg),
    ]

    title = f"제작 노트 · 트렌드 인사이트 | {SITE_NAME} JOURNAL"
    description = cfg["blogDescription"]

    return (
        head_block(
            cfg,
            title=title,
            description=description,
            canonical=f"{base}/blog/",
            og_image=f"{base}/assets/img/og-image-v3.jpg",
            keywords="영상제작 블로그, 홍보영상 제작사례, 기업홍보영상, 배리어프리 영상, NGO 캠페인 영상, 3D 제품 영상, 영상 트렌드, 숏폼 트렌드, 영상제작 스튜디오, 에이캠스튜디오",
            jsonld=jsonld,
        )
        + header_block(cfg)
        + f"""
<main id="main" class="blog-main">
  <section class="blog-hero">
    <div class="container">
      <p class="eyebrow"><i></i>JOURNAL · 제작 노트</p>
      <h1 class="blog-hero__title">만든 과정을 남깁니다.<br><em>결과물만 보여주는 것으로는 부족하니까.</em></h1>
      <p class="blog-hero__lede">{esc(cfg['blogDescription'])}</p>
      <div class="blog-hero__meta">
        <span>전체 {len(posts)}편</span>
        <a href="{cfg['baseUrl']}/rss.xml">RSS 구독 ↗</a>
        <a href="/#contact">프로젝트 문의 ↗</a>
      </div>
    </div>
  </section>

  <section class="blog-list">
    <div class="container">
      {tabs_html(cfg, posts, None)}
      {cards_html(posts)}
    </div>
  </section>
{cta_block(cfg)}
</main>
"""
        + footer_block(cfg)
    )


def build_category(cfg: dict, posts: list[dict], cat: dict) -> str:
    base = cfg["baseUrl"]
    cat_posts = [p for p in posts if p["category_id"] == cat["id"]]
    url = f"{base}/blog/category/{cat['id']}/"
    item_list = [
        {"@type": "ListItem", "position": idx + 1, "url": p["url"], "name": p["title"]}
        for idx, p in enumerate(cat_posts)
    ]
    jsonld = [
        {
            "@type": "CollectionPage",
            "@id": f"{url}#collection",
            "name": f"{cat['ko']} — {SITE_NAME} JOURNAL",
            "description": cat["description"],
            "url": url,
            "inLanguage": "ko-KR",
            "isPartOf": {"@id": f"{base}/blog/#blog"},
        },
        {"@type": "ItemList", "itemListElement": item_list, "numberOfItems": len(cat_posts)},
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "홈", "item": f"{base}/"},
                {"@type": "ListItem", "position": 2, "name": "JOURNAL", "item": f"{base}/blog/"},
                {"@type": "ListItem", "position": 3, "name": cat["ko"], "item": url},
            ],
        },
        org_jsonld(cfg),
    ]
    title = f"{cat['ko']} ({cat['en']}) | {SITE_NAME} JOURNAL"
    description = cat["description"]

    return (
        head_block(
            cfg,
            title=title,
            description=description,
            canonical=url,
            og_image=f"{base}/assets/img/og-image-v3.jpg",
            keywords=f"{cat['ko']}, {cat['en']}, 영상제작, 홍보영상, 에이캠스튜디오",
            jsonld=jsonld,
        )
        + header_block(cfg)
        + f"""
<main id="main" class="blog-main">
  <section class="blog-hero blog-hero--cat">
    <div class="container">
      <p class="eyebrow"><i></i>{esc(cat['en'])}</p>
      <h1 class="blog-hero__title">{esc(cat['ko'])}</h1>
      <p class="blog-hero__lede">{esc(cat['description'])}</p>
      <div class="blog-hero__meta">
        <span>{len(cat_posts)}편</span>
        <a href="/blog/">전체 글 보기 ↗</a>
        <a href="{cfg['baseUrl']}/rss.xml">RSS ↗</a>
      </div>
    </div>
  </section>

  <section class="blog-list">
    <div class="container">
      {tabs_html(cfg, posts, cat['id'])}
      {cards_html(cat_posts)}
    </div>
  </section>
{cta_block(cfg)}
</main>
"""
        + footer_block(cfg)
    )


def build_post(cfg: dict, post: dict, posts: list[dict]) -> str:
    base = cfg["baseUrl"]
    others = [p for p in posts if p["slug"] != post["slug"]]
    newer = [p for p in others if p["date"] >= post["date"]]
    older = [p for p in others if p["date"] < post["date"]]
    prev_post = newer[0] if newer else None
    next_post = older[0] if older else None
    related = others[:3]

    tag_chips = "".join(f"<li>{esc(t)}</li>" for t in post["tags"])

    nav = ""
    if prev_post or next_post:
        items = []
        if prev_post:
            items.append(
                f'<a class="post-nav__item" href="{prev_post["path"]}"><span>최신 글</span><b>{esc(prev_post["title"])}</b></a>'
            )
        if next_post:
            items.append(
                f'<a class="post-nav__item post-nav__item--next" href="{next_post["path"]}"><span>이전 글</span><b>{esc(next_post["title"])}</b></a>'
            )
        nav = f'<nav class="post-nav" aria-label="다른 글">{"".join(items)}</nav>'

    related_html = ""
    if related:
        cards = []
        for p in related:
            cards.append(
                f"""        <a class="mini-card" href="{p['path']}">
          <figure><img src="{p['cover_path']}" alt="{esc(p['cover_alt'])}" loading="lazy" decoding="async"></figure>
          <div><span>{esc(p['category'])} · {p['date'].replace('-', '.')}</span><b>{esc(p['title'])}</b></div>
        </a>"""
            )
        related_html = f"""
  <section class="post-related">
    <div class="container">
      <h2 class="post-related__title">다른 제작 노트</h2>
      <div class="mini-grid">
{chr(10).join(cards)}
      </div>
    </div>
  </section>"""

    jsonld = [
        {
            "@type": "BlogPosting",
            "@id": f"{post['url']}#article",
            "headline": post["title"][:110],
            "description": post["description"],
            "image": [post["cover_url"]],
            "inLanguage": "ko-KR",
            "datePublished": f"{post['date']}T09:00:00+09:00",
            "dateModified": f"{post['updated']}T09:00:00+09:00",
            "articleSection": post["category"],
            "keywords": ", ".join(post["tags"]),
            "author": {
                "@type": "Person",
                "name": cfg["author"]["name"],
                "jobTitle": cfg["author"]["jobTitle"],
                "url": f"{base}/",
            },
            "publisher": org_jsonld(cfg),
            "isPartOf": {"@id": f"{base}/blog/#blog"},
            "mainEntityOfPage": {"@type": "WebPage", "@id": post["url"]},
            "url": post["url"],
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "홈", "item": f"{base}/"},
                {"@type": "ListItem", "position": 2, "name": "JOURNAL", "item": f"{base}/blog/"},
                {"@type": "ListItem", "position": 3, "name": post["category"], "item": f"{base}/blog/category/{post['category_id']}/"},
                {"@type": "ListItem", "position": 4, "name": post["title"], "item": post["url"]},
            ],
        },
        org_jsonld(cfg),
    ]
    if post.get("faqs"):
        jsonld.append(
            {
                "@type": "FAQPage",
                "@id": f"{post['url']}#faq",
                "mainEntity": post["faqs"],
            }
        )

    subtitle = f'<p class="article__sub">{esc(post["subtitle"])}</p>' if post["subtitle"] else ""

    return (
        head_block(
            cfg,
            title=f"{post['title']} | {SITE_NAME} JOURNAL",
            description=post["description"],
            canonical=post["url"],
            og_image=post["cover_url"],
            og_type="article",
            keywords=", ".join(post["tags"]),
            jsonld=jsonld,
            published=post["date"],
            modified=post["updated"],
        )
        + header_block(cfg)
        + f"""
<main id="main" class="blog-main">
  <article class="article">
    <div class="container container--article">
      <nav class="breadcrumb" aria-label="현재 위치">
        <a href="/">홈</a><i aria-hidden="true">/</i><a href="/blog/">JOURNAL</a><i aria-hidden="true">/</i><a href="/blog/category/{post['category_id']}/">{esc(post['category'])}</a>
      </nav>

      <header class="article__head">
        <p class="article__meta"><a class="article__cat" href="/blog/category/{post['category_id']}/">{esc(post['category'])}</a><time datetime="{post['date']}">{post['date'].replace('-', '.')}</time><span>{post['reading']}분 읽기</span></p>
        <h1 class="article__title">{esc(post['title'])}</h1>
        {subtitle}
        <p class="article__desc">{esc(post['description'])}</p>
      </header>

      <figure class="article__cover">
        <img src="{post['cover_path']}" alt="{esc(post['cover_alt'])}" width="1200" height="675" fetchpriority="high" decoding="async">
      </figure>

      <div class="prose">
{post['body']}
      </div>

      <ul class="tag-list" aria-label="태그">
        {tag_chips}
      </ul>

      <aside class="article__cta">
        <p class="eyebrow"><i></i>PROJECT</p>
        <h2>이런 영상이 필요하신가요?</h2>
        <p>제품 도면과 필요한 결과물만 알려주시면 범위·일정·견적을 정리해 드립니다. 영상부터 홈페이지·상세페이지까지 한 팀에서 진행합니다.</p>
        <div class="article__cta-links">
          <a class="blog-btn blog-btn--gold" href="{cfg['baseUrl']}{INQUIRY_ANCHOR}">프로젝트 문의하기 <i aria-hidden="true">→</i></a>
          <a class="blog-btn" href="tel:+821032708588">010-3270-8588</a>
          <a class="blog-btn" href="mailto:{cfg['email']}">{cfg['email']}</a>
        </div>
      </aside>

      {nav}
    </div>
  </article>
{related_html}
</main>
"""
        + footer_block(cfg)
    )


def build_rss(cfg: dict, posts: list[dict]) -> str:
    base = cfg["baseUrl"]
    now = datetime.now(KST)
    items = []
    for p in posts:
        pub = p["date_dt"].strftime("%a, %d %b %Y 09:00:00 +0900")
        cats = f"<category>{esc(p['category'])}</category>"
        items.append(
            f"""    <item>
      <title>{esc(p['title'])}</title>
      <link>{p['url']}</link>
      <guid isPermaLink="true">{p['url']}</guid>
      <pubDate>{pub}</pubDate>
      {cats}
      <dc:creator>{esc(cfg['author']['name'])}</dc:creator>
      <description><![CDATA[<img src="{p['cover_url']}" alt="{esc(p['cover_alt'])}" width="1200" height="675"><p>{esc(p['description'])}</p>]]></description>
    </item>"""
        )
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>{esc(SITE_NAME)} JOURNAL — 트렌드 · 인사이트 / 제작 케이스</title>
    <link>{base}/blog/</link>
    <atom:link href="{base}/rss.xml" rel="self" type="application/rss+xml"/>
    <description>{esc(cfg['blogDescription'])}</description>
    <language>ko</language>
    <copyright>© 2021–2026 {SITE_NAME_EN}. All rights reserved.</copyright>
    <lastBuildDate>{now.strftime('%a, %d %b %Y %H:%M:%S +0900')}</lastBuildDate>
    <generator>acamstudio build_blog.py</generator>
    <category>트렌드 · 인사이트</category>
    <category>제작 케이스</category>
{chr(10).join(items)}
  </channel>
</rss>
"""


def build_sitemap(cfg: dict, posts: list[dict]) -> str:
    base = cfg["baseUrl"]
    home_lastmod = cfg.get("homeLastmod", posts[0]["date"] if posts else "2026-01-01")
    newest = posts[0]["date"] if posts else home_lastmod
    urls = [
        f"""  <url>
    <loc>{base}/</loc>
    <lastmod>{home_lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>{base}/assets/img/og-image-v3.jpg</image:loc>
      <image:title>{SITE_NAME} {SITE_NAME_EN}</image:title>
    </image:image>
    <image:image>
      <image:loc>{base}/assets/img/works/eum-jeongseungwon.jpg</image:loc>
      <image:title>이음 정승원 강사 소개 영상 — 에이캠스튜디오</image:title>
    </image:image>
    <image:image>
      <image:loc>{base}/assets/img/works/eum-gangwon-web.jpg</image:loc>
      <image:title>이음 강원 홈페이지 — 에이캠스튜디오 웹·브랜드디자인</image:title>
    </image:image>
  </url>""",
        f"""  <url>
    <loc>{base}/blog/</loc>
    <lastmod>{newest}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>""",
    ]
    for c in cfg["categories"]:
        urls.append(
            f"""  <url>
    <loc>{base}/blog/category/{c['id']}/</loc>
    <lastmod>{newest}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>"""
        )
    for p in posts:
        urls.append(
            f"""  <url>
    <loc>{p['url']}</loc>
    <lastmod>{p['updated']}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
    <image:image>
      <image:loc>{p['cover_url']}</image:loc>
      <image:title>{esc(p['title'])}</image:title>
    </image:image>
  </url>"""
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n'
        '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )


def build_data_json(cfg: dict, posts: list[dict]) -> str:
    """data/blog.json — 사이트 스크립트·자동발행이 읽는 글 목록 데이터."""
    counts = category_counts(cfg, posts)
    data = {
        "_readme": "scripts/build_blog.py 가 자동 생성합니다. 직접 수정하지 말고 content/blog/<slug>/index.md 를 고치세요.",
        "generated": datetime.now(KST).strftime("%Y-%m-%dT%H:%M:%S+09:00"),
        "baseUrl": cfg["baseUrl"],
        "blogUrl": f"{cfg['baseUrl']}/blog/",
        "rss": f"{cfg['baseUrl']}/rss.xml",
        "categories": [
            {
                "id": c["id"],
                "ko": c["ko"],
                "en": c["en"],
                "description": c["description"],
                "url": f"{cfg['baseUrl']}/blog/category/{c['id']}/",
                "count": counts.get(c["id"], 0),
            }
            for c in cfg["categories"]
        ],
        "total": len(posts),
        "posts": [
            {
                "slug": p["slug"],
                "title": p["title"],
                "subtitle": p["subtitle"],
                "description": p["description"],
                "date": p["date"],
                "updated": p["updated"],
                "category": p["category_id"],
                "categoryLabel": p["category"],
                "categoryEn": p["category_en"],
                "tags": p["tags"],
                "cover": p["cover_url"],
                "url": p["url"],
                "path": p["path"],
                "readingMinutes": p["reading"],
            }
            for p in posts
        ],
    }
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


# --------------------------------------------------------------------------
# 실행
# --------------------------------------------------------------------------
def main() -> int:
    ap = argparse.ArgumentParser(description="ACAM STUDIO 블로그 빌드")
    ap.add_argument("--check", action="store_true", help="파일을 쓰지 않고 검사만")
    args = ap.parse_args()

    cfg = load_config()
    posts = load_posts(cfg)
    if not posts:
        print("글이 없습니다. content/blog/<slug>/index.md 를 확인하세요.", file=sys.stderr)
        return 1

    outputs: dict[Path, str] = {OUT_BLOG / "index.html": build_index(cfg, posts)}
    for c in cfg["categories"]:
        outputs[OUT_BLOG / "category" / c["id"] / "index.html"] = build_category(cfg, posts, c)
    for p in posts:
        outputs[OUT_BLOG / p["slug"] / "index.html"] = build_post(cfg, p, posts)
    outputs[ROOT / "data" / "blog.json"] = build_data_json(cfg, posts)
    outputs[ROOT / "rss.xml"] = build_rss(cfg, posts)
    outputs[ROOT / "sitemap.xml"] = build_sitemap(cfg, posts)

    counts = category_counts(cfg, posts)
    print(f"글 {len(posts)}편 · 카테고리 " + " / ".join(f"{c['ko']} {counts[c['id']]}편" for c in cfg["categories"]))
    for p in posts:
        print(f"  · {p['date']}  [{p['category']}]  /blog/{p['slug']}/  ({p['reading']}분)  {p['title'][:40]}")

    if args.check:
        print("--check: 파일을 쓰지 않았습니다.")
        return 0

    for path, content in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        print(f"  wrote {path.relative_to(ROOT)}")

    for p in posts:
        src_dir = p["folder"] / "images"
        dst_dir = OUT_BLOG / p["slug"] / "images"
        if dst_dir.exists():
            shutil.rmtree(dst_dir)
        if src_dir.exists():
            dst_dir.mkdir(parents=True, exist_ok=True)
            files = [f for f in sorted(src_dir.iterdir()) if f.is_file()]
            for f in files:
                shutil.copy2(f, dst_dir / f.name)
            print(f"  copied {len(files)} images → blog/{p['slug']}/images/")
        if not p["cover"].startswith(("http://", "https://", "/")):
            cover_src = p["folder"] / p["cover"]
            cover_dst = dst_dir / p["cover"]
            if cover_src.exists() and not cover_dst.exists():
                cover_dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(cover_src, cover_dst)

    print("완료.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
