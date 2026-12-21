/**
 * KIM KYUNGWON — Portfolio publishing script (v2, for the new site)
 * Google Form → Google Sheet → Apps Script → GitHub → GitHub Pages
 *
 * 이 스크립트는 "응답 시트"에 연결(컨테이너 바인딩)해서 사용합니다.
 *   Sheets 메뉴 › 확장 프로그램 › Apps Script 에 이 파일 내용을 붙여넣으세요.
 *
 * 하는 일
 *   1. 시트의 응답 중 '공개' 작품만 새 사이트 형식의 작품 데이터로 만든다.
 *   2. 저장소의 data/projects.json 을 읽어, 직접 만든 작품(source 표시 없음)은 그대로 두고
 *      폼으로 등록한 작품(source: "form")만 시트 내용으로 바꾼다.
 *   3. Drive 이미지는 웹 게시용 사본으로 assets/projects/<ID>/ 에 올린다.
 *   4. data/projects.json, data/projects.js(같은 내용, 폴더에서 바로 열 때 사용), 이미지를
 *      바뀐 것만 모아 GitHub에 "하나의 커밋"으로 발행한다.
 *      (blob → tree → commit → ref 갱신. 중간에 실패하면 ref가 바뀌지 않아 사이트는 이전 상태 그대로)
 *   5. 비공개 전환·행 삭제된 폼 작품은 다음 동기화에서 JSON과 이미지가 제거된다. (Git 이력에는 남음)
 *
 * 보안
 *   - GitHub 토큰은 절대 이 파일에 적지 않는다. 프로젝트 설정 › 스크립트 속성 에 GITHUB_TOKEN 으로 저장.
 *   - Fine-grained token, 이 저장소 하나만, Contents: Read and write, 만료일 지정.
 *
 * 스크립트 속성
 *   GITHUB_TOKEN (필수) · GITHUB_OWNER (필수, kimkyungwon111) · GITHUB_REPO (필수, portfolio) · GITHUB_BRANCH (선택, main)
 */

/* =========================================================================
 * 1. 설정 — Google Form 질문 제목 (시트 머리글이 이 문자열로 "시작"하면 인식)
 * ========================================================================= */
const FIELDS = {
  title: '작품 제목',
  subtitle: '부제목',
  category: '카테고리',
  year: '제작 연도',
  description: '프로젝트 소개',
  english: '영문 소개',          // v2에서 추가 (메뉴 › 폼 질문 업데이트)
  concept: '디자인 콘셉트',
  process: '제작 과정',
  tools: '제작 도구',
  role: '역할',
  discipline: '작업 분야',        // v2에서 추가
  cover: '대표 이미지',
  images: '상세 이미지',
  captions: '이미지 캡션',
  links: '외부 링크',
  layout: '레이아웃',
  visibility: '공개 여부',
  mediaType: '작품 유형',
  vimeoUrl: 'Vimeo 영상 주소',
  videoRatio: '영상 비율',
  videoDescription: '영상 설명',
  order: '정렬 순서'              // 선택: 시트에 직접 추가하는 열. 작을수록 앞
};
const SYSTEM_COLUMNS = { id: 'ID', createdAt: '등록 시간', updatedAt: '수정 시간', hash: '내용 해시' };

// 폼의 카테고리 → 사이트 카테고리 (새 사이트: illustration · branding · marketing · editorial, 필요하면 motion · graphic)
const CATEGORY_MAP = {
  'ILLUSTRATION': 'illustration', 'BRANDING': 'branding', 'MARKETING': 'marketing',
  'EDITORIAL': 'editorial', 'EDITORIAL & PRINT': 'editorial', 'MOTION': 'motion', 'GRAPHIC': 'graphic'
};
const CATEGORY_LABEL = { illustration: 'Illustration', branding: 'Branding', marketing: 'Marketing', editorial: 'Editorial & Print', motion: 'Motion', graphic: 'Graphic' };
const FORM_CATEGORY_CHOICES = ['ILLUSTRATION', 'BRANDING', 'MARKETING', 'EDITORIAL & PRINT', 'MOTION'];
const RATIOS = ['16:9', '9:16', '1:1'];
const MAX_DETAIL_IMAGES = 5;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const RECOMMENDED_IMAGE_BYTES = 1024 * 1024;
const IMAGE_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' };
const JSON_PATH = 'data/projects.json';
const JS_PATH = 'data/projects.js';
const ASSET_ROOT = 'assets/projects/';   // 폼 작품 이미지만 이 폴더에 둔다. 직접 넣은 assets/ 파일은 건드리지 않음
const ID_PREFIX = 'work-';
const LOG_SHEET = '발행 로그';

