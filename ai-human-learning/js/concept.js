/* AI와 인간의 학습 · Conceptualization (3주 × 소크라테스식 문답 7단계 + Mind Conceptualization)
 * 내용은 js/weeks.js(window.AIHL)에만 둔다. 교수법 PDF도 같은 파일로 만든다(tools/ai-human-learning-method/build.py).
 * Claude 중계: hrd-intro-backend/Concept.gs (HRD개론과 같은 웹앱). 요청 POST { harness, step, goal, question, guide, history, course }
 *   - 중계가 읽는 step·goal에 수업·주차·스캐폴딩 지침·앞 단계 답을 함께 넣는다(중계를 다시 배포하지 않아도 되도록).
 * 답은 이 브라우저(localStorage)에만 저장한다: aihl-w<주차>-s<단계>. 보낸 답은 고칠 수 없다.
 * 단계는 앞 단계를 마쳐야 열린다. 주소 끝에 ?all 을 붙이면 모든 단계가 열린다(교수자 미리보기). */
(function () {
  'use strict';
  var ASK_URL = 'https://script.google.com/macros/s/AKfycbz0-YhA73OcU0QqDDUrXS2eIDOd3E6Ij0Wg3m-7ND1Dh2hxiCRSXHXkfP0Ww9ln894c/exec';
  var D = window.AIHL, STAGES = D.stages, PHASES = D.phases, WEEKS = D.weeks;
  var ALL = /[?&]all\b/.test(location.search);
  var MIN_CHARS = 100;  // 답의 최소 글자 수

  function $(id) { return document.getElementById(id); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function clip(t, n) { t = (t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; }
  function key(w, i) { return 'aihl-w' + w + '-s' + (i + 1); }  // i: 0부터 센 단계 번호
  function load(w, s) { try { return JSON.parse(localStorage.getItem(key(w, s))) || { history: [], done: false }; } catch (e) { return { history: [], done: false }; } }
  function save(w, s, st) { try { localStorage.setItem(key(w, s), JSON.stringify(st)); } catch (e) { /* 저장 불가 브라우저: 화면에서만 진행 */ } }
  function mine(w, s) { return load(w, s).history.filter(function (m) { return m.role === 'me'; }).map(function (m) { return m.text; }); }
  function isOpen(w, i) { return ALL || i === 0 || load(w, i).history.length > 0 || load(w, i - 1).done; }

  var wk = 1, cur = 0, state = null, busy = false, failed = false;
  try { wk = Math.min(WEEKS.length, Math.max(1, +localStorage.getItem('aihl-week') || 1)); } catch (e) { /* 무시 */ }

  // 교수법 흐름 띠(페이지 위쪽)
  function renderFlow() {
    var ol = $('cpFlow'); ol.innerHTML = '';
    STAGES.forEach(function (s) {
      var li = document.createElement('li');
      li.className = 'cp-flow-item ph' + s.phase + (s.mc ? ' mc' : '');
      li.innerHTML = '<span class="n"></span><span class="t"></span>';
      li.querySelector('.n').textContent = s.mc ? 'MC' : pad(s.no);
      li.querySelector('.t').textContent = s.ko;
      ol.appendChild(li);
    });
    var ph = $('cpPhases'); ph.innerHTML = '';
    PHASES.forEach(function (p, i) {
      var span = STAGES.filter(function (s) { return s.phase === i; }).length;
      var li = document.createElement('li');
      li.className = 'ph' + i; li.style.gridColumn = 'span ' + span;
      li.innerHTML = '<b></b><span></span>';
      li.querySelector('b').textContent = p.ko;
      li.querySelector('span').textContent = '지원 ' + '●●●●'.slice(0, p.support) + '○○○○'.slice(0, 4 - p.support);
      ph.appendChild(li);
    });
  }

  function renderWeeks() {
    var nav = $('cpWeeks'); nav.innerHTML = '';
    WEEKS.forEach(function (w) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cp-week';
      if (w.no === wk) b.setAttribute('aria-current', 'true');
      b.innerHTML = '<span class="wn"></span><span class="wt"></span>';
      b.querySelector('.wn').textContent = w.no + '주차';
      b.querySelector('.wt').textContent = w.title;
      b.addEventListener('click', function () { selectWeek(w.no); });
      nav.appendChild(b);
    });
  }

  function renderSteps() {
    var W = WEEKS[wk - 1], ol = $('cpSteps'); ol.innerHTML = '';
    W.steps.forEach(function (st, i) {
      var S = STAGES[i], open = isOpen(wk, i), saved = load(wk, i);
      var li = document.createElement('li'), b = document.createElement(open ? 'button' : 'div');
      b.className = 'cp-step ph' + S.phase;
      if (open) { b.type = 'button'; b.addEventListener('click', function () { select(i); }); }
      else b.setAttribute('disabled', '');
      if (i === cur) b.setAttribute('aria-current', 'step');
      b.innerHTML = '<span class="no"></span><span class="ko"></span><span class="en"></span><span class="q"></span><span class="st"></span>';
      b.querySelector('.no').textContent = S.mc ? 'MC' : pad(i + 1);
      b.querySelector('.ko').textContent = S.ko;
      b.querySelector('.en').textContent = PHASES[S.phase].ko;
      b.querySelector('.q').textContent = st.q;
      b.querySelector('.st').textContent = !open ? '앞 단계를 마치면 열려요' : saved.done ? '완료' : saved.history.length ? '진행 중' : '시작하기';
      li.appendChild(b); ol.appendChild(li);
    });
  }

  function addMsg(m) {
    var d = document.createElement('div');
    d.className = 'cp-msg ' + (m.role === 'ai' ? 'cp-ai' : 'cp-me');
    d.innerHTML = '<span class="who"></span><div class="txt"></div>';
    d.querySelector('.who').textContent = m.role === 'ai' ? (m.label || 'AI 질문') : '나의 답';
    d.querySelector('.txt').textContent = m.text;
    $('cpChat').appendChild(d);
  }

  function selectWeek(n) {
    wk = n; try { localStorage.setItem('aihl-week', String(n)); } catch (e) { /* 무시 */ }
    var W = WEEKS[n - 1];
    $('wkTitle').textContent = n + '주차: ' + W.title;
    $('wkSummary').textContent = W.summary;
    $('wkOutput').textContent = W.output;
    renderWeeks();
    // 이어서 할 단계: 아직 끝나지 않은 첫 번째 열린 단계
    var i = 0;
    while (i < W.steps.length - 1 && load(n, i).done) i++;
    select(i);
  }

  function select(i) {
    cur = i; state = load(wk, i);
    var S = STAGES[i], st = WEEKS[wk - 1].steps[i];
    $('cpEyebrow').textContent = wk + '주차 · ' + pad(i + 1) + ' / ' + pad(STAGES.length) + ' · 스캐폴딩: ' + PHASES[S.phase].ko;
    $('cpTitle').textContent = (S.mc ? '' : pad(i + 1) + '. ') + S.ko + ' — ' + st.q;
    $('cpEn').textContent = S.en;
    $('cpGoal').innerHTML = '<strong>목적:</strong> ';
    $('cpGoal').appendChild(document.createTextNode(st.goal));
    $('cpChat').innerHTML = '';
    if (!state.history.length) next(); else state.history.forEach(addMsg);
    refresh(); renderSteps();
  }

  function refresh() {
    var last = cur === STAGES.length - 1;
    $('cpForm').hidden = state.done;
    $('cpDone').hidden = !state.done;
    $('cpNext').hidden = !state.done || last;
    if (state.done) $('cpDoneMsg').textContent = last
      ? wk + '주차를 마쳤습니다. 여기서 그린 도식과 정의는 다음 주차의 질문에서 다시 꺼내 씁니다.'
      : '이 단계를 마쳤습니다. 다음 단계에서는 여기서 쓴 답을 이어받아 질문합니다.';
    $('cpSend').disabled = busy || failed;
    $('cpWait').hidden = !busy;
    $('cpRetry').hidden = !failed;
    renderMap();
  }

  // 서버에 보낼 맥락: 수업·스캐폴딩 지침 + 이 주차 앞 단계 답 + 앞 주차에서 끌어올 답
  function context() {
    var S = STAGES[cur], W = WEEKS[wk - 1], st = W.steps[cur], out = [];
    out.push('[수업] ' + D.course);
    out.push('[이번 주] ' + wk + '주차 「' + W.title + '」 — ' + W.summary);
    out.push('[이 단계의 문답 역할] 소크라테스식 문답 ' + S.no + '단계 「' + S.ko + '」: ' + S.does + '. AI의 역할: ' + S.role + '.');
    out.push('[지도 방식] ' + PHASES[S.phase].guide);
    out.push('[답의 길이] 학생은 답마다 ' + MIN_CHARS + '자 이상 써야 한다. 한 단어나 짧은 말로 끝날 질문은 피하고, 생각과 그 이유·장면을 함께 풀어 쓰게 묻는다.');
    var prev = [];
    for (var j = 0; j < cur; j++) {
      var a = mine(wk, j);
      if (a.length) prev.push('- ' + pad(j + 1) + ' ' + STAGES[j].ko + ': ' + clip(a.join(' / '), 400));
    }
    (st.refs || []).forEach(function (r) {
      var a = mine(r[0], r[1] - 1);
      prev.push('- ' + r[0] + '주차 ' + pad(r[1]) + ' ' + STAGES[r[1] - 1].ko + ': ' + (a.length ? clip(a.join(' / '), 500) : '(아직 답이 없음 — 학생에게 그때의 생각을 떠올려 적게 한다)'));
    });
    if (prev.length) out.push('[학생이 앞에서 쓴 답 — 질문에 인용하거나 연결할 수 있다]\n' + prev.join('\n'));
    return out.join('\n\n');
  }

  // 다음 질문: ASK_URL이 있으면 Claude, 없으면 정해 둔 질문
  function next() {
    var S = STAGES[cur], st = WEEKS[wk - 1].steps[cur];
    if (ASK_URL) {
      var w = wk, c = cur, s = state;
      busy = true; failed = false; refresh();
      return fetch(ASK_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          harness: S.no,
          step: 'AI와 인간의 학습 ' + w + '주차 · ' + pad(S.no) + ' ' + S.ko + ' (' + S.en + ') — ' + st.q,
          goal: st.goal + '\n\n' + context(),
          question: st.script[0], guide: { check: st.check, end: st.end }, course: D.course,
          history: s.history.map(function (m) { return { role: m.role, text: m.text }; }) }) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res.error) throw new Error(res.error);
          if (res.done) { s.done = true; s.finishedAt = new Date().toISOString(); }
          if (res.question) { s.history.push({ role: 'ai', label: res.label, text: res.question }); }
        })
        .catch(function () { failed = true; })
        .then(function () {
          busy = false; save(w, c, s);
          if (w === wk && c === cur) { $('cpChat').innerHTML = ''; s.history.forEach(addMsg); refresh(); }
          renderSteps();
        });
    }
    var asked = state.history.filter(function (m) { return m.role === 'ai'; }).length;
    if (asked >= st.script.length) { state.done = true; state.finishedAt = new Date().toISOString(); }
    else push({ role: 'ai', label: 'AI 질문 ' + '①②③④⑤'.charAt(asked), text: st.script[asked] });
    save(wk, cur, state);
  }

  function push(m) { state.history.push(m); addMsg(m); }

  // Mind Conceptualization: 'A → B : 관계' 줄을 읽어 도식으로 그린다
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, text) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  function parseLinks(texts) {
    var links = [];
    texts.join('\n').split(/\n+/).forEach(function (line) {
      var m = line.replace(/^[\s\-•*\d.)]+/, '').match(/^(.+?)\s*(?:→|->|=>|⇒|➔)\s*(.+?)(?:\s*[:：]\s*(.+))?$/);
      if (m) links.push({ a: clip(m[1], 18), b: clip(m[2], 18), r: clip(m[3] || '', 16) });
    });
    return links.slice(0, 16);
  }
  function renderMap() {
    var box = $('cpMap');
    var isMC = STAGES[cur].mc, links = isMC ? parseLinks(mine(wk, cur)) : [];
    box.hidden = !isMC;
    if (!isMC) return;
    var svg = $('cpMapSvg'); while (svg.firstChild) svg.removeChild(svg.firstChild);
    $('cpMapEmpty').hidden = links.length > 0;
    svg.style.display = links.length ? '' : 'none';
    if (!links.length) return;
    var names = [];
    links.forEach(function (l) { [l.a, l.b].forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
    names = names.slice(0, 12);
    var W = 720, H = 460, cx = W / 2, cy = H / 2, R = names.length < 3 ? 150 : 175, pos = {};
    names.forEach(function (n, i) {
      var t = (names.length === 2 ? Math.PI : -Math.PI / 2) + i * 2 * Math.PI / names.length;  // 두 개면 좌우로
      pos[n] = { x: cx + R * 1.45 * Math.cos(t), y: cy + R * Math.sin(t) };
    });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var defs = el('defs', {}), mk = el('marker', { id: 'cpArrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
    mk.appendChild(el('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'mk' })); defs.appendChild(mk); svg.appendChild(defs);
    function boxW(n) { return Math.max(64, n.length * 14 + 24); }
    links.forEach(function (l) {
      var p = pos[l.a], q = pos[l.b]; if (!p || !q || p === q) return;
      var dx = q.x - p.x, dy = q.y - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      // 상자 가장자리에서 멈추도록 끝점을 당긴다
      function trim(pt, n, sign) { var hw = boxW(n) / 2 + 4, hh = 22, k = Math.min(hw / Math.abs(dx || 1e-6), hh / Math.abs(dy || 1e-6)) * len; return { x: pt.x + sign * dx / len * k, y: pt.y + sign * dy / len * k }; }
      var s = trim(p, l.a, 1), e = trim(q, l.b, -1);
      svg.appendChild(el('line', { x1: s.x, y1: s.y, x2: e.x, y2: e.y, 'class': 'edge', 'marker-end': 'url(#cpArrow)' }));
      if (l.r) {
        var mx = (s.x + e.x) / 2, my = (s.y + e.y) / 2, lw = l.r.length * 12 + 12;
        svg.appendChild(el('rect', { x: mx - lw / 2, y: my - 11, width: lw, height: 22, rx: 4, 'class': 'elab-bg' }));
        svg.appendChild(el('text', { x: mx, y: my + 4, 'class': 'elab', 'text-anchor': 'middle' }, l.r));
      }
    });
    names.forEach(function (n) {
      var p = pos[n], w = boxW(n);
      svg.appendChild(el('rect', { x: p.x - w / 2, y: p.y - 18, width: w, height: 36, rx: 8, 'class': 'node' }));
      svg.appendChild(el('text', { x: p.x, y: p.y + 5, 'class': 'ntext', 'text-anchor': 'middle' }, n));
    });
  }

  $('cpForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = $('cpAnswer').value.trim();
    if (!t || busy || state.done) { $('cpAnswer').focus(); return; }
    if (len(t) < MIN_CHARS) { $('cpCount').classList.add('short'); $('cpAnswer').focus(); return; }
    push({ role: 'me', text: t, at: new Date().toISOString() });
    $('cpAnswer').value = ''; count();
    save(wk, cur, state);
    next(); refresh(); renderSteps();
  });
  // 답은 최소 MIN_CHARS자(공백 포함, 앞뒤 공백·연속 공백 제외)
  function len(t) { return t.replace(/\s+/g, ' ').trim().length; }
  function count() {
    var n = len($('cpAnswer').value), c = $('cpCount');
    c.textContent = n + ' / ' + MIN_CHARS + '자' + (n < MIN_CHARS ? ' · ' + (MIN_CHARS - n) + '자 더 써 주세요' : ' ✓');
    if (n >= MIN_CHARS) c.classList.remove('short');
    c.classList.toggle('ok', n >= MIN_CHARS);
  }
  $('cpAnswer').addEventListener('input', count);
  $('cpAnswer').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('cpForm').requestSubmit(); }
  });
  $('cpRetry').querySelector('button').addEventListener('click', function () { next(); });
  $('cpNext').addEventListener('click', function () { select(cur + 1); $('concept').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('cpReset').addEventListener('click', function () {
    if (!confirm('이 단계에서 주고받은 기록을 모두 지우고 처음부터 다시 할까요?')) return;
    try { localStorage.removeItem(key(wk, cur)); } catch (e) { /* 무시 */ }
    select(cur);
  });

  renderFlow();
  selectWeek(wk);
  count();
})();
