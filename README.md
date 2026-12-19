# 에이캠스튜디오 — 공식 홈페이지 (ACAM STUDIO)

영상 · 웹 · 디자인 · 마케팅을 한 곳에서 하는 올인원 제작 스튜디오 **에이캠스튜디오**의 공식 홈페이지입니다.
정적 사이트(HTML/CSS/JS)로 만들어져 **GitHub에 푸시하면 자동으로 배포**됩니다.

- 운영 주소: https://acamstudio.co.kr/
- GitHub Pages 주소: https://chaewoon-you.github.io/acamstudio-web/ (`acamstudio.co.kr` 로 연결됨)

---

## 1. 폴더 구조

```
acamstudio-web/
├── index.html              # 페이지 본문 (히어로·서비스·연혁·문의 폼 등 문구)
├── 404.html                # 없는 주소로 들어왔을 때
├── robots.txt  sitemap.xml # 검색엔진용
├── data/
│   ├── portfolio.json      # ★ 포트폴리오 258건 (제목·고객·category·field·연도·유튜브 링크)
│   ├── career.json         # ★ 연혁·수상·강의·MOU
│   └── clients.json        # 고객사 로고 목록
├── assets/
│   ├── css/style.css       # 디자인 (시네마틱 다크·골드, 셔터/그레인/3D링/리빌)
│   ├── js/main.js          # 데이터 렌더링·3D 쇼케이스·셔터 이펙트·필터·폼 전송
│   └── img/
│       ├── clients/        # 고객사 로고 28개 (대기업·공공기관 → 비영리·스타트업 순)
│       ├── works/          # 이음 프로젝트 이미지·교재 목업
│       └── hero/           # 히어로 배경 스틸
└── .github/workflows/deploy.yml  # GitHub Pages 자동 배포
```

## 2. 내용 수정 방법 (코딩 없이)

### 포트폴리오 영상 추가
`data/portfolio.json` 의 `items` 배열 **맨 앞**에 한 덩어리 추가합니다.

```json
{
  "id": "w77",
  "title": "새 홍보영상 제목",
  "client": "(주)고객사",
  "category": "video",
  "year": 2026,
  "date": "2026.12.20",
  "type": "video",
  "videoId": "유튜브영상ID11자리",
  "url": "https://www.youtube.com/watch?v=유튜브영상ID11자리",
  "thumb": "https://i.ytimg.com/vi/유튜브영상ID11자리/maxresdefault.jpg",
  "featured": false
}
```

- `category` 값(원래 5분류, 호환용): `video` · `shortform` · `design` · `campaign` · `event`
- **`field` 값(2026-12 리뉴얼에서 세분화한 10개 카테고리 — 사이트 필터·메뉴·WHAT WE SHOOT에 사용):**
  `tvc`(TVC·브랜드필름) · `corporate`(기업·병원 홍보) · `campaign`(NGO·공익캠페인) · `shortform`(매장·숏폼광고) · `event`(행사·스포츠) · `live`(라이브·공연) · `music`(뮤직비디오·프로필) · `motion`(3D·모션그래픽) · `vr`(유튜브·VR 콘텐츠) · `web`(웹·브랜드디자인)
- `type` 값: `video`(유튜브 재생) · `web`(외부 링크 새 창) · `gallery`(이미지 갤러리)
- 새 작업을 넣을 때 `field`도 함께 적어 주세요. (빠지면 `category`로 임시 보정되지만 필터가 정확하지 않을 수 있습니다.)
- 유튜브 ID는 주소 `youtu.be/` 뒤 또는 `watch?v=` 뒤 11자리입니다.
- 맨 위 `total` 숫자도 함께 고쳐 주세요.

### 연혁 추가
`data/career.json` 의 `years` 배열에서 해당 연도의 `items` 에 한 줄 추가합니다.
새 연도는 `{ "year": "2027", "group": "설명", "items": ["..."] }` 형태로 배열 맨 앞에 넣습니다.

### 이미지 교체
`assets/img/works/` 에 같은 파일명으로 덮어쓰면 그대로 반영됩니다.
권장 크기: 가로 1500~2000px, JPG 품질 80% 내외.

### CSS·JS를 고쳤을 때 (중요)
브라우저 캐시 때문에 `assets/css/style.css`·`assets/js/main.js` 를 수정하면
`index.html` 의 `?v=20261216y` 부분을 `?v=20261216z` 처럼 **한 글자만 바꿔** 주세요.
그래야 방문자에게 새 디자인이 바로 보입니다. (`data/*.json` 은 자동으로 새로 읽습니다.)

