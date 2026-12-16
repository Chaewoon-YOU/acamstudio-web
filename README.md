# 에이캠스튜디오 — 공식 홈페이지 (ACAM STUDIO)

영상 · 웹 · 디자인 · 마케팅을 한 곳에서 하는 올인원 제작 스튜디오 **에이캠스튜디오**의 공식 홈페이지입니다.
정적 사이트(HTML/CSS/JS)로 만들어져 **GitHub에 푸시하면 자동으로 배포**됩니다.

- 운영 주소(현재): https://chaewoon-you.github.io/acamstudio-web/
- 사용 도메인(연결 후): `acamstudio.co.kr`

---

## 1. 폴더 구조

```
acamstudio-web/
├── index.html              # 페이지 본문 (히어로·서비스·연혁·문의 폼 등 문구)
├── 404.html                # 없는 주소로 들어왔을 때
├── robots.txt  sitemap.xml # 검색엔진용
├── data/
│   ├── portfolio.json      # ★ 포트폴리오 76건 (제목·고객·분류·연도·유튜브 링크)
│   ├── career.json         # ★ 연혁·수상·강의·MOU
│   └── clients.json        # 고객사 로고 목록
├── assets/
│   ├── css/style.css       # 디자인 (색·타이포·레이아웃)
│   ├── js/main.js          # 데이터 렌더링·모달·폼 전송
│   └── img/
│       ├── clients/        # 고객사 로고 23개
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

- `category` 값: `video`(영상·광고) · `design`(웹·디자인·교재) · `campaign`(캠페인·공공) · `event`(행사·라이브)
- `type` 값: `video`(유튜브 재생) · `web`(외부 링크 새 창) · `gallery`(이미지 갤러리)
- 유튜브 ID는 주소 `youtu.be/` 뒤 또는 `watch?v=` 뒤 11자리입니다.
- 맨 위 `total` 숫자도 함께 고쳐 주세요.

### 연혁 추가
`data/career.json` 의 `years` 배열에서 해당 연도의 `items` 에 한 줄 추가합니다.
새 연도는 `{ "year": "2027", "group": "설명", "items": ["..."] }` 형태로 배열 맨 앞에 넣습니다.

### 이미지 교체
`assets/img/works/` 에 같은 파일명으로 덮어쓰면 그대로 반영됩니다.
권장 크기: 가로 1500~2000px, JPG 품질 80% 내외.

### 저장(배포) 방법
GitHub 웹에서 해당 파일을 열고 ✏️ → 수정 → **Commit changes** 를 누르면
1~2분 뒤 사이트에 자동 반영됩니다. (Actions 탭에서 배포 진행 상황 확인)

## 3. 문의 폼

- `index.html` 의 폼은 **FormSubmit** 을 통해 `acamstudio@naver.com` 으로 전송됩니다.
- **최초 1회**: 폼으로 첫 문의가 들어오면 FormSubmit이 `acamstudio@naver.com` 으로
  "Activate" 확인 메일을 보냅니다. 그 메일의 링크를 한 번 눌러야 이후 문의가 계속 도착합니다.
- 네트워크 오류 시에는 화면에 "메일로 바로 보내기" 링크가 나타나 메일 앱으로 연결됩니다.
- 수신 주소를 바꾸려면 `assets/js/main.js` 의 `const MAIL = '...'` 한 줄만 수정합니다.

## 4. 도메인 연결 (acamstudio.co.kr → GitHub Pages)

도메인은 가비아에서 구매·관리 중이며, 현재 네임서버가 Google Cloud DNS(`ns-cloud-d1~d4.googledomains.com`)로
되어 있습니다. **가비아 콘솔에서 연결하는 가장 간단한 순서**는 아래와 같습니다.

1. 가비아 → My가비아 → 서비스 관리 → 도메인 통합 관리툴 → `acamstudio.co.kr` 선택 → **네임서버**
   → 기존 `ns-cloud-d1~d4.googledomains.com` 을 지우고 가비아 기본 네임서버로 되돌립니다.
   (`ns.gabia.co.kr`, `ns1.gabia.co.kr`, `ns.gabia.net` — '가비아 네임서버' 체크 시 자동 입력)
2. 같은 화면의 **DNS 관리** 에서 아래 레코드를 추가/수정합니다.
   - 기존 `A @ → 34.160.148.50`(크리에이터링크) 레코드는 **삭제**
   - `A  @    185.199.108.153`
   - `A  @    185.199.109.153`
   - `A  @    185.199.110.153`
   - `A  @    185.199.111.153`
   - `CNAME  www  chaewoon-you.github.io.`
   - 기존 `_acme-challenge` CNAME(크리에이터링크용)은 삭제해도 됩니다.
3. GitHub 저장소 → Settings → Pages → **Custom domain** 에 `acamstudio.co.kr` 입력 → Save
4. DNS 전파(10분~48시간) 후 **Enforce HTTPS** 체크.
5. 저장소 루트에 `CNAME` 파일(`acamstudio.co.kr` 한 줄)이 자동 생성됩니다.

> 연결이 끝나면 `index.html` 의 `canonical`, `og:url`, `og:image`, JSON-LD 안의
> `https://chaewoon-you.github.io/acamstudio-web/` 주소를 `https://acamstudio.co.kr/` 로 바꿔 주세요.
> (`robots.txt` 의 Sitemap 주소, `sitemap.xml` 의 `loc` 도 함께)

**더 빠른 대안 — Google Cloud DNS 존을 그대로 쓰는 경우**
현재 네임서버(`ns-cloud-d1~d4.googledomains.com`)는 Google Cloud DNS입니다. 이 존이 본인 소유의
Google Cloud 프로젝트에 있다면, 네임서버를 건드리지 않고 **그 존에서** 위 A 레코드 4개와 `www` CNAME만
수정해도 됩니다(전파가 10분 내로 빠릅니다). Cloud DNS에 접근할 수 없다면 위 1~2번(가비아)으로 진행하세요.

**Cloudflare 경유** 방법도 있습니다.
가비아 네임서버를 Cloudflare로 지정 → Cloudflare DNS에 위 A 레코드 + `www` CNAME을 넣고
프록시(주황 구름)를 켜면 HTTPS·캐시·속도까지 함께 관리됩니다. (SSL 모드는 Full)

## 6. 배포 방식 (현재 / 옵션)

현재는 **브랜치 배포**를 사용합니다. Settings → Pages → Source: *Deploy from a branch* → Branch: `main` / `/ (root)`.
`main` 에 푸시하면 1~2분 뒤 자동 반영됩니다.

`.github/workflows/deploy.yml`(GitHub Actions 배포) 방식도 준비되어 있습니다. 이 파일은 저장소에
`docs/deploy-workflow.yml` 로 보관되어 있는데, 처음 푸시할 때 권한 제한으로 `.github/workflows/`에
올리지 못했기 때문입니다. Actions 배포로 바꾸고 싶다면:

1. GitHub 웹에서 `Add file → Create new file` → 파일 이름 `.github/workflows/deploy.yml`
2. `docs/deploy-workflow.yml` 내용을 그대로 붙여넣고 Commit
3. Settings → Pages → Source 를 **GitHub Actions** 로 변경

## 5. 로컬에서 미리 보기

```bash
cd acamstudio-web
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080 접속
```

---

© 2021–2026 ACAM STUDIO. 상호명 : 에이캠스튜디오 | 대표 : 유채운 | 사업자등록번호 : 227-14-62670
