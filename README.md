# KIM KYUNGWON — A Collection of Experiments

김경원의 포트폴리오 웹사이트입니다. HTML/CSS/JavaScript 정적 사이트이고,
Google Forms로 작품을 등록하면 Apps Script가 GitHub에 자동으로 발행합니다.

- 배포 주소: https://kimkyungwon111.github.io/portfolio/
- 저장소: https://github.com/kimkyungwon111/portfolio
- 과목: P-실무 프로젝트 (가천대학교 시각디자인)

## 1. 구조

```text
Google Forms ─▶ Drive(이미지 원본) + Sheets(작품 정보) + Vimeo URL
                              │
                              ▼
                  Apps Script (scripts/Code.gs)
      공개 작품만 선별 · 검증 · 이미지 웹용 사본 · 직접 만든 작품과 합치기
                              │  GitHub API (하나의 커밋)
                              ▼
            GitHub 저장소 ─▶ GitHub Pages (자동 재배포)
```

```text
.
├── index.html            # 한 페이지 앱: 홈 · 작품 목록 · 상세 · About · Contact (#주소로 이동)
├── style.css             # 전체 디자인 · 반응형
├── app.js                # 화면 구성 · 필터 · 상세 템플릿 · 이미지 확대 · 데이터 불러오기
├── data/projects.json    # 작품 데이터 (직접 만든 작품 + 폼으로 등록한 작품)
├── data/projects.js      # 같은 내용. 폴더에서 index.html을 바로 열 때 사용
├── assets/               # 작품 이미지. 폼 작품 이미지는 assets/projects/<ID>/ 에 자동 저장
├── scripts/Code.gs       # 자동 발행 스크립트 (응답 시트에 붙여넣어 사용)
├── scripts/CreateForm.gs # 작품 등록 폼 + 응답 시트 자동 생성 (처음 한 번)
├── .nojekyll
├── README.md
└── Dev_status.md
```

## 메인 화면 구성
- 첫 접속 시 콜라주 영역에서만 6초 무음 인트로 영상(`assets/portfolio-intro.mp4`)이 재생되고, 끝나면 작품 카드가 차례로 나타납니다. Skip 버튼 · Esc로 건너뛸 수 있고, 동작 줄이기 설정을 켠 사용자에게는 재생하지 않습니다.
- 콜라주의 작품 4장은 핑크로 보정한 별도 이미지를 사용합니다: `home-hierarchy-pink.jpg`, `home-lyrics-pink.jpg`, `home-oav-pink.jpg`, `home-act-ii-pink.jpg`. 카테고리와 상세 페이지는 원본을 그대로 씁니다.
- Marketing의 **LEGO Ad video**는 `assets/lego-ad.mp4`와 `assets/lego-ad-cover-yellow.png`가 필요합니다.

> GitHub는 파일 하나가 **100MB**를 넘으면 받지 않습니다(웹 업로드는 25MB). 영상이 크면 Vimeo에 올리고 폼으로 Vimeo 주소를 등록하는 방식이 과제 안내와도 맞습니다.

## 2. 로컬에서 확인

압축을 풀고 `index.html`을 브라우저로 열면 됩니다. (`data/projects.js` 덕분에 서버 없이도 작품이 보입니다)
실제 배포 환경과 똑같이 보려면 `python3 -m http.server 8000` 후 `http://localhost:8000` 접속.

## 3. 작품 데이터 (`data/projects.json`)

- **직접 만든 작품**: `source` 항목이 없는 작품. Apps Script가 절대 지우거나 바꾸지 않습니다. 고치려면 이 파일을 직접 수정하세요. (수정 후 `data/projects.js`에도 같은 내용이 필요하면 폼 동기화를 한 번 실행하면 다시 만들어집니다)
- **폼으로 등록한 작품**: `"source": "form"`, ID는 `work-01`, `work-02` …. 시트 내용으로 매번 다시 만들어집니다.
- `"visibility": "private"`인 작품은 사이트에 표시되지 않습니다. 단, 저장소가 공개라 파일에서는 보이므로 폼 작품은 비공개면 아예 JSON에 넣지 않습니다.

