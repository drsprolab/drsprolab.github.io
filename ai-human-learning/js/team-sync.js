/* AI와 인간의 학습 · 팀 학습 실시간 공유 어댑터
 * - firebase: Firestore(구글). js/firebase-config.js 의 window.AIHL_FB 설정이 있을 때 쓴다.
 * - sheets: Google Apps Script + 스프레드시트(apps-script/ai-human-learning-team/Code.gs). window.AIHL_SHEET.url 이 있을 때 쓴다. 3초마다 확인(거의 실시간).
 * - demo: 한 브라우저의 여러 탭끼리만 공유(시험용). 주소에 ?demo 를 붙이면 켠다. 서버에 아무것도 보내지 않는다.
 * - 둘 다 없으면 null → team.js 는 예전처럼 이 브라우저에만 저장한다.
 * 문서 구조: teams/{코드} {team, members[], created}
 *            teams/{코드}/weeks/{주차}   팀 학습 기록(필드 단위로 합쳐 쓴다)
 *            teams/{코드}/blobs/w{주차}  도식 그림(그림판 PNG, 손그림 사진)
 *            teams/{코드}/presence/{번호} 지금 접속한 팀원
 * 어댑터 인터페이스(모두 Promise 또는 구독 해제 함수 반환):
 *   createTeam(code, info) · getTeam(code) · setWeek(code, wk, nested) · subscribeWeek(code, wk, cb(data, isLocal))
 *   setBlob(code, wk, obj) · subscribeBlob(code, wk, cb(data)) · setPresence(code, id, obj) · subscribePresence(code, cb(list)) */
