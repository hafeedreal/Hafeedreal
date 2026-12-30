/* Hafeed Lwila IPTV — follow a movie or a series on more than one TV of the same home.
   Same activation code + same subscription + same network: profiles, "continue watching" and favourites are shared.
   Only names, ids and positions are sent. The subscription (server, user, password, links) never leaves the TV: only a one-way hash of it. */
HL.sha256 = function (str) {
  var K = HL.sha256.k, i, j, H = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225];
  if (!K) {
    K = HL.sha256.k = []; var n = 2;
    while (K.length < 64) { for (i = 2, j = true; i * i <= n; i++) if (n % i === 0) { j = false; break; } if (j) K.push((Math.pow(n, 1 / 3) * 4294967296) | 0); n++; }
  }
  var s = unescape(encodeURIComponent(str)), b = [], l = s.length;
  for (i = 0; i < l; i++) b[i >> 2] |= s.charCodeAt(i) << (24 - (i % 4) * 8);
  b[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
  var N = ((l + 8) >> 6) * 16 + 16; for (i = 0; i < N; i++) b[i] = b[i] | 0; b[N - 1] = l * 8;
  var r = function (x, c) { return (x >>> c) | (x << (32 - c)); }, w = [];
  H = H.map(function (x) { return x | 0; });
  for (i = 0; i < N; i += 16) {
    var h = H.slice();
    for (j = 0; j < 64; j++) {
      if (j < 16) w[j] = b[i + j]; else {
        var x = w[j - 15], y = w[j - 2];
        w[j] = (w[j - 16] + (r(x, 7) ^ r(x, 18) ^ (x >>> 3)) + w[j - 7] + (r(y, 17) ^ r(y, 19) ^ (y >>> 10))) | 0;
      }
      var t1 = (h[7] + (r(h[4], 6) ^ r(h[4], 11) ^ r(h[4], 25)) + ((h[4] & h[5]) ^ (~h[4] & h[6])) + K[j] + w[j]) | 0;
      var t2 = ((r(h[0], 2) ^ r(h[0], 13) ^ r(h[0], 22)) + ((h[0] & h[1]) ^ (h[0] & h[2]) ^ (h[1] & h[2]))) | 0;
      h = [(t1 + t2) | 0, h[0], h[1], h[2], (h[3] + t1) | 0, h[4], h[5], h[6]];
    }
    for (j = 0; j < 8; j++) H[j] = (H[j] + h[j]) | 0;
  }
  return H.map(function (v) { return ('0000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
};

HL.sync = {
  busy: false, last: 0, sent: 0, block: 0, timer: null, due: 0,
  /* ---------- state of the current account ---------- */
  acc: function () { return HL.api.acc(); },
  code: function () { return ((HL.lic.info() || {}).code || ''); },
  key: function (a) { return 'sync_' + a.id; },
  /* c code, h home, since, n number of TVs, m times of things that carry no time themselves, q what still has to be sent */
  st: function (a) {
    var s = HL.store.get(HL.sync.key(a), null);
    return s && s.c === HL.sync.code() ? s : { c: HL.sync.code(), h: '', since: 0, n: 0, m: (s && s.m) || {}, q: {} };
  },
  put: function (a, s) { HL.store.set(HL.sync.key(a), s); },
  sub: function (a) { return HL.sha256(a.type === 'm3u' ? 'm|' + a.url : 'x|' + String(a.user).trim() + '|' + String(a.pass).trim()); },
  norm: function (n) { return String(n || '').trim().toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' '); },
  /* profile <-> storage key of its lists */
  sfx: function (p) { return p.id === 'p1' ? '' : '_' + p.id; },
  prof: function (s) { var l = HL.prof.list(); for (var i = 0; i < l.length; i++) if (l[i].s === s) return l[i]; return null; },
  profOf: function (a, sk, kind) {
    var l = HL.prof.list(); for (var i = 0; i < l.length; i++) if (kind + '_' + a.id + HL.sync.sfx(l[i]) === sk) return l[i];
    return null;
  },
  rk: function (e) { return e.k === 'ep' ? 'r:ser:' + e.seriesId : 'r:vod:' + e.id; },
  clean: function (a, v) {
    v = String(v == null ? '' : v);
    if (a.type !== 'm3u' && v.length > 3 && ((a.pass && String(a.pass).length > 3 && v.indexOf(a.pass) >= 0) || (a.user && String(a.user).length > 3 && v.indexOf(a.user) >= 0))) return '';
    return /[?&](username|password)=/i.test(v) ? '' : v.slice(0, 420);
  },
  slim: function (a, e) {
    var o = {};
    ['k', 'id', 'ext', 'pos', 'dur', 'seriesId', 'season', 'num', 'done', 'cat', 'episodes'].forEach(function (f) { if (e[f] !== undefined && e[f] !== '') o[f] = typeof e[f] === 'string' ? e[f].slice(0, 150) : e[f]; });
    ['name', 'logo', 'seriesName', 'seriesLogo'].forEach(function (f) { if (e[f]) o[f] = f === 'name' || f === 'seriesName' ? String(e[f]).slice(0, 180) : HL.sync.clean(a, e[f]); });
    if (o.pos) o.pos = Math.round(o.pos); if (o.dur) o.dur = Math.round(o.dur);
    if (o.seriesLogo && o.seriesLogo === o.logo) delete o.logo;
    return o;
  },

  /* ---------- something changed here ---------- */
  mark: function (a, p, k, t) {
    if (!a || !p || !HL.sync.code()) return;
    var s = HL.sync.st(a), id = p === '*' ? '*' : p.s; if (!id) return;     /* not linked yet: the first exchange sends everything */
    var x = id + '|' + k, ch = false;
    if (t) { s.m[x] = t; ch = true; }
    if (!s.q[x]) { s.q[x] = 1; ch = true; }
    if (ch) HL.sync.put(a, s);
    HL.sync.later();
  },
  watching: function () { var s = HL.screen.top(); return !!(s && s.name === 'player' && s.mode !== 'live' && !s.dead); },
  /* while watching: every 4 minutes. Otherwise two seconds after the change */
  later: function () {
    if (HL.sync.watching()) { if (Date.now() - HL.sync.sent > 240000) HL.sync.soon(500); return; }
    HL.sync.soon(2000);
  },
  soon: function (ms) {
    var at = Date.now() + ms;
    if (HL.sync.timer && HL.sync.due <= at) return;
    clearTimeout(HL.sync.timer); HL.sync.due = at;
    HL.sync.timer = setTimeout(function () { HL.sync.timer = null; HL.sync.run(); }, ms);
  },
  /* a screen that shows positions was opened: ask for news, not more than once in 15 seconds */
  pull: function () { if (Date.now() - HL.sync.last > 15000) HL.sync.soon(50); },

  /* ---------- exchange ---------- */
  run: function () {
    var a = HL.sync.acc(), code = HL.sync.code();
    if (!a || !code || Date.now() < HL.sync.block) return Promise.resolve(false);
    if (HL.sync.busy) { HL.sync.again = true; return Promise.resolve(false); }
    HL.sync.busy = true; HL.sync.last = Date.now();
    var s = HL.sync.st(a), first = !s.h, list = [], keys = [];
    if (!first) {
      keys = Object.keys(s.q).slice(0, 300);
      keys.forEach(function (x) { var v = HL.sync.value(a, s, x); if (v) list.push(v); });
    }
    var body = JSON.stringify({ v: 1, c: code, a: HL.sync.sub(a), d: HL.lic.device(), h: s.h, since: s.since, now: Date.now(), r: list });
    return HL.http(HL_CONFIG.syncUrl, { method: 'POST', body: body, timeout: 15000 }).then(function (r) {
      HL.sync.busy = false;
      if (!r || !r.h || !HL.sync.acc() || HL.sync.acc().id !== a.id) return false;
      if (list.length || first) HL.sync.sent = Date.now();
      /* things changed again while the answer was on its way stay in the queue */
      var n = HL.sync.st(a), sentAt = {};
      list.forEach(function (v) { sentAt[v[0] + '|' + v[1]] = v[2]; });
      keys.forEach(function (x) { var v = HL.sync.value(a, n, x); if (!v || v[2] === sentAt[x]) delete n.q[x]; });
      var moved = n.h && n.h !== r.h;
      n.h = r.h; n.since = r.now; n.n = r.n; HL.sync.put(a, n);
      var ch = HL.sync.apply(a, r.r || [], first || moved);
      if (first || moved) { HL.sync.queueAll(a); HL.sync.soon(300); }
      else if (HL.sync.again || Object.keys(HL.sync.st(a).q).length) HL.sync.later();
      HL.sync.again = false;
      if (ch) HL.sync.redraw(ch);
      return true;
    }, function (e) {
      HL.sync.busy = false; HL.sync.again = false;
      HL.sync.block = Date.now() + (e && (e.status === 403 || e.status === 400) ? 600000 : e && e.code === 'http' ? 120000 : 20000);
      return false;
    });
  },
  /* one line to send: [profile, key, time, value or null when it was removed] */
  value: function (a, s, x) {
    var i = x.indexOf('|'), pid = x.slice(0, i), k = x.slice(i + 1), t = s.m[x] || 1, p, l, j;
    if (pid === '*') { p = HL.sync.prof(k.slice(5)); return ['*', k, t, p ? { n: p.name, c: p.c || 0 } : null]; }
    p = HL.sync.prof(pid); if (!p) return null;
    if (k.indexOf('r:') === 0) {
      l = HL.store.get('recent_' + a.id + HL.sync.sfx(p), []);
      for (j = 0; j < l.length; j++) if (l[j].k !== 'live' && HL.sync.rk(l[j]) === k) return [pid, k, l[j].ts || 1, HL.sync.slim(a, l[j])];
      return [pid, k, t, null];
    }
    l = HL.store.get('fav_' + a.id + HL.sync.sfx(p), []);
    for (j = 0; j < l.length; j++) if ('f:' + l[j].key === k) return [pid, k, t, HL.sync.slim(a, l[j])];
    return [pid, k, t, null];
  },
  /* the first exchange (or two homes became one): send all that this TV has */
  queueAll: function (a) {
    var s = HL.sync.st(a);
    HL.prof.list().forEach(function (p) {
      if (!p.s) return;
      s.q['*|prof:' + p.s] = 1;
      HL.store.get('recent_' + a.id + HL.sync.sfx(p), []).forEach(function (e) { if (e.k !== 'live') s.q[p.s + '|' + HL.sync.rk(e)] = 1; });
      HL.store.get('fav_' + a.id + HL.sync.sfx(p), []).forEach(function (e) { s.q[p.s + '|f:' + e.key] = 1; });
    });
    HL.sync.put(a, s);
  },
  /* give every profile of this TV its shared number; the same name on two TVs is the same person */
  link: function (a, remote, s) {
    var l = HL.prof.list(), used = {}, N = HL.sync.norm, now = Date.now(), DEF = N('أنا');
    var has = function (p) {
      return HL.accounts.list().some(function (y) { return HL.store.get('fav_' + y.id + HL.sync.sfx(p), []).length || HL.store.get('recent_' + y.id + HL.sync.sfx(p), []).some(function (e) { return e.k !== 'live'; }); });
    };
    l.forEach(function (p) { if (p.s) used[p.s] = 1; });
    var free = function () { return remote.filter(function (r) { return !used[r.s]; }); };
    l.forEach(function (p) {
      if (p.s) return;
      var m = free().filter(function (r) { return N(r.n) === N(p.name); })[0];
      if (!m && l.length === 1 && remote.length === 1 && free().length === 1 && (N(p.name) === DEF || N(remote[0].n) === DEF)) {
        m = remote[0];                                   /* one person here, one there, and one of them never got a name */
        if (N(m.n) === DEF) { m.n = p.name; m.c = p.c || 0; s.m['*|prof:' + m.s] = now; }
      }
      if (m) { p.s = m.s; p.name = m.n; p.c = m.c || 0; }
      else {
        p.s = 'n' + HL.sha256(N(p.name)).slice(0, 10);
        if (used[p.s] || remote.some(function (r) { return r.s === p.s; })) p.s = 'n' + HL.uid(10).toLowerCase();
      }
      used[p.s] = 1;
    });
    /* the untouched first profile "أنا" of a new TV is not needed when the home already has its people */
    if (remote.length && l.length === 1 && N(l[0].name) === DEF && !has(l[0]) && !remote.some(function (r) { return r.s === l[0].s; })) l = [];
    remote.forEach(function (r) { if (!l.some(function (p) { return p.s === r.s; }) && l.length < 10) l.push({ id: 'p' + r.s, name: r.n, c: r.c || 0, s: r.s }); });
    HL.prof.save(l);
    if (!l.some(function (p) { return p.id === HL.store.get('profile', 'p1'); })) HL.prof.use(l[0].id);
  },
  /* news from the other TVs; the newest one wins */
  apply: function (a, rows, first) {
    /* the same moment can come back a little later or earlier (the time the net took): not news */
    var SLOP = 5000, s = HL.sync.st(a), ch = { prof: false, list: false, gone: false }, before = JSON.stringify(HL.prof.list());
    var pr = rows.filter(function (r) { return r[0] === '*' && r[1].indexOf('prof:') === 0; });
    if (first || HL.prof.list().some(function (p) { return !p.s; }))
      HL.sync.link(a, pr.filter(function (r) { return r[3]; }).map(function (r) { return { s: r[1].slice(5), n: r[3].n, c: r[3].c }; }), s);
    pr.forEach(function (r) {
      var id = r[1].slice(5), x = '*|' + r[1], l = HL.prof.list(), p = HL.sync.prof(id);
      if (s.m[x] && s.m[x] + SLOP >= r[2]) return;
      s.m[x] = r[2];
      if (r[3]) {
        if (p) { l.forEach(function (y) { if (y.s === id) { y.name = r[3].n; y.c = r[3].c || 0; } }); HL.prof.save(l); }
        else if (l.length < 10) { l.push({ id: 'p' + id, name: r[3].n, c: r[3].c || 0, s: id }); HL.prof.save(l); }
      } else if (p && l.length > 1) {
        ['fav_', 'recent_', 'lastLive_'].forEach(function (z) { HL.accounts.list().forEach(function (y) { HL.store.del(z + y.id + HL.sync.sfx(p)); }); });
        if (HL.prof.cur().id === p.id) ch.gone = true;
        HL.prof.drop(p.id);
      }
    });
    var lists = {}, get = function (sk) { return lists[sk] || (lists[sk] = HL.store.get(sk, [])); }, touched = {};
    rows.forEach(function (r) {
      if (r[0] === '*') return;
      var p = HL.sync.prof(r[0]); if (!p) return;
      var k = r[1], x = r[0] + '|' + k, t = r[2], v = r[3], sk, l, i, old = null;
      if (k.indexOf('r:') === 0) {
        sk = 'recent_' + a.id + HL.sync.sfx(p); l = get(sk);
        for (i = 0; i < l.length; i++) if (l[i].k !== 'live' && HL.sync.rk(l[i]) === k) { old = l[i]; break; }
        if (old ? (old.ts || 0) + SLOP >= t : (s.m[x] || 0) + SLOP >= t && s.m[x]) return;
        if (!v && !old) { s.m[x] = t; return; }
        if (old) l.splice(i, 1);
        if (v) {
          v.key = (v.k === 'ep' ? 'ep:' : 'vod:') + v.id; v.url = (old && old.key === v.key && old.url) || ''; v.ext = v.ext || ''; v.ts = t;
          if (!v.logo) v.logo = v.seriesLogo || ''; v.pos = v.pos || 0; v.dur = v.dur || 0;
          for (i = 0; i < l.length && (l[i].ts || 0) > t; i++);
          l.splice(i, 0, v); if (l.length > 60) l.length = 60;
        } else s.m[x] = t;
        touched[sk] = 1; ch.list = true;
      } else if (k.indexOf('f:') === 0) {
        sk = 'fav_' + a.id + HL.sync.sfx(p); l = get(sk);
        for (i = 0; i < l.length; i++) if ('f:' + l[i].key === k) { old = l[i]; break; }
        if (s.m[x] ? s.m[x] + SLOP >= t : old && v) return;
        s.m[x] = t;
        if (v && !old) { v.key = k.slice(2); v.url = ''; v.ext = v.ext || ''; v.logo = v.logo || ''; v.num = v.num || 0; v.cat = v.cat || ''; v.episodes = v.episodes ? 1 : 0; l.unshift(v); if (l.length > 500) l.length = 500; }
        else if (!v && old) l.splice(i, 1);
        else return;
        touched[sk] = 1; ch.list = true;
      }
    });
    for (var z in touched) HL.store.set(z, lists[z]);
    /* forget old removal times, keep the memory small */
    var ks = Object.keys(s.m); if (ks.length > 1500) ks.sort(function (x, y) { return s.m[x] - s.m[y]; }).slice(0, ks.length - 1200).forEach(function (x) { if (!s.q[x] && x.charAt(0) !== '*') delete s.m[x]; });
    HL.sync.put(a, s);
    ch.prof = JSON.stringify(HL.prof.list()) !== before;
    return ch.prof || ch.list || ch.gone ? ch : null;
  },
  /* true when what we know about this film/series is newer than ts (used when the last position is put back at start) */
  newer: function (sk, e, ts) {
    var a = HL.sync.acc(); if (!a) return false;
    var l = HL.store.get(sk, []), k = HL.sync.rk(e), p = HL.sync.profOf(a, sk, 'recent'), i;
    for (i = 0; i < l.length; i++) if (l[i].k !== 'live' && HL.sync.rk(l[i]) === k) return (l[i].ts || 0) >= ts;
    return !!(p && p.s && (HL.sync.st(a).m[p.s + '|' + k] || 0) >= ts);
  },
  /* show the news on the open screen without moving the user's place */
  redraw: function (ch) {
    var s = HL.screen.top(); if (!s || s.name === 'player') return;
    if (ch.gone && s.name !== 'activate' && s.name !== 'addacc') { HL.screen.reset('profiles', {}); return; }
    if (HL.modal.top()) return;
    var c = HL.nav.cur, sel = null, moved = false;
    if (c && s.el.contains(c)) ['data-p', 'data-r', 'data-a', 'data-go', 'data-t', 'data-s', 'data-i'].some(function (n) { if (c.hasAttribute(n)) { sel = '[' + n + '="' + String(c.getAttribute(n)).replace(/["\\]/g, '\\$&') + '"]'; return true; } });
    var key = s.list && c && c.hasAttribute('data-i') ? (s.list[+c.getAttribute('data-i')] || {}).key : null;
    if (s.name === 'home') {
      s.cont();
      var pc = HL.$('.tbtn-prof', s.el), pr = HL.prof.cur();
      if (pc && ch.prof) pc.innerHTML = HL.prof.avatar(pr, 'sm') + '<span>' + HL.esc(pr.name) + '</span>';
    } else if (s.name === 'movie') { s.btns(); if (sel === '[data-a="play"]' && HL.$('[data-a=resume]', s.el)) sel = '[data-a=resume]'; if (sel === '[data-a="resume"]' && !HL.$(sel, s.el)) sel = '[data-a=play]'; }
    else if (s.name === 'series') { if (!s.info) return; var top = HL.$('.eps', s.el).scrollTop; s.show(); HL.$('.eps', s.el).scrollTop = top; if (sel === '[data-a="first"]') sel = '[data-a=cont]'; }
    else if (s.name === 'recent') { s.draw(); if (key) s.list.forEach(function (r, i) { if (r.key === key) sel = '[data-i="' + i + '"]'; }); }
    else if (s.name === 'favs') s.showTab(s.tab);
    else if (s.name === 'profiles') { if (!ch.prof || s.edit) return; s.render(); }
    else return;
    var f = sel && HL.$(sel, s.el);
    if (f && f === c) return;
    if (c && document.body.contains(c)) return;
    HL.nav.cur = null; if (f) HL.nav.focus(f, true); else HL.nav.first();
  },
  label: function () {
    var a = HL.sync.acc(), s = a && HL.sync.st(a);
    if (!s || !s.h) return 'تتجهّز…';
    return s.n > 1 ? 'مربوطة ' + s.n + ' شاشات ✓' : 'شاشة وحدة توا';
  }
};
