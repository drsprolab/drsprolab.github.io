/* AI와 인간의 학습 · 팀 학습 (2026-12-14 교수님 지정 5단계)
 * 목적: 개인 학습에서 세운 개념을 팀에서 공유하고 서로 견주고 조정·합의해, 개인의 개념을 넓히고 더 분명한 개념을 함께 도출한다.
 * 1 팀 아이디어 모으기 → 2 핵심 키워드 공유 → 3 학습 과정 공유(생각의 변화) → 4 팀 의견 조정과 합의 → 5 팀 최종 의견 도식화(+ 개인 개념의 확장) → 요약·PDF
 * - 팀 이름과 팀원 이름(2명 이상)을 적어야 시작한다. 저장: aihl-team {team, members[]}
 * - 주차별 기록: aihl-team2-w<주차> {inputs{i:글}, kw{i:[]}, change{i:글}, proc[{name,desc}], diff, how, def, model{text,sketch,upload,tab}, modelDesc, grow{i:글}, ai{kw,proc,agree,final:[질문]}}
 * - 단계 문구·질문 가이드는 weeks.js의 team, teamAxes, teamGoal(질문 구조 및 작동 원리 2 PDF와 같은 내용)
 * - AI 촉진 질문: Conceptualization과 같은 중계(Concept.gs). 팀원 이름은 보내지 않고 ‘팀원 1, 2…’로 보낸다. */
