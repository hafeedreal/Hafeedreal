/* Hafeed Lwila IPTV — settings */
var HL_CONFIG = {
  name: 'HAFEED LWILA',
  version: '3.1.9',
  shopName: 'محل الهزاز',
  shopPhone: '0917777697',
  shopWhatsApp: '218917777697',
  linkPage: 'https://hazzaz-repairs.pages.dev/tv/',
  site: 'https://hafeedtv.pages.dev',
  firebase: {
    apiKey: 'AIzaSyB5_pP7yHO7jCQXVTPBC6-mH0hv5UhcuKI',
    projectId: 'hazzaz-repairs'
  },
  offlineGraceDays: 7,
  quranWords: ['قرآن', 'قران', 'القرآن', 'القران', 'quran', 'koran', 'مصحف', 'تلاوة', 'تلاوات', 'تفسير'],
  wrestlingWords: ['مصارعة', 'wrestling', 'wwe', 'aew', 'raw', 'smackdown', 'nxt', 'ufc', 'mma', 'tna', 'impact wrestling', 'royal rumble', 'wrestlemania', 'roh'],
  adultWords: ['adult', 'xxx', '18+', '+18', 'للكبار', 'porn', 'sexy', 'erotic', 'كبار فقط']
};

;
/* Hafeed Lwila IPTV — core: helpers, storage, network, remote keys, focus navigation, screens */
var HL = window.HL = {};

/* small polyfills for older TV browsers */
(function () {
  var E = Element.prototype;
  if (!E.matches) E.matches = E.webkitMatchesSelector || E.msMatchesSelector;
  if (!E.closest) E.closest = function (sel) { var n = this; while (n && n.nodeType === 1) { if (n.matches(sel)) return n; n = n.parentNode; } return null; };
  if (!E.remove) E.remove = function () { if (this.parentNode) this.parentNode.removeChild(this); };
  if (!Object.assign) Object.assign = function (t) { for (var i = 1; i < arguments.length; i++) { var s = arguments[i]; if (s) for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k)) t[k] = s[k]; } return t; };
})();

