/* Hafeed Lwila IPTV — accounts and IPTV data (Xtream Codes API + M3U playlists) */
HL.accounts = {
  list: function () { return HL.store.get('accounts', []); },
  save: function (list) { HL.store.set('accounts', list); },
  current: function () {
    var id = HL.store.get('accId', null), list = HL.accounts.list();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || null;
  },
  use: function (acc) { HL.store.set('accId', acc.id); HL.db.reset(); },
  upsert: function (acc) {
    var list = HL.accounts.list(), found = false;
    for (var i = 0; i < list.length; i++) if (list[i].id === acc.id) { list[i] = acc; found = true; }
    if (!found) list.push(acc);
    HL.accounts.save(list);
    if (found) { HL.cache.drop(acc.id); HL.store.del('upd_' + acc.id); }
  },
  remove: function (id) {
    HL.accounts.save(HL.accounts.list().filter(function (a) { return a.id !== id; }));
    HL.store.del('fav_' + id); HL.store.del('recent_' + id); HL.store.del('upd_' + id); HL.store.del('sync_' + id); HL.cache.drop(id); HL.ix.drop(id);
    if (HL.store.get('accId') === id) HL.store.del('accId');
  },
  fixServer: function (s) {
    s = String(s || '').trim();
    if (!s) return s;
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    s = s.replace(/\/(player_api\.php|get\.php|panel_api\.php).*$/i, '').replace(/\/+$/, '');
    return s;
  },
  /* a pasted get.php link becomes an Xtream account automatically */
  fromLink: function (link) {
    var m = String(link || '').match(/^(https?:\/\/[^\/?#]+)(?:\/[^?#]*)?\/get\.php\?(.*)$/i);
    if (!m) return null;
    var q = {}; m[2].split('&').forEach(function (p) { var kv = p.split('='); q[decodeURIComponent(kv[0] || '')] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); });
    if (!q.username || !q.password) return null;
    return { type: 'xtream', server: m[1], user: q.username, pass: q.password };
  }
};

HL.api = {
  acc: function () { return HL.accounts.current(); },
  base: function (a) { return HL.accounts.fixServer((a || HL.api.acc()).server); },
  q: function (a, action, extra) {
    var u = HL.api.base(a) + '/player_api.php?username=' + encodeURIComponent(a.user) + '&password=' + encodeURIComponent(a.pass);
    if (action) u += '&action=' + action;
    if (extra) for (var k in extra) u += '&' + k + '=' + encodeURIComponent(extra[k]);
    return u;
  },
  call: function (action, extra, a) {
    a = a || HL.api.acc();
    return HL.http(HL.api.q(a, action, extra), { timeout: action ? 45000 : 20000 });
  },
  check: function (a) {
    if (a.type === 'm3u') {
      return HL.http(a.url, { json: false, timeout: 45000 }).then(function (txt) {
        var p = HL.m3u.parse(txt);
        if (!p.length) throw { code: 'empty', msg: 'الرابط ما فيهش قنوات' };
        return { count: p.length };
      });
    }
    return HL.call0(a);
  },
  info: function (a) { return HL.call0(a || HL.api.acc()); },
  path: function (kind, id, ext) {
    var a = HL.api.acc();
    return HL.api.base(a) + '/' + kind + '/' + encodeURIComponent(a.user) + '/' + encodeURIComponent(a.pass) + '/' + id + (ext ? '.' + ext : '');
  },
  liveUrls: function (it) {
    if (it.url) return [it.url];
    var pref = HL.settings().liveFormat === 'ts' ? ['ts', 'm3u8'] : ['m3u8', 'ts'];
    return pref.map(function (e) { return HL.api.path('live', it.id, e); });
  },
  vodUrls: function (it) { return it.url ? [it.url] : [HL.api.path('movie', it.id, it.ext || 'mp4')]; },
  epUrls: function (ep) { return ep.url ? [ep.url] : [HL.api.path('series', ep.id, ep.ext || 'mp4')]; },
  epg: function (it) {
    if (it.url || HL.api.acc().type !== 'xtream') return Promise.resolve([]);
    return HL.api.call('get_short_epg', { stream_id: it.id, limit: 4 }).then(function (r) {
      var L = (r && r.epg_listings) || [];
      return L.map(function (e) {
        return {
          title: HL.b64(e.title), desc: HL.b64(e.description),
          start: e.start_timestamp ? e.start_timestamp * 1000 : Date.parse((e.start || '').replace(' ', 'T')),
          end: e.stop_timestamp ? e.stop_timestamp * 1000 : Date.parse((e.end || e.stop || '').replace(' ', 'T'))
        };
      }).filter(function (e) { return e.end > Date.now(); });
    }).catch(function () { return []; });
  },
  /* the provider gives a YouTube id or a full link; anything else means no trailer */
  trailerId: function (v) {
    v = String(v == null ? '' : v).trim();
    if (/^[\w-]{11}$/.test(v)) return v;
    var m = /(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/v\/)([\w-]{11})(?![\w-])/.exec(v);
    return m ? m[1] : '';
  },
  vodInfo: function (it) {
    if (it.url) return Promise.resolve({ plot: '', cast: '', genre: '', year: '', duration: '', backdrop: it.logo });
    return HL.api.call('get_vod_info', { vod_id: it.id }).then(function (r) {
      var i = (r && r.info) || {}, md = (r && r.movie_data) || {};
      if (md.container_extension) it.ext = md.container_extension;
      var bd = i.backdrop_path; if (bd && bd.length) bd = bd[0]; else bd = i.movie_image || it.logo;
      return {
        plot: i.plot || i.description || '', cast: i.cast || i.actors || '', director: i.director || '', genre: i.genre || '',
        year: (i.releasedate || i.release_date || '').slice(0, 4), duration: i.duration || '', rating: i.rating || it.rating || '',
        backdrop: typeof bd === 'string' ? bd : it.logo, poster: i.movie_image || it.logo,
        trailer: HL.api.trailerId(i.youtube_trailer || i.trailer || md.youtube_trailer || it.trailer),
        tmdb: +(i.tmdb_id || i.tmdb || md.tmdb_id || md.tmdb || 0) || 0, imdb: (/tt\d{6,}/.exec(i.imdb_id || i.imdb || '') || [''])[0], oname: i.o_name || i.name || ''
      };
    });
  },
  seriesInfo: function (it) {
    if (it.episodes) return Promise.resolve(HL.m3u.seriesInfo(it));
    return HL.api.call('get_series_info', { series_id: it.id }).then(function (r) {
      var i = (r && r.info) || {}, eps = (r && r.episodes) || {}, seasons = {};
      var keys = Object.keys(eps).sort(function (a, b) { return (+a) - (+b); });
      keys.forEach(function (s) {
        seasons[s] = (eps[s] || []).map(function (e) {
          var ei = e.info || {};
          return {
            id: e.id, num: +e.episode_num || 0, season: +s, title: e.title || ('الحلقة ' + e.episode_num), ext: e.container_extension || 'mp4',
            img: ei.movie_image || ei.cover_big || '', plot: ei.plot || '', dur: ei.duration || '', secs: +ei.duration_secs || 0
          };
        }).sort(function (a, b) { return a.num - b.num; });
      });
      var bd = i.backdrop_path; if (bd && bd.length) bd = bd[0]; else bd = i.cover || it.logo;
      return {
        name: i.name || it.name, plot: i.plot || '', cast: i.cast || '', genre: i.genre || '', rating: i.rating || it.rating || '',
        year: (i.releaseDate || i.release_date || '').slice(0, 4), backdrop: typeof bd === 'string' ? bd : it.logo, poster: i.cover || it.logo,
        seasons: seasons, order: keys
      };
    });
  }
};

HL.call0 = function (a) {
  return HL.http(HL.api.q(a), { timeout: 20000 }).then(function (r) {
    if (!r || !r.user_info || String(r.user_info.auth) === '0') throw { code: 'auth' };
    return r;
  });
};

/* ---------- M3U ---------- */
HL.m3u = {
  attr: function (line, name) {
    var m = line.match(new RegExp(name + '="([^"]*)"', 'i'));
    return m ? m[1].trim() : '';
  },
  parse: function (txt) {
    var out = [], lines = String(txt || '').split(/\r?\n/), cur = null;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (!l) continue;
      if (l.indexOf('#EXTINF') === 0) {
        var comma = l.lastIndexOf('",');
        var name = comma >= 0 ? l.slice(comma + 2) : l.slice(l.indexOf(',') + 1);
        cur = { name: (name || HL.m3u.attr(l, 'tvg-name')).trim(), logo: HL.m3u.attr(l, 'tvg-logo'), group: HL.m3u.attr(l, 'group-title') || 'عام', epg: HL.m3u.attr(l, 'tvg-id') };
      } else if (l[0] !== '#') {
        if (!cur) cur = { name: l.split('/').pop(), logo: '', group: 'عام', epg: '' };
        cur.url = l; out.push(cur); cur = null;
      }
    }
    return out;
  },
  kindOf: function (e) {
    if (/\/series\//i.test(e.url)) return 'series';
    if (/\/movie\//i.test(e.url) || /\.(mp4|mkv|avi|mov|m4v)(\?|$)/i.test(e.url)) return 'vod';
    return 'live';
  },
  showName: function (n) { return String(n).replace(/\s*[\-|:]?\s*S\d{1,2}\s*E\d{1,3}.*$/i, '').replace(/\s*(الحلقة|حلقة|episode|ep)\s*\d+.*$/i, '').trim() || n; },
  seriesInfo: function (it) {
    var seasons = {};
    it.episodes.forEach(function (e, i) {
      var m = e.name.match(/S(\d{1,2})\s*E(\d{1,3})/i), s = m ? +m[1] : 1, n = m ? +m[2] : i + 1;
      (seasons[s] = seasons[s] || []).push({ id: 'm' + i, num: n, season: s, title: e.name, url: e.url, img: e.logo, plot: '' });
    });
    var order = Object.keys(seasons).sort(function (a, b) { return a - b; });
    order.forEach(function (s) { seasons[s].sort(function (a, b) { return a.num - b.num; }); });
    return { name: it.name, plot: '', backdrop: it.logo, poster: it.logo, seasons: seasons, order: order, rating: '', year: '', genre: '' };
  }
};

/* ---------- data cache for the current account ---------- */
HL.db = {
  data: {}, m3uRaw: null, pending: {},
  reset: function () { HL.db.data = {}; HL.db.m3uRaw = null; HL.db.pending = {}; },
  adult: function (name) { return HL.hasWord(name, HL_CONFIG.adultWords); },
  build: function (kind, cats, items) {
    var hide = HL.settings().hideAdult, hidden = {};
    cats = cats.filter(function (c) { if (hide && HL.db.adult(c.name)) { hidden[c.id] = 1; return false; } return true; });
    items = items.filter(function (it) { return !hidden[it.cat] && !(hide && HL.db.adult(it.name)); });
    var byCat = {}, catName = {};
    cats.forEach(function (c) { byCat[c.id] = []; catName[c.id] = c.name; });
    items.forEach(function (it) {
      if (!byCat[it.cat]) { byCat[it.cat] = []; }
      byCat[it.cat].push(it); it.catName = catName[it.cat] || '';
    });
    cats = cats.filter(function (c) { return byCat[c.id] && byCat[c.id].length; });
    cats.forEach(function (c) { c.count = byCat[c.id].length; });
    var byId = {}; items.forEach(function (it) { byId[it.id] = it; });
    return { kind: kind, cats: cats, items: items, byCat: byCat, byId: byId };
  },
  stamp: function () { var a = HL.api.acc(); return a ? HL.store.get('upd_' + a.id, 0) : 0; },
  mapItem: function (kind, s, i) {
    if (kind === 'live') return { k: 'live', id: s.stream_id, num: +s.num || i + 1, name: String(s.name || '').trim(), logo: s.stream_icon || '', cat: String(s.category_id), epg: s.epg_channel_id || '', archive: +s.tv_archive || 0 };
    if (kind === 'vod') return { k: 'vod', id: s.stream_id, name: String(s.name || '').trim(), logo: s.stream_icon || '', cat: String(s.category_id), rating: s.rating || '', ext: s.container_extension || 'mp4', added: +s.added || 0 };
    return { k: 'series', id: s.series_id, name: String(s.name || '').trim(), logo: s.cover || '', cat: String(s.category_id), rating: s.rating || '', plot: s.plot || '', year: (s.releaseDate || s.release_date || '').slice(0, 4), added: +s.last_modified || 0 };
  },
  mapItems: function (kind, raw) { return (Array.isArray(raw) ? raw : []).map(function (s, i) { return HL.db.mapItem(kind, s, i); }); },
  /* TV + big catalogs: load category names only; each category's movies are fetched when it's opened */
  lazyOn: function (kind) { return HL.tv && (kind === 'vod' || kind === 'series') && (HL.api.acc() || {}).type !== 'm3u'; },
  loadLazy: function (kind) {
    var ca = { vod: 'get_vod_categories', series: 'get_series_categories' }[kind], hide = HL.settings().hideAdult;
    return HL.api.call(ca).then(function (r) {
      var cats = (Array.isArray(r) ? r : []).map(function (c) { return { id: String(c.category_id), name: String(c.category_name || '').trim() }; });
      if (hide) cats = cats.filter(function (c) { return !HL.db.adult(c.name); });
      return { kind: kind, cats: cats, items: [], byCat: {}, byId: {}, lazy: true, loaded: {}, _p: {} };
    });
  },
  loadCat: function (d, catId) {
    if (d.loaded[catId]) return Promise.resolve(d.byCat[catId] || []);
    if (d._p[catId]) return d._p[catId];
    var kind = d.kind, sa = { vod: 'get_vod_streams', series: 'get_series' }[kind], hide = HL.settings().hideAdult;
    var cn = ''; for (var i = 0; i < d.cats.length; i++) if (d.cats[i].id === catId) { cn = d.cats[i].name; break; }
    var p = HL.api.call(sa, { category_id: catId }).then(function (raw) {
      var items = HL.db.mapItems(kind, raw);
      if (hide) items = items.filter(function (it) { return !HL.db.adult(it.name); });
      items.forEach(function (it) { it.catName = cn; if (!d.byId[it.id]) { d.byId[it.id] = it; d.items.push(it); } });
      d.byCat[catId] = items; d.loaded[catId] = true;
      return items;
    });
    d._p[catId] = p; p.then(function () { delete d._p[catId]; }, function () { delete d._p[catId]; });
    return p;
  },
  load: function (kind) {
    if (HL.db.data[kind]) return Promise.resolve(HL.db.data[kind]);
    if (HL.db.pending[kind]) return HL.db.pending[kind];
    var a = HL.api.acc(), key = a.id + ':' + kind;
    if (HL.db.lazyOn(kind)) {
      HL.db.pending[kind] = HL.db.loadLazy(kind).then(function (d) { HL.db.data[kind] = d; delete HL.db.pending[kind]; return d; }, function (e) { delete HL.db.pending[kind]; throw e; });
      return HL.db.pending[kind];
    }
    /* lists are kept on the device: opening the app is quick, the server is asked only on "تحديث" (or the very first time) */
    var p = HL.cache.get(key).then(function (c) {
      if (c && c.cats && c.items) return c;
      return HL.db.fetch(kind).then(function (r) {
        HL.cache.put(key, r); if (!HL.store.get('upd_' + a.id, 0)) HL.store.set('upd_' + a.id, Date.now());
        return r;
      });
    }).then(function (r) { return HL.db.build(kind, r.cats, r.items); });
    HL.db.pending[kind] = p.then(function (d) { HL.db.data[kind] = d; delete HL.db.pending[kind]; return d; }, function (e) { delete HL.db.pending[kind]; throw e; });
    return HL.db.pending[kind];
  },
  /* fetch everything again from the server (the "تحديث" button) */
  refresh: function (step) {
    var a = HL.api.acc(), i = 0, got = {};
    /* on TV, movies & series load per-category on their own, so refresh only pulls the (single) live list and clears the rest to reload fresh */
    var full = (a.type === 'm3u') ? ['live', 'vod', 'series'] : (HL.tv ? ['live'] : ['live', 'vod', 'series']);
    HL.db.m3uRaw = null;
    function next() {
      if (i >= full.length) {
        HL.db.data = {}; HL.db.pending = {}; HL.db.m3uRaw = null;
        full.forEach(function (k) { HL.db.data[k] = HL.db.build(k, got[k].cats, got[k].items); });
        HL.store.set('upd_' + a.id, Date.now()); HL.ix.stale();
        return Promise.resolve();
      }
      var k = full[i++]; if (step) step(k, i, full.length);
      return HL.db.fetch(k).then(function (r) { got[k] = r; return HL.cache.put(a.id + ':' + k, r); }).then(next);
    }
    return next();
  },
  fetch: function (kind) {
    var a = HL.api.acc();
    if (a.type === 'm3u') return HL.db.loadM3u(kind);
    var ca = { live: 'get_live_categories', vod: 'get_vod_categories', series: 'get_series_categories' }[kind];
    var sa = { live: 'get_live_streams', vod: 'get_vod_streams', series: 'get_series' }[kind];
    return Promise.all([HL.api.call(ca), HL.api.call(sa)]).then(function (r) {
      var cats = (Array.isArray(r[0]) ? r[0] : []).map(function (c) { return { id: String(c.category_id), name: String(c.category_name || '').trim() }; });
      return { cats: cats, items: HL.db.mapItems(kind, r[1]) };
    });
  },
  loadM3u: function (kind) {
    var a = HL.api.acc();
    var raw = HL.db.m3uRaw ? Promise.resolve(HL.db.m3uRaw) : HL.http(a.url, { json: false, timeout: 60000 }).then(function (t) { HL.db.m3uRaw = HL.m3u.parse(t); return HL.db.m3uRaw; });
    return raw.then(function (list) {
      var cats = [], seen = {}, items = [], shows = {};
      list.forEach(function (e, i) {
        if (HL.m3u.kindOf(e) !== kind) return;
        if (!seen[e.group]) { seen[e.group] = 1; cats.push({ id: e.group, name: e.group }); }
        if (kind === 'series') {
          var sn = HL.m3u.showName(e.name), key = e.group + '|' + sn;
          if (!shows[key]) { shows[key] = { k: 'series', id: key, name: sn, logo: e.logo, cat: e.group, episodes: [] }; items.push(shows[key]); }
          shows[key].episodes.push(e);
        } else items.push({ k: kind, id: 'm' + i, num: items.length + 1, name: e.name, logo: e.logo, cat: e.group, url: e.url, epg: e.epg });
      });
      return { cats: cats, items: items };
    });
  }
};

/* ---------- lists saved on the device (IndexedDB) ---------- */
HL.cache = {
  open: function () {
    if (HL.cache._p) return HL.cache._p;
    HL.cache._p = new Promise(function (res) {
      var done = false, fin = function (v) { if (!done) { done = true; res(v); } };
      setTimeout(function () { fin(null); }, 4000);
      try {
        var r = indexedDB.open('hl_lists', 1);
        r.onupgradeneeded = function () { try { r.result.createObjectStore('l'); } catch (e) { } };
        r.onsuccess = function () { fin(r.result); };
        r.onerror = function () { fin(null); };
      } catch (e) { fin(null); }
    });
    return HL.cache._p;
  },
  req: function (mode, fn) {
    return HL.cache.open().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) {
        /* some old TV browsers never fire the request callbacks — never let it hang the app */
        var done = false, fin = function (v) { if (!done) { done = true; res(v); } };
        setTimeout(function () { fin(null); }, 5000);
        try {
          var q = fn(db.transaction('l', mode).objectStore('l'));
          q.onsuccess = function () { fin(q.result || null); };
          q.onerror = function () { fin(null); };
        } catch (e) { fin(null); }
      });
    });
  },
  get: function (key) { return HL.cache.req('readonly', function (st) { return st.get(key); }); },
  put: function (key, val) { return HL.cache.req('readwrite', function (st) { return st.put({ t: Date.now(), cats: val.cats, items: val.items }, key); }); },
  drop: function (accId) { ['live', 'vod', 'series'].forEach(function (k) { HL.cache.req('readwrite', function (st) { return st['delete'](accId + ':' + k); }); }); }
};

