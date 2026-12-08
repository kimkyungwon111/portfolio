/**
 * KIM KYUNGWON — Portfolio publishing script
 * Google Form → Google Sheet → Apps Script → GitHub → GitHub Pages
 *
 * 이 스크립트는 "응답 시트"에 연결(컨테이너 바인딩)해서 사용합니다.
 *   Sheets 메뉴 › 확장 프로그램 › Apps Script 에 이 파일 내용을 붙여넣으세요.
 *
 * 하는 일
 *   1. 시트의 모든 응답을 읽어 공개(public) 작품만 data/projects.json 으로 만든다.
 *   2. Drive에 업로드된 이미지를 웹 게시용 사본으로 assets/projects/<id>/ 에 올린다.
 *   3. 바뀐 파일만 모아 GitHub에 "하나의 커밋"으로 발행한다.
 *      (Git Data API: blob → tree → commit → ref 갱신. 중간에 실패하면 ref가 바뀌지 않아 사이트는 이전 상태 그대로)
 *   4. 비공개 전환·행 삭제된 작품의 JSON 항목과 이미지는 다음 동기화에서 공개 저장소에서 제거된다.
 *      (단, Git 이력에는 남는다.)
 *
 * 보안
 *   - GitHub 토큰은 절대 이 파일에 적지 않는다.
 *     프로젝트 설정(톱니바퀴) › 스크립트 속성 에 GITHUB_TOKEN 으로 저장한다.
 *   - 토큰은 Fine-grained token, 이 저장소 하나만, Contents: Read and write 권한, 만료일 지정.
 *
 * 스크립트 속성 (Project Settings › Script Properties)
 *   GITHUB_TOKEN   (필수) github_pat_...
 *   GITHUB_OWNER   (필수) kimkyungwon111
 *   GITHUB_REPO    (필수) portfolio
 *   GITHUB_BRANCH  (선택) main  — 기본값 main
 */

/* =========================================================================
 * 1. 설정 — Google Form 질문 제목과 똑같이 맞춰야 합니다.
 *    (시트 1행의 머리글이 이 문자열로 "시작"하면 해당 항목으로 인식)
 * ========================================================================= */
const FIELDS = {
  title: '작품 제목',
  subtitle: '부제목',
  category: '카테고리',
  year: '제작 연도',
  description: '프로젝트 소개',
  concept: '디자인 콘셉트',
  process: '제작 과정',
  tools: '제작 도구',
  role: '역할',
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
  order: '정렬 순서' // 선택: 시트에서 직접 추가하는 열. 숫자가 작을수록 앞에 표시
};

// 스크립트가 관리하는 열 (없으면 시트 오른쪽 끝에 자동 추가)
const SYSTEM_COLUMNS = { id: 'ID', createdAt: '등록 시간', updatedAt: '수정 시간', hash: '내용 해시' };

const CATEGORIES = ['GRAPHIC', 'ILLUSTRATION', 'BRANDING', 'EDITORIAL', 'MOTION'];
const THEME_BY_CATEGORY = { GRAPHIC: 'silver', ILLUSTRATION: 'pink', BRANDING: 'lilac', EDITORIAL: 'cream', MOTION: 'dark' };
const RATIOS = ['16:9', '9:16', '1:1'];
const MAX_DETAIL_IMAGES = 5;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;   // 10MB 초과 이미지는 건너뜀 (권장: 1MB 이하)
const RECOMMENDED_IMAGE_BYTES = 1024 * 1024;
const IMAGE_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' };
const JSON_PATH = 'data/projects.json';
const ASSET_ROOT = 'assets/projects/';
const LOG_SHEET = '발행 로그';

/* =========================================================================
 * 2. 메뉴 · 트리거
 * ========================================================================= */

/** 시트를 열면 "포트폴리오" 메뉴가 생깁니다. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('포트폴리오')
    .addItem('지금 전체 동기화 (GitHub 발행)', 'syncNow')
    .addItem('설정 확인', 'checkSetup')
    .addSeparator()
    .addItem('폼 제출 트리거 설치', 'installTrigger')
    .addItem('폼 제출 트리거 제거', 'removeTriggers')
    .addToUi();
}

/** 설치형 "양식 제출 시" 트리거를 만든다. 한 번만 실행하면 됨. */
function installTrigger() {
  removeTriggers_();
  ScriptApp.newTrigger('onFormSubmitHandler')
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onFormSubmit()
    .create();
  toast_('폼 제출 트리거를 설치했습니다. 이제 폼을 제출하면 자동으로 발행됩니다.');
}