/* =========================================================================
 * 2. 메뉴 · 트리거
 * ========================================================================= */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('포트폴리오')
    .addItem('지금 전체 동기화 (GitHub 발행)', 'syncNow')
    .addItem('설정 확인', 'checkSetup')
    .addSeparator()
    .addItem('폼 질문 업데이트 (새 사이트용)', 'updateFormForNewSite')
    .addItem('폼 제출 트리거 설치', 'installTrigger')
    .addItem('폼 제출 트리거 제거', 'removeTriggers')
    .addToUi();
}

function installTrigger() {
  removeTriggers_();
  ScriptApp.newTrigger('onFormSubmitHandler').forSpreadsheet(SpreadsheetApp.getActive()).onFormSubmit().create();
  toast_('폼 제출 트리거를 설치했습니다. 이제 폼을 제출하면 자동으로 발행됩니다.');
}
function removeTriggers() { removeTriggers_(); toast_('폼 제출 트리거를 제거했습니다.'); }
function removeTriggers_() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'onFormSubmitHandler').forEach(t => ScriptApp.deleteTrigger(t));
}
function onFormSubmitHandler(e) { publish_('폼 제출'); }
function syncNow() { toast_(publish_('수동 동기화').message); }

/**
 * 메뉴: 연결된 폼을 새 사이트에 맞게 고친다. 여러 번 실행해도 안전.
 *  - '카테고리' 선택지를 ILLUSTRATION / BRANDING / MARKETING / EDITORIAL & PRINT / MOTION 으로
 *  - '작업 분야', '영문 소개' 질문이 없으면 추가
 */
function updateFormForNewSite() {
  const url = SpreadsheetApp.getActive().getFormUrl();
  if (!url) throw new Error('이 시트에 연결된 폼이 없습니다.');
  const form = FormApp.openByUrl(url);
  const items = form.getItems();
  const find = title => items.find(it => it.getTitle().trim().indexOf(title) === 0);
  const done = [];
  const cat = find(FIELDS.category);
  if (cat && cat.getType() === FormApp.ItemType.MULTIPLE_CHOICE) {
    cat.asMultipleChoiceItem().setChoiceValues(FORM_CATEGORY_CHOICES);
    done.push('카테고리 선택지 변경');
  }
  if (!find(FIELDS.discipline)) {
    const it = form.addTextItem().setTitle(FIELDS.discipline).setHelpText('상세 페이지의 Discipline 칸. 예: Brand identity / Character / Web');
    const anchor = find(FIELDS.role) || find(FIELDS.tools);
    if (anchor) form.moveItem(it.getIndex(), anchor.getIndex() + 1);
    done.push("'작업 분야' 추가");
  }
  if (!find(FIELDS.english)) {
    const it = form.addParagraphTextItem().setTitle(FIELDS.english).setHelpText('선택. 상세 페이지에 소개 아래 영어로 함께 표시됩니다.');
    const anchor = find(FIELDS.description);
    if (anchor) form.moveItem(it.getIndex(), anchor.getIndex() + 1);
    done.push("'영문 소개' 추가");
  }
  SpreadsheetApp.getUi().alert('폼 질문 업데이트', done.length ? done.join('\n') : '이미 최신 상태입니다.', SpreadsheetApp.getUi().ButtonSet.OK);
}

