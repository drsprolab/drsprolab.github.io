/* AI와 인간의 학습 · 팀 학습
 * 주차마다: 0 팀원 개인 학습 모으기 → ① 팀 학습의 정의 → ② 학습 단계 → ③ 최종 모형 → 팀 요약·PDF
 * - 팀 이름과 팀원 이름(2명 이상)을 적어야 시작한다. 저장: aihl-team {team, members[]}
 * - 주차별 팀 기록: aihl-team-w<주차> {inputs{팀원번호:글}, def, stages[{name,desc}], model{text,sketch,upload,tab}, modelDesc, ai{def,stages,model:[질문]}}
 * - 개인 학습은 학생마다 다른 브라우저에 있으므로, 개인 요약의 [팀 학습용 복사] 글을 붙여 넣어 모은다([나의 정의], [핵심 관계] 표시를 읽는다).
 * - AI 촉진 질문: Conceptualization과 같은 중계(Concept.gs). 팀원 이름은 보내지 않고 '팀원 1, 2…'로 보낸다. */
(function () {
  'use strict';
  var ASK_URL = 'https://script.google.com/macros/s/AKfycbz0-YhA73OcU0QqDDUrXS2eIDOd3E6Ij0Wg3m-7ND1Dh2hxiCRSXHXkfP0Ww9ln894c/exec';
  var D = window.AIHL, WEEKS = D.weeks, R = window.AIHLReport, RHM = window.ResearchHelpModel;
  // 팀 학습 단계별 질문·목적·확인할 사항은 weeks.js의 team 배열(교수법 PDF와 같은 내용)
  var SEC = {}; D.team.forEach(function (t) { if (t.q) SEC[t.key] = { ko: t.n + ' ' + t.ko, q: t.q, goal: t.goal, check: t.check, end: t.end }; });

  function $(id) { return document.getElementById(id); }
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { alert('이 브라우저에 저장하지 못했습니다(저장 공간 부족). 그림을 PNG로 내려받아 두세요.'); return false; } }
  function clean(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }

  var team = get('aihl-team', null), wk = 1, T = null;
  try { wk = Math.min(3, Math.max(1, +localStorage.getItem('aihl-team-week') || 1)); } catch (e) { /* 무시 */ }
  function tkey() { return 'aihl-team-w' + wk; }
  function loadT() { T = get(tkey(), {}); T.inputs = T.inputs || {}; T.stages = T.stages || [{ name: '', desc: '' }]; T.model = T.model || {}; T.ai = T.ai || {}; }
  function saveT() { set(tkey(), T); }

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
    $('tmTeamName').value = team ? team.team : '';
    $('tmMembers').innerHTML = '';
    var ms = team ? team.members.slice() : [R.name()];
    while (ms.length < 3) ms.push('');
    ms.forEach(memberRow);
    $('tmTeamName').focus();
  }
  $('tmAddMember').addEventListener('click', function () { if ($('tmMembers').children.length < 8) memberRow(''); });
  $('tmSetupForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var tn = clean($('tmTeamName').value), ms = [].map.call($('tmMembers').querySelectorAll('input'), function (i) { return clean(i.value); }).filter(Boolean);
    var msg = !tn ? '팀 이름을 적어 주세요.' : ms.length < 2 ? '팀원 이름을 두 명 이상 적어 주세요.' : ms.some(function (m) { return m.length < 2; }) ? '팀원 이름을 두 글자 이상 적어 주세요.' : '';
    $('tmSetupMsg').textContent = msg;
    if (msg) return;
    team = { team: tn, members: ms }; set('aihl-team', team);
    start();
  });
  $('tmEditTeam').addEventListener('click', showSetup);

  function start() {
    $('tmSetup').hidden = true; $('tmLearn').hidden = false;
    $('tmTeamShow').textContent = team.team;
    $('tmWhoShow').textContent = '팀원 ' + team.members.join(', ');
    selectWeek(wk);
  }

  function renderWeeks() {
    var nav = $('tmWeeks'); nav.innerHTML = '';
    WEEKS.forEach(function (w) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'cp-week';
      if (w.no === wk) b.setAttribute('aria-current', 'true');
      b.innerHTML = '<span class="wn"></span><span class="wt"></span>';
      b.querySelector('.wn').textContent = w.no + '주차 팀 학습';
      b.querySelector('.wt').textContent = w.title;
      b.addEventListener('click', function () { selectWeek(w.no); });
      nav.appendChild(b);
    });
  }

  function selectWeek(n) {
    wk = n; try { localStorage.setItem('aihl-team-week', String(n)); } catch (e) { /* 무시 */ }
    loadT(); renderWeeks(); renderInputs(); renderDefs();
    $('tmDef').value = T.def || ''; count($('tmDef'));
    renderStages(); renderModel();
    $('tmModelDesc').value = T.modelDesc || '';
    ['def', 'stages', 'model'].forEach(renderAI);
    renderSum();
  }

  // ── 0. 개인 학습 모으기 ──
  function parse(text) {
    var t = String(text || ''), def = '', rels = [];
    var m = t.match(/\[나의 정의\]\s*([\s\S]*?)(?=\n\[|$)/);
    if (m) def = m[1].trim(); else def = t.trim();
    var r = t.split('[핵심 관계]')[1];
    rels = R.relLines(r ? r.split('\n') : t.split('\n'));
    return { def: def, rels: rels };
  }
  function renderInputs() {
    var box = $('tmInputs'); box.innerHTML = '';
    team.members.forEach(function (name, i) {
      var c = document.createElement('div'); c.className = 'tm-input';
      c.innerHTML = '<h3></h3><textarea placeholder="Conceptualization 요약에서 [팀 학습용 복사]한 내용을 붙여 넣으세요."></textarea><div class="mc-bar"><button type="button" class="btn btn-sm">이 브라우저의 내 학습 불러오기</button><span class="st"></span></div>';
      c.querySelector('h3').textContent = (i + 1) + '. ' + name;
      var ta = c.querySelector('textarea'), st = c.querySelector('.st');
      ta.value = T.inputs[i] || '';
      function status() { var p = parse(ta.value); st.textContent = ta.value.trim() ? (p.def ? '정의를 읽었습니다' + (p.rels.length ? ' · 관계 ' + p.rels.length + '줄' : '') : '[나의 정의]를 찾지 못했습니다') : '아직 비어 있습니다'; st.className = 'st' + (ta.value.trim() && p.def ? ' ok' : ''); }
      ta.addEventListener('input', function () { T.inputs[i] = ta.value; saveT(); status(); renderDefs(); });
      c.querySelector('button').addEventListener('click', function () {
        var d = R.weekData(wk);
        if (!d.def && !d.rels.length) { alert('이 브라우저에는 ' + wk + '주차 개인 학습 기록이 없습니다. Conceptualization에서 먼저 학습하거나, 복사한 글을 붙여 넣어 주세요.'); return; }
        if (!R.weekDone(wk) && !confirm(wk + '주차 개인 학습을 아직 다 마치지 않았습니다. 지금까지의 답으로 불러올까요?')) return;
        ta.value = R.teamText(wk); ta.dispatchEvent(new Event('input'));
      });
      status(); box.appendChild(c);
    });
  }
  function members() { return team.members.map(function (n, i) { var p = parse(T.inputs[i]); return { name: n, def: p.def, rels: p.rels }; }); }

  // ── ① 팀 정의 ──
  function renderDefs() {
    var box = $('tmDefs'); box.innerHTML = '';
    members().forEach(function (m) {
      var d = document.createElement('div'); d.className = 'rp-box';
      d.innerHTML = '<div class="rp-k"></div><p></p>';
      d.querySelector('.rp-k').textContent = m.name + '의 정의';
      d.querySelector('p').textContent = m.def || '(0단계에 아직 붙여 넣지 않았습니다)';
      box.appendChild(d);
    });
  }
  function count(ta) {
    var el = document.querySelector('.tm-count[data-for="' + ta.id + '"]'); if (!el) return;
    var n = clean(ta.value).length; el.textContent = n + '자' + (n < 100 ? ' · 100자 이상 권장' : ' ✓');
  }
  $('tmDef').addEventListener('input', function () { T.def = this.value; saveT(); count(this); });
  $('tmModelDesc').addEventListener('input', function () { T.modelDesc = this.value; saveT(); });

  // ── ② 학습 단계 ──
  function renderStages() {
    var ol = $('tmStages'); ol.innerHTML = '';
    T.stages.forEach(function (s, i) {
      var li = document.createElement('li'); li.className = 'tm-stage';
      li.innerHTML = '<span class="no" aria-hidden="true"></span><div class="f"><input type="text" maxlength="40" placeholder="단계 이름 (예: 경험하기)" aria-label="단계 이름"><textarea placeholder="이 단계에서 일어나는 일" aria-label="단계 설명"></textarea></div>' +
        '<div class="ops"><button type="button" data-op="up" aria-label="위로">↑</button><button type="button" data-op="down" aria-label="아래로">↓</button><button type="button" data-op="del" aria-label="단계 지우기">✕</button></div>';
      var inp = li.querySelector('input'), ta = li.querySelector('textarea');
      inp.value = s.name || ''; ta.value = s.desc || '';
      inp.addEventListener('input', function () { s.name = inp.value; saveT(); });
      ta.addEventListener('input', function () { s.desc = ta.value; saveT(); });
      li.querySelector('.ops').addEventListener('click', function (e) {
        var op = e.target.getAttribute('data-op'); if (!op) return;
        if (op === 'del') { if (T.stages.length > 1) T.stages.splice(i, 1); else T.stages[0] = { name: '', desc: '' }; }
        if (op === 'up' && i > 0) T.stages.splice(i - 1, 0, T.stages.splice(i, 1)[0]);
        if (op === 'down' && i < T.stages.length - 1) T.stages.splice(i + 1, 0, T.stages.splice(i, 1)[0]);
        saveT(); renderStages();
      });
      ol.appendChild(li);
    });
  }
  $('tmAddStage').addEventListener('click', function () { if (T.stages.length < 12) { T.stages.push({ name: '', desc: '' }); saveT(); renderStages(); } });
  function stagesFilled() { return T.stages.filter(function (s) { return clean(s.name); }); }

  // ── ③ 최종 모형 (연구 도움과 같은 도식 도구) ──
  function tab(t) {
    ['text', 'sketch', 'upload'].forEach(function (k) { $('tmTab-' + k).setAttribute('aria-selected', k === t ? 'true' : 'false'); $('tmPane-' + k).hidden = k !== t; });
    T.model.tab = t; saveT();
  }
  function membersRels() { var out = []; members().forEach(function (m) { m.rels.forEach(function (r) { if (out.indexOf(r) < 0) out.push(r); }); }); return out; }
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
  function showImg(kind, src) {
    var img = $('tmImg-' + kind), dl = $('tmDl-' + kind);
    img.hidden = !src; dl.hidden = !src;
    if (src) { img.src = src; dl.href = src; dl.download = 'AI와인간의학습_' + wk + '주차_팀모형.png'; }
  }
  function renderModel() {
    $('tmModelText').value = T.model.text != null ? T.model.text : membersRels().join('\n');
    tab(T.model.tab || 'text'); draw(false);
    showImg('sketch', T.model.sketch && T.model.sketch.png); showImg('upload', T.model.upload);
  }
  $('tmTab-text').addEventListener('click', function () { tab('text'); });
  $('tmTab-sketch').addEventListener('click', function () { tab('sketch'); });
  $('tmTab-upload').addEventListener('click', function () { tab('upload'); });
  $('tmDraw').addEventListener('click', function () { draw(true); });
  $('tmFromMembers').addEventListener('click', function () { $('tmModelText').value = membersRels().join('\n'); draw(true); });
  $('tmDl-text').addEventListener('click', function () {
    if (!lastSvg) return;
    RHM.svgToPng(lastSvg).then(function (url) { var a = document.createElement('a'); a.href = url; a.download = 'AI와인간의학습_' + wk + '주차_팀모형.png'; document.body.appendChild(a); a.click(); a.remove(); });
  });
  $('tmOpen').addEventListener('click', function () {
    if (!RHM) { alert('그림판 도구를 불러오지 못했습니다. 새로고침해 주세요.'); return; }
    RHM.openSketch({ scene: T.model.sketch && T.model.sketch.scene,
      title: wk + '주차 팀 학습 — 최종 모형 그리기',
      help: '① 상자 글자를 두 번 눌러 이름을 바꿉니다. ② 사각형(2)·화살표(5)·글자(8)로 개념과 관계를 더합니다. ③ 다 그렸으면 [저장하고 닫기]를 누릅니다.',
      starter: function (lib) {
        var st = stagesFilled().slice(0, 7), els = [{ type: 'ellipse', id: 'def', x: 60, y: 20, width: 260, height: 80, strokeColor: '#6b3fa0', backgroundColor: '#efe8f7', fillStyle: 'solid', strokeWidth: 2, roughness: 0, label: { text: '우리 팀의 정의', fontSize: 20, fontFamily: 2 } }];
        (st.length ? st : [{ name: '단계 1' }, { name: '단계 2' }, { name: '단계 3' }]).forEach(function (s, i, a) {
          els.push({ type: 'rectangle', id: 's' + i, x: 60 + i * 230, y: 180, width: 190, height: 70, strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, roundness: { type: 3 }, label: { text: clean(s.name), fontSize: 18, fontFamily: 2 } });
          if (i + 1 < a.length) els.push({ type: 'arrow', x: 250 + i * 230, y: 215, width: 40, height: 0, points: [[0, 0], [40, 0]], strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, start: { id: 's' + i }, end: { id: 's' + (i + 1) }, endArrowhead: 'arrow' });
        });
        return lib.convertToExcalidrawElements(els);
      }
    }).then(function (r) {
      if (!r) return;
      T.model.sketch = { png: r.dataUrl, scene: r.scene };
      if (!set(tkey(), T)) { T.model.sketch = { png: r.dataUrl }; saveT(); }
      showImg('sketch', r.dataUrl);
    });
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
  function renderAI(sec) {
    var box = document.querySelector('.tm-ai[data-sec="' + sec + '"]'), qs = T.ai[sec] || [];
    box.innerHTML = '<div class="bar"><span class="k">AI 촉진 질문 — 팀이 함께 이야기해 보세요</span><button type="button" class="btn btn-sm"></button></div><ol></ol><p class="wait" hidden></p>';
    var btn = box.querySelector('button'), ol = box.querySelector('ol'), wait = box.querySelector('.wait');
    btn.textContent = qs.length ? '다음 질문 받기' : 'AI에게 질문 받기';
    btn.disabled = !!busy[sec];
    wait.hidden = !busy[sec]; wait.textContent = 'AI가 팀의 생각을 읽고 질문을 만들고 있어요…';
    ol.hidden = !qs.length;
    qs.forEach(function (q) { var li = document.createElement('li'); li.textContent = q; ol.appendChild(li); });
    btn.addEventListener('click', function () { ask(sec); });
  }
  function draft(sec) {
    if (sec === 'def') return clean(T.def) || '(아직 비어 있음)';
    if (sec === 'stages') { var s = stagesFilled(); return s.length ? s.map(function (x, i) { return (i + 1) + '. ' + clean(x.name) + (clean(x.desc) ? ' — ' + clean(x.desc) : ''); }).join('\n') : '(아직 비어 있음)'; }
    return (clean($('tmModelText').value) ? '관계:\n' + $('tmModelText').value.trim() : '(도식 글 없음)') + (clean(T.modelDesc) ? '\n설명: ' + clean(T.modelDesc) : '');
  }
  function ask(sec) {
    var S = SEC[sec], W = WEEKS[wk - 1], ms = members(), w = wk;
    var ctx = ['[수업] ' + D.course, '[팀 학습] ' + wk + '주차 「' + W.title + '」을 마친 팀원 ' + ms.length + '명이 개인 학습을 바탕으로 팀의 정의 → 학습 단계 → 최종 모형을 함께 세운다. 지금은 ' + S.ko + '.',
      '[질문 대상] 학생 한 명이 아니라 팀 전체에게 묻는다. 팀원들의 생각에서 공통점과 차이를 짚어 토론과 합의를 이끈다. 한 번에 질문 하나만, 정답은 주지 않는다. 이미 한 질문을 되풀이하지 않는다.',
      '[팀원 개인 정의]\n' + ms.map(function (m, i) { return '- 팀원 ' + (i + 1) + ': ' + (m.def ? m.def.slice(0, 500) : '(없음)'); }).join('\n')];
    if (sec !== 'def' && clean(T.def)) ctx.push('[팀의 정의] ' + clean(T.def));
    if (sec === 'model' && stagesFilled().length) ctx.push('[팀의 학습 단계] ' + draft('stages').replace(/\n/g, ' / '));
    var history = [{ role: 'ai', text: S.q }];
    (T.ai[sec] || []).slice(1).forEach(function (q) { history.push({ role: 'me', text: '(팀이 이야기를 나눔)' }); history.push({ role: 'ai', text: q }); });
    history.push({ role: 'me', text: '(팀의 지금 생각)\n' + draft(sec) });
    T.ai[sec] = T.ai[sec] || [];
    if (!T.ai[sec].length) { T.ai[sec].push(S.q); saveT(); renderAI(sec); return; }
    busy[sec] = true; renderAI(sec);
    fetch(ASK_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ harness: 0, step: 'AI와 인간의 학습 ' + w + '주차 팀 학습 · ' + S.ko, goal: S.goal + '\n\n' + ctx.join('\n\n'), question: S.q,
        guide: { check: S.check, end: S.end }, course: D.course, history: history }) })
      .then(function (r) { return r.json(); })
      .then(function (res) { if (res.error || !res.question) throw new Error(res.error || 'empty'); if (w === wk) { T.ai[sec].push(res.question); saveT(); } })
      .catch(function () { alert('질문을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'); })
      .then(function () { busy[sec] = false; if (w === wk) renderAI(sec); });
  }

  // ── 팀 요약 · PDF ──
  function teamHTML(png) {
    var W = WEEKS[wk - 1], ms = members(), e = R.esc, p = R.para, st = stagesFilled(), rels = R.relLines(($('tmModelText').value || '').split('\n')), h = [];
    h.push('<div class="rp-head"><div class="rp-eyebrow">DET0000 AI와 인간의 학습 · ' + wk + '주차 팀 학습 요약</div><h3 class="rp-title">' + e(W.title) + '</h3>');
    h.push('<div class="rp-meta"><span>팀 <b>' + e(team.team) + '</b></span><span>' + R.fmtDate() + '</span></div><ul class="rp-team-members">' + team.members.map(function (m) { return '<li>' + e(m) + '</li>'; }).join('') + '</ul></div>');
    h.push('<div class="rp-sec"><div class="rp-k">팀원 개인의 정의</div><div class="rp-defs">' + ms.map(function (m) { return '<div class="rp-box"><div class="rp-k">' + e(m.name) + '</div><p>' + p(m.def || '—') + '</p></div>'; }).join('') + '</div></div>');
    h.push('<div class="rp-sec"><div class="rp-k">① 우리 팀의 정의</div><div class="rp-box em"><p>' + p(T.def || '—') + '</p></div></div>');
    h.push('<div class="rp-sec"><div class="rp-k">② 학습 단계</div>' + (st.length ? '<ol class="rp-stages">' + st.map(function (s) { return '<li><b>' + e(s.name) + '</b>' + (clean(s.desc) ? ' — ' + e(s.desc) : '') + '</li>'; }).join('') + '</ol>' : '<p class="rp-muted">—</p>') + '</div>');
    h.push('<div class="rp-sec"><div class="rp-k">③ 최종 모형</div>' + (png ? '<img class="rp-img" src="' + png + '" alt="팀의 최종 모형">' : '') +
      (rels.length ? '<ul class="rp-rels">' + rels.map(function (r) { return '<li>' + e(r) + '</li>'; }).join('') + '</ul>' : '') + (clean(T.modelDesc) ? '<div class="rp-box"><div class="rp-k">모형 설명</div><p>' + p(T.modelDesc) + '</p></div>' : '') + (!png && !rels.length ? '<p class="rp-muted">—</p>' : '') + '</div>');
    var qs = [].concat(T.ai.def || [], T.ai.stages || [], T.ai.model || []);
    if (qs.length) h.push('<div class="rp-sec"><div class="rp-k">팀이 함께 답한 AI 질문</div><ol class="rp-stages">' + qs.map(function (q) { return '<li>' + e(q) + '</li>'; }).join('') + '</ol></div>');
    return h.join('');
  }
  function modelPng() {
    var m = T.model, pick = m.tab === 'upload' ? m.upload || (m.sketch && m.sketch.png) : (m.sketch && m.sketch.png) || m.upload;
    if (m.tab !== 'text' && pick) return Promise.resolve(pick);
    if (lastSvg && RHM) return RHM.svgToPng(lastSvg).catch(function () { return pick || ''; });
    return Promise.resolve(pick || '');
  }
  function renderSum() { $('tmSumBody').innerHTML = teamHTML(''); modelPng().then(function (png) { if (png) $('tmSumBody').innerHTML = teamHTML(png); }); }
  $('tmRefresh').addEventListener('click', renderSum);
  $('tmPdf').addEventListener('click', function () {
    var b = this; b.disabled = true; b.textContent = 'PDF 만드는 중…';
    modelPng().then(function (png) { renderSum(); return R.pdf(teamHTML(png), 'AI와인간의학습_' + wk + '주차_팀학습_' + team.team + '.pdf'); })
      .then(function () { b.disabled = false; b.textContent = '팀 학습 PDF 내려받기'; });
  });

  if (team && team.team && team.members && team.members.length >= 2) start(); else showSetup();
})();