function removeTriggers() { removeTriggers_(); toast_('폼 제출 트리거를 제거했습니다.'); }

function removeTriggers_() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'onFormSubmitHandler')
    .forEach(t => ScriptApp.deleteTrigger(t));
}

/** 폼이 제출될 때 자동 실행 (트리거). */
function onFormSubmitHandler(e) {
  publish_('폼 제출');
}

/** 메뉴: 시트에서 내용을 고치거나, 공개 여부를 바꾸거나, 행을 지운 뒤 실행. */
function syncNow() {
  const result = publish_('수동 동기화');
  toast_(result.message);
}

/** 메뉴: 스크립트 속성, 시트 머리글, GitHub 연결을 점검한다. */
function checkSetup() {
  const lines = [];
  try {
    const cfg = config_();
    lines.push(`✓ 스크립트 속성: ${cfg.owner}/${cfg.repo} (${cfg.branch})`);
    const repo = github_('get', `/repos/${cfg.owner}/${cfg.repo}`, null, cfg);
    lines.push(`✓ GitHub 저장소 접근: ${repo.full_name} (${repo.private ? '비공개' : '공개'})`);
    github_('get', `/repos/${cfg.owner}/${cfg.repo}/git/ref/heads/${cfg.branch}`, null, cfg);
    lines.push(`✓ 브랜치 확인: ${cfg.branch}`);
  } catch (err) {
    lines.push('✗ ' + err.message);
  }
  try {
    const sheet = responseSheet_();
    const header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const missing = ['title', 'category', 'year', 'description', 'visibility']
      .filter(key => columnIndex_(header, FIELDS[key]) === -1)
      .map(key => FIELDS[key]);
    lines.push(missing.length ? `✗ 시트에 없는 필수 질문: ${missing.join(', ')}` : `✓ 응답 시트: ${sheet.getName()}`);
  } catch (err) {
    lines.push('✗ ' + err.message);
  }
  SpreadsheetApp.getUi().alert('설정 확인', lines.join('\n'), SpreadsheetApp.getUi().ButtonSet.OK);
}

/* =========================================================================
 * 3. 발행
 * ========================================================================= */

function publish_(reason) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30 * 1000)) {
    log_('건너뜀', reason, '다른 발행이 진행 중입니다. 잠시 후 다시 시도하세요.');
    return { ok: false, message: '다른 발행이 진행 중입니다. 잠시 후 다시 시도하세요.' };
  }
  try {
    const cfg = config_();
    const sheet = responseSheet_();
    const rows = readRows_(sheet);            // ID · 시간 · 해시 부여 포함
    const warnings = [];
    const files = {};                         // path → bytes (발행할 파일 전체)
    const projects = [];

    rows.forEach(row => {
      const built = buildProject_(row, warnings);
      if (!built) return;
      if (built.visibility !== 'public') return;   // 비공개 작품은 공개 저장소로 보내지 않음
      const assets = collectImages_(row, built.id, warnings);
      built.cover = assets.cover;
      built.images = assets.images;
      Object.assign(files, assets.files);
      projects.push(built);
    });

    projects.sort(compareProjects_);
    projects.forEach(p => { delete p._order; });
    files[JSON_PATH] = Utilities.newBlob(JSON.stringify(projects, null, 2) + '\n').getBytes();

    const commit = commitFiles_(cfg, files, `Publish portfolio (${reason}): ${projects.length} public project(s)`);
    const message = commit.changed
      ? `발행 완료: 공개 작품 ${projects.length}개, 변경 파일 ${commit.changedCount}개. GitHub Pages 반영까지 1~3분 걸릴 수 있습니다.`
      : `변경 사항이 없어 발행하지 않았습니다. (공개 작품 ${projects.length}개)`;
    log_('성공', reason, message + (warnings.length ? `\n경고:\n- ${warnings.join('\n- ')}` : ''), commit.sha);
    return { ok: true, message: message + (warnings.length ? ` 경고 ${warnings.length}건은 '${LOG_SHEET}' 시트를 확인하세요.` : '') };
  } catch (err) {
    log_('실패', reason, err.message + '\n' + (err.stack || ''));
    return { ok: false, message: '발행 실패 — 사이트는 이전 상태로 유지됩니다. 사유: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function compareProjects_(a, b) {
  const ao = a._order, bo = b._order;
  if (ao !== bo) return (ao === null ? Infinity : ao) - (bo === null ? Infinity : bo);
  return String(b.createdAt).localeCompare(String(a.createdAt));   // 최신 등록 먼저
}

/* =========================================================================
 * 4. 시트 읽기
 * ========================================================================= */

function responseSheet_() {
  const sheets = SpreadsheetApp.getActive().getSheets();
  const found = sheets.find(s => {
    if (s.getLastColumn() < 1) return false;
    const header = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0];
    return columnIndex_(header, FIELDS.title) !== -1;
  });
  if (!found) throw new Error(`'${FIELDS.title}' 머리글이 있는 응답 시트를 찾지 못했습니다. 폼 질문 제목을 확인하세요.`);
  return found;
}