function checkSetup() {
  const lines = [];
  try {
    const cfg = config_();
    lines.push(`✓ 스크립트 속성: ${cfg.owner}/${cfg.repo} (${cfg.branch})`);
    const repo = github_('get', `/repos/${cfg.owner}/${cfg.repo}`, null, cfg);
    lines.push(`✓ GitHub 저장소 접근: ${repo.full_name} (${repo.private ? '비공개' : '공개'})`);
    const existing = readExistingProjects_(cfg);
    lines.push(`✓ ${JSON_PATH}: 작품 ${existing.length}개 (직접 만든 작품 ${existing.filter(p => p.source !== 'form').length}개)`);
  } catch (err) { lines.push('✗ ' + err.message); }
  try {
    const sheet = responseSheet_();
    const header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const missing = ['title', 'category', 'year', 'description', 'visibility'].filter(k => columnIndex_(header, FIELDS[k]) === -1).map(k => FIELDS[k]);
    lines.push(missing.length ? `✗ 시트에 없는 필수 질문: ${missing.join(', ')}` : `✓ 응답 시트: ${sheet.getName()}`);
  } catch (err) { lines.push('✗ ' + err.message); }
  SpreadsheetApp.getUi().alert('설정 확인', lines.join('\n'), SpreadsheetApp.getUi().ButtonSet.OK);
}

/* =========================================================================
 * 3. 발행
 * ========================================================================= */
