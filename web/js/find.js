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

HL.ix = {
  m: {}, run: null, fast: 0, fails: 0, wait: 0,
  AGE: 20 * 3600e3,
  hide: function () { return HL.settings().hideAdult ? 1 : 0; },
  key: function (kind) { return 'ix:' + (HL.api.acc() || {}).id + ':' + kind + ':' + HL.ix.hide(); },
  /* { rows: [[id, name, logo, cat, rating, ext, year, folded]], done: {cat: 1}, n: number of categories, t: when it was completed } */
  load: function (kind) {
    var key = HL.ix.key(kind), m = HL.ix.m[key];
    if (m) return m.p || Promise.resolve(m);
    m = HL.ix.m[key] = { key: key, kind: kind, rows: [], seen: {}, done: {}, n: 0, t: 0 };
    m.p = HL.cache.req('readonly', function (st) { return st.get(key); }).then(function (c) {
      if (c && c.rows) { m.rows = c.rows; m.done = c.done || {}; m.n = c.n || 0; m.t = c.at || 0; c.rows.forEach(function (r) { m.seen[r[0]] = 1; }); }
      m.p = null; return m;
    }, function () { m.p = null; return m; });
    return m.p;
  },
  save: function (m) { HL.cache.req('readwrite', function (st) { return st.put({ rows: m.rows, done: m.done, n: m.n, at: m.t }, m.key); }); },
  reset: function () { HL.ix.m = {}; HL.ix.fails = 0; HL.ix.wait = 0; },
  /* the "تحديث" button: everything again */
  stale: function () {
    ['vod', 'series'].forEach(function (k) { HL.ix.load(k).then(function (m) { m.t = m.t ? 1 : 0; HL.ix.save(m); }); });
  },
  drop: function (id) { ['vod', 'series'].forEach(function (k) { [0, 1].forEach(function (h) { HL.cache.req('readwrite', function (st) { return st['delete']('ix:' + id + ':' + k + ':' + h); }); }); }); HL.ix.reset(); },
  row: function (it) { return [it.id, it.name, it.logo, it.cat, it.rating || '', it.ext || '', it.year || '', HL.fold(it.name)]; },
  item: function (kind, r) {
    var d = HL.db.data[kind], it = d && d.byId[r[0]]; if (it) return it;
    return kind === 'vod' ? { k: 'vod', id: r[0], name: r[1], logo: r[2], cat: r[3], rating: r[4], ext: r[5] || 'mp4', added: 0 } : { k: 'series', id: r[0], name: r[1], logo: r[2], cat: r[3], rating: r[4], plot: '', year: r[6], added: 0 };
  },
  busy: function () { return HL.sync.watching() || Date.now() - (HL.app.keyT || 0) < 6000; },
  /* go over the categories one by one. Searching now: three together. In the background: one, with a rest, never while watching or pressing */
  start: function () {
    if (HL.ix.run || Date.now() < HL.ix.wait || !HL.api.acc() || !HL.db.lazyOn('vod')) return HL.ix.run || Promise.resolve();
    var acc = HL.api.acc().id, hide = HL.ix.hide(), alive = function () { var a = HL.api.acc(); return a && a.id === acc && HL.ix.hide() === hide; };
    var p = HL.ix.kind('vod', alive).then(function () { return alive() && HL.ix.kind('series', alive); });
    HL.ix.run = p.then(function () { HL.ix.run = null; }, function () { HL.ix.run = null; HL.ix.wait = Date.now() + 60000; });
    return HL.ix.run;
  },
  kind: function (kind, alive) {
    return Promise.all([HL.ix.load(kind), HL.db.load(kind)]).then(function (r) {
      var m = r[0], d = r[1];
      if (!d.lazy || (m.t && !m.force && Date.now() - m.t < HL.ix.AGE)) return;
      /* a refresh works on a fresh copy; the old one keeps answering until the new one is ready */
      var w = m.t ? { key: m.key, kind: kind, rows: [], seen: {}, done: {}, n: 0, t: 0 } : m;
      w.n = d.cats.length; m.n = m.n || w.n; m.fresh = w === m ? null : w;
      var todo = d.cats.filter(function (c) { return !w.done[c.id]; }), again = [], since = 0, bad = 0;
      var add = function (c, items) {
        items.forEach(function (it) { if (!w.seen[it.id]) { w.seen[it.id] = 1; w.rows.push(HL.ix.row(it)); } });
        w.done[c.id] = 1; bad = 0;
        if (w === m && ++since >= 25) { since = 0; HL.ix.save(w); }
      };
      var one = function () {
        if (!alive()) return Promise.reject({});
        var c = todo.shift() || null; if (!c) return Promise.resolve();
        if (d.loaded[c.id]) { add(c, d.byCat[c.id] || []); return one(); }
        var rest = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
        var ready = function () { return !alive() || HL.ix.fast > Date.now() || !HL.ix.busy() ? Promise.resolve() : rest(1500).then(ready); };
        return ready().then(function () {
          return HL.api.call(kind === 'vod' ? 'get_vod_streams' : 'get_series', { category_id: c.id }).then(function (raw) {
            var items = HL.db.mapItems(kind, raw);
            if (HL.ix.hide()) items = items.filter(function (it) { return !HL.db.adult(it.name); });
            add(c, items);
          }, function () { if (++bad > 4) throw {}; if (!c.re) { c.re = 1; todo.push(c); } else again.push(c); return rest(1200); });
        }).then(function () { return HL.ix.fast > Date.now() ? null : rest(450); }).then(one);
      };
      var quietly = function (p) { p.then(null, function () { }); return p; };
      var three = [quietly(one())], more = setInterval(function () { if (HL.ix.fast > Date.now() && three.length < 3) three.push(quietly(one())); }, 300);
      var end = function () { clearInterval(more); d.cats.forEach(function (c) { delete c.re; }); };
      return three[0].then(function () { return Promise.all(three); }).then(function () {
        end(); m.fresh = null; m.force = 0;
        if (!again.length) w.t = Date.now(); else if (w === m) w.t = 0;
        if (w !== m && w.t) { m.rows = w.rows; m.seen = w.seen; m.done = w.done; m.n = w.n; m.t = w.t; }
        HL.ix.save(m);
      }, function (e) { end(); m.fresh = null; m.force = 0; HL.ix.save(m); throw e; });
    });
  },
  /* 0..100, or 100 when the catalogue is known */
  pct: function (kinds) {
    var a = 0, b = 0;
    (kinds || ['vod', 'series']).forEach(function (k) { var m = HL.ix.m[HL.ix.key(k)]; if (m && m.t && !m.force) { a++; b++; return; } b++; var w = m && (m.fresh || m); if (w && w.n && !w.t) a += Object.keys(w.done).length / w.n; });
    return Math.min(99, Math.floor(a / b * 100)) + (a === b ? 1 : 0);
  },
  done: function (kind) { var m = HL.ix.m[HL.ix.key(kind)]; return !!(m && m.t && !m.force); },
  /* nothing found and the index is more than an hour old: maybe it was added today — collect again (once per search) */
  renew: function (kinds) {
    var any = false;
    kinds.forEach(function (k) { var m = HL.ix.m[HL.ix.key(k)]; if (m && m.t && !m.force && Date.now() - m.t > 3600e3) { m.force = 1; any = true; } });
    if (any) { HL.ix.fast = Date.now() + 60000; var go = function () { HL.ix.wait = 0; HL.ix.start(); }; if (HL.ix.run) HL.ix.run.then(go); else go(); }
    return any;
  },
  /* search one kind; in steps, so an old TV does not freeze. Gives the items, the best first */
  find: function (kind, c, max, live) {
    return HL.db.load(kind).then(function (d) {
      if (!d.lazy) return HL.find.list(d.items, c, max);
      return HL.ix.load(kind).then(function (m) {
        var r = [], i = 0, rows = m.rows, had = {};
        d.items.forEach(function (it, j) { if (it._f === undefined) it._f = HL.fold(it.name); var s = HL.find.score(c, it._f); if (s && !had[it.id]) { had[it.id] = 1; r.push([s, j, it]); } });
        return new Promise(function (ok) {
          (function step() {
            if (live && !live()) return ok(null);
            var e = Math.min(rows.length, i + 5000), s;
            for (; i < e; i++) { s = HL.find.score(c, rows[i][7]); if (s && !had[rows[i][0]]) { had[rows[i][0]] = 1; r.push([s, 1e6 + i, rows[i]]); } }
            if (i < rows.length) return setTimeout(step, 0);
            ok(HL.find.top(r, max).map(function (x) { return x[2].k ? x[2] : HL.ix.item(kind, x[2]); }));
          })();
        });
      });
    });
  },
  /* somebody is searching: hurry for the next minute */
  hurry: function () { HL.ix.fast = Date.now() + 60000; if (!HL.ix.run) HL.ix.wait = 0; HL.ix.start(); },
  /* quiet work while the TV stands on a screen */
  quiet: function () { if (HL.api.acc() && HL.screen.top() && !/^(activate|addacc|player)$/.test(HL.screen.top().name) && !HL.ix.busy()) HL.ix.start(); }
};