function columnIndex_(header, title) {
  return header.findIndex(h => String(h).trim().startsWith(title));
}

/** 모든 응답 행을 객체로 읽고, 비어 있는 ID / 등록·수정 시간 / 해시를 채워 시트에 저장한다. */
function readRows_(sheet) {
  let header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  // 시스템 열이 없으면 추가
  Object.values(SYSTEM_COLUMNS).forEach(name => {
    if (header.indexOf(name) === -1) {
      sheet.getRange(1, header.length + 1).setValue(name);
      header = header.concat(name);
    }
  });
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, header.length).getValues();
  const col = name => header.indexOf(name);
  const idCol = col(SYSTEM_COLUMNS.id), createdCol = col(SYSTEM_COLUMNS.createdAt),
        updatedCol = col(SYSTEM_COLUMNS.updatedAt), hashCol = col(SYSTEM_COLUMNS.hash);

  let maxId = values.reduce((max, r) => Math.max(max, parseInt(r[idCol], 10) || 0), 0);
  const now = new Date().toISOString();
  let dirty = false;

  const rows = values.map(r => {
    const get = key => { const i = columnIndex_(header, FIELDS[key]); return i === -1 ? '' : r[i]; };
    const isEmpty = !String(get('title')).trim();
    if (isEmpty) return null;
    if (!r[idCol]) { maxId += 1; r[idCol] = String(maxId).padStart(2, '0'); dirty = true; }
    if (!r[createdCol]) { r[createdCol] = now; dirty = true; }
    const hash = contentHash_(header, r, [idCol, createdCol, updatedCol, hashCol]);
    if (r[hashCol] !== hash) { r[hashCol] = hash; r[updatedCol] = now; dirty = true; }
    const row = {};
    Object.keys(FIELDS).forEach(key => { row[key] = get(key); });
    row.id = String(r[idCol]).padStart(2, '0');
    row.createdAt = toIso_(r[createdCol]);
    row.updatedAt = toIso_(r[updatedCol]);
    return row;
  }).filter(Boolean);

  if (dirty) sheet.getRange(2, 1, values.length, header.length).setValues(values);
  return rows;
}

function contentHash_(header, row, skip) {
  const text = row.filter((_, i) => skip.indexOf(i) === -1).map(v => v instanceof Date ? v.toISOString() : String(v)).join('␟');
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, text, Utilities.Charset.UTF_8));
}

function toIso_(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }

/* =========================================================================
 * 5. 행 → 작품 데이터 (검증 포함)
 * ========================================================================= */