| 항목 | 설명 |
|---|---|
| `id` | 주소에 쓰임 (`#project/work-01`) |
| `cat` | `illustration` · `branding` · `marketing` · `editorial` (+ 있으면 `motion`, `graphic` 필터가 자동으로 생김) |
| `title`, `ko`, `year`, `type` | 제목, 한글 부제, 연도, Discipline |
| `desc`, `en`, `idea` | 소개, 영문 소개, Concept & process |
| `img`, `alt` | 대표 이미지(`assets/` 뒤의 경로)와 대체 텍스트 |
| `gallery` | `[["이미지 경로", "캡션"], …]` |
| `deck` / `printGrid` | 상세 템플릿: 발표 슬라이드형 / 2열 펼침면 그리드 |
| `tools`, `links` | 상세 정보에 표시 |
| `video` | `assets/` 안의 영상 파일 (예: `lego-ad.mp4`). 직접 만든 작품용 |
| `vimeoUrl`, `videoRatio`, `videoDescription` | Vimeo 영상 (16:9 · 9:16 · 1:1). 폼으로 등록하는 영상 작품용 |

### 폼의 레이아웃 선택 → 상세 템플릿

| 폼 선택 | 사이트 템플릿 |
|---|---|
| A — 비주얼 갤러리 | 기본형. 일러스트 카테고리는 그림과 정보가 나란히 놓이는 형태 |
| B — 에디토리얼 | 2열 펼침면 그리드 (책 · 인쇄물) |
| C — 프로젝트 설명형 | 발표 슬라이드형 (이미지를 한 장씩 크게, 콘셉트를 먼저) |

## 4. GitHub에 올리기 (기존 저장소를 새 사이트로 바꾸기)

파일이 많아서 **GitHub Desktop**을 권장합니다. (웹 업로드는 한 번에 100개 제한)

1. https://desktop.github.com 설치 → GitHub 계정으로 로그인
2. **File › Clone repository** → `kimkyungwon111/portfolio` → 내 컴퓨터에 받기
3. 받은 폴더에서 `.git` 폴더(숨김)만 남기고 **기존 파일을 모두 삭제** (`about.html`, `project.html`, `css/`, `js/`, `data/`, `assets/`, `scripts/` 등)
4. 새 사이트 파일을 전부 복사해 넣기: `index.html`, `style.css`, `app.js`, `data/`, `assets/`(원본 이미지 전체), `scripts/`, `README.md`, `Dev_status.md`, `.nojekyll`
5. GitHub Desktop 왼쪽 아래 Summary에 `새 포트폴리오 사이트로 교체` 입력 → **Commit to main** → 위쪽 **Push origin**
6. 1~3분 뒤 배포 주소에서 확인. (Pages 설정은 이미 되어 있으므로 다시 할 필요 없음)

## 5. 자동 등록 시스템 설정

