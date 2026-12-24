/* Hafeed Lwila IPTV — start up and remote control */
HL.app = {
  start: function () {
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

window.addEventListener('load', HL.app.start);