function buildProject_(row, warnings) {
  const t = v => String(v === null || v === undefined ? '' : v).trim();
  const title = t(row.title);
  const description = t(row.description);
  const label = `[${row.id}] ${title || '(제목 없음)'}`;
  if (!title || !description) { warnings.push(`${label}: 작품 제목과 프로젝트 소개는 필수라 건너뜀`); return null; }

  const category = t(row.category).toUpperCase();
  if (CATEGORIES.indexOf(category) === -1) warnings.push(`${label}: 알 수 없는 카테고리 '${row.category}' — 필터에 나타나지 않습니다`);

  const mediaType = parseMediaType_(row.mediaType);
  let vimeoUrl = '';
  if (mediaType !== 'image') {
    vimeoUrl = vimeoEmbed_(t(row.vimeoUrl)) ? t(row.vimeoUrl) : '';
    if (!vimeoUrl) warnings.push(`${label}: Vimeo 주소가 없거나 올바르지 않아 'VIDEO COMING SOON'으로 표시됩니다`);
  }
  const order = parseInt(row.order, 10);

  return {
    id: row.id,
    title,
    subtitle: t(row.subtitle),
    category,
    year: t(row.year),
    description,
    concept: t(row.concept),
    process: t(row.process),
    tools: t(row.tools).split(/[,\n]/).map(s => s.trim()).filter(Boolean),
    role: t(row.role),
    cover: '',
    images: [],
    links: parseLinks_(t(row.links), label, warnings),
    layout: parseLayout_(row.layout),
    visibility: parseVisibility_(row.visibility),
    mediaType,
    vimeoUrl,
    videoRatio: RATIOS.indexOf(t(row.videoRatio)) !== -1 ? t(row.videoRatio) : '16:9',
    videoDescription: t(row.videoDescription),
    theme: THEME_BY_CATEGORY[category] || 'silver',
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    _order: isNaN(order) ? null : order
  };
}

function parseLayout_(v) {
  const m = String(v || '').trim().match(/^[ABC]/i);
  return m ? m[0].toUpperCase() : 'A';
}

// 공개 여부: '공개' / 'public' 만 공개. 비어 있거나 다른 값이면 안전하게 비공개 처리.
function parseVisibility_(v) {
  const s = String(v || '').trim().toLowerCase();
  return (s === '공개' || s === 'public') ? 'public' : 'private';
}

function parseMediaType_(v) {
  const s = String(v || '').replace(/\s/g, '').toLowerCase();
  if (s.indexOf('+') !== -1 || s === 'mixed' || s.indexOf('혼합') !== -1) return 'mixed';
  if (s === '동영상' || s === '영상' || s === 'video') return 'video';
  return 'image';
}

// 외부 링크: 한 줄에 하나. "이름 | https://주소" 또는 주소만.
function parseLinks_(text, label, warnings) {
  if (!text) return [];
  return text.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const parts = line.split('|');
    const url = parts.pop().trim();
    const name = parts.join('|').trim();
    if (!/^https?:\/\/[^\s]+$/i.test(url)) { warnings.push(`${label}: 링크 주소가 올바르지 않아 제외 — ${line}`); return null; }
    return { label: name, url };
  }).filter(Boolean);
}

/** 사이트(js/common.js)와 같은 규칙: Vimeo 공식 호스트 + 숫자 ID만 허용, 비공개 해시 유지. */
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
 * 6. Drive 이미지 → 웹 게시용 사본
 * ========================================================================= */

function driveIds_(value) {
  return (String(value || '').match(/[-\w]{25,}/g) || []);
}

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
      const path = `${ASSET_ROOT}${id}/${baseName}.${ext}`;
      files[path] = file.getBlob().getBytes();
      return path;
    } catch (err) {
      warnings.push(`${label}: Drive 파일을 읽지 못함 (${fileId}) — ${err.message}`);
      return '';
    }
  };

  const coverId = driveIds_(row.cover)[0];
  const cover = coverId ? toAsset(coverId, 'cover') : '';
  const detailIds = driveIds_(row.images);
  if (detailIds.length > MAX_DETAIL_IMAGES) warnings.push(`${label}: 상세 이미지는 최대 ${MAX_DETAIL_IMAGES}장까지만 발행됩니다`);
  const images = detailIds.slice(0, MAX_DETAIL_IMAGES)
    .map((fileId, i) => ({ src: toAsset(fileId, `detail-${i + 1}`), caption: captions[i] || '' }))
    .filter(img => img.src);
  return { cover, images, files };
}

/* =========================================================================
 * 7. GitHub — 바뀐 파일만 모아 하나의 커밋으로 발행
 * ========================================================================= */

