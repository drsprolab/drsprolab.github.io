/* AI와 인간의 학습 · 학습 요약과 PDF (개인 Conceptualization, 팀 학습 공용)
 * - 개인: 한 주차 5단계를 마치면 요약을 화면에 보여 주고 PDF로 내려받게 한다.
 * - 팀 학습용 복사: 요약을 [표시]가 붙은 글로 만들어 팀 학습 페이지에 붙여 넣게 한다(팀 페이지가 이 표시로 정의·관계를 읽는다).
 * - PDF는 html2pdf.js(그림으로 찍어 A4 PDF)로 만든다. 불러오지 못하면 인쇄 창(PDF로 저장)으로 대신한다.
 * 데이터: localStorage aihl-v3-w<주차>-s<1~5>(문답), aihl-v3-w<주차>-mc(도식), aihl-name(이름) */
(function () {
  'use strict';
  var D = window.AIHL, STAGES = D.stages, WEEKS = D.weeks;
  function WK(n) { for (var i = 0; i < WEEKS.length; i++) if (WEEKS[i].no === +n) return WEEKS[i]; return null; }
  function STG(n) { var w = WK(n); return (w && w.stages) || STAGES; }
  var H2P = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';

  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function pad(n) { return String(n).padStart(2, '0'); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function para(t) { return esc(t).replace(/\n/g, '<br>'); }
  function name() { try { return localStorage.getItem('aihl-name') || ''; } catch (e) { return ''; } }
  function stage(w, i) { return get('aihl-v3-w' + w + '-s' + (i + 1)) || { history: [], done: false }; }
  function mine(w, i) { return stage(w, i).history.filter(function (m) { return m.role === 'me'; }).map(function (m) { return m.text; }); }
  function last(a) { return a.length ? a[a.length - 1] : ''; }
  function weekDone(w) { for (var i = 0; i < STAGES.length; i++) if (!stage(w, i).done) return false; return true; }
  function fmtDate(iso) { var d = iso ? new Date(iso) : new Date(); return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }

  // 'A → B : 관계' 줄만 뽑기
  function relLines(texts) {
    var out = [];
    texts.join('\n').split(/\n+/).forEach(function (line) {
      var m = line.replace(/^[\s\-•*\d.)]+/, '').replace(/[()（）]/g, ' ').match(/^(.+?)\s*(?:→|->|=>|⇒|➔|⟶|➜)\s*(.+?)(?:\s*[:：]\s*(.+))?$/);
      if (m) out.push(m[1].trim() + ' → ' + m[2].trim() + (m[3] ? ' : ' + m[3].trim() : ''));
    });
    return out;
  }

  // 학습 과정 도식(위에서 아래로): steps [{name, rel(다음 단계로 가는 관계)}], extras ['A → B : 관계']
  var flowSeq = 0;
  var FLOWC = ['#1d4f86', '#2b7a78', '#9a6b12', '#6b3fa0'];
  function flowEl(steps, extras) {
    var NS = 'http://www.w3.org/2000/svg', W = 640, bw = 360, bh = 52, gap = 50, x = (W - bw) / 2, n = steps.length;
    var ex = (extras || []).filter(Boolean).slice(0, 8), H = 20 + n * bh + (n - 1) * gap + (ex.length ? 34 + ex.length * 24 : 0) + 16;
    function el(t, a, txt) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; }
    var svg = el('svg', { xmlns: NS, viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, 'font-family': 'IBM Plex Sans KR, Apple SD Gothic Neo, sans-serif' });
    svg.appendChild(el('rect', { x: 0, y: 0, width: W, height: H, fill: '#ffffff' }));
    var mid = 'fa' + (++flowSeq), defs = el('defs', {}), mk = el('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, orient: 'auto' });
    mk.appendChild(el('path', { d: 'M0,0 L10,5 L0,10 z', fill: '#5a6573' })); defs.appendChild(mk); svg.appendChild(defs);
    steps.forEach(function (st, i) {
      var y = 20 + i * (bh + gap), c = FLOWC[Math.min(3, Math.floor(i * 4 / Math.max(1, n)))];
      svg.appendChild(el('rect', { x: x, y: y, width: bw, height: bh, rx: 12, fill: '#ffffff', stroke: c, 'stroke-width': 2 }));
      svg.appendChild(el('circle', { cx: x + 30, cy: y + bh / 2, r: 15, fill: c }));
      svg.appendChild(el('text', { x: x + 30, y: y + bh / 2 + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 600, fill: '#ffffff' }, String(i + 1)));
      svg.appendChild(el('text', { x: x + 56, y: y + bh / 2 + 6, 'font-size': 17, 'font-weight': 600, fill: '#16202b' }, String(st.name).slice(0, 22)));
      if (i < n - 1) {
        var ay = y + bh;
        svg.appendChild(el('line', { x1: W / 2, y1: ay + 3, x2: W / 2, y2: ay + gap - 4, stroke: '#5a6573', 'stroke-width': 1.8, 'marker-end': 'url(#' + mid + ')' }));
        if (st.rel) svg.appendChild(el('text', { x: W / 2 + 14, y: ay + gap / 2 + 5, 'font-size': 13, fill: '#6b3fa0', 'font-weight': 500 }, String(st.rel).slice(0, 16)));
      }
    });
    if (ex.length) {
      var y0 = 20 + n * bh + (n - 1) * gap + 30;
      svg.appendChild(el('text', { x: x, y: y0, 'font-size': 12.5, 'font-weight': 600, fill: '#5a6573' }, '그 밖의 연결'));
      ex.forEach(function (l, k) { svg.appendChild(el('text', { x: x, y: y0 + 22 + k * 24, 'font-size': 14, fill: '#16202b' }, l)); });
    }
    return svg;
  }
  function flowRels(steps, extras) {
    var out = [];
    for (var i = 0; i + 1 < steps.length; i++) out.push(steps[i].name + ' → ' + steps[i + 1].name + (steps[i].rel ? ' : ' + steps[i].rel : ''));
    return out.concat(extras || []);
  }

  function weekData(w) {
    var W = WK(w), mc = get('aihl-v3-w' + w + '-mc') || {};
    var M = stage(w, 4).mc || {}, F = M.final || null;
    var rels = M.text != null ? relLines(M.text.split('\n')) : M.steps ? flowRels(M.steps, M.extras) : relLines(mc.text != null ? mc.text.split('\n') : mine(w, 4));
    var fin = stage(w, 4).finishedAt || stage(w, 3).finishedAt;
    return {
      final: F, explain: M.explain || '', topic: W.topic, qs: W.qs, steps: M.text != null ? null : (M.steps || null), extras: M.extras || [], mcMode: M.mode || 'text',
      w: w, title: W.title, output: W.output, name: name(), date: fmtDate(fin),
      first: mine(w, 0)[0] || '', def: F ? F.def : last(mine(w, 3)), rels: rels,
      img: M.mode === 'sketch' ? ((mc.sketch && mc.sketch.png) || '') : M.mode === 'upload' ? (mc.upload || '') : M.mode === 'text' ? '' : ((mc.sketch && mc.sketch.png) || mc.upload || ''), mcText: rels.join('\n'),
      lit: W.steps[3].lit || [],
      stages: STG(w).map(function (S, i) { return { no: pad(i + 1), ko: S.ko, q: W.steps[i].q, answers: mine(w, i) }; })
    };
  }

  // 도식 그림: 그림판/사진이 있으면 그것, 없으면 관계 줄을 Graphviz로 그려 PNG로
  function diagramPng(d) {
    if (d.img) return Promise.resolve(d.img);
    var RHM = window.ResearchHelpModel;
    if (d.steps && d.steps.length && RHM) return RHM.svgToPng(flowEl(d.steps, d.extras)).catch(function () { return ''; });
    if (!RHM || !d.rels.length) return Promise.resolve('');
    var norm = d.rels.map(function (l) { var p = l.split(' : '); return p[0].replace(' → ', ' -> ') + (p[1] ? ' : ' + p[1].replace(/[:>]/g, ' ').slice(0, 12) : ''); }).join('\n');
    return RHM.renderText(norm).then(function (r) { return r.svg ? RHM.svgToPng(r.svg) : ''; }).catch(function () { return ''; });
  }

  // 이번 주차의 물음 세 가지에 대한 나의 답 (도식 + 도식 설명 포함). 화면 미리 보기와 PDF가 같은 HTML을 쓴다.
  function answerHTML(F, topic, png, explain, title, qs) {
    var h = [];
    qs = qs || ['내가 생각하는 ' + topic + '이란 무엇인가?', topic + '이 일어나는 데 필요한 요소는 무엇인가?', topic + '은 어떤 과정으로 일어나는가?'];
    h.push('<div class="rp-sec"><div class="rp-k">나의 답 · ' + esc(title || topic) + '</div>');
    h.push('<div class="rp-qa"><div class="rp-q">1. ' + esc(qs[0]) + '</div><div class="rp-box em"><p><b>' + para(F.def) + '</b></p></div></div>');
    h.push('<div class="rp-qa"><div class="rp-q">2. ' + esc(qs[1]) + '</div><div class="rp-defs"><div class="rp-box"><div class="rp-k">꼭 필요한 요소</div><p>' + para(F.elems) + '</p></div><div class="rp-box"><div class="rp-k">가장 먼저 오는 요소와 이유</div><p>' + para(F.first) + '</p></div></div></div>');
    h.push('<div class="rp-qa"><div class="rp-q">3. ' + esc(qs[2]) + '</div><div class="rp-box"><p>' + para(F.proc) + '</p></div>' +
      (png ? '<img class="rp-img" src="' + png + '" alt="나의 과정 도식">' : '') + '</div>');
    if (explain) h.push('<div class="rp-qa"><div class="rp-q">4. 내 경험과 성찰로 도식을 설명하면?</div><div class="rp-box em"><p>' + para(explain) + '</p></div></div>');
    h.push('</div>');
    return h.join('');
  }

  // 화면·PDF 공용 요약 HTML
  function summaryHTML(d, png, opts) {
    opts = opts || {};
    var h = [];
    h.push('<div class="rp-head"><div class="rp-eyebrow">DET0000 AI와 인간의 학습 · ' + d.w + '주차 학습 요약</div>');
    h.push('<h3 class="rp-title">' + esc(d.title) + '</h3>');
    h.push('<div class="rp-meta"><span>학습자 <b>' + esc(d.name || '이름 없음') + '</b></span><span>' + esc(d.date) + '</span><span>결과물: ' + esc(d.output) + '</span></div></div>');
    if (d.final) h.push(answerHTML(d.final, d.topic, png, d.explain, d.title, d.qs));
    h.push('<div class="rp-change"><div class="rp-box"><div class="rp-k">처음 생각 · 01 경험 떠올리기</div><p>' + para(d.first || '—') + '</p></div>' +
      '<div class="rp-arrow" aria-hidden="true">→</div>' +
      '<div class="rp-box em"><div class="rp-k">나의 정의 · 04 사고 검증</div><p>' + para(d.def || '—') + '</p></div></div>');
    h.push('<div class="rp-sec"><div class="rp-k">나의 개념 도식 · 05 도식화</div>');
    if (png && !d.final) h.push('<img class="rp-img" src="' + png + '" alt="나의 개념 도식">');
    if (d.rels.length) h.push('<ul class="rp-rels">' + d.rels.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>');
    if (!png && !d.rels.length) h.push('<p class="rp-muted">도식이 아직 없습니다.</p>');
    h.push('</div>');
    h.push('<div class="rp-sec"><div class="rp-k">생각의 흐름 · 단계별 나의 답</div><ol class="rp-steps">');
    d.stages.forEach(function (s) {
      var a = s.answers, body = opts.full ? a.map(function (t) { return '<p>' + para(t) + '</p>'; }).join('')
        : '<p>' + para(last(a) || '—') + '</p>' + (a.length > 1 ? '<details><summary>이 단계의 답 ' + a.length + '개 모두 보기</summary>' + a.slice(0, -1).map(function (t) { return '<p>' + para(t) + '</p>'; }).join('') + '</details>' : '');
      h.push('<li class="rp-step"><div class="rp-step-h"><span class="no">' + s.no + '</span><b>' + esc(s.ko) + '</b><span class="q">' + esc(s.q) + '</span></div>' + body + '</li>');
    });
    h.push('</ol></div>');
    if (d.lit.length) h.push('<div class="rp-sec"><div class="rp-k">04 사고 검증에 함께 읽은 문헌</div><ul class="rp-lit">' + d.lit.map(function (L) { return '<li>' + esc(L.apa) + ' https://doi.org/' + esc(L.doi) + '</li>'; }).join('') + '</ul></div>');
    return h.join('');
  }

  // 팀 학습용 복사 글: 팀 페이지가 [나의 정의], [핵심 관계] 표시로 읽는다
  // 이 브라우저에 그 주차 개인 학습 기록이 있는가(9·14주차 팀 학습에서 내 기록을 보여 줄 때)
  function hasWeek(w) { for (var i = 0; i < STAGES.length; i++) if (stage(w, i).history.length) return true; return false; }
  function teamText(w) {
    var d = weekData(w);
    return ['■ AI와 인간의 학습 · ' + w + '주차 · ' + (d.name || '이름 없음'),
      '[처음 생각] ' + (d.first || ''), '[나의 정의] ' + (d.def || ''),
      '[필요 요소] ' + (d.final ? [d.final.elems, d.final.first ? '(가장 먼저: ' + d.final.first + ')' : ''].filter(Boolean).join(' ') : ''),
      '[도식 설명] ' + (d.explain || ''), '[핵심 관계]'].concat(d.rels).join('\n');
  }

  function loadH2P() {
    if (window.html2pdf) return Promise.resolve(window.html2pdf);
    return new Promise(function (ok, fail) {
      var s = document.createElement('script'); s.src = H2P; s.onload = function () { ok(window.html2pdf); }; s.onerror = fail; document.head.appendChild(s);
    });
  }
  // A4 PDF로 내려받기. html 은 .rp 스타일이 입혀진 요약 내용
  function pdfOpts(filename) {
    return { margin: [12, 12, 14, 12], filename: filename, image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'], avoid: ['.rp-step', '.rp-box', '.rp-img', '.rp-k', 'li'] } };
  }
  function pdf(html, filename) {
    var host = document.createElement('div');
    host.className = 'rp rp-print';
    host.innerHTML = html;
    // 화면 밖으로 옮기면(left:-10000px) html2pdf가 빈 영역을 찍으므로, 문서에 붙이지 않은 채 넘긴다(html2pdf가 복제해서 그린다)
    host.style.cssText = 'width:720px;background:#fff;color:#16202b';
    var done = function () { host.remove(); };
    return loadH2P().then(function (h2p) {
      return h2p().set(pdfOpts(filename)).from(host).save();
    }).then(done, function () {
      done();
      var wnd = window.open('', '_blank');
      if (!wnd) { alert('PDF를 만들지 못했습니다. 팝업을 허용한 뒤 다시 시도해 주세요.'); return; }
      wnd.document.write('<!doctype html><meta charset="utf-8"><title>' + esc(filename) + '</title><link rel="stylesheet" href="css/report.css"><body class="rp rp-print">' + html + '<script>setTimeout(function(){print()},500)<\/script>');
      wnd.document.close();
    });
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) { /* 무시 */ } t.remove(); return Promise.resolve();
  }

  window.AIHLReport = { esc: esc, para: para, name: name, weekDone: weekDone, weekData: weekData, diagramPng: diagramPng,
    summaryHTML: summaryHTML, answerHTML: answerHTML, teamText: teamText, hasWeek: hasWeek, WK: WK, pdfOpts: pdfOpts, loadH2P: loadH2P, relLines: relLines, flowEl: flowEl, flowRels: flowRels, stage: stage, pdf: pdf, copy: copy, fmtDate: fmtDate };
})();