function publish_(reason) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30 * 1000)) {
    log_('건너뜀', reason, '다른 발행이 진행 중입니다.');
    return { ok: false, message: '다른 발행이 진행 중입니다. 잠시 후 다시 시도하세요.' };
  }
  try {
    const cfg = config_();
    const rows = readRows_(responseSheet_());
    const warnings = [];
    const files = {};
    const formProjects = [];
    rows.forEach(row => {
      const p = buildProject_(row, warnings);
      if (!p || p.visibility !== 'public') return;     // 비공개는 공개 저장소로 보내지 않음
      const assets = collectImages_(row, p.id, warnings);
      p.img = assets.cover || (assets.gallery[0] && assets.gallery[0][0]) || '';
      p.alt = p.alt || (p.img ? `${p.title} 대표 이미지` : '');
      p.gallery = assets.gallery;
      Object.assign(files, assets.files);
      formProjects.push(p);
    });
    formProjects.sort(compareProjects_);
    formProjects.forEach(p => { delete p._order; });

    const existing = readExistingProjects_(cfg);
    const handmade = existing.filter(p => p.source !== 'form');
    const merged = mergeProjects_(handmade, formProjects);
    const json = JSON.stringify(merged, null, 2) + '\n';
    files[JSON_PATH] = Utilities.newBlob(json).getBytes();
    files[JS_PATH] = Utilities.newBlob(
      '/* Same list as projects.json, for opening the site from a folder. Written by scripts/Code.gs. */\n' +
      'window.PORTFOLIO_PROJECTS=' + JSON.stringify(merged) + ';\n').getBytes();

    const commit = commitFiles_(cfg, files, `Publish portfolio (${reason}): ${formProjects.length} form project(s), ${handmade.length} kept`);
    const message = commit.changed
      ? `발행 완료: 폼 작품 ${formProjects.length}개 + 기존 작품 ${handmade.length}개, 변경 파일 ${commit.changedCount}개. 사이트 반영까지 1~3분.`
      : `변경 사항이 없어 발행하지 않았습니다. (폼 작품 ${formProjects.length}개)`;
    log_('성공', reason, message + (warnings.length ? `\n경고:\n- ${warnings.join('\n- ')}` : ''), commit.sha);
    return { ok: true, message: message + (warnings.length ? ` 경고 ${warnings.length}건은 '${LOG_SHEET}' 시트를 확인하세요.` : '') };
  } catch (err) {
    log_('실패', reason, err.message + '\n' + (err.stack || ''));
    return { ok: false, message: '발행 실패 — 사이트는 이전 상태로 유지됩니다. 사유: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

/** 폼 작품을 앞에, 직접 만든 작품을 그 뒤에 원래 순서대로 둔다. 같은 id가 있으면 직접 만든 쪽이 남는다. */
function mergeProjects_(handmade, formProjects) {
  const taken = {};
  handmade.forEach(p => { taken[p.id] = true; });
  return formProjects.filter(p => !taken[p.id]).concat(handmade);
}

function compareProjects_(a, b) {
  const ao = a._order, bo = b._order;
  if (ao !== bo) return (ao === null ? Infinity : ao) - (bo === null ? Infinity : bo);
  return String(b.createdAt).localeCompare(String(a.createdAt));
}

/* =========================================================================
 * 4. 시트 읽기
 * ========================================================================= */
function responseSheet_() {
  const found = SpreadsheetApp.getActive().getSheets().find(s => {
    if (s.getLastColumn() < 1) return false;
    return columnIndex_(s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0], FIELDS.title) !== -1;
  });
  if (!found) throw new Error(`'${FIELDS.title}' 머리글이 있는 응답 시트를 찾지 못했습니다.`);
  return found;
}
function columnIndex_(header, title) { return header.findIndex(h => String(h).trim().startsWith(title)); }

function readRows_(sheet) {
  let header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  Object.values(SYSTEM_COLUMNS).forEach(name => {
    if (header.indexOf(name) === -1) { sheet.getRange(1, header.length + 1).setValue(name); header = header.concat(name); }
  });
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, header.length).getValues();
  const col = name => header.indexOf(name);
  const idCol = col(SYSTEM_COLUMNS.id), createdCol = col(SYSTEM_COLUMNS.createdAt), updatedCol = col(SYSTEM_COLUMNS.updatedAt), hashCol = col(SYSTEM_COLUMNS.hash);
  let maxId = values.reduce((max, r) => Math.max(max, parseInt(r[idCol], 10) || 0), 0);
  const now = new Date().toISOString();
  let dirty = false;
  const rows = values.map(r => {
    const get = key => { const i = columnIndex_(header, FIELDS[key]); return i === -1 ? '' : r[i]; };
    if (!String(get('title')).trim()) return null;
    if (!r[idCol]) { maxId += 1; r[idCol] = String(maxId).padStart(2, '0'); dirty = true; }
    if (!r[createdCol]) { r[createdCol] = now; dirty = true; }
    const hash = contentHash_(r, [idCol, createdCol, updatedCol, hashCol]);
    if (r[hashCol] !== hash) { r[hashCol] = hash; r[updatedCol] = now; dirty = true; }
    const row = {};
    Object.keys(FIELDS).forEach(key => { row[key] = get(key); });
    row.id = ID_PREFIX + String(r[idCol]).padStart(2, '0');
    row.createdAt = toIso_(r[createdCol]);
    row.updatedAt = toIso_(r[updatedCol]);
    return row;
  }).filter(Boolean);
  if (dirty) sheet.getRange(2, 1, values.length, header.length).setValues(values);
  return rows;
}
function contentHash_(row, skip) {
  const text = row.filter((_, i) => skip.indexOf(i) === -1).map(v => v instanceof Date ? v.toISOString() : String(v)).join('\u241F');
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, text, Utilities.Charset.UTF_8));
}
function toIso_(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }

/* =========================================================================
 * 5. 행 → 새 사이트의 작품 데이터
 *    레이아웃: A 비주얼 갤러리 → 기본(일러스트는 그림+정보 나란히) · B 에디토리얼 → 2열 펼침면 그리드 · C 설명형 → 발표 슬라이드형
 * ========================================================================= */
