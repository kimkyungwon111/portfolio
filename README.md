# KIM KYUNGWON — Portfolio

**A COLLECTION OF EXPERIMENTS.**
Google Forms로 작품을 등록하면 Apps Script가 GitHub에 자동 발행하고, GitHub Pages에서 디자인 템플릿이 적용된 포트폴리오로 공개되는 웹사이트입니다.

- 배포 주소: https://kimkyungwon111.github.io/portfolio/
- 저장소: https://github.com/kimkyungwon111/portfolio
- 과목: P-실무 프로젝트 (가천대학교 시각디자인)

---

## 1. 전체 구조

```text
Google Forms ─▶ Google Drive (이미지 원본) + Google Sheets (작품 정보) + Vimeo URL
                                   │
                                   ▼
                       Apps Script (scripts/Code.gs)
             공개 작품만 선별 · 검증 · 이미지 웹용 사본 생성
                                   │  GitHub API (하나의 커밋)
                                   ▼
                GitHub 저장소 ─▶ GitHub Pages (자동 재배포)
```

| 역할 | 담당 |
|---|---|
| 디자인 | HTML 구조, CSS 변수 기반 디자인 시스템, 반응형 레이아웃 |
| 콘텐츠 관리 | Forms 입력, Drive 이미지 원본, Sheets 메타데이터, Vimeo 영상 |
| 배포 | Apps Script → GitHub (`data/projects.json`, `assets/projects/`) → Pages |

### 디자인 콘셉트
- 키워드: 실험, 아카이브, 형태 연구
- 팔레트: 화이트 / 실버 / 핑크 (`css/style.css` 상단 CSS 변수)
- 서체: Manrope(제목·본문), DM Mono(라벨·메타 정보), Georgia Italic(강조)
- 레이아웃: 데스크톱은 왼쪽 고정 세로 내비게이션, 모바일은 상단 가로 내비게이션. 비대칭 2열(넓은 화면 3열) 작품 그리드

## 2. 폴더 구조

```text
.
├── index.html          # 메인: 히어로 + 작품 갤러리 + 카테고리 필터
├── project.html        # 작품 상세 (project.html?id=01) — A/B/C 템플릿
├── about.html          # 소개 + 연락처
├── css/style.css       # 디자인 시스템 · 반응형
├── js/common.js        # 공통: 데이터 로딩, 공개 작품 선별, 입력 검증, DOM 생성
├── js/main.js          # 갤러리 · 필터
├── js/project.js       # 상세 템플릿 · 이미지 확대(라이트박스) · 이전/다음 작품
├── data/projects.json  # 공개 작품 데이터 (Apps Script가 자동 생성)
├── assets/projects/    # 웹 게시용 이미지 사본 (Apps Script가 자동 생성)
├── scripts/Code.gs     # Apps Script 발행 코드 (시트에 붙여넣어 사용)
├── .nojekyll
├── README.md
└── Dev_status.md       # 개발 이력
```

## 3. 웹사이트 기능

- **갤러리**: 카테고리 필터(GRAPHIC · ILLUSTRATION · BRANDING · EDITORIAL · MOTION), 개수 자동 표시, 작품 없는 카테고리 비활성화
- **상세 페이지 템플릿** (폼에서 작품마다 선택)
  - **A — 비주얼 갤러리**: 큰 이미지 중심, 정보는 간결하게
  - **B — 에디토리얼**: 왼쪽 고정 텍스트 + 오른쪽 이미지·캡션
  - **C — 프로젝트 설명형**: 정보 표 + 번호가 붙은 섹션(개요 · 콘셉트 · 과정 · 영상 · 결과물)
- 빈 항목은 표시하지 않음
- 이미지 지연 로딩, 클릭 시 확대(← → 키로 넘김, Esc로 닫기), 이전/다음 작품 이동
- **Vimeo 영상**: 이미지 / 동영상 / 이미지+동영상 작품 지원, 비율 16:9 · 9:16 · 1:1, 자동재생 없음
- **보안**: 작품 데이터는 `textContent` 등 안전한 DOM API로만 표시. 이미지 경로·외부 링크·Vimeo 주소 검증. `visibility`가 `public`이 아닌 작품은 표시하지 않음

## 4. 로컬에서 실행하기

`data/projects.json`을 불러오기 때문에 `index.html`을 더블클릭해서 열면 작품이 보이지 않습니다(브라우저 보안 정책). 로컬 서버로 여세요.

```bash
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000` 접속. VS Code의 Live Server 확장도 사용할 수 있습니다.

---

## 5. GitHub Pages 배포