(function () {
  'use strict';
  var ASK_URL = 'https://script.google.com/macros/s/AKfycbz0-YhA73OcU0QqDDUrXS2eIDOd3E6Ij0Wg3m-7ND1Dh2hxiCRSXHXkfP0Ww9ln894c/exec';
  var D = window.AIHL, ALLW = D.weeks, WEEKS = ALLW.filter(function (w) { return w.type === 'team'; }), R = window.AIHLReport, RHM = window.ResearchHelpModel;
  var SEC = {}; D.team.forEach(function (t) { SEC[t.key] = t; });

  function $(id) { return document.getElementById(id); }
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { alert('이 브라우저에 저장하지 못했습니다(저장 공간 부족). 그림을 PNG로 내려받아 두세요.'); return false; } }
  function clean(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function WK(n) { for (var i = 0; i < ALLW.length; i++) if (ALLW[i].no === +n) return ALLW[i]; return null; }
  function topic() { return WK(wk).topic; }
  function tx(s) { return String(s || '').replace(/○○/g, topic()); }

  var SYNC = window.AIHLSync ? window.AIHLSync.get() : null;   // 실시간 공유(Firebase 또는 시험용 demo). 없으면 이 브라우저에만 저장
  var team = get('aihl-team', null), wk = WEEKS[0].no, T = null;
  // 팀 학습 주차(9·14주차)만. 주소의 ?w=9 가 먼저, 없으면 마지막으로 본 주차
  try { var qw = (location.search.match(/[?&]w=(\d+)/) || [])[1], sw = WK(qw || localStorage.getItem('aihl-team-week')); if (sw && sw.type === 'team') wk = sw.no; } catch (e) { /* 무시 */ }
  function tkey() { return 'aihl-team2-w' + wk; }
  function loadT() {
    T = get(tkey(), {});
    T.inputs = T.inputs || {}; T.kw = T.kw || {}; T.change = T.change || {}; T.grow = T.grow || {}; T.model = T.model || {}; T.ai = T.ai || {};
    if (!T.proc || !T.proc.length) T.proc = [{ name: '', desc: '' }, { name: '', desc: '' }, { name: '', desc: '' }];
  }
  function saveT() { set(tkey(), T); if (typeof renderStepCards === 'function' && T) renderStepCards(); pushSoon(); }

  // ═══ 실시간 공유 ═══
  // T의 값을 ‘경로 → 값’으로 풀어 바뀐 것만 서버에 합쳐 쓴다(필드 단위, 같은 칸이 아니면 서로 덮어쓰지 않는다).
  var live = { unsub: [], sent: {}, timer: null, pending: false, renderPending: false, hb: null, presence: [], blobSig: '' };
  var MAPS = ['inputs', 'kw', 'change', 'grow'], SCALARS = ['diff', 'how', 'def', 'modelDesc'];
  function leaves(t) {
    var out = {};
    MAPS.forEach(function (m) { Object.keys(t[m] || {}).forEach(function (i) { out[m + '.' + i] = t[m][i]; }); });
    SCALARS.forEach(function (k) { if (t[k] != null) out[k] = t[k]; });
    out['proc'] = (t.proc || []).map(function (r) { return { name: r.name || '', desc: r.desc || '' }; });
    if (t.model) { if (t.model.text != null) out['model.text'] = t.model.text; if (t.model.tab) out['model.tab'] = t.model.tab; }
    Object.keys(t.ai || {}).forEach(function (k) { out['ai.' + k] = t.ai[k]; });
    return out;
  }
  function nest(flat) { var o = {}; Object.keys(flat).forEach(function (p) { var parts = p.split('.'), c = o; parts.slice(0, -1).forEach(function (k) { c = c[k] = c[k] || {}; }); c[parts[parts.length - 1]] = flat[p]; }); return o; }
  function setPath(t, p, v) { var parts = p.split('.'), c = t; parts.slice(0, -1).forEach(function (k) { if (!c[k] || typeof c[k] !== 'object') c[k] = {}; c = c[k]; }); c[parts[parts.length - 1]] = v; }
  function online() { return !!(SYNC && team && team.code); }
  function pushSoon() {
    if (!online() || !T) return;
    clearTimeout(live.timer); live.timer = setTimeout(pushNow, 500);
  }
  function pushNow() {
    if (!online() || !T) return;
    var cur = leaves(T), diff = {}, n = 0;
    Object.keys(cur).forEach(function (p) { var sig = JSON.stringify(cur[p]); if (live.sent[p] !== sig) { diff[p] = cur[p]; live.sent[p] = sig; n++; } });
    if (n) SYNC.setWeek(team.code, wk, nest(diff)).then(function () { connState(true); }, function () { connState(false); });
    pushBlob();
  }
  function blobOf() { var m = T.model || {}; return { sketch: (m.sketch && m.sketch.png) || '', upload: m.upload || '' }; }
  function pushBlob() {
    var b = blobOf(), sig = (b.sketch.length + ':' + b.upload.length);
    if (sig === live.blobSig) return;
    live.blobSig = sig;
    if (b.sketch.length > 900000 || b.upload.length > 900000) { alert('그림이 너무 커서 팀원에게 공유하지 못했어요. 글로 쓰는 도식을 쓰거나 더 작은 사진을 올려 주세요.'); return; }
    SYNC.setBlob(team.code, wk, b).then(null, function () { connState(false); });
  }
  function connState(ok) { var c = $('tmConn'); if (!c) return; c.hidden = !online(); c.className = 'tm-conn ' + (ok ? 'on' : 'off'); c.textContent = ok ? '● 실시간 공유 중' : '● 연결 확인 중…'; }
  function mergeRemote(data) {
    var changed = false, flat = {};
    (function walk(o, pre) { Object.keys(o || {}).forEach(function (k) { var v = o[k], p = pre ? pre + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v) && (MAPS.indexOf(k) >= 0 && !pre || k === 'model' && !pre || k === 'ai' && !pre)) walk(v, p); else flat[p] = v; }); })(data, '');
    Object.keys(flat).forEach(function (p) {
      var sig = JSON.stringify(flat[p]); if (live.sent[p] === sig) return;
      live.sent[p] = sig; setPath(T, p, flat[p]); changed = true;
    });
    return changed;
  }
  function typing() { var a = document.activeElement; return !!(a && /^(TEXTAREA|INPUT)$/.test(a.tagName) && $('tmLearn') && $('tmLearn').contains(a)); }
  function renderSoon() {
    set(tkey(), T);
    if (typing()) { live.renderPending = true; return; }
    live.renderPending = false; renderAll(false);
  }
  document.addEventListener('focusout', function () { setTimeout(function () { if (live.renderPending && !typing()) { live.renderPending = false; renderAll(false); } }, 250); });
  function stopLive() { live.unsub.forEach(function (u) { try { u(); } catch (e) { /* 무시 */ } }); live.unsub = []; clearInterval(live.hb); live.sent = {}; live.blobSig = ''; }
  function startLive() {
    stopLive();
    if (!online()) { connState(false); var c = $('tmConn'); if (c) c.hidden = true; return; }
    var first = true, w = wk;
    live.unsub.push(SYNC.subscribeWeek(team.code, wk, function (data, isLocal, err) {
      if (w !== wk) return;
      if (err) { connState(false); return; }
      connState(true);
      if (isLocal) return;
      if (first) {
        first = false;
        if (!Object.keys(data || {}).length) { pushNow(); return; }   // 서버가 비어 있으면 이 브라우저의 기록으로 채운다
        // 처음 받은 서버 값으로 맞추되, 서버에 없는 내 기록은 올린다
        var had = JSON.stringify(leaves(T));
        mergeRemote(data); pushNow();
        if (had !== JSON.stringify(leaves(T))) renderSoon();
        return;
      }
      if (mergeRemote(data)) renderSoon();
    }));
    live.unsub.push(SYNC.subscribeBlob(team.code, wk, function (b) {
      if (w !== wk || !b) return;
      var sig = ((b.sketch || '').length + ':' + (b.upload || '').length); if (sig === live.blobSig) return;
      live.blobSig = sig; T.model = T.model || {};
      if (b.sketch) T.model.sketch = { png: b.sketch }; if (b.upload) T.model.upload = b.upload;
      set(tkey(), T); showImg('sketch', T.model.sketch && T.model.sketch.png); showImg('upload', T.model.upload); renderSum();
    }));
    live.unsub.push(SYNC.subscribePresence(team.code, function (list) { live.presence = list; renderPresence(); }));
    beat(); live.hb = setInterval(beat, 20000);
  }
  var STEPNAME = {};
  function beat() { if (!online() || team.me == null) return; SYNC.setPresence(team.code, team.me, { name: team.members[team.me] || '', step: curStep, wk: wk, ts: Date.now() }).then(null, function () { /* 무시 */ }); }
  function renderPresence() {
    var box = $('tmPresence'); if (!box) return;
    if (!online()) { box.hidden = true; return; }
    box.hidden = false; box.innerHTML = '';
    var now = Date.now();
    team.members.forEach(function (name, i) {
      var p = live.presence.filter(function (x) { return String(x.id) === String(i); })[0], on = p && now - p.ts < 50000;
      var s = document.createElement('span'); s.className = 'p' + (on ? ' on' : '');
      s.textContent = name + (i === team.me ? ' (나)' : '') + (on ? ' · ' + (p.wk !== wk ? p.wk + '주차 ' : '') + (SEC[p.step] ? SEC[p.step].n + ' ' + SEC[p.step].ko : p.step === 'sum' ? '요약' : '') : ' · 접속 안 함');
      box.appendChild(s);
    });
  }
  setInterval(renderPresence, 15000);

  // ── 팀 구성 ──
  function memberRow(v) {
    var li = document.createElement('li');
    li.innerHTML = '<input type="text" maxlength="30" placeholder="팀원 이름" aria-label="팀원 이름"><button type="button" class="btn btn-sm" aria-label="이 팀원 빼기">✕</button>';
    li.querySelector('input').value = v || '';
    li.querySelector('button').addEventListener('click', function () { if ($('tmMembers').children.length > 2) li.remove(); else li.querySelector('input').value = ''; });
    $('tmMembers').appendChild(li);
  }
  function showSetup() {
    $('tmSetup').hidden = false; $('tmLearn').hidden = true;
    $('tmSetupTabs').hidden = !SYNC; $('tmWhoNew').hidden = !SYNC; $('tmCodeNew').hidden = !SYNC;
    if (SYNC && !$('tmNewCode').value) $('tmNewCode').value = window.AIHLSync.newCode();
    $('tmSetupNote').textContent = SYNC ? '새 팀을 만들면 팀 코드가 생깁니다. 팀원들은 그 코드로 들어와 같은 화면에서 함께 작업해요.' : '팀 이름과 팀원 두 명 이상의 이름을 적어야 팀 학습을 시작할 수 있습니다.';
    setSetupTab('new');
    $('tmTeamName').value = team ? team.team : '';
    $('tmMembers').innerHTML = '';
    var ms = team ? team.members.slice() : [R.name()];
    while (ms.length < 3) ms.push('');
    ms.forEach(memberRow);
    fillMe(team && team.me != null ? team.me : 0);
    $('tmTeamName').focus();
  }
  function fillMe(sel) {
    var ms = [].map.call($('tmMembers').querySelectorAll('input'), function (i) { return clean(i.value); }), o = $('tmMeSelect'); o.innerHTML = '';
    ms.forEach(function (m, i) { if (!m) return; var op = document.createElement('option'); op.value = i; op.textContent = m; o.appendChild(op); });
    if (sel != null) o.value = sel;
  }
  $('tmMembers').addEventListener('input', function () { if (SYNC) fillMe($('tmMeSelect').value); });
  function setSetupTab(t) {
    $('tmTab-new').setAttribute('aria-selected', t === 'new' ? 'true' : 'false'); $('tmTab-join').setAttribute('aria-selected', t === 'join' ? 'true' : 'false');
    $('tmSetupForm').hidden = t !== 'new'; $('tmJoinForm').hidden = t !== 'join';
    if (t === 'join') { $('tmJoinWho').hidden = true; $('tmJoinBtn').textContent = '팀 코드 확인'; $('tmJoinMsg').textContent = ''; $('tmJoinCode').focus(); joinInfo = null; }
  }
  $('tmTab-new').addEventListener('click', function () { setSetupTab('new'); });
  $('tmTab-join').addEventListener('click', function () { setSetupTab('join'); });
  $('tmAddMember').addEventListener('click', function () { if ($('tmMembers').children.length < 8) { memberRow(''); if (SYNC) fillMe($('tmMeSelect').value); } });
  $('tmSetupForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var tn = clean($('tmTeamName').value), ms = [].map.call($('tmMembers').querySelectorAll('input'), function (i) { return clean(i.value); }).filter(Boolean);
    var msg = !tn ? '팀 이름을 적어 주세요.' : ms.length < 2 ? '팀원 이름을 두 명 이상 적어 주세요.' : ms.some(function (m) { return m.length < 2; }) ? '팀원 이름을 두 글자 이상 적어 주세요.' : '';
    $('tmSetupMsg').textContent = msg;
    if (msg) return;
    if (!SYNC) { team = { team: tn, members: ms }; set('aihl-team', team); start(); return; }
    var meName = ($('tmMeSelect').selectedOptions[0] || {}).textContent, me = Math.max(0, ms.indexOf(meName));
    var code = clean($('tmNewCode').value).toLowerCase(), btn = $('tmSetupBtn');
    if (!/^[a-z0-9-]{6,20}$/.test(code) || /^-|-$/.test(code)) { $('tmSetupMsg').textContent = '팀 코드는 영문 소문자·숫자·하이픈(-) 6~20자로 적어 주세요.'; $('tmNewCode').focus(); return; }
    btn.disabled = true;
    SYNC.getTeam(code).then(function (ex) {
      if (ex && !(team && team.code === code)) { $('tmSetupMsg').textContent = '이미 쓰고 있는 팀 코드예요. 다른 코드로 바꿔 주세요.'; throw new Error('dup'); }
      return SYNC.createTeam(code, { team: tn, members: ms, created: Date.now() });
    }).then(function () {
      team = { code: code, team: tn, members: ms, me: me }; set('aihl-team', team); start(); alert('팀 코드는 ' + code + ' 입니다. 팀원들에게 알려 주세요. 화면 위쪽에서 다시 볼 수 있어요.');
    }, function (err) { if (!err || err.message !== 'dup') $('tmSetupMsg').textContent = '팀을 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'; }).then(function () { btn.disabled = false; });
  });
  var joinInfo = null;
  $('tmJoinForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('tmJoinMsg'), code = clean($('tmJoinCode').value).toLowerCase();
    if (joinInfo) {
      var pick = $('tmWhoPick').querySelector('[aria-pressed="true"]');
      if (!pick) { msg.textContent = '나는 누구인지 눌러 주세요.'; return; }
      team = { code: code, team: joinInfo.team, members: joinInfo.members, me: +pick.getAttribute('data-i') }; set('aihl-team', team); start(); return;
    }
    if (!/^[a-z0-9-]{6,20}$/.test(code)) { msg.textContent = '팀 코드를 확인해 주세요. 예: ab3k-9xmq'; return; }
    $('tmJoinCode').value = code; msg.textContent = '확인하는 중…';
    SYNC.getTeam(code).then(function (info) {
      if (!info) { msg.textContent = '이 코드의 팀을 찾지 못했어요. 코드를 다시 확인해 주세요.'; return; }
      joinInfo = info; msg.textContent = '팀 「' + info.team + '」을 찾았어요. 나는 누구인지 눌러 주세요.';
      var box = $('tmWhoPick'); box.innerHTML = '';
      info.members.forEach(function (m, i) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = m; b.setAttribute('data-i', i); b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { [].forEach.call(box.children, function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); });
        box.appendChild(b);
      });
      $('tmJoinWho').hidden = false; $('tmJoinBtn').textContent = '이 팀으로 시작하기';
    }, function () { msg.textContent = '확인하지 못했습니다. 인터넷 연결을 확인해 주세요.'; });
  });
  $('tmEditTeam').addEventListener('click', function () {
    if (online() && !confirm('이 팀에서 나가 다른 팀을 만들거나 다른 팀 코드로 들어갈까요? (팀의 기록은 서버에 남아 있어요)')) return;
    if (online()) { stopLive(); team = null; try { localStorage.removeItem('aihl-team'); } catch (e) { /* 무시 */ } }
    showSetup();
  });

  function start() {
    $('tmSetup').hidden = true; $('tmLearn').hidden = false;
    $('tmTeamShow').textContent = team.team;
    $('tmWhoShow').textContent = '팀원 ' + team.members.join(', ');
    $('tmCodeBox').hidden = !online(); if (online()) $('tmCode').textContent = team.code;
    $('tmEditTeam').textContent = online() ? '팀 바꾸기' : '팀 정보 바꾸기';
    selectWeek(wk);
  }
  $('tmCodeCopy').addEventListener('click', function () { var b = this; R.copy(team.code).then(function () { b.textContent = '복사했어요 ✓'; setTimeout(function () { b.textContent = '복사'; }, 1800); }); });
  function renderWeeks() {
    var nav = $('tmWeeks'); nav.innerHTML = '';
    WEEKS.forEach(function (w) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'cp-week';
      if (w.no === wk) b.setAttribute('aria-current', 'true');
      b.innerHTML = '<span class="wn"></span><span class="wt"></span>';
      b.querySelector('.wn').textContent = w.no + '주차 · 팀 학습';
      b.querySelector('.wt').textContent = w.title;
      b.addEventListener('click', function () { selectWeek(w.no); });
      nav.appendChild(b);
    });
  }
  function selectWeek(n) {
    wk = n; try { localStorage.setItem('aihl-team-week', String(n)); } catch (e) { /* 무시 */ }
    loadT(); renderWeeks();
    var WW = WK(wk);
    $('tmWkTitle').textContent = wk + '주차 팀 학습: ' + WW.title;
    $('tmWkSummary').textContent = WW.teamSummary || '';
    $('tmWkOutput').textContent = WW.teamOutput || '';
    $('tmGoal').textContent = '팀 학습의 목적 — ' + D.teamGoal;
    [].forEach.call(document.querySelectorAll('[data-does]'), function (p) { p.textContent = tx(SEC[p.getAttribute('data-does')].does); });
    document.querySelector('label[for="tmDef"]').textContent = '우리 팀의 정의 — ' + (WW.defQ || topic() + '이란 무엇인가?');
    renderMine();
    startLive();
    renderAll(true);
    var saved = null; try { saved = localStorage.getItem('aihl-team-step-w' + wk); } catch (e) { /* 무시 */ }
    if (!saved || !STEPKEYS.some(function (x) { return x.key === saved; })) { saved = 'sum'; for (var i = 0; i < STEPKEYS.length - 1; i++) if (!stepDone(STEPKEYS[i].key)) { saved = STEPKEYS[i].key; break; } }
    showStep(saved, false);
  }

  // 화면 전체를 T에서 다시 그린다(서버에서 팀원의 변경이 들어왔을 때도 쓴다)
  function renderAll(withStep) {
    if (!T) return;
    renderInputs(); renderKw(); renderProc(); renderLit(); renderAgree();
    count($('tmDef'));
    $('tmModelDesc').value = T.modelDesc || '';
    renderModel(); renderGrow();
    ['kw', 'proc', 'agree', 'final'].forEach(renderAI);
    renderGloss(); renderSum(); if (!withStep) renderStepCards();
  }

  // ── 단계 카드(개인 Conceptualization과 같은 형식): 누르면 그 단계만 보인다 ──
  var STEPKEYS = [{ key: 'collect', sec: 'tmS1', ph: 0 }, { key: 'kw', sec: 'tmS2', ph: 0 }, { key: 'proc', sec: 'tmS3', ph: 1 },
    { key: 'agree', sec: 'tmS4', ph: 2 }, { key: 'final', sec: 'tmS5', ph: 3 }, { key: 'sum', sec: 'tmSum', ph: 3 }];
  var curStep = 'collect';
  function stepDone(k) {
    if (!T) return false;
    var n = team.members.length, filled = function (x) { return clean(x).length > 0; };
    if (k === 'collect') return team.members.every(function (m, i) { return parse(T.inputs[i]).def; });
    if (k === 'kw') return team.members.every(function (m, i) { return (T.kw[i] || []).length > 0; });
    if (k === 'proc') return procFilled().length >= 2 && team.members.every(function (m, i) { return filled(T.change[i]); });
    if (k === 'agree') return filled(T.diff) && filled(T.how) && filled(T.def);
    if (k === 'final') return (filled(T.model.text) || !!(T.model.sketch || T.model.upload)) && team.members.every(function (m, i) { return filled(T.grow[i]); });
    return false;
  }
  function renderStepCards() {
    var ol = $('tmSteps'); if (!ol) return; ol.innerHTML = '';
    STEPKEYS.forEach(function (x, i) {
      var t = SEC[x.key] || { n: '✓', ko: '팀 요약 · PDF', card: '팀 학습 요약을 확인하고 PDF로 남긴다' }, li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'cp-step ph' + x.ph;
      if (x.key === curStep) b.setAttribute('aria-current', 'step');
      b.innerHTML = '<span class="no"></span><span class="ko"></span><span class="en"></span><span class="q"></span><span class="st"></span>';
      b.querySelector('.no').textContent = x.key === 'sum' ? '✓' : String(t.n).padStart(2, '0');
      b.querySelector('.ko').textContent = t.ko;
      b.querySelector('.en').textContent = x.key === 'sum' ? '마무리' : '팀 학습 ' + t.n + '단계';
      b.querySelector('.q').textContent = tx(t.card || '');
      var done = x.key !== 'sum' && stepDone(x.key), st = b.querySelector('.st');
      st.textContent = x.key === 'sum' ? 'PDF 내려받기' : done ? '완료' : x.key === curStep ? '진행 중' : '시작하기';
      if (done) st.classList.add('ok');
      b.addEventListener('click', function () { showStep(x.key, true); });
      li.appendChild(b); ol.appendChild(li);
    });
  }
  // 이번 주 함께 읽을 Weekly Insight(교수의 글). 지금 단계와 이어진 글은 강조한다.
  function renderInsights(box, W, curStep, names) {
    if (!box) return;
    var L = W.insights || [];
    box.hidden = !L.length; if (!L.length) return;
    box.querySelector('[data-n]').textContent = L.length + '편';
    var ol = box.querySelector('ol'); ol.innerHTML = '';
    L.slice().sort(function (a, b) { return a.step - b.step; }).forEach(function (x) {
      var li = document.createElement('li'); if (x.step === curStep) li.className = 'now';
      var st = document.createElement('span'); st.className = 'st'; st.textContent = ('0' + (x.step + 1)).slice(-2) + ' ' + (names[x.step] || '') + (x.step === curStep ? ' · 지금 단계' : '');
      var a = document.createElement('a'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = x.t;
      var why = document.createElement('p'); why.className = 'why'; why.textContent = x.why;
      var sm = document.createElement('p'); sm.className = 'sum'; sm.textContent = x.sum;
      li.appendChild(st); li.appendChild(a); li.appendChild(why); li.appendChild(sm); ol.appendChild(li);
    });
  }
  function showStep(k, scroll) {
    curStep = k; try { localStorage.setItem('aihl-team-step-w' + wk, k); } catch (e) { /* 무시 */ }
    renderInsights($('tmIns'), WK(wk), D.team.map(function (t) { return t.key; }).indexOf(k), D.team.map(function (t) { return t.ko; }));
    beat();
    var idx = 0;
    STEPKEYS.forEach(function (x, i) { $(x.sec).hidden = x.key !== k; if (x.key === k) idx = i; });
    var t = SEC[k];
    $('tmPanelEyebrow').textContent = wk + '주차 팀 학습 · ' + (k === 'sum' ? '마무리' : String(t.n).padStart(2, '0') + ' / 05') + ' · ' + (t ? t.ko : '팀 요약 · PDF');
    if (k === 'sum') renderSum();
    renderStepCards();
    if (scroll) $('tmPanelHead').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // 단계마다 아래에 [다음 단계로] 버튼
  STEPKEYS.slice(0, -1).forEach(function (x, i) {
    var nx = STEPKEYS[i + 1], bar = document.createElement('div'); bar.className = 'mc-bar tm-next';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-primary btn-sm';
    b.textContent = '다음 단계로 → ' + (SEC[nx.key] ? SEC[nx.key].n + ' ' + SEC[nx.key].ko : '팀 요약 · PDF');
    b.addEventListener('click', function () { showStep(nx.key, true); });
    bar.appendChild(b); $(x.sec).appendChild(bar);
  });

  // ── 1. 팀 아이디어 모으기(개인 학습 모으기) ──
  function parse(text) {
    var t = String(text || ''), r = t.split('[핵심 관계]')[1];
    function f(k) { var m = t.match(new RegExp('\\[' + k + '\\]\\s*([\\s\\S]*?)(?=\\n\\[|$)')); return m ? m[1].trim() : ''; }
    var d = f('나의 정의');
    return { def: d || (/\[(처음 생각|필요 요소|도식 설명)\]/.test(t) ? '' : t.trim()), first: f('처음 생각'), need: f('필요 요소'), explain: f('도식 설명'), rels: R.relLines(r ? r.split('\n') : t.split('\n')) };
  }
  function members() { return team.members.map(function (n, i) { var p = parse(T.inputs[i]); return { name: n, def: p.def, first: p.first, need: p.need, explain: p.explain, rels: p.rels }; }); }
  // 팀 아이디어 한눈에 보기: 팀원마다 처음 생각 → 나의 정의, 필요 요소, 도식 설명
  function renderIdeas() {
    var box = $('tmIdeas'); if (!box) return; box.innerHTML = '';
    members().forEach(function (m) {
      var d = document.createElement('div'); d.className = 'c'; d.innerHTML = '<b></b><p></p>';
      d.querySelector('b').textContent = m.name;
      d.querySelector('p').textContent = m.def ? ['처음 생각: ' + (m.first || '—'), '나의 정의: ' + m.def, m.need ? '필요 요소: ' + m.need : '', m.explain ? '도식 설명: ' + m.explain : ''].filter(Boolean).join('\n\n') : '(아직 붙여 넣지 않았습니다)';
      box.appendChild(d);
    });
  }
  function renderInputs() {
    var box = $('tmInputs'); box.innerHTML = '';
    team.members.forEach(function (name, i) {
      var c = document.createElement('div'); c.className = 'tm-input';
      c.innerHTML = '<h3></h3><textarea placeholder="[내 개인 학습 불러오기]를 누르거나, 내 생각(정의·필요한 요소·과정)을 직접 적어 주세요."></textarea><div class="mc-bar"><button type="button" class="btn btn-sm">내 개인 학습 불러오기</button><span class="st"></span></div>';
      c.querySelector('h3').textContent = (i + 1) + '. ' + name;
      var ta = c.querySelector('textarea'), st = c.querySelector('.st');
      ta.value = T.inputs[i] || '';
      function status() { var p = parse(ta.value); st.textContent = ta.value.trim() ? (p.def ? '정의를 읽었습니다' + (p.rels.length ? ' · 과정 ' + p.rels.length + '줄' : '') : '[나의 정의]를 찾지 못했습니다') : '아직 비어 있습니다'; st.className = 'st' + (ta.value.trim() && p.def ? ' ok' : ''); }
      ta.addEventListener('input', function () { T.inputs[i] = ta.value; saveT(); status(); renderIdeas(); renderCompare(); renderDefs(); renderGloss(); });
      c.querySelector('button').addEventListener('click', function () {
        // 이번 팀 학습의 바탕 주차(9주차 → 7주차, 14주차 → 13주차). 그 주차 기록이 없으면 앞선 주차 가운데 가장 최근 것
        var W = WK(wk), src = [W.focus].concat((W.from || []).slice().sort(function (a, b) { return b - a; })), use = 0;
        for (var k = 0; k < src.length; k++) { var dk = R.weekData(src[k]); if (dk.def || dk.rels.length) { use = src[k]; break; } }
        if (!use) { alert('이 브라우저에는 앞선 주차의 개인 학습 기록이 없습니다. Conceptualization에서 먼저 학습하거나, 내 생각을 직접 적어 주세요.'); return; }
        if (use !== W.focus && !confirm(W.focus + '주차 개인 학습 기록이 없어 ' + use + '주차 기록을 불러옵니다. 괜찮을까요?')) return;
        if (use === W.focus && !R.weekDone(use) && !confirm(use + '주차 개인 학습을 아직 다 마치지 않았습니다. 지금까지의 답으로 불러올까요?')) return;
        ta.value = R.teamText(use); ta.dispatchEvent(new Event('input'));
      });
      status(); box.appendChild(c);
    });
    renderIdeas();
  }

  // ── 2. 핵심 키워드 ──
  function suggest(i) {   // 개인 학습의 과정 줄에서 개념 이름을 뽑는다
    var out = [];
    parse(T.inputs[i]).rels.forEach(function (l) { l.split(' : ')[0].split(' → ').forEach(function (n) { n = clean(n); if (n && n.length <= 20 && out.indexOf(n) < 0) out.push(n); }); });
    return out;
  }
  function board() {
    var map = {}, order = [];
    team.members.forEach(function (m, i) { (T.kw[i] || []).forEach(function (k) { if (!map[k]) { map[k] = []; order.push(k); } if (map[k].indexOf(i) < 0) map[k].push(i); }); });
    return order.map(function (k) { return { k: k, who: map[k] }; }).sort(function (a, b) { return b.who.length - a.who.length; });
  }
  function renderKw() {
    var box = $('tmKwMembers'); box.innerHTML = '';
    team.members.forEach(function (name, i) {
      T.kw[i] = T.kw[i] || [];
      var c = document.createElement('div'); c.className = 'tm-kw';
      c.innerHTML = '<h3></h3><div class="tm-chips"></div><div class="row"><input type="text" maxlength="60" placeholder="키워드 입력 후 Enter (쉼표로 여러 개)"><button type="button" class="btn btn-sm">추가</button></div><button type="button" class="cp-reset">개인 학습에서 키워드 가져오기</button>';
      c.querySelector('h3').textContent = name + '의 키워드';
      var chips = c.querySelector('.tm-chips'), inp = c.querySelector('input');
      T.kw[i].forEach(function (k, j) {
        var s = document.createElement('span'); s.className = 'tm-chip'; s.textContent = k;
        var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', k + ' 지우기');
        x.addEventListener('click', function () { T.kw[i].splice(j, 1); saveT(); renderKw(); });
        s.appendChild(x); chips.appendChild(s);
      });
      function add(v) { String(v).split(/[,，、\n]/).map(clean).filter(Boolean).forEach(function (k) { k = k.slice(0, 20); if (T.kw[i].indexOf(k) < 0) T.kw[i].push(k); }); saveT(); renderKw(); }
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(inp.value); } });
      c.querySelector('.row button').addEventListener('click', function () { add(inp.value); });
      c.querySelector('.cp-reset').addEventListener('click', function () { var s = suggest(i); if (!s.length) { alert('1단계에 이 팀원의 개인 학습을 먼저 붙여 넣어 주세요.'); return; } add(s.join(',')); });
      box.appendChild(c);
    });
    var b = board(), bd = $('tmBoard');
    bd.innerHTML = b.length ? '' : '<span class="hint">팀원들이 키워드를 적으면 여기에 모두 모입니다.</span>';
    b.forEach(function (x) { var s = document.createElement('span'); s.className = 'b'; s.innerHTML = '<span></span><em></em>'; s.firstChild.textContent = x.k; s.lastChild.textContent = x.who.length + '명'; s.title = x.who.map(function (i) { return team.members[i]; }).join(', '); bd.appendChild(s); });
    var bd2 = $('tmBoard2'); if (bd2) { bd2.innerHTML = ''; b.forEach(function (x) { var s = document.createElement('span'); s.className = 'b'; s.innerHTML = '<span></span><em></em>'; s.firstChild.textContent = x.k; s.lastChild.textContent = x.who.length + '명'; bd2.appendChild(s); }); }
    renderGloss();
  }

  // ── 준비 요소 단계는 없어졌다(행 입력 도우미 rows만 남김) ──
  function rows(listId, arr, fields, onChange) {
    var ol = $(listId); ol.innerHTML = '';
    arr.forEach(function (r, i) {
      var li = document.createElement('li'); li.className = 'tm-row';
      li.innerHTML = '<span class="no" aria-hidden="true"></span><div class="f"><input type="text" maxlength="40"><textarea></textarea></div>' +
        '<div class="ops"><button type="button" data-op="up" aria-label="위로">↑</button><button type="button" data-op="down" aria-label="아래로">↓</button><button type="button" data-op="del" aria-label="지우기">✕</button></div>';
      var inp = li.querySelector('input'), ta = li.querySelector('textarea');
      inp.placeholder = fields[0]; inp.setAttribute('aria-label', fields[0]); ta.placeholder = fields[2]; ta.setAttribute('aria-label', fields[2]);
      inp.value = r.name || ''; ta.value = r[fields[1]] || '';
      inp.addEventListener('input', function () { r.name = inp.value; saveT(); onChange(false); });
      ta.addEventListener('input', function () { r[fields[1]] = ta.value; saveT(); onChange(false); });
      li.querySelector('.ops').addEventListener('click', function (e) {
        var op = e.target.getAttribute('data-op'); if (!op) return;
        if (op === 'del') { if (arr.length > 1) arr.splice(i, 1); else { arr[0] = { name: '' }; arr[0][fields[1]] = ''; } }
        if (op === 'up' && i > 0) arr.splice(i - 1, 0, arr.splice(i, 1)[0]);
        if (op === 'down' && i < arr.length - 1) arr.splice(i + 1, 0, arr.splice(i, 1)[0]);
        saveT(); onChange(true);
      });
      ol.appendChild(li);
    });
  }
  // ── 3. 학습 과정 공유(생각의 변화) ──
  function renderCompare() {
    var box = $('tmCompare'); box.innerHTML = '';
    members().forEach(function (m) {
      var d = document.createElement('div'); d.className = 'c'; d.innerHTML = '<b></b><p></p>';
      d.querySelector('b').textContent = m.name + '의 생각의 변화 (개인 학습)';
      d.querySelector('p').textContent = m.def ? '처음 생각: ' + (m.first || '—') + '\n→ 지금 정의: ' + m.def + (m.rels.length ? '\n\n과정: ' + m.rels.join(' / ') : '') : '(1단계에 아직 붙여 넣지 않았습니다)';
      box.appendChild(d);
    });
    var ch = $('tmChange'); ch.innerHTML = '';
    team.members.forEach(function (name, i) {
      var l = document.createElement('label'); l.innerHTML = '<span></span><textarea></textarea>';
      l.querySelector('span').textContent = name;
      var ta = l.querySelector('textarea'); ta.value = T.change[i] || ''; ta.placeholder = '처음 생각은 무엇이었고, 어떤 경험·질문·논문을 만나 어떻게 바뀌었나요?';
      ta.addEventListener('input', function () { T.change[i] = ta.value; saveT(); renderGloss(); });
      ch.appendChild(l);
    });
  }
  function procFilled() { return T.proc.filter(function (s) { return clean(s.name); }); }
  function renderProc() { renderCompare(); rows('tmProc', T.proc, ['단계 이름 (예: 경험하기)', 'desc', '이 단계에서 일어나는 일, 생각이 어떻게 바뀌는지'], function (re) { if (re) renderProc(); renderGloss(); }); }
  $('tmAddProc').addEventListener('click', function () { if (T.proc.length < 12) { T.proc.push({ name: '', desc: '' }); saveT(); renderProc(); } });

  // ── 4. 팀 의견 조정과 합의 ──
  function renderDefs() {
    var box = $('tmDefs'); if (!box) return; box.innerHTML = '';
    members().forEach(function (m, i) {
      var d = document.createElement('div'); d.className = 'c'; d.innerHTML = '<b></b><p></p>';
      d.querySelector('b').textContent = m.name;
      d.querySelector('p').textContent = (m.def ? '정의: ' + m.def : '(정의 없음)') + ((T.change[i] || '').trim() ? '\n변화: ' + clean(T.change[i]) : '');
      box.appendChild(d);
    });
  }
  function renderAgree() {
    $('tmDiff').value = T.diff || ''; $('tmHow').value = T.how || ''; $('tmDef').value = T.def || '';
    document.querySelector('label[for="tmDef"]').textContent = '합의한 정의 — ' + (WK(wk).defQ || '우리 팀은 ' + topic() + '이란 무엇이라고 합의했나요?');
    renderDefs();
  }
  $('tmDiff').addEventListener('input', function () { T.diff = this.value; saveT(); renderGloss(); });
  $('tmHow').addEventListener('input', function () { T.how = this.value; saveT(); renderGloss(); });

  // 팀 주차에 함께 볼 문헌: 앞선 개인 학습 주차(litFrom)의 4단계 논문
  function litList() {
    var out = [], seen = {};
    (WK(wk).litFrom || []).forEach(function (n) { var w = WK(n); ((w && w.steps && w.steps[3].lit) || []).forEach(function (L) { if (!seen[L.doi]) { seen[L.doi] = 1; out.push(L); } }); });
    return out;
  }
  // 내가 지금까지 쓴 개인 학습 기록(이 브라우저에만 있다. 팀원에게는 보이지 않는다)
  function renderMine() {
    var W = WK(wk), list = $('tmMineList'), n = 0; if (!list) return; list.innerHTML = '';
    (W.from || []).forEach(function (no) {
      var w = WK(no); if (!w) return;
      var has = R.hasWeek(no), done = has && R.weekDone(no); if (has) n++;
      var d = document.createElement('details'); d.className = 'tm-mine-wk';
      d.innerHTML = '<summary><span class="no"></span><span class="t"></span><span class="st"></span></summary><div class="rp tm-mine-body"></div>';
      d.querySelector('.no').textContent = no + '주차' + (no === W.focus ? ' · 이번 팀 학습의 바탕' : '');
      d.querySelector('.t').textContent = w.title;
      d.querySelector('.st').textContent = done ? '완료' : has ? '진행 중' : '기록 없음';
      if (!has) d.classList.add('empty');
      d.addEventListener('toggle', function () {
        if (!d.open || d.dataset.drawn) return; d.dataset.drawn = '1';
        var body = d.querySelector('.tm-mine-body');
        if (!has) { body.innerHTML = '<p class="rp-muted">이 브라우저에는 ' + no + '주차 개인 학습 기록이 없습니다. 다른 기기에서 학습했다면 그 기기에서 이 페이지를 열어 보세요.</p>'; return; }
        var dd = R.weekData(no); body.innerHTML = R.summaryHTML(dd, '');
        R.diagramPng(dd).then(function (png) { if (png) body.innerHTML = R.summaryHTML(dd, png); });
      });
      list.appendChild(d);
    });
    $('tmMineN').textContent = n ? '· 기록 있는 주차 ' + n + '개' : '· 이 브라우저에 기록 없음';
  }
  function renderLit() {
    var ul = $('tmLit'); ul.innerHTML = '';
    litList().forEach(function (L) { var li = document.createElement('li'); li.textContent = L.concept + ' — ' + L.apa; ul.appendChild(li); });
  }
  var gloss = null;
  function teamText() {
    var t = [];
    team.members.forEach(function (m, i) { t = t.concat(T.kw[i] || []); t.push(T.inputs[i] || ''); });
    team.members.forEach(function (m, i) { t.push(T.change[i] || ''); });
    T.proc.forEach(function (p) { t.push(p.name, p.desc); });
    t.push(T.diff || '', T.how || '', T.def || '');
    return t.join('\n');
  }
  function renderGloss() {
    if (!window.AIHLGloss || !T) return;
    if (!gloss) gloss = window.AIHLGloss.mount($('tmGloss'), teamText, { note: '팀이 쓴 키워드·생각의 변화·과정과 이어지는 학습 개념·이론입니다. 서로 다른 의견을 조정할 때 근거로 참고하세요. 전문 학술지에서 그 개념을 설명한 학자를 함께 적었습니다.' });
    else gloss.refresh();
  }

  // ── 5. 팀 최종 의견 도식화, 개인 개념의 확장 ──
  function count(ta) { var el = document.querySelector('.tm-count[data-for="' + ta.id + '"]'); if (!el) return; var n = clean(ta.value).length; el.textContent = n + '자' + (n < 100 ? ' · 100자 이상 권장' : ' ✓'); }
  $('tmDef').addEventListener('input', function () { T.def = this.value; saveT(); count(this); renderGloss(); });
  $('tmModelDesc').addEventListener('input', function () { T.modelDesc = this.value; saveT(); });
  function renderGrow() {
    var box = $('tmGrow'); box.innerHTML = '';
    team.members.forEach(function (name, i) {
      var l = document.createElement('label'); l.innerHTML = '<span></span><textarea></textarea>';
      l.querySelector('span').textContent = name;
      var ta = l.querySelector('textarea'); ta.value = T.grow[i] || ''; ta.placeholder = '처음 내 개념과 비교해, 팀 학습으로 무엇이 넓어지고 분명해졌나요?';
      ta.addEventListener('input', function () { T.grow[i] = ta.value; saveT(); });
      box.appendChild(l);
    });
  }
  function tab(t) { ['text', 'sketch', 'upload'].forEach(function (k) { $('tmTab-' + k).setAttribute('aria-selected', k === t ? 'true' : 'false'); $('tmPane-' + k).hidden = k !== t; }); T.model.tab = t; saveT(); }
  function procLines() { var ps = procFilled(), out = []; for (var i = 0; i + 1 < ps.length; i++) out.push(clean(ps[i].name) + ' → ' + clean(ps[i + 1].name) + ' : '); return out.join('\n'); }
  function norm(lines) { return R.relLines(lines).map(function (l) { var p = l.split(' : '); return p[0].replace(' → ', ' -> ') + (p[1] ? ' : ' + p[1].replace(/[:>]/g, ' ').slice(0, 12) : ''); }); }
  var lastSvg = null;
  function draw(save) {
    var text = $('tmModelText').value, out = $('tmOut'), err = $('tmErr');
    if (save) { T.model.text = text; saveT(); }
    err.textContent = ''; out.innerHTML = ''; lastSvg = null; $('tmDl-text').hidden = true;
    if (!text.trim()) return;
    if (!RHM) { err.textContent = '도식 도구를 불러오지 못했습니다. 새로고침해 주세요.'; return; }
    RHM.renderText(norm(text.split('\n')).join('\n') || text).then(function (r) {
      if (r.errors && r.errors.length) { err.textContent = r.errors.join(' '); return; }
      r.svg.removeAttribute('width'); r.svg.removeAttribute('height'); r.svg.classList.add('mc-svg');
      out.appendChild(r.svg); lastSvg = r.svg; $('tmDl-text').hidden = false;
      if (T.model.tab === 'text' || !T.model.tab) renderSum();
    }, function (e) { err.textContent = e.message; });
  }
  function showImg(kind, src) { var img = $('tmImg-' + kind), dl = $('tmDl-' + kind); img.hidden = !src; dl.hidden = !src; if (src) { img.src = src; dl.href = src; dl.download = 'AI와인간의학습_' + wk + '주차_팀모형.png'; } }
  function renderModel() {
    $('tmModelText').value = T.model.text != null ? T.model.text : procLines();
    tab(T.model.tab || 'text'); draw(false);
    showImg('sketch', T.model.sketch && T.model.sketch.png); showImg('upload', T.model.upload);
  }
  ['text', 'sketch', 'upload'].forEach(function (k) { $('tmTab-' + k).addEventListener('click', function () { tab(k); }); });
  $('tmDraw').addEventListener('click', function () { draw(true); });
  $('tmFromProc').addEventListener('click', function () { $('tmModelText').value = procLines(); draw(true); });
  $('tmDl-text').addEventListener('click', function () {
    if (!lastSvg) return;
    RHM.svgToPng(lastSvg).then(function (url) { var a = document.createElement('a'); a.href = url; a.download = 'AI와인간의학습_' + wk + '주차_팀모형.png'; document.body.appendChild(a); a.click(); a.remove(); });
  });
  $('tmOpen').addEventListener('click', function () {
    if (!RHM) { alert('그림판 도구를 불러오지 못했습니다. 새로고침해 주세요.'); return; }
    RHM.openSketch({ scene: T.model.sketch && T.model.sketch.scene, title: wk + '주차 팀 학습 — 팀 최종 의견 도식화',
      help: '① 상자 글자를 두 번 눌러 이름을 바꿉니다. ② 사각형(2)·화살표(5)·글자(8)로 팀이 합의한 요소와 과정을 그립니다. ③ 다 그렸으면 [저장하고 닫기]를 누릅니다.',
      starter: function (lib) {
        var st = procFilled().slice(0, 7), els = [{ type: 'ellipse', id: 'def', x: 60, y: 20, width: 260, height: 80, strokeColor: '#6b3fa0', backgroundColor: '#efe8f7', fillStyle: 'solid', strokeWidth: 2, roughness: 0, label: { text: '팀이 합의한 정의', fontSize: 20, fontFamily: 2 } }];
        (st.length ? st : [{ name: '단계 1' }, { name: '단계 2' }, { name: '단계 3' }]).forEach(function (s, i, a) {
          els.push({ type: 'rectangle', id: 's' + i, x: 60 + i * 230, y: 180, width: 190, height: 70, strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, roundness: { type: 3 }, label: { text: clean(s.name), fontSize: 18, fontFamily: 2 } });
          if (i + 1 < a.length) els.push({ type: 'arrow', x: 250 + i * 230, y: 215, width: 40, height: 0, points: [[0, 0], [40, 0]], strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, start: { id: 's' + i }, end: { id: 's' + (i + 1) }, endArrowhead: 'arrow' });
        });
        return lib.convertToExcalidrawElements(els);
      }
    }).then(function (r) { if (!r) return; T.model.sketch = { png: r.dataUrl, scene: r.scene }; if (!set(tkey(), T)) { T.model.sketch = { png: r.dataUrl }; saveT(); } showImg('sketch', r.dataUrl); });
  });
  $('tmFile').addEventListener('change', function () {
    var file = this.files[0]; this.value = '';
    if (!file || !/^image\//.test(file.type)) { alert('그림 파일(JPG, PNG 등)을 골라 주세요.'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        T.model.upload = c.toDataURL('image/jpeg', 0.85); if (set(tkey(), T)) showImg('upload', T.model.upload);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });

  // ── AI 촉진 질문 ──
  var busy = {};
  // 질문에서 시작한다: AI 질문 칸을 각 단계 설명 바로 아래로 옮긴다
  ['kw', 'proc', 'agree', 'final'].forEach(function (k) {
    var box = document.querySelector('.tm-ai[data-sec="' + k + '"]'), desc = box.parentNode.querySelector('.tm-desc');
    if (desc) desc.parentNode.insertBefore(box, desc.nextSibling);
  });
  function renderAI(sec) {
    var box = document.querySelector('.tm-ai[data-sec="' + sec + '"]');
    if (!(T.ai[sec] || []).length && SEC[sec] && SEC[sec].q) { T.ai[sec] = [tx(SEC[sec].q)]; set(tkey(), T); }   // 첫 질문은 바로 보인다
    var qs = T.ai[sec] || [];
    box.innerHTML = '<div class="bar"><span class="k">AI 질문 — 먼저 함께 생각하고 이야기한 뒤 아래 칸을 채워 보세요</span><button type="button" class="btn btn-sm"></button></div><ol></ol><p class="wait" hidden></p><p class="hint tm-ai-hint">칸을 채운 뒤 [다음 질문 받기]를 누르면, AI가 팀이 쓴 내용을 읽고 이어서 묻습니다. AI는 답을 알려 주지 않아요.</p>';
    var btn = box.querySelector('button'), ol = box.querySelector('ol'), wait = box.querySelector('.wait');
    btn.textContent = '다음 질문 받기';
    btn.disabled = !!busy[sec]; wait.hidden = !busy[sec]; wait.textContent = 'AI가 팀이 쓴 내용을 읽고 질문을 만들고 있어요…';
    ol.hidden = !qs.length;
    qs.forEach(function (q) { var li = document.createElement('li'); li.textContent = q; ol.appendChild(li); });
    btn.addEventListener('click', function () { ask(sec); });
  }
  function draft(sec) {
    var lab = function (i) { return '팀원 ' + (i + 1); };
    if (sec === 'kw') return team.members.map(function (m, i) { return lab(i) + ': ' + ((T.kw[i] || []).join(', ') || '(없음)'); }).join('\n') + '\n팀 보드: ' + board().map(function (x) { return x.k + '(' + x.who.length + '명)'; }).join(', ');
    if (sec === 'proc') return team.members.map(function (m, i) { return lab(i) + ' 생각의 변화: ' + (clean(T.change[i]) || '(비어 있음)'); }).join('\n') + '\n팀의 학습 과정:\n' + (procFilled().map(function (p, i) { return (i + 1) + '. ' + clean(p.name) + (clean(p.desc) ? ' — ' + clean(p.desc) : ''); }).join('\n') || '(아직 비어 있음)');
    if (sec === 'agree') return '갈린 의견: ' + (clean(T.diff) || '(비어 있음)') + '\n조정 과정: ' + (clean(T.how) || '(비어 있음)') + '\n합의한 정의: ' + (clean(T.def) || '(비어 있음)');
    return '합의한 정의: ' + (clean(T.def) || '(비어 있음)') + '\n도식: ' + (clean($('tmModelText').value) || '(없음)') + '\n개념의 확장: ' + team.members.map(function (m, i) { return lab(i) + ' ' + (clean(T.grow[i]) || '(없음)'); }).join(' / ');
  }
  function ask(sec) {
    var S = SEC[sec], W = WK(wk), ms = members(), w = wk, q = tx(S.q);
    T.ai[sec] = T.ai[sec] || [];
    if (!T.ai[sec].length) { T.ai[sec].push(q); saveT(); renderAI(sec); return; }   // 첫 질문은 정해 둔 질문
    var ctx = ['[수업] ' + D.course, '[팀 학습의 목적] ' + D.teamGoal,
      '[팀 학습] ' + wk + '주차 「' + W.title + '」 개인 학습을 마친 팀원 ' + ms.length + '명이 1 팀 아이디어 모으기 → 2 핵심 키워드 공유 → 3 학습 과정 공유(생각의 변화) → 4 팀 의견 조정과 합의 → 5 팀 최종 의견 도식화 순서로 학습한다. 지금은 ' + S.n + ' ' + S.ko + '.',
      '[팀 질문 4원칙 — 모든 질문에 지킨다]\n' + D.teamAxes.map(function (a) { return a.no + ') ' + a.ko + ': ' + a.desc; }).join('\n'),
      '[이 단계의 질문 가이드 — 이대로 묻는다] ' + tx(S.guide),
      '[질문 대상] 학생 한 명이 아니라 팀 전체에게 묻는다. 한 번에 질문 하나만, 세 문장 이내로 짧게 묻고, 정답은 주지 않는다. 이미 한 질문을 되풀이하지 않는다. 팀원 이름 대신 ‘팀원 1, 2’로 부른다.',
      '[팀원 개인 정의]\n' + ms.map(function (m, i) { return '- 팀원 ' + (i + 1) + ': ' + (m.def ? m.def.slice(0, 400) : '(없음)'); }).join('\n')];
    var history = [{ role: 'ai', text: q }];
    T.ai[sec].slice(1).forEach(function (x) { history.push({ role: 'me', text: '(팀이 이야기를 나눔)' }); history.push({ role: 'ai', text: x }); });
    history.push({ role: 'me', text: '(팀이 지금까지 쓴 내용)\n' + draft(sec) });
    busy[sec] = true; renderAI(sec);
    fetch(ASK_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ harness: 0, step: 'AI와 인간의 학습 ' + w + '주차 팀 학습 · ' + S.n + ' ' + S.ko, goal: tx(S.goal) + '\n\n' + ctx.join('\n\n'), question: q,
        guide: { check: S.check.map(tx), end: tx(S.end) }, course: D.course, history: history }) })
      .then(function (r) { return r.json(); })
      .then(function (res) { if (res.error || !res.question) throw new Error(res.error || 'empty'); if (w === wk) { T.ai[sec].push(res.question); saveT(); } })
      .catch(function () { alert('질문을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'); })
      .then(function () { busy[sec] = false; if (w === wk) renderAI(sec); });
  }

  // ── 팀 요약 · PDF ──
  function teamHTML(png) {
    var W = WK(wk), ms = members(), e = R.esc, p = R.para, h = [], b = board(), ps = procFilled();
    h.push('<div class="rp-head"><div class="rp-eyebrow">DET0000 AI와 인간의 학습 · ' + wk + '주차 팀 학습 요약</div><h3 class="rp-title">' + e(W.title) + '</h3>');
    h.push('<div class="rp-meta"><span>팀 <b>' + e(team.team) + '</b></span><span>' + R.fmtDate() + '</span></div><ul class="rp-team-members">' + team.members.map(function (m) { return '<li>' + e(m) + '</li>'; }).join('') + '</ul></div>');
    h.push('<div class="rp-sec"><div class="rp-k">팀이 합의한 정의 · ' + e(topic()) + '</div><div class="rp-box em"><p><b>' + p(T.def || '—') + '</b></p></div></div>');
    h.push('<div class="rp-sec"><div class="rp-k">5 · 팀의 최종 도식</div>' + (png ? '<img class="rp-img" src="' + png + '" alt="팀의 최종 도식">' : '') + (clean(T.modelDesc) ? '<p>' + p(T.modelDesc) + '</p>' : '') + (!png && !clean(T.modelDesc) ? '<p class="rp-muted">—</p>' : '') + '</div>');
    h.push('<div class="rp-sec"><div class="rp-k">4 · 팀 의견 조정과 합의</div><div class="rp-defs"><div class="rp-box"><div class="rp-k">의견이 갈린 부분</div><p>' + p(T.diff || '—') + '</p></div><div class="rp-box"><div class="rp-k">조정 과정</div><p>' + p(T.how || '—') + '</p></div></div></div>');
    h.push('<div class="rp-sec"><div class="rp-k">3 · 학습 과정 · 팀원마다 생각의 변화</div>' + (ps.length ? '<ol class="rp-stages">' + ps.map(function (s) { return '<li><b>' + e(s.name) + '</b>' + (clean(s.desc) ? ' — ' + e(s.desc) : '') + '</li>'; }).join('') + '</ol>' : '<p class="rp-muted">—</p>') +
      '<div class="rp-defs">' + ms.map(function (m, i) { return '<div class="rp-box"><div class="rp-k">' + e(m.name) + '</div><p><b>처음 생각:</b> ' + p(m.first || '—') + '</p><p><b>바뀐 과정:</b> ' + p(T.change[i] || '—') + '</p></div>'; }).join('') + '</div></div>');
    h.push('<div class="rp-sec"><div class="rp-k">2 · 팀 키워드 (모든 키워드)</div><p>' + (b.length ? b.map(function (x) { return e(x.k) + ' (' + x.who.length + '명)'; }).join(' · ') : '—') + '</p></div>');
    h.push('<div class="rp-sec"><div class="rp-k">1 · 팀 아이디어 · 팀원마다 개념의 확장</div><div class="rp-defs">' + ms.map(function (m, i) { return '<div class="rp-box"><div class="rp-k">' + e(m.name) + '</div><p><b>처음 정의:</b> ' + p(m.def || '—') + '</p><p><b>넓어진 점:</b> ' + p(T.grow[i] || '—') + '</p></div>'; }).join('') + '</div></div>');
    var qs = [].concat(T.ai.kw || [], T.ai.proc || [], T.ai.agree || [], T.ai.final || []);
    if (qs.length) h.push('<div class="rp-sec"><div class="rp-k">팀이 함께 답한 AI 질문</div><ol class="rp-stages">' + qs.map(function (q) { return '<li>' + e(q) + '</li>'; }).join('') + '</ol></div>');
    return h.join('');
  }
  function modelPng() {
    var m = T.model;
    if (m.tab === 'sketch' && m.sketch && m.sketch.png) return Promise.resolve(m.sketch.png);
    if (m.tab === 'upload' && m.upload) return Promise.resolve(m.upload);
    if (lastSvg && RHM) return RHM.svgToPng(lastSvg).catch(function () { return ''; });
    return Promise.resolve((m.sketch && m.sketch.png) || m.upload || '');
  }
  function renderSum() { $('tmSumBody').innerHTML = teamHTML(''); modelPng().then(function (png) { if (png) $('tmSumBody').innerHTML = teamHTML(png); }); }
  $('tmRefresh').addEventListener('click', renderSum);
  $('tmPdf').addEventListener('click', function () {
    var b = this; b.disabled = true; b.textContent = 'PDF 만드는 중…';
    modelPng().then(function (png) { renderSum(); return R.pdf(teamHTML(png), 'AI와인간의학습_' + wk + '주차_팀학습_' + team.team + '.pdf'); })
      .then(function () { b.disabled = false; b.textContent = '팀 학습 PDF 내려받기'; });
  });

  // 대문 흐름 띠: 0~5 + 요약(누르면 그 단계로), 아래 팀 질문 4원칙 띠
  (function () {
    var ol = $('tmFlowStrip'), cls = { '1': 'ph0', '2': 'ph0', '3': 'ph1', '4': 'ph2', '5': 'ph3' };
    D.team.concat([{ n: '✓', ko: '팀 요약 · PDF', out: '팀 학습 PDF', key: 'sum' }]).forEach(function (t) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.className = 'cp-flow-item ' + (t.key === 'sum' ? 'ph3 mc' : (cls[t.n] || 'ph0'));
      a.href = '#' + (t.key === 'sum' ? 'tmSum' : 'tmS' + t.n);
      a.innerHTML = '<span class="n"></span><span class="t"></span><span class="o"></span>';
      a.querySelector('.n').textContent = t.key === 'sum' ? '✓' : pad2(t.n);
      a.querySelector('.t').textContent = t.ko;
      if (t.key !== 'sum') a.querySelector('.o').textContent = t.out;
      a.addEventListener('click', function (e) { e.preventDefault(); if ($('tmLearn').hidden) { $('tmSetup').scrollIntoView({ behavior: 'smooth' }); return; } showStep(t.key === 'sum' ? 'sum' : t.key, true); });
      li.appendChild(a); ol.appendChild(li);
    });
    var band = $('tmAxesBand');
    D.teamAxes.forEach(function (x, i) { var li = document.createElement('li'); li.className = 'ph' + i; li.innerHTML = '<b></b><span></span>'; li.querySelector('b').textContent = x.ko; li.querySelector('span').textContent = '원칙 ' + x.no; band.appendChild(li); });
  })();
  function pad2(n) { return /^\d$/.test(n) ? '0' + n : n; }

  if (team && team.team && team.members && team.members.length >= 2 && (!SYNC || team.code)) start(); else showSetup();
})();