function buildProject_(row, warnings) {
  const t = v => String(v === null || v === undefined ? '' : v).trim();
  const title = t(row.title), description = t(row.description);
  const label = `[${row.id}] ${title || '(제목 없음)'}`;
  if (!title || !description) { warnings.push(`${label}: 작품 제목과 프로젝트 소개는 필수라 건너뜀`); return null; }

  const catKey = t(row.category).toUpperCase();
  const cat = CATEGORY_MAP[catKey] || 'graphic';
  if (!CATEGORY_MAP[catKey]) warnings.push(`${label}: 알 수 없는 카테고리 '${row.category}' — Graphic으로 표시됩니다`);

  const mediaType = parseMediaType_(row.mediaType);
  let vimeoUrl = '';
  if (mediaType !== 'image') {
    vimeoUrl = vimeoEmbed_(t(row.vimeoUrl)) ? t(row.vimeoUrl) : '';
    if (!vimeoUrl) warnings.push(`${label}: Vimeo 주소가 없거나 올바르지 않아 영상이 표시되지 않습니다`);
  }
  const tools = t(row.tools).split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  const process = t(row.process);
  const concept = t(row.concept);
  const idea = [concept, process ? '제작 과정: ' + process : ''].filter(Boolean).join('\n\n');
  const layout = parseLayout_(row.layout);
  const order = parseInt(row.order, 10);

  const p = {
    id: row.id,
    source: 'form',
    cat,
    title,
    ko: t(row.subtitle),
    year: t(row.year),
    type: t(row.discipline) || t(row.role) || CATEGORY_LABEL[cat],
    status: 'Original artwork',
    completed: true,
    img: '',
    alt: '',
    desc: description,
    en: t(row.english),
    idea: idea || description,
    tools,
    links: parseLinks_(t(row.links), label, warnings),
    gallery: [],
    layout,
    visibility: parseVisibility_(row.visibility),
    mediaType,
    vimeoUrl,
    videoRatio: RATIOS.indexOf(t(row.videoRatio)) !== -1 ? t(row.videoRatio) : '16:9',
    videoDescription: t(row.videoDescription),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    _order: isNaN(order) ? null : order
  };
  if (layout === 'B') p.printGrid = true;
  if (layout === 'C') { p.deck = true; p.keepDeckFirst = true; }
  return p;
}
function parseLayout_(v) { const m = String(v || '').trim().match(/^[ABC]/i); return m ? m[0].toUpperCase() : 'A'; }
function parseVisibility_(v) { const s = String(v || '').trim().toLowerCase(); return (s === '공개' || s === 'public') ? 'public' : 'private'; }
function parseMediaType_(v) {
  const s = String(v || '').replace(/\s/g, '').toLowerCase();
  if (s.indexOf('+') !== -1 || s === 'mixed' || s.indexOf('혼합') !== -1) return 'mixed';
  if (s === '동영상' || s === '영상' || s === 'video') return 'video';
  return 'image';
}
function parseLinks_(text, label, warnings) {
  if (!text) return [];
  return text.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const parts = line.split('|');
    const url = parts.pop().trim();
    const name = parts.join('|').trim();
    if (!/^https?:\/\/[^\s]+$/i.test(url)) { warnings.push(`${label}: 링크 주소가 올바르지 않아 제외 — ${line}`); return null; }
    return { label: name, url };
  }).filter(Boolean);
}
/** 사이트(app.js)와 같은 규칙: Vimeo 공식 호스트 + 숫자 ID만 허용, 비공개 해시 유지 */
function vimeoEmbed_(raw) {
  const m = String(raw || '').trim().match(/^https:\/\/(?:(?:www\.)?vimeo\.com\/(\d+)(?:\/([a-zA-Z0-9]+))?\/?|player\.vimeo\.com\/video\/(\d+)\/?)(?:\?(.*))?$/);
  if (!m) return '';
  const id = m[1] || m[3];
  let h = m[2] || '';
  if (!h && m[4]) { const q = m[4].match(/(?:^|&)h=([^&]*)/); h = q ? q[1] : ''; }
  if (h && !/^[a-zA-Z0-9]+$/.test(h)) return '';
  return 'https://player.vimeo.com/video/' + id + (h ? '?h=' + h : '');
}

/* =========================================================================
 * 6. Drive 이미지 → 웹 게시용 사본 (assets/projects/<ID>/)
 *    JSON에는 assets/ 뒤의 경로만 적는다 (사이트가 앞에 assets/ 를 붙임)
 * ========================================================================= */