1. GitHub에서 **New repository** → 이름 `portfolio` → **Public** → Create repository
2. 저장소 화면의 **uploading an existing file** (또는 **Add file › Upload files**)에서 이 폴더 **안의** 파일·폴더 전체를 끌어다 놓고 **Commit changes**
   - `index.html`이 저장소 최상위에 있어야 합니다.
3. **Settings › Pages** → Source: **Deploy from a branch** → Branch: **main** / **(root)** → **Save**
4. 1~3분 후 `https://kimkyungwon111.github.io/portfolio/` 에서 확인

> GitHub Pages는 변경 후 재배포 과정이 있어 즉시 반영되지 않을 수 있습니다(보통 1~3분). 상단 **Actions** 탭에서 배포 진행 상황을 볼 수 있습니다.

---

## 6. 자동 등록 시스템 설정 (Google Forms → GitHub)

### 6-1. Google Form 만들기

[Google Forms](https://forms.google.com/)에서 빈 양식을 만들고 아래 질문을 추가합니다.
**질문 제목은 표와 똑같이 입력하세요.** Apps Script가 시트의 머리글(질문 제목)로 항목을 찾습니다. 제목을 바꾸고 싶다면 `Code.gs` 상단 `FIELDS`도 같이 바꿔야 합니다.

| 질문 제목 | 유형 | 필수 | 선택지 / 입력 안내 |
|---|---|---|---|
| 작품 제목 | 단답형 | ✔ | |
| 부제목 | 단답형 | | |
| 카테고리 | 객관식 | ✔ | `GRAPHIC` / `ILLUSTRATION` / `BRANDING` / `EDITORIAL` / `MOTION` |
| 제작 연도 | 단답형(숫자) | ✔ | 예: 2026 |
| 프로젝트 소개 | 장문형 | ✔ | |
| 디자인 콘셉트 | 장문형 | | |
| 제작 과정 | 장문형 | | 단계를 `→`로 구분하면 번호 목록으로 표시. 예: `조사 → 스케치 → 완성` |
| 제작 도구 | 단답형 | | 쉼표로 구분. 예: `Illustrator, Photoshop` |
| 역할 | 단답형 | | 예: `Concept, graphic design` |
| 대표 이미지 | 파일 업로드 | | 이미지만 허용, 파일 1개, 최대 10MB (권장 1MB 이하) |
| 상세 이미지 | 파일 업로드 | | 이미지만 허용, 파일 최대 5개 |
| 이미지 캡션 | 장문형 | | 상세 이미지 순서대로 **한 줄에 하나씩** |
| 외부 링크 | 장문형 | | 한 줄에 하나. `이름 \| https://주소` 형식. 예: `Behance \| https://behance.net/...` |
| 레이아웃 | 객관식 | ✔ | `A — 비주얼 갤러리` / `B — 에디토리얼` / `C — 프로젝트 설명형` |
| 작품 유형 | 객관식 | ✔ | `이미지` / `동영상` / `이미지 + 동영상` |
| Vimeo 영상 주소 | 단답형 | | 예: `https://vimeo.com/123456789` |
| 영상 비율 | 객관식 | | `16:9` / `9:16` / `1:1` |
| 영상 설명 | 장문형 | | |
| 공개 여부 | 객관식 | ✔ | `공개` / `비공개` |

양식 설정:
- **설정 › 응답**: "로그인 필요"를 켜고, 응답자를 본인(또는 지정된 사용자)으로 제한합니다. 파일 업로드 질문을 쓰면 응답자는 Google 계정 로그인이 필요합니다. 학교 계정은 업로드 정책을 확인하세요.
- 이미지는 JPG / PNG / WebP / GIF만 사이트에 표시됩니다. (아이폰 HEIC는 변환 후 업로드)

### 6-2. 응답 시트 연결

1. 폼 편집 화면 **응답** 탭 → **Sheets에 연결** (스프레드시트 아이콘) → 새 스프레드시트 만들기
2. 시트의 공유 설정은 본인만 유지합니다.
3. 시트에 작품 순서를 직접 정하고 싶다면 오른쪽에 `정렬 순서` 열을 추가하고 숫자를 적습니다(작을수록 앞). 비워두면 최근 등록 순입니다.

> 스크립트가 처음 실행되면 시트 오른쪽에 `ID`, `등록 시간`, `수정 시간`, `내용 해시` 열을 자동으로 추가합니다. **`ID` 값은 사이트 주소(project.html?id=01)에 쓰이므로 바꾸지 마세요.**

### 6-3. GitHub 토큰 만들기

1. GitHub 오른쪽 위 프로필 › **Settings** › 맨 아래 **Developer settings** › **Personal access tokens** › **Fine-grained tokens** › **Generate new token**
2. 설정
   - Token name: `portfolio-apps-script`
   - Expiration: 학기 종료 이후 날짜 (만료되면 새로 만들어 교체)
   - Repository access: **Only select repositories** → `portfolio` 하나만
   - Permissions › Repository permissions › **Contents: Read and write** (나머지는 건드리지 않음)
3. **Generate token** → `github_pat_...` 토큰을 복사합니다. 이 화면을 벗어나면 다시 볼 수 없습니다.

> ⚠️ 토큰은 비밀번호와 같습니다. 코드, README, 시트 셀, 카카오톡 등에 붙여넣지 마세요. 아래 스크립트 속성에만 저장합니다.

### 6-4. Apps Script 설치

1. 응답 시트에서 **확장 프로그램 › Apps Script**
2. 기본 `Code.gs` 내용을 모두 지우고 이 저장소의 `scripts/Code.gs` 전체를 붙여넣고 저장(💾)
3. 왼쪽 **프로젝트 설정(⚙️)** › 맨 아래 **스크립트 속성** › **스크립트 속성 추가**

   | 속성 | 값 |
   |---|---|
   | `GITHUB_TOKEN` | 6-3에서 복사한 토큰 |
   | `GITHUB_OWNER` | `kimkyungwon111` |
   | `GITHUB_REPO` | `portfolio` |
   | `GITHUB_BRANCH` | `main` (생략 가능) |

4. 시트 탭으로 돌아와 **새로고침** → 상단에 **포트폴리오** 메뉴가 생깁니다.
5. **포트폴리오 › 설정 확인** 실행
   - 처음 실행하면 **권한 승인** 창이 뜹니다: 계정 선택 → "확인되지 않은 앱" 화면이면 **고급 › (안전하지 않음)으로 이동** → **허용**
     (본인이 만든 스크립트라서 나오는 안내입니다. 시트·Drive 읽기, 외부 서비스(GitHub) 연결, 트리거 권한을 요청합니다.)
   - 모든 항목에 ✓가 나오면 성공
6. **포트폴리오 › 폼 제출 트리거 설치** 실행 — 이제 폼이 제출될 때마다 자동으로 발행됩니다.

### 6-5. 테스트

1. 폼에서 테스트 작품을 하나 제출합니다 (공개 여부: `공개`).
2. 시트에 생긴 **발행 로그** 시트에서 `성공`을 확인합니다.
3. GitHub 저장소 **Commits**에 `Publish portfolio (폼 제출)...` 커밋이 생겼는지 확인합니다.
4. 1~3분 뒤 배포 주소에서 작품이 보이는지 확인합니다.

> **처음 발행하면 샘플 작품 5개와 `assets/projects/`의 샘플 이미지는 사라지고 시트의 작품으로 바뀝니다.** `data/projects.json`은 시트 기준으로 매번 새로 만들어집니다.

### 6-6. 수정 · 비공개 · 삭제

| 하고 싶은 일 | 방법 |
|---|---|
| 내용 수정 | 시트에서 셀을 고친 뒤 **포트폴리오 › 지금 전체 동기화** |
| 비공개로 전환 | 시트에서 `공개 여부`를 `비공개`로 바꾸고 전체 동기화 → 사이트·JSON·이미지에서 제거 |
| 삭제 | 시트에서 행을 삭제하고 전체 동기화 |
| 순서 변경 | `정렬 순서` 열에 숫자 입력 후 전체 동기화 |

> ⚠️ 공개 저장소에 한 번 올라간 이미지·내용은 삭제해도 **Git 이력에 남습니다.** 개인정보나 공개하면 안 되는 작품은 처음부터 `비공개`로 등록하세요.

### 6-7. 발행 방식 (Code.gs 동작)

1. `LockService`로 동시에 두 번 발행되지 않게 막습니다.
2. 시트의 모든 행을 읽어 필수 항목·카테고리·링크·Vimeo 주소를 검증하고, **`공개`인 작품만** 데이터로 만듭니다. (공개 여부가 비어 있으면 안전하게 비공개로 처리)
3. Drive 이미지 원본을 확인(형식·용량)하고 `assets/projects/<ID>/cover.jpg`, `detail-1.jpg`… 로 웹 게시용 사본을 만듭니다.
4. 저장소의 현재 파일과 **Git blob SHA**를 비교해 **바뀐 파일만** 업로드합니다. 내용이 같으면 커밋하지 않습니다.
5. 새 파일 · 바뀐 파일 · 삭제할 파일을 **하나의 커밋**으로 묶고, 마지막에 브랜치를 갱신합니다(`force: false`). 중간에 실패하면 브랜치가 바뀌지 않아 **사이트는 이전 상태 그대로** 유지됩니다.
6. 결과와 경고(이미지 용량, 잘못된 링크 등)는 **발행 로그** 시트와 Apps Script 실행 기록에 남깁니다.

---

## 7. Vimeo 영상 등록

1. [Vimeo](https://vimeo.com/)에 영상을 업로드합니다.
2. 영상 설정에서 **공개 범위**와 **외부 사이트 임베드 허용**을 확인합니다. (비공개 링크는 `https://vimeo.com/123456789/abcdef` 처럼 해시가 붙은 주소를 그대로 입력)
3. 폼에서 `작품 유형`을 `동영상` 또는 `이미지 + 동영상`으로 고르고, `Vimeo 영상 주소`, `영상 비율`, `영상 설명`을 입력합니다. 목록 썸네일로 쓸 `대표 이미지`도 첨부합니다.
4. 영상 원본은 GitHub에 올리지 않습니다. 사이트는 검증된 주소로 `player.vimeo.com/video/ID` 플레이어만 불러옵니다.
5. 배포된 사이트에서 재생 · 전체화면 · 모바일 세로 비율을 확인합니다.

> 주소가 잘못되었거나 비어 있으면 상세 페이지에 `VIDEO COMING SOON`이 표시되고, 발행 로그에 경고가 남습니다. Vimeo 무료 요금제의 저장 용량과 임베드 옵션은 계정에 따라 다를 수 있습니다.

---

## 8. 문제 해결

| 증상 | 원인 · 해결 |
|---|---|
| 사이트가 404 | `index.html`이 저장소 최상위가 아님. 또는 Pages 설정 전 / 배포 중(1~3분 대기) |
| "Projects could not be loaded" | `data/projects.json`이 없거나 JSON 문법 오류. 로컬이라면 서버로 열기(4번 참고) |
| 포트폴리오 메뉴가 안 보임 | 시트 새로고침. Apps Script를 **응답 시트에서** 열었는지 확인 |
| 발행 로그: `401` | 토큰이 틀렸거나 만료 → 새 토큰을 만들어 `GITHUB_TOKEN` 교체 |
| 발행 로그: `403` | 토큰 권한 부족 → Contents: **Read and write** 확인 |
| 발행 로그: `404` | `GITHUB_OWNER` / `GITHUB_REPO` / `GITHUB_BRANCH` 오타, 또는 토큰에 이 저장소가 선택되지 않음 |
| 발행 로그: `422` | 발행 중 저장소가 바뀜 → 전체 동기화를 다시 실행 |
| 이미지가 안 보임 | HEIC 등 지원하지 않는 형식이거나 10MB 초과 → 발행 로그의 경고 확인 |
| 영상이 안 보임 | Vimeo 임베드 허용 여부, 비공개 해시 포함 여부 확인 |

---

## 9. 보안 원칙

- GitHub 토큰은 Apps Script **스크립트 속성**에만 저장합니다. 저장소에는 토큰이 없습니다.
- 토큰은 이 저장소 하나, Contents 쓰기 권한만, 만료일 지정.
- 비공개 작품은 `projects.json`에도 들어가지 않습니다. (공개 저장소는 누구나 파일을 열어볼 수 있기 때문)
- 응답 시트와 Drive 원본 폴더는 본인만 접근하도록 유지합니다.
- 사이트는 데이터를 HTML로 해석하지 않고(`textContent`), 이미지 경로·링크·Vimeo 주소를 검증한 뒤 사용합니다.

## 10. 검증 현황

| 항목 | 상태 |
|---|---|
| 정적 레이아웃 · 갤러리 · 상세 템플릿 A/B/C · 반응형 | ✅ 브라우저에서 검증 (1440px / 390px) |
| 비공개 작품 미표시, Vimeo 주소 검증, 라이트박스, 이전/다음 | ✅ 브라우저에서 검증 |
| `Code.gs` 데이터 변환 · Vimeo 검증 · Git SHA · 커밋 구성 로직 | ✅ Google 서비스 없이 모의 테스트 (32개 통과) |
| GitHub Pages 최초 배포 | ⬜ 실제 주소에서 확인 필요 |
| 폼/시트 연결 · Apps Script 실제 발행 | ⬜ 계정 연결 후 실제 검증 필요 |
| 등록 / 수정 / 삭제 / 비공개 전환 / 모바일 실기기 | ⬜ 실제 검증 필요 |

자세한 개발 이력은 [Dev_status.md](Dev_status.md)를 참고하세요.