### 저장(배포) 방법
GitHub 웹에서 해당 파일을 열고 ✏️ → 수정 → **Commit changes** 를 누르면
1~2분 뒤 사이트에 자동 반영됩니다. (Actions 탭에서 배포 진행 상황 확인)

## 2-1. 블로그(JOURNAL) — /blog/ 추가·발행 방법

홈페이지 안에 제작 노트 블로그가 들어 있습니다. 글은 **마크다운 한 개 + 이미지 폴더**로만 관리하고,
빌드 스크립트가 목록·상세 페이지·RSS·사이트맵을 한꺼번에 만들어 줍니다.

### 구조

```
content/blog/
├── _config.json              # 사이트 정보·카테고리·에셋 버전
├── 3d-product-video-case/
│   ├── index.md              # 글 본문(프론트매터 + 마크다운)
│   ├── cover.jpg             # 대표(OG) 이미지 1200×675
│   └── images/               # 본문 이미지
└── ...
blog/                         # ★ 자동 생성 — 직접 수정하지 마세요
├── index.html                # 전체 목록 + 카테고리 탭
├── category/trend/index.html # 트렌드 · 인사이트
├── category/case/index.html  # 제작 케이스
└── <slug>/index.html         # 글 상세
scripts/build_blog.py         # 빌드
scripts/new_post.py           # 새 글 뼈대
scripts/import_draft.py       # 네이버 초안 → 사이트 글 변환
data/blog.json                # ★ 자동 생성 — 글 목록 데이터(외부 스크립트·자동화가 읽음)
rss.xml                       # ★ 자동 생성 — RSS 2.0 피드
sitemap.xml                   # ★ 자동 생성 — 홈 + /blog/ + 카테고리 + 전체 글
```

### 카테고리는 두 개

| id | 이름 | 영문 | 내용 |
| --- | --- | --- | --- |
| `trend` | 트렌드 · 인사이트 | Trend & Insight | 영상·숏폼·배리어프리·NGO·브랜드 콘텐츠 마케팅의 최신 뉴스·트렌드·실무 인사이트 |
| `case` | 제작 케이스 | Case Study | 에이캠스튜디오가 실제로 만든 영상·웹·디자인 제작사례 |

카테고리를 늘리려면 `content/blog/_config.json` 의 `categories` 에 `{id, ko, en, description}` 을 추가하면
목록 탭·카테고리 페이지·사이트맵·data/blog.json 이 함께 생성됩니다.

### 글 한 편 추가하기 (3가지 중 하나)

**① 네이버 블로그 초안을 그대로 가져오기 (매일 자동발행용)**

```bash
python3 scripts/import_draft.py --draft work/blog-draft-5 --slug store-shortform-ad --category case
```

- `--draft` : `post.md` + `images/` 가 있는 초안 폴더
- `--slug` : 주소가 됩니다 → `/blog/store-shortform-ad/`
- `--category` : `trend` 또는 `case`
- `[[IMAGE:파일]]`, `*▲ 캡션*`, `▶ YouTube 영상: URL`, `**Q. …**` 를 사이트 형식으로 바꾸고,
  이미지를 JPG로 변환해 복사합니다. 뒤쪽의 '제작 근거 기록·임시저장 상태·태그' 블록은 잘라냅니다.
- 변환 후 `index.md` 를 열어 **제목·description·태그·캡션을 다듬는 것이 기본**입니다.

**② 새 글 뼈대부터 쓰기**

```bash
python3 scripts/new_post.py --slug trend-shortform-2026 --title "2026 숏폼 트렌드" --category trend
```

**③ 폴더를 직접 만들기**
`content/blog/<slug>/index.md` 를 아래 형식으로 만들면 됩니다.

```markdown
---
title: 글 제목 (검색 키워드를 앞부분에)
subtitle: 한 줄 부제 (없으면 비움)
description: 메타 description — 150자 내외, 검색 결과에 보이는 문장
date: 2026-12-20
updated: 2026-12-20
category: case          # trend | case
tags: 3D 제품 홍보영상, 기업홍보영상, 수원 영상제작
cover: cover.jpg        # images/ 안의 대표 이미지
coverAlt: 대표 이미지 설명
# readingMinutes: 8     # 생략하면 본문 글자 수(공백 제외 ÷ 480자/분)로 자동 계산
---

도입 문단…

![캡션](images/01-shot.jpg)

## 1. 프로젝트 요약

| 구분 | 내용 |
| --- | --- |
| 클라이언트 |  |

@video[유튜브ID11자리|영상 설명 · 러닝타임]
```

