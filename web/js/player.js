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
    v.addEventListener('timeupdate', function () { me.lastT = Date.now(); if (v.currentTime > 1) { me.lastPos = v.currentTime; if (v.duration && isFinite(v.duration)) me.lastDur = v.duration; } if (me.osdOn) me.drawProgress(); });
    v.addEventListener('error', function () { me.fail(); });
    v.addEventListener('ended', function () { me.ended(); });
    v.addEventListener('pause', function () { if (!me.dead && !v.ended) { me.save(); if (me.hadPlay && me.mode !== 'live') HL.sync.soon(1500); } });
    this._ku = function (e) { if (me.hd && me.hd.code === e.keyCode) me.hd.up = Date.now(); };
    document.addEventListener('keyup', this._ku, true);
    v.addEventListener('seeked', function () { if (!me.dead && me.hadPlay) me.save(); });
    v.addEventListener('loadedmetadata', function () {
      if (me.resumeAt && v.duration && me.resumeAt < v.duration - 20) { try { v.currentTime = me.resumeAt; } catch (e) { } }
      me.resumeAt = 0;
    });
  },
  start: function (item, resume) {
    this.item = item; this.mode = item.k === 'live' ? 'live' : (item.k === 'ep' ? 'ep' : 'vod');
    this.urls = this.mode === 'live' ? HL.api.liveUrls(item) : (this.mode === 'ep' ? HL.api.epUrls(item) : HL.api.vodUrls(item));
    this.rk = HL.recent.key();
    this.ui = 0; this.resumeAt = resume || 0; this.epg = []; this.hadPlay = false; this.tries = 0; this.lastPos = 0; this.lastDur = 0; clearTimeout(this.rcT);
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
    /* the file broke off in its last seconds: that is its end */
    if (this.mode !== 'live' && this.hadPlay && this.lastDur > 60 && this.lastPos > this.lastDur - 20) { this.ended(); return; }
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
    /* some TVs stop on the last second without saying that the file ended */
    if (this.mode !== 'live' && this.lastDur > 60 && this.lastPos > this.lastDur - 3 && (v.ended || !v.paused) && !v.seeking && Date.now() - this.lastT > 4000) { this.ended(); return; }
    if (!v.paused && Date.now() - this.lastT > (this.hadPlay ? 12000 : 20000) && Date.now() - this.started > 15000) { this.started = Date.now(); this.fail(); }
    if (this.mode !== 'live' && v.currentTime > 0 && !v.paused && !v.seeking && Date.now() - (this.saved || 0) > 5000) this.save();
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
    /* remember what is playing, so the position the full player keeps can be put back even if the app was closed */
    var it = this.item, keep = {};
    ['id', 'name', 'title', 'logo', 'img', 'url', 'ext', 'seriesId', 'seriesName', 'seriesLogo', 'season', 'num'].forEach(function (k) { if (it[k] !== undefined) keep[k] = it[k]; });
    HL.store.set('natpend', { u: u, m: this.mode, sk: this.rk, key: this.mode + ':' + it.id, it: keep });
    var ms = Math.floor((this.resumeAt || 0) * 1000), t = this.item.name || this.item.title || '';
    if (HL.isIOS) { try { webkit.messageHandlers.hlplay.postMessage({ u: u, p: ms, t: t }); } catch (e) { } return; }
    location.href = 'hl://play?u=' + encodeURIComponent(u) + '&p=' + ms + '&t=' + encodeURIComponent(t);
  },
  save: function (cur, dur) {
    var v = this.v; this.saved = Date.now();
    if (this.mode === 'live') return;
    if (cur === undefined) { cur = v.currentTime; dur = v.duration; }
    HL.recent.progress(this.mode, this.item, cur, dur, this.rk);
  },
  ended: function () {
    if (this.dead || HL.screen.top() !== this || this.mode === 'live') return;
    if (this.endAt && Date.now() - this.endAt < 1500) return;
    this.endAt = Date.now();
    if (this.lastDur > 60 && this.lastPos > this.lastDur - 25) this.save(this.lastDur, this.lastDur); else this.save();
    if (!this.next()) HL.screen.back();
  },
  /* an episode finished: open the one after it (the next season too) */
  next: function () {
    if (this.mode !== 'ep' || !this.params.episodes) return false;
    var eps = this.params.episodes, i = eps.indexOf(this.item);
    if (i < 0 || i >= eps.length - 1) return false;
    HL.toast('الحلقة الجاية: ' + (eps[i + 1].title || eps[i + 1].num));
    this.start(eps[i + 1]); HL.sync.soon(1500);
    return true;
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
  /* one press = a small step. Keeping the button down moves by time: slow at first, then faster and faster */
  hold: function (dir, step, code) {
    var n = Date.now(), H = this.hd;
    var same = H && H.code === code && (H.up ? n - H.up < 120 : n - H.last < 1500);
    if (!same) { this.hd = { code: code, t0: n, last: n, up: 0 }; this.seek(dir * step); return; }
    var dt = Math.min(500, n - H.last) / 1000, t = (n - H.t0) / 1000 + (step > 15 ? 1.5 : 0);
    H.last = n; H.up = 0;
    this.seek(dir * dt * HL.holdSpeed(t, this.v.duration));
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
    if (a === 'right') { this.hold(+1, 15, k); return true; }
    if (a === 'left') { this.hold(-1, 15, k); return true; }
    if (a === 'ff') { this.hold(+1, 60, k); return true; }
    if (a === 'rw') { this.hold(-1, 60, k); return true; }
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
    if (this._ku) document.removeEventListener('keyup', this._ku, true);
    if (this._mm) { document.removeEventListener('mousemove', this._mm); document.removeEventListener('mouseup', this._mu); }
    if (this.mode !== 'live') { this.save(); HL.sync.soon(600); }
    clearInterval(this.clockT); clearTimeout(this.osdT); clearTimeout(this.seekT); clearTimeout(this.numT); clearTimeout(this.rcT);
    this.kill();
    if (this.params.onClose) this.params.onClose();
  }
};

