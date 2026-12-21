/**
 * 포트폴리오 작품 등록 폼 자동 생성 (한 번만 실행)
 *
 * 사용법
 *   1. https://script.google.com 접속 › 새 프로젝트
 *   2. 이 파일 내용을 전부 붙여넣고 저장
 *   3. 위쪽 함수 선택에서 createPortfolioForm 을 고르고 ▶ 실행 → 권한 허용
 *   4. 아래쪽 "실행 로그"에 나온 폼 편집 주소 / 응답 시트 주소를 엽니다.
 *
 * 만들어지는 것
 *   - 질문 19개 (제목 · 선택지 · 필수 여부가 README 6-1 표와 동일)
 *   - 응답이 저장되는 새 스프레드시트 (폼에 자동 연결)
 *
 * 직접 추가해야 하는 것 (Apps Script로는 파일 업로드 질문을 만들 수 없음)
 *   - '대표 이미지', '상세 이미지' 파일 업로드 질문 2개
 *     → 폼의 "📷 이미지 업로드" 안내 부분 바로 아래에 추가하세요.
 */
function createPortfolioForm() {
  const form = FormApp.create('KIM KYUNGWON — 포트폴리오 작품 등록');
  form.setDescription(
    '포트폴리오 웹사이트(kimkyungwon111.github.io/portfolio)에 작품을 등록합니다.\n' +
    '제출하면 자동으로 GitHub에 발행되며, 사이트 반영까지 1~3분 걸립니다.\n' +
    '공개하면 안 되는 작품은 마지막 질문에서 "비공개"를 선택하세요.'
  );
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);
  form.setLimitOneResponsePerUser(false);
  form.setProgressBar(false);
  form.setConfirmationMessage('등록되었습니다. 1~3분 뒤 사이트에서 확인하세요. 문제가 있으면 응답 시트의 "발행 로그"를 확인하세요.');

  // ---- 기본 정보 ----
  form.addTextItem().setTitle('작품 제목').setRequired(true);
  form.addTextItem().setTitle('부제목').setHelpText('한 줄 설명. 예: A study of everyday forms');
  form.addMultipleChoiceItem().setTitle('카테고리').setRequired(true)
    .setChoiceValues(['ILLUSTRATION', 'BRANDING', 'MARKETING', 'EDITORIAL & PRINT', 'MOTION']);
  form.addTextItem().setTitle('제작 연도').setRequired(true).setHelpText('예: 2026')
    .setValidation(FormApp.createTextValidation()
      .setHelpText('1900~2100 사이의 연도를 숫자로 입력하세요.')
      .requireNumberBetween(1900, 2100).build());

  // ---- 설명 ----
  form.addParagraphTextItem().setTitle('프로젝트 소개').setRequired(true).setHelpText('작품을 1~3문장으로 소개해주세요.');
  form.addParagraphTextItem().setTitle('영문 소개').setHelpText('선택. 상세 페이지에 소개 아래 영어로 함께 표시됩니다.');
  form.addParagraphTextItem().setTitle('디자인 콘셉트');
  form.addParagraphTextItem().setTitle('제작 과정').setHelpText('단계를 → 로 구분하면 번호 목록으로 표시됩니다. 예: 조사 → 스케치 → 완성');
  form.addTextItem().setTitle('제작 도구').setHelpText('쉼표로 구분. 예: Illustrator, Photoshop');
  form.addTextItem().setTitle('역할').setHelpText('예: Concept, graphic design');
  form.addTextItem().setTitle('작업 분야').setHelpText('상세 페이지의 Discipline 칸. 예: Brand identity / Character / Web');

  // ---- 이미지 (파일 업로드 질문은 직접 추가) ----
  form.addSectionHeaderItem().setTitle('📷 이미지 업로드')
    .setHelpText('[폼 만든 사람에게] 이 안내 바로 아래에 파일 업로드 질문 2개를 추가하세요:\n' +
      '① 대표 이미지 — 특정 파일 형식만 허용: 이미지 / 최대 파일 수 1 / 최대 파일 크기 10MB\n' +
      '② 상세 이미지 — 특정 파일 형식만 허용: 이미지 / 최대 파일 수 5 / 최대 파일 크기 10MB\n' +
      '추가한 뒤 이 안내 문구는 "JPG · PNG · WebP, 1MB 이하 권장" 정도로 바꿔도 됩니다.');
  form.addParagraphTextItem().setTitle('이미지 캡션').setHelpText('상세 이미지 순서대로 한 줄에 하나씩 적어주세요.');
  form.addParagraphTextItem().setTitle('외부 링크').setHelpText('한 줄에 하나. "이름 | https://주소" 형식. 예: Behance | https://behance.net/...');

  // ---- 표시 방식 ----
  form.addMultipleChoiceItem().setTitle('레이아웃').setRequired(true)
    .setHelpText('A: 이미지 중심 기본형 · B: 2열 펼침면 그리드(책·인쇄물) · C: 발표 슬라이드형(이미지를 한 장씩 크게)')
    .setChoiceValues(['A — 비주얼 갤러리', 'B — 에디토리얼', 'C — 프로젝트 설명형']);

  // ---- 영상 ----
  form.addMultipleChoiceItem().setTitle('작품 유형').setRequired(true)
    .setChoiceValues(['이미지', '동영상', '이미지 + 동영상']);
  form.addTextItem().setTitle('Vimeo 영상 주소').setHelpText('동영상 작품만. 예: https://vimeo.com/123456789 (비공개 링크는 뒤의 해시까지 그대로)');
  form.addMultipleChoiceItem().setTitle('영상 비율').setChoiceValues(['16:9', '9:16', '1:1']);
  form.addParagraphTextItem().setTitle('영상 설명');

  // ---- 공개 ----
  form.addMultipleChoiceItem().setTitle('공개 여부').setRequired(true)
    .setHelpText('비공개 작품은 웹사이트와 공개 저장소에 올라가지 않습니다.')
    .setChoiceValues(['공개', '비공개']);

  // ---- 응답 시트 연결 ----
  const sheet = SpreadsheetApp.create('KIM KYUNGWON — 포트폴리오 작품 등록 (응답)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  Logger.log('✅ 폼을 만들었습니다.');
  Logger.log('폼 편집 주소: ' + form.getEditUrl());
  Logger.log('폼 제출 주소: ' + form.getPublishedUrl());
  Logger.log('응답 시트 주소: ' + sheet.getUrl());
  Logger.log('다음 단계: ① 폼 편집 주소에서 파일 업로드 질문 2개 추가 ② 응답 시트에서 확장 프로그램 › Apps Script 에 Code.gs 붙여넣기');
}