지원하는 마크다운: `##` `###` 제목, **굵게**, *기울임*, `-`/`1.` 목록, `>` 인용, `|` 표,
`![캡션](이미지)`, `[링크](주소)`, `@video[ID|캡션]`(유튜브 카드).

### 빌드 & 배포

```bash
python3 scripts/build_blog.py        # blog/ · data/blog.json · rss.xml · sitemap.xml 생성
python3 scripts/build_blog.py --check  # 쓰지 않고 검사만
git add -A && git commit -m "블로그: 새 글 제목" && git push origin main
```

푸시 후 1~2분이면 https://acamstudio.co.kr/blog/ 에 반영됩니다.
빌드 결과물(`blog/`·`rss.xml`·`sitemap.xml`·`data/blog.json`)도 함께 커밋해야 라이브에 올라갑니다.

### 매일 1편 자동 발행 규칙 (권장)

1. 매일 아침 스케줄 작업(📝 네이버 블로그 매일 1편 임시저장)이 `work/blog-draft-N/post.md` + `images/` 를 만듭니다.
2. 원고가 확정되면(사용자 확인 후) `scripts/import_draft.py` → `scripts/build_blog.py` → 커밋·푸시.
3. **카테고리는 번갈아 발행합니다.** 예: 월·수·금은 `case`(제작 케이스), 화·목은 `trend`(트렌드 · 인사이트),
   토요일은 그 주에 나온 뉴스·정책·트렌드를 묶은 `trend` 1편. 두 카테고리 모두 비어 있는 날이 없게 하는 것이 목표입니다.
4. 하루 두 편을 올릴 때는 `case` 1편 + `trend` 1편을 함께 올립니다(같은 날짜면 최신 글이 위로).
5. 제목은 카테고리별 공식을 따릅니다.
   - `case` : `[프로젝트 유형] 제작 사례 | [클라이언트·결과] — [핵심 방법]`
   - `trend` : `[키워드] [연도] | [담당자가 바로 쓸 수 있는 결론]`

### 자주 하는 실수

- `blog/` 폴더를 직접 고치면 다음 빌드에서 사라집니다. 반드시 `content/blog/` 를 고치세요.
- 새 글에 `cover.jpg` 가 없으면 목록 카드·OG 이미지가 깨집니다. 1200×675 JPG를 넣으세요.
- `assets/css/blog.css`·`assets/js/blog.js` 를 고쳤다면 `content/blog/_config.json` 의 `assetVersion` 을
  `20261218b` → `20261218c` 처럼 올려 주세요(브라우저 캐시).

## 3. 문의 폼

- `index.html` 의 폼은 **FormSubmit**(활성화 완료)을 통해 `acamstudio@naver.com` 으로 전송됩니다.
- 엔드포인트는 이메일 주소 대신 발급받은 코드(`680751af6ea3160509465e9b4cdff8a8`)를 사용합니다 —
  페이지 소스에 이메을 주소가 노출되지 않습니다. (`assets/js/main.js` 의 `FORM_ENDPOINT`,
  `index.html` 의 `<form action="...">` 두 곳)
- FormSubmit은 거절해도 HTTP 200 + `{"success":"false"}` 를 돌려주므로, 스크립트는 **본문의 success 값까지 확인**해
  실패 시에만 "메일로 보내기·전화하기" 패널을 보여줍니다. (예전에는 200만 보고 성공으로 처리하는 버그가 있었음)
- FormSubmit은 가끔 지연·장애가 있습니다(2026-12 기준 월 가용성 약 91%). 그래서 응답 제한시간을 9초로 두고,
  실패하면 입력 내용이 자동으로 크워진 메일 링크가 나옵니다.
- 서비스가 불안정하게 느껴지면 Web3Forms(액세스 키를 메일로 받는 방식, 계정 비밀번호 없음)나
  Google Forms로 바꿀 수 있습니다 — `FORM_ENDPOINT` 한 줄만 교체하면 됩니다.

## 4. 도메인 연결 (acamstudio.co.kr → GitHub Pages) — 2026-12-16 완료

