# 개발 현황 (Dev_status)

> ✅ 완료 · 🧪 모의 테스트만 완료(실제 계정 연결 전) · ⬜ 할 일

## 변경 이력

### v0.1 ~ v0.4 — 첫 번째 사이트 (2026.12.7 ~ 12.8)
- ✅ 화이트 · 실버 · 핑크 방향, 고정 세로 내비게이션, 3페이지 구조(index · project · about)
- ✅ 상세 템플릿 A/B/C, 이미지 확대, 이전/다음 작품, 비공개 숨김, Vimeo 검증
- ✅ `data/projects.json` 기반 데이터, Google Forms → Sheets → Apps Script → GitHub 자동 발행 (`Code.gs`, `CreateForm.gs`)
- ✅ GitHub 저장소 업로드, GitHub Pages 배포

### v1.0 — 새 포트폴리오 사이트로 교체 (2026.12.21)
- ✅ 새 디자인: 한 페이지 앱(홈 · 작품 · 상세 · About · Contact), 플로팅 콜라주, 번호 그리드, Grid/List 보기, 모바일 독
- ✅ 실제 작품 12개 등록: 일러스트 5 · 브랜딩 2 · 마케팅 2 · 편집/인쇄 3
- ✅ 디자인 수정: 메인 인트로 영상(콜라주 영역 안에서만 재생), 핑크 보정 메인 이미지, LEGO Ad video(영상 파일) 추가
- ✅ 작품 데이터를 `app.js`에서 `data/projects.json`으로 분리 (+ 폴더에서 바로 열 수 있도록 `data/projects.js`)
- ✅ 데이터 표시 시 escape 처리, 이미지 경로 · 링크 · Vimeo 주소 검증, `visibility` 비공개 숨김
- ✅ Vimeo 영상 블록(16:9 · 9:16 · 1:1), Tools · Links 표시, 이미지 없는 작품용 대체 화면
- ✅ 카테고리 필터 자동 확장 (Motion 등 새 분야가 생기면 필터 추가)
- ✅ About · Contact에 이메일 · Instagram · GitHub 직접 표시 (이전 사이트 링크 제거)
- ✅ 브라우저 확인(Playwright, 임시 이미지·영상): 인트로 재생과 종료 · 홈 · 필터 · 상세 · LEGO 영상 · 폼 작품 A/B/C · Vimeo · 비공개 · 모바일 · 폴더에서 열기
- 🧪 `Code.gs` v2: 새 데이터 형식, **직접 만든 작품은 유지하고 폼 작품만 교체**, 저장소에 JSON이 없으면 발행 중단, 폼 질문 업데이트 메뉴
  - Node 모의 테스트 18개 통과 (데이터 변환, 레이아웃 매핑, 병합, 기존 JSON 읽기, 커밋 구성, Git SHA)

## 할 일
- ⬜ GitHub Desktop으로 저장소를 새 사이트로 교체 (README 4번)
- ⬜ Apps Script에 `Code.gs` v2 붙여넣기 → 폼 질문 업데이트 → 설정 확인 → 트리거 설치
- ⬜ 테스트 작품 제출 → 발행 로그 · 커밋 · 사이트 반영 확인
- ⬜ 수정 / 비공개 전환 / 삭제 실제 확인
- ✅ 영상 작품 1개: LEGO Ad video
- ⬜ 폼으로 Vimeo 영상 작품을 등록해 자동 발행까지 확인 (선택, 과제 안내는 Vimeo 사용을 권장)
- ⬜ 휴대폰 실기기 화면 캡처
- ⬜ 최종 링크 · 콘텐츠 점검

## 현재 한계
- Apps Script에는 이미지 크기 줄이기 기능이 없어, 큰 이미지는 업로드 전에 1MB 이하로 줄이는 것을 권장합니다.
- 직접 만든 작품을 고칠 때는 `data/projects.json`을 직접 수정해야 합니다.