### 처음 설정하는 경우
1. `scripts/CreateForm.gs`를 [script.google.com](https://script.google.com) 새 프로젝트에 붙여넣고 `createPortfolioForm` 실행 → 폼과 응답 시트가 만들어짐
2. 폼의 **📷 이미지 업로드** 아래에 파일 업로드 질문 2개 추가: `대표 이미지`(이미지, 1개, 10MB) · `상세 이미지`(이미지, 5개, 10MB)
3. 아래 "이미 설정한 경우"의 2~5번 진행

### 이미 설정한 경우 (기존 폼 · 시트 · 토큰 그대로 사용)
1. GitHub에 새 사이트를 먼저 올립니다(4번). **`data/projects.json`이 저장소에 없으면 직접 만든 작품을 지키기 위해 발행이 멈춥니다.**
2. 응답 시트 › **확장 프로그램 › Apps Script** → 기존 코드를 지우고 새 `scripts/Code.gs` 전체를 붙여넣고 저장
3. 시트 새로고침 → **포트폴리오 › 폼 질문 업데이트 (새 사이트용)** 실행
   - 카테고리가 ILLUSTRATION · BRANDING · MARKETING · EDITORIAL & PRINT · MOTION 으로 바뀜
   - `작업 분야`, `영문 소개` 질문이 추가됨
   - 처음 실행하면 폼 수정 권한을 추가로 묻습니다 → 허용
4. **포트폴리오 › 설정 확인** → 모두 ✓ 인지 확인 (직접 만든 작품 수가 12개로 나와야 함)
5. **포트폴리오 › 폼 제출 트리거 설치** (이미 설치했다면 다시 해도 됨)

### GitHub 토큰 (처음 한 번)
GitHub › Settings › Developer settings › Personal access tokens › **Fine-grained tokens** › Generate new token
- Repository access: **Only select repositories** → `portfolio`
- Permissions: **Contents: Read and write**만
- 만료일 지정. 토큰은 Apps Script **스크립트 속성**의 `GITHUB_TOKEN`에만 저장 (`GITHUB_OWNER`=`kimkyungwon111`, `GITHUB_REPO`=`portfolio`)

### 수정 · 비공개 · 삭제
| 하고 싶은 일 | 방법 |
|---|---|
| 폼 작품 내용 수정 | 시트 셀 수정 → **포트폴리오 › 지금 전체 동기화** |
| 비공개 전환 | 시트에서 `공개 여부`를 `비공개`로 → 전체 동기화 (JSON과 이미지에서 제거) |
| 삭제 | 시트에서 행 삭제 → 전체 동기화 |
| 순서 | 시트에 `정렬 순서` 열을 만들고 숫자 입력 (작을수록 앞). 폼 작품은 항상 직접 만든 작품보다 앞에 표시 |

> ⚠️ 공개 저장소에 올라간 이미지와 내용은 삭제해도 Git 이력에 남습니다.

### 발행 방식
1. `LockService`로 동시에 두 번 발행되지 않게 막습니다.
2. 시트의 응답을 검증하고 `공개`인 작품만 데이터로 만듭니다. (공개 여부가 비어 있으면 비공개로 처리)
3. 저장소의 `data/projects.json`을 읽어 **직접 만든 작품은 그대로 두고** 폼 작품만 바꿉니다.
4. Drive 이미지 형식·용량을 확인하고 `assets/projects/<ID>/`에 웹용 사본을 만듭니다.
5. Git blob SHA로 비교해 **바뀐 파일만** 올리고, 새 파일·바뀐 파일·지울 파일을 **하나의 커밋**으로 묶습니다. 마지막에 브랜치를 갱신하므로(`force:false`) 중간에 실패하면 사이트는 이전 상태 그대로입니다.
6. 결과와 경고는 시트의 **발행 로그**에 남습니다.

## 6. 보안 원칙
- 토큰은 스크립트 속성에만. 저장소에는 토큰이 없습니다.
- 비공개 폼 작품은 JSON에도 들어가지 않습니다.
- 사이트는 데이터의 글자를 HTML로 해석하지 않도록 바꿔서(escape) 표시하고, 이미지 경로·링크·Vimeo 주소를 검증한 뒤 사용합니다.
- Vimeo는 공식 주소와 숫자 ID만 허용하고 자동재생하지 않습니다.

## 7. 문제 해결
| 증상 | 해결 |
|---|---|
| 작품이 하나도 안 보임 | `data/projects.json` 문법 오류 또는 파일 누락 |
| 발행 로그: `projects.json가 저장소에 없습니다` | 새 사이트 파일을 먼저 GitHub에 올리기 |
| 발행 로그: `401` / `403` / `404` | 토큰 만료 / 권한 부족 / 저장소 이름·토큰 대상 확인 |
| 이미지가 안 보임 | HEIC 등 지원하지 않는 형식 또는 10MB 초과 → 발행 로그 확인 |
| 영상이 안 보임 | Vimeo 임베드 허용 여부, 비공개 링크는 해시까지 입력했는지 확인 |