도메인은 가비아에서 관리 중이며, 2026-12-16 아래와 같이 연결을 완료했습니다.

- **네임서버**: `ns.gabia.co.kr`, `ns1.gabia.co.kr`, `ns.gabia.net` (가비아 기본 네임서버로 변경)
- **DNS 레코드** (가비아 DNS 관리툴):
  - `A  @    185.199.108.153`
  - `A  @    185.199.109.153`
  - `A  @    185.199.110.153`
  - `A  @    185.199.111.153`
  - `CNAME  www  chaewoon-you.github.io.`
- **저장소 루트 `CNAME` 파일**: `acamstudio.co.kr`
- `index.html` 의 `canonical`, `og:url`, `og:image`, JSON-LD 안의 주소와 `robots.txt`·`sitemap.xml`·`llms.txt` 주소를 `https://acamstudio.co.kr/` 로 갱신 완료.
- GitHub 저장소 → Settings → Pages → **Custom domain** `acamstudio.co.kr` 및 **Enforce HTTPS** 설정.

> 참고: 기존 네임서버(Google Cloud DNS, `ns-cloud-d1~d4.googledomains.com`)에 있던 크리에이터링크용
> `A @ → 34.160.148.50` 레코드는 가비아 네임서버로 전환하면서 더 이상 사용되지 않습니다.

## 6. 배포 방식 (현재 / 옵션)

현재는 **브랜치 배포**를 사용합니다. Settings → Pages → Source: *Deploy from a branch* → Branch: `main` / `/ (root)`.
`main` 에 푸시하면 1~2분 뒤 자동 반영됩니다.

`.github/workflows/deploy.yml`(GitHub Actions 배포) 방식도 준비되어 있습니다. 이 파일은 저장소에
`docs/deploy-workflow.yml` 로 보관되어 있는데, 처음 푸시할 때 권한 제한으로 `.github/workflows/`에
올리지 못했기 때문입니다. Actions 배포로 바꾸고 싶다면:

1. GitHub 웹에서 `Add file → Create new file` → 파일 이름 `.github/workflows/deploy.yml`
2. `docs/deploy-workflow.yml` 내용을 그대로 붙여넣고 Commit
3. Settings → Pages → Source 를 **GitHub Actions** 로 변경

## 7. 검색 최적화 (SEO · GEO)

| 파일 | 역할 |
| --- | --- |
| `llms.txt` | AI 검색·요약 엔진(ChatGPT·Perplexity·Gemini 등)이 인용할 수 있는 공식 사이트 요약 |
| `index.html` 의 JSON-LD | Organization · ProfessionalService/LocalBusiness · WebSite · FAQPage · BreadcrumbList · OfferCatalog |
| `sitemap.xml` / `robots.txt` | 검색엔진 수집 경로 (robots.txt에 llms.txt·sitemap 명시) |
| `assets/img/og-image-v3.jpg` | 검색·SNS 공유 썸네일 (1200×630, 다크 시네마 카메라 세트) |

### 검색엔진 등록 (도메인 연결 후 1회)

1. **구글 서치콘솔** — https://search.google.com/search-console → 속성 추가 → `acamstudio.co.kr`
   → "HTML 태그" 방식을 고르면 `<meta name="google-site-verification" content="...">` 코드가 나옵니다.
   `index.html` 의 주석 처리된 자리에 붙여넣고 커밋 → 소유권 확인 → **Sitemaps** 에 `sitemap.xml` 제출.
2. **네이버 서치어드바이저** — https://searchadvisor.naver.com → 웹사이트 등록 → "HTML 태그" 방식
   → `<meta name="naver-site-verification" content="...">` 를 같은 방식으로 붙여넣기 → 수집 요청 + 사이트맵 제출.
3. (선택) **빙 웹마스터도구** — 같은 방식으로 `<meta name="msvalidate.01">`.

> 구글은 도메인 소유권을 DNS TXT 레코드로도 확인할 수 있습니다. 도메인 연결 후에는 그 방법이 더 간단합니다.

### 문구를 고칠 때 키워드 가이드
- 제목(H1)·첫 문단에는 `영상제작 · 홍보영상 · 유튜브 제작 · 홈페이지 제작 · 상세페이지·교재 디자인 · 수원·안산·수도권` 중 2~3개를 자연스럽게 넣습니다.
- `llms.txt` 의 서비스·레퍼런스·FAQ는 사이트 내용을 바꾸면 함께 갱신합니다.

