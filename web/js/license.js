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
