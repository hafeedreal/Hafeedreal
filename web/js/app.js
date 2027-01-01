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
    /* the light search index is collected while the TV stands still */
    setInterval(function () { try { HL.ix.quiet(); } catch (e) { } }, 15000);
    setInterval(function () { var c = HL.clock(); HL.$$('.clk').forEach(function (x) { x.textContent = c; }); }, 15000);
    /* leaving the app any way (home button, YouTube button, TV off): save the position first */
    var leave = function (stop) {
      var s = HL.screen.top();
      if (!s || s.name !== 'player' || !s.v || s.mode === 'live' || s.dead) return;
      try { s.save(); } catch (e) { }
      if (stop) { try { s.v.pause(); } catch (e) { } HL.sync.run(); }
    };
    ['visibilitychange', 'webkitvisibilitychange'].forEach(function (n) { document.addEventListener(n, function () { if (document.hidden || document.webkitHidden) leave(true); }); });
    ['pagehide', 'beforeunload', 'blur'].forEach(function (n) { window.addEventListener(n, function () { leave(false); }); });
    HL.recent.restore().then(function (ok) { var s = HL.screen.top(); if (ok && s && s.cont) s.cont(); });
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
    /* somebody came back to a TV that was left open */
    var kt = Date.now(); if (kt - (HL.app.keyT || kt) > 60000 && !HL.sync.watching()) HL.sync.pull(); HL.app.keyT = kt;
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
    try { HL.trailer.close(); } catch (e) { }
    var s = HL.screen.top();
    try { if (s && s.name === 'player' && s.v) { s.v.pause(); if (s.mode !== 'live') { s.save(); HL.sync.soon(300); } } } catch (e) { }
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
