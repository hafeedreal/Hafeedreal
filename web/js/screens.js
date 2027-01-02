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
    cats.forEach(function (c) { h += '<button class="cat f" data-cat="' + HL.esc(c.id) + '" data-group="cats"><span class="cn">' + HL.esc(c.name) + '</span><span class="cc">' + (c.count == null ? '' : c.count) + '</span></button>'; });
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
  var c = HL.find.make(q); return c ? HL.find.list(items, c) : [];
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
    var extra = [{ id: '?', name: HL.ico.search + ' بحث في ' + (kind === 'vod' ? 'الأفلام' : 'المسلسلات'), count: '', cls: 'findc' }];
    /* lazy (TV): no "all" tile — the whole catalog is too big to load at once; browse by category */
    if (!d.lazy) extra.push({ id: '*', name: kind === 'vod' ? 'كل الأفلام' : 'كل المسلسلات', count: d.items.length });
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
    /* first tile: "all" normally, or the first real category in lazy (TV) mode */
    var first = HL.$('.cat[data-cat="*"]', this.catsEl) || HL.$('.cat:not(.findc)', this.catsEl);
    var fid = first ? first.getAttribute('data-cat') : '*';
    this.showCat(fid, first); HL.nav.focus(first, true);
  },
  search: function (catEl) {
    var me = this, kind = this.params.kind;
    HL.ui.ask(kind === 'vod' ? 'بحث في الأفلام' : 'بحث في المسلسلات', 'اكتب اسم ' + (kind === 'vod' ? 'الفيلم' : 'المسلسل') + ' أو جزء منه', function (q) {
      me.seek(q, catEl);
    });
  },
  /* look in the whole catalogue; while it is still being collected, show what was found and go on */
  seek: function (q, catEl) {
    var me = this, kind = this.params.kind, c = HL.find.make(q), id = '?' + q, first = true, shown = -1, cur0 = HL.nav.cur;
    if (!c) { HL.toast('اكتب حرفين على الأقل'); return; }
    if (this.d.lazy) HL.ix.hurry(kind);
    this.curCat = null; this.found = []; this.showCat(id, catEl); HL.loading(this.grid, 'ندوّروا…');
    var on = function () { return me.curCat === id && document.body.contains(me.grid); };
    (function look() {
      if (!on()) return;
      var end = !me.d.lazy || HL.ix.done(kind) || (!HL.ix.run && first !== true);
      HL.ix.find(kind, c, 300, on).then(function (r) {
        if (!r || !on()) return;
        if (end && !r.length && me.d.lazy && first !== 2 && HL.ix.renew([kind])) { first = 2; end = false; }
        if (r.length !== shown || end) {
          var cur = HL.nav.cur, at = cur && me.grid.contains(cur) && !first ? (me.list[+cur.getAttribute('data-i')] || {}).id : null;
          if (r.length !== shown && (r.length || end)) {
            me.found = r; me.renderCat(id, r);
            var k = -1; if (at != null) r.some(function (x, n) { if (x.id === at) { k = n; return true; } return false; });
            if (at != null) HL.nav.focus(HL.$('.poster[data-i="' + Math.max(0, k) + '"]', me.grid) || HL.$('.poster', me.grid) || catEl, true);
            else if (r.length && shown <= 0 && (!cur || cur === catEl || cur === cur0 || !document.body.contains(cur))) HL.nav.focus(HL.$('.poster', me.grid));
          }
          shown = r.length;
        }
        HL.$('.ctitle', me.body).textContent = 'نتائج: ' + q + (end ? '' : ' — ندوّروا في كل الأقسام… ' + HL.ix.count([kind]));
        if (!r.length) { if (end) { if (!HL.nav.cur || !document.body.contains(HL.nav.cur)) HL.nav.focus(catEl); HL.toast(me.d.lazy && !HL.ix.done(kind) ? 'النت ضعيف — ما كملناش البحث، عاود بعد شوية' : 'ما لقيناش حاجة باسم «' + q + '»'); } else HL.$('.ccount', me.body).textContent = ''; }
        if (first !== 2) first = false;
        if (!end) { HL.ix.fast = Date.now() + 20000; setTimeout(look, 1200); }
      }, function (e) { if (on()) HL.errBox(me.grid, HL.netMsg(e), function () { me.seek(q, catEl); }); });
    })();
  },
  showCat: function (id, catEl) {
    if (this.curCat === id) return;
    var d = this.d, kind = this.params.kind, me = this;
    this.curCat = id;
    HL.$$('.cat.active', this.catsEl).forEach(function (x) { x.classList.remove('active'); });
    if (catEl) catEl.classList.add('active');
    HL.$('.ctitle', this.body).textContent = catEl ? HL.$('.cn', catEl).textContent : '';
    /* lazy (TV): fetch this category's movies on demand */
    var real = id !== '*' && id !== 'fav' && id.charAt(0) !== '?';
    if (d.lazy && real && !d.loaded[id]) {
      HL.$('.ccount', this.body).textContent = '';
      HL.loading(this.grid, 'لحظة…');
      HL.db.loadCat(d, id).then(function () {
        if (me.curCat !== id || !document.body.contains(me.grid)) return;
        me.renderCat(id, HL.ui.sorted(d.byCat[id] || [], me.sort));
      }, function (e) { if (me.curCat === id) HL.errBox(me.grid, HL.netMsg(e), function () { me.curCat = null; me.showCat(id, catEl); }); });
      return;
    }
    var list;
    if (id === '*') list = d.items;
    else if (id.charAt(0) === '?') list = this.found || [];
    else if (id === 'fav') list = HL.fav.all().filter(function (f) { return f.k === kind; }).map(function (f) { return d.byId[f.id] || f; });
    else list = d.byCat[id] || [];
    this.renderCat(id, HL.ui.sorted(list, this.sort));
  },
  renderCat: function (id, list) {
    var kind = this.params.kind;
    this.list = list;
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

/* ================= trailer (YouTube, through a small page on the site) =================
   nothing is loaded until the button is pressed; closing removes it completely.
   The remote always stays with the app: the video frame never takes the focus on a TV. */
HL.trailer = {
  m: null,
  open: function (id, name) {
    if (HL.trailer.m || !id) return;
    if (HL.isIOS) return;  /* no trailers on the iPhone app (owner's choice) */
    var touch = /\btouch\b/.test(document.documentElement.className), T = HL.trailer;
    var m = T.m = HL.modal.open('<div class="trload"><div class="spin"></div></div>', { cls: 'trailer' + (touch ? ' tap' : ''), onKey: T.key, onClose: T.gone });
    var f = T.f = document.createElement('iframe');
    f.setAttribute('allow', 'autoplay; encrypted-media');
    f.setAttribute('frameborder', '0');
    f.setAttribute('tabindex', '-1');
    f.src = HL_CONFIG.trailerPage + '?v=' + id + (touch ? '&c=1' : '');
    HL.$('.mbox', m.el).appendChild(f);
    T.alive = false;
    T.t = setTimeout(function () { if (!T.alive) T.fail(); }, 45000);
    T.g = setInterval(function () { if (!touch && document.activeElement === T.f) { try { T.f.blur(); window.focus(); } catch (e) { } } }, 400);
    window.addEventListener('message', T.msg);
    document.addEventListener('visibilitychange', T.vis);
  },
  /* the provider sent no trailer: 1) free trailer library, by the exact film number  2) our site, by name.
     gives { v: id } when found, { s: 1 } when the site can search for it once the button is pressed */
  look: function (i, it) {
    if (HL.isIOS) return Promise.resolve({});
    var ask = i.tmdb ? 'tmdb_id=' + i.tmdb : i.imdb ? 'imdb_id=' + i.imdb : '';
    var lib = ask ? HL.http('https://api.kinocheck.com/movies?language=en&categories=Trailer&' + ask, { timeout: 12000 }).then(function (r) {
      return HL.api.trailerId(r && r.trailer && r.trailer.youtube_video_id);
    })['catch'](function () { return ''; }) : Promise.resolve('');
    return lib.then(function (v) { return v ? { v: v } : HL.trailer.site(i, it, false); });
  },
  site: function (i, it, search) {
    var u = HL_CONFIG.trailerFind + '?n=' + encodeURIComponent(it.name || '') + '&o=' + encodeURIComponent(i.oname || '') + '&y=' + encodeURIComponent(i.year || '') + (search ? '&go=1' : '');
    return HL.http(u, { timeout: search ? 20000 : 10000 }).then(function (r) { return { v: HL.api.trailerId(r && r.v), s: r && r.s ? 1 : 0 }; })['catch'](function () { return {}; });
  },
  msg: function (e) {
    var T = HL.trailer; if (!T.f || e.source !== T.f.contentWindow) return;
    var d = String(e.data || '');
    if (d === 'hlt:ready') T.alive = true;
    if (d === 'hlt:playing') { T.alive = true; T.m.el.classList.add('on'); }
    if (d === 'hlt:muted') HL.toast(T.m.el.classList.contains('tap') ? 'اضغط على الفيديو باش يطلع الصوت' : 'اضغط OK باش يطلع الصوت', 4000);
    if (d === 'hlt:back' || d === 'hlt:ended') T.close();
    if (d === 'hlt:error') T.fail();
  },
  key: function (a) {
    if (a === 'back' || a === 'stop') { HL.trailer.close(); return true; }
    if (a === 'ok' || a === 'playpause' || a === 'play' || a === 'pause') { try { HL.trailer.f.contentWindow.postMessage('hlt:toggle', '*'); } catch (e) { } }
    return true;
  },
  vis: function () { if (document.hidden) HL.trailer.close(); },
  fail: function () { HL.trailer.close(); HL.toast('التريلر هذا ما يخدمش توا', 3500); },
  close: function () { if (HL.trailer.m) HL.modal.close(HL.trailer.m); },
  gone: function () {
    var T = HL.trailer;
    clearTimeout(T.t); clearInterval(T.g);
    window.removeEventListener('message', T.msg); document.removeEventListener('visibilitychange', T.vis);
    if (T.f) { try { T.f.src = 'about:blank'; } catch (e) { } }
    T.f = T.m = null;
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
      /* slip the trailer button in without redrawing, so the focus stays where it is */
      me.vinfo = i;
      if (HL.isIOS) return;
      if (i.trailer) me.addTr(i.trailer);
      else HL.trailer.look(i, it).then(function (r) { if (r.v) me.addTr(r.v); else if (r.s) me.addTr('?'); });
    }, function () { HL.$('.dmeta', me.el).innerHTML = ''; });
  },
  addTr: function (id) {
    this.trailer = id;
    var fb = HL.$('.dbtns .favb', this.el);
    if (fb && !HL.$('[data-a=trailer]', this.el)) fb.insertAdjacentHTML('beforebegin', this.trBtn());
  },
  openTr: function () {
    var me = this, it = this.params.item;
    if (this.trailer !== '?') { HL.trailer.open(this.trailer, it.name); return; }
    if (this.trBusy) return; this.trBusy = true;
    HL.toast('ندوّروا على التريلر…', 15000);
    HL.trailer.site(this.vinfo || {}, it, true).then(function (r) {
      me.trBusy = false;
      if (HL.screen.top() !== me || HL.modal.top()) return;
      if (r.v) { me.trailer = r.v; HL.toast('لقيناه', 600); HL.trailer.open(r.v, it.name); } else HL.toast('ما لقيناش تريلر للفيلم هذا');
    });
  },
  trBtn: function () { return '<button class="btn big f" data-a="trailer">' + HL.ico.movie + ' التريلر</button>'; },
  btns: function () {
    var it = this.params.item, r = HL.recent.get('vod:' + it.id), me = this;
    var h = r && r.pos > 30 ? '<button class="btn gold big f default" data-a="resume">' + HL.ico.play + ' كمّل من ' + HL.fmtTime(r.pos) + '</button><button class="btn big f" data-a="play">' + HL.ico.restart + ' من الأول</button>'
      : '<button class="btn gold big f default" data-a="play">' + HL.ico.play + ' تشغيل</button>';
    if (this.trailer) h += this.trBtn();
    h += '<button class="btn big f favb' + (HL.fav.has(it) ? ' on' : '') + '" data-a="fav">' + HL.ico.fav + (HL.fav.has(it) ? ' في المفضلة' : ' مفضلة') + '</button>';
    if (r) h += '<button class="btn big f" data-a="unrec">' + HL.ico.trash + ' شيله من كمّل المشاهدة</button>';
    var b = HL.$('.dbtns', this.el); b.innerHTML = h;
    b.onclick = function (e) {
      var x = e.target.closest('[data-a]'); if (!x) return;
      var a = x.getAttribute('data-a');
      if (a === 'play') HL.screen.go('player', { item: it });
      if (a === 'trailer') me.openTr();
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
      HL.modal.confirm('مسح كمّل المشاهدة', 'تبي تمسح كل القائمة؟', 'مسح الكل', function () { HL.recent.clear(); me.draw(); HL.nav.cur = null; HL.nav.first(); });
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
      /* came from another TV and the subscription is an M3U list: the link is in this TV's own list */
      if (!iv.url && HL.api.acc().type === 'm3u') {
        HL.toast('جاري التحميل…', 1200);
        return HL.db.load('vod').then(function (d) {
          var f = d.byId[r.id]; if (!f || f.name !== r.name) f = d.items.filter(function (x) { return x.name === r.name; })[0];
          if (f) HL.screen.go('player', { item: f, resume: r.pos }); else HL.toast('الفيلم هذا مش موجود في القائمة توا');
        }, function (e) { HL.toast(HL.netMsg(e)); });
      }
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
    HL.ix.hurry();
    var run = HL.debounce(function () { me.search(q.value); }, 450);
    q.addEventListener('input', run);
    q.addEventListener('keydown', function (e) { if (e.keyCode === 13) { e.preventDefault(); e.stopPropagation(); q.blur(); me.jump = true; me.search(q.value); } else me.jump = false; });
    HL.$('.sres', this.el).onclick = function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      var k = b.getAttribute('data-k'), i = +b.getAttribute('data-i'), list = me.res[k];
      if (k === 'live') HL.open(list[i], list, i); else HL.open(list[i]);
    };
  },
  search: function (text) {
    var me = this, box = HL.$('.sres', this.el), c = HL.find.make(text), no = this.no = (this.no || 0) + 1, shown = '', first = true;
    if (!c) { box.innerHTML = '<div class="empty small">اكتب حرفين على الأقل</div>'; return; }
    box.innerHTML = '<div class="loading"><div class="spin"></div></div>';
    var kinds = ['live', 'vod', 'series'], on = function () { return me.no === no && document.body.contains(box); };
    HL.ix.hurry();
    (function look() {
      if (!on()) return;
      var lazy = HL.db.lazyOn('vod'), end = !lazy || (HL.ix.done('vod') && HL.ix.done('series')) || (!HL.ix.run && first !== true);
      var err = 0;
      Promise.all(kinds.map(function (k) { return HL.ix.find(k, c, 60, on)['catch'](function () { err++; return []; }); })).then(function (all) {
        if (!on()) return;
        if (end && lazy && first !== 2 && !all.some(function (r) { return r && r.length; }) && HL.ix.renew(['vod', 'series'])) { first = 2; end = false; }
        if (err === 3) { HL.errBox(box, 'ما قدرناش نتصلو بالسيرفر', function () { me.search(text); }); return; }
        var sig = all.map(function (r) { return r ? r.length + ':' + (r[0] ? r[0].id : '') : ''; }).join('|');
        if (sig !== shown || end) { me.show(all, kinds, sig !== shown || first); shown = sig; }
        var any = all.some(function (r) { return r && r.length; }), old = HL.$('.seekn', box); if (old) old.parentNode.removeChild(old);
        if (!end) box.insertAdjacentHTML(any ? 'beforeend' : 'afterbegin', '<div class="empty small seekn">ندوّروا في كل الأفلام والمسلسلات… ' + HL.ix.count() + '</div>');
        else if (!any && lazy && !(HL.ix.done('vod') && HL.ix.done('series'))) HL.errBox(box, 'النت ضعيف — ما كملناش البحث في كل الأقسام', function () { me.search(text); });
        else if (!any) box.innerHTML = '<div class="empty small">ما لقيناش حاجة بالاسم هذا</div>';
        if (first !== 2) first = false;
        if (!end) { HL.ix.fast = Date.now() + 20000; setTimeout(look, 1200); }
      });
    })();
  },
  show: function (all, kinds, draw) {
    if (!draw) return;
    var me = this, box = HL.$('.sres', this.el), names = { live: 'القنوات', vod: 'الأفلام', series: 'المسلسلات' }, h = '';
    var cur = HL.nav.cur, at = cur && box.contains(cur) ? cur.getAttribute('data-k') : null, aid = at ? (me.res[at][+cur.getAttribute('data-i')] || {}).id : null;
    me.res = {};
    kinds.forEach(function (k, j) {
      var r = me.res[k] = all[j] || []; if (!r.length) return;
      h += '<h3 class="rowt">' + HL.ico[k === 'vod' ? 'movie' : k] + ' ' + names[k] + ' <small>' + r.length + '</small></h3><div class="hrow hscroller">' +
        r.map(function (it, i) {
          return k === 'live' ? '<button class="ch tilech f" data-k="live" data-i="' + i + '" data-group="r-live">' + HL.img(it.logo, 'clogo', it.name) + '<span class="cname">' + HL.esc(it.name) + '</span></button>'
            : HL.ui.poster(it, i).replace('class="poster f"', 'class="poster f" data-k="' + k + '"').replace('data-group="grid"', 'data-group="r-' + k + '"');
        }).join('') + '</div>';
    });
    box.innerHTML = h;
    if (at) {
      var n = 0; me.res[at].some(function (x, i) { if (x.id === aid) { n = i; return true; } return false; });
      HL.nav.focus(HL.$('[data-k="' + at + '"][data-i="' + n + '"]', box) || HL.$('.f', box) || HL.$('#q', me.el), true);
    } else if (me.jump) { var f = HL.$('.f', box); if (f) { me.jump = false; HL.nav.focus(f); } }
  }
};

/* ================= settings ================= */
HL.screens.settings = {
  syncInfo: function () {
    var me = this, m = HL.modal.open('<div class="mtitle">' + HL.ico.recent + ' المتابعة على أكثر من شاشة</div>' +
      '<div class="mtext">توقف الفيلم أو المسلسل في شاشة، وتكمّله من نفس المكان في شاشة ثانية.<br>الشاشات لازم تكون على نفس كود التفعيل ونفس الاشتراك وفي شبكة واحدة.<br><b class="sy-n">' + HL.sync.label() + '</b></div>' +
      '<div class="mbtns"><button class="btn gold f default" data-x>تمام</button></div>');
    HL.$('[data-x]', m.el).onclick = function () { HL.modal.close(m); me.render(); HL.nav.focus(HL.$('[data-a=sync]', me.el), true); };
    HL.sync.block = 0;
    HL.sync.run().then(function () { var n = HL.$('.sy-n', m.el); if (n) n.textContent = HL.sync.block > Date.now() ? 'ما قدرناش نتصلو توا — يعاود وحده' : HL.sync.label(); });
  },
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
      row('sync', HL.ico.recent, 'المتابعة على أكثر من شاشة', HL.sync.label()) +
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
      if (act === 'sync') me.syncInfo();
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
