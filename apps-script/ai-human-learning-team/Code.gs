/**
 * AI와 인간의 학습 · 팀 학습 실시간 공유 서버 (Google Apps Script + 구글 스프레드시트)
 *
 * 설치(교수님 구글 계정):
 *  1. 새 스프레드시트를 연다 → 확장 프로그램 → Apps Script (또는 script.google.com 에서 새 프로젝트: 시트가 자동으로 만들어진다)
 *  2. 이 파일의 내용 전체를 Code.gs 에 붙여 넣고 저장
 *  3. 배포 → 새 배포 → 유형 ‘웹 앱’ → 다음 사용자 인증으로 실행: 나 / 액세스 권한: 모든 사용자 → 배포
 *  4. 처음 한 번 권한 허용(‘고급’ → 안전하지 않음으로 이동 → 허용)
 *  5. 나오는 웹 앱 URL(…/exec)을 js/firebase-config.js 의 window.AIHL_SHEET = { url: '…' } 에 넣는다
 *
 * 저장 위치: 이 스프레드시트의 ‘kv’ 시트(팀 기록은 JSON 글로 쌓임), ‘teams’ 시트(팀 목록).
 * 시트 한 칸은 5만 자까지라서 긴 글은 여러 줄(part)로 나눠 저장한다.
 * 팀 코드를 아는 사람만 그 팀의 기록을 읽고 쓸 수 있다(로그인 없음).
 */
var CHUNK = 40000;

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out_({ ok: true, service: 'aihl-team' }); }

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ error: 'bad request' }); }
  try {
    var a = req.a;
    if (a === 'ping') return out_({ ok: true });
    if (a === 'getTeam') return out_({ team: getJSON_('t:' + clean_(req.code)) });
    if (a === 'poll') return out_(poll_(req));
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      if (a === 'createTeam') return out_(createTeam_(req));
      if (a === 'setWeek') return out_(setWeek_(req));
      if (a === 'setBlob') return out_(setBlob_(req));
    } finally { lock.releaseLock(); }
    return out_({ error: 'unknown action' });
  } catch (err) { return out_({ error: String(err && err.message || err) }); }
}

function clean_(c) { c = String(c || '').toLowerCase(); if (!/^[a-z0-9-]{6,20}$/.test(c)) throw new Error('bad code'); return c; }
function weekKey_(code, wk) { return 'w:' + clean_(code) + ':' + (+wk); }
function blobKey_(code, wk) { return 'b:' + clean_(code) + ':' + (+wk); }

function createTeam_(req) {
  var code = clean_(req.code);
  if (getJSON_('t:' + code)) return { error: 'exists' };
  var info = req.info || {};
  putJSON_('t:' + code, { team: String(info.team || '').slice(0, 60), members: (info.members || []).slice(0, 8).map(function (m) { return String(m).slice(0, 30); }), created: Date.now() });
  var sh = sheet_('teams'); if (sh.getLastRow() === 0) sh.appendRow(['코드', '팀', '팀원', '만든 때']);
  sh.appendRow([code, info.team, (info.members || []).join(', '), new Date()]);
  return { ok: true };
}

function deepMerge_(dst, src) {
  Object.keys(src).forEach(function (k) {
    var v = src[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) { if (!dst[k] || typeof dst[k] !== 'object' || Array.isArray(dst[k])) dst[k] = {}; deepMerge_(dst[k], v); }
    else dst[k] = v;
  });
  return dst;
}

function setWeek_(req) {
  var key = weekKey_(req.code, req.wk);
  if (!getJSON_('t:' + clean_(req.code))) return { error: 'no team' };
  var cur = getJSON_(key) || { v: 0, d: {} };
  deepMerge_(cur.d, req.nested || {}); cur.v = (cur.v || 0) + 1;
  putJSON_(key, cur);
  return { ok: true, v: cur.v };
}

function setBlob_(req) {
  var key = blobKey_(req.code, req.wk);
  if (!getJSON_('t:' + clean_(req.code))) return { error: 'no team' };
  var cur = getJSON_(key) || { v: 0, d: {} }, o = req.obj || {};
  ['sketch', 'upload'].forEach(function (k) { if (typeof o[k] === 'string' && o[k].length < 900000) cur.d[k] = o[k]; });
  cur.v = (cur.v || 0) + 1; putJSON_(key, cur);
  return { ok: true, v: cur.v };
}

// 한 번에: 주차 기록·그림·접속 표시. 클라이언트가 가진 버전과 같으면 본문은 보내지 않는다.
function poll_(req) {
  var code = clean_(req.code), res = {};
  if (req.pres) {
    var P = getJSON_('p:' + code) || {};
    P[String(req.pres.id)] = req.pres.obj; putJSON_('p:' + code, P);
  }
  var w = getJSON_(weekKey_(code, req.wk)) || { v: 0, d: {} };
  res.vw = w.v; if (w.v !== req.vw) res.week = w.d;
  var b = getJSON_(blobKey_(code, req.wk)) || { v: 0, d: {} };
  res.vb = b.v; if (b.v !== req.vb) res.blob = b.d;
  var P2 = getJSON_('p:' + code) || {};
  res.presence = Object.keys(P2).map(function (i) { return { id: i, name: P2[i].name, step: P2[i].step, wk: P2[i].wk, ts: P2[i].ts }; });
  return res;
}

// ── 저장소: ‘kv’ 시트(key, part, value). 긴 글은 CHUNK 단위로 나눠 여러 줄에 ──
// 스프레드시트에 붙인 스크립트면 그 시트를, 단독 스크립트면 처음 한 번 ‘AIHL 팀학습 기록’ 시트를 새로 만들어 쓴다.
function ss_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('SSID');
  if (id) return SpreadsheetApp.openById(id);
  ss = SpreadsheetApp.create('AIHL 팀학습 기록'); props.setProperty('SSID', ss.getId());
  return ss;
}
function sheet_(name) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); if (name === 'kv') sh.appendRow(['key', 'part', 'value']); }
  return sh;
}
function rowsOf_(sh, key) {
  if (sh.getLastRow() < 2) return [];
  var found = sh.getRange(1, 1, sh.getLastRow(), 1).createTextFinder(key).matchEntireCell(true).findAll();
  return found.map(function (r) { return r.getRow(); }).sort(function (a, b) { return a - b; });
}
function getJSON_(key) {
  var sh = sheet_('kv'), rows = rowsOf_(sh, key);
  if (!rows.length) return null;
  var parts = rows.map(function (r) { var v = sh.getRange(r, 2, 1, 2).getValues()[0]; return { p: +v[0], t: String(v[1]) }; }).sort(function (a, b) { return a.p - b.p; });
  try { return JSON.parse(parts.map(function (x) { return x.t; }).join('')); } catch (e) { return null; }
}
function putJSON_(key, obj) {
  var sh = sheet_('kv'), s = JSON.stringify(obj), chunks = [];
  for (var i = 0; i < s.length; i += CHUNK) chunks.push(s.slice(i, i + CHUNK));
  if (!chunks.length) chunks.push('');
  var rows = rowsOf_(sh, key);
  if (rows.length === chunks.length) { rows.forEach(function (r, i) { sh.getRange(r, 2, 1, 2).setValues([[i, chunks[i]]]); }); return; }
  for (var j = rows.length - 1; j >= 0; j--) sh.deleteRow(rows[j]);
  chunks.forEach(function (c, i) { sh.appendRow([key, i, c]); });
}