(function () {
  'use strict';

  function deepMerge(dst, src) {
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) { if (!dst[k] || typeof dst[k] !== 'object' || Array.isArray(dst[k])) dst[k] = {}; deepMerge(dst[k], v); }
      else dst[k] = v;
    });
    return dst;
  }

  // ── Firestore ──
  function firebaseAdapter(cfg) {
    if (!window.firebase || !firebase.firestore) return null;
    var app; try { app = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg); } catch (e) { return null; }
    var db = firebase.firestore(app);
    function team(code) { return db.collection('teams').doc(code); }
    return {
      kind: 'firebase',
      createTeam: function (code, info) { return team(code).set(info); },
      getTeam: function (code) { return team(code).get().then(function (d) { return d.exists ? d.data() : null; }); },
      setWeek: function (code, wk, nested) { return team(code).collection('weeks').doc(String(wk)).set(nested, { merge: true }); },
      subscribeWeek: function (code, wk, cb) {
        return team(code).collection('weeks').doc(String(wk)).onSnapshot({ includeMetadataChanges: false }, function (d) { cb(d.exists ? d.data() : {}, d.metadata.hasPendingWrites); }, function () { cb(null, false, true); });
      },
      setBlob: function (code, wk, obj) { return team(code).collection('blobs').doc('w' + wk).set(obj, { merge: true }); },
      subscribeBlob: function (code, wk, cb) { return team(code).collection('blobs').doc('w' + wk).onSnapshot(function (d) { cb(d.exists ? d.data() : {}); }, function () { /* 무시 */ }); },
      setPresence: function (code, id, obj) { return team(code).collection('presence').doc(String(id)).set(obj); },
      subscribePresence: function (code, cb) {
        return team(code).collection('presence').onSnapshot(function (qs) { var out = []; qs.forEach(function (d) { out.push(Object.assign({ id: d.id }, d.data())); }); cb(out); }, function () { /* 무시 */ });
      }
    };
  }

  // ── Google Apps Script + 스프레드시트: 3초마다 확인(poll) ──
  function sheetsAdapter(url) {
    function call(body) {
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); }).then(function (res) { if (res && res.error) throw new Error(res.error); return res; });
    }
    var loop = null;
    function stopLoop() { if (loop) { clearTimeout(loop.timer); loop.dead = true; loop = null; } }
    function ensure(code, wk) {
      if (loop && loop.code === code && loop.wk === wk) return loop;
      stopLoop();
      var L = loop = { code: code, wk: wk, vw: -1, vb: -1, n: 0, pres: null, busy: false, dead: false, weekCbs: [], blobCbs: [], presCbs: [], timer: null };
      function tick() {
        if (L.dead) return;
        var body = { a: 'poll', code: code, wk: wk, vw: L.vw, vb: L.vb };
        if (L.pres && (L.pres.fresh || L.n % 6 === 0)) { body.pres = { id: L.pres.id, obj: L.pres.obj }; L.pres.fresh = false; }
        L.n++;
        call(body).then(function (res) {
          if (L.dead) return;
          if (res.week !== undefined) { L.vw = res.vw; L.weekCbs.forEach(function (f) { f(res.week || {}, false); }); } else L.vw = res.vw;
          if (res.blob !== undefined) { L.vb = res.vb; L.blobCbs.forEach(function (f) { f(res.blob || {}); }); } else L.vb = res.vb;
          L.presCbs.forEach(function (f) { f((res.presence || []).map(function (x) { return { id: x.id, name: x.name, step: x.step, wk: x.wk, ts: +x.ts }; })); });
        }, function () { if (!L.dead) L.weekCbs.forEach(function (f) { f(null, false, true); }); })
          .then(function () { if (!L.dead) L.timer = setTimeout(tick, document.hidden ? 10000 : 3000); });
      }
      L.timer = setTimeout(tick, 50);
      return L;
    }
    function add(code, wk, list, cb) { var L = ensure(code, wk); L[list].push(cb); return function () { var i = L[list].indexOf(cb); if (i >= 0) L[list].splice(i, 1); if (!L.weekCbs.length && !L.blobCbs.length && !L.presCbs.length && loop === L) stopLoop(); }; }
    return {
      kind: 'sheets',
      createTeam: function (code, info) { return call({ a: 'createTeam', code: code, info: info }); },
      getTeam: function (code) { return call({ a: 'getTeam', code: code }).then(function (r) { return r.team || null; }); },
      setWeek: function (code, wk, nested) { return call({ a: 'setWeek', code: code, wk: wk, nested: nested }); },
      subscribeWeek: function (code, wk, cb) { return add(code, wk, 'weekCbs', cb); },
      setBlob: function (code, wk, obj) { return call({ a: 'setBlob', code: code, wk: wk, obj: obj }); },
      subscribeBlob: function (code, wk, cb) { return add(code, wk, 'blobCbs', cb); },
      setPresence: function (code, id, obj) { if (loop && loop.code === code) loop.pres = { id: id, obj: obj, fresh: true }; return Promise.resolve(); },
      subscribePresence: function (code, cb) { if (!loop) return function () {}; var L = loop; L.presCbs.push(cb); return function () { var i = L.presCbs.indexOf(cb); if (i >= 0) L.presCbs.splice(i, 1); }; }
    };
  }

  // ── 시험용: 한 브라우저의 탭끼리 ──
  function demoAdapter() {
    var bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('aihl-demo') : null, subs = [];
    function read(k) { try { return JSON.parse(localStorage.getItem('aihl-demo:' + k)) || null; } catch (e) { return null; } }
    function write(k, v) { try { localStorage.setItem('aihl-demo:' + k, JSON.stringify(v)); } catch (e) { /* 무시 */ } }
    function emit(k) { subs.forEach(function (s) { if (s.k === k) s.f(false); }); if (bc) bc.postMessage({ k: k }); }
    if (bc) bc.onmessage = function (m) { subs.forEach(function (s) { if (s.k === m.data.k) s.f(false); }); };
    function sub(k, cb, fn) { var s = { k: k, f: function (local) { fn(local); } }; subs.push(s); setTimeout(function () { s.f(false); }, 0); return function () { var i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); }; }
    return {
      kind: 'demo',
      createTeam: function (code, info) { write('t:' + code, info); return Promise.resolve(); },
      getTeam: function (code) { return Promise.resolve(read('t:' + code)); },
      setWeek: function (code, wk, nested) { var k = 'w:' + code + ':' + wk, cur = read(k) || {}; deepMerge(cur, JSON.parse(JSON.stringify(nested))); write(k, cur); emit(k); return Promise.resolve(); },
      subscribeWeek: function (code, wk, cb) { var k = 'w:' + code + ':' + wk; return sub(k, cb, function () { cb(read(k) || {}, false); }); },
      setBlob: function (code, wk, obj) { var k = 'b:' + code + ':' + wk, cur = read(k) || {}; deepMerge(cur, obj); write(k, cur); emit(k); return Promise.resolve(); },
      subscribeBlob: function (code, wk, cb) { var k = 'b:' + code + ':' + wk; return sub(k, cb, function () { cb(read(k) || {}); }); },
      setPresence: function (code, id, obj) { var k = 'p:' + code, cur = read(k) || {}; cur[id] = obj; write(k, cur); emit(k); return Promise.resolve(); },
      subscribePresence: function (code, cb) { var k = 'p:' + code; return sub(k, cb, function () { var o = read(k) || {}; cb(Object.keys(o).map(function (i) { return Object.assign({ id: i }, o[i]); })); }); }
    };
  }

  var cached;
  function get() {
    if (cached !== undefined) return cached;
    cached = null;
    var cfg = window.AIHL_FB;
    if (cfg && cfg.projectId && !/[?&]demo\b/.test(location.search)) cached = firebaseAdapter(cfg);
    if (!cached && window.AIHL_SHEET && window.AIHL_SHEET.url && !/[?&]demo\b/.test(location.search)) cached = sheetsAdapter(window.AIHL_SHEET.url);
    if (!cached && /[?&]demo\b/.test(location.search)) cached = demoAdapter();
    return cached;
  }
  function newCode() {
    var A = 'abcdefghjkmnpqrstuvwxyz23456789', out = '', a = new Uint8Array(8);
    (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < 8; i++) out += A[a[i] % A.length];
    return out.slice(0, 4) + '-' + out.slice(4);
  }
  window.AIHLSync = { get: get, newCode: newCode, deepMerge: deepMerge };
})();