/* on TVs switch to a lighter look (no blur, no shadows, no animations) so the remote feels quick */
(function () {
  if (/Web0S|webOS|Tizen|SMART-TV|SmartTV|NetCast|HbbTV|Android|VIDAA|Hisense|HiTV|Opera TV|OMI\//i.test(navigator.userAgent) || /[?&]tv=1/.test(location.search)) document.documentElement.className += ' tv';
})();

/* phones and tablets (touch, not a TV): on-screen back button and tap controls */
(function () {
  var h = document.documentElement;
  if (!/\btv\b/.test(h.className) || /iPhone|iPad|iPod/.test(navigator.userAgent)) {
    if (('ontouchstart' in window) || navigator.maxTouchPoints > 0) h.className += ' touch';
  }
  /* Android phones only: TV boxes and receivers have no touch screen (maxTouchPoints 0) and no "Mobile" in their name */
  var ua = navigator.userAgent;
  if (/Android/.test(ua) && navigator.maxTouchPoints > 0 && /Mobile/.test(ua) && !/\bTV\b|AFT|BRAVIA|AndroidTV|GoogleTV|Box|STB|MiTV/i.test(ua) && Math.min(screen.width, screen.height) < 700) h.className += ' touch';
})();
HL.isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
HL.apk = /Android/.test(navigator.userAgent) && location.protocol === 'file:';
HL.nativePlayer = function () { return HL.apk || !!(HL.isIOS && window.webkit && webkit.messageHandlers && webkit.messageHandlers.hlplay); };

/* older TV browsers have no flex `gap`: switch on the margin fallbacks in app.css */
(function () {
  try {
    var d = document.createElement('div');
    d.style.cssText = 'display:flex;flex-direction:column;gap:1px;position:absolute;visibility:hidden';
    d.appendChild(document.createElement('div')); d.appendChild(document.createElement('div'));
    document.documentElement.appendChild(d);
    if (d.scrollHeight !== 1) document.documentElement.className += ' nogap';
    d.parentNode.removeChild(d);
  } catch (e) { }
})();

HL.$ = function (s, r) { return (r || document).querySelector(s); };
HL.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
HL.esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
HL.el = function (html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };
HL.pad = function (n) { return (n < 10 ? '0' : '') + n; };
HL.fmtTime = function (sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return (h ? h + ':' + HL.pad(m) : m) + ':' + HL.pad(s);
};
HL.fmtDate = function (ms) {
  if (!ms) return '—';
  var d = new Date(ms);
  return d.getFullYear() + '/' + HL.pad(d.getMonth() + 1) + '/' + HL.pad(d.getDate());
};
HL.clock = function () { var d = new Date(); return HL.pad(d.getHours()) + ':' + HL.pad(d.getMinutes()); };
HL.norm = function (s) {
  return String(s || '').toLowerCase()
    .replace(/[أإآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F\u0670]/g, '').replace(/\s+/g, ' ').trim();
};
HL.hasWord = function (text, words) {
  var t = HL.norm(text);
  for (var i = 0; i < words.length; i++) {
    var w = HL.norm(words[i]);
    if (w.length <= 3 && /^[a-z0-9+]+$/.test(w)) {
      if (new RegExp('(^|[^a-z0-9])' + w.replace(/[+]/g, '\\+') + '([^a-z0-9]|$)').test(t)) return true;
    } else if (t.indexOf(w) >= 0) return true;
  }
  return false;
};
HL.debounce = function (fn, ms) {
  var t; return function () { var a = arguments, me = this; clearTimeout(t); t = setTimeout(function () { fn.apply(me, a); }, ms); };
};
HL.uid = function (n) {
  var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  var arr = new Uint8Array(n || 8);
  (window.crypto || window.msCrypto).getRandomValues(arr);
  for (var i = 0; i < arr.length; i++) s += c[arr[i] % c.length];
  return s;
};
HL.b64 = function (s) {
  if (!s) return '';
  try { return decodeURIComponent(escape(atob(s))); } catch (e) { try { return atob(s); } catch (e2) { return s; } }
};

/* ---------- storage ---------- */
HL.store = {
  get: function (k, d) {
    try { var v = localStorage.getItem('hl_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
  },
  set: function (k, v) { try { localStorage.setItem('hl_' + k, JSON.stringify(v)); } catch (e) { } },
  del: function (k) { try { localStorage.removeItem('hl_' + k); } catch (e) { } }
};
HL.settings = function () {
  return Object.assign({ hideAdult: true, liveFormat: 'm3u8', clock24: true }, HL.store.get('settings', {}));
};
HL.saveSetting = function (k, v) { var s = HL.settings(); s[k] = v; HL.store.set('settings', s); };

/* ---------- appearance themes (OLED pure-black + accent colors) ---------- */
HL.themes = [
  { id: 'gold', name: 'ذهبي كلاسيك', cls: '', bg: '#0b0a0e', acc: '#f3b21b' },
  { id: 'oled-gold', name: 'أسود وذهبي', cls: 't-oled', bg: '#000000', acc: '#f3b21b' },
  { id: 'oled-blue', name: 'أسود وأزرق', cls: 't-oled a-blue', bg: '#000000', acc: '#2f6dff' },
  { id: 'oled-red', name: 'أسود وأحمر', cls: 't-oled a-red', bg: '#000000', acc: '#e5484d' },
  { id: 'oled-green', name: 'أسود وأخضر', cls: 't-oled a-green', bg: '#000000', acc: '#11a357' },
  { id: 'oled-purple', name: 'أسود وبنفسجي', cls: 't-oled a-purple', bg: '#000000', acc: '#8b3dff' },
  { id: 'oled-mono', name: 'أسود خالص', cls: 't-oled a-mono', bg: '#000000', acc: '#ffffff' }
];
HL.theme = function () {
  var id = HL.settings().theme || 'gold';
  for (var i = 0; i < HL.themes.length; i++) if (HL.themes[i].id === id) return HL.themes[i];
  return HL.themes[0];
};
HL.applyTheme = function (id) {
  if (id) HL.saveSetting('theme', id);
  var t = HL.theme(), h = document.documentElement;
  h.className = h.className.replace(/\b(t-oled|a-red|a-blue|a-green|a-purple|a-mono)\b/g, '').replace(/\s+/g, ' ').trim();
  if (t.cls) h.className += ' ' + t.cls;
  try { var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.bg; } catch (e) { }
};

/* ---------- network ---------- */
/* inside the iPhone app the requests go through the app itself (no browser limits on other servers) */
HL._net = { n: 0, cb: {} };
HL._netcb = function (id, status, text) {
  var c = HL._net.cb[id]; if (!c) return; delete HL._net.cb[id]; c(status, text);
};
HL.http = function (url, opt) {
  opt = opt || {};
  var nat = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.hlnet;
  if (nat) return new Promise(function (resolve, reject) {
    var id = 'r' + (++HL._net.n), done = false;
    var t = setTimeout(function () { if (!done) { done = true; delete HL._net.cb[id]; reject({ code: 'timeout' }); } }, opt.timeout || 25000);
    HL._net.cb[id] = function (status, text) {
      if (done) return; done = true; clearTimeout(t);
      if (!status) return HL.httpXhr(url, opt).then(resolve, reject);
      if (status >= 200 && status < 300) {
        if (opt.json === false) return resolve(text);
        try { resolve(JSON.parse(text)); } catch (e) { reject({ code: 'parse', status: status, text: text }); }
      } else { var body = null; try { body = JSON.parse(text); } catch (e) { } reject({ code: 'http', status: status, body: body }); }
    };
    nat.postMessage({ id: id, url: url, method: opt.method || 'GET', body: opt.body || '', headers: opt.headers || {}, timeout: (opt.timeout || 25000) / 1000 });
  });
  return HL.httpXhr(url, opt);
};
/* app opened from the site (Hisense VIDAA): the browser blocks plain-http requests from an https page,
   so lists and accounts go through the site's own relay (the videos themselves still play directly) */
HL.relay = function (url) {
  if (location.protocol === 'https:' && /^http:\/\//i.test(url)) return location.origin + '/proxy?u=' + encodeURIComponent(url);
  return url;
};
HL.httpXhr = function (url, opt) {
  url = HL.relay(url);
  return new Promise(function (resolve, reject) {
    var x = new XMLHttpRequest();
    x.open(opt.method || 'GET', url, true);
    x.timeout = opt.timeout || 25000;
    if (opt.headers) for (var h in opt.headers) x.setRequestHeader(h, opt.headers[h]);
    x.onload = function () {
      if (x.status >= 200 && x.status < 300) {
        if (opt.json === false) return resolve(x.responseText);
        try { resolve(JSON.parse(x.responseText)); } catch (e) { reject({ code: 'parse', status: x.status, text: x.responseText }); }
      } else {
        var body = null; try { body = JSON.parse(x.responseText); } catch (e) { }
        reject({ code: 'http', status: x.status, body: body });
      }
    };
    x.onerror = function () { reject({ code: 'net' }); };
    x.ontimeout = function () { reject({ code: 'timeout' }); };
    x.send(opt.body || null);
  });
};

/* ---------- remote keys ---------- */
HL.KEY = {
  37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 29443: 'ok',
  461: 'back', 10009: 'back', 27: 'back', 8: 'back', 166: 'back',
  415: 'play', 19: 'pause', 10252: 'playpause', 179: 'playpause', 32: 'playpause', 413: 'stop', 178: 'stop',
  417: 'ff', 228: 'ff', 412: 'rw', 227: 'rw',
  427: 'chup', 33: 'chup', 428: 'chdown', 34: 'chdown',
  403: 'red', 404: 'green', 405: 'yellow', 406: 'blue', 457: 'info', 10182: 'exit'
};

/* ---------- focus navigation ---------- */
HL.nav = {
  cur: null,
  layer: function () {
    var m = HL.modal.top();
    if (m) return m.el;
    var s = HL.screen.top();
    return s ? s.el : document.body;
  },
  items: function () {
    return HL.$$('.f', HL.nav.layer()).filter(function (e) {
      if (e.disabled || e.classList.contains('off')) return false;
      var r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  },
  focus: function (el, quiet) {
    if (!el) return;
    if (HL.nav.cur && HL.nav.cur !== el) HL.nav.cur.classList.remove('focus');
    HL.nav.cur = el;
    el.classList.add('focus');
    var lp = el.parentElement;
    if (lp && lp._more && el.hasAttribute('data-i')) lp._more(+el.getAttribute('data-i'));
    HL.nav.reveal(el);
    var sc = HL.screen.top(); if (sc && !HL.modal.top()) sc.last = el;
    if (!quiet && el._onfocus) el._onfocus(el);
    if (!quiet && el.getAttribute('data-focus')) {
      var s2 = HL.screen.top(); var fn = s2 && s2[el.getAttribute('data-focus')]; if (fn) fn.call(s2, el);
    }
  },
  first: function () {
    var layer = HL.nav.layer();
    var pref = HL.$('.f.default', layer) || HL.$('.f.active', layer);
    var list = HL.nav.items();
    HL.nav.focus(pref && list.indexOf(pref) >= 0 ? pref : list[0]);
  },
  reveal: function (el) {
    var p = el.parentElement;
    while (p && p !== document.body) {
      if (p.classList.contains('scroller') || p.classList.contains('hscroller')) {
        var er = el.getBoundingClientRect(), pr = p.getBoundingClientRect();
        var m = parseFloat(p.getAttribute('data-margin') || '40');
        if (p.classList.contains('hscroller')) {
          if (er.left < pr.left + m) p.scrollLeft -= (pr.left + m - er.left);
          else if (er.right > pr.right - m) p.scrollLeft += (er.right - pr.right + m);
        } else {
          if (er.top < pr.top + m) p.scrollTop -= (pr.top + m - er.top);
          else if (er.bottom > pr.bottom - m) p.scrollTop += (er.bottom - pr.bottom + m);
        }
      }
      p = p.parentElement;
    }
  },
  /* quick path for lists and grids: pick the neighbour by position in the list, without measuring every item */
  fast: function (cur, dir) {
    var group = cur.getAttribute('data-group'), par = cur.parentElement;
    if (!group || !par) return null;
    var sibs = [], ch = par.children;
    for (var i = 0; i < ch.length; i++) { var e = ch[i]; if (e.classList.contains('f') && e.getAttribute('data-group') === group && !e.disabled) sibs.push(e); }
    var idx = sibs.indexOf(cur), n = sibs.length;
    if (idx < 0 || n < 2) return null;
    var top0 = sibs[0].offsetTop, cols = 1;
    while (cols < n && Math.abs(sibs[cols].offsetTop - top0) < 4) cols++;
    if (cols === 1) {
      if (dir === 'up') return sibs[idx - 1] || null;
      if (dir === 'down') return sibs[idx + 1] || null;
      return null;
    }
    var row = Math.floor(idx / cols), rows = Math.ceil(n / cols);
    if (dir === 'down') { if (row >= rows - 1) return null; return sibs[Math.min(idx + cols, n - 1)]; }
    if (dir === 'up') { return row > 0 ? sibs[idx - cols] : null; }
    var rtl = sibs[1].offsetLeft < sibs[0].offsetLeft;
    var j = (dir === 'left') === rtl ? idx + 1 : idx - 1;
    if (j < 0 || j >= n || Math.floor(j / cols) !== row) return null;
    return sibs[j];
  },
  move: function (dir) {
    var cur = HL.nav.cur;
    if (!cur || !document.body.contains(cur)) { HL.nav.first(); return true; }
    var o = cur.getAttribute('data-' + dir);
    if (o === 'none') return false;
    if (o) { var t = HL.$(o, HL.nav.layer()); if (t) { HL.nav.focus(t); return true; } }
    var q = HL.nav.fast(cur, dir);
    if (q) { HL.nav.focus(q); return true; }
    var list = HL.nav.items();
    if (list.indexOf(cur) < 0) { HL.nav.first(); return true; }
    var r = cur.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var best = null, bestScore = 1e9;
    var group = cur.getAttribute('data-group');
    for (var i = 0; i < list.length; i++) {
      var e = list[i]; if (e === cur) continue;
      var b = e.getBoundingClientRect();
      var ex = b.left + b.width / 2, ey = b.top + b.height / 2;
      var main, side, overlap;
      if (dir === 'left') { if (b.right > r.left + 2 && ex >= cx - 1) continue; main = r.left - b.right; side = Math.abs(ey - cy); overlap = !(b.bottom <= r.top || b.top >= r.bottom); }
      else if (dir === 'right') { if (b.left < r.right - 2 && ex <= cx + 1) continue; main = b.left - r.right; side = Math.abs(ey - cy); overlap = !(b.bottom <= r.top || b.top >= r.bottom); }
      else if (dir === 'up') { if (b.bottom > r.top + 2 && ey >= cy - 1) continue; main = r.top - b.bottom; side = Math.abs(ex - cx); overlap = !(b.right <= r.left || b.left >= r.right); }
      else { if (b.top < r.bottom - 2 && ey <= cy + 1) continue; main = b.top - r.bottom; side = Math.abs(ex - cx); overlap = !(b.right <= r.left || b.left >= r.right); }
      if (main < -2) main = 0;
      var score = main + side * (overlap ? 0.3 : 2.2) + (overlap ? 0 : 400);
      if (group && e.getAttribute('data-group') === group) score -= 60;
      if (score < bestScore) { bestScore = score; best = e; }
    }
    if (best) { HL.nav.focus(best); return true; }
    return false;
  }
};

/* ---------- screens ---------- */
HL.screens = {};
HL.syncBack = function () {
  var on = HL.screen.stack.length > 1 || HL.modal.stack.length > 0, h = document.documentElement;
  if (on !== /\bcanback\b/.test(h.className)) h.className = on ? h.className + ' canback' : h.className.replace(/\s*\bcanback\b/, '');
};
HL.screen = {
  stack: [],
  top: function () { return HL.screen.stack[HL.screen.stack.length - 1]; },
  go: function (name, params, replace) {
    var def = HL.screens[name];
    if (!def) return;
    var top = HL.screen.top();
    if (replace && top) { HL.screen.stack.pop(); top.destroy && top.destroy(); top.el.remove(); }
    else if (top) { top.el.style.display = 'none'; top.hide && top.hide(); }
    var s = Object.create(def);
    s.name = name; s.params = params || {};
    s.el = document.createElement('section');
    s.el.className = 'screen sc-' + name;
    HL.$('#app').appendChild(s.el);
    HL.screen.stack.push(s);
    HL.nav.cur = null;
    s.render();
    if (!HL.nav.cur) HL.nav.first();
    HL.syncBack();
    return s;
  },
  reset: function (name, params) {
    while (HL.screen.stack.length) { var t = HL.screen.stack.pop(); t.destroy && t.destroy(); t.el.remove(); }
    return HL.screen.go(name, params);
  },
  back: function () {
    if (HL.screen.stack.length <= 1) { HL.app.askExit(); return; }
    var t = HL.screen.stack.pop(); t.destroy && t.destroy(); t.el.remove();
    var s = HL.screen.top();
    s.el.style.display = '';
    s.show && s.show();
    HL.nav.cur = null;
    if (s.last && document.body.contains(s.last)) HL.nav.focus(s.last, true); else HL.nav.first();
    HL.syncBack();
  }
};

/* ---------- modals ---------- */
HL.modal = {
  stack: [],
  top: function () { return HL.modal.stack[HL.modal.stack.length - 1]; },
  open: function (html, opt) {
    opt = opt || {};
    var prev = HL.nav.cur;
    var wrap = HL.el('<div class="modal ' + (opt.cls || '') + '"><div class="mbox">' + html + '</div></div>');
    HL.$('#modals').appendChild(wrap);
    var m = { el: wrap, prev: prev, onBack: opt.onBack, onKey: opt.onKey, onClose: opt.onClose };
    HL.modal.stack.push(m);
    HL.nav.cur = null;
    HL.nav.first();
    HL.syncBack();
    return m;
  },
  close: function (m) {
    m = m || HL.modal.top(); if (!m) return;
    var i = HL.modal.stack.indexOf(m); if (i >= 0) HL.modal.stack.splice(i, 1);
    m.el.remove();
    HL.nav.cur = null;
    if (m.prev && document.body.contains(m.prev)) HL.nav.focus(m.prev, true); else HL.nav.first();
    if (m.onClose) m.onClose();
    HL.syncBack();
  },
  confirm: function (title, text, okText, cb, cls) {
    var m = HL.modal.open('<div class="mtitle">' + HL.esc(title) + '</div><div class="mtext">' + HL.esc(text) + '</div>' +
      '<div class="mbtns"><button class="btn gold f default" data-a="ok">' + HL.esc(okText || 'نعم') + '</button><button class="btn f" data-a="no">رجوع</button></div>', { cls: cls });
    m.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      HL.modal.close(m); if (b.getAttribute('data-a') === 'ok') cb();
    });
    return m;
  }
};

/* ---------- toast & loader ---------- */
HL.toast = function (msg, ms) {
  var t = HL.$('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(HL._tt); HL._tt = setTimeout(function () { t.classList.remove('show'); }, ms || 2600);
};
HL.loading = function (el, text) {
  el.innerHTML = '<div class="loading"><div class="spin"></div><div>' + HL.esc(text || 'جاري التحميل…') + '</div></div>';
};
HL.errBox = function (el, text, retry) {
  el.innerHTML = '<div class="empty"><div class="eicon">!</div><div>' + HL.esc(text) + '</div>' + (retry ? '<button class="btn gold f default" data-a="retry">عاود المحاولة</button>' : '') + '</div>';
  if (retry) HL.$('[data-a=retry]', el).addEventListener('click', retry);
};
HL.netMsg = function (e) {
  if (!e) return 'صار خطأ';
  if (e.code === 'timeout') return 'السيرفر ما ردش — تأكد من النت وعاود';
  if (e.code === 'net') return 'ما فيش اتصال بالسيرفر — تأكد من النت ومن رابط السيرفر';
  if (e.code === 'http') return 'السيرفر رد بخطأ (' + e.status + ')';
  if (e.code === 'auth') return 'اسم المستخدم أو كلمة السر غلط، أو الاشتراك منتهي';
  if (e.code === 'parse') return 'السيرفر رجّع بيانات مش مفهومة';
  return e.msg || 'صار خطأ';
};

/* ---------- long lists: render in batches as focus moves down ---------- */
HL.lazy = function (box, items, tpl, step) {
  var n = 0; step = step || 60;
  function more() {
    var end = Math.min(items.length, n + step), html = '';
    for (var i = n; i < end; i++) html += tpl(items[i], i);
    box.insertAdjacentHTML('beforeend', html); n = end;
  }
  box.innerHTML = ''; more();
  box._more = function (i) { if (i > n - Math.ceil(step / 2) && n < items.length) more(); };
  /* finger scrolling on phones: load the next part when close to the end */
  box.onscroll = function () { if (n < items.length && box.scrollTop + box.clientHeight > box.scrollHeight - box.clientHeight) more(); };
  return box;
};

/* ---------- QR ---------- */
HL.qr = function (text, cell) {
  try { var q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: cell || 4, margin: 2, scalable: true }); }
  catch (e) { return ''; }
};

/* ---------- poster image with fallback ---------- */
/* Android app: posters come small and saved on the device (the app shrinks them), so moving between them is light */
HL.imgSrc = function (src) {
  src = String(src);
  if (HL.apk && /^https?:\/\//i.test(src)) return 'https://hlimg.local/i?w=400&u=' + encodeURIComponent(src);
  return src;
};
HL.img = function (src, cls, alt) {
  var ph = HL.esc(String(alt || '').replace(/^[\s\-_.|:()\[\]#*]+/, '').slice(0, 2));
  return '<div class="ph ' + (cls || '') + '"><span>' + ph + '</span>' +
    (src ? '<img src="' + HL.esc(HL.imgSrc(src)) + '" alt="" loading="lazy" decoding="async" onerror="this.parentNode.removeChild(this)">' : '') + '</div>';
};

;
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
    HL.store.del('fav_' + id); HL.store.del('recent_' + id); HL.store.del('upd_' + id); HL.cache.drop(id);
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
  vodInfo: function (it) {
    if (it.url) return Promise.resolve({ plot: '', cast: '', genre: '', year: '', duration: '', backdrop: it.logo });
    return HL.api.call('get_vod_info', { vod_id: it.id }).then(function (r) {
      var i = (r && r.info) || {}, md = (r && r.movie_data) || {};
      if (md.container_extension) it.ext = md.container_extension;
      var bd = i.backdrop_path; if (bd && bd.length) bd = bd[0]; else bd = i.movie_image || it.logo;
      return {
        plot: i.plot || i.description || '', cast: i.cast || i.actors || '', director: i.director || '', genre: i.genre || '',
        year: (i.releasedate || i.release_date || '').slice(0, 4), duration: i.duration || '', rating: i.rating || it.rating || '',
        backdrop: typeof bd === 'string' ? bd : it.logo, poster: i.movie_image || it.logo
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
  load: function (kind) {
    if (HL.db.data[kind]) return Promise.resolve(HL.db.data[kind]);
    if (HL.db.pending[kind]) return HL.db.pending[kind];
    var a = HL.api.acc(), key = a.id + ':' + kind;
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
    var a = HL.api.acc(), kinds = ['live', 'vod', 'series'], i = 0, got = {};
    HL.db.m3uRaw = null;
    function next() {
      if (i >= kinds.length) {
        HL.db.data = {}; HL.db.pending = {}; HL.db.m3uRaw = null;
        kinds.forEach(function (k) { HL.db.data[k] = HL.db.build(k, got[k].cats, got[k].items); });
        HL.store.set('upd_' + a.id, Date.now());
        return Promise.resolve();
      }
      var k = kinds[i++]; if (step) step(k, i, kinds.length);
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
      var raw = Array.isArray(r[1]) ? r[1] : [];
      var items = raw.map(function (s, i) {
        if (kind === 'live') return { k: 'live', id: s.stream_id, num: +s.num || i + 1, name: String(s.name || '').trim(), logo: s.stream_icon || '', cat: String(s.category_id), epg: s.epg_channel_id || '', archive: +s.tv_archive || 0 };
        if (kind === 'vod') return { k: 'vod', id: s.stream_id, name: String(s.name || '').trim(), logo: s.stream_icon || '', cat: String(s.category_id), rating: s.rating || '', ext: s.container_extension || 'mp4', added: +s.added || 0 };
        return { k: 'series', id: s.series_id, name: String(s.name || '').trim(), logo: s.cover || '', cat: String(s.category_id), rating: s.rating || '', plot: s.plot || '', year: (s.releaseDate || s.release_date || '').slice(0, 4), added: +s.last_modified || 0 };
      });
      return { cats: cats, items: items };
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
        try {
          var q = fn(db.transaction('l', mode).objectStore('l'));
          q.onsuccess = function () { res(q.result || null); };
          q.onerror = function () { res(null); };
        } catch (e) { res(null); }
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
    l.push(p); HL.prof.save(l); return p;
  },
  edit: function (id, name, c) { var l = HL.prof.list(); l.forEach(function (p) { if (p.id === id) { p.name = name; p.c = c; } }); HL.prof.save(l); },
  remove: function (id) {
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
    if (i < list.length) { list.splice(i, 1); HL.store.set(HL.fav.key(), list); return false; }
    list.unshift({ key: k, k: it.k, id: it.id, name: it.name, logo: it.logo, url: it.url || '', ext: it.ext || '', num: it.num || 0, cat: it.cat || '', episodes: it.episodes ? 1 : 0 });
    HL.store.set(HL.fav.key(), list.slice(0, 500));
    return true;
  }
};
HL.recent = {
  key: function () { var a = HL.api.acc(); return 'recent_' + (a ? a.id : 'x') + HL.prof.sfx(); },
  all: function () { return HL.store.get(HL.recent.key(), []); },
  get: function (key) { var l = HL.recent.all(); for (var i = 0; i < l.length; i++) if (l[i].key === key) return l[i]; return null; },
  put: function (e) {
    var list = HL.recent.all().filter(function (x) { return x.key !== e.key && !(e.seriesId && x.seriesId === e.seriesId); });
    e.ts = Date.now(); list.unshift(e); HL.store.set(HL.recent.key(), list.slice(0, 60));
  },
  remove: function (key) { HL.store.set(HL.recent.key(), HL.recent.all().filter(function (x) { return x.key !== key; })); },
  llKey: function () { return 'lastLive_' + (HL.api.acc() || {}).id + HL.prof.sfx(); },
  lastLive: function () { return HL.store.get(HL.recent.llKey(), null); }
};

;
/* Hafeed Lwila IPTV — activation with codes made by the shop (Firestore: tvcodes/{CODE}) */
HL.lic = {
  device: function () {
    var d = HL.store.get('device', null);
    if (!d) { d = 'D' + HL.uid(9); HL.store.set('device', d); }
    return d;
  },
  docUrl: function (code, extra) {
    var f = HL_CONFIG.firebase;
    return (HL_CONFIG.firestoreBase || 'https://firestore.googleapis.com/v1') + '/projects/' + f.projectId + '/databases/(default)/documents/tvcodes/' +
      encodeURIComponent(code) + '?key=' + f.apiKey + (extra || '');
  },
  val: function (v) {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return +v.integerValue;
    if ('doubleValue' in v) return +v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('timestampValue' in v) return Date.parse(v.timestampValue);
    if ('mapValue' in v) { var o = {}, f = v.mapValue.fields || {}; for (var k in f) o[k] = HL.lic.val(f[k]); return o; }
    if ('nullValue' in v) return null;
    return null;
  },
  fetch: function (code) {
    return HL.http(HL.lic.docUrl(code), { timeout: 15000 }).then(function (doc) {
      var f = doc.fields || {}, o = {};
      for (var k in f) o[k] = HL.lic.val(f[k]);
      o.devices = o.devices || {};
      return o;
    }, function (e) {
      if (e && e.status === 404) throw { code: 'nocode' };
      if (e && e.status === 403) throw { code: 'nocode' };
      throw e;
    });
  },
  /* returns a promise of {ok, code, exp, note} or throws {code:...} */
  activate: function (code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 6) return Promise.reject({ code: 'nocode' });
    var dev = HL.lic.device();
    return HL.lic.fetch(code).then(function (c) {
      if (c.active === false) throw { code: 'disabled' };
      if (c.exp && c.exp < Date.now()) throw { code: 'expired', exp: c.exp };
      var max = +c.max || 1, devs = Object.keys(c.devices || {});
      if (devs.indexOf(dev) >= 0) return c;
      if (devs.length >= max) throw { code: 'full', max: max };
      var body = { fields: { devices: { mapValue: { fields: {} } } } };
      body.fields.devices.mapValue.fields[dev] = { integerValue: String(Date.now()) };
      return HL.http(HL.lic.docUrl(code, '&updateMask.fieldPaths=' + encodeURIComponent('devices.' + dev) + '&currentDocument.exists=true'),
        { method: 'PATCH', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' }, timeout: 15000 })
        .then(function () { return c; }, function (e) { if (e && e.status === 403) throw { code: 'full', max: max }; throw e; });
    }).then(function (c) {
      var st = { code: code, exp: c.exp || 0, note: c.note || '', checked: Date.now() };
      HL.store.set('lic', st);
      return st;
    });
  },
  /* on start: ok | need (show activation) */
  check: function () {
    var st = HL.store.get('lic', null);
    if (!st || !st.code) return Promise.resolve({ ok: false });
    var dev = HL.lic.device();
    return HL.lic.fetch(st.code).then(function (c) {
      if (c.active === false) return { ok: false, why: 'disabled' };
      if (c.exp && c.exp < Date.now()) return { ok: false, why: 'expired' };
      if (!c.devices || !(dev in c.devices)) return { ok: false, why: 'removed' };
      st.exp = c.exp || 0; st.note = c.note || ''; st.checked = Date.now(); HL.store.set('lic', st);
      return { ok: true, lic: st };
    }, function (e) {
      if (e && e.code === 'nocode') return { ok: false, why: 'nocode' };
      /* no internet: allow a few days offline */
      var grace = HL_CONFIG.offlineGraceDays * 864e5;
      if (st.checked && Date.now() - st.checked < grace && (!st.exp || st.exp > Date.now())) return { ok: true, lic: st, offline: true };
      return { ok: false, why: 'offline' };
    });
  },
  info: function () { return HL.store.get('lic', null); },
  msg: function (e) {
    var c = e && e.code;
    if (c === 'nocode') return 'الكود غلط — تأكد منه وعاود اكتبه';
    if (c === 'disabled') return 'الكود هذا موقوف — كلّم المحل';
    if (c === 'expired') return 'الكود هذا انتهت مدته — جدّد الاشتراك من المحل';
    if (c === 'full') return 'الكود هذا مستعمل في ' + (e.max || 1) + ' جهاز (العدد الكامل) — كلّم المحل';
    if (c === 'removed') return 'الجهاز هذا تشال من الكود — كلّم المحل';
    if (c === 'offline') return 'لازم نت باش نتأكدوا من التفعيل';
    return HL.netMsg(e);
  }
};

/* add an account from the phone: TV shows a QR, phone page writes tvlink/{SID}, TV reads it once and deletes it */
HL.link = {
  sid: null, timer: null, cb: null,
  url: function () { return HL_CONFIG.linkPage + '?s=' + HL.link.sid; },
  docUrl: function () {
    var f = HL_CONFIG.firebase;
    return (HL_CONFIG.firestoreBase || 'https://firestore.googleapis.com/v1') + '/projects/' + f.projectId + '/databases/(default)/documents/tvlink/' + HL.link.sid + '?key=' + f.apiKey;
  },
  start: function (cb) {
    HL.link.stop();
    HL.link.sid = HL.uid(12);
    HL.link.cb = cb; HL.link.started = Date.now();
    HL.link.timer = setInterval(HL.link.poll, 2500);
    return HL.link.url();
  },
  stop: function () { clearInterval(HL.link.timer); HL.link.timer = null; HL.link.cb = null; HL.link.busy = false; },
  poll: function () {
    if (HL.link.busy || !HL.link.timer) return;
    if (Date.now() - HL.link.started > 30 * 60000) { HL.link.stop(); return; }
    HL.link.busy = true;
    var sid = HL.link.sid;
    HL.http(HL.link.docUrl(), { timeout: 10000 }).then(function (doc) {
      if (sid !== HL.link.sid || !HL.link.cb) return;
      var f = doc.fields || {}, o = {};
      for (var k in f) o[k] = HL.lic.val(f[k]);
      HL.http(HL.link.docUrl(), { method: 'DELETE', timeout: 10000 }).then(null, function () { });
      var cb = HL.link.cb; HL.link.stop(); cb(o);
    }, function () { }).then(function () { HL.link.busy = false; });
  }
};

;
/* Hafeed Lwila IPTV — full screen player */
HL.screens.player = {
  render: function () {
    var p = this.params, me = this;
    this.el.innerHTML =
      '<video id="vid" playsinline></video>' +
      '<div class="pbusy"><div class="spin big"></div></div>' +
      '<div class="pmsg"></div>' +
      '<div class="ptop"><div class="pclock"></div></div>' +
      '<div class="pnum"></div>' +
      '<div class="osd"></div>';
    this.v = HL.$('#vid', this.el);
    this.osd = HL.$('.osd', this.el);
    this.busy = HL.$('.pbusy', this.el);
    this.msg = HL.$('.pmsg', this.el);
    this.index = p.index || 0;
    this.list = p.list || [p.item];
    this.bind();
    this.start(p.item, p.resume);
    this.clockT = setInterval(function () { HL.$('.pclock', me.el).textContent = HL.clock(); me.tick(); }, 1000);
    HL.$('.pclock', me.el).textContent = HL.clock();
  },
  bind: function () {
    var v = this.v, me = this;
    /* phones: drag the bar to move forward / back, buttons for 10 seconds, tap to show controls / pause */
    var drag = false;
    function frac(x) { var z = HL.$('.pscrub .pbar', me.osd); if (!z) return null; var r = z.getBoundingClientRect(); return r.width ? Math.max(0, Math.min(1, (x - r.left) / r.width)) : null; }
    function startDrag(x) {
      if (me.mode === 'live' || !v.duration || !isFinite(v.duration)) return false;
      drag = true; clearTimeout(me.osdT); clearTimeout(me.seekT); me.el.classList.add('scrubbing'); moveDrag(x); return true;
    }
    function moveDrag(x) { var f = frac(x); if (f == null) return; me.seekTo = f * v.duration; me.drawProgress(); }
    function endDrag() {
      if (!drag) return; drag = false; me.el.classList.remove('scrubbing');
      try { v.currentTime = Math.max(0, Math.min(v.duration - 1, me.seekTo)); } catch (er) { }
      me.seekTo = null; me.drawProgress();
      clearTimeout(me.osdT); me.osdT = setTimeout(function () { if (!me.v.paused) me.hideOsd(); }, 4000);
    }
    var opt = { passive: false };
    this.el.addEventListener('touchstart', function (e) { if (e.target.closest && e.target.closest('.pscrub') && startDrag(e.touches[0].clientX)) e.preventDefault(); }, opt);
    this.el.addEventListener('touchmove', function (e) { if (drag) { moveDrag(e.touches[0].clientX); e.preventDefault(); } }, opt);
    this.el.addEventListener('touchend', function (e) { if (drag) { endDrag(); e.preventDefault(); } }, opt);
    this.el.addEventListener('touchcancel', function () { endDrag(); });
    this.el.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.pscrub') && startDrag(e.clientX)) e.preventDefault(); });
    this._mm = function (e) { if (drag) moveDrag(e.clientX); };
    this._mu = function () { if (drag) { endDrag(); me.noClick = Date.now(); } };
    document.addEventListener('mousemove', this._mm); document.addEventListener('mouseup', this._mu);
    this.el.addEventListener('click', function (e) {
      if (me.noClick && Date.now() - me.noClick < 400) return;
      var tb = e.target.closest('.tbtn');
      if (tb) {
        var t = tb.getAttribute('data-t');
        if (t === 'pp') me.toggle(); else if (t === 'next') me.onKey('up'); else { me.seek(+t); }
        return;
      }
      if (e.target.closest('.btn') || e.target.closest('.pscrub')) return;
      if (!me.osdOn) { me.showOsd(5000); return; }
      if (me.mode === 'live') me.hideOsd(); else me.toggle();
    });
    v.addEventListener('playing', function () { me.busy.style.display = 'none'; me.msg.style.display = 'none'; me.lastT = Date.now(); me.hadPlay = true; me.tries = 0; });
    v.addEventListener('waiting', function () { me.busy.style.display = ''; });
    v.addEventListener('timeupdate', function () { me.lastT = Date.now(); if (v.currentTime > 1) me.lastPos = v.currentTime; if (me.osdOn) me.drawProgress(); });
    v.addEventListener('error', function () { me.fail(); });
    v.addEventListener('ended', function () { me.ended(); });
    v.addEventListener('loadedmetadata', function () {
      if (me.resumeAt && v.duration && me.resumeAt < v.duration - 20) { try { v.currentTime = me.resumeAt; } catch (e) { } }
      me.resumeAt = 0;
    });
  },
  start: function (item, resume) {
    this.item = item; this.mode = item.k === 'live' ? 'live' : (item.k === 'ep' ? 'ep' : 'vod');
    this.urls = this.mode === 'live' ? HL.api.liveUrls(item) : (this.mode === 'ep' ? HL.api.epUrls(item) : HL.api.vodUrls(item));
    this.ui = 0; this.resumeAt = resume || 0; this.epg = []; this.hadPlay = false; this.tries = 0; this.lastPos = 0; clearTimeout(this.rcT);
    this.busy.style.display = ''; this.msg.style.display = 'none';
    if (this.mode === 'live') {
      HL.store.set(HL.recent.llKey(), { id: item.id, cat: item.cat });
      HL.recent.put({ key: 'live:' + item.id, k: 'live', id: item.id, name: item.name, logo: item.logo, url: item.url || '', num: item.num, cat: item.cat });
      var me = this;
      HL.api.epg(item).then(function (e) { if (me.item === item) { me.epg = e; if (me.osdOn) me.drawOsd(); } });
    }
    /* iPhone can't play MKV/AVI files at all: go straight to the "open in VLC" message */
    var ext = (/\.([a-z0-9]{2,4})(\?|$)/i.exec(this.urls[0] || '') || [])[1] || '';
    this.badExt = (HL.isIOS && !HL.nativePlayer() && this.mode !== 'live' && /^(mkv|avi|flv|wmv|divx|xvid)$/i.test(ext)) ? ext.toUpperCase() : '';
    if (this.badExt) { this.ui = this.urls.length - 1; this.fail(); return; }
    /* Android app: MKV/AVI and other files the web player can't open go to the built-in Android player */
    this.nativeTried = false;
    /* Android and iPhone apps: movies and episodes play in the app's own full player (all file and sound types) */
    if (HL.nativePlayer() && this.mode !== 'live') { this.goNative(); return; }
    this.load();
    this.showOsd(5000);
  },
  load: function () {
    var url = this.urls[this.ui], v = this.v, me = this;
    this.kill();
    this.lastT = Date.now(); this.started = Date.now();
    var isHls = /m3u8/i.test(url);
    var native = v.canPlayType('application/vnd.apple.mpegurl');
    var tv = /Web0S|webOS|Tizen|SMART-TV|SmartTV/i.test(navigator.userAgent);
    if (isHls && window.Hls && Hls.isSupported() && !(tv && native)) {
      var h = this.hls = new Hls({ maxBufferLength: 30, backBufferLength: 30, enableWorker: true, lowLatencyMode: false, startPosition: this.resumeAt || -1 });
      h.on(Hls.Events.ERROR, function (ev, d) {
        if (!d.fatal) return;
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR && !me.recovered) { me.recovered = 1; h.recoverMediaError(); return; }
        me.fail();
      });
      h.loadSource(url); h.attachMedia(v);
      h.on(Hls.Events.MANIFEST_PARSED, function () { v.play().catch(function () { }); });
    } else {
      v.src = url;
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () { });
    }
  },
  kill: function () {
    if (this.hls) { try { this.hls.destroy(); } catch (e) { } this.hls = null; }
    this.recovered = 0;
    try { this.v.removeAttribute('src'); this.v.load(); } catch (e) { }
  },
  /* the net dropped while watching: close the old connection completely, wait a bit, and connect again on our own
     (many subscriptions allow one connection; the server keeps the old one "open" for a while after the net drops) */
  reconnect: function () {
    var me = this;
    if (this.dead) return;
    this.kill();
    this.tries = (this.tries || 0) + 1;
    if (this.tries > 12) { this.hadPlay = false; this.ui = this.urls.length - 1; this.fail(); return; }
    if (this.mode !== 'live' && this.lastPos > 5) this.resumeAt = Math.max(0, this.lastPos - 3);
    var wait = [2, 3, 5, 8, 10, 12, 15, 15, 20, 20, 25, 30][this.tries - 1] || 30;
    var show = function (text, sub) {
      me.busy.style.display = 'none';
      me.msg.innerHTML = '<div class="pm-box"><div class="spin big"></div><div class="pm-t">' + text + '</div>' + (sub ? '<div class="pm-s">' + sub + '</div>' : '') +
        '<div class="mbtns"><button class="btn gold f default" data-a="now">عاود الآن</button><button class="btn f" data-a="back">رجوع</button></div></div>';
      me.msg.style.display = '';
      HL.$('[data-a=now]', me.msg).onclick = function () { clearTimeout(me.rcT); me.go(); };
      HL.$('[data-a=back]', me.msg).onclick = function () { HL.screen.back(); };
      if (!HL.nav.cur || !me.msg.contains(HL.nav.cur)) { HL.nav.cur = null; HL.nav.first(); }
    };
    this.go = function () {
      if (me.dead || HL.screen.top() !== me) return;
      me.msg.style.display = 'none'; me.msg.innerHTML = ''; me.busy.style.display = '';
      me.ui = 0; me.load();
    };
    show('النت ضعف — يعاود يتصل وحده…', 'محاولة ' + this.tries + ' • ما تحتاجش تطفي الشاشة');
    clearTimeout(this.rcT);
    this.rcT = setTimeout(function () {
      /* before connecting again, ask the subscription if the old connection is still counted */
      me.connFree().then(function (free) {
        if (me.dead || HL.screen.top() !== me) return;
        if (free) { me.go(); return; }
        show('السيرفر مازال حاسب الاتصال القديم', 'يتسكّر وحده بعد شوية (عادة أقل من دقيقة) — التطبيق يستنى ويعاود بروحه');
        me.rcT = setTimeout(function () { me.tries--; me.reconnect(); }, 10000);
      });
    }, wait * 1000);
  },
  /* true when the subscription has a free connection (or when we can't tell) */
  connFree: function () {
    var a = HL.api.acc();
    if (!a || a.type === 'm3u') return Promise.resolve(true);
    return HL.api.call('', null, a).then(function (r) {
      var u = r && r.user_info; if (!u) return true;
      var act = +u.active_cons, max = +u.max_connections;
      return !(max > 0 && act >= max);
    }, function () { return true; });
  },
  fail: function () {
    if (this.dead || this.failing) return; this.failing = true;
    var me = this;
    setTimeout(function () { me.failing = false; }, 600);
    if (this.hadPlay) { this.reconnect(); return; }
    if (this.ui < this.urls.length - 1) { this.ui++; this.load(); return; }
    if (HL.nativePlayer() && this.mode !== 'live' && !this.nativeTried) { this.goNative(); return; }
    this.kill();
    this.busy.style.display = 'none';
    if (HL.isIOS && !HL.nativePlayer() && this.mode !== 'live') {
      var u = this.urls[this.urls.length - 1];
      this.msg.innerHTML = '<div class="pm-box"><div class="eicon">!</div><div class="pm-t">' +
        (this.badExt ? 'الفيلم هذا نوعه ' + this.badExt + ' والآيفون ما يشغلوش' : 'الفيلم هذا ما اشتغلش في الآيفون') + '</div>' +
        '<div class="pm-s">شغّله في برنامج VLC أو Infuse (الزوز مجانيين في الآب ستور).</div>' +
        '<div class="mbtns"><button class="btn gold f default" data-a="vlc">شغّله في VLC</button>' +
        (this.badExt ? '' : '<button class="btn f" data-a="retry">عاود</button>') +
        '<button class="btn f" data-a="infuse">شغّله في Infuse</button><button class="btn f" data-a="vlcget">نزّل VLC</button><button class="btn f" data-a="back">رجوع</button></div></div>';
      this.msg.style.display = '';
      HL.$('[data-a=vlc]', this.msg).onclick = function () { location.href = 'vlc-x-callback://x-callback-url/stream?url=' + encodeURIComponent(u); };
      HL.$('[data-a=infuse]', this.msg).onclick = function () { location.href = 'infuse://x-callback-url/play?url=' + encodeURIComponent(u); };
      HL.$('[data-a=vlcget]', this.msg).onclick = function () { location.href = 'https://apps.apple.com/app/id650377962'; };
      var rb = HL.$('[data-a=retry]', this.msg);
      if (rb) rb.onclick = function () { me.ui = 0; me.msg.style.display = 'none'; me.busy.style.display = ''; me.load(); };
      HL.$('[data-a=back]', this.msg).onclick = function () { HL.screen.back(); };
      HL.nav.cur = null; HL.nav.first();
      return;
    }
    if (!this.connChecked) {
      this.connChecked = true;
      this.busy.style.display = '';
      this.connFree().then(function (free) {
        if (me.dead || HL.screen.top() !== me) return;
        if (!free) { me.hadPlay = true; me.tries = 0; me.reconnect(); return; }
        me.fail();
      });
      return;
    }
    this.connChecked = false;
    this.msg.innerHTML = '<div class="pm-box"><div class="eicon">!</div><div class="pm-t">' +
      (this.mode === 'live' ? 'القناة هذي ما تشتغلش الآن' : 'الفيديو هذا ما اشتغلش') + '</div>' +
      '<div class="pm-s">ممكن السيرفر واقف أو الاشتراك وصل لعدد الأجهزة المسموح' + (this.mode === 'live' ? ' — جرّب قناة تانية بالأسهم ▲▼' : '') + '</div>' +
      '<div class="mbtns"><button class="btn gold f default" data-a="retry">عاود</button><button class="btn f" data-a="back">رجوع</button></div></div>';
    this.msg.style.display = '';
    HL.$('[data-a=retry]', this.msg).onclick = function () { me.ui = 0; me.msg.style.display = 'none'; me.busy.style.display = ''; me.load(); };
    HL.$('[data-a=back]', this.msg).onclick = function () { HL.screen.back(); };
    HL.nav.cur = null; HL.nav.first();
  },
  tick: function () {
    /* stream frozen? try again / next format */
    var v = this.v;
    if (this.msg.style.display !== 'none' && this.msg.innerHTML) return;
    if (!v.paused && Date.now() - this.lastT > (this.hadPlay ? 12000 : 20000) && Date.now() - this.started > 15000) { this.started = Date.now(); this.fail(); }
    if ((this.mode === 'vod' || this.mode === 'ep') && v.duration && !v.paused && Date.now() - (this.saved || 0) > 8000) this.save();
    if (this.osdOn && this.mode === 'live') this.drawProgress();
  },
  goNative: function () {
    var me = this, u = this.urls[this.urls.length - 1];
    this.nativeTried = true;
    this.kill();
    /* just a black screen with a spinner while the full player opens; the buttons show only if it didn't open */
    this.busy.style.display = '';
    this.msg.style.display = 'none';
    clearTimeout(this.nativeT);
    this.nativeT = setTimeout(function () {
      if (me.dead || HL.screen.top() !== me) return;
      me.busy.style.display = 'none';
      me.msg.innerHTML = '<div class="pm-box"><div class="pm-t">' + HL.esc(me.item.name || me.item.title || '') + '</div>' +
        '<div class="mbtns"><button class="btn gold f default" data-a="again">' + HL.ico.play + ' شغّل</button><button class="btn f" data-a="back">رجوع</button></div></div>';
      me.msg.style.display = '';
      HL.$('[data-a=again]', me.msg).onclick = function () { me.goNative(); };
      HL.$('[data-a=back]', me.msg).onclick = function () { HL.screen.back(); };
      HL.nav.cur = null; HL.nav.first();
    }, 6000);
    var ms = Math.floor((this.resumeAt || 0) * 1000), t = this.item.name || this.item.title || '';
    if (HL.isIOS) { try { webkit.messageHandlers.hlplay.postMessage({ u: u, p: ms, t: t }); } catch (e) { } return; }
    location.href = 'hl://play?u=' + encodeURIComponent(u) + '&p=' + ms + '&t=' + encodeURIComponent(t);
  },
  save: function (cur, dur) {
    var v = this.v, it = this.item; this.saved = Date.now();
    if (cur === undefined) { cur = v.currentTime; dur = v.duration; }
    if (!dur || !isFinite(dur) || cur < 15) return;
    var done = cur > dur * 0.95;
    if (this.mode === 'vod') {
      if (done) { HL.recent.remove('vod:' + it.id); return; }
      HL.recent.put({ key: 'vod:' + it.id, k: 'vod', id: it.id, name: it.name, logo: it.logo, url: it.url || '', ext: it.ext || '', pos: cur, dur: dur });
    } else if (this.mode === 'ep') {
      HL.recent.put({ key: 'ep:' + it.id, k: 'ep', id: it.id, name: it.title, logo: it.img || it.seriesLogo, url: it.url || '', ext: it.ext || '', pos: done ? 0 : cur, dur: dur,
        seriesId: it.seriesId, seriesName: it.seriesName, seriesLogo: it.seriesLogo, season: it.season, num: it.num, done: done });
    }
  },
  ended: function () {
    if (this.dead || HL.screen.top() !== this) return;
    this.save();
    if (this.mode === 'ep' && this.params.episodes) {
      var eps = this.params.episodes, i = eps.indexOf(this.item);
      if (i >= 0 && i < eps.length - 1) { HL.toast('الحلقة الجاية: ' + eps[i + 1].title); this.start(eps[i + 1]); return; }
    }
    if (this.mode !== 'live') HL.screen.back();
  },
  zap: function (d) {
    if (this.mode !== 'live' || this.list.length < 2) return;
    this.index = (this.index + d + this.list.length) % this.list.length;
    this.msg.style.display = 'none';
    this.start(this.list[this.index]);
  },
  showOsd: function (ms) {
    this.osdOn = true; this.drawOsd(); this.el.classList.add('osd-on');
    clearTimeout(this.osdT);
    var me = this;
    if (ms !== 0) this.osdT = setTimeout(function () { if (!me.v.paused || me.mode === 'live') me.hideOsd(); }, ms || 5000);
  },
  hideOsd: function () { this.osdOn = false; this.el.classList.remove('osd-on'); },
  drawOsd: function () {
    var it = this.item, h = '';
    if (this.mode === 'live') {
      var now = this.epg[0], next = this.epg[1];
      h = '<div class="o-row">' + HL.img(it.logo, 'o-logo', it.name) +
        '<div class="o-main"><div class="o-sub"><b class="chn">' + (it.num || '') + '</b> ' + HL.esc(it.catName || '') + '</div>' +
        '<div class="o-title">' + HL.esc(it.name) + '</div>' +
        (now ? '<div class="o-epg"><span class="lbl">الآن</span> ' + HL.esc(now.title) + ' <span class="tm" dir="ltr">' + this.hm(now.start) + ' – ' + this.hm(now.end) + '</span></div>' +
          '<div class="pbar"><i class="pfill"></i></div>' +
          (next ? '<div class="o-epg nx"><span class="lbl">بعدها</span> ' + HL.esc(next.title) + ' <span class="tm">' + this.hm(next.start) + '</span></div>' : '')
          : '<div class="o-epg muted">بث مباشر</div>') +
        '</div><div class="o-keys"><span>▲▼ تغيير القناة</span><span>OK المعلومات</span>' + (HL.fav.has(it) ? '<span class="gold">★ في المفضلة</span>' : '<span>الزر الأحمر: مفضلة</span>') + '</div></div>';
    } else {
      var title = this.mode === 'ep' ? (it.seriesName || '') : it.name;
      var sub = this.mode === 'ep' ? ('الموسم ' + it.season + ' • الحلقة ' + it.num + (it.title ? ' — ' + it.title : '')) : '';
      h = '<div class="o-row">' + HL.img(this.mode === 'ep' ? (it.seriesLogo || it.img) : it.logo, 'o-poster', title) +
        '<div class="o-main">' + (sub ? '<div class="o-sub">' + HL.esc(sub) + '</div>' : '') +
        '<div class="o-title">' + HL.esc(title) + '</div>' +
        '<div class="o-time"><span class="t-cur">0:00</span><div class="pscrub"><div class="pbar big"><i class="pfill"></i><i class="pbuf"></i></div><i class="pknob"><b class="pbub">0:00</b></i></div><span class="t-dur">0:00</span></div>' +
        '<div class="tctl"><button class="tbtn" data-t="-10">⟲ 10</button><button class="tbtn play" data-t="pp">' + (this.v.paused ? '▶' : '❚❚') + '</button><button class="tbtn" data-t="10">10 ⟳</button>' +
        (this.mode === 'ep' && this.params.episodes ? '<button class="tbtn" data-t="next">الحلقة الجاية ⏭</button>' : '') + '</div>' +
        '<div class="o-keys"><span>OK تشغيل/إيقاف</span><span>◀ ▶ تقديم وترجيع</span>' + (this.mode === 'ep' ? '<span>▲ الحلقة الجاية</span>' : '') + '</div></div>' +
        '<div class="o-state">' + (this.v.paused ? '❚❚' : '') + '</div></div>';
    }
    this.osd.innerHTML = h;
    this.drawProgress();
  },
  hm: function (ms) { var d = new Date(ms); return HL.pad(d.getHours()) + ':' + HL.pad(d.getMinutes()); },
  drawProgress: function () {
    var f = HL.$('.pfill', this.osd); if (!f) return;
    if (this.mode === 'live') {
      var e = this.epg[0]; if (!e) return;
      f.style.width = Math.min(100, Math.max(0, (Date.now() - e.start) / (e.end - e.start) * 100)) + '%';
      return;
    }
    var v = this.v, d = v.duration || 0, c = this.seekTo != null ? this.seekTo : v.currentTime;
    f.style.width = (d ? c / d * 100 : 0) + '%';
    var b = HL.$('.pbuf', this.osd);
    try { if (b && d && v.buffered.length) b.style.width = (v.buffered.end(v.buffered.length - 1) / d * 100) + '%'; } catch (er) { }
    var kn = HL.$('.pknob', this.osd);
    if (kn) { kn.style.left = (d ? Math.min(100, c / d * 100) : 0) + '%'; kn.firstChild.textContent = HL.fmtTime(c); }
    var pb = HL.$('.tbtn.play', this.osd); if (pb) pb.textContent = v.paused ? '▶' : '❚❚';
    HL.$('.t-cur', this.osd).textContent = HL.fmtTime(c);
    HL.$('.t-dur', this.osd).textContent = d && isFinite(d) ? HL.fmtTime(d) : '--:--';
    var st = HL.$('.o-state', this.osd); if (st) st.textContent = v.paused ? '❚❚' : '';
  },
  seek: function (sec) {
    var v = this.v; if (!v.duration || !isFinite(v.duration)) return;
    if (this.seekTo == null) this.seekTo = v.currentTime;
    this.seekTo = Math.max(0, Math.min(v.duration - 3, this.seekTo + sec));
    this.showOsd(4000); this.drawProgress();
    var me = this; clearTimeout(this.seekT);
    this.seekT = setTimeout(function () { try { v.currentTime = me.seekTo; } catch (e) { } me.seekTo = null; }, 700);
  },
  toggle: function () {
    var v = this.v; if (v.paused) { v.play(); this.showOsd(3000); } else { v.pause(); this.save(); this.showOsd(0); }
  },
  digit: function (n) {
    if (this.mode !== 'live') return;
    var me = this; this.numBuf = ((this.numBuf || '') + n).slice(-4);
    var box = HL.$('.pnum', this.el); box.textContent = this.numBuf; box.style.display = 'block';
    clearTimeout(this.numT);
    this.numT = setTimeout(function () {
      box.style.display = 'none'; var want = +me.numBuf; me.numBuf = '';
      for (var i = 0; i < me.list.length; i++) if (+me.list[i].num === want) { me.index = i; me.start(me.list[i]); return; }
      HL.toast('ما فيش قناة رقم ' + want);
    }, 1500);
  },
  onKey: function (a, e) {
    if (this.msg.style.display !== 'none' && this.msg.innerHTML) {
      if (a === 'up' && this.mode === 'live') { this.zap(-1); return true; }
      if (a === 'down' && this.mode === 'live') { this.zap(1); return true; }
      if (a === 'chup') { this.zap(1); return true; }
      if (a === 'chdown') { this.zap(-1); return true; }
      return false;
    }
    var k = e && e.keyCode;
    if (k >= 48 && k <= 57) { this.digit(k - 48); return true; }
    if (this.mode === 'live') {
      if (a === 'up' || a === 'chup') { this.zap(a === 'up' ? -1 : 1); return true; }
      if (a === 'down' || a === 'chdown') { this.zap(a === 'down' ? 1 : -1); return true; }
      if (a === 'ok' || a === 'info' || a === 'left' || a === 'right') { if (this.osdOn && a !== 'left' && a !== 'right') this.hideOsd(); else this.showOsd(6000); return true; }
      if (a === 'red') { HL.toast(HL.fav.toggle(this.item) ? '★ تزادت للمفضلة' : 'تشالت من المفضلة'); this.drawOsd(); return true; }
      if (a === 'playpause' || a === 'pause' || a === 'play') { this.toggle(); return true; }
      return a !== 'back';
    }
    if (a === 'ok' || a === 'playpause') { this.toggle(); return true; }
    if (a === 'play') { this.v.play(); this.showOsd(3000); return true; }
    if (a === 'pause') { this.v.pause(); this.showOsd(0); return true; }
    if (a === 'right') { this.seek(+15); return true; }
    if (a === 'left') { this.seek(-15); return true; }
    if (a === 'ff') { this.seek(+60); return true; }
    if (a === 'rw') { this.seek(-60); return true; }
    if (a === 'down' || a === 'info') { if (this.osdOn) this.hideOsd(); else this.showOsd(5000); return true; }
    if (a === 'up' && this.mode === 'ep' && this.params.episodes) {
      var eps = this.params.episodes, i = eps.indexOf(this.item);
      if (i >= 0 && i < eps.length - 1) { this.save(); HL.toast('الحلقة الجاية'); this.start(eps[i + 1]); }
      else this.showOsd(4000);
      return true;
    }
    if (a === 'up') { this.showOsd(5000); return true; }
    if (a === 'red' && this.mode === 'vod') { HL.toast(HL.fav.toggle(this.item) ? '★ تزاد للمفضلة' : 'تشال من المفضلة'); return true; }
    return a !== 'back';
  },
  destroy: function () {
    if (this.dead) return;
    this.dead = true;
    if (this._mm) { document.removeEventListener('mousemove', this._mm); document.removeEventListener('mouseup', this._mu); }
    if (this.mode !== 'live') this.save();
    clearInterval(this.clockT); clearTimeout(this.osdT); clearTimeout(this.seekT); clearTimeout(this.numT); clearTimeout(this.rcT);
    this.kill();
    if (this.params.onClose) this.params.onClose();
  }
};

/* called by the Android app when its built-in player closes (position and length in milliseconds) */
HL.player = {
  nativeDone: function (pos, dur) {
    var s = HL.screen.top();
    if (!s || s.name !== 'player') return;
    try { s.save(pos / 1000, dur / 1000); } catch (e) { }
    HL.screen.back();
  }
};

;
/* Hafeed Lwila IPTV — screens */
HL.ico = (function () {
  function s(p, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  return {
    live: s('<rect x="2.5" y="6" width="19" height="13" rx="2.5"/><path d="M8 2.5l4 3.5 4-3.5"/><circle cx="12" cy="12.5" r="2.2"/>'),
    movie: s('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>'),
    series: s('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M6 4h12M9 1.8h6"/><path d="M10 10.5v6l5-3z"/>'),
    fav: s('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
    recent: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    quran: s('<path d="M4 5.5c2.5-1 5.2-1 8 1 2.8-2 5.5-2 8-1V19c-2.5-1-5.2-1-8 1-2.8-2-5.5-2-8-1z"/><path d="M12 6.5V20"/>'),
    wrestling: s('<path d="M3 9.5h18v5H3z"/><circle cx="12" cy="12" r="3.6"/><path d="M5.5 9.5V8M18.5 9.5V8M5.5 14.5V16M18.5 14.5V16"/>'),
    search: s('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    settings: s('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    user: s('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'),
    plus: s('<path d="M12 5v14M5 12h14"/>', 2.4),
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
    restart: s('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>'),
    trash: s('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    edit: s('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    key: s('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>'),
    info: s('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>'),
    wa: s('<path d="M4 20l1.3-4A8.5 8.5 0 1 1 8.6 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .8a4 4 0 0 1-2.1-2.1l.8-1-1-2z"/>'),
    sort: s('<path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3"/>'),
    phone: s('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18h2"/>'),
    check: s('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.4),
    refresh: s('<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20v-4h-4"/>')
  };
})();

HL.ui = {
  top: function (title, right) {
    var a = HL.api.acc && HL.accounts.current();
    return '<header class="top"><div class="brand"><img src="img/icon80.png" alt=""><div><b>HAFEED LWILA</b><small>' + HL.esc(title || 'IPTV PLAYER') + '</small></div></div>' +
      '<div class="tright">' + (right || '') + (a ? '<div class="chip acc">' + HL.ico.user + '<span>' + HL.esc(a.name) + '</span></div>' : '') +
      '<div class="clk">' + HL.clock() + '</div></div></header>';
  },
  cats: function (cats, extra) {
    var h = '';
    (extra || []).forEach(function (c) { h += '<button class="cat f' + (c.cls ? ' ' + c.cls : '') + '" data-cat="' + HL.esc(c.id) + '" data-group="cats"><span class="cn">' + c.name + '</span><span class="cc">' + (c.count == null ? '' : c.count) + '</span></button>'; });
    cats.forEach(function (c) { h += '<button class="cat f" data-cat="' + HL.esc(c.id) + '" data-group="cats"><span class="cn">' + HL.esc(c.name) + '</span><span class="cc">' + c.count + '</span></button>'; });
    return h;
  },
  poster: function (it, i, extra) {
    return '<button class="poster f" data-i="' + i + '" data-group="grid">' + HL.img(it.logo, 'pimg', it.name) +
      (it.rating && +it.rating > 0 ? '<span class="rate">★ ' + (+it.rating).toFixed(1).replace('.0', '') + '</span>' : '') +
      (HL.fav.has(it) ? '<span class="pfav">' + HL.ico.fav + '</span>' : '') + (extra || '') +
      '<span class="pname">' + HL.esc(it.name) + '</span></button>';
  },
  chRow: function (it, i) {
    return '<button class="ch f" data-i="' + i + '" data-group="chs" data-focus="chFocus"><span class="num">' + (it.num || i + 1) + '</span>' + HL.img(it.logo, 'clogo', it.name) +
      '<span class="cname">' + HL.esc(it.name) + '</span>' + (HL.fav.has(it) ? '<span class="cfav">' + HL.ico.fav + '</span>' : '') + '</button>';
  },
  sorted: function (items, mode) {
    if (mode === 'new') return items.slice().sort(function (a, b) { return (b.added || 0) - (a.added || 0); });
    if (mode === 'az') return items.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
    if (mode === 'rate') return items.slice().sort(function (a, b) { return (+b.rating || 0) - (+a.rating || 0); });
    return items;
  },
  sortName: { def: 'ترتيب السيرفر', 'new': 'الأحدث', az: 'أ — ي', rate: 'الأعلى تقييماً' }
};

/* search box (window with a text field) used inside the lists */
HL.ui.ask = function (title, ph, cb) {
  var m = HL.modal.open('<div class="mtitle">' + HL.ico.search + ' ' + title + '</div>' +
    '<div class="form pform"><input class="in f" id="ask-q" placeholder="' + HL.esc(ph) + '"></div>' +
    '<div class="mbtns"><button class="btn gold big f default" data-s>' + HL.ico.search + ' دوّر</button><button class="btn big f" data-x>رجوع</button></div>');
  var go = function () { var q = HL.$('#ask-q', m.el).value.trim(); if (!q) return; HL.modal.close(m); cb(q); };
  HL.$('[data-s]', m.el).onclick = go;
  HL.$('[data-x]', m.el).onclick = function () { HL.modal.close(m); };
  HL.$('#ask-q', m.el).onkeydown = function (e) { if (e.keyCode === 13) { e.preventDefault(); go(); } };
  setTimeout(function () { var i = HL.$('#ask-q', m.el); if (i) { HL.nav.focus(i, true); } }, 50);
};
HL.ui.find = function (items, q) {
  var t = HL.norm(q), r = [];
  for (var i = 0; i < items.length; i++) if (HL.norm(items[i].name).indexOf(t) >= 0) r.push(items[i]);
  return r;
};

/* open anything (live/vod/series/ep entry) */
HL.open = function (it, list, index) {
  if (it.k === 'live') return HL.screen.go('player', { item: it, list: list || [it], index: index || 0 });
  if (it.k === 'vod') return HL.screen.go('movie', { item: it });
  if (it.k === 'series') return HL.screen.go('series', { item: it });
};

/* ================= activation ================= */
HL.screens.activate = {
  render: function () {
    var dev = HL.lic.device(), why = this.params.why;
    var wa = 'https://wa.me/' + HL_CONFIG.shopWhatsApp + '?text=' + encodeURIComponent('السلام عليكم، نبي كود تفعيل لتطبيق HAFEED LWILA IPTV — رقم الجهاز: ' + dev);
    this.el.innerHTML =
      '<div class="act">' +
      '<div class="act-card">' +
      '<img class="act-logo" src="img/logo.png" alt="">' +
      '<h1>تفعيل التطبيق</h1>' +
      '<p class="muted">اكتب كود التفعيل اللي خذيته من ' + HL_CONFIG.shopName + '</p>' +
      '<input class="codein f default" id="code" maxlength="14" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX" value="' + HL.esc((HL.lic.info() || {}).code || '') + '">' +
      '<div class="err" id="aerr">' + (why ? HL.esc(HL.lic.msg({ code: why })) : '') + '</div>' +
      '<button class="btn gold big f" id="go">' + HL.ico.key + ' تفعيل</button>' +
      '<div class="devid">رقم الجهاز: <b dir="ltr">' + dev + '</b></div>' +
      '</div>' +
      '<div class="act-side">' +
      '<div class="qr">' + HL.qr(wa, 5) + '</div>' +
      '<div class="ttl">ما عندكش كود؟</div>' +
      '<p>امسح الكود بالتلفون وابعت رسالة واتساب للمحل، وتوصلك كود التفعيل.</p>' +
      '<div class="shop">' + HL.ico.wa + '<span dir="ltr">' + HL_CONFIG.shopPhone + '</span></div>' +
      '<div class="shopn">' + HL_CONFIG.shopName + '</div>' +
      '</div></div>';
    var me = this;
    HL.$('#go', this.el).onclick = function () { me.go(); };
    HL.$('#code', this.el).addEventListener('keydown', function (e) { if (e.keyCode === 13) { e.preventDefault(); e.stopPropagation(); this.blur(); me.go(); } });
  },
  go: function () {
    var me = this, inp = HL.$('#code', this.el), err = HL.$('#aerr', this.el), btn = HL.$('#go', this.el);
    if (this.busy) return;
    this.busy = true; err.textContent = ''; btn.classList.add('wait'); btn.lastChild.textContent = ' جاري التفعيل…';
    HL.lic.activate(inp.value).then(function (st) {
      HL.toast('تم التفعيل ✓' + (st.exp ? ' — صالح لين ' + HL.fmtDate(st.exp) : ''));
      HL.app.afterLicense();
    }, function (e) {
      err.textContent = HL.lic.msg(e);
    }).then(function () { me.busy = false; btn.classList.remove('wait'); btn.lastChild.textContent = ' تفعيل'; });
  }
};

/* ================= add / edit account ================= */
HL.screens.addacc = {
  render: function () {
    var a = this.params.acc || {}, type = a.type || 'xtream';
    this.type = type;
    this.el.innerHTML = HL.ui.top(a.id ? 'تعديل الحساب' : 'إضافة حساب') +
      '<div class="form-wrap">' +
      '<div class="act-side link-side">' +
      '<div class="ttl">' + HL.ico.phone + ' من التليفون أسهل</div>' +
      '<div class="qr" id="lqr"></div>' +
      '<p>امسح الكود بكاميرا التليفون، والصق رابط M3U ولا بيانات الاشتراك، واضغط <b>ابعت للتلفزة</b>.</p>' +
      '<div class="lstat" id="lstat"><i class="dot"></i> مستني التليفون…</div>' +
      '</div>' +
      '<div class="form">' +
      '<div class="tabs"><button class="tab f ' + (type === 'xtream' ? 'active' : '') + '" data-t="xtream">Xtream Codes</button><button class="tab f ' + (type === 'm3u' ? 'active' : '') + '" data-t="m3u">رابط M3U</button></div>' +
      '<label>اسم الحساب<input class="in f" id="f-name" value="' + HL.esc(a.name || '') + '" placeholder="مثلاً: اشتراك الحوش"></label>' +
      '<div class="xt"><label>رابط السيرفر<input class="in f" id="f-server" dir="ltr" value="' + HL.esc(a.server || '') + '" placeholder="http://server.com:8080"></label>' +
      '<div class="two"><label>اسم المستخدم<input class="in f" id="f-user" dir="ltr" value="' + HL.esc(a.user || '') + '"></label>' +
      '<label>كلمة السر<input class="in f" id="f-pass" dir="ltr" value="' + HL.esc(a.pass || '') + '"></label></div></div>' +
      '<div class="mu"><label>رابط القائمة M3U<input class="in f" id="f-url" dir="ltr" value="' + HL.esc(a.url || '') + '" placeholder="http://.../get.php?username=...&password=...&type=m3u"></label></div>' +
      '<div class="err" id="ferr"></div>' +
      '<div class="mbtns"><button class="btn gold big f" id="save">دخول</button>' + (HL.accounts.list().length ? '<button class="btn big f" id="cancel">رجوع</button>' : '') + '</div>' +
      '<p class="hint">تقدر تحط رابط get.php كامل في خانة السيرفر، والتطبيق يفهمه بروحه.</p>' +
      '</div>' +
      '</div>';
    var me = this;
    this.setType(type);
    HL.$$('.tab', this.el).forEach(function (t) { t.onclick = function () { me.setType(t.getAttribute('data-t')); }; });
    HL.$('#save', this.el).onclick = function () { me.save(); };
    var c = HL.$('#cancel', this.el); if (c) c.onclick = function () { HL.screen.back(); };
    this.startLink();
  },
  startLink: function () {
    var me = this;
    var url = HL.link.start(function (d) { me.fromPhone(d); });
    HL.$('#lqr', this.el).innerHTML = HL.qr(url, 5);
  },
  fromPhone: function (d) {
    var st = HL.$('#lstat', this.el);
    if (!st) return;
    st.className = 'lstat ok'; st.innerHTML = HL.ico.check + ' وصل من التليفون — جاري الدخول…';
    if (d.name) HL.$('#f-name', this.el).value = d.name;
    if (d.kind === 'm3u') { this.setType('m3u'); HL.$('#f-url', this.el).value = d.url || ''; }
    else { this.setType('xtream'); HL.$('#f-server', this.el).value = d.server || ''; HL.$('#f-user', this.el).value = d.user || ''; HL.$('#f-pass', this.el).value = d.pass || ''; }
    this.save();
  },
  destroy: function () { HL.link.stop(); },
  setType: function (t) {
    this.type = t;
    HL.$$('.tab', this.el).forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-t') === t); });
    HL.$('.xt', this.el).style.display = t === 'xtream' ? '' : 'none';
    HL.$('.mu', this.el).style.display = t === 'm3u' ? '' : 'none';
  },
  save: function () {
    var me = this, old = this.params.acc || {}, v = function (id) { return HL.$(id, me.el).value.trim(); };
    var a = { id: old.id || HL.uid(8), name: v('#f-name'), type: this.type, added: old.added || Date.now() };
    if (this.type === 'xtream') {
      var link = HL.accounts.fromLink(v('#f-server'));
      if (link) { a.server = link.server; a.user = link.user; a.pass = link.pass; }
      else { a.server = HL.accounts.fixServer(v('#f-server')); a.user = v('#f-user'); a.pass = v('#f-pass'); }
      if (!a.server || !a.user || !a.pass) { HL.$('#ferr', this.el).textContent = 'كمّل رابط السيرفر واسم المستخدم وكلمة السر'; return; }
      if (!a.name) a.name = a.user;
    } else {
      a.url = v('#f-url');
      var l2 = HL.accounts.fromLink(a.url);
      if (l2) { a.type = 'xtream'; a.server = l2.server; a.user = l2.user; a.pass = l2.pass; delete a.url; }
      else if (!/^https?:\/\//i.test(a.url)) { HL.$('#ferr', this.el).textContent = 'حط رابط M3U صحيح يبدا بـ http'; return; }
      if (!a.name) a.name = 'قائمة M3U';
    }
    var btn = HL.$('#save', this.el); btn.classList.add('wait'); btn.textContent = 'جاري الدخول…';
    HL.$('#ferr', this.el).textContent = '';
    HL.api.check(a).then(function () {
      HL.accounts.upsert(a); HL.accounts.use(a);
      HL.toast('تم الدخول ✓');
      HL.screen.reset('home');
    }, function (e) {
      HL.$('#ferr', me.el).textContent = HL.netMsg(e);
      btn.classList.remove('wait'); btn.textContent = 'دخول';
      var st = HL.$('#lstat', me.el);
      if (st && !HL.link.timer) { me.startLink(); st.className = 'lstat'; st.innerHTML = '<i class="dot"></i> صلّح البيانات وعاود ابعت من التليفون (امسح الكود الجديد)'; }
    });
  }
};

/* ================= accounts list ================= */
HL.screens.accounts = {
  render: function () {
    var list = HL.accounts.list(), cur = HL.accounts.current() || {};
    var h = HL.ui.top('الحسابات') + '<div class="page"><h2 class="ptitle">' + HL.ico.user + ' الحسابات</h2><div class="acclist scroller">';
    list.forEach(function (a) {
      var host = a.type === 'm3u' ? (a.url || '').replace(/^https?:\/\//, '').split('/')[0] : (a.server || '').replace(/^https?:\/\//, '');
      h += '<div class="accrow' + (a.id === cur.id ? ' cur' : '') + '"><div class="accmain"><b>' + HL.esc(a.name) + '</b><small dir="ltr">' + HL.esc(host) + (a.user ? ' • ' + HL.esc(a.user) : '') + '</small>' +
        '<span class="tag">' + (a.type === 'm3u' ? 'M3U' : 'Xtream') + '</span>' + (a.id === cur.id ? '<span class="tag gold">الحالي</span>' : '') + '</div>' +
        '<div class="accbtns"><button class="btn gold f' + (a.id === cur.id ? ' default' : '') + '" data-a="use" data-id="' + a.id + '">' + HL.ico.play + ' فتح</button>' +
        '<button class="btn f" data-a="edit" data-id="' + a.id + '">' + HL.ico.edit + ' تعديل</button>' +
        '<button class="btn danger f" data-a="del" data-id="' + a.id + '">' + HL.ico.trash + '</button></div></div>';
    });
    h += '<button class="addrow f' + (list.length ? '' : ' default') + '" data-a="add">' + HL.ico.plus + ' إضافة حساب جديد</button></div></div>';
    this.el.innerHTML = h;
    var me = this;
    this.el.onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var id = b.getAttribute('data-id'), acc = HL.accounts.list().filter(function (x) { return x.id === id; })[0];
      var act = b.getAttribute('data-a');
      if (act === 'add') HL.screen.go('addacc', {});
      if (act === 'edit') HL.screen.go('addacc', { acc: acc });
      if (act === 'use') { HL.accounts.use(acc); HL.screen.reset('home'); }
      if (act === 'del') HL.modal.confirm('حذف الحساب', 'متأكد تبي تحذف «' + acc.name + '»؟ المفضلة متاعه تنحذف معاه.', 'حذف', function () {
        HL.accounts.remove(id);
        if (!HL.accounts.list().length) HL.screen.reset('addacc', {}); else me.render(), HL.nav.first();
      });
    };
  },
  show: function () { this.render(); }
};

/* ================= home ================= */
HL.screens.home = {
  render: function () {
    var lic = HL.lic.info() || {}, left = lic.exp ? Math.ceil((lic.exp - Date.now()) / 864e5) : 0;
    var licChip = lic.exp ? '<div class="chip ' + (left <= 7 ? 'warn' : '') + '">' + HL.ico.key + '<span>' + (left > 3650 ? 'تفعيل دائم' : 'باقي ' + left + ' يوم') + '</span></div>' : '<div class="chip">' + HL.ico.key + '<span>تفعيل دائم</span></div>';
    var t = function (id, ico, name, sub, cls) {
      return '<button class="tile f ' + (cls || '') + '" data-go="' + id + '"><span class="ti">' + ico + '</span><span class="tn">' + name + '</span>' + (sub ? '<span class="ts">' + sub + '</span>' : '') + '</button>';
    };
    var pr = HL.prof.cur();
    var topBtns = '<button class="chip f acc tbtn-upd" data-a="upd">' + HL.ico.refresh + '<span>تحديث</span></button>' +
      '<button class="chip f acc tbtn-prof" data-a="prof">' + HL.prof.avatar(pr, 'sm') + '<span>' + HL.esc(pr.name) + '</span></button>';
    this.el.innerHTML = HL.ui.top('IPTV PLAYER', topBtns + licChip) +
      '<div class="home scroller" data-margin="80">' +
      '<div class="hero-tiles">' +
      t('live', HL.ico.live, 'بث مباشر', 'كل القنوات', 'big t-live default') +
      t('vod', HL.ico.movie, 'أفلام', 'أحدث الأفلام', 'big t-vod') +
      t('series', HL.ico.series, 'مسلسلات', 'المواسم والحلقات', 'big t-series') +
      '</div>' +
      '<div class="small-tiles">' +
      t('favs', HL.ico.fav, 'المفضلة') + t('recent', HL.ico.recent, 'كمّل المشاهدة') +
      t('quran', HL.ico.quran, 'القرآن الكريم') + t('wrestling', HL.ico.wrestling, 'المصارعة') +
      t('search', HL.ico.search, 'البحث') + t('settings', HL.ico.settings, 'الإعدادات') +
      '</div>' +
      '<div class="rowbox" id="cont"></div>' +
      '<footer class="hfoot"><img src="img/icon80.png" alt=""><span>' + HL_CONFIG.shopName + ' — للتفعيل والاشتراكات</span><b dir="ltr">' + HL_CONFIG.shopPhone + '</b></footer>' +
      '</div>';
    var me = this;
    this.el.onclick = function (e) {
      var b = e.target.closest('[data-go]'); if (b) return me.go(b.getAttribute('data-go'));
      var t = e.target.closest('[data-a]');
      if (t && t.getAttribute('data-a') === 'upd') return HL.app.refresh();
      if (t && t.getAttribute('data-a') === 'prof') return HL.screen.go('profiles', {});
      var r = e.target.closest('[data-r]'); if (r) HL.recent.ask(HL.recent.get(r.getAttribute('data-r')), function () { me.cont(); HL.nav.cur = null; HL.nav.first(); });
    };
    this.cont();
    HL.db.load('live').catch(function () { });
  },
  cont: function () {
    var list = HL.recent.all().filter(function (r) { return r.k !== 'live'; }).slice(0, 12), box = HL.$('#cont', this.el);
    if (!list.length) { box.innerHTML = ''; return; }
    var h = '<h3 class="rowt">' + HL.ico.recent + ' كمّل المشاهدة</h3><div class="hrow hscroller">';
    list.forEach(function (r) {
      var pct = r.dur ? Math.min(100, r.pos / r.dur * 100) : 0;
      h += '<button class="poster wide f" data-r="' + HL.esc(r.key) + '" data-group="cont">' + HL.img(r.k === 'ep' ? (r.seriesLogo || r.logo) : r.logo, 'pimg' + (r.k === 'live' ? ' logo' : ''), r.name) +
        '<span class="pname">' + HL.esc(r.k === 'ep' ? r.seriesName + ' • م' + r.season + ' ح' + r.num : r.name) + '</span><span class="prog"><i style="width:' + pct + '%"></i></span></button>';
    });
    box.innerHTML = h + '</div>';
  },
  show: function () { this.cont(); },
  go: function (id) {
    if (id === 'live') HL.screen.go('live', {});
    else if (id === 'vod' || id === 'series') HL.screen.go('grid', { kind: id });
    else if (id === 'favs') HL.screen.go('favs', {});
    else if (id === 'recent') HL.screen.go('recent', {});
    else if (id === 'quran') HL.screen.go('collection', { title: 'القرآن الكريم', ico: 'quran', words: HL_CONFIG.quranWords });
    else if (id === 'wrestling') HL.screen.go('collection', { title: 'المصارعة', ico: 'wrestling', words: HL_CONFIG.wrestlingWords });
    else if (id === 'search') HL.screen.go('search', {});
    else if (id === 'settings') HL.screen.go('settings', {});
  }
};

/* ================= live ================= */
HL.screens.live = {
  render: function () {
    this.el.innerHTML = HL.ui.top(this.params.title || 'بث مباشر') + '<div class="body"></div>';
    this.body = HL.$('.body', this.el);
    this.load();
  },
  load: function () {
    var me = this;
    HL.loading(this.body, 'جاري تحميل القنوات…');
    HL.db.load('live').then(function (d) { me.d = d; me.draw(); }, function (e) { HL.errBox(me.body, HL.netMsg(e), function () { me.load(); }); HL.nav.first(); });
  },
  draw: function () {
    var d = this.d, me = this, favs = HL.fav.all().filter(function (f) { return f.k === 'live'; });
    var recentLive = HL.recent.all().filter(function (r) { return r.k === 'live'; });
    var extra = [{ id: '?', name: HL.ico.search + ' بحث في القنوات', count: '', cls: 'findc' }, { id: '*', name: 'كل القنوات', count: d.items.length }];
    if (favs.length) extra.push({ id: 'fav', name: '★ المفضلة', count: favs.length, cls: 'goldc' });
    if (recentLive.length) extra.push({ id: 'rec', name: 'آخر القنوات', count: Math.min(recentLive.length, 30) });
    this.body.innerHTML = '<div class="live3"><div class="col cats scroller">' + HL.ui.cats(d.cats, extra) + '</div>' +
      '<div class="col chs"><div class="colhead"><span class="ctitle"></span><span class="ccount"></span></div><div class="chlist scroller"></div></div>' +
      '<div class="col prev"><div class="pv"></div></div></div>';
    this.catsEl = HL.$('.cats', this.body); this.chl = HL.$('.chlist', this.body); this.pv = HL.$('.pv', this.body);
    HL.$$('.cat', this.catsEl).forEach(function (c) {
      if (c.getAttribute('data-cat') === '?') {
        c.onclick = function () {
          HL.ui.ask('بحث في القنوات', 'اكتب اسم القناة أو جزء منه', function (q) {
            me.found = HL.ui.find(me.d.items, q); me.curCat = null; me.showCat('?' + q, c);
            HL.$('.ctitle', me.body).textContent = 'نتائج: ' + q;
            var f = HL.$('.ch', me.chl); HL.nav.focus(f || c);
            if (!me.found.length) HL.toast('ما لقيناش قناة باسم «' + q + '»');
          });
        };
        return;
      }
      c._onfocus = function () { clearTimeout(me.catT); me.catT = setTimeout(function () { me.showCat(c.getAttribute('data-cat'), c); }, 250); };
      c.onclick = function () { me.showCat(c.getAttribute('data-cat'), c); var f = HL.$('.ch', me.chl); if (f) HL.nav.focus(f); };
    });
    var last = HL.recent.lastLive(), startCat = this.params.cat || (last && d.byCat[last.cat] ? last.cat : (d.cats[0] ? d.cats[0].id : '*'));
    var cel = HL.$('.cat[data-cat="' + startCat.replace(/"/g, '\\"') + '"]', this.catsEl) || HL.$('.cat[data-cat="*"]', this.catsEl);
    this.showCat(cel.getAttribute('data-cat'), cel);
    HL.nav.focus(cel, true);
    if (last) {
      var idx = -1; this.list.forEach(function (x, i) { if (x.id === last.id) idx = i; });
      if (idx >= 0) { while (this.chl._more && HL.$$('.ch', this.chl).length <= idx) { var n0 = HL.$$('.ch', this.chl).length; this.chl._more(n0); if (HL.$$('.ch', this.chl).length === n0) break; } var el = HL.$('.ch[data-i="' + idx + '"]', this.chl); if (el) HL.nav.focus(el); }
    }
  },
  showCat: function (id, catEl) {
    if (this.curCat === id && this.list) return;
    var d = this.d, me = this, list;
    if (id === '*') list = d.items;
    else if (id.charAt(0) === '?') list = this.found || [];
    else if (id === 'fav') list = HL.fav.all().filter(function (f) { return f.k === 'live'; }).map(function (f) { return d.byId[f.id] || f; });
    else if (id === 'rec') list = HL.recent.all().filter(function (r) { return r.k === 'live'; }).slice(0, 30).map(function (r) { return d.byId[r.id] || r; });
    else list = d.byCat[id] || [];
    this.curCat = id; this.list = list;
    HL.$$('.cat.active', this.catsEl).forEach(function (x) { x.classList.remove('active'); });
    if (catEl) catEl.classList.add('active');
    HL.$('.ctitle', this.body).textContent = catEl ? HL.$('.cn', catEl).textContent : '';
    HL.$('.ccount', this.body).textContent = list.length + ' قناة';
    this.chl.scrollTop = 0;
    HL.lazy(this.chl, list, HL.ui.chRow, 80);
    this.chl.onclick = function (e) { var b = e.target.closest('.ch'); if (b) { var i = +b.getAttribute('data-i'); HL.open(me.list[i], me.list, i); } };
    if (!list.length) this.chl.innerHTML = '<div class="empty small">القسم هذا فاضي</div>';
    this.preview(list[0]);
  },
  focusCh: HL.debounce(function (i) {
    var s = HL.screen.top(); if (s && s.name === 'live' && s.list) s.preview(s.list[i]);
  }, 300),
  chFocus: function (el) { this.focusCh(+el.getAttribute('data-i')); },
  preview: function (it) {
    var pv = this.pv; if (!pv) return;
    if (!it) { pv.innerHTML = ''; return; }
    this.pvItem = it;
    pv.innerHTML = '<div class="pvcard">' + HL.img(it.logo, 'pvlogo', it.name) + '<div class="pvname">' + HL.esc(it.name) + '</div>' +
      '<div class="pvcat">' + HL.esc(it.catName || '') + (it.num ? ' • ' + it.num : '') + '</div><div class="pvepg"><div class="spin sm"></div></div>' +
      '<div class="pvkeys"><span>OK تشغيل</span><span class="red">●</span><span>مفضلة</span></div></div>';
    var me = this;
    HL.api.epg(it).then(function (e) {
      if (me.pvItem !== it) return;
      var box = HL.$('.pvepg', pv); if (!box) return;
      if (!e.length) { box.innerHTML = '<div class="muted">ما فيش دليل برامج للقناة هذي</div>'; return; }
      box.innerHTML = e.slice(0, 3).map(function (x, j) {
        var pct = j === 0 ? Math.max(0, Math.min(100, (Date.now() - x.start) / (x.end - x.start) * 100)) : 0;
        var hm = function (ms) { var d = new Date(ms); return HL.pad(d.getHours()) + ':' + HL.pad(d.getMinutes()); };
        return '<div class="ep' + (j === 0 ? ' now' : '') + '"><span class="tm">' + hm(x.start) + '</span><span class="et">' + HL.esc(x.title) + '</span>' +
          (j === 0 ? '<span class="pbar"><i class="pfill" style="width:' + pct + '%"></i></span>' + (x.desc ? '<span class="ed">' + HL.esc(x.desc.slice(0, 160)) + '</span>' : '') : '') + '</div>';
      }).join('');
    });
  },
  onKey: function (a) {
    var cur = HL.nav.cur;
    if (cur && cur.classList.contains('ch')) {
      var i = +cur.getAttribute('data-i');
      if (a === 'red' || a === 'yellow') {
        var it = this.list[i]; var on = HL.fav.toggle(it); HL.toast(on ? '★ تزادت للمفضلة' : 'تشالت من المفضلة');
        cur.outerHTML = HL.ui.chRow(it, i); var n = HL.$('.ch[data-i="' + i + '"]', this.chl); HL.nav.focus(n, true); return true;
      }
      if (a === 'chup' || a === 'chdown') { this.page(a === 'chup' ? -10 : 10); return true; }
    }
    return false;
  },
  page: function (d) {
    var cur = HL.nav.cur; if (!cur) return;
    var i = Math.max(0, Math.min(this.list.length - 1, +cur.getAttribute('data-i') + d));
    while (!HL.$('.ch[data-i="' + i + '"]', this.chl) && this.chl._more) { var n0 = HL.$$('.ch', this.chl).length; this.chl._more(n0); if (HL.$$('.ch', this.chl).length === n0) break; }
    var el = HL.$('.ch[data-i="' + i + '"]', this.chl); if (el) { HL.nav.focus(el); this.focusCh(i); }
  },
  show: function () {
    if (this.curCat === 'fav' || this.curCat === 'rec') { var c = this.curCat; this.curCat = null; this.showCat(c, HL.$('.cat.active', this.catsEl)); }
  }
};

/* ================= movies / series grid ================= */
HL.screens.grid = {
  render: function () {
    var kind = this.params.kind;
    this.sort = HL.store.get('sort_' + kind, 'def');
    this.el.innerHTML = HL.ui.top(kind === 'vod' ? 'أفلام' : 'مسلسلات', '<button class="chip f sortbtn" data-a="sort">' + HL.ico.sort + '<span>' + HL.ui.sortName[this.sort] + '</span></button>') + '<div class="body"></div>';
    this.body = HL.$('.body', this.el);
    var me = this;
    HL.$('.sortbtn', this.el).onclick = function () {
      var order = ['def', 'new', 'az', 'rate']; me.sort = order[(order.indexOf(me.sort) + 1) % order.length];
      HL.store.set('sort_' + kind, me.sort); HL.$('.sortbtn span', me.el).textContent = HL.ui.sortName[me.sort];
      var c = me.curCat; me.curCat = null; me.showCat(c, HL.$('.cat.active', me.el));
    };
    this.load();
  },
  load: function () {
    var me = this, kind = this.params.kind;
    HL.loading(this.body, kind === 'vod' ? 'جاري تحميل الأفلام…' : 'جاري تحميل المسلسلات…');
    HL.db.load(kind).then(function (d) { me.d = d; me.draw(); }, function (e) { HL.errBox(me.body, HL.netMsg(e), function () { me.load(); }); HL.nav.first(); });
  },
  draw: function () {
    var d = this.d, me = this, kind = this.params.kind;
    var favs = HL.fav.all().filter(function (f) { return f.k === kind; });
    var extra = [{ id: '?', name: HL.ico.search + ' بحث في ' + (kind === 'vod' ? 'الأفلام' : 'المسلسلات'), count: '', cls: 'findc' },
      { id: '*', name: kind === 'vod' ? 'كل الأفلام' : 'كل المسلسلات', count: d.items.length }];
    if (favs.length) extra.push({ id: 'fav', name: '★ المفضلة', count: favs.length, cls: 'goldc' });
    this.body.innerHTML = '<div class="grid2"><div class="col cats scroller">' + HL.ui.cats(d.cats, extra) + '</div>' +
      '<div class="col gcol"><div class="colhead"><span class="ctitle"></span><span class="ccount"></span></div><div class="pgrid scroller" data-margin="60"></div></div></div>';
    this.catsEl = HL.$('.cats', this.body); this.grid = HL.$('.pgrid', this.body);
    HL.$$('.cat', this.catsEl).forEach(function (c) {
      if (c.getAttribute('data-cat') === '?') { c.onclick = function () { me.search(c); }; return; }
      c._onfocus = function () { clearTimeout(me.catT); me.catT = setTimeout(function () { me.showCat(c.getAttribute('data-cat'), c); }, 300); };
      c.onclick = function () { me.showCat(c.getAttribute('data-cat'), c); var f = HL.$('.poster', me.grid); if (f) HL.nav.focus(f); };
    });
    this.grid.onclick = function (e) { var b = e.target.closest('.poster'); if (b) HL.open(me.list[+b.getAttribute('data-i')]); };
    var first = HL.$('.cat[data-cat="*"]', this.catsEl);
    this.showCat('*', first); HL.nav.focus(first, true);
  },
  search: function (catEl) {
    var me = this, kind = this.params.kind;
    HL.ui.ask(kind === 'vod' ? 'بحث في الأفلام' : 'بحث في المسلسلات', 'اكتب اسم ' + (kind === 'vod' ? 'الفيلم' : 'المسلسل') + ' أو جزء منه', function (q) {
      me.found = HL.ui.find(me.d.items, q); me.foundQ = q;
      me.curCat = null; me.showCat('?' + q, catEl);
      HL.$('.ctitle', me.body).textContent = 'نتائج: ' + q;
      var f = HL.$('.poster', me.grid); HL.nav.focus(f || catEl);
      if (!me.found.length) HL.toast('ما لقيناش حاجة باسم «' + q + '»');
    });
  },
  showCat: function (id, catEl) {
    if (this.curCat === id) return;
    var d = this.d, kind = this.params.kind, list;
    if (id === '*') list = d.items;
    else if (id.charAt(0) === '?') list = this.found || [];
    else if (id === 'fav') list = HL.fav.all().filter(function (f) { return f.k === kind; }).map(function (f) { return d.byId[f.id] || f; });
    else list = d.byCat[id] || [];
    list = HL.ui.sorted(list, this.sort);
    this.curCat = id; this.list = list;
    HL.$$('.cat.active', this.catsEl).forEach(function (x) { x.classList.remove('active'); });
    if (catEl) catEl.classList.add('active');
    HL.$('.ctitle', this.body).textContent = catEl ? HL.$('.cn', catEl).textContent : '';
    HL.$('.ccount', this.body).textContent = list.length + (kind === 'vod' ? ' فيلم' : ' مسلسل');
    this.grid.scrollTop = 0;
    HL.lazy(this.grid, list, HL.ui.poster, 42);
    if (!list.length) this.grid.innerHTML = '<div class="empty small">' + (id.charAt(0) === '?' ? 'ما لقيناش حاجة بالاسم هذا' : 'القسم هذا فاضي') + '</div>';
  },
  onKey: function (a) {
    var cur = HL.nav.cur;
    if (cur && cur.classList.contains('poster') && (a === 'red' || a === 'yellow')) {
      var i = +cur.getAttribute('data-i'), it = this.list[i];
      HL.toast(HL.fav.toggle(it) ? '★ تزاد للمفضلة' : 'تشال من المفضلة');
      cur.outerHTML = HL.ui.poster(it, i); HL.nav.focus(HL.$('.poster[data-i="' + i + '"]', this.grid), true); return true;
    }
    return false;
  },
  show: function () {
    if (!this.grid) return;
    var cur = this.last, me = this;
    if (cur && cur.classList.contains('poster')) { var i = +cur.getAttribute('data-i'), it = this.list[i]; if (it) { cur.outerHTML = HL.ui.poster(it, i); var n = HL.$('.poster[data-i="' + i + '"]', me.grid); if (n) { this.last = n; } } }
  }
};

/* ================= movie details ================= */
HL.screens.movie = {
  render: function () {
    var it = this.params.item;
    this.el.innerHTML = '<div class="backdrop"></div><div class="dshade"></div>' + HL.ui.top('أفلام') +
      '<div class="details"><div class="dposter">' + HL.img(it.logo, 'pimg', it.name) + '</div><div class="dinfo">' +
      '<h1 class="dtitle">' + HL.esc(it.name) + '</h1><div class="dmeta"><div class="spin sm"></div></div><div class="dplot"></div><div class="dcast"></div>' +
      '<div class="dbtns"></div></div></div>';
    this.btns();
    var me = this;
    HL.api.vodInfo(it).then(function (i) {
      if (!document.body.contains(me.el)) return;
      if (i.backdrop) HL.$('.backdrop', me.el).style.backgroundImage = 'url("' + i.backdrop.replace(/"/g, '%22') + '")';
      var meta = [];
      if (i.year) meta.push(i.year);
      if (i.duration) meta.push(i.duration);
      if (i.genre) meta.push(HL.esc(i.genre));
      HL.$('.dmeta', me.el).innerHTML = (i.rating && +i.rating > 0 ? '<span class="rate">★ ' + (+i.rating).toFixed(1) + '</span>' : '') + meta.map(function (m) { return '<span>' + m + '</span>'; }).join('');
      HL.$('.dplot', me.el).textContent = i.plot || '';
      HL.$('.dcast', me.el).innerHTML = (i.director ? '<b>الإخراج:</b> ' + HL.esc(i.director) + '<br>' : '') + (i.cast ? '<b>التمثيل:</b> ' + HL.esc(String(i.cast).slice(0, 220)) : '');
    }, function () { HL.$('.dmeta', me.el).innerHTML = ''; });
  },
  btns: function () {
    var it = this.params.item, r = HL.recent.get('vod:' + it.id), me = this;
    var h = r && r.pos > 30 ? '<button class="btn gold big f default" data-a="resume">' + HL.ico.play + ' كمّل من ' + HL.fmtTime(r.pos) + '</button><button class="btn big f" data-a="play">' + HL.ico.restart + ' من الأول</button>'
      : '<button class="btn gold big f default" data-a="play">' + HL.ico.play + ' تشغيل</button>';
    h += '<button class="btn big f favb' + (HL.fav.has(it) ? ' on' : '') + '" data-a="fav">' + HL.ico.fav + (HL.fav.has(it) ? ' في المفضلة' : ' مفضلة') + '</button>';
    if (r) h += '<button class="btn big f" data-a="unrec">' + HL.ico.trash + ' شيله من كمّل المشاهدة</button>';
    var b = HL.$('.dbtns', this.el); b.innerHTML = h;
    b.onclick = function (e) {
      var x = e.target.closest('[data-a]'); if (!x) return;
      var a = x.getAttribute('data-a');
      if (a === 'play') HL.screen.go('player', { item: it });
      if (a === 'resume') HL.screen.go('player', { item: it, resume: r.pos });
      if (a === 'fav') { HL.toast(HL.fav.toggle(it) ? '★ تزاد للمفضلة' : 'تشال من المفضلة'); me.btns(); HL.nav.focus(HL.$('[data-a=fav]', me.el), true); }
      if (a === 'unrec') { HL.recent.remove('vod:' + it.id); HL.toast('تشال من كمّل المشاهدة'); me.btns(); HL.nav.cur = null; HL.nav.first(); }
    };
  },
  show: function () { this.btns(); HL.nav.first(); }
};

/* ================= series details ================= */
HL.screens.series = {
  render: function () {
    var it = this.params.item;
    this.el.innerHTML = '<div class="backdrop"></div><div class="dshade"></div>' + HL.ui.top('مسلسلات') +
      '<div class="sdet"><div class="shead"><div class="dposter sm">' + HL.img(it.logo, 'pimg', it.name) + '</div><div class="dinfo">' +
      '<h1 class="dtitle">' + HL.esc(it.name) + '</h1><div class="dmeta"></div><div class="dplot clamp"></div><div class="dbtns"></div></div></div>' +
      '<div class="seasons hscroller"></div><div class="eps scroller"><div class="loading"><div class="spin"></div></div></div></div>';
    this.load();
  },
  load: function () {
    var it = this.params.item, me = this;
    var go = function (src) {
      HL.api.seriesInfo(src).then(function (info) { me.info = info; me.draw(); }, function (e) {
        HL.errBox(HL.$('.eps', me.el), HL.netMsg(e), function () { me.load(); }); HL.nav.first();
      });
    };
    if (HL.api.acc().type === 'm3u' && !it.episodes) HL.db.load('series').then(function (d) { go(d.byId[it.id] || it); }); else go(it);
  },
  draw: function () {
    var info = this.info, it = this.params.item, me = this;
    if (info.backdrop) HL.$('.backdrop', this.el).style.backgroundImage = 'url("' + info.backdrop.replace(/"/g, '%22') + '")';
    var meta = []; if (info.year) meta.push(info.year); if (info.genre) meta.push(HL.esc(info.genre));
    meta.push(info.order.length + ' موسم');
    HL.$('.dmeta', this.el).innerHTML = (info.rating && +info.rating > 0 ? '<span class="rate">★ ' + (+info.rating).toFixed(1) + '</span>' : '') + meta.map(function (m) { return '<span>' + m + '</span>'; }).join('');
    HL.$('.dplot', this.el).textContent = info.plot || '';
    var last = HL.recent.all().filter(function (r) { return r.k === 'ep' && r.seriesId === it.id; })[0];
    this.lastEp = last;
    var b = '';
    if (last) b += '<button class="btn gold big f default" data-a="cont">' + HL.ico.play + ' كمّل: م' + last.season + ' ح' + last.num + (last.pos > 30 && !last.done ? ' (' + HL.fmtTime(last.pos) + ')' : '') + '</button>';
    else b += '<button class="btn gold big f default" data-a="first">' + HL.ico.play + ' ابدأ من الحلقة 1</button>';
    b += '<button class="btn big f favb' + (HL.fav.has(it) ? ' on' : '') + '" data-a="fav">' + HL.ico.fav + (HL.fav.has(it) ? ' في المفضلة' : ' مفضلة') + '</button>';
    var bb = HL.$('.dbtns', this.el); bb.innerHTML = b;
    bb.onclick = function (e) {
      var x = e.target.closest('[data-a]'); if (!x) return;
      var a = x.getAttribute('data-a');
      if (a === 'fav') { HL.toast(HL.fav.toggle(it) ? '★ تزاد للمفضلة' : 'تشال من المفضلة'); me.draw(); HL.nav.focus(HL.$('[data-a=fav]', me.el), true); }
      if (a === 'first') { var s0 = info.order[0]; if (s0 && info.seasons[s0][0]) me.play(info.seasons[s0][0]); }
      if (a === 'cont') me.resumeLast();
    };
    var ss = HL.$('.seasons', this.el), startS = last ? String(last.season) : info.order[0];
    if (info.order.indexOf(startS) < 0) startS = info.order[0];
    ss.innerHTML = info.order.map(function (s) { return '<button class="season f" data-s="' + s + '" data-group="seasons">الموسم ' + s + ' <small>' + info.seasons[s].length + '</small></button>'; }).join('');
    HL.$$('.season', ss).forEach(function (x) { x.onclick = function () { me.showSeason(x.getAttribute('data-s')); var f = HL.$('.epi', me.el); if (f) HL.nav.focus(f); }; x._onfocus = function () { me.showSeason(x.getAttribute('data-s')); }; });
    if (!info.order.length) { HL.$('.eps', this.el).innerHTML = '<div class="empty small">ما فيش حلقات</div>'; return; }
    this.showSeason(startS);
    if (!HL.nav.cur || !document.body.contains(HL.nav.cur)) HL.nav.first();
  },
  showSeason: function (s) {
    if (this.curS === s && HL.$('.epi', this.el)) return;
    this.curS = s;
    var info = this.info, it = this.params.item, me = this, eps = info.seasons[s] || [];
    HL.$$('.season', this.el).forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-s') === s); });
    var box = HL.$('.eps', this.el);
    box.innerHTML = eps.map(function (e, i) {
      var r = HL.recent.get('ep:' + e.id), pct = r && r.dur ? (r.done ? 100 : r.pos / r.dur * 100) : 0;
      return '<button class="epi f" data-i="' + i + '" data-group="eps">' + HL.img(e.img || info.poster, 'eimg', 'ح' + e.num) +
        '<span class="enum">' + e.num + '</span><span class="etext"><b>' + HL.esc(e.title) + '</b>' + (e.plot ? '<small>' + HL.esc(e.plot.slice(0, 150)) + '</small>' : '') + '</span>' +
        (e.dur ? '<span class="edur">' + HL.esc(e.dur) + '</span>' : '') + (pct ? '<span class="prog"><i style="width:' + pct + '%"></i></span>' : '') + '</button>';
    }).join('');
    box.scrollTop = 0;
    box.onclick = function (ev) { var b = ev.target.closest('.epi'); if (b) me.play(eps[+b.getAttribute('data-i')]); };
  },
  epObj: function (e) {
    var it = this.params.item, info = this.info;
    e.k = 'ep'; e.seriesId = it.id; e.seriesName = info.name || it.name; e.seriesLogo = info.poster || it.logo;
    return e;
  },
  play: function (e, resume) {
    var me = this, list = [];
    this.info.order.forEach(function (s) { me.info.seasons[s].forEach(function (x) { list.push(me.epObj(x)); }); });
    var r = HL.recent.get('ep:' + e.id);
    HL.screen.go('player', { item: this.epObj(e), episodes: list, resume: resume != null ? resume : (r && !r.done && r.pos > 30 ? r.pos : 0) });
  },
  resumeLast: function () {
    var l = this.lastEp, info = this.info, found = null, list = [];
    info.order.forEach(function (s) { info.seasons[s].forEach(function (x) { list.push(x); }); });
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(l.id)) { found = i; break; }
    if (found == null) return this.play(list[0]);
    if (l.done && found < list.length - 1) return this.play(list[found + 1], 0);
    this.play(list[found], l.pos);
  },
  show: function () { if (this.info) { var s = this.curS; this.curS = null; this.draw(); this.showSeason(s); } }
};

/* ================= favorites ================= */
HL.screens.favs = {
  render: function () {
    this.tab = this.tab || 'live';
    this.el.innerHTML = HL.ui.top('المفضلة') + '<div class="page"><div class="tabs big">' +
      '<button class="tab f" data-t="live">' + HL.ico.live + ' القنوات</button><button class="tab f" data-t="vod">' + HL.ico.movie + ' الأفلام</button><button class="tab f" data-t="series">' + HL.ico.series + ' المسلسلات</button></div>' +
      '<div class="pgrid wide scroller"></div></div>';
    var me = this;
    HL.$$('.tab', this.el).forEach(function (t) { t._onfocus = function () { me.showTab(t.getAttribute('data-t')); }; t.onclick = t._onfocus; });
    HL.$('.pgrid', this.el).onclick = function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return;
      var i = +b.getAttribute('data-i'), it = me.list[i];
      if (it.k === 'live') HL.open(it, me.list, i); else HL.open(it);
    };
    this.showTab(this.tab);
    HL.nav.focus(HL.$('.tab[data-t="' + this.tab + '"]', this.el), true);
  },
  showTab: function (t) {
    this.tab = t;
    HL.$$('.tab', this.el).forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-t') === t); });
    var me = this, box = HL.$('.pgrid', this.el);
    var raw = HL.fav.all().filter(function (f) { return f.k === t; });
    var map = (HL.db.data[t] && HL.db.data[t].byId) || {};
    this.list = raw.map(function (f) { return map[f.id] || f; });
    if (!this.list.length) { box.innerHTML = '<div class="empty"><div class="eicon">★</div><div>ما فيش حاجة في المفضلة هنا</div><small>دوس الزر الأحمر على أي قناة أو فيلم باش تزيده</small></div>'; return; }
    box.innerHTML = this.list.map(function (it, i) { return t === 'live' ? HL.ui.chRow(it, i).replace('class="ch f"', 'class="ch tilech f"') : HL.ui.poster(it, i); }).join('');
  },
  onKey: function (a) {
    var cur = HL.nav.cur;
    if (cur && cur.hasAttribute('data-i') && (a === 'red' || a === 'yellow')) {
      var it = this.list[+cur.getAttribute('data-i')]; HL.fav.toggle(it); HL.toast('تشال من المفضلة'); this.showTab(this.tab);
      var f = HL.$('[data-i]', this.el); HL.nav.focus(f || HL.$('.tab.active', this.el)); return true;
    }
    return false;
  },
  show: function () { this.showTab(this.tab); }
};

/* ================= continue watching ================= */
HL.screens.recent = {
  render: function () {
    this.el.innerHTML = HL.ui.top('كمّل المشاهدة') + '<div class="page"><h2 class="ptitle">' + HL.ico.recent + ' كمّل المشاهدة <small>اضغط على أي واحد: تكمّل أو تشيله من القائمة</small>' +
      '<button class="btn danger f clrall" data-a="clr">' + HL.ico.trash + ' مسح الكل</button></h2><div class="pgrid wide scroller"></div></div>';
    this.draw();
    var me = this;
    HL.$('.pgrid', this.el).onclick = function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return;
      var i = +b.getAttribute('data-i');
      HL.recent.ask(me.list[i], function () { me.draw(); HL.nav.cur = null; HL.nav.first(); });
    };
    HL.$('[data-a=clr]', this.el).onclick = function () {
      if (!HL.recent.all().length) return;
      HL.modal.confirm('مسح كمّل المشاهدة', 'تبي تمسح كل القائمة؟', 'مسح الكل', function () { HL.store.set(HL.recent.key(), []); me.draw(); HL.nav.cur = null; HL.nav.first(); });
    };
  },
  draw: function () {
    var box = HL.$('.pgrid', this.el);
    this.list = HL.recent.all();
    if (!this.list.length) { box.innerHTML = '<div class="empty"><div class="eicon">' + HL.ico.recent + '</div><div>ما شفت حتى حاجة لين توا</div></div>'; return; }
    box.innerHTML = this.list.map(function (r, i) {
      var pct = r.dur ? Math.min(100, r.pos / r.dur * 100) : 0, name = r.k === 'ep' ? r.seriesName : r.name;
      var sub = r.k === 'ep' ? 'الموسم ' + r.season + ' • الحلقة ' + r.num : (r.k === 'live' ? 'بث مباشر' : (r.pos ? 'وصلت ' + HL.fmtTime(r.pos) : 'فيلم'));
      return '<button class="poster f' + (i === 0 ? ' default' : '') + '" data-i="' + i + '">' + HL.img(r.k === 'ep' ? (r.seriesLogo || r.logo) : r.logo, 'pimg' + (r.k === 'live' ? ' logo' : ''), name) +
        '<span class="pname">' + HL.esc(name) + '<small>' + sub + '</small></span>' + (pct ? '<span class="prog"><i style="width:' + pct + '%"></i></span>' : '') + '</button>';
    }).join('');
  },
  resume: function (r) {
    if (!r) return;
    if (r.k === 'live') { var d = HL.db.data.live; var it = (d && d.byId[r.id]) || r; return HL.open(it, [it], 0); }
    if (r.k === 'vod') {
      var dv = HL.db.data.vod, iv = (dv && dv.byId[r.id]) || { k: 'vod', id: r.id, name: r.name, logo: r.logo, ext: r.ext, url: r.url };
      return HL.screen.go('player', { item: iv, resume: r.pos });
    }
    if (r.k === 'ep') {
      var base = { k: 'series', id: r.seriesId, name: r.seriesName, logo: r.seriesLogo };
      var go = function (s) {
        HL.toast('جاري التحميل…', 1200);
        HL.api.seriesInfo(s).then(function (info) {
          var tmp = Object.create(HL.screens.series); tmp.params = { item: s }; tmp.info = info; tmp.lastEp = r;
          tmp.resumeLast();
        }, function (e) { HL.toast(HL.netMsg(e)); });
      };
      if (HL.api.acc().type === 'm3u') HL.db.load('series').then(function (d) { go(d.byId[r.seriesId] || base); }); else go(base);
    }
  },
  onKey: function (a) {
    var cur = HL.nav.cur;
    if (cur && cur.hasAttribute('data-i') && a === 'red') { HL.recent.remove(this.list[+cur.getAttribute('data-i')].key); this.draw(); HL.nav.first(); return true; }
    return false;
  },
  show: function () { this.draw(); }
};

/* ================= Quran / wrestling collections ================= */
HL.screens.collection = {
  render: function () {
    var p = this.params;
    this.el.innerHTML = HL.ui.top(p.title) + '<div class="page"><div class="tabs big"></div><div class="pgrid wide scroller"><div class="loading"><div class="spin"></div><div>جاري البحث في القوائم…</div></div></div></div>';
    var me = this, words = p.words, res = { live: [], vod: [], series: [] };
    var kinds = ['live', 'vod', 'series'];
    Promise.all(kinds.map(function (k) { return HL.db.load(k).catch(function () { return null; }); })).then(function (all) {
      all.forEach(function (d, j) {
        if (!d) return; var k = kinds[j], catHit = {};
        d.cats.forEach(function (c) { if (HL.hasWord(c.name, words)) catHit[c.id] = 1; });
        res[k] = d.items.filter(function (it) { return catHit[it.cat] || HL.hasWord(it.name, words); });
      });
      me.res = res;
      var tabs = HL.$('.tabs', me.el), names = { live: 'القنوات', vod: 'الأفلام', series: 'المسلسلات' }, h = '';
      kinds.forEach(function (k) { if (res[k].length) h += '<button class="tab f" data-t="' + k + '">' + HL.ico[k === 'vod' ? 'movie' : k] + ' ' + names[k] + ' <small>' + res[k].length + '</small></button>'; });
      if (!h) { HL.$('.pgrid', me.el).innerHTML = '<div class="empty"><div class="eicon">' + HL.ico[p.ico] + '</div><div>ما لقيناش حاجة في الاشتراك متاعك لـ«' + HL.esc(p.title) + '»</div></div>'; HL.nav.first(); return; }
      tabs.innerHTML = h;
      HL.$$('.tab', tabs).forEach(function (t) { t._onfocus = function () { me.showTab(t.getAttribute('data-t')); }; t.onclick = t._onfocus; });
      var first = HL.$('.tab', tabs); me.showTab(first.getAttribute('data-t')); HL.nav.focus(first, true);
    });
    HL.$('.pgrid', this.el).onclick = function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return;
      var i = +b.getAttribute('data-i'), it = me.list[i];
      if (it.k === 'live') HL.open(it, me.list, i); else HL.open(it);
    };
  },
  showTab: function (t) {
    if (this.tab === t) return; this.tab = t;
    HL.$$('.tab', this.el).forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-t') === t); });
    this.list = this.res[t];
    var box = HL.$('.pgrid', this.el); box.scrollTop = 0;
    HL.lazy(box, this.list, t === 'live' ? function (it, i) { return HL.ui.chRow(it, i).replace('class="ch f"', 'class="ch tilech f"'); } : HL.ui.poster, 48);
  }
};

/* ================= search ================= */
HL.screens.search = {
  render: function () {
    this.el.innerHTML = HL.ui.top('البحث') + '<div class="page"><div class="sbox">' + HL.ico.search +
      '<input class="in sin f default" id="q" placeholder="اكتب اسم قناة أو فيلم أو مسلسل…" autocomplete="off"></div><div class="sres scroller" data-margin="60"><div class="empty"><div class="eicon">' + HL.ico.search + '</div><div>دوس OK على خانة البحث واكتب</div></div></div></div>';
    var me = this, q = HL.$('#q', this.el);
    this.ready = Promise.all(['live', 'vod', 'series'].map(function (k) { return HL.db.load(k).catch(function () { return null; }); }));
    var run = HL.debounce(function () { me.search(q.value); }, 450);
    q.addEventListener('input', run);
    q.addEventListener('keydown', function (e) { if (e.keyCode === 13) { e.preventDefault(); e.stopPropagation(); q.blur(); me.search(q.value); var f = HL.$('.sres .f', me.el); if (f) HL.nav.focus(f); } });
    HL.$('.sres', this.el).onclick = function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      var k = b.getAttribute('data-k'), i = +b.getAttribute('data-i'), list = me.res[k];
      if (k === 'live') HL.open(list[i], list, i); else HL.open(list[i]);
    };
  },
  search: function (text) {
    var me = this, box = HL.$('.sres', this.el), t = HL.norm(text);
    if (t.length < 2) { box.innerHTML = '<div class="empty small">اكتب حرفين على الأقل</div>'; return; }
    box.innerHTML = '<div class="loading"><div class="spin"></div></div>';
    this.ready.then(function (all) {
      var kinds = ['live', 'vod', 'series'], names = { live: 'القنوات', vod: 'الأفلام', series: 'المسلسلات' }, h = '';
      me.res = {};
      kinds.forEach(function (k, j) {
        var d = all[j]; if (!d) { me.res[k] = []; return; }
        var r = []; for (var i = 0; i < d.items.length && r.length < 60; i++) if (HL.norm(d.items[i].name).indexOf(t) >= 0) r.push(d.items[i]);
        me.res[k] = r;
        if (!r.length) return;
        h += '<h3 class="rowt">' + HL.ico[k === 'vod' ? 'movie' : k] + ' ' + names[k] + ' <small>' + r.length + '</small></h3><div class="hrow hscroller">' +
          r.map(function (it, i) {
            return k === 'live' ? '<button class="ch tilech f" data-k="live" data-i="' + i + '" data-group="r-live">' + HL.img(it.logo, 'clogo', it.name) + '<span class="cname">' + HL.esc(it.name) + '</span></button>'
              : HL.ui.poster(it, i).replace('class="poster f"', 'class="poster f" data-k="' + k + '"').replace('data-group="grid"', 'data-group="r-' + k + '"');
          }).join('') + '</div>';
      });
      box.innerHTML = h || '<div class="empty small">ما لقيناش حاجة بالاسم هذا</div>';
    });
  }
};

/* ================= settings ================= */
HL.screens.settings = {
  render: function () {
    var s = HL.settings(), a = HL.accounts.current() || {}, lic = HL.lic.info() || {};
    var row = function (id, ico, title, val) { return '<button class="srow f" data-a="' + id + '"><span class="si">' + ico + '</span><span class="st">' + title + '</span><span class="sv">' + (val || '') + '</span></button>'; };
    this.el.innerHTML = HL.ui.top('الإعدادات') + '<div class="page"><h2 class="ptitle">' + HL.ico.settings + ' الإعدادات</h2><div class="slist scroller">' +
      row('accounts', HL.ico.user, 'الحسابات', HL.esc(a.name || '')) +
      row('subinfo', HL.ico.info, 'معلومات الاشتراك', a.type === 'm3u' ? 'M3U' : '') +
      row('lic', HL.ico.key, 'التفعيل', lic.exp ? (lic.exp - Date.now() > 3650 * 864e5 ? 'دائم' : 'لين ' + HL.fmtDate(lic.exp)) : 'دائم') +
      row('fmt', HL.ico.live, 'صيغة البث المباشر', s.liveFormat === 'ts' ? 'TS (MPEG-TS)' : 'HLS (m3u8)') +
      row('adult', HL.ico.info, 'إخفاء أقسام الكبار', s.hideAdult ? 'مخفية ✓' : 'ظاهرة') +
      row('theme', HL.ico.movie, 'مظهر التطبيق', HL.theme().name) +
      row('profiles', HL.ico.user, 'الملفات (المستخدمين)', HL.esc(HL.prof.cur().name)) +
      row('refresh', HL.ico.refresh, 'تحديث القنوات والأفلام', HL.db.stamp() ? 'آخر تحديث ' + HL.fmtDate(HL.db.stamp()) : '') +

      (HL.apk ? row('appupd', HL.ico.refresh, 'تحديث التطبيق', 'الإصدار ' + HL_CONFIG.version) : '') +
      row('about', HL.ico.wa, 'عن التطبيق والدعم', HL_CONFIG.shopName) +
      '</div></div>';
    var me = this;
    this.el.onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var act = b.getAttribute('data-a');
      if (act === 'accounts') HL.screen.go('accounts', {});
      if (act === 'subinfo') me.subInfo();
      if (act === 'lic') me.licInfo();
      if (act === 'fmt') { HL.saveSetting('liveFormat', HL.settings().liveFormat === 'ts' ? 'm3u8' : 'ts'); me.render(); HL.nav.focus(HL.$('[data-a=fmt]', me.el), true); }
      if (act === 'adult') {
        if (HL.settings().hideAdult) HL.modal.confirm('إظهار أقسام الكبار', 'متأكد تبي تظهر أقسام الكبار؟', 'إظهار', function () { HL.saveSetting('hideAdult', false); HL.db.reset(); me.render(); HL.nav.focus(HL.$('[data-a=adult]', me.el), true); });
        else { HL.saveSetting('hideAdult', true); HL.db.reset(); me.render(); HL.nav.focus(HL.$('[data-a=adult]', me.el), true); }
      }
      if (act === 'refresh') HL.app.refresh(function () { me.render(); HL.nav.focus(HL.$('[data-a=refresh]', me.el), true); });
      if (act === 'profiles') HL.screen.go('profiles', {});
      if (act === 'theme') me.themePicker();
      if (act === 'appupd') { HL.toast('يشوف في التحديث…', 1500); location.href = 'hl://checkupdate'; }
      if (act === 'about') me.about();
    };
  },
  themePicker: function () {
    var me = this, cur = HL.theme().id;
    var sw = HL.themes.map(function (t) {
      return '<button class="thtile f' + (t.id === cur ? ' sel' : '') + '" data-t="' + t.id + '" data-group="themes">' +
        '<span class="thprev" style="background:' + t.bg + '"><span class="thdot" style="background:' + t.acc + '"></span>' +
        '<span class="thbar" style="background:' + t.acc + '"></span><span class="thbar2"></span></span>' +
        '<span class="thn">' + t.name + (t.id === cur ? ' ✓' : '') + '</span></button>';
    }).join('');
    var m = HL.modal.open('<div class="mtitle">' + HL.ico.movie + ' مظهر التطبيق</div>' +
      '<div class="mtext" style="margin-bottom:1.6rem">اختار اللون. الأسود الخالص أفضل لشاشات OLED، ويبان أنيق حتى في العادية والميني-ليد.</div>' +
      '<div class="themes">' + sw + '</div>' +
      '<div class="mbtns"><button class="btn f" data-x>رجوع</button></div>');
    HL.$$('.thtile', m.el).forEach(function (b) {
      b.onclick = function () {
        HL.applyTheme(b.getAttribute('data-t'));
        HL.modal.close(m);
        me.render();
        HL.nav.focus(HL.$('[data-a=theme]', me.el), true);
        HL.toast('تم تغيير المظهر ✓', 1500);
      };
    });
    HL.$('[data-x]', m.el).onclick = function () { HL.modal.close(m); };
    HL.nav.cur = null; HL.nav.first();
  },
  show: function () { var a = HL.nav.cur && HL.nav.cur.getAttribute('data-a'); this.render(); if (a) HL.nav.focus(HL.$('[data-a=' + a + ']', this.el), true); },
  subInfo: function () {
    var a = HL.accounts.current();
    if (a.type === 'm3u') { HL.modal.open('<div class="mtitle">معلومات الاشتراك</div><div class="mtext">الحساب هذا رابط M3U — السيرفر ما يعطيش معلومات الاشتراك.</div><div class="mbtns"><button class="btn gold f default" onclick="HL.modal.close()">تمام</button></div>'); return; }
    var m = HL.modal.open('<div class="mtitle">معلومات الاشتراك</div><div class="mtext info"><div class="spin"></div></div><div class="mbtns"><button class="btn gold f default" data-x>تمام</button></div>');
    HL.$('[data-x]', m.el).onclick = function () { HL.modal.close(m); };
    HL.api.info(a).then(function (r) {
      var u = r.user_info || {}, exp = +u.exp_date ? +u.exp_date * 1000 : 0;
      var st = { Active: 'فعّال ✓', Expired: 'منتهي', Banned: 'محظور', Disabled: 'موقوف' }[u.status] || u.status || '—';
      HL.$('.info', m.el).innerHTML = '<table class="kv">' +
        '<tr><td>اسم المستخدم</td><td dir="ltr">' + HL.esc(u.username || a.user) + '</td></tr>' +
        '<tr><td>الحالة</td><td>' + HL.esc(st) + (u.is_trial === '1' ? ' (تجريبي)' : '') + '</td></tr>' +
        '<tr><td>ينتهي في</td><td>' + (exp ? HL.fmtDate(exp) + ' <small>(باقي ' + Math.max(0, Math.ceil((exp - Date.now()) / 864e5)) + ' يوم)</small>' : 'غير محدد') + '</td></tr>' +
        '<tr><td>الأجهزة</td><td>' + HL.esc(u.active_cons || '0') + ' من ' + HL.esc(u.max_connections || '—') + ' شغّالة</td></tr>' +
        '<tr><td>السيرفر</td><td dir="ltr">' + HL.esc(HL.api.base(a).replace(/^https?:\/\//, '')) + '</td></tr></table>';
    }, function (e) { HL.$('.info', m.el).textContent = HL.netMsg(e); });
  },
  licInfo: function () {
    var l = HL.lic.info() || {}, me = this;
    var m = HL.modal.open('<div class="mtitle">التفعيل</div><table class="kv">' +
      '<tr><td>الكود</td><td dir="ltr">' + HL.esc(l.code || '—') + '</td></tr>' +
      '<tr><td>صالح لين</td><td>' + (l.exp ? (l.exp - Date.now() > 3650 * 864e5 ? 'دائم' : HL.fmtDate(l.exp)) : 'دائم') + '</td></tr>' +
      (l.note ? '<tr><td>باسم</td><td>' + HL.esc(l.note) + '</td></tr>' : '') +
      '<tr><td>رقم الجهاز</td><td dir="ltr">' + HL.lic.device() + '</td></tr></table>' +
      '<div class="mbtns"><button class="btn gold f default" data-x>تمام</button><button class="btn f" data-c>تغيير الكود</button></div>');
    HL.$('[data-x]', m.el).onclick = function () { HL.modal.close(m); };
    HL.$('[data-c]', m.el).onclick = function () { HL.modal.close(m); HL.screen.go('activate', {}); };
  },
  about: function () {
    var wa = 'https://wa.me/' + HL_CONFIG.shopWhatsApp;
    var m = HL.modal.open('<div class="about"><img src="img/logo.png" alt=""><div class="abt"><b>HAFEED LWILA IPTV</b><span>الإصدار ' + HL_CONFIG.version + '</span>' +
      '<p>تطبيق مشغّل IPTV — للتفعيل والاشتراكات والدعم كلّم ' + HL_CONFIG.shopName + '</p>' +
      '<div class="shop">' + HL.ico.wa + '<span dir="ltr">' + HL_CONFIG.shopPhone + '</span></div></div><div class="qr">' + HL.qr(wa, 4) + '</div></div>' +
      '<div class="mbtns"><button class="btn gold f default" data-x>تمام</button></div>');
    HL.$('[data-x]', m.el).onclick = function () { HL.modal.close(m); };
  }
};

/* ================= profiles (مين يتفرج؟) ================= */
HL.screens.profiles = {
  render: function () {
    var l = HL.prof.list(), cur = HL.prof.cur(), edit = this.edit;
    var h = HL.ui.top('الملفات') + '<div class="profpage"><h2 class="whot">' + (edit ? 'اختار الملف اللي تبي تعدّله' : 'مين يتفرج؟') + '</h2><div class="profs">';
    l.forEach(function (p) {
      h += '<button class="ptile f' + (p.id === cur.id && !edit ? ' default' : '') + '" data-p="' + p.id + '" data-group="profs">' + HL.prof.avatar(p, 'big') +
        (edit ? '<span class="pedit">' + HL.ico.edit + '</span>' : '') + '<span class="pnm">' + HL.esc(p.name) + '</span></button>';
    });
    if (l.length < 5) h += '<button class="ptile add f" data-p="+" data-group="profs"><span class="pav big addav">' + HL.ico.plus + '</span><span class="pnm">إضافة ملف</span></button>';
    h += '</div><div class="mbtns"><button class="btn f' + (edit ? ' default' : '') + '" data-a="edit">' + (edit ? HL.ico.check + ' خلاص' : HL.ico.edit + ' تعديل الملفات') + '</button></div></div>';
    this.el.innerHTML = h;
    var me = this;
    this.el.onclick = function (e) {
      var b = e.target.closest('[data-p]');
      if (b) {
        var id = b.getAttribute('data-p');
        if (id === '+') return me.form(null);
        var p = HL.prof.list().filter(function (x) { return x.id === id; })[0];
        if (me.edit) return me.form(p);
        HL.prof.use(id); HL.screen.reset('home'); HL.toast('أهلاً ' + p.name);
        return;
      }
      var a = e.target.closest('[data-a=edit]');
      if (a) { me.edit = !me.edit; me.render(); HL.nav.cur = null; HL.nav.first(); }
    };
  },
  show: function () { this.render(); },
  form: function (p) {
    var me = this, c = p ? (p.c || 0) : (HL.prof.list().length % HL.prof.colors.length), many = HL.prof.list().length > 1;
    var cols = HL.prof.colors.map(function (col, i) { return '<button class="pcol f' + (i === c ? ' sel' : '') + '" data-c="' + i + '" style="background:' + col + '"></button>'; }).join('');
    var m = HL.modal.open('<div class="mtitle">' + (p ? 'تعديل الملف' : 'ملف جديد') + '</div>' +
      '<div class="form pform"><label>الاسم<input class="in f" id="pf-name" maxlength="14" value="' + HL.esc(p ? p.name : '') + '" placeholder="مثلاً: الصغار"></label>' +
      '<div class="plabel">اللون</div><div class="pcols">' + cols + '</div></div>' +
      '<div class="mbtns"><button class="btn gold f default" data-s>' + HL.ico.check + ' حفظ</button>' +
      (p && many ? '<button class="btn danger f" data-d>' + HL.ico.trash + ' حذف</button>' : '') +
      '<button class="btn f" data-x>رجوع</button></div>');
    HL.$$('.pcol', m.el).forEach(function (b) {
      b.onclick = function () { HL.$$('.pcol', m.el).forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); c = +b.getAttribute('data-c'); };
    });
    HL.$('[data-x]', m.el).onclick = function () { HL.modal.close(m); };
    HL.$('[data-s]', m.el).onclick = function () {
      var name = HL.$('#pf-name', m.el).value.trim() || ('ملف ' + (HL.prof.list().length + (p ? 0 : 1)));
      if (p) HL.prof.edit(p.id, name, c); else HL.prof.add(name, c);
      HL.modal.close(m); me.render(); HL.nav.cur = null; HL.nav.first();
    };
    var d = HL.$('[data-d]', m.el);
    if (d) d.onclick = function () {
      HL.modal.close(m);
      HL.modal.confirm('حذف الملف', 'تبي تحذف ملف «' + p.name + '»؟ المفضلة وكمّل المشاهدة متاعه ينحذفو.', 'حذف', function () {
        HL.accounts.list().forEach(function (a) { HL.store.del('fav_' + a.id + '_' + p.id); HL.store.del('recent_' + a.id + '_' + p.id); HL.store.del('lastLive_' + a.id + '_' + p.id); });
        HL.prof.remove(p.id); me.render(); HL.nav.cur = null; HL.nav.first();
      });
    };
  }
};

/* choices for an item in "كمّل المشاهدة": keep watching, from the start, or take it off the list */
HL.recent.ask = function (r, changed) {
  if (!r) return;
  var name = r.k === 'ep' ? r.seriesName + ' • م' + r.season + ' ح' + r.num : r.name;
  var canResume = r.k !== 'live' && r.pos > 30;
  var m = HL.modal.open('<div class="mtitle">' + HL.esc(name) + '</div>' +
    (r.dur && r.k !== 'live' ? '<div class="mtext">وصلت ' + HL.fmtTime(r.pos) + ' من ' + HL.fmtTime(r.dur) + '</div>' : '') +
    '<div class="mbtns col">' +
    (canResume ? '<button class="btn gold big f default" data-c="go">' + HL.ico.play + ' كمّل من ' + HL.fmtTime(r.pos) + '</button>' : '') +
    (r.k === 'live' ? '<button class="btn gold big f default" data-c="go">' + HL.ico.play + ' شغّل</button>' : '<button class="btn big f' + (canResume ? '' : ' default') + '" data-c="start">' + HL.ico.restart + ' من الأول</button>') +
    '<button class="btn danger big f" data-c="del">' + HL.ico.trash + ' شيله من كمّل المشاهدة</button>' +
    '<button class="btn big f" data-c="x">رجوع</button></div>');
  m.el.onclick = function (e) {
    var b = e.target.closest('[data-c]'); if (!b) return;
    var c = b.getAttribute('data-c');
    HL.modal.close(m);
    if (c === 'go') HL.screens.recent.resume(r);
    if (c === 'start') { var z = Object.assign({}, r, { pos: 0 }); HL.screens.recent.resume(z); }
    if (c === 'del') { HL.recent.remove(r.key); HL.toast('تشال من كمّل المشاهدة'); if (changed) changed(); }
  };
};

;
/* Hafeed Lwila IPTV — start up and remote control */
HL.app = {
  start: function () {
    HL.applyTheme();
    HL.app.registerKeys();
    document.addEventListener('keydown', HL.app.onKey, true);
    document.addEventListener('mouseover', function (e) {
      var f = e.target.closest && e.target.closest('.f');
      if (f && f !== HL.nav.cur && HL.nav.layer().contains(f)) HL.nav.focus(f);
    });
    document.addEventListener('click', function (e) {
      var f = e.target.closest && e.target.closest('input.f'); if (f) HL.nav.focus(f, true);
    });
    setInterval(function () { var c = HL.clock(); HL.$$('.clk').forEach(function (x) { x.textContent = c; }); }, 15000);
    document.addEventListener('visibilitychange', function () {
      var s = HL.screen.top();
      if (document.hidden && s && s.name === 'player' && s.v && s.mode !== 'live') { try { s.v.pause(); s.save(); } catch (e) { } }
    });
    if (/\btouch\b/.test(document.documentElement.className)) {
      var tb = document.createElement('button');
      tb.id = 'tback'; tb.setAttribute('aria-label', 'رجوع');
      tb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
      tb.onclick = function () { HL.app.androidBack(); };
      document.body.appendChild(tb);
    }
    var t0 = Date.now();
    setTimeout(function () { try { localStorage.removeItem('hl_ota_boot'); } catch (e) { } }, 3000);
    setTimeout(HL.ota.check, 9000);
    HL.lic.check().then(function (r) {
      setTimeout(function () {
        HL.$('#splash').classList.add('hide');
        setTimeout(function () { var sp = HL.$('#splash'); if (sp) sp.remove(); }, 700);
        if (!r.ok) HL.screen.reset('activate', { why: r.why });
        else HL.app.afterLicense();
      }, Math.max(0, 1400 - (Date.now() - t0)));
    });
  },
  afterLicense: function () {
    if (!HL.accounts.list().length) HL.screen.reset('addacc', {});
    else if (HL.prof.list().length > 1) HL.screen.reset('profiles', {});
    else HL.screen.reset('home');
  },
  /* Android app: a new version on the download site — update from inside the app */
  updateAvailable: function (name, notes) {
    HL.app.upd = { name: name, notes: notes };
    var show = function () {
      var s = HL.screen.top();
      if (!s || s.name === 'player' || HL.modal.top()) { setTimeout(show, 4000); return; }
      HL.app.updModal();
    };
    setTimeout(show, 1500);
  },
  updModal: function () {
    var u = HL.app.upd || {};
    var m = HL.modal.open('<div class="mtitle">' + HL.ico.refresh + ' فيه نسخة جديدة ' + HL.esc(u.name || '') + '</div>' +
      '<div class="mtext upd-t">' + (u.notes ? HL.esc(u.notes) + '<br>' : '') + 'التحديث ياخذ دقيقة، والحسابات والمفضلة يقعدو زي ما هم.</div>' +
      '<div class="mbtns"><button class="btn gold big f default" data-u="go">' + HL.ico.check + ' حدّث الآن</button><button class="btn big f" data-u="later">بعدين</button></div>');
    HL.app.updM = m;
    m.el.onclick = function (e) {
      var b = e.target.closest('[data-u]'); if (!b) return;
      if (b.getAttribute('data-u') === 'later') { HL.modal.close(m); HL.app.updM = null; return; }
      HL.$('.upd-t', m.el).innerHTML = '<div class="spin"></div> يحمّل في التحديث…';
      HL.$('.mbtns', m.el).style.display = 'none';
      location.href = 'hl://update';
    };
  },
  updProgress: function (p) {
    var m = HL.app.updM; if (!m) return;
    var t = HL.$('.upd-t', m.el); if (!t) return;
    if (p >= 100) { t.innerHTML = 'اضغط <b>تثبيت</b> في الشاشة اللي طلعت، ويكمّل التحديث وحده.'; setTimeout(function () { if (HL.app.updM === m) { HL.modal.close(m); HL.app.updM = null; } }, 15000); }
    else t.innerHTML = '<div class="spin"></div> يحمّل في التحديث… ' + (p >= 0 ? p + '٪' : '');
  },
  updNeedPerm: function () {
    var m = HL.app.updM; if (!m) return;
    HL.$('.upd-t', m.el).innerHTML = 'أول مرة بس: فعّل <b>السماح</b> للتطبيق يثبّت التحديثات في الشاشة اللي طلعت، وارجع واضغط <b>حدّث الآن</b> مرة ثانية.';
    HL.$('.mbtns', m.el).style.display = '';
  },
  updFail: function () {
    var m = HL.app.updM;
    if (m) { HL.$('.upd-t', m.el).textContent = 'ما كملش التحميل — تأكد من النت وعاود.'; HL.$('.mbtns', m.el).style.display = ''; }
    else HL.toast('ما كملش التحديث — عاود بعدين');
  },
  updNone: function (err) { HL.toast(err ? 'ما قدرناش نتأكد من التحديث — تأكد من النت' : 'عندك آخر نسخة ✓'); },
  /* the "تحديث" button: get channels, movies and series again from the server */
  refresh: function (after) {
    if (HL.app.refreshing) return;
    HL.app.refreshing = true;
    var names = { live: 'القنوات', vod: 'الأفلام', series: 'المسلسلات' };
    var m = HL.modal.open('<div class="mtitle">' + HL.ico.refresh + ' تحديث</div><div class="mtext upd"><div class="spin"></div><div class="updt">يجيب القوائم من السيرفر…</div></div>', { onBack: function () { } });
    HL.db.refresh(function (k, i, n) { var t = HL.$('.updt', m.el); if (t) t.textContent = 'يحدّث ' + names[k] + '… (' + i + ' من ' + n + ')'; }).then(function () {
      HL.app.refreshing = false; HL.modal.close(m);
      HL.toast('تم التحديث ✓ القنوات والأفلام والمسلسلات جديدة');
      var s = HL.screen.top(); if (after) after(); else if (s && s.show) s.show();
    }, function (e) {
      HL.app.refreshing = false; HL.modal.close(m);
      HL.modal.open('<div class="mtitle">ما تمش التحديث</div><div class="mtext">' + HL.esc(HL.netMsg(e)) + '<br>القوائم القديمة باقية زي ما هي.</div><div class="mbtns"><button class="btn gold f default" onclick="HL.modal.close()">تمام</button></div>');
    });
  },
  registerKeys: function () {
    try {
      if (window.tizen && tizen.tvinputdevice) {
        ['MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop', 'MediaFastForward', 'MediaRewind', 'ChannelUp', 'ChannelDown',
          'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'Info', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
          .forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) { } });
      }
    } catch (e) { }
  },
  onKey: function (e) {
    var a = HL.KEY[e.keyCode], ae = document.activeElement, inInput = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA');
    if (inInput) {
      if (e.keyCode === 8 || e.keyCode === 37 || e.keyCode === 39 || e.keyCode === 32 || (e.keyCode >= 48 && e.keyCode <= 90 && e.keyCode !== 13)) return;
      if (a === 'up' || a === 'down' || a === 'back' || a === 'ok') {
        ae.blur();
        if (a === 'ok') { e.preventDefault(); return; }
        if (a === 'back') { e.preventDefault(); e.stopPropagation(); return; }
      } else return;
    }
    var digit = e.keyCode >= 48 && e.keyCode <= 57;
    if (!a && !digit) return;
    e.preventDefault(); e.stopPropagation();
    if (a === 'exit') { HL.app.exit(); return; }
    var m = HL.modal.top(), s = HL.screen.top();
    if (m) {
      if (a === 'back') { if (m.onBack) m.onBack(); else HL.modal.close(m); return; }
      if (m.onKey && m.onKey(a, e)) return;
    } else if (s && s.onKey && s.onKey(a, e)) return;
    if (a === 'back') { HL.screen.back(); return; }
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') { HL.nav.move(a); return; }
    if (a === 'ok') {
      var c = HL.nav.cur;
      if (!c || !document.body.contains(c)) { HL.nav.first(); return; }
      if (c.tagName === 'INPUT') { c.focus(); try { c.setSelectionRange(c.value.length, c.value.length); } catch (er) { } return; }
      c.click();
    }
  },
  askExit: function () {
    HL.modal.confirm('الخروج', 'تبي تسكّر التطبيق؟', 'خروج', HL.app.exit);
  },
  /* Android app: the Back button and leaving the app come from the Java side */
  androidBack: function () {
    HL.app.onKey({ keyCode: 27, preventDefault: function () { }, stopPropagation: function () { } });
  },
  androidPause: function () {
    var s = HL.screen.top();
    try { if (s && s.name === 'player' && s.v) { s.v.pause(); if (s.mode !== 'live') s.save(); } } catch (e) { }
  },
  exit: function () {
    if (/Android/i.test(navigator.userAgent)) { location.href = 'hl:exit'; return; }
    try { if (window.tizen) { tizen.application.getCurrentApplication().exit(); return; } } catch (e) { }
    try { if (window.webOS && webOS.platformBack) { webOS.platformBack(); return; } } catch (e) { }
    try { window.close(); } catch (e) { }
  }
};

/* LG, Samsung and iPhone: fetch a newer copy of the app from the site and use it from the next start */
HL.ota = {
  base: 'https://hafeedtv.pages.dev/ota/',
  check: function () {
    if (!window.HL_NEWER || /^https?:/.test(location.protocol)) return;  /* the site copy is always the newest */
    HL.http(HL.ota.base + 'version.json?t=' + Date.now(), { timeout: 15000 }).then(function (r) {
      if (!r || !r.v || !HL_NEWER(r.v, HL_CONFIG.version)) return;
      var ls = localStorage;
      if (ls.getItem('hl_ota_bad') === r.v || ls.getItem('hl_ota_ver') === r.v) return;
      if (r.min && HL_NEWER(r.min, window.HL_BUILTIN || '0')) return;
      return Promise.all([HL.http(HL.ota.base + 'app.js?v=' + r.v, { json: false, timeout: 60000 }), HL.http(HL.ota.base + 'app.css?v=' + r.v, { json: false, timeout: 60000 })]).then(function (x) {
        if (!x[0] || !x[1] || x[0].length < 5000 || x[1].length < 2000 || x[0].indexOf('HL_CONFIG') < 0) return;
        try {
          ls.setItem('hl_ota_js', x[0]); ls.setItem('hl_ota_css', x[1]); ls.setItem('hl_ota_ver', r.v); ls.removeItem('hl_ota_boot');
        } catch (e) { try { ls.removeItem('hl_ota_js'); ls.removeItem('hl_ota_css'); ls.removeItem('hl_ota_ver'); } catch (z) { } return; }
        HL.ota.ready(r);
      });
    })['catch'](function () { });
  },
  ready: function (r) {
    var show = function () {
      var s = HL.screen.top();
      if (!s || s.name === 'player' || HL.modal.top()) { setTimeout(show, 5000); return; }
      var m = HL.modal.open('<div class="mtitle">' + HL.ico.refresh + ' تحديث جديد ' + HL.esc(r.v) + '</div>' +
        '<div class="mtext">' + (r.notes ? HL.esc(r.notes) + '<br>' : '') + 'التحديث جاهز. اضغط «حدّث الآن» ويتحدّث التطبيق في ثانية.</div>' +
        '<div class="mbtns"><button class="btn gold big f default" data-u="go">' + HL.ico.check + ' حدّث الآن</button><button class="btn big f" data-u="later">بعدين</button></div>');
      m.el.onclick = function (e) {
        var b = e.target.closest('[data-u]'); if (!b) return;
        HL.modal.close(m);
        if (b.getAttribute('data-u') === 'go') location.reload();
      };
    };
    show();
  }
};

window.addEventListener('load', HL.app.start);

;