/* seconds of film per second of holding the button (t = how long it has been held); the top speed crosses any film in about 12 seconds */
HL.holdSpeed = function (t, dur) {
  var top = Math.max(30, Math.min(1200, (dur || 0) / 12));
  return Math.min(top, t < 1 ? 20 : t < 2.5 ? 60 : t < 4 ? 240 : t < 6 ? 600 : 1200);
};

/* the Android / iPhone full player tells us where the movie is (times in milliseconds) */
HL.player = {
  /* closed: save and go back to the movie page */
  nativeDone: function (pos, dur, end) {
    var s = HL.screen.top(), n = HL.store.get('natpend', null);
    if (s && s.name === 'player') {
      if (end === true && dur > 60000) pos = dur;
      try { s.save(pos / 1000, dur / 1000); } catch (e) { }
      HL.store.del('natpend');
      /* closed by itself on the last second = the episode finished; closed earlier = the user pressed back */
      if ((end === true || (dur > 60000 && pos >= dur - 2000)) && s.next()) return;
      HL.screen.back();
    } else if (n) { HL.recent.progress(n.m, n.it, pos / 1000, dur / 1000, n.sk); HL.store.del('natpend'); }
  },
  /* every few seconds while watching */
  nativeProgress: function (u, pos, dur) {
    var n = HL.store.get('natpend', null);
    if (n && n.u === u) HL.recent.progress(n.m, n.it, pos / 1000, dur / 1000, n.sk);
  },
  /* when the app opens: the last position the player wrote before the app was closed */
  nativeRestore: function (u, pos, dur, ts) {
    var n = HL.store.get('natpend', null); if (!n || n.u !== u) return;
    var l = HL.store.get(n.sk, []);
    for (var i = 0; i < l.length; i++) if (l[i].key === n.key && l[i].ts >= ts) return;
    if (HL.sync.newer(n.sk, { k: n.m, id: n.it.id, seriesId: n.it.seriesId }, ts)) return;
    HL.recent.progress(n.m, n.it, pos / 1000, dur / 1000, n.sk, ts);
    var s = HL.screen.top(); if (s && s.cont) s.cont();
  }
};