/* ---------- viewer profiles (up to 5, each with its own favorites and watching list) ---------- */
HL.prof = {
  colors: ['#d9a521', '#e5484d', '#3e8ef7', '#2fb36d', '#9b5de5', '#f28c28'],
  list: function () { var l = HL.store.get('profiles', null); return (l && l.length) ? l : [{ id: 'p1', name: 'أنا', c: 0 }]; },
  save: function (l) { HL.store.set('profiles', l); },
  cur: function () {
    var id = HL.store.get('profile', 'p1'), l = HL.prof.list();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return l[0];
  },
  use: function (id) { HL.store.set('profile', id); },
  sfx: function () { var c = HL.prof.cur(); return c.id === 'p1' ? '' : '_' + c.id; },
  add: function (name, c) {
    var l = HL.prof.list(); if (l.length >= 5) return null;
    var p = { id: 'p' + Date.now().toString(36), name: name, c: c };
    if (l.some(function (x) { return x.s; })) p.s = 'n' + HL.uid(10).toLowerCase();
    l.push(p); HL.prof.save(l); HL.sync.mark(HL.api.acc(), '*', 'prof:' + p.s, Date.now()); return p;
  },
  edit: function (id, name, c) { var l = HL.prof.list(); l.forEach(function (p) { if (p.id === id) { p.name = name; p.c = c; if (p.s) HL.sync.dirtyProf = p.s; } }); HL.prof.save(l); if (HL.sync.dirtyProf) HL.sync.mark(HL.api.acc(), '*', 'prof:' + HL.sync.dirtyProf, Date.now()); HL.sync.dirtyProf = null; },
  remove: function (id) {
    var s = (HL.prof.list().filter(function (p) { return p.id === id; })[0] || {}).s;
    HL.prof.drop(id);
    if (s) HL.sync.mark(HL.api.acc(), '*', 'prof:' + s, Date.now());
  },
  drop: function (id) {
    var l = HL.prof.list().filter(function (p) { return p.id !== id; });
    HL.prof.save(l);
    if (HL.store.get('profile', 'p1') === id) HL.prof.use(l[0].id);
  },
  letter: function (n) { n = (n || '؟').trim(); if (/^ال/.test(n) && n.length > 2) n = n.slice(2); return n.charAt(0) || '؟'; },
  avatar: function (p, cls) {
    var col = HL.prof.colors[p.c || 0] || HL.prof.colors[0];
    return '<span class="pav ' + (cls || '') + '" style="background:' + col + '">' + HL.esc(HL.prof.letter(p.name)) + '</span>';
  }
};

