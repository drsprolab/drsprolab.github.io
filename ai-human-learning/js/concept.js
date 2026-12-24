/* AI와 인간의 학습 · Conceptualization (3주 × 5단계: 경험 떠올리기 → 경험 재구성 → 수업 목표와 연결 → 사고 검증 → 도식화)
 * 2026-12-14: 8단계(문답 7단계 + MC)를 5단계로 줄임. 소크라테스식 질문 · 스캐폴딩 · 페이딩으로 진행하고, 5단계(도식화)가 기존 MC 흐름이다.
 * 내용은 js/weeks.js(window.AIHL)에만 둔다. 교수법 PDF도 같은 파일로 만든다(tools/ai-human-learning-method/build.py).
 * 화면: 왼쪽 = 지금 단계 문답, 오른쪽 = 나의 앞 단계 답. 4단계(사고 검증)는 weeks.js의 lit(SSCI 논문)을 함께 보여 주고 AI에게도 넘긴다.
 * 5단계 도식 도구는 /assets/js/research-help-model.js(연구 도움과 같은 도구)를 쓴다. 저장: aihl-v3-w<주차>-mc
 * Claude 중계: hrd-intro-backend/Concept.gs (HRD개론과 같은 웹앱). 요청 POST { harness, step, goal, question, guide, history, course }
 *   - 중계가 읽는 step·goal에 수업·주차·스캐폴딩 지침·앞 단계 답을 함께 넣는다(중계를 다시 배포하지 않아도 되도록).
 * 답은 이 브라우저(localStorage)에만 저장한다: aihl-v3-w<주차>-s<단계 1~5>(8단계 시절 기록 aihl-w…과 섞이지 않게 v2). 보낸 답은 고칠 수 없다.
 * 어느 단계든 카드를 누르면 그 단계 질문으로 바로 가서 시작한다(순서대로 하기를 권함). */