function driveIds_(value) { return (String(value || '').match(/[-\w]{25,}/g) || []); }

function collectImages_(row, id, warnings) {
  const files = {};
  const label = `[${id}] ${row.title}`;
  const captions = String(row.captions || '').split('\n').map(s => s.trim());
  const toAsset = (fileId, baseName) => {
    try {
      const file = DriveApp.getFileById(fileId);
      const mime = file.getMimeType();
      const ext = IMAGE_EXT[mime];
      if (!ext) { warnings.push(`${label}: 웹에서 표시할 수 없는 형식(${mime}) — ${file.getName()} 제외. JPG/PNG/WebP로 올려주세요`); return ''; }
      const size = file.getSize();
      if (size > MAX_IMAGE_BYTES) { warnings.push(`${label}: 10MB 초과 이미지 제외 — ${file.getName()}`); return ''; }
      if (size > RECOMMENDED_IMAGE_BYTES) warnings.push(`${label}: ${file.getName()} 이(가) ${(size / 1048576).toFixed(1)}MB 입니다. 1MB 이하로 줄이면 사이트가 빨라집니다`);
      const rel = `projects/${id}/${baseName}.${ext}`;
      files['assets/' + rel] = file.getBlob().getBytes();
      return rel;
    } catch (err) {
      warnings.push(`${label}: Drive 파일을 읽지 못함 (${fileId}) — ${err.message}`);
      return '';
    }
  };
  const coverId = driveIds_(row.cover)[0];
  const cover = coverId ? toAsset(coverId, 'cover') : '';
  const detailIds = driveIds_(row.images);
  if (detailIds.length > MAX_DETAIL_IMAGES) warnings.push(`${label}: 상세 이미지는 최대 ${MAX_DETAIL_IMAGES}장까지만 발행됩니다`);
  const gallery = detailIds.slice(0, MAX_DETAIL_IMAGES)
    .map((fileId, i) => [toAsset(fileId, `detail-${i + 1}`), captions[i] || `${row.title} ${i + 1}`])
    .filter(g => g[0]);
  return { cover, gallery, files };
}

/* =========================================================================
 * 7. GitHub
 * ========================================================================= */
function config_() {
  const p = PropertiesService.getScriptProperties();
  const cfg = { token: p.getProperty('GITHUB_TOKEN'), owner: p.getProperty('GITHUB_OWNER'), repo: p.getProperty('GITHUB_REPO'), branch: p.getProperty('GITHUB_BRANCH') || 'main' };
  const missing = ['token', 'owner', 'repo'].filter(k => !cfg[k]).map(k => 'GITHUB_' + k.toUpperCase());
  if (missing.length) throw new Error('스크립트 속성이 없습니다: ' + missing.join(', '));
  return cfg;
}