function config_() {
  const p = PropertiesService.getScriptProperties();
  const cfg = {
    token: p.getProperty('GITHUB_TOKEN'),
    owner: p.getProperty('GITHUB_OWNER'),
    repo: p.getProperty('GITHUB_REPO'),
    branch: p.getProperty('GITHUB_BRANCH') || 'main'
  };
  const missing = ['token', 'owner', 'repo'].filter(k => !cfg[k]).map(k => 'GITHUB_' + k.toUpperCase());
  if (missing.length) throw new Error('스크립트 속성이 없습니다: ' + missing.join(', '));
  return cfg;
}

function github_(method, path, body, cfg) {
  const res = UrlFetchApp.fetch('https://api.github.com' + path, {
    method,
    contentType: 'application/json',
    payload: body ? JSON.stringify(body) : undefined,
    headers: {
      Authorization: 'Bearer ' + cfg.token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code >= 200 && code < 300) return JSON.parse(res.getContentText() || '{}');
  const hint = {
    401: '토큰이 잘못되었거나 만료되었습니다.',
    403: '토큰 권한이 부족합니다 (Contents: Read and write 필요).',
    404: '저장소·브랜치를 찾지 못했거나 토큰이 이 저장소에 접근할 수 없습니다.',
    409: '저장소가 비어 있습니다. 먼저 사이트 파일을 올려주세요.',
    422: '요청이 거절되었습니다. 그사이 저장소가 바뀌었다면 다시 동기화하세요.'
  }[code] || '';
  throw new Error(`GitHub ${method.toUpperCase()} ${path} → ${code}. ${hint}`);
}

/** Git 이 쓰는 blob SHA-1: sha1("blob <크기>\0" + 내용). 이미 같은 파일이면 업로드하지 않기 위해 사용. */
function gitBlobSha_(bytes) {
  const head = Utilities.newBlob('blob ' + bytes.length + '\u0000').getBytes();
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_1, head.concat(bytes)));
}

function hex_(digest) {
  return digest.map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

/**
 * files: { path: bytes } — 발행되어야 할 data/projects.json + assets/projects/** 전체.
 * assets/projects/ 아래에서 files 에 없는 기존 파일은 삭제된다.
 */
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
    if (existing[path] === gitBlobSha_(bytes)) return;              // 내용 같음 → 건너뜀
    const blob = github_('post', `${base}/blobs`, { content: Utilities.base64Encode(bytes), encoding: 'base64' }, cfg);
    entries.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
  });
  Object.keys(existing).forEach(path => {
    if (path.indexOf(ASSET_ROOT) === 0 && !files[path]) entries.push({ path, mode: '100644', type: 'blob', sha: null }); // 삭제
  });

  if (!entries.length) return { changed: false, changedCount: 0, sha: headSha };

  const newTree = github_('post', `${base}/trees`, { base_tree: headCommit.tree.sha, tree: entries }, cfg);
  const commit = github_('post', `${base}/commits`, { message, tree: newTree.sha, parents: [headSha] }, cfg);
  // force:false — 그사이 다른 커밋이 생겼다면 실패하고, 사이트는 이전 상태 유지
  github_('patch', `${base}/refs/heads/${cfg.branch}`, { sha: commit.sha, force: false }, cfg);
  return { changed: true, changedCount: entries.length, sha: commit.sha };
}

/* =========================================================================
 * 8. 로그 · 알림
 * ========================================================================= */

function log_(status, reason, detail, sha) {
  Logger.log(`[${status}] ${reason}: ${detail}`);
  try {
    const ss = SpreadsheetApp.getActive();
    const sheet = ss.getSheetByName(LOG_SHEET) || ss.insertSheet(LOG_SHEET);
    if (sheet.getLastRow() === 0) sheet.appendRow(['시간', '결과', '실행 사유', '내용', '커밋']);
    sheet.appendRow([new Date(), status, reason, String(detail).slice(0, 45000), sha || '']);
  } catch (err) {
    Logger.log('로그 시트 기록 실패: ' + err.message);
  }
}

function toast_(message) {
  try { SpreadsheetApp.getActive().toast(message, '포트폴리오', 8); } catch (err) { Logger.log(message); }
}