(function () {
  'use strict';
  var ASK_URL = 'https://script.google.com/macros/s/AKfycbz0-YhA73OcU0QqDDUrXS2eIDOd3E6Ij0Wg3m-7ND1Dh2hxiCRSXHXkfP0Ww9ln894c/exec';
  var D = window.AIHL, STAGES = D.stages, PHASES = D.phases, WEEKS = D.weeks;
  // 주차 번호는 수업 주차(2~14). 개인 학습 주차만 여기서 하고, 팀 학습 주차(type: 'team')는 team.html에서 한다
  var SOLO = WEEKS.filter(function (w) { return w.type !== 'team'; });
  function WK(n) { for (var i = 0; i < WEEKS.length; i++) if (WEEKS[i].no === +n) return WEEKS[i]; return null; }
  function STG(n) { var w = WK(n); return (w && w.stages) || STAGES; }  // 주차마다 1~4단계 이름과 가이드가 다르다(5단계는 늘 도식화)
  function ST() { return STG(wk); }
  var ALL = /[?&]all\b/.test(location.search);
  var MIN_CHARS = 100;  // 답의 최소 글자 수
  var MIN_TURNS = 2;    // 한 단계에서 최소 학생 답 수(그 전에는 단계를 끝내지 않는다)

  function $(id) { return document.getElementById(id); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function clip(t, n) { t = (t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; }
  function key(w, i) { return 'aihl-v3-w' + w + '-s' + (i + 1); }  // i: 0부터 센 단계 번호
  function load(w, s) { try { return JSON.parse(localStorage.getItem(key(w, s))) || { history: [], done: false }; } catch (e) { return { history: [], done: false }; } }
  function save(w, s, st) { try { localStorage.setItem(key(w, s), JSON.stringify(st)); } catch (e) { /* 저장 불가 브라우저: 화면에서만 진행 */ } }
  function mine(w, s) { return load(w, s).history.filter(function (m) { return m.role === 'me'; }).map(function (m) { return m.text; }); }
  function isOpen() { return true; }   // 교수님 요청(2026-11-29): 어느 단계든 눌러 바로 시작한다(순서대로 하기를 권함)

  var wk = SOLO[0].no, cur = 0, state = null, busy = false, failed = false;
  try { var sw = WK(localStorage.getItem('aihl-week')); if (sw && sw.type !== 'team') wk = sw.no; } catch (e) { /* 무시 */ }

  // 교수법 흐름 띠(페이지 위쪽)
  function renderFlow() {
    var ol = $('cpFlow'); ol.innerHTML = '';
    STAGES.forEach(function (s) {
      var li = document.createElement('li');
      li.className = 'cp-flow-item ph' + s.phase + (s.mc ? ' mc' : '');
      li.innerHTML = '<span class="n"></span><span class="t"></span>';
      li.querySelector('.n').textContent = pad(s.no);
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
    var ul = $('cpIntroSteps'); ul.innerHTML = '';
    STAGES.forEach(function (s) {
      var li = document.createElement('li'); li.className = 'ph' + s.phase;
      li.innerHTML = '<span class="n"></span><b></b><span class="d"></span><span class="q"></span>';
      li.querySelector('.n').textContent = pad(s.no);
      li.querySelector('b').textContent = s.ko;
      li.querySelector('.d').textContent = s.does + '.';
      li.querySelector('.q').textContent = '질문: ' + s.socratic.split(' — ')[0] + '\n지원: ' + PHASES[s.phase].ko;
      li.querySelector('.q').style.whiteSpace = 'pre-line';
      ul.appendChild(li);
    });
  }

  function renderWeeks() {
    var nav = $('cpWeeks'); nav.innerHTML = '';
    WEEKS.forEach(function (w) {
      var team = w.type === 'team', b = document.createElement(team ? 'a' : 'button');
      b.className = 'cp-week' + (team ? ' cp-week-team' : '');
      if (team) b.href = 'team.html?w=' + w.no; else b.type = 'button';
      if (w.no === wk) b.setAttribute('aria-current', 'true');
      b.innerHTML = '<span class="wn"></span><span class="wt"></span>';
      b.querySelector('.wn').textContent = w.no + '주차' + (team ? ' · 팀 학습 →' : '');
      b.querySelector('.wt').textContent = w.title;
      if (!team) b.addEventListener('click', function () { selectWeek(w.no); });
      nav.appendChild(b);
    });
  }

  function renderSteps() {
    var W = WK(wk), ol = $('cpSteps'); ol.innerHTML = '';
    W.steps.forEach(function (st, i) {
      var S = ST()[i], open = isOpen(wk, i), saved = load(wk, i);
      var li = document.createElement('li'), b = document.createElement(open ? 'button' : 'div');
      b.className = 'cp-step ph' + S.phase;
      if (open) { b.type = 'button'; b.addEventListener('click', function () { select(i); $('concept').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function () { var t = $('cpAnswer'); if (t && !t.closest('[hidden]')) t.focus({ preventScroll: true }); }, 400); }); }
      else b.setAttribute('disabled', '');
      if (i === cur) b.setAttribute('aria-current', 'step');
      b.innerHTML = '<span class="no"></span><span class="ko"></span><span class="en"></span><span class="q"></span><span class="st"></span>';
      b.querySelector('.no').textContent = pad(i + 1);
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
  function selectWeek(n) {
    sumFor = 0;
    wk = n; try { localStorage.setItem('aihl-week', String(n)); } catch (e) { /* 무시 */ }
    var W = WK(n);
    $('wkTitle').textContent = n + '주차: ' + W.title;
    $('wkSummary').textContent = W.summary;
    $('wkOutput').textContent = W.output;
    $('wkStages').textContent = '5단계 · ' + STG(n).map(function (s) { return s.ko; }).join(' → ');
    renderWeeks();
    // 이어서 할 단계: 아직 끝나지 않은 첫 번째 열린 단계
    var i = 0;
    while (i < W.steps.length - 1 && load(n, i).done) i++;
    select(i);
  }

  function select(i) {
    if (busy && i === cur) return;  // 첫 질문을 불러오는 중에 같은 단계 카드를 다시 누르면 질문이 두 번 오지 않게
    cur = i; state = load(wk, i);
    var S = ST()[i], st = WK(wk).steps[i];
    $('cpEyebrow').textContent = wk + '주차 · ' + pad(i + 1) + ' / ' + pad(STAGES.length) + ' · 스캐폴딩: ' + PHASES[S.phase].ko;
    $('cpTitle').textContent = pad(i + 1) + '. ' + S.ko + ' — ' + st.q;
    $('cpEn').textContent = S.en;
    $('cpGoal').innerHTML = '<strong>목적:</strong> ';
    $('cpGoal').appendChild(document.createTextNode(st.goal));
    $('cpChat').innerHTML = '';
    renderLit(); renderDoc();
    $('cpMapTitle').textContent = procName() + '을 순서대로 작성해 보아요';
    renderInsights($('wkIns'), WK(wk), cur, STG(wk).map(function (s) { return s.ko; }));
    if (!state.history.length) next(); else state.history.forEach(addMsg);
    // 5단계(도식화): 두 답을 다 썼는데 정리가 없으면(새로고침 등) 정리를 다시 부탁한다
    if (ST()[i].mc && !state.done && !(state.mc && state.mc.sum) && state.history.filter(function (m) { return m.role === 'me'; }).length >= 2) mcNext();
    refresh(); renderSteps();
  }

  function refresh() {
    var last = cur === STAGES.length - 1;
    $('cpForm').hidden = state.done || !!(ST()[cur].mc && state.mc && state.mc.phase);
    $('cpDone').hidden = !state.done || !!ST()[cur].mc;
    $('cpNext').hidden = !state.done || last;
    if (state.done) $('cpDoneMsg').textContent = last
      ? wk + '주차를 마쳤습니다. 여기서 그린 도식과 정의는 다음 주차의 질문에서 다시 꺼내 씁니다.'
      : '이 단계를 마쳤습니다. 다음 단계에서는 여기서 쓴 답을 이어받아 질문합니다.';
    $('cpSend').disabled = busy || failed;
    $('cpWait').hidden = !busy;
    $('cpRetry').hidden = !failed;
    renderMC();
    renderSide();
    renderSummary();
  }

  // 서버에 보낼 맥락: 수업·스캐폴딩 지침 + 이 주차 앞 단계 답 + 앞 주차에서 끌어올 답
  function context() {
    var S = ST()[cur], W = WK(wk), st = W.steps[cur], out = [];
    out.push('[수업] ' + D.course);
    out.push('[이번 주] ' + wk + '주차 「' + W.title + '」 — ' + W.summary);
    out.push('[이 단계의 역할] 전체 5단계 가운데 ' + S.no + '단계 「' + S.ko + '」: ' + S.does + '. AI의 역할: ' + S.role + '.');
    out.push('[소크라테스식 질문 유형 — 이 단계에서는 이 유형으로 묻는다] ' + S.socratic + '. 학생의 답을 평가하지 말고 질문으로만 생각을 이어 가게 한다.');
    out.push('[질문 생성 4원칙 — 모든 질문에 지킨다]\n' + D.axes.map(function (a) { return a.no + ') ' + a.ko + ': ' + a.desc; }).join('\n'));
    out.push('[이 단계의 질문 가이드 — 이대로 묻는다] ' + S.guide.replace(/○○/g, W.topic));
    out.push('[지도 방식 — 스캐폴딩과 페이딩] ' + PHASES[S.phase].guide + ' (지금은 전체 ' + STAGES.length + '단계 중 ' + S.no + '단계. 뒤로 갈수록 도움을 줄인다.)');
    var nAns = state.history.filter(function (m) { return m.role === 'me'; }).length;
    out.push('[종료 판단] 학생 답이 ' + MIN_TURNS + '개가 되기 전에는 종료 조건을 채웠어도 done을 false로 하고, 학생의 답에서 생각을 한 걸음 더 이어 가게 하는 질문을 한다. (지금 학생 답 ' + nAns + '개)');
    if (cur > 0) out.push('[첫 질문] 이 단계의 첫 질문도 앞 단계에서 학생이 쓴 답의 표현을 짧게 인용해 이어 묻는다.');
    out.push('[답의 길이] 학생은 답마다 ' + MIN_CHARS + '자 이상 써야 한다. 한 단어나 짧은 말로 끝날 질문은 피하고, 생각과 그 이유·장면을 함께 풀어 쓰게 묻는다.');
    out.push('[질문의 길이] 질문은 세 문장 이내로 짧게 쓴다(학생 말 인용 한 문장 + 묻는 말). 한 번에 하나만 묻고, 조건이나 부탁을 여러 개 덧붙이지 않는다. 앞 단계나 앞 주차 답이 비어 있어도 따로 적으라고 하지 않는다.');
    var prev = [];
    for (var j = 0; j < cur; j++) {
      var a = mine(wk, j);
      if (a.length) prev.push('- ' + pad(j + 1) + ' ' + ST()[j].ko + ': ' + clip(a.join(' / '), 400));
    }
    (st.refs || []).forEach(function (r) {
      var a = mine(r[0], r[1] - 1);
      prev.push('- ' + r[0] + '주차 ' + pad(r[1]) + ' ' + STG(r[0])[r[1] - 1].ko + ': ' + (a.length ? clip(a.join(' / '), 500) : '(아직 답이 없음 — 학생에게 그때의 생각을 떠올려 적게 한다)'));
    });
    if (prev.length) out.push('[학생이 앞에서 쓴 답 — 학생 화면 오른쪽에도 보인다. 질문에 인용하거나 연결할 수 있다]\n' + prev.join('\n'));
    var dc = docContext(); if (dc) out.push(dc);
    var lc = litContext(); if (lc) out.push(lc);
    return out.join('\n\n');
  }

  // 다음 질문: ASK_URL이 있으면 Claude, 없으면 정해 둔 질문
  function next() {
    if (ST()[cur].mc) return mcNext();
    var S = ST()[cur], st = WK(wk).steps[cur];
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
          var nMe = s.history.filter(function (m) { return m.role === 'me'; }).length;
          if (res.done && nMe < MIN_TURNS) { res.done = false; if (!res.question || /여기까지|마치|마무리/.test(res.question)) throw new Error('early-done'); }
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

  // ── 오른쪽: 나의 앞 단계 답 (앞 주차에서 끌어오는 답 + 이 주차 앞 단계 답) ──
  function renderSide() {
    var list = $('cpSideList'), st = WK(wk).steps[cur], items = [];
    (st.refs || []).forEach(function (r) { items.push({ w: r[0], i: r[1] - 1, ref: true }); });
    for (var j = 0; j < cur; j++) items.push({ w: wk, i: j });
    items = items.filter(function (it) { return mine(it.w, it.i).length; });
    list.innerHTML = '';
    $('cpBody').classList.toggle('has-side', items.length > 0);
    $('cpSide').hidden = !items.length;
    var lastSame = -1;
    items.forEach(function (it, k) { if (!it.ref) lastSame = k; });
    items.forEach(function (it, k) {
      var S = STG(it.w)[it.i], d = document.createElement('details');
      d.className = 'cp-prev' + (it.ref ? ' ref' : '');
      if (k === lastSame || (lastSame < 0 && k === items.length - 1)) d.open = true;
      d.innerHTML = '<summary><span class="no"></span><span class="t"></span></summary><div class="a"></div>';
      d.querySelector('.no').textContent = (it.ref ? it.w + '주차 ' : '') + pad(it.i + 1);
      d.querySelector('.t').textContent = S.ko + ' — ' + WK(it.w).steps[it.i].q;
      var box = d.querySelector('.a');
      mine(it.w, it.i).forEach(function (t) { var p = document.createElement('p'); p.textContent = t; box.appendChild(p); });
      list.appendChild(d);
    });
  }

  // ── 06 단계: 문헌(SSCI 논문)으로 검증하기 ──
  function renderLit() {
    var lit = WK(wk).steps[cur].lit || [], box = $('cpLit'), ol = $('cpLitList');
    box.hidden = !lit.length; ol.innerHTML = '';
    lit.forEach(function (L, k) {
      var li = document.createElement('li'); li.className = 'cp-lit-item';
      li.innerHTML = '<details' + (k === 0 ? ' open' : '') + '><summary><span class="c"></span><span class="j"></span></summary>' +
        '<p class="apa"></p><div class="lit-sum"></div><dl><dt>이 논문의 정의</dt><dd class="def"></dd><dt>왜 그렇게 정의하는가</dt><dd class="why"></dd><dt>내 생각에 비추어 볼 질문</dt><dd class="chk"></dd></dl></details>';
      li.querySelector('.c').textContent = L.concept;
      li.querySelector('.j').textContent = L.journal + ' · SSCI';
      var apa = li.querySelector('.apa'); apa.textContent = L.apa + ' ';
      var a = document.createElement('a'); a.href = 'https://doi.org/' + L.doi; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'https://doi.org/' + L.doi;
      apa.appendChild(a);
      var sm = li.querySelector('.lit-sum');
      if (L.summary && L.summary.length) {
        var h = document.createElement('h4'); h.textContent = '논문 핵심 요약'; sm.appendChild(h);
        L.summary.forEach(function (x) { var p = document.createElement('p'); var b = document.createElement('b'); b.textContent = x.k; p.appendChild(b); p.appendChild(document.createTextNode(x.t)); sm.appendChild(p); });
      } else sm.remove();
      li.querySelector('.def').textContent = L.define;
      li.querySelector('.why').textContent = L.why;
      li.querySelector('.chk').textContent = L.check;
      ol.appendChild(li);
    });
  }
  // 단계에 딸린 읽기 자료(예: 4주차 3단계 ‘AI는 어떻게 배우고, 어떻게 답을 만드는가’)
  function renderDoc() {
    var x = WK(wk).steps[cur].explain, box = $('cpDoc');
    box.hidden = !x; if (!x) return;
    $('cpDocTitle').textContent = x.title; $('cpDocLead').textContent = x.lead;
    var fl = $('cpDocFlow'); fl.innerHTML = '';
    (x.flow || []).forEach(function (t, i) { var li = document.createElement('li'); li.textContent = t; fl.appendChild(li); });
    var pt = $('cpDocParts'); pt.innerHTML = '';
    (x.parts || []).forEach(function (p) { var d = document.createElement('div'); d.className = 'cp-doc-part'; var h = document.createElement('h4'); h.textContent = p.k; var q = document.createElement('p'); q.textContent = p.t; d.appendChild(h); d.appendChild(q); pt.appendChild(d); });
    var ul = $('cpDocAsk'); ul.innerHTML = '';
    (x.ask || []).forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
  }
  function docContext() {
    var x = WK(wk).steps[cur].explain;
    if (!x) return '';
    return '[학생이 읽는 자료 — 학생 화면에 아래 자료가 함께 보인다. 자료를 되풀이해 설명하지 말고, 학생이 자기 말로 풀게 하며 학생의 경험과 잇게 묻는다. 자료 밖의 기술 설명을 새로 늘어놓지 않는다.]\n' + x.title + '\n흐름: ' + (x.flow || []).join(' → ') + '\n' +
      (x.parts || []).map(function (p) { return p.k + ': ' + p.t; }).join('\n');
  }
  function litContext() {
    var lit = WK(wk).steps[cur].lit || [];
    if (!lit.length) return '';
    return '[문헌 기반 검증 — 학생 화면에 아래 SSCI 논문이 함께 보인다. 질문에서 논문의 정의와 근거를 학생의 생각과 견주게 하라. 아래 목록 밖의 문헌은 새로 들거나 지어내지 않는다. 논문 내용을 정답처럼 강요하지 말고, 학생이 스스로 같은 점·다른 점을 판단하게 한다.]\n' +
      lit.map(function (L, k) { return (k + 1) + ') ' + L.apa + '\n   정의: ' + L.define + '\n   근거: ' + L.why + (L.summary ? '\n   요약: ' + L.summary.map(function (x) { return x.k + ' — ' + x.t; }).join(' ') : ''); }).join('\n');
  }

  // ── Mind Conceptualization: 정해진 흐름 ──
  //   ① 필수 요소 묻기 → ② 첫 요소와 이유 묻기 → ③ AI 정리(학생 답만) → ④ 과정을 순서대로 도식으로(글·화살표 / 직접 그려 올리기)
  //   → ⑤ 대화 전체 요약(정의·요소·첫 요소·과정) → ⑥ 부분별 스스로 수정(없으면 ‘없음’) → ⑦ 최종 개념 도출·내려받기
  //   상태: state.mc = { phase: 'draw'|'review'|'final', sum, steps[{name,rel}], extras[], mode:'text'|'draw', seq, review{def,elems,first,proc}, rev{...}, final{...} }
  //   그림(그림판·사진)은 aihl-w<주차>-mc 에 둔다(연구 도움과 같은 도구: /assets/js/research-help-model.js).
  var RHM = window.ResearchHelpModel, R0 = window.AIHLReport;
  var PARTS = [['def', '나의 정의'], ['elems', '꼭 필요한 요소'], ['first', '가장 먼저 오는 요소와 이유'], ['proc', '과정']];
  function mcKey() { return 'aihl-v3-w' + wk + '-mc'; }
  function mcLoad() { try { return JSON.parse(localStorage.getItem(mcKey())) || {}; } catch (e) { return {}; } }
  function mcSave(m) { try { localStorage.setItem(mcKey(), JSON.stringify(m)); return true; } catch (e) { alert('이 브라우저에 저장하지 못했습니다(저장 공간 부족). 그림을 PNG로 내려받아 두세요.'); return false; } }
  function topic() { return WK(wk).topic; }
  function procName() { return WK(wk).proc || ('‘' + topic() + '’이 일어나는 과정'); }
  function MC() { state.mc = state.mc || {}; return state.mc; }
  function myAns() { return state.history.filter(function (m) { return m.role === 'me'; }).map(function (m) { return m.text; }); }

  // 중계에 '질문이 아닌 정리'를 부탁한다. 응답의 question 글에서 [정의] 같은 표시를 읽는다.
  function relay(what, goal, history) {
    return fetch(ASK_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ harness: 5, step: 'AI와 인간의 학습 ' + wk + '주차 · 5단계 도식화 ' + what, goal: goal, question: '', course: D.course,
        guide: { check: ['학생이 쓴 말만 쓰는가?'], end: '정리를 보여 줌' }, history: history }) })
      .then(function (r) { return r.json(); })
      .then(function (res) { if (res.error || !res.question) throw new Error(res.error || 'empty'); return res.question; });
  }
  var RULE = '[이번 요청은 질문이 아니다] 질문하지 말고 정리만 한다. 학생이 쓴 답에 있는 말만 쓰고, 새 요소·예시·평가·칭찬을 더하지 않는다. 학생의 표현을 최대한 그대로 살린다. done은 false, label은 “정리”.';
  function parseParts(t) {
    var o = {}, keys = { '정의': 'def', '요소': 'elems', '첫요소': 'first', '첫 요소': 'first', '과정': 'proc' };
    String(t).split(/\n+/).forEach(function (l) { var m = l.match(/^\s*\[(정의|요소|첫\s?요소|과정)\]\s*(.+)$/); if (m) o[keys[m[1].replace(/\s/, ' ')] || keys[m[1]]] = m[2].trim(); });
    return o;
  }
  function allAnswers() {
    var out = [];
    for (var j = 0; j < STAGES.length; j++) { var a = j === cur ? myAns() : mine(wk, j); if (a.length) out.push(pad(j + 1) + ' ' + ST()[j].ko + ': ' + clip(a.join(' / '), 500)); }
    return out.join('\n');
  }

  function mcNext() {
    var st = WK(wk).steps[cur], me = myAns().length, ai = state.history.filter(function (m) { return m.role === 'ai'; }).length;
    if (me === 0 && ai === 0) { push({ role: 'ai', label: 'AI 질문 ①', text: st.script[0] }); save(wk, cur, state); return; }
    if (me === 1 && ai === 1) { push({ role: 'ai', label: 'AI 질문 ②', text: st.script[1] }); save(wk, cur, state); return; }
    if (me >= 2 && !MC().sum) {
      var w = wk, c = cur, s = state, a = myAns();
      busy = true; failed = false; refresh();
      relay('정리', RULE + '\n학생의 두 답만으로 정리해 question에 아래 세 줄 형식으로 쓴다.\n• 꼭 필요한 요소: …\n• 가장 먼저 오는 요소: … (이유: …)\n• 과정: A → B → C (학생 답에 순서가 드러나지 않으면 학생이 말한 요소를 말한 순서대로 잇는다)\n주제: ' + topic(),
        [{ role: 'ai', text: st.script[0] }, { role: 'me', text: a[0] }, { role: 'ai', text: st.script[1] }, { role: 'me', text: a[1] }])
        .then(function (t) {
          s.mc = s.mc || {}; s.mc.sum = t; s.mc.phase = 'draw';
          s.history.push({ role: 'ai', label: 'AI 정리', text: '그럼 ‘' + topic() + '’의 필수 요소와 과정을 이렇게 정리하고 계시군요!\n\n' + t });
          s.history.push({ role: 'ai', label: 'AI', text: '그럼 도식으로 만들어 볼까요? 아래에서 ' + procName() + '을 순서대로 작성해 보아요.' });
        })
        .catch(function () { failed = true; })
        .then(function () { busy = false; save(w, c, s); if (w === wk && c === cur) { $('cpChat').innerHTML = ''; s.history.forEach(addMsg); refresh(); } renderSteps(); });
    }
  }

  // ④ 과정 작성 — 이전 방식의 도식 도구 세 가지: ① 글로 쓰면 도식으로(Graphviz) ② 그림판 ③ 손그림 사진
  var MODES = ['text', 'sketch', 'upload'];
  function mode() { var m = MC().mode; return MODES.indexOf(m) >= 0 ? m : 'text'; }
  function mcTab(t) {
    MODES.forEach(function (k) { $('mcTab-' + k).setAttribute('aria-selected', k === t ? 'true' : 'false'); $('mcPane-' + k).hidden = k !== t; });
    $('mcSeqBox').hidden = t === 'text';
    MC().mode = t; save(wk, cur, state);
  }
  function clean(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  // 'A → B : 관계' 줄을 도구 문법(A -> B : 관계)으로
  function norm(lines) { return R0.relLines(lines).map(function (l) { var p = l.split(' : '); return p[0].replace(' → ', ' -> ') + (p[1] ? ' : ' + p[1].replace(/[:>]/g, ' ').slice(0, 12) : ''); }); }
  function textLines() { return R0.relLines(($('mcText').value || '').split('\n')); }
  var lastSvg = null;
  function drawText(fromUser) {
    var text = $('mcText').value, out = $('mcOut'), err = $('mcErr');
    if (fromUser) { MC().text = text; save(wk, cur, state); }
    err.textContent = ''; out.innerHTML = ''; lastSvg = null; $('mcDl-text').hidden = true;
    if (!text.trim()) { out.innerHTML = '<p class="mc-empty">‘A → B : 관계’ 형식으로 한 줄에 하나씩 적고 [도식 그리기]를 누르세요.</p>'; return; }
    if (!RHM) { err.textContent = '도식 도구를 불러오지 못했습니다. 새로고침해 주세요.'; return; }
    RHM.renderText(norm(text.split('\n')).join('\n') || text).then(function (r) {
      if (r.errors && r.errors.length) { err.textContent = r.errors.join(' '); return; }
      r.svg.removeAttribute('width'); r.svg.removeAttribute('height'); r.svg.classList.add('mc-svg');
      out.appendChild(r.svg); lastSvg = r.svg; $('mcDl-text').hidden = false;
    }, function (e) { err.textContent = e.message; });
  }
  function showImg(kind, src) { var img = $('mcImg-' + kind); img.hidden = !src; if (src) img.src = src; }
  function starter(lib) {
    var names = [];
    textLines().forEach(function (l) { l.split(' : ')[0].split(' → ').forEach(function (n) { n = n.trim(); if (n && names.indexOf(n) < 0) names.push(n); }); });
    if (names.length < 2) names = ['요소 1', '요소 2', '요소 3'];
    var els = []; names.slice(0, 7).forEach(function (n, i, a) {
      els.push({ type: 'rectangle', id: 's' + i, x: 200, y: 40 + i * 130, width: 240, height: 70, strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, roundness: { type: 3 }, label: { text: n, fontSize: 20, fontFamily: 2 } });
      if (i + 1 < a.length) els.push({ type: 'arrow', x: 320, y: 112 + i * 130, width: 0, height: 56, points: [[0, 0], [0, 56]], strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, start: { id: 's' + i }, end: { id: 's' + (i + 1) }, endArrowhead: 'arrow' });
    });
    return lib.convertToExcalidrawElements(els);
  }
  MODES.forEach(function (k) { $('mcTab-' + k).addEventListener('click', function () { mcTab(k); }); });
  $('mcDraw').addEventListener('click', function () { drawText(true); });
  $('mcText').addEventListener('input', function () { MC().text = this.value; save(wk, cur, state); });
  $('mcDl-text').addEventListener('click', function () {
    if (!lastSvg || !RHM) return;
    RHM.svgToPng(lastSvg).then(function (url) { var a = document.createElement('a'); a.href = url; a.download = 'AI와인간의학습_' + wk + '주차_과정도식.png'; document.body.appendChild(a); a.click(); a.remove(); });
  });
  $('mcSeq').addEventListener('input', function () { MC().seq = this.value; save(wk, cur, state); });
  $('mcOpen').addEventListener('click', function () {
    if (!RHM) { alert('그림판 도구를 불러오지 못했습니다. 새로고침해 주세요.'); return; }
    var m = mcLoad();
    RHM.openSketch({ scene: m.sketch && m.sketch.scene, starter: starter, title: wk + '주차 · ' + procName() + ' 그리기',
      help: '① 상자 글자를 두 번 눌러 요소 이름을 바꿉니다. ② 사각형(2)·화살표(5)·글자(8)로 요소와 순서, 관계를 그립니다. ③ 다 그렸으면 [저장하고 닫기]를 누릅니다.'
    }).then(function (r) { if (!r) return; var m2 = mcLoad(); m2.sketch = { png: r.dataUrl, scene: r.scene }; if (!mcSave(m2)) { m2.sketch = { png: r.dataUrl }; mcSave(m2); } showImg('sketch', r.dataUrl); });
  });
  $('mcFile').addEventListener('change', function () {
    var file = this.files[0]; this.value = '';
    if (!file || !/^image\//.test(file.type)) { alert('그림 파일(JPG, PNG 등)을 골라 주세요.'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        var m = mcLoad(); m.upload = c.toDataURL('image/jpeg', 0.85); if (mcSave(m)) showImg('upload', m.upload);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
  function drawImg() { var m = mcLoad(), md = mode(); return md === 'sketch' ? (m.sketch && m.sketch.png) : md === 'upload' ? m.upload : ''; }
  // 정리 요청에 넣을 과정: 글이면 관계 줄, 그림이면 학생이 적은 순서 글
  function procLine() { return mode() === 'text' ? textLines().join(' / ') : clean(MC().seq); }
  // 3단계 정리의 '과정: A → B → C'를 관계 줄로 바꿔 글 칸을 미리 채운다
  function prefillText() {
    var M = MC(); if (M.text != null) return M.text;
    var m = String(M.sum || '').match(/과정\s*[:：]\s*(.+)/), out = [];
    if (m) { var ns = m[1].split(/\s*(?:→|->)\s*/).map(function (x) { var t = x.replace(/[.。]$/, '').replace(/\s*\(.*$/, '').trim(); if (t.length <= 30) return t; var c = t.slice(0, 30), sp = c.lastIndexOf(' '); return sp > 10 ? c.slice(0, sp) : c; }).filter(Boolean); for (var i = 0; i + 1 < ns.length; i++) out.push(ns[i] + ' → ' + ns[i + 1] + ' : '); }
    return out.join('\n');
  }

  // ⑤ 도식 완성 → 대화 전체 요약
  $('mcDone').addEventListener('click', function () {
    var M = MC();
    if (mode() !== 'text') {
      if (!drawImg()) { alert(mode() === 'sketch' ? '그림판에서 과정을 그린 뒤 저장해 주세요.' : '과정을 그린 사진을 올려 주세요.'); return; }
      if (clean(M.seq).length < 3) { alert('그린 과정의 순서를 글로도 적어 주세요. 예: 동기 → 경험 → 성찰 → 변화'); $('mcSeq').focus(); return; }
    } else { M.text = $('mcText').value; if (textLines().length < 1) { alert('‘A → B : 관계’ 형식으로 한 줄 이상 적어 주세요.'); $('mcText').focus(); return; } }
    M.extras = []; M.steps = null; M.phase = 'explain'; M.review = null; M.rev = {}; M.final = null; save(wk, cur, state); refresh(); renderSteps();
    $('mcExplain').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  // ④-2 도식 설명: 내 경험과 성찰로 설명(300자 이내), 도식의 모든 용어를 한 번 이상 써야 완성
  var EX_MAX = 300;
  function sqz(t) { return String(t || '').replace(/\s+/g, '').toLowerCase(); }
  function diagramTerms() {
    var out = [];
    function add(n) { n = String(n || '').replace(/[.。]$/, '').trim(); if (n && out.indexOf(n) < 0) out.push(n); }
    if (mode() === 'text') R0.relLines((MC().text || '').split('\n')).forEach(function (l) { l.split(' : ')[0].split(' → ').forEach(add); });
    else clean(MC().seq).split(/\s*(?:→|->|=>|,|，|>)\s*/).forEach(add);
    return out;
  }
  function exMissing() { var t = sqz($('mcExText').value); return diagramTerms().filter(function (x) { return t.indexOf(sqz(x)) < 0; }); }
  function renderExplain() {
    var M = MC(), terms = diagramTerms(), box = $('mcExTerms');
    var dg = $('mcExDiagram'); dg.innerHTML = '';
    if (mode() !== 'text' && drawImg()) { var im = document.createElement('img'); im.className = 'mc-img'; im.src = drawImg(); im.alt = '나의 과정 도식'; dg.appendChild(im); }
    else if (RHM && (M.text || '').trim()) RHM.renderText(norm(M.text.split('\n')).join('\n')).then(function (r) { if (r.svg) { r.svg.removeAttribute('width'); r.svg.removeAttribute('height'); r.svg.classList.add('mc-svg'); dg.innerHTML = ''; dg.appendChild(r.svg); } });
    if (document.activeElement !== $('mcExText')) $('mcExText').value = M.explain || '';
    box.innerHTML = '<p class="mc-terms-note">도식의 용어 — 모두 한 번 이상 써야 해요</p>';
    var t = sqz($('mcExText').value);
    terms.forEach(function (x) { var s = document.createElement('span'); s.className = 't' + (t.indexOf(sqz(x)) >= 0 ? ' on' : ''); s.textContent = x; box.appendChild(s); });
    var n = len($('mcExText').value), miss = exMissing(), ok = n > 0 && !miss.length && terms.length > 0;
    $('mcExCount').textContent = n + ' / ' + EX_MAX + '자';
    $('mcExDone').disabled = !ok;
    $('mcExHint').textContent = !terms.length ? '도식의 용어를 읽지 못했어요. [도식 다시 고치기]로 돌아가 주세요.' : miss.length ? '아직 쓰지 않은 용어: ' + miss.join(', ') : n ? '' : '설명을 써 주세요.';
  }
  $('mcExText').addEventListener('input', function () { MC().explain = this.value; save(wk, cur, state); renderExplain(); });
  $('mcExBack').addEventListener('click', function () { var M = MC(); M.phase = 'draw'; save(wk, cur, state); refresh(); $('cpMap').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('mcExDone').addEventListener('click', function () {
    var M = MC(), t = $('mcExText').value.trim();
    if (len(t) > EX_MAX || exMissing().length) { renderExplain(); return; }
    M.explain = t; M.phase = 'review'; M.review = null; save(wk, cur, state); makeReview();
  });
  function makeReview() {
    var M = MC(), w = wk, c = cur, s = state, a = myAns();
    $('mcRvWait').hidden = false; $('mcRvRetry').hidden = true; $('mcRvList').innerHTML = ''; renderMC();
    var goal = RULE + '\n지금까지 학생이 이 주차 5단계에서 쓴 답과 학생이 만든 과정 도식만 가지고, ‘' + topic() + '’에 대한 학생의 생각을 정리한다. question에 아래 네 줄 형식 그대로 쓴다(각 줄 250자 이내, 줄 앞 표시를 그대로 둔다).\n' +
      '[정의] 「' + (WK(wk).qs || [''])[0] + '」에 대한 학생의 답(3·4단계와 도식화 답을 중심으로, 학생의 말로)\n[요소] 학생이 꼭 필요하다고 한 요소들\n[첫요소] 학생이 가장 먼저 와야 한다고 한 요소와 그 이유\n[과정] 학생이 만든 과정 순서(화살표로)와 관계\n\n' +
      '[학생의 답]\n' + allAnswers() + '\n\n[학생이 만든 과정] ' + procLine() + '\n\n[학생이 쓴 도식 설명(경험과 성찰)] ' + clean(M.explain);
    relay('요약', goal, [{ role: 'me', text: '지금까지 제가 쓴 답을 정리해 주세요.' }]).then(function (t) {
      var p = parseParts(t); if (!p.def) throw new Error('format');
      s.mc.review = p;
    }).catch(function () {
      // 형식이 어긋나면 학생의 답을 그대로 모은다
      s.mc.review = { def: mine(w, 3).slice(-1)[0] || '', elems: a[0] || '', first: a[1] || '', proc: procLine() };
      s.mc.reviewFallback = true;
    }).then(function () { save(w, c, s); if (w === wk && c === cur) { $('mcRvWait').hidden = true; renderMC(); } });
  }
  function renderReview() {
    var M = MC(), list = $('mcRvList'); list.innerHTML = '';
    if (!M.review) return;
    M.rev = M.rev || {};
    PARTS.forEach(function (pt) {
      var k = pt[0], row = document.createElement('div'); row.className = 'mc-rv';
      row.innerHTML = '<div class="l"><div class="k"></div><p></p></div><div class="r"><label class="k"></label><textarea rows="3"></textarea><div class="mc-bar"><button type="button" class="btn btn-sm">없음</button><span class="st"></span></div></div>';
      row.querySelector('.l .k').textContent = pt[1];
      row.querySelector('.l p').textContent = M.review[k] || '—';
      var ta = row.querySelector('textarea'), id = 'mcRv-' + k, st = row.querySelector('.st'), none = row.querySelector('button');
      ta.id = id; row.querySelector('.r .k').setAttribute('for', id); row.querySelector('.r .k').textContent = '고칠 내용';
      ta.placeholder = '이 부분에서 고치거나 더하고 싶은 내용을 적어 주세요. 고칠 것이 없으면 [없음]을 누르세요.';
      ta.value = M.rev[k] && M.rev[k] !== '없음' ? M.rev[k] : '';
      function status() { var v = M.rev[k]; st.textContent = v === '없음' ? '없음으로 표시했어요' : v ? '고칠 내용을 적었어요' : '아직 비어 있어요'; st.className = 'st' + (v ? ' ok' : ''); row.classList.toggle('none', v === '없음'); }
      ta.addEventListener('input', function () { M.rev[k] = clean(ta.value) ? ta.value : ''; save(wk, cur, state); status(); gateFinal(); });
      none.addEventListener('click', function () { M.rev[k] = '없음'; ta.value = ''; save(wk, cur, state); status(); gateFinal(); });
      status(); list.appendChild(row);
    });
    gateFinal();
  }
  function gateFinal() { var M = MC(), ok = PARTS.every(function (p) { return M.rev && M.rev[p[0]]; }); $('mcFinalBtn').disabled = !ok; $('mcFinalHint').hidden = ok; }

  // ⑦ 최종 개념 도출
  $('mcFinalBtn').addEventListener('click', function () {
    var M = MC(), w = wk, c = cur, s = state, b = this;
    var edits = PARTS.filter(function (p) { return M.rev[p[0]] !== '없음'; });
    b.disabled = true; $('mcFnWait').hidden = false;
    var done = function (fin) {
      s.mc.final = fin; s.mc.phase = 'final'; s.done = true; s.finishedAt = new Date().toISOString();
      save(w, c, s); $('mcFnWait').hidden = true; b.disabled = false;
      if (w === wk && c === cur) { refresh(); renderSteps(); $('mcFinal').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };
    if (!edits.length) return done(JSON.parse(JSON.stringify(M.review)));
    var goal = RULE + '\n아래 정리본에 학생이 적은 ‘고칠 내용’을 반영해 최종본을 만든다. ‘없음’인 항목은 정리본 그대로 둔다. 고칠 내용에 없는 내용은 더하지 않는다. question에 같은 네 줄 형식([정의] [요소] [첫요소] [과정])으로 쓴다.\n\n[정리본]\n' +
      PARTS.map(function (p) { return '[' + { def: '정의', elems: '요소', first: '첫요소', proc: '과정' }[p[0]] + '] ' + (M.review[p[0]] || ''); }).join('\n') +
      '\n\n[학생이 적은 고칠 내용]\n' + PARTS.map(function (p) { return p[1] + ': ' + M.rev[p[0]]; }).join('\n');
    relay('최종', goal, [{ role: 'me', text: '고칠 내용을 반영해 최종 개념을 정리해 주세요.' }]).then(function (t) {
      var p = parseParts(t); if (!p.def) throw new Error('format'); done(p);
    }).catch(function () {
      var fin = {}; PARTS.forEach(function (p) { fin[p[0]] = M.rev[p[0]] === '없음' ? M.review[p[0]] : M.rev[p[0]]; }); done(fin);
    });
  });
  function finalHTML(png) {
    var M = MC(), e = R0.esc, W = WK(wk);
    return '<div class="rp-head"><div class="rp-eyebrow">DET0000 AI와 인간의 학습 · ' + wk + '주차 · 나의 생각 정리</div><h3 class="rp-title">' + e(W.title) + '</h3>' +
      '<div class="rp-meta"><span>학습자 <b>' + e(R0.name() || '이름 없음') + '</b></span><span>' + R0.fmtDate(state.finishedAt) + '</span><span>' + e(W.title) + '</span></div></div>' +
      R0.answerHTML(M.final, topic(), png, M.explain, W.title, W.qs);
  }
  function flowPng() {
    if (mode() !== 'text') return Promise.resolve(drawImg() || '');
    var lines = norm((MC().text || '').split('\n'));
    if (!lines.length || !RHM) return Promise.resolve('');
    return RHM.renderText(lines.join('\n')).then(function (r) { return r.svg ? RHM.svgToPng(r.svg) : ''; }).catch(function () { return ''; });
  }

  $('mcFinalPdf').addEventListener('click', function () {
    var b = this; b.disabled = true; b.textContent = 'PDF 만드는 중…';
    flowPng().then(function (png) { return R0.pdf(finalHTML(png), 'AI와인간의학습_' + wk + '주차_최종개념_' + (R0.name() || '나') + '.pdf'); })
      .then(function () { b.disabled = false; b.textContent = '최종 개념 PDF 내려받기'; });
  });
  $('mcFinalPng').addEventListener('click', function () {
    flowPng().then(function (url) { if (!url) return; var a = document.createElement('a'); a.href = url; a.download = 'AI와인간의학습_' + wk + '주차_과정도식.png'; document.body.appendChild(a); a.click(); a.remove(); });
  });
  $('mcRvRetry').querySelector('button').addEventListener('click', makeReview);
  $('mcRedo').addEventListener('click', function () {
    if (!confirm('도식을 다시 만들까요? 정리와 최종 개념은 새로 만들어집니다.')) return;
    var M = MC(); M.phase = 'draw'; M.explain = ''; M.review = null; M.rev = {}; M.final = null; state.done = false; save(wk, cur, state); refresh(); renderSteps();
  });

  // 학습 용어사전: 이 주차에 쓴 모든 답과 도식·최종 개념으로 이어지는 용어를 고른다
  var gloss = null;
  function glossText() {
    var M = MC(), t = [];
    for (var j = 0; j < STAGES.length; j++) t = t.concat(j === cur ? myAns() : mine(wk, j));
    t.push(M.text || '', M.seq || '', M.sum || '', M.explain || '');
    if (M.final) t.push(M.final.def, M.final.elems, M.final.first, M.final.proc);
    return t.join('\n');
  }
  function renderGloss(show) {
    var box = $('cpGloss'); box.hidden = !show || !window.AIHLGloss;
    if (box.hidden) return;
    if (!gloss) gloss = window.AIHLGloss.mount(box, glossText); else gloss.refresh();
    // 스스로 답을 찾는 것이 먼저: 두 질문에 답하기 전에는 이어지는 용어를 보여 주지 않고 전체 용어만 열어 볼 수 있다
    var pre = !(state.mc && state.mc.phase);
    box.classList.toggle('gl-pre', pre);
    box.querySelector('.gl-note').textContent = pre ? '먼저 위의 두 질문에 내 생각으로 답해 보세요. 답한 뒤에는 내 답과 이어지는 학습 개념이 여기에 나타납니다. 지금은 [전체 용어 보기]로 둘러볼 수만 있어요.' : '내가 쓴 개념과 이어지는 학습 개념·이론입니다. 내 생각을 확인하고 넓히는 데 참고하세요. 전문 학술지에서 그 개념을 설명한 학자를 함께 적었습니다.';
  }
  // 도식 도구 미리 보기(연습용, 저장하지 않음): 두 질문에 답하는 동안 4단계 도구를 써 볼 수 있다
  ['text', 'sketch', 'upload'].forEach(function (k) {
    $('pvTab-' + k).addEventListener('click', function () {
      ['text', 'sketch', 'upload'].forEach(function (j) { $('pvTab-' + j).setAttribute('aria-selected', j === k ? 'true' : 'false'); $('pvPane-' + j).hidden = j !== k; });
    });
  });
  var pvSeq = 0;
  function pvDraw() {
    var out = $('pvOut'), err = $('pvErr'), my = ++pvSeq; out.innerHTML = ''; err.textContent = '';
    if (!RHM) { err.textContent = '도식 도구를 불러오지 못했습니다.'; return; }
    RHM.renderText(norm($('pvText').value.split('\n')).join('\n') || $('pvText').value).then(function (r) {
      if (r.errors && r.errors.length) { err.textContent = r.errors.join(' '); return; }
      if (my !== pvSeq) return;
      r.svg.removeAttribute('width'); r.svg.removeAttribute('height'); r.svg.classList.add('mc-svg'); out.innerHTML = ''; out.appendChild(r.svg);
    }, function (e) { err.textContent = e.message; });
  }
  $('pvDraw').addEventListener('click', pvDraw);
  $('mcPreview').addEventListener('toggle', function () { if (this.open && !$('pvOut').children.length) pvDraw(); });
  $('pvOpen').addEventListener('click', function () {
    if (!RHM) { alert('그림판 도구를 불러오지 못했습니다. 새로고침해 주세요.'); return; }
    RHM.openSketch({ title: '연습용 그림판 — 저장되지 않습니다', help: '① 상자 글자를 두 번 눌러 이름을 바꿉니다. ② 사각형(2)·화살표(5)·글자(8)로 요소와 관계를 그려 봅니다. ③ 연습이 끝나면 [취소]나 [저장하고 닫기]를 누르세요. 연습용이라 저장되지 않아요.',
      starter: function (lib) {
        var n = ['동기', '경험', '성찰', '변화'], els = [];
        n.forEach(function (t, i) {
          els.push({ type: 'rectangle', id: 'p' + i, x: 200, y: 40 + i * 130, width: 240, height: 70, strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, roundness: { type: 3 }, label: { text: t, fontSize: 20, fontFamily: 2 } });
          if (i < n.length - 1) els.push({ type: 'arrow', x: 320, y: 112 + i * 130, width: 0, height: 56, points: [[0, 0], [0, 56]], strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, start: { id: 'p' + i }, end: { id: 'p' + (i + 1) }, endArrowhead: 'arrow' });
        });
        return lib.convertToExcalidrawElements(els);
      } });
  });
  $('pvFile').addEventListener('change', function () {
    var f = this.files[0]; this.value = ''; if (!f || !/^image\//.test(f.type)) return;
    var fr = new FileReader(); fr.onload = function () { $('pvImg').src = fr.result; $('pvImg').hidden = false; }; fr.readAsDataURL(f);
  });

  function renderMC() {
    var isMC = !!ST()[cur].mc, M = isMC ? MC() : {}, ph = M.phase || '';
    $('mcPreview').hidden = !isMC || !!ph;
    renderGloss(isMC);
    $('cpMap').hidden = !isMC || !ph || ph === 'explain';
    $('mcExplain').hidden = !isMC || ph !== 'explain';
    $('mcReview').hidden = !isMC || (ph !== 'review' && ph !== 'final');
    $('mcFinal').hidden = !isMC || ph !== 'final';
    if (!isMC || !ph) return;
    if (ph === 'explain') { renderExplain(); return; }
    $('cpMap').classList.toggle('locked', ph !== 'draw');
    var md = mode(); mcTab(md); if (document.activeElement !== $('mcText')) { $('mcText').value = prefillText(); } if (ph === 'draw' && !lastSvg) drawText(false); $('mcSeq').value = M.seq || ''; var mm = mcLoad(); showImg('sketch', mm.sketch && mm.sketch.png); showImg('upload', mm.upload);
    if (ph === 'review' && !M.review && $('mcRvWait').hidden) { setTimeout(makeReview, 0); }
    if (ph === 'review' || ph === 'final') {
      var dg = $('mcRvDiagram'); dg.innerHTML = '';
      if (md !== 'text' && drawImg()) { var im = document.createElement('img'); im.className = 'mc-img'; im.src = drawImg(); im.alt = '나의 과정 도식'; dg.appendChild(im); }
      else if (RHM && (M.text || '').trim()) { RHM.renderText(norm(M.text.split('\n')).join('\n')).then(function (r) { if (r.svg) { r.svg.removeAttribute('width'); r.svg.removeAttribute('height'); r.svg.classList.add('mc-svg'); dg.innerHTML = ''; dg.appendChild(r.svg); } }); }
      $('mcRvLead').textContent = M.review ? '당신이 생각하는 ‘' + topic() + '’의 정의는 이렇군요. 그리고 그 과정은 이렇게 정리하셨습니다. 지금까지 쓴 답만 가지고 정리했어요.' : '';
      renderReview();
    }
    if (ph === 'final' && M.final) {
      flowPng().then(function (png) { if (MC().final) $('mcFinalBody').innerHTML = finalHTML(png); });
      $('mcFinalBody').innerHTML = finalHTML('');
    }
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
  $('cpResetAll').addEventListener('click', function () {
    if (!confirm(wk + '주차 1~5단계의 모든 답과 도식을 지우고 처음부터 다시 작성할까요? 지운 기록은 되살릴 수 없습니다.')) return;
    try { for (var j = 0; j < STAGES.length; j++) localStorage.removeItem(key(wk, j)); localStorage.removeItem('aihl-v3-w' + wk + '-mc'); } catch (e) { /* 무시 */ }
    sumFor = 0; select(0); $('concept').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('cpReset').addEventListener('click', function () {
    if (!confirm('이 단계에서 주고받은 기록을 모두 지우고 처음부터 다시 할까요?')) return;
    try { localStorage.removeItem(key(wk, cur)); } catch (e) { /* 무시 */ }
    select(cur);
  });

  // ── 주차를 마치면: 요약 + PDF ──
  var R = window.AIHLReport, sumFor = 0;
  function renderSummary() {
    var done = R.weekDone(wk);
    $('cpSummary').hidden = !done;
    if (!done) { sumFor = 0; return; }
    if (sumFor === wk + ':' + (state && state.finishedAt)) return;
    sumFor = wk + ':' + (state && state.finishedAt);
    $('sumTitle').textContent = wk + '주차를 마쳤습니다 · 나의 학습 요약';
    var d = R.weekData(wk);
    $('sumBody').innerHTML = R.summaryHTML(d, '');
    R.diagramPng(d).then(function (png) { if (png && !$('cpSummary').hidden) $('sumBody').innerHTML = R.summaryHTML(d, png); });
  }
  $('sumPdf').addEventListener('click', function () {
    var b = this, d = R.weekData(wk); b.disabled = true; b.textContent = 'PDF 만드는 중…';
    R.diagramPng(d).then(function (png) {
      return R.pdf(R.summaryHTML(d, png, { full: true }), 'AI와인간의학습_' + wk + '주차_' + (d.name || '나의답') + '.pdf');
    }).then(function () { b.disabled = false; b.textContent = '나의 답 PDF 내려받기'; });
  });

  // ── 이름 → 수업 안내(목적과 방법) → 개인 학습 ──
  var nameMem = '', introMem = false, introOpen = false;
  function myName() { try { return (localStorage.getItem('aihl-name') || '').trim() || nameMem; } catch (e) { return nameMem; } }
  function introSeen() { try { return localStorage.getItem('aihl-intro-v2') === '1' || introMem; } catch (e) { return introMem; } }
  var started = false;
  function gate() {
    var n = myName(), showIntro = !!n && (!introSeen() || introOpen);
    $('cpName').hidden = !!n;
    $('cpIntro').hidden = !showIntro;
    $('cpLearn').hidden = !n || showIntro;
    if (!n) { $('cpNameInput').focus(); return; }
    $('cpWhoName').textContent = n;
    $('cpIntroStart').textContent = introSeen() ? '확인했어요. 이어서 학습하기' : '안내를 읽었어요. 시작하기';
    if (!showIntro && !started) { started = true; selectWeek(wk); count(); }
  }
  $('cpIntroStart').addEventListener('click', function () {
    introMem = true; introOpen = false;
    try { localStorage.setItem('aihl-intro-v2', '1'); } catch (e) { /* 저장 불가: 이번 화면에서만 */ }
    gate(); window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('cpIntroOpen').addEventListener('click', function () { introOpen = true; gate(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('cpNameForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = $('cpNameInput').value.replace(/\s+/g, ' ').trim();
    if (n.length < 2) { $('cpNameMsg').textContent = '이름을 두 글자 이상 적어 주세요.'; $('cpNameInput').focus(); return; }
    nameMem = n;
    try { localStorage.setItem('aihl-name', n); } catch (err) { /* 저장 불가: 이번 화면에서만 */ }
    $('cpNameMsg').textContent = '';
    gate(); window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('cpWhoEdit').addEventListener('click', function () {
    $('cpNameInput').value = myName();
    $('cpName').hidden = false; $('cpNameInput').focus(); $('cpName').scrollIntoView({ block: 'center' });
  });

  renderFlow();
  gate();
})();