function github_(method, path, body, cfg) {
  const res = UrlFetchApp.fetch('https://api.github.com' + path, {
    method, contentType: 'application/json', payload: body ? JSON.stringify(body) : undefined,
    headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code >= 200 && code < 300) return JSON.parse(res.getContentText() || '{}');
  const hint = {
    401: '토큰이 잘못되었거나 만료되었습니다.', 403: '토큰 권한이 부족합니다 (Contents: Read and write 필요).',
    404: '저장소·브랜치·파일을 찾지 못했거나 토큰이 이 저장소에 접근할 수 없습니다.',
    409: '저장소가 비어 있습니다. 먼저 사이트 파일을 올려주세요.', 422: '요청이 거절되었습니다. 그사이 저장소가 바뀌었다면 다시 동기화하세요.'
  }[code] || '';
  const err = new Error(`GitHub ${method.toUpperCase()} ${path} → ${code}. ${hint}`);
  err.status = code;
  throw err;
}

/** 저장소의 현재 data/projects.json. 직접 만든 작품을 지키기 위해 발행 전에 항상 읽는다. */
function readExistingProjects_(cfg) {
  let res;
  try {
    res = github_('get', `/repos/${cfg.owner}/${cfg.repo}/contents/${JSON_PATH}?ref=${encodeURIComponent(cfg.branch)}`, null, cfg);
  } catch (err) {
    if (err.status === 404) throw new Error(`${JSON_PATH}가 저장소에 없습니다. 직접 만든 작품이 지워지지 않도록 발행을 멈췄습니다. 사이트 파일을 먼저 올려주세요.`);
    throw err;
  }
  let text;
  if (res.content) text = Utilities.newBlob(Utilities.base64Decode(res.content.replace(/\n/g, ''))).getDataAsString('UTF-8');
  else text = Utilities.newBlob(Utilities.base64Decode(github_('get', `/repos/${cfg.owner}/${cfg.repo}/git/blobs/${res.sha}`, null, cfg).content.replace(/\n/g, ''))).getDataAsString('UTF-8');
  const data = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error(`${JSON_PATH}의 형식이 배열이 아닙니다. 발행을 멈췄습니다.`);
  return data;
}

function gitBlobSha_(bytes) {
  const head = Utilities.newBlob('blob ' + bytes.length + '\u0000').getBytes();
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_1, head.concat(bytes)));
}
function hex_(digest) { return digest.map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join(''); }

/** files: { path: bytes }. assets/projects/ 아래에서 files 에 없는 기존 파일은 삭제(폼 작품 이미지 정리). */
function commitFiles_(cfg, files, message) {
  const base = `/repos/${cfg.owner}/${cfg.repo}/git`;
  const ref = github_('get', `${base}/ref/heads/${cfg.branch}`, null, cfg);
  const headSha = ref.object.sha;
  const headCommit = github_('get', `${base}/commits/${headSha}`, null, cfg);
  const tree = github_('get', `${base}/trees/${headCommit.tree.sha}?recursive=1`, null, cfg);
  if (tree.truncated) throw new Error('저장소 파일이 너무 많아 목록을 다 읽지 못했습니다.');
  const existing = {};
  tree.tree.filter(e => e.type === 'blob').forEach(e => { existing[e.path] = e.sha; });
  const entries = [];
  Object.keys(files).forEach(path => {
    const bytes = files[path];
    if (existing[path] === gitBlobSha_(bytes)) return;
    const blob = github_('post', `${base}/blobs`, { content: Utilities.base64Encode(bytes), encoding: 'base64' }, cfg);
    entries.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
  });
  Object.keys(existing).forEach(path => {
    if (path.indexOf(ASSET_ROOT) === 0 && !files[path]) entries.push({ path, mode: '100644', type: 'blob', sha: null });
  });
  if (!entries.length) return { changed: false, changedCount: 0, sha: headSha };
  const newTree = github_('post', `${base}/trees`, { base_tree: headCommit.tree.sha, tree: entries }, cfg);
  const commit = github_('post', `${base}/commits`, { message, tree: newTree.sha, parents: [headSha] }, cfg);
  github_('patch', `${base}/refs/heads/${cfg.branch}`, { sha: commit.sha, force: false }, cfg);
  return { changed: true, changedCount: entries.length, sha: commit.sha };
}

/* =========================================================================
 * 8. 로그
 * ========================================================================= */
function log_(status, reason, detail, sha) {
  Logger.log(`[${status}] ${reason}: ${detail}`);
  try {
    const ss = SpreadsheetApp.getActive();
    const sheet = ss.getSheetByName(LOG_SHEET) || ss.insertSheet(LOG_SHEET);
    if (sheet.getLastRow() === 0) sheet.appendRow(['시간', '결과', '실행 사유', '내용', '커밋']);
    sheet.appendRow([new Date(), status, reason, String(detail).slice(0, 45000), sha || '']);
  } catch (err) { Logger.log('로그 시트 기록 실패: ' + err.message); }
}
function toast_(message) { try { SpreadsheetApp.getActive().toast(message, '포트폴리오', 8); } catch (err) { Logger.log(message); } }
