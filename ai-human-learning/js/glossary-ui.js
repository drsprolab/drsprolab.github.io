/* 학습 용어사전 화면(개인 MC 단계, 팀 학습 4단계 공용)
 * AIHLGloss.mount(box, getText): box 안에 ‘내 개념과 이어지는 용어’와 ‘전체 용어 보기(군집)’를 그린다.
 * getText()는 학생(또는 팀)이 쓴 글을 돌려준다. 용어의 keys가 그 글에 보이면 이어지는 용어로 고른다. */
(function () {
  'use strict';
  var G = window.AIHL_GLOSSARY;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cl(id) { for (var i = 0; i < G.clusters.length; i++) if (G.clusters[i].id === id) return G.clusters[i]; return { ko: id }; }
  function match(text) {
    text = String(text || '');
    return G.terms.map(function (t) {
      var hit = t.keys.filter(function (k) { return text.indexOf(k) >= 0; });
      return { t: t, hit: hit };
    }).filter(function (x) { return x.hit.length; })
      .sort(function (a, b) { return b.hit.length - a.hit.length; }).slice(0, 8);
  }
  function card(t, hit) {
    return '<li class="gl-term"><div class="gl-h"><b>' + esc(t.ko) + '</b><span class="gl-en">' + esc(t.en) + '</span><span class="gl-cl">' + esc(cl(t.c).ko) + '</span></div>' +
      '<p>' + esc(t.def) + '</p><div class="gl-src">' + esc(t.src) + '</div>' +
      (t.more ? '<details class="gl-more"><summary>기본 개념과 핵심 요소 보기</summary><p>' + esc(t.more) + '</p>' +
        (t.points && t.points.length ? '<div class="gl-pk">핵심 요소</div><ul>' + t.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</details>' : '') +
      (hit && hit.length ? '<div class="gl-hit">내 글에서 이어진 말: ' + hit.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div>' : '') + '</li>';
  }
  function mount(box, getText, opts) {
    opts = opts || {};
    box.innerHTML = '<h3>학습 용어사전</h3><p class="gl-note"></p><ol class="gl-list gl-mine"></ol>' +
      '<div class="mc-bar"><button type="button" class="btn btn-sm gl-all-btn">전체 용어 보기</button></div>' +
      '<div class="gl-all" hidden><div class="gl-clusters"></div><div class="gl-cl-view"></div></div>';
    box.querySelector('.gl-note').textContent = opts.note || '내가 쓴 개념과 이어지는 학습 개념·이론입니다. 전문 학술지에서 그 개념을 설명한 학자를 함께 적었습니다.';
    var all = box.querySelector('.gl-all'), btn = box.querySelector('.gl-all-btn');
    btn.addEventListener('click', function () { all.hidden = !all.hidden; btn.textContent = all.hidden ? '전체 용어 보기' : '전체 용어 접기'; });
    var chips = box.querySelector('.gl-clusters'), view = box.querySelector('.gl-cl-view');
    G.clusters.forEach(function (c) {
      var n = G.terms.filter(function (t) { return t.c === c.id; }).length, b = document.createElement('button');
      b.type = 'button'; b.className = 'gl-chip';
      b.innerHTML = '<b>' + esc(c.ko) + '</b><span>' + esc(c.desc) + '</span><em>' + n + '개</em>';
      b.addEventListener('click', function () {
        [].forEach.call(chips.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        view.innerHTML = '<h4>' + esc(c.ko) + '</h4><ol class="gl-list">' + G.terms.filter(function (t) { return t.c === c.id; }).map(function (t) { return card(t); }).join('') + '</ol>';
      });
      chips.appendChild(b);
    });
    function refresh() {
      var m = match(getText()), ol = box.querySelector('.gl-mine');
      ol.innerHTML = m.length ? m.map(function (x) { return card(x.t, x.hit); }).join('') : '<li class="gl-empty">아직 이어지는 용어가 없어요. 답과 도식을 쓰면 여기에 나타납니다. [전체 용어 보기]로 모든 용어를 볼 수 있어요.</li>';
    }
    refresh();
    return { refresh: refresh };
  }
  window.AIHLGloss = { mount: mount, match: match };
})();
