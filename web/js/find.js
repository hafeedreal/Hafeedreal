/* Hafeed Lwila IPTV — search.
   On TVs movies and series are opened category by category, so a search in "what is loaded" misses most of them.
   HL.ix keeps a light index (name, picture, number) of the whole catalogue on the device: built once, quietly, then refreshed daily. */

/* one shape for every name: "Saw.III", "SAW 3", "Saw-3" and "Saw3" meet; accents, Arabic letter forms and Arabic digits too */
HL.fold = function (s) {
  s = String(s || '').toLowerCase();
  if (/[\u00c0-\u024f]/.test(s)) { if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); s = s.replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/æ/g, 'ae'); }
  if (/[\u0600-\u06ff]/.test(s)) s = s.replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[\u06f0-\u06f9]/g, function (d) { return d.charCodeAt(0) - 0x6f0; })
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  return s.replace(/['’`´]/g, '').replace(/(^|[^0-9])(480|720|1080|2160)[pi]\b/g, '$1 ').replace(/&/g, ' and ').replace(/([0-9])([^0-9\s])/g, '$1 $2').replace(/([^0-9\s])([0-9])/g, '$1 $2')
    .replace(/[^a-z0-9\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0900-\u0d7f]+/g, ' ').replace(/^ +| +$/g, '');
};
HL.find = {
  ROM: { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10' },
  /* a compiled question: null when it is too short */
  make: function (text) {
    var q = HL.fold(text); if (q.replace(/ /g, '').length < 2) return null;
    var R = HL.find.ROM, back = {}; for (var r in R) back[R[r]] = r;
    var toks = q.split(' ').map(function (t, i) {
      var alt = i ? (R[t] || back[t]) : null, num = /^[0-9]+$/.test(t);
      return { re: !num && t.length > 4 ? new RegExp(t.split('').join(' ?')) : null, t: t, a: alt ? ' ' + alt + ' ' : null, w: num && t.length < 2 || (alt && !num) ? 2 : num || t.length < 3 ? 1 : 0 };   /* 2 whole word, 1 start of a word, 0 anywhere */
    });
    return { q: q, n: HL.find.canon(q), toks: toks, sq: new RegExp(q.replace(/ /g, '').split('').join(' ?')) };
  },
  /* III -> 3, except as the first word */
  canon: function (k) { return k.replace(/ (ii|iii|iv|v|vi|vii|viii|ix|x)(?= |$)/g, function (m, t) { return ' ' + HL.find.ROM[t]; }); },
  /* 0 = no; the bigger the better */
  score: function (c, key) {
    var k = ' ' + key + ' ', i, x, hit = true;
    if (key === c.q) return 100;
    for (i = 0; i < c.toks.length; i++) {
      x = c.toks[i];
      if (k.indexOf(x.w === 2 ? ' ' + x.t + ' ' : x.w ? ' ' + x.t : x.t) >= 0 || (x.a && k.indexOf(x.a) >= 0) || (x.re && x.re.test(key))) continue;
      hit = false; break;
    }
    if (!hit) return c.q.length > 3 && !/[0-9]/.test(c.q) && c.sq.test(key) ? 40 : 0;
    k = ' ' + HL.find.canon(key) + ' '; i = k.indexOf(' ' + c.n + ' ');
    return (i === 0 ? 90 : i > 0 ? 80 : k.indexOf(' ' + c.n) >= 0 ? 70 : 50) - Math.min(9, key.length / 12);
  },
  /* items: full objects (live, phones, M3U). The folded name is kept on the item for the next search */
  list: function (items, c, max) {
    var r = [], i, s, it;
    for (i = 0; i < items.length; i++) { it = items[i]; if (it._f === undefined) it._f = HL.fold(it.name); s = HL.find.score(c, it._f); if (s) r.push([s, i, it]); }
    return HL.find.top(r, max).map(function (x) { return x[2]; });
  },
  top: function (r, max) { r.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }); return max ? r.slice(0, max) : r; }
};

/* ---------- the light index of the whole catalogue (TVs: the lists themselves are opened category by category) ----------
   One question to the server for all the films and one for all the series, read little by little — like every other player does.
   Never many questions one after the other: some servers take that for an attack and close the door on the house. */