/* ---------- favorites & continue watching (per account) ---------- */
HL.fav = {
  key: function () { var a = HL.api.acc(); return 'fav_' + (a ? a.id : 'x') + HL.prof.sfx(); },
  all: function () { return HL.store.get(HL.fav.key(), []); },
  has: function (it) { var k = it.k + ':' + it.id; return HL.fav.all().some(function (f) { return f.key === k; }); },
  toggle: function (it) {
    var list = HL.fav.all(), k = it.k + ':' + it.id, i;
    for (i = 0; i < list.length; i++) if (list[i].key === k) break;
    var mk = function () { HL.sync.mark(HL.api.acc(), HL.prof.cur(), 'f:' + k, Date.now()); };
    if (i < list.length) { list.splice(i, 1); HL.store.set(HL.fav.key(), list); mk(); return false; }
    list.unshift({ key: k, k: it.k, id: it.id, name: it.name, logo: it.logo, url: it.url || '', ext: it.ext || '', num: it.num || 0, cat: it.cat || '', episodes: it.episodes ? 1 : 0 });
    HL.store.set(HL.fav.key(), list.slice(0, 500)); mk();
    return true;
  }
};
HL.recent = {
  key: function () { var a = HL.api.acc(); return 'recent_' + (a ? a.id : 'x') + HL.prof.sfx(); },
  all: function () { return HL.store.get(HL.recent.key(), []); },
  get: function (key) { var l = HL.recent.all(); for (var i = 0; i < l.length; i++) if (l[i].key === key) return l[i]; return null; },
  put: function (e, sk) {
    sk = sk || HL.recent.key();
    var list = HL.store.get(sk, []).filter(function (x) { return x.key !== e.key && !(e.seriesId && x.seriesId === e.seriesId); });
    e.ts = e.ts || Date.now(); list.unshift(e); HL.store.set(sk, list.slice(0, 60));
    if (e.k !== 'live') { HL.recent.mirror({ sk: sk, e: e }); HL.recent.tell(sk, HL.sync.rk(e)); }
  },
  /* let the other TVs of the home know */
  tell: function (sk, k, t) { var a = HL.api.acc(), p = a && HL.sync.profOf(a, sk, 'recent'); if (p) HL.sync.mark(a, p, k, t); },
  clear: function () {
    var sk = HL.recent.key(), l = HL.store.get(sk, []), n = Date.now(); HL.store.set(sk, []);
    l.forEach(function (e) { if (e.k !== 'live') HL.recent.tell(sk, HL.sync.rk(e), n); });
  },
  remove: function (key, sk) {
    sk = sk || HL.recent.key();
    var was = HL.store.get(sk, []).filter(function (x) { return x.key === key; })[0];
    HL.store.set(sk, HL.store.get(sk, []).filter(function (x) { return x.key !== key; }));
    if (was && was.k !== 'live') HL.recent.tell(sk, HL.sync.rk(was), Date.now());
    var n = HL.store.get('natpend', null); if (n && n.key === key) HL.store.del('natpend');
    if (key.indexOf('live:')) HL.recent.mirror({ sk: sk, gone: key });
  },
  /* where a movie / episode stopped. Called every few seconds while watching, so nothing is lost
     when the TV is switched off or another app (YouTube...) is opened directly */
  progress: function (mode, it, cur, dur, sk, ts) {
    if (!(cur >= 15)) return;
    dur = dur > 0 && isFinite(dur) ? dur : 0;
    var done = dur > 0 && cur > dur * 0.95;
    if (mode === 'vod') {
      if (done) { HL.recent.remove('vod:' + it.id, sk); return; }
      HL.recent.put({ key: 'vod:' + it.id, k: 'vod', id: it.id, name: it.name, logo: it.logo, url: it.url || '', ext: it.ext || '', pos: cur, dur: dur, ts: ts }, sk);
    } else if (mode === 'ep') {
      HL.recent.put({ key: 'ep:' + it.id, k: 'ep', id: it.id, name: it.title, logo: it.img || it.seriesLogo, url: it.url || '', ext: it.ext || '', pos: done ? 0 : cur, dur: dur,
        seriesId: it.seriesId, seriesName: it.seriesName, seriesLogo: it.seriesLogo, season: it.season, num: it.num, done: done, ts: ts }, sk);
    }
  },
  /* TVs write localStorage to the disk late (up to a minute); the last position is also kept in the database, which writes at once */
  mirror: function (m) {
    m.t = Date.now();
    try { HL.cache.req('readwrite', function (st) { return st.put(m, 'lastpos'); }); } catch (e) { }
  },
  restore: function () {
    return HL.cache.get('lastpos').then(function (m) {
      if (!m || !m.sk) return false;
      var l = HL.store.get(m.sk, []), key = m.gone || (m.e && m.e.key), old = null, i;
      for (i = 0; i < l.length; i++) if (l[i].key === key) old = l[i];
      if (m.gone) { if (!old || old.ts > m.t) return false; HL.store.set(m.sk, l.filter(function (x) { return x.key !== key; })); return true; }
      if (!m.e || (old && old.ts >= m.e.ts) || HL.sync.newer(m.sk, m.e, m.e.ts)) return false;
      HL.recent.put(m.e, m.sk); return true;
    })['catch'](function () { return false; });
  },
  llKey: function () { return 'lastLive_' + (HL.api.acc() || {}).id + HL.prof.sfx(); },
  lastLive: function () { return HL.store.get(HL.recent.llKey(), null); }
};
