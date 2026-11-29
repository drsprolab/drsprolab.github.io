/* AI와 인간의 학습 · Conceptualization (3주 × 소크라테스식 문답 7단계 + Mind Conceptualization)
 * 내용은 js/weeks.js(window.AIHL)에만 둔다. 교수법 PDF도 같은 파일로 만든다(tools/ai-human-learning-method/build.py).
 * 화면: 왼쪽 = 지금 단계 문답, 오른쪽 = 나의 앞 단계 답. 06 단계는 weeks.js의 lit(SSCI 논문)을 함께 보여 주고 AI에게도 넘긴다.
 * MC 단계 도식 도구는 /assets/js/research-help-model.js(연구 도움과 같은 도구)를 쓴다. 저장: aihl-w<주차>-mc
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
  var MIN_TURNS = 2;    // 한 단계에서 최소 학생 답 수(그 전에는 단계를 끝내지 않는다)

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
    sumFor = 0;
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
    renderLit();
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
    renderSide();
    renderSummary();
  }

  // 서버에 보낼 맥락: 수업·스캐폴딩 지침 + 이 주차 앞 단계 답 + 앞 주차에서 끌어올 답
  function context() {
    var S = STAGES[cur], W = WEEKS[wk - 1], st = W.steps[cur], out = [];
    out.push('[수업] ' + D.course);
    out.push('[이번 주] ' + wk + '주차 「' + W.title + '」 — ' + W.summary);
    out.push('[이 단계의 문답 역할] 소크라테스식 문답 ' + S.no + '단계 「' + S.ko + '」: ' + S.does + '. AI의 역할: ' + S.role + '.');
    out.push('[질문 생성 4원칙 — 모든 질문에 지킨다]\n' + D.axes.map(function (a) { return a.no + ') ' + a.ko + ': ' + a.desc; }).join('\n'));
    out.push('[이 단계의 질문 가이드 — 이대로 묻는다] ' + S.guide.replace(/○○/g, W.topic));
    out.push('[지도 방식] ' + PHASES[S.phase].guide);
    var nAns = state.history.filter(function (m) { return m.role === 'me'; }).length;
    out.push('[종료 판단] 학생 답이 ' + MIN_TURNS + '개가 되기 전에는 종료 조건을 채웠어도 done을 false로 하고, 학생의 답에서 생각을 한 걸음 더 이어 가게 하는 질문을 한다. (지금 학생 답 ' + nAns + '개)');
    if (cur > 0) out.push('[첫 질문] 이 단계의 첫 질문도 앞 단계에서 학생이 쓴 답의 표현을 짧게 인용해 이어 묻는다.');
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
    if (prev.length) out.push('[학생이 앞에서 쓴 답 — 학생 화면 오른쪽에도 보인다. 질문에 인용하거나 연결할 수 있다]\n' + prev.join('\n'));
    var lc = litContext(); if (lc) out.push(lc);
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
    var list = $('cpSideList'), st = WEEKS[wk - 1].steps[cur], items = [];
    (st.refs || []).forEach(function (r) { items.push({ w: r[0], i: r[1] - 1, ref: true }); });
    for (var j = 0; j < cur; j++) items.push({ w: wk, i: j });
    items = items.filter(function (it) { return mine(it.w, it.i).length; });
    list.innerHTML = '';
    $('cpBody').classList.toggle('has-side', items.length > 0);
    $('cpSide').hidden = !items.length;
    var lastSame = -1;
    items.forEach(function (it, k) { if (!it.ref) lastSame = k; });
    items.forEach(function (it, k) {
      var S = STAGES[it.i], d = document.createElement('details');
      d.className = 'cp-prev' + (it.ref ? ' ref' : '');
      if (k === lastSame || (lastSame < 0 && k === items.length - 1)) d.open = true;
      d.innerHTML = '<summary><span class="no"></span><span class="t"></span></summary><div class="a"></div>';
      d.querySelector('.no').textContent = (it.ref ? it.w + '주차 ' : '') + (S.mc ? 'MC' : pad(it.i + 1));
      d.querySelector('.t').textContent = S.ko + ' — ' + WEEKS[it.w - 1].steps[it.i].q;
      var box = d.querySelector('.a');
      mine(it.w, it.i).forEach(function (t) { var p = document.createElement('p'); p.textContent = t; box.appendChild(p); });
      list.appendChild(d);
    });
  }

  // ── 06 단계: 문헌(SSCI 논문)으로 검증하기 ──
  function renderLit() {
    var lit = WEEKS[wk - 1].steps[cur].lit || [], box = $('cpLit'), ol = $('cpLitList');
    box.hidden = !lit.length; ol.innerHTML = '';
    lit.forEach(function (L, k) {
      var li = document.createElement('li'); li.className = 'cp-lit-item';
      li.innerHTML = '<details' + (k === 0 ? ' open' : '') + '><summary><span class="c"></span><span class="j"></span></summary>' +
        '<p class="apa"></p><dl><dt>이 논문의 정의</dt><dd class="def"></dd><dt>왜 그렇게 정의하는가</dt><dd class="why"></dd><dt>내 생각에 비추어 볼 질문</dt><dd class="chk"></dd></dl></details>';
      li.querySelector('.c').textContent = L.concept;
      li.querySelector('.j').textContent = L.journal + ' · SSCI';
      var apa = li.querySelector('.apa'); apa.textContent = L.apa + ' ';
      var a = document.createElement('a'); a.href = 'https://doi.org/' + L.doi; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'https://doi.org/' + L.doi;
      apa.appendChild(a);
      li.querySelector('.def').textContent = L.define;
      li.querySelector('.why').textContent = L.why;
      li.querySelector('.chk').textContent = L.check;
      ol.appendChild(li);
    });
  }
  function litContext() {
    var lit = WEEKS[wk - 1].steps[cur].lit || [];
    if (!lit.length) return '';
    return '[문헌 기반 검증 — 학생 화면에 아래 SSCI 논문이 함께 보인다. 질문에서 논문의 정의와 근거를 학생의 생각과 견주게 하라. 아래 목록 밖의 문헌은 새로 들거나 지어내지 않는다. 논문 내용을 정답처럼 강요하지 말고, 학생이 스스로 같은 점·다른 점을 판단하게 한다.]\n' +
      lit.map(function (L, k) { return (k + 1) + ') ' + L.apa + '\n   정의: ' + L.define + '\n   근거: ' + L.why; }).join('\n');
  }

  // ── Mind Conceptualization 도구: 연구 도움(research-help)의 도식 도구를 같이 쓴다 ──
  //   ① 글로 쓰면 도식으로(Graphviz) ② 그림판(Excalidraw) ③ 손으로 그린 그림 사진 올리기
  var RHM = window.ResearchHelpModel;
  function mcKey() { return 'aihl-w' + wk + '-mc'; }
  function mcLoad() { try { return JSON.parse(localStorage.getItem(mcKey())) || {}; } catch (e) { return {}; } }
  function mcSave(m) { try { localStorage.setItem(mcKey(), JSON.stringify(m)); return true; } catch (e) { alert('이 브라우저에 저장하지 못했습니다(저장 공간 부족). 그림을 PNG로 내려받아 두세요.'); return false; } }
  // 답에서 'A → B : 관계' 줄만 뽑아 도구 문법(A -> B : 관계)으로 바꾼다
  function arrowLines(texts) {
    var out = [];
    texts.join('\n').split(/\n+/).forEach(function (line) {
      var m = line.replace(/^[\s\-•*\d.)]+/, '').replace(/[()（）]/g, ' ').match(/^(.+?)\s*(?:→|->|=>|⇒|➔|⟶|➜)\s*(.+?)(?:\s*[:：]\s*(.+))?$/);
      if (!m) return;
      var a = clip(m[1], 30), b = clip(m[2], 30), r = (m[3] || '').replace(/[:>]/g, ' ').trim().slice(0, 12);
      out.push(a + ' -> ' + b + (r ? ' : ' + r : ''));
    });
    return out;
  }
  function mcTab(t) {
    ['text', 'sketch', 'upload'].forEach(function (k) {
      $('mcTab-' + k).setAttribute('aria-selected', k === t ? 'true' : 'false');
      $('mcPane-' + k).hidden = k !== t;
    });
    var m = mcLoad(); m.tab = t; mcSave(m);
  }
  function renderMap() {
    var isMC = !!STAGES[cur].mc;
    $('cpMap').hidden = !isMC;
    if (!isMC) return;
    var m = mcLoad(), ta = $('mcText');
    if (document.activeElement !== ta) ta.value = m.text != null ? m.text : arrowLines(mine(wk, cur)).join('\n');
    mcTab(m.tab || 'text');
    drawText(false);
    showImg('sketch', m.sketch && m.sketch.png);
    showImg('upload', m.upload);
  }
  function showImg(kind, src) {
    var img = $('mcImg-' + kind), dl = $('mcDl-' + kind);
    img.hidden = !src; dl.hidden = !src;
    if (src) { img.src = src; dl.href = src; dl.download = 'AI와인간의학습_' + wk + '주차_개념도식.png'; }
  }
  var lastSvg = null;
  function drawText(fromUser) {
    var text = $('mcText').value, out = $('mcOut'), err = $('mcErr');
    if (fromUser) { var m = mcLoad(); m.text = text; mcSave(m); }
    err.textContent = ''; out.innerHTML = ''; lastSvg = null; $('mcDl-text').hidden = true;
    if (!text.trim()) { out.innerHTML = '<p class="mc-empty">‘A → B : 관계’ 형식으로 한 줄에 하나씩 적고 [도식 그리기]를 누르세요. 답에 적은 줄은 자동으로 들어옵니다.</p>'; return; }
    var norm = arrowLines(text.split('\n')).join('\n') || text;
    if (!RHM) { err.textContent = '도식 도구를 불러오지 못했습니다. 새로고침해 주세요.'; return; }
    RHM.renderText(norm).then(function (r) {
      if (r.errors && r.errors.length) { err.textContent = r.errors.join(' '); return; }
      r.svg.removeAttribute('width'); r.svg.removeAttribute('height'); r.svg.classList.add('mc-svg');
      out.appendChild(r.svg); lastSvg = r.svg; $('mcDl-text').hidden = false;
    }, function (e) { err.textContent = e.message; });
  }
  function starter(lib) {
    // 답에 적은 개념을 상자로 미리 놓아 둔다. 없으면 빈 틀(나의 정의 + 개념 셋)
    var names = [];
    arrowLines(mine(wk, cur)).forEach(function (l) { l.split(' : ')[0].split(' -> ').forEach(function (n) { n = n.trim(); if (n && names.indexOf(n) < 0) names.push(n); }); });
    if (!names.length) names = ['핵심 개념 A', '핵심 개념 B', '핵심 개념 C'];
    names = names.slice(0, 8);
    var els = [{ type: 'ellipse', id: 'def', x: 330, y: 230, width: 220, height: 80, strokeColor: '#6b3fa0', backgroundColor: '#efe8f7', fillStyle: 'solid', strokeWidth: 2, roughness: 0, label: { text: '나의 정의', fontSize: 20, fontFamily: 2 } }];
    names.forEach(function (n, i) {
      var t = -Math.PI / 2 + i * 2 * Math.PI / names.length;
      els.push({ type: 'rectangle', id: 'n' + i, x: 440 + 330 * Math.cos(t) - 90, y: 270 + 210 * Math.sin(t) - 35, width: 180, height: 70, strokeColor: '#1e1e1e', strokeWidth: 2, roughness: 0, roundness: { type: 3 }, label: { text: n, fontSize: 18, fontFamily: 2 } });
    });
    return lib.convertToExcalidrawElements(els);
  }
  function openSketch() {
    if (!RHM) { alert('그림판 도구를 불러오지 못했습니다. 새로고침해 주세요.'); return; }
    var m = mcLoad();
    RHM.openSketch({ scene: m.sketch && m.sketch.scene, starter: starter,
      title: wk + '주차 Mind Conceptualization — 나의 개념 도식 그리기',
      help: '① 상자 글자를 두 번 눌러 개념 이름을 바꿉니다. ② 사각형(2)·화살표(5)·글자(8)로 개념과 관계를 더하고, 화살표 위에 관계를 적습니다. ③ 다 그렸으면 [저장하고 닫기]를 누릅니다.'
    }).then(function (r) {
      if (!r) return;
      var m2 = mcLoad(); m2.sketch = { png: r.dataUrl, scene: r.scene };
      if (!mcSave(m2)) { m2.sketch = { png: r.dataUrl }; mcSave(m2); }
      showImg('sketch', r.dataUrl);
    });
  }
  function upload(file) {
    if (!file || !/^image\//.test(file.type)) { alert('그림 파일(JPG, PNG 등)을 골라 주세요.'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL('image/jpeg', 0.85), m = mcLoad(); m.upload = url;
        if (mcSave(m)) showImg('upload', url);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  $('mcTab-text').addEventListener('click', function () { mcTab('text'); });
  $('mcTab-sketch').addEventListener('click', function () { mcTab('sketch'); });
  $('mcTab-upload').addEventListener('click', function () { mcTab('upload'); });
  $('mcDraw').addEventListener('click', function () { drawText(true); });
  $('mcFromAns').addEventListener('click', function () { $('mcText').value = arrowLines(mine(wk, cur)).join('\n'); drawText(true); });
  $('mcOpen').addEventListener('click', openSketch);
  $('mcFile').addEventListener('change', function () { upload(this.files[0]); this.value = ''; });
  $('mcDl-text').addEventListener('click', function (e) {
    e.preventDefault(); if (!lastSvg || !RHM) return;
    RHM.svgToPng(lastSvg).then(function (url) { var a = document.createElement('a'); a.href = url; a.download = 'AI와인간의학습_' + wk + '주차_개념도식.png'; document.body.appendChild(a); a.click(); a.remove(); });
  });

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

  // ── 주차를 마치면: 요약 + PDF + 팀 학습용 복사 ──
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
  $('sumCopy').addEventListener('click', function () {
    var b = this;
    R.copy(R.teamText(wk)).then(function () { b.textContent = '복사했습니다 ✓'; setTimeout(function () { b.textContent = '팀 학습용 복사'; }, 2000); });
  });

  // ── 이름: 적어야 개인 학습을 시작할 수 있다 ──
  function myName() { try { return (localStorage.getItem('aihl-name') || '').trim(); } catch (e) { return ''; } }
  var started = false;
  function gate() {
    var n = myName();
    $('cpName').hidden = !!n; $('cpLearn').hidden = !n;
    if (!n) { $('cpNameInput').focus(); return; }
    $('cpWhoName').textContent = n;
    if (!started) { started = true; selectWeek(wk); count(); }
  }
  $('cpNameForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = $('cpNameInput').value.replace(/\s+/g, ' ').trim();
    if (n.length < 2) { $('cpNameMsg').textContent = '이름을 두 글자 이상 적어 주세요.'; $('cpNameInput').focus(); return; }
    try { localStorage.setItem('aihl-name', n); } catch (err) { /* 저장 불가: 이번 화면에서만 */ }
    $('cpNameMsg').textContent = '';
    gate();
    if (!myName()) { $('cpName').hidden = true; $('cpLearn').hidden = false; $('cpWhoName').textContent = n; if (!started) { started = true; selectWeek(wk); count(); } }
  });
  $('cpWhoEdit').addEventListener('click', function () {
    $('cpNameInput').value = myName();
    $('cpName').hidden = false; $('cpNameInput').focus(); $('cpName').scrollIntoView({ block: 'center' });
  });

  renderFlow();
  gate();
})();
