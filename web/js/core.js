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
  if (/Web0S|webOS|Tizen|SMART-TV|SmartTV|NetCast|HbbTV|Android|VIDAA|Hisense|HiTV|Opera TV|OMI\//i.test(navigator.userAgent) || /[?&]tv=1/.test(location.search)) { document.documentElement.className += ' tv'; HL.tv = true; }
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
  /* screens that show where a film stopped: ask the other TVs of the home */
  news: function (n) { if (/^(home|profiles|movie|series|recent|favs)$/.test(n) && HL.sync) HL.sync.pull(); },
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
    HL.screen.news(name);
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
    HL.screen.news(s.name);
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