HL.ix = {
  m: {}, run: null, fast: 0, wait: 0, lastBad: 0, bads: 0, t0: Date.now(), first: 'vod', PART: 800,
  AGE: 48 * 3600e3,
  hide: function () { return HL.settings().hideAdult ? 1 : 0; },
  key: function (kind) { return (HL.api.acc() || {}).id + ':' + kind + ':' + HL.ix.hide(); },
  /* kept in a place of its own, so it never delays the channel lists */
  open: function () {
    if (HL.ix._p) return HL.ix._p;
    HL.ix._p = new Promise(function (res) {
      var done = false, fin = function (v) { if (!done) { done = true; res(v); } };
      setTimeout(function () { fin(null); }, 6000);
      try {
        var r = indexedDB.open('hl_index', 1);
        r.onupgradeneeded = function () { try { r.result.createObjectStore('p'); } catch (e) { } };
        r.onsuccess = function () { fin(r.result); }; r.onerror = function () { fin(null); };
      } catch (e) { fin(null); }
    });
    return HL.ix._p;
  },
  tx: function (mode, fn) {
    return HL.ix.open().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) {
        var done = false, out = {}, fin = function (v) { if (!done) { done = true; res(v); } };
        setTimeout(function () { fin(null); }, 20000);
        try { var t = db.transaction('p', mode); t.oncomplete = function () { fin(out); }; t.onerror = t.onabort = function () { fin(null); }; fn(t.objectStore('p'), out); } catch (e) { fin(null); }
      });
    });
  },
  blank: function (key, kind) { return { key: key, kind: kind, parts: [], n: 0, t: 0, done: {}, saved: 0 }; },
  /* parts: [{ d: "id\tname\tlogo\tcat\trating\text\tyear" lines, f: folded names, one on a line, c: how many }] */
  load: function (kind) {
    var key = HL.ix.key(kind), m = HL.ix.m[key];
    if (m) return m.p || Promise.resolve(m);
    m = HL.ix.m[key] = HL.ix.blank(key, kind);
    m.p = HL.ix.tx('readonly', function (st, out) {
      var q = st.get(key);
      q.onsuccess = function () {
        var h = out.h = q.result; out.l = []; if (!h) return;
        for (var i = 0; i < h.parts; i++) (function (i) { var g = st.get(key + '#' + i); g.onsuccess = function () { out.l[i] = g.result; }; })(i);
      };
    }).then(function (o) {
      var h = o && o.h, ok = !!h; if (ok) for (var i = 0; i < h.parts; i++) if (!o.l[i]) ok = false;
      if (ok) { m.parts = o.l; m.t = h.t || 0; m.done = h.done || {}; m.saved = h.parts; m.parts.forEach(function (p) { m.n += p.c; }); }
      else if (HL.store.get('ixt_' + key, 0)) HL.store.del('ixt_' + key);
      m.p = null; return m;
    });
    return m.p;
  },
  /* only what is new is written */
  save: function (m, all) {
    var from = all ? 0 : Math.max(0, m.saved - 1);
    HL.ix.tx('readwrite', function (st) {
      for (var i = from; i < m.parts.length; i++) st.put(m.parts[i], m.key + '#' + i);
      st.put({ parts: m.parts.length, t: m.t, done: m.done }, m.key);
    });
    m.saved = m.parts.length;
    if (m.t) HL.store.set('ixt_' + m.key, Date.now());
  },
  reset: function () { HL.ix.m = {}; HL.ix.wait = 0; HL.ix.bads = 0; },
  /* the "تحديث" button: collect again at the next search */
  stale: function () { ['vod', 'series'].forEach(function (k) { HL.ix.load(k).then(function (m) { if (m.t) { m.t = 1; HL.ix.save(m); } }); }); },
  drop: function (id) {
    ['vod', 'series'].forEach(function (k) { [0, 1].forEach(function (h) {
      var key = id + ':' + k + ':' + h; HL.store.del('ixt_' + key);
      HL.ix.tx('readwrite', function (st) { var q = st.get(key); q.onsuccess = function () { var n = q.result ? q.result.parts : 0; st['delete'](key); for (var i = 0; i < n; i++) st['delete'](key + '#' + i); }; });
    }); });
    HL.ix.reset();
  },
  add: function (w, items) {
    var clean = function (v) { return v == null ? '' : String(v).replace(/[\t\r\n]+/g, ' '); };
    if (!w.seen) { w.seen = {}; w.parts.forEach(function (p) { p.d.split('\n').forEach(function (l) { w.seen[l.slice(0, l.indexOf('\t'))] = 1; }); }); }
    items.forEach(function (it) {
      var id = typeof it.id === 'number' ? '' + it.id : '"' + it.id; if (it.id == null || !it.name || w.seen[id]) return; w.seen[id] = 1;
      var p = w.parts[w.parts.length - 1]; if (!p || p.c >= HL.ix.PART) w.parts.push(p = { d: '', f: '', c: 0 });
      var z = p.c ? '\n' : ''; p.c++; w.n++;
      p.d += z + [id, clean(it.name), clean(it.logo), clean(it.cat), clean(it.rating), clean(it.ext), clean(it.year)].join('\t'); p.f += z + HL.fold(it.name);
    });
  },
  item: function (kind, line) {
    var r = line.split('\t'), id = r[0].charAt(0) === '"' ? r[0].slice(1) : +r[0], d = HL.db.data[kind], it = d && d.byId[id]; if (it) return it;
    return kind === 'vod' ? { k: 'vod', id: id, name: r[1], logo: r[2], cat: r[3], rating: r[4], ext: r[5] || 'mp4', added: 0 } : { k: 'series', id: id, name: r[1], logo: r[2], cat: r[3], rating: r[4], plot: '', year: r[6], added: 0 };
  },
  watching: function () { var s = HL.screen.top(); return !!(s && s.name === 'player' && !s.dead); },
  busy: function (ms) { return HL.ix.watching() || Date.now() - (HL.app.keyT || 0) < (ms || 6000); },
  rest: function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); },
  /* somebody is waiting for the result */
  now: function () { return HL.ix.fast > Date.now(); },
  start: function (bg) {
    if (HL.ix.run || Date.now() < HL.ix.wait || !HL.api.acc() || !HL.db.lazyOn('vod')) return;
    var acc = HL.api.acc().id, hide = HL.ix.hide(), alive = function () { var a = HL.api.acc(); return !!a && a.id === acc && HL.ix.hide() === hide; };
    var order = HL.ix.first === 'series' ? ['series', 'vod'] : ['vod', 'series'];
    var p = HL.ix.kind(order[0], alive, bg).then(function () { return alive() && HL.ix.kind(order[1], alive, bg); });
    HL.ix.run = p.then(function () { HL.ix.run = null; HL.ix.bads = 0; }, function (e) {
      HL.ix.run = null; if (e && (e.code === 'watch' || e.code === 'gone')) return;
      /* the server did not answer: leave it alone — 5 minutes, 10, 20 … */
      HL.ix.lastBad = Date.now(); HL.ix.wait = Date.now() + 300000 * Math.pow(2, Math.min(5, HL.ix.bads++));
    });
  },
  kind: function (kind, alive, bg) {
    return Promise.all([HL.ix.load(kind), HL.db.load(kind)]).then(function (r) {
      var m = r[0], d = r[1];
      if (!d.lazy || (m.t && !m.force && (bg || Date.now() - m.t < HL.ix.AGE))) return;
      /* a refresh works on a fresh copy; the old one keeps answering until the new one is ready */
      var w = m.t ? HL.ix.blank(m.key, kind) : m, ok = {}, hide = HL.ix.hide();
      d.cats.forEach(function (c) { ok[c.id] = 1; });
      var take = function (raw) {
        var items = HL.db.mapItems(kind, raw);
        if (hide) items = items.filter(function (it) { return ok[it.cat] && !HL.db.adult(it.name); });
        HL.ix.add(w, items); if (w === m && m.parts.length - m.saved >= 8) HL.ix.save(m);
      };
      var go = Object.keys(w.done).length || !HL.ix.canRead() ? HL.ix.byCat(kind, d, w, take, alive) : HL.ix.whole(kind, take, alive).then(null, function (e) {
        if (e.code === 'watch' || e.code === 'gone' || e.code === 'http' || e.code === 'timeout') throw e;
        return HL.ix.rest(3000).then(function () { return HL.ix.byCat(kind, d, w, take, alive); });
      });
      return go.then(function () {
        m.force = 0; w.seen = null; w.t = Date.now(); w.done = {};
        if (w !== m) { m.parts = w.parts; m.n = w.n; m.t = w.t; m.done = {}; HL.ix.save(m, true); } else HL.ix.save(m);
      }, function (e) { m.force = 0; w.seen = null; if (w === m) HL.ix.save(m); throw e; });
    });
  },
  canRead: function () { try { return !!(window.fetch && window.TextDecoder && window.ReadableStream && 'body' in Response.prototype); } catch (e) { return false; } },
  /* the whole list in one answer, read and forgotten piece by piece (it can be tens of megabytes) */
  whole: function (kind, take, alive) {
    return new Promise(function (ok, no) {
      var buf = '', opened = false, closed = false, any = 0, rd = null, over = false, timer = null, dec = new TextDecoder('utf-8');
      var stop = function (e) { if (over) return; over = true; clearTimeout(timer); try { if (rd) rd.cancel()['catch'](function () { }); } catch (x) { } no(e); };
      var guard = function (ms) { clearTimeout(timer); timer = setTimeout(function () { stop({ code: 'timeout' }); }, ms); };
      var eat = function (last) {
        if (!opened) { var t = buf.replace(/^[\s\ufeff]+/, ''); if (!t) return; if (t.charAt(0) !== '[') throw { code: 'parse' }; buf = t.slice(1); opened = true; }
        if (last && /\]\s*$/.test(buf)) {
          var all = null; try { all = JSON.parse('[' + buf); } catch (e) { }
          if (all) { closed = true; buf = ''; any += all.length; if (all.length) take(all); return; }
        }
        for (var cut = buf.length, n = 0; n < 60; n++) {
          cut = buf.lastIndexOf('}', cut - 1); if (cut < 0) break;
          var g = /^\s*,\s*\{/.exec(buf.substr(cut + 1, 12)); if (!g) continue;
          var part = null; try { part = JSON.parse('[' + buf.slice(0, cut + 1) + ']'); } catch (e) { continue; }
          buf = buf.slice(cut + g[0].length); any += part.length; take(part); return;
        }
        if (buf.length > 6e6) throw { code: 'parse' };
      };
      guard(90000);
      fetch(HL.relay(HL.api.q(HL.api.acc(), kind === 'vod' ? 'get_vod_streams' : 'get_series'))).then(function (r) {
        if (over) { try { r.body.cancel(); } catch (e) { } return; }
        if (!r.ok) return stop({ code: 'http', status: r.status });
        if (!r.body || !r.body.getReader) return stop({ code: 'parse' });
        rd = r.body.getReader();
        (function next() {
          if (over) return;
          if (!alive()) return stop({ code: 'gone' });
          if (HL.ix.watching()) return stop({ code: 'watch' });
          guard(60000);
          rd.read().then(function (x) {
            if (over) return;
            try {
              buf += x.done ? dec.decode() : dec.decode(x.value, { stream: true });
              if (x.done || buf.length > 120000) eat(x.done);
            } catch (e) { return stop({ code: 'parse' }); }
            if (x.done) { if (!closed || !any) return stop({ code: 'cut' }); over = true; clearTimeout(timer); return ok(); }
            clearTimeout(timer); setTimeout(next, HL.ix.now() ? 0 : HL.ix.busy() ? 400 : 40);
          }, function () { stop({ code: 'cut' }); });
        })();
      }, function () { stop({ code: 'net' }); });
    });
  },
  /* servers or old TVs that cannot give it whole: one category, a rest, the next. The first refusal ends it */
  byCat: function (kind, d, w, take, alive) {
    var todo = d.cats.filter(function (c) { return !w.done[c.id]; }), bad = 0;
    var one = function () {
      if (!alive()) return Promise.reject({ code: 'gone' });
      if (HL.ix.watching()) return Promise.reject({ code: 'watch' });
      var c = todo.shift(); if (!c) return Promise.resolve();
      if (!HL.ix.now() && HL.ix.busy()) { todo.unshift(c); return HL.ix.rest(1500).then(one); }
      if (d.loaded[c.id]) { HL.ix.add(w, d.byCat[c.id] || []); w.done[c.id] = 1; return one(); }
      var t = Date.now();
      return HL.api.call(kind === 'vod' ? 'get_vod_streams' : 'get_series', { category_id: c.id }).then(function (raw) { bad = 0; take(raw); w.done[c.id] = 1; }, function (e) {
        if (e && e.code === 'parse') { w.done[c.id] = 1; return; }
        if ((e && e.code === 'http') || ++bad > 1) throw e; todo.push(c); return HL.ix.rest(8000);
      }).then(function () { return HL.ix.rest(Math.max(300, (HL.ix.now() ? 1000 : 3000) - (Date.now() - t))); }).then(one);
    };
    return one();
  },
  /* how many names we have until now */
  count: function (kinds) {
    var n = 0; (kinds || ['vod', 'series']).forEach(function (k) { var m = HL.ix.m[HL.ix.key(k)]; if (m) n += m.n; });
    return String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  },
  done: function (kind) { var m = HL.ix.m[HL.ix.key(kind)]; return !!(m && m.t && !m.force); },
  /* nothing found and the index is some hours old: maybe it was added today — collect again (once per search) */
  renew: function (kinds) {
    var any = false; if (HL.ix.run || Date.now() < HL.ix.wait) return false;
    kinds.forEach(function (k) { var m = HL.ix.m[HL.ix.key(k)]; if (m && m.t && !m.force && Date.now() - m.t > 6 * 3600e3) { m.force = 1; any = true; } });
    if (any) { HL.ix.fast = Date.now() + 60000; HL.ix.start(); }
    return any;
  },
  /* search one kind; in steps, so an old TV does not freeze. Gives the items, the best first */
  find: function (kind, c, max, live) {
    return HL.db.load(kind).then(function (d) {
      if (!d.lazy) return HL.find.list(d.items, c, max);
      return HL.ix.load(kind).then(function (m) {
        var r = [], i = 0, parts = m.parts, had = {};
        d.items.forEach(function (it, j) { if (it._f === undefined) it._f = HL.fold(it.name); var s = HL.find.score(c, it._f); if (s && !had[it.id]) { had[it.id] = 1; r.push([s, j, it]); } });
        return new Promise(function (ok) {
          (function step() {
            if (live && !live()) return ok(null);
            for (var e = Math.min(parts.length, i + 5); i < e; i++) {
              var f = parts[i].f.split('\n'), l = null;
              for (var j = 0; j < f.length; j++) {
                var s = HL.find.score(c, f[j]); if (!s) continue;
                l = l || parts[i].d.split('\n'); var id = l[j].slice(0, l[j].indexOf('\t')).replace('"', '');
                if (!had[id]) { had[id] = 1; r.push([s, 1e6 + i * 1000 + j, l[j]]); }
              }
            }
            if (i < parts.length) return setTimeout(step, 0);
            ok(HL.find.top(r, max).map(function (x) { return x[2].k ? x[2] : HL.ix.item(kind, x[2]); }));
          })();
        });
      });
    });
  },
  /* somebody is searching */
  hurry: function (kind) {
    HL.ix.fast = Date.now() + 60000; if (kind) HL.ix.first = kind;
    if (!HL.ix.run && Date.now() - HL.ix.lastBad > 30000) HL.ix.wait = 0;
    HL.ix.start();
  },
  /* the very first time, while the TV stands still for a while; later only a search starts it */
  quiet: function () {
    if (!HL.api.acc() || !HL.db.lazyOn('vod') || HL.ix.run || Date.now() - HL.ix.t0 < 60000 || HL.ix.busy(30000)) return;
    if (!HL.store.get('ixold', 0)) { HL.store.set('ixold', 1); HL.ix.old(); }
    var s = HL.screen.top(); if (!s || /^(activate|addacc|player)$/.test(s.name)) return;
    if (HL.store.get('ixt_' + HL.ix.key('vod'), 0) && HL.store.get('ixt_' + HL.ix.key('series'), 0)) return;
    HL.ix.start(true);
  },
  /* 3.5.1 kept its index among the lists: take it away */
  old: function () { HL.accounts.list().forEach(function (a) { ['vod', 'series'].forEach(function (k) { [0, 1].forEach(function (h) { HL.cache.req('readwrite', function (st) { return st['delete']('ix:' + a.id + ':' + k + ':' + h); }); }); }); }); }
};