## 8. 마케팅 추적 ID 설정 (GA4 · Meta Pixel · Google Ads · 네이버)

`data/marketing.json` 한 파일만 고치면 됩니다. **ID가 비어 있으면 아무 스크립트도 로드되지 않습니다.**

```json
{
  "ga4": "G-XXXXXXXXXX",
  "googleAds": "AW-XXXXXXXXX",
  "metaPixel": "123456789012345",
  "naverAnalytics": "네이버 애널리틱스 사이트 ID",
  "naverAdscript": "네이버 광고 스크립트 ID",
  "debug": false
}
```

### 자동으로 수집되는 전환 이벤트

| 이벤트 | 발생 시점 |
| --- | --- |
| `click_cta` | `프로젝트 문의`·상담 버튼 클릭 |
| `generate_lead` | 문의 폼 전송 성공 |
| `lead_fallback` | 폼 전송 실패 후 "메일로 보내기" 클릭 |
| `click_call` / `click_email` | 전화·메일 링크 클릭 |
| `view_portfolio_video` | 포트폴리오 영상 모달 열기 (video_id 포함) |
| `view_portfolio_gallery` | 교재 갤러리 열기 |
| `filter_portfolio` | 카테고리 필터 선택 |
| `load_more_works` | 더보기 클릭 |

- GA4 관리 화면에서 `generate_lead` 를 **전환**으로 지정하면 유입 채널별 문의 전환을 볼 수 있습니다.
- 브라우저 콘솔에서 `acamTrack('test_event', {a:1})` 로 바로 테스트할 수 있습니다.
- `debug: true` 로 두면 발생한 이벤트가 콘솔에 찍힙니다.


## 9. 2026-12 리뉴얼 구성 (시네마틱 · 셔터 · 3D 쇼케이스)

- **컨셉**: 딥 웜블랙(`#0c0b09`) + 골드(`#c9a96a`), 큰 이미지·영상 중심의 다크 시네마틱.
- **헤더/드로어**: 왼쪽 햄버거 → 전체 화면 드로어(섹션 7개 + 10개 카테고리 바로가기 + 미리보기 이미지). 우측 상단 `프로젝트 문의`.
- **히어로**: 7장 슬라이드(켄번즈 크로스페이드), REC 메타, 시네마틱 헤드라인, 숫자 KPI(1000+/28+/10+ yrs/2021~).
- **WHAT WE SHOOT (`#fields`)**: 10개 필드 목록. 데스크톱은 3.6초 자동 순환 + 호버 시 해당 대형 스테이지 이미지 전환, 모바일은 스크롤 위치에 따라 활성 행 전환. 행을 누르면 `#works`의 해당 필터로 바로 이동.
- **SELECTED WORKS (`#selected`)**: CSS 3D 링(원근·후면 숨김·기울기). 드래그/터치 스와이프, 좌우 버튼·점·키보드(←/→) 지원. 카드를 누르면 영상 모달 재생.
- **PORTFOLIO ARCHIVE (`#works`)**: FEATURED 2026 3장 + 10개 필터 칩(전체 258) + 12개씩 더보기.
- **WHY ACAM STUDIO (`#why`)**: Q01~Q04 핵심 질문 4개(행사 현장·원팀·대형 프로젝트·납품).
- **PARTNER & CLIENTS**: 기존 28개 화이트 로고월 유지. **CAREER**: 연혁·수상·강의·MOU 유지.
- **CONTACT (`#contact`)**: `Let's make your scene.` + 24시간(영업일 기준) 회신 카피, 연락처·이메일 중 하나만 입력해도 되는 문의 폼(FormSubmit 동일).
- **셔터 이펙트**: 페이지 로드 시 셔터가 열리고, 모달 열기/닫기·필터 변경 시 셔터 블링크·조리개 링·포커스 브래킷이 재생됩니다. `prefers-reduced-motion` 사용자는 모든 모션·셔터를 끕니다.
- **필름 그레인/라이트리크**: 저해상도 캔버스(약 12fps) + CSS 블러 블롭으로 가볍게 구현. 탭이 숨겨지면 그리기를 멈춥니다.


## 5. 로컬에서 미리 보기

```bash
cd acamstudio-web
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080 접속
```

---

© 2021–2026 ACAM STUDIO. 상호명 : 에이캠스튜디오 | 대표 : 유채운 | 사업자등록번호 : 227-14-62670
