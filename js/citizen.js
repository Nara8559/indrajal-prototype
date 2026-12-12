/* GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
/* Citizen (user) side: login with phone + OTP, consent, map, report, sent, my reports, account. */
(function () {
  const IJ = window.IJ, U = IJ.ui, S = IJ.store;
  const { kh, esc, icon, $, $$ } = U;
  const C = (IJ.c = {});
  const app = () => document.getElementById('app');

  function mount(html) {
    document.body.className = 'm-cit';
    app().innerHTML = html;
    $$('[data-login]').forEach((b) => b.addEventListener('click', () => { S.logout(); location.hash = '#/c/login'; }));
  }
  /* Round 4 helpers: defect type, road authority, photo date */
  const kindChip = (c) => U.chip('chip-kind', T.kinds[(c && c.kind) || 1]);
  const authLabel = (code, k) => T.authFull(code || 'PPCA', (S.khan(k) || {}).name);
  const authLine = (c) => `<small class="auth-line">${icon('city')}${esc(T.respBy(authLabel(c.auth, c.khan)))}</small>`;
  const nameOf = (c) => S.road(c.road).name || S.authAt(c).name || T.locOtherRoad;
  const takenNote = (sub) => (sub.takenAt && U.fmtDate(sub.takenAt) !== U.fmtDate(sub.at) ? ' · ' + T.takenOn(U.fmtDate(sub.takenAt)) : '');
  const anonNote = () => (S.isAnon() ? `<div class="anon-note"><p class="note blue">${icon('info')}<span>${esc(T.anonMine)}</span></p><button type="button" class="btn btn-outline btn-block" data-login>${icon('phone')}${esc(T.anonLogin)}</button></div>` : '');
  const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const KIND_ART = {
    1: '<path d="M3 10h15c4 14 24 14 28 0h15" stroke-width="4"/>',
    2: '<path d="M3 22h15c4-14 24-14 28 0h15" stroke-width="4"/>',
    3: '<path d="M3 16c5-8 9-8 14 0s9 8 14 0 9-8 14 0 9 8 14 0" stroke-width="4"/>',
    4: '<path d="M3 12h58" stroke-width="4"/><ellipse cx="32" cy="22" rx="20" ry="6" fill="#2C6CB3" stroke="none" opacity=".7"/>'
  };
  const kindArt = (k) => `<svg viewBox="0 0 64 32" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">${KIND_ART[k]}</svg>`;
  function needAuth() {
    const st = S.citizenState();
    if (st === 'ok') return false;
    location.replace('#/c/' + st);
    return true;
  }
  function tabs(on) {
    const items = [['#/c', 'map', T.tabMap, 'map'], ['#/c/report', 'camera', T.tabReport, 'report'], ['#/c/dash', 'chart', T.tabDash, 'dash'], ['#/c/account', 'user', T.tabAccount, 'acc']];
    return `<nav class="c-tabs" aria-label="${esc(T.tabMap)}">${items.map(([h, i, l, k]) =>
      `<a href="${h}" class="${k === on ? 'on' : ''}"${k === on ? ' aria-current="page"' : ''}>${icon(i)}<span>${esc(l)}</span></a>`).join('')}</nav>`;
  }
  const demoChip = () => (S.isDemo() ? `<span class="chip chip-demo">${esc(T.demoBadge)}</span>` : '');
  function topBrand() {
    return `<header class="c-top"><a class="brand" href="#/" aria-label="${esc(T.accHome)}"><img src="assets/icon.svg" alt=""><span><b>${T.brand}</b><small>${esc(T.motto)}</small></span></a>${demoChip()}<a class="icon-btn" href="#/c/account" aria-label="${esc(T.tabAccount)}">${icon('user')}</a></header>`;
  }
  function topTitle(title, backHref, right) {
    return `<header class="c-top">${backHref ? `<a class="icon-btn" href="${backHref}" aria-label="${esc(T.back)}">${icon('back')}</a>` : ''}<h1>${esc(title)}</h1>${right || ''}</header>`;
  }
  function stepsHead(n, backHref) {
    return `<header class="c-top"><a class="icon-btn" href="${backHref}" aria-label="${esc(T.back)}">${icon('back')}</a>
      <div style="flex:1;display:grid;gap:4px"><span class="steps-label">${esc(T.stepOf(kh(n), kh(3)))} · ${esc(T.steps[n - 1])}</span>
      <div class="steps-bar" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div></div></header>`;
  }

  /* ---------------- Login: phone number ---------------- */
  function normPhone(v) {
    let d = U.toLatinDigits(v).replace(/\D/g, '');
    if (d.startsWith('855')) d = '0' + d.slice(3);
    if (d && d[0] !== '0') d = '0' + d;
    return d;
  }
  const phoneOk = (d) => /^0\d{8,9}$/.test(d);

  C.login = function () {
    const st = S.citizenState();
    if (st === 'ok') return location.replace('#/c');
    const s = S.session();
    mount(`<div class="capp">${stepsHead(1, '#/')}
      <main class="c-body"><form class="c-pad" id="f" novalidate style="min-height:100%">
        <div class="auth-hero"><div class="ic">${icon('phone')}</div><h1>${esc(T.loginTitle)}</h1><p>${esc(T.loginLead)}</p></div>
        <div class="field">
          <label for="phone">${esc(T.phoneLabel)}</label>
          <div class="phone-field"><span class="cc">${esc(T.countryCode)}</span>
            <input id="phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="14" placeholder="${esc(T.phonePlaceholder)}" aria-describedby="phint perr" value="${s && s.phone ? esc(s.phone) : ''}"></div>
          <p class="field-hint" id="phint">${esc(T.phoneHint)}</p>
          <p class="field-err" id="perr" role="alert" hidden>${esc(T.phoneError)}</p>
        </div>
        <div class="anon-box"><button type="button" class="btn btn-outline btn-block" id="anon">${icon('user')}${esc(T.anonBtn)}</button><small class="field-hint">${esc(T.anonHint)}</small></div>
        <div class="sticky-foot"><button class="btn btn-primary btn-lg btn-block" id="go" type="submit" disabled>${esc(T.sendCode)}</button></div>
      </form></main></div>`);
    const inp = $('#phone'), go = $('#go'), err = $('#perr');
    const check = () => { const d = normPhone(inp.value); go.disabled = d.length < 9; if (phoneOk(d)) err.hidden = true; };
    $('#anon').addEventListener('click', () => { S.startAnon(); location.replace('#/c/consent'); });
    inp.addEventListener('input', check);
    check();
    setTimeout(() => inp.focus(), 150);
    $('#f').addEventListener('submit', (e) => {
      e.preventDefault();
      const d = normPhone(inp.value);
      if (!phoneOk(d)) { err.hidden = false; inp.focus(); return; }
      S.setPhone(d);
      location.replace('#/c/otp');
    });
  };

  /* ---------------- OTP ---------------- */
  C.otp = function () {
    const s = S.session();
    if (!s || !s.phone) return location.replace('#/c/login');
    if (s.verifiedAt) return location.replace(s.consentAt ? '#/c' : '#/c/consent');
    mount(`<div class="capp">${stepsHead(2, '#/c/login')}
      <main class="c-body"><div class="c-pad" style="min-height:100%">
        <div class="auth-hero"><div class="ic">${icon('shield')}</div><h1>${esc(T.otpTitle)}</h1><p>${esc(T.otpLead(U.fmtPhone(s.phone)))}</p></div>
        <div class="otp" id="otp">${'<span></span>'.repeat(6)}<input id="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="${esc(T.otpLabel)}"></div>
        <p class="note">${icon('info')}<span>${esc(T.otpDemo)}</span></p>
        <div class="row-links"><button type="button" class="btn-link" id="resend" disabled></button><a class="btn-link" href="#/c/login">${esc(T.otpChange)}</a></div>
        <div class="sticky-foot"><button class="btn btn-primary btn-lg btn-block" id="go" type="button" disabled>${esc(T.otpVerify)}</button></div>
      </div></main></div>`);
    const inp = $('#code'), spans = $$('#otp span'), go = $('#go'), rs = $('#resend');
    let busy = false;
    function paint() {
      const v = inp.value;
      spans.forEach((sp, i) => {
        sp.textContent = v[i] ? kh(v[i]) : '';
        sp.classList.toggle('fill', !!v[i]);
        sp.classList.toggle('cur', document.activeElement === inp && i === Math.min(v.length, 5));
      });
      go.disabled = v.length !== 6;
    }
    inp.addEventListener('input', () => {
      inp.value = U.toLatinDigits(inp.value).replace(/\D/g, '').slice(0, 6);
      paint();
      if (inp.value.length === 6) verify();
    });
    inp.addEventListener('focus', paint);
    inp.addEventListener('blur', paint);
    $('#otp').addEventListener('click', () => inp.focus());
    function verify() {
      if (busy || inp.value.length !== 6) return;
      busy = true;
      go.innerHTML = `<span class="spin"></span>${esc(T.otpVerifying)}`;
      go.disabled = true;
      U.later(() => { S.verify(); location.replace('#/c/consent'); }, 700);
    }
    go.addEventListener('click', verify);
    let left = 30;
    function tick() {
      if (left > 0) { rs.disabled = true; rs.textContent = T.otpResendIn(kh(left)); left -= 1; U.later(tick, 1000); }
      else { rs.disabled = false; rs.textContent = T.otpResend; }
    }
    rs.addEventListener('click', () => { U.toast(T.otpResent); left = 30; tick(); });
    tick();
    paint();
    setTimeout(() => inp.focus(), 150);
  };

  /* ---------------- Consent ---------------- */
  C.termsSheet = function () {
    U.sheet(`<h2>${esc(T.termsTitle)}</h2><ol class="terms-list">${T.terms.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <button class="btn btn-dark btn-lg" data-close>${esc(T.close)}</button>`, { label: T.termsTitle });
  };
  C.consent = function () {
    const st = S.citizenState();
    if (st === 'login' || st === 'otp') return location.replace('#/c/' + st);
    if (st === 'ok') return location.replace('#/c');
    mount(`<div class="capp">${stepsHead(3, '#/')}
      <main class="c-body"><div class="c-pad" style="min-height:100%">
        <div class="auth-hero"><div class="ic">${icon('shield')}</div><h1>${esc(T.consentTitle)}</h1><p>${esc(T.consentLead)}</p></div>
        <ul class="consent-list">${T.consentItems.map(([ic, t, d]) => `<li><span class="ic">${icon(ic)}</span><div><b>${esc(t)}</b><span>${esc(d)}</span></div></li>`).join('')}</ul>
        <p class="consent-use">${esc(T.consentUse)}</p>
        <button type="button" class="btn-link" id="terms" style="justify-self:start">${esc(T.consentTerms)}</button>
        <div class="sticky-foot">
          <label class="check" for="agree"><input type="checkbox" id="agree"><span>${esc(T.consentCheck)}</span></label>
          <button class="btn btn-primary btn-lg btn-block" id="go" type="button" disabled>${esc(T.consentBtn)}</button>
          <button class="btn-link" id="no" type="button" style="justify-self:center;color:var(--muted)">${esc(T.consentDecline)}</button>
        </div>
      </div></main></div>`);
    const agree = $('#agree'), go = $('#go');
    agree.addEventListener('change', () => { go.disabled = !agree.checked; });
    $('#terms').addEventListener('click', C.termsSheet);
    go.addEventListener('click', () => {
      if (!agree.checked) return;
      S.consent();
      // Ask the phone for location now, right after the person agreed to it.
      if (!S.isDemo() && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(() => { }, (e) => { if (e && e.code === 1) U.toast(T.locDenied); }, { timeout: 12000, maximumAge: 60000 });
      }
      U.toast(T.welcome);
      location.replace('#/c');
    });
    $('#no').addEventListener('click', () => { S.logout(); IJ.draft = null; IJ.lastSent = null; U.toast(T.consentNeeded); location.replace('#/'); });
  };

  /* ---------------- Location ---------------- */
  function getLoc() {
    if (S.isDemo()) return Promise.resolve(Object.assign({}, IJ.DEMO_LOC));
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('none'));
      navigator.geolocation.getCurrentPosition(
        (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 30) }),
        rej, { enableHighAccuracy: true, timeout: 10000, maximumAge: 20000 });
    });
  }
  const inCity = (p) => p && p.lat > 11.38 && p.lat < 11.75 && p.lng > 104.70 && p.lng < 105.10;

  /* ---------------- Home map ---------------- */
  C.potholeSheet = function (id) {
    const c = S.cluster(id);
    if (!c) return;
    const r = S.road(c.road);
    const media = c.status === 'fixed' && c.after
      ? `<div class="ba"><figure><img src="${esc(S.photoOf(c))}" alt=""><figcaption>${esc(T.before)}</figcaption></figure><figure><img src="${esc(c.after)}" alt=""><figcaption>${esc(T.after)}</figcaption></figure></div>`
      : `<div class="ph-photo"><img src="${esc(S.photoOf(c))}" alt=""></div>`;
    U.sheet(`${media}
      <div class="ph-title"><h2>${esc(nameOf(c))}</h2>${U.sevChip(c.sev)}${U.chip('chip-' + c.status, T.status[c.status])}</div>
      <div class="ph-facts">
        <div>${icon('people')}<span>${esc(T.peopleReported(kh(c.count)))}</span></div>
        <div>${icon('clock')}<span>${esc(T.firstReported(U.fmtDate(c.createdAt)))}</span></div>
        ${c.fixedAt ? `<div>${icon('check')}<span>${esc(T.fixedOn(U.fmtDate(c.fixedAt)))}</span></div>` : ''}
      </div>`, { label: nameOf(c) });
  };

  C.home = function () {
    if (needAuth()) return;
    IJ.draft = null; IJ.lastSent = null; // back button must not reopen an old report
    const demo = S.isDemo();
    mount(`<div class="capp">${topBrand()}
      <main class="c-body c-body--map">
        <div id="map" class="map" role="application" aria-label="${esc(T.mapLabel)}"></div>
        <div class="legend">${[1, 2].map((s) => `<span><i style="background:var(--s${s})"></i>${esc(T.sev[s][0])}</span>`).join('')}<span><i style="background:var(--fixed)"></i>${esc(T.legendFixed)}</span></div>
        <div class="map-pills">${activeAlerts().length ? `<button type="button" class="alert-pill" id="alerts">${icon('warning')}${esc(T.alertsBtn(kh(activeAlerts().length)))}</button>` : ''}<button type="button" class="wx-pill" id="wx" hidden></button></div>
        <button class="fab-trip" id="trip" type="button">${icon('route')}<span>${esc(IJ.trip.label)}</span></button>
        <div class="map-hint" id="zh" hidden>${esc(T.zoomHint)}</div>
        <button class="fab-locate" id="loc" type="button" aria-label="${esc(T.locateMe)}">${icon('locate')}</button>
      </main>${tabs('map')}</div>`);
    const map = U.makeMap($('#map'), { zoom: 13 });
    const all = S.clusters();
    const markers = L.layerGroup(all.map((c) => L.marker([c.lat, c.lng], { icon: U.pinIcon(c), riseOnHover: true, zIndexOffset: c.status === 'fixed' ? -100 : c.count * 10 })
      .on('click', () => C.potholeSheet(c.id))));
    const heat = U.heatLayer(all);
    function zoomMode() {
      const far = map.getZoom() <= 12;
      if (far) { map.removeLayer(markers); if (!map.hasLayer(heat)) heat.addTo(map); }
      else { map.removeLayer(heat); if (!map.hasLayer(markers)) markers.addTo(map); }
      $('#zh').hidden = !far;
    }
    map.on('zoomend', zoomMode);
    zoomMode();
    let me = null;
    $('#loc').addEventListener('click', () => {
      getLoc().then((p) => {
        if (!inCity(p)) { U.toast(T.noLocation); return; }
        if (!me) me = L.marker([p.lat, p.lng], { icon: U.meIcon(), keyboard: false, interactive: false }).addTo(map);
        else me.setLatLng([p.lat, p.lng]);
        map.setView([p.lat, p.lng], 16);
      }).catch(() => U.toast(T.noLocation));
    });
    $('#trip').addEventListener('click', () => { if (!$('.trip-panel')) IJ.trip.open(map, $('.c-body--map')); });
    if ($('#alerts')) $('#alerts').addEventListener('click', alertsSheet);
    U.weather().then((w) => {
      const b = $('#wx');
      if (!w || !b) return;
      b.hidden = false;
      b.classList.toggle('rain', w.rain);
      b.innerHTML = `${icon(w.rain ? 'warning' : 'info')}${esc(T.wxPlace)} ${kh(Math.round(w.temp))}°C · ${esc(U.wxLabel(w))}`;
      b.onclick = () => U.sheet(`<h2>${esc(T.wxTitle)}</h2>
        <p class="wx-big">${kh(Math.round(w.temp))}°C · ${esc(U.wxLabel(w))}${w.mm ? ' · ' + esc(T.wxRainMm(kh(w.mm))) : ''}</p>
        <p class="note ${w.rain ? '' : 'blue'}">${icon(w.rain ? 'warning' : 'info')}<span>${esc(w.rain ? T.wxRain : T.wxDry)}</span></p>
        <p class="field-hint">${esc(T.wxSrc(kh(String(w.updated).slice(11, 16))))}</p>
        <button class="btn btn-dark btn-lg" data-close>${esc(T.close)}</button>`, { label: T.wxTitle });
    });
  };

  // Report tab: take a photo or pick one from the phone (moved here from the map)
  C.report = function () {
    if (needAuth()) return;
    IJ.draft = null; IJ.lastSent = null;
    const demo = S.isDemo();
    mount(`<div class="capp">${topBrand()}
      <main class="c-body"><div class="c-pad rep-page">
        <div class="rep-hero"><div class="empty-art">${icon('camera')}</div><h2>${esc(T.repTitle)}</h2><p>${esc(T.repText)}</p></div>
        <button class="btn btn-primary btn-xl btn-block" id="rep" type="button">${icon('camera')}<span>${esc(T.reportBtn)}</span></button>
        <button class="btn btn-outline btn-lg btn-block" id="gal" type="button">${icon('image')}<span>${esc(T.galleryBtn)}</span></button>
        ${demo ? `<button class="btn-link" id="sample" type="button" style="justify-self:center">${esc(T.samplePhoto)}</button>` : ''}
      </div></main>${tabs('report')}</div>`);
    $('#rep').addEventListener('click', () => startReport(false));
    $('#gal').addEventListener('click', () => {
      if (!demo) return startGallery();
      // Presenter mode: show both photo-location cases without needing a real photo
      const sh = U.sheet(`<h2>${esc(T.galleryTitle)}</h2>
        <button type="button" class="btn btn-outline btn-lg" data-g="gps">${icon('pin')}${esc(T.demoGps)}</button>
        <button type="button" class="btn btn-outline btn-lg" data-g="nogps">${icon('image')}${esc(T.demoNoGps)}</button>
        <button type="button" class="btn btn-outline btn-lg" data-g="real">${icon('image')}${esc(T.pickReal)}</button>`, { label: T.galleryTitle });
      $$('[data-g]', sh.el).forEach((b) => b.addEventListener('click', () => {
        const g = b.dataset.g;
        U.closeSheet();
        if (g === 'real') return startGallery();
        galleryDraft(IJ.SAMPLE_PHOTOS[g === 'gps' ? 1 : 2], g === 'gps' ? Object.assign({}, IJ.DEMO_PHOTO_GPS) : null);
      }));
    });
    if (demo) $('#sample').addEventListener('click', () => startReport(true));
  };

  /* Road alerts from the ministry (CamDX sandbox snapshot, synthetic) */
  const SEV_ORDER = { WARNING: 0, WATCH: 1, INFO: 2 };
  const FROZEN = Date.parse('2026-12-02T09:00:00+07:00');
  const activeAlerts = () => ((IJ.CAMDX && IJ.CAMDX.alerts) || []).filter((a) => a.status === 'ACTIVE' && Date.parse(a.ends_at) >= FROZEN).sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
  function alertsSheet() {
    const list = activeAlerts();
    U.sheet(`<h2>${esc(T.alertsTitle)}</h2>
      ${list.length ? `<ul class="alert-list">${list.map((a) => `<li class="al-${esc(a.severity)}"><span class="al-ic">${icon('warning')}</span><div>
        <div class="chips">${U.chip('chip-al', T.alertType[a.alert_type] || a.alert_type)}${U.chip('chip-al-' + esc(a.severity), T.alertSev[a.severity] || a.severity)}</div>
        <b>${esc(a.title)}</b><small>${esc(T.alertWhen(U.fmtDate(a.starts_at), U.fmtDate(a.ends_at)))}</small></div></li>`).join('')}</ul>` : `<p>${esc(T.alertsEmpty)}</p>`}
      <p class="field-hint">${icon('info')} ${esc(T.camdxNote)}</p>
      <button class="btn btn-dark btn-lg" data-close>${esc(T.close)}</button>`, { label: T.alertsTitle });
  }

  /* ---------------- Report flow ---------------- */
  function pickPhoto(onPhoto, gallery) {
    const inp = document.getElementById(gallery ? 'galIn' : 'cam');
    inp.value = '';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      U.toast(T.photoProcessing);
      try {
        const ex = gallery ? await U.readExif(f) : null; // read before shrinking: the canvas drops EXIF
        const data = await U.shrinkPhoto(f);
        U.hideToast(); onPhoto(data, ex && ex.gps, ex && ex.date);
      } catch (e) { U.toast(T.photoError); }
    };
    inp.click();
  }
  /* Photo chosen from the phone: never assume the phone's current position. Ask (panel flow, 11 Dec 2026):
     photo has GPS -> ask to use it or pin;  no GPS -> ask to use current location or pin (20 m circle). */
  function galleryDraft(photo, gps, date) {
    IJ.draft = { photo, loc: null, locState: 'ask', onLoc: null, src: 'gallery', exif: gps && inCity(gps) ? gps : null, taken: date && date <= todayISO() ? date : null };
    location.hash = '#/c/rate';
  }
  function startGallery() { pickPhoto((data, gps, date) => galleryDraft(data, gps, date), true); }
  function startReport(sample) {
    const d = (IJ.draft = { photo: null, loc: null, locState: 'pending', onLoc: null, src: 'camera' });
    getLoc().then((p) => {
      if (IJ.draft !== d || d.locState === 'manual') return;
      if (inCity(p)) { d.loc = p; d.locState = 'ok'; } else { d.locState = 'fail'; }
      if (d.onLoc) d.onLoc();
    }).catch(() => {
      if (IJ.draft !== d || d.locState === 'manual') return;
      d.locState = 'fail';
      if (d.onLoc) d.onLoc();
    });
    if (sample) {
      d.photo = IJ.SAMPLE_PHOTOS[Math.floor(Date.now() / 1000) % IJ.SAMPLE_PHOTOS.length];
      location.hash = '#/c/rate';
      return;
    }
    pickPhoto((data) => { d.photo = data; location.hash = '#/c/rate'; });
  }

  C.rate = function () {
    if (needAuth()) return;
    const d = IJ.draft;
    if (!d || !d.photo) return location.replace('#/c');
    mount(`<div class="capp">${topTitle(T.rateTitle, '#/c', demoChip())}
      <main class="c-body"><div class="c-pad">
        <div class="rate-top" id="rt">
          <figure class="rate-photo" style="margin:0"><img id="ph" src="${esc(d.photo)}" alt="${esc(T.photoAlt)}"><button class="retake" id="retake" type="button">${icon('camera')}${esc(T.retake)}</button></figure>
          <div class="rate-map"><div id="rmap" class="map" role="application" aria-label="${esc(T.locTapHint)}"></div></div>
        </div>
        <div class="loc-line" id="ll" aria-live="polite"></div>
        <div class="q"><h2>${esc(T.kindQ)}</h2></div>
        <div class="kind-list" id="kl" role="radiogroup" aria-label="${esc(T.kindQ)}">${[1, 2, 3, 4].map((k) => `<button type="button" class="kind-card${d.kind === k ? ' picked' : ''}" data-kind="${k}" role="radio" aria-checked="${d.kind === k}">${kindArt(k)}<b>${esc(T.kinds[k])}</b></button>`).join('')}</div>
        <div class="q"><h2>${esc(T.q)}</h2><p>${esc(T.qHint)}</p></div>
        <div class="sev-list" id="sl" role="radiogroup" aria-label="${esc(T.q)}">${[1, 2].map((s) => `<button type="button" class="sev-card s${s}" data-sev="${s}" role="radio" aria-checked="false">${U.sevArt(s)}<span><b>${esc(T.sev[s][0])}</b><small>${esc(T.sev[s][1])}</small></span><i class="bar"></i></button>`).join('')}</div>
        ${d.src === 'gallery' ? `<label class="field" for="tk"><span>${esc(T.takenQ)}</span><input class="text-field" type="date" id="tk" max="${todayISO()}" value="${esc(d.taken || '')}"><small class="field-hint">${esc(d.taken ? T.takenFromPhoto : T.takenHint)}</small></label>` : `<p class="auto-date">${icon('clock')}<span>${esc(T.autoDate(U.fmtDate(Date.now()) + ' ' + U.fmtTime(Date.now())))}</span></p>`}
        <label class="field cmt" for="cmt"><span>${esc(T.commentLabel)}</span><textarea class="text-field" id="cmt" rows="2" maxlength="200" placeholder="${esc(T.commentPh)}"></textarea><small class="field-hint">${icon('shield')}${esc(T.commentNote)}</small></label>
        <button type="button" class="btn btn-primary btn-xl" id="send" disabled>${icon('send')}<span>${esc(T.sendBtn)}</span></button>
        <p class="safety">${icon('warning')}<span>${esc(T.safety)}</span></p>
      </div></main></div>`);
    const map = U.makeMap($('#rmap'), { zoom: 16, center: d.loc ? [d.loc.lat, d.loc.lng] : d.exif ? [d.exif.lat, d.exif.lng] : IJ.CENTER });
    const pin = L.divIcon({ className: 'pin-wrap', html: `<svg class="drop-pin" viewBox="0 0 24 30" aria-hidden="true"><use href="#i-droppin"/></svg>`, iconSize: [34, 44], iconAnchor: [17, 42] });
    let marker = null, circle = null, big = false;
    function bigMap(on) {
      big = on;
      $('#rt').classList.toggle('big', on);
      setTimeout(() => { map.invalidateSize(); if (d.loc) map.panTo([d.loc.lat, d.loc.lng], { animate: false }); }, 60);
      renderLoc();
    }
    function mark(p, radius, manual) {
      if (!marker) marker = L.marker([p.lat, p.lng], { icon: pin, keyboard: false, interactive: false }).addTo(map);
      else marker.setLatLng([p.lat, p.lng]);
      if (circle) { map.removeLayer(circle); circle = null; }
      if (radius) circle = L.circle([p.lat, p.lng], { radius, color: manual ? '#D62B1F' : '#2C6CB3', weight: manual ? 2 : 1, dashArray: manual ? '5 5' : null, fillOpacity: 0.12, interactive: false }).addTo(map);
    }
    // A manual pin means the pothole is within a 20 m circle around it (panel flowchart)
    function place(p, how) {
      d.loc = { lat: p.lat, lng: p.lng, acc: how === 'gps' ? (p.acc || 25) : how === 'manual' ? 20 : 0 };
      if (how === 'manual') d.locState = 'manual';
      if (how === 'photo') d.locState = 'photo';
      mark(p, how === 'gps' ? Math.min(d.loc.acc, 80) : how === 'manual' ? 20 : 0, how === 'manual');
      renderLoc();
    }
    function renderLoc() {
      const ll = $('#ll');
      if (!ll) return;
      const ready = !!d.loc && !['ask', 'pinning', 'pending'].includes(d.locState);
      $('#sl').classList.toggle('locked', !ready);
      $('#kl').classList.toggle('locked', !ready);
      syncSend();
      if (d.locState === 'ask') {
        // Always ask the citizen, whether or not the photo has GPS
        const r = d.exif && S.roadAt(d.exif);
        ll.className = 'loc-line ask';
        ll.innerHTML = `${icon(d.exif ? 'pin' : 'image')}<div><b>${esc(d.exif ? T.askGps(r ? r.name : T.locOtherRoad) : T.askNoGps)}</b>
          <div class="ask-btns">${d.exif ? `<button type="button" class="btn btn-dark btn-sm" id="aPhoto">${esc(T.usePhotoLoc)}</button>` : `<button type="button" class="btn btn-dark btn-sm" id="aNow">${esc(T.useNowLoc)}</button>`}
          <button type="button" class="btn btn-outline btn-sm" id="aPin">${esc(T.pinMyself)}</button></div></div>`;
        if (d.exif) { mark(d.exif, 0); map.setView([d.exif.lat, d.exif.lng], 17, { animate: false }); }
        const a1 = $('#aPhoto'), a2 = $('#aNow');
        if (a1) a1.addEventListener('click', () => place(d.exif, 'photo'));
        if (a2) a2.addEventListener('click', () => { d.locState = 'pending'; renderLoc(); useGps(); });
        $('#aPin').addEventListener('click', () => { d.locState = 'pinning'; d.loc = null; if (marker) { map.removeLayer(marker); marker = null; } bigMap(true); });
        return;
      }
      if (d.locState === 'pinning') {
        ll.className = 'loc-line';
        ll.innerHTML = `${icon('pin')}<div><b>${esc(T.pinHint)}</b></div>`;
        return;
      }
      if (d.locState === 'pending') {
        ll.className = 'loc-line';
        ll.innerHTML = `<span class="spin" style="color:var(--seen)"></span><div><b>${esc(T.locating)}</b></div>`;
        return;
      }
      if (!d.loc) {
        ll.className = 'loc-line warn';
        ll.innerHTML = `${icon('pin')}<div><b>${esc(T.locFail)}</b></div>`;
        if (!big) { big = true; $('#rt').classList.add('big'); setTimeout(() => map.invalidateSize(), 60); }
        return;
      }
      const r = S.roadAt(d.loc), au = S.authAt(d.loc);
      const sub = d.locState === 'manual' ? T.placedByHand : d.locState === 'photo' ? T.fromPhoto : T.accuracy(kh(Math.round(d.loc.acc || 25)));
      ll.className = 'loc-line';
      ll.innerHTML = `${icon('pin')}<div><b>${esc(au.name || (r ? r.name : T.locOtherRoad))}</b><small>${esc(sub)}</small><small class="auth-line">${icon('city')}${esc(T.respBy(authLabel(au.code, au.khan)))}</small></div><button type="button" class="btn-link" id="fix">${esc(big ? T.locDone : T.locWrong)}</button>`;
      $('#fix').addEventListener('click', () => bigMap(!big));
    }
    function useGps() {
      getLoc().then((p) => {
        if (IJ.draft !== d || d.locState !== 'pending') return;
        if (inCity(p)) { d.locState = 'ok'; place(p, 'gps'); map.setView([p.lat, p.lng], 17, { animate: false }); } else { d.locState = 'fail'; renderLoc(); }
      }).catch(() => { if (IJ.draft === d && d.locState === 'pending') { d.locState = 'fail'; renderLoc(); } });
    }
    map.on('click', (e) => { if (d.locState !== 'ask') place(e.latlng, 'manual'); });
    d.onLoc = () => {
      if (!$('#ll')) return;
      if (d.loc) { place(d.loc, d.locState === 'manual' ? 'manual' : 'gps'); map.setView([d.loc.lat, d.loc.lng], 17, { animate: false }); }
      else renderLoc();
    };
    if (d.locState === 'pending' || d.locState === 'ask') renderLoc(); else d.onLoc();

    $('#retake').addEventListener('click', () => {
      if (d.src === 'gallery') return pickPhoto((data, gps, date) => { galleryDraft(data, gps, date); U.cleanup(); C.rate(); }, true);
      pickPhoto((data) => { d.photo = data; $('#ph').src = data; });
    });
    // Choose a size (required), add a comment (optional), then send
    function syncSend() { const b = $('#send'); if (b) b.disabled = !d.sev || !d.kind; }
    $$('.kind-card').forEach((b) => b.addEventListener('click', () => {
      d.kind = +b.dataset.kind;
      $$('.kind-card').forEach((x) => { const on = x === b; x.classList.toggle('picked', on); x.setAttribute('aria-checked', on); });
      syncSend();
    }));
    $$('.sev-card').forEach((b) => b.addEventListener('click', () => {
      d.sev = +b.dataset.sev;
      $$('.sev-card').forEach((x) => { const on = x === b; x.classList.toggle('picked', on); x.setAttribute('aria-checked', on); });
      syncSend();
    }));
    let sent = false;
    $('#send').addEventListener('click', () => {
      if (sent) return;
      if (S.citizenState() !== 'ok') { IJ.draft = null; location.replace('#/c/login'); return; }
      if (!d.kind) { U.toast(T.needKind); return; }
      if (!d.sev) { U.toast(T.needSize); return; }
      const tk = $('#tk');
      if (tk && !tk.value) { U.toast(T.needDate); tk.focus(); return; }
      if (tk && tk.value > todayISO()) { U.toast(T.badDate); tk.focus(); return; }
      if (!d.loc || ['ask', 'pinning', 'pending'].includes(d.locState)) { U.toast(d.locState === 'pending' ? T.locating : T.needLoc); if (d.locState === 'fail' && !big) bigMap(true); return; }
      sent = true;
      const res = S.addReport({ lat: d.loc.lat, lng: d.loc.lng, sev: d.sev, kind: d.kind, takenAt: tk ? new Date(tk.value + 'T12:00:00').getTime() : Date.now(), photo: d.photo, comment: $('#cmt').value });
      if (!res.saved) U.toast(T.notSaved); else if (res.lostPhoto) U.toast(T.storageFull);
      IJ.lastSent = { clusterId: res.cluster.id, subId: res.sub.id };
      IJ.draft = null;
      try { if (navigator.vibrate) navigator.vibrate(80); } catch (e) { }
      U.later(() => { location.replace('#/c/sent'); }, 220);
    });
  };

  /* ---------------- Sent ---------------- */
  C.sent = function () {
    if (needAuth()) return;
    const ls = IJ.lastSent;
    const c = ls && S.cluster(ls.clusterId);
    const sub = ls && S.subs().find((s) => s.id === ls.subId);
    if (!c || !sub) return location.replace('#/c');
    const others = c.count - 1;
    const r = S.road(c.road);
    const url = location.origin + location.pathname;
    const tg = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(T.shareText)}`;
    mount(`<div class="capp"><header class="c-top"><span style="flex:1"></span><a class="icon-btn" href="#/c" aria-label="${esc(T.close)}">${icon('close')}</a></header>
      <main class="c-body"><div class="c-pad sent">
        <div class="tick">${icon('check')}</div>
        <h1>${esc(T.sentTitle)}</h1>
        ${others > 0 ? `<div class="sent-count">${icon('people')}<b>${kh(c.count)}</b></div><p class="sent-text">${esc(T.sentMany(kh(others)))}</p>` : `<p class="sent-text">${esc(T.sentFirst)}</p>`}
        <div class="sent-card"><img src="${esc(sub.photo || S.photoOf(c))}" alt=""><div><b>${esc(nameOf(c))}</b><div class="chips">${kindChip(sub.kind ? sub : c)}${U.sevChip(sub.sev)}${U.chip('chip-new', T.status.new)}</div>${authLine(c)}</div></div>
        <p class="sent-next">${esc(T.sentNext)}</p>
        <div class="stack">
          <a class="btn btn-tg btn-lg" href="${esc(tg)}" target="_blank" rel="noopener">${icon('send')}${esc(T.shareTg)}</a>
          <a class="btn btn-outline btn-lg" href="#/c">${esc(T.backMap)}</a>
          <a class="btn-link" href="#/c/mine" style="justify-self:center">${esc(T.viewMine)}</a>
        </div>
      </div></main></div>`);
  };

  /* ---------------- My reports ---------------- */
  /* Timeline (panel, 11 Dec 2026): sent -> authority saw it -> fixed -> verified by the reporter (optional) */
  function track(sub, c) {
    const on = c.status === 'fixed' && sub.verified ? 5 : { new: 1, seen: 2, prog: 3, fixed: 4 }[c.status];
    const steps = [
      ['clock', T.status.new, sub.at],
      ['eye', T.status.seen, c.seenAt],
      ['refresh', T.status.prog, c.progAt],
      ['check', T.status.fixed, c.fixedAt],
      ['shield', T.status.verified, sub.verified]
    ];
    return `<ol class="track"><span class="fill" style="width:${((on - 1) / 4) * 80}%"></span>${steps.map(([ic, l, ts], i) =>
      `<li class="k${i + 1}${i < on ? ' on' : ''}"><span class="dot">${icon(ic)}</span>${esc(l)}${i < on && ts ? `<small>${U.fmtDate(ts)}</small>` : ''}</li>`).join('')}</ol>`;
  }
  /* Delete only while "sent"; afterwards say why it cannot be deleted */
  function footRight(sub) {
    return S.canDelete(sub)
      ? `<button type="button" class="del" data-del="${esc(sub.id)}">${icon('trash')}${esc(T.del)}</button>`
      : '';
  }
  function repCard(sub) {
    const c = S.cluster(sub.cluster);
    if (!c) return '';
    const r = S.road(c.road);
    const photo = sub.photo || S.photoOf(c);
    if (c.hidden) {
      // Hidden by an admin: the reporter still sees the report and why it is not on the public map
      return `<article class="rep-card"><div class="rep-row"><img src="${esc(photo)}" alt=""><div><b>${esc(nameOf(c))}</b><small>${esc(T.reportedOn(U.fmtDate(sub.at)) + takenNote(sub))}</small>${authLine(c)}<div class="rep-chips">${kindChip(sub.kind ? sub : c)}${U.sevChip(sub.sev)}${U.chip('chip-hidden', T.statusHidden)}${sub.sample ? U.chip('chip-sample', T.sampleTag) : ''}</div></div></div>
        <p class="note red">${icon('warning')}<span>${esc(T.hiddenWhy(T.hideReasons[c.hidden.reason] || c.hidden.reason))}</span></p>
        <div class="rep-foot"><span></span>${footRight(sub)}</div></article>`;
    }
    const media = c.status === 'fixed' && c.after
      ? `<div class="ba"><figure><img src="${esc(photo)}" alt=""><figcaption>${esc(T.before)}</figcaption></figure><figure><img src="${esc(c.after)}" alt=""><figcaption>${esc(T.after)}</figcaption></figure></div>
         <div><b style="font-size:17px">${esc(nameOf(c))}</b><div class="rep-chips">${kindChip(sub.kind ? sub : c)}${U.sevChip(sub.sev)}${U.chip('chip-fixed', T.status.fixed)}${sub.sample ? U.chip('chip-sample', T.sampleTag) : ''}</div></div>`
      : `<div class="rep-row"><img src="${esc(photo)}" alt=""><div><b>${esc(nameOf(c))}</b><small>${esc(T.reportedOn(U.fmtDate(sub.at)) + takenNote(sub))}</small>${authLine(c)}<div class="rep-chips">${kindChip(sub.kind ? sub : c)}${U.sevChip(sub.sev)}${U.chip('chip-' + c.status, T.status[c.status])}${sub.sample ? U.chip('chip-sample', T.sampleTag) : ''}</div></div></div>`;
    const verify = c.status === 'fixed' && !sub.verified
      ? `<div class="verify"><button type="button" class="btn btn-green btn-block" data-ver="${esc(sub.id)}">${icon('shield')}${esc(T.verifyBtn)}</button><small>${esc(T.verifyHint)}</small></div>` : '';
    return `<article class="rep-card">${media}${track(sub, c)}${verify}
      <div class="rep-foot"><span>${icon('people', '')} ${esc(T.peopleReported(kh(c.count)))}</span>${footRight(sub)}</div></article>`;
  }
  C.mine = function () {
    if (needAuth()) return;
    const subs = S.mySubs().filter((s) => S.cluster(s.cluster));
    mount(`<div class="capp">${topTitle(T.mineTitle, '#/c/account', demoChip())}
      <main class="c-body"><div class="c-pad">${anonNote()}
        ${subs.length ? `<div class="page-head"><span>${esc(T.mineCount(kh(subs.length)))}</span><span>${esc(T.savedOnDevice)}</span></div>${subs.map(repCard).join('')}`
        : `<div class="empty"><div class="empty-art">${icon('camera')}</div><h3>${esc(T.mineEmptyTitle)}</h3><p>${esc(T.mineEmptyText)}</p>
             <a class="btn btn-primary btn-lg" href="#/c">${icon('camera')}${esc(T.reportBtn)}</a></div>`}
      </div></main>${tabs('acc')}</div>`);
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const undo = S.deleteSub(b.dataset.del);
      if (!undo) { U.toast(T.noDelete); C.mine(); return; }
      C.mine();
      U.toast(T.deleted, { label: T.undo, fn: () => { undo(); if (location.hash === '#/c/mine') C.mine(); } });
    }));
    $$('[data-ver]').forEach((b) => b.addEventListener('click', () => {
      if (S.verifyFix(b.dataset.ver)) U.toast(T.verifiedToast);
      const y = window.scrollY; C.mine(); window.scrollTo(0, y);
    }));
  };

  /* ---------------- Dashboard (public): every report on the map, by status and by the authority that looks after the road.
     Redrawn on every visit and whenever the reports change in another tab of this browser. ---------------- */
  const ST_COL = { new: '#B42318', seen: '#2C6CB3', prog: '#B47A00', fixed: '#17945A' };
  const AU_COL = { MPWT: '#2C6CB3', MRD: '#7A8590', PPCA: '#E08A1E' };
  function donut(parts, total, label, size) {
    const R = 50, L = 2 * Math.PI * R, live = parts.filter((p) => p.v > 0);
    const ls = String(label).split('|'), y0 = ls.length > 1 ? 64 : 72;
    let off = 0;
    const segs = live.map((p) => {
      const len = total ? (p.v / total) * L : 0;
      const out = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${p.c}" stroke-width="22" stroke-dasharray="${Math.max(0, len - (live.length > 1 ? 2 : 0)).toFixed(1)} ${L.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 70 70)"/>`;
      off += len; return out;
    }).join('');
    return `<svg viewBox="0 0 140 140" width="${size}" height="${size}" role="img" aria-label="${esc(ls.join(' ') + ' ' + total)}"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#E6EAEE" stroke-width="22"/>${segs}<text x="70" y="${y0}" text-anchor="middle" font-size="28" font-weight="700" fill="currentColor">${kh(total)}</text>${ls.map((t, i) => `<text x="70" y="${y0 + 20 + i * 14}" text-anchor="middle" font-size="12" fill="#5F6973">${esc(t)}</text>`).join('')}</svg>`;
  }
  C.dash = function () {
    const prov = C.dashProv || 'pp';
    const all = S.clusters();
    const n = { new: 0, seen: 0, prog: 0, fixed: 0 };
    all.forEach((c) => { n[c.status] = (n[c.status] || 0) + 1; });
    const open = all.filter((c) => c.status !== 'fixed');
    const au = { MPWT: 0, MRD: 0, PPCA: 0 }, byKhan = {};
    open.forEach((c) => { const a = au[c.auth] != null ? c.auth : 'PPCA'; au[a] += 1; if (a === 'PPCA') byKhan[c.khan || '-'] = (byKhan[c.khan || '-'] || 0) + 1; });
    const khRows = Object.entries(byKhan).sort((a, b) => b[1] - a[1]);
    const ST = ['new', 'seen', 'prog', 'fixed'], AU = ['MPWT', 'MRD', 'PPCA'];
    const body = prov !== 'pp' ? `<div class="empty"><div class="empty-art">${icon('chart')}</div><h3>${esc(T.dashNoData)}</h3></div>` : `
        <section class="d-card"><div class="d-head"><b>${esc(T.dashAll)}</b><small>${esc(T.dashUpdated(U.fmtTime(Date.now())))}</small></div>
          <div class="d-chart">${donut(ST.map((k) => ({ v: n[k], c: ST_COL[k] })), all.length, T.dashCases, 200)}</div>
          <div class="d-grid">${ST.map((k) => `<div class="d-stat"><span><i style="background:${ST_COL[k]}"></i>${esc(T.status[k])}</span><b>${kh(n[k])}</b></div>`).join('')}</div></section>
        <section class="d-card"><div class="d-head"><b>${esc(T.dashByAuth)}</b></div>
          <div class="d-row">${donut(AU.map((k) => ({ v: au[k], c: AU_COL[k] })), open.length, T.dashOpen, 130)}
            <ul class="d-legend">${AU.map((k) => `<li><i style="background:${AU_COL[k]}"></i><span>${esc(T.authShort[k])}</span><b>${kh(au[k])}</b></li>`).join('')}</ul></div>
          ${khRows.length ? `<div class="d-khans"><small>${esc(T.dashKhans)}</small>${khRows.map(([k, v]) => `<div><span>${esc(S.khan(k) ? T.khanOffice(S.khan(k).name) : T.dashKhanUnknown)}</span><b>${kh(v)}</b></div>`).join('')}</div>` : ''}
          <p class="field-hint">${esc(T.dashAuthSrc)}</p></section>`;
    mount(`<div class="capp">${topTitle(T.dashTitle, null, demoChip())}
      <main class="c-body"><div class="c-pad">
        <label class="field" for="prov"><span>${esc(T.dashProv)}</span><select class="text-field" id="prov">${[['pp', T.provPP], ['kd', T.provKD], ['sr', T.provSR]].map(([v, l]) => `<option value="${v}"${v === prov ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        ${body}
      </div></main>${tabs('dash')}</div>`);
    $('#prov').addEventListener('change', (e) => { C.dashProv = e.target.value; C.dash(); });
  };
  window.addEventListener('storage', () => { if (location.hash === '#/c/dash') C.dash(); });

  /* Account page when reporting without an account */
  function anonAccount() {
    mount(`<div class="capp">${topTitle(T.accTitle, null, demoChip())}
      <main class="c-body"><div class="c-pad">
        <div class="profile"><span class="avatar">${icon('user')}</span><div><b>${esc(T.anonName)}</b><small>${esc(T.anonHint)}</small></div></div>
        ${anonNote()}
        <nav class="menu">
          <a href="#/c/mine">${icon('list')}<span>${esc(T.accReports)}</span><span class="chip chip-new" style="margin-left:auto">${kh(S.mySubs().filter((x) => S.cluster(x.cluster)).length)}</span></a>
          <button type="button" id="terms">${icon('info')}<span>${esc(T.accTerms)}</span>${icon('chev', 'chev')}</button>
          <a href="#/">${icon('home')}<span>${esc(T.accHome)}</span>${icon('chev', 'chev')}</a>
        </nav>
        <p class="copy">${esc(T.copyright)}</p>
      </div></main>${tabs('acc')}</div>`);
    $('#terms').addEventListener('click', C.termsSheet);
  }

  /* ---------------- Account ---------------- */
  C.account = function () {
    if (needAuth()) return;
    const s = S.session();
    if (s.anon) return anonAccount();
    const n = S.mySubs().filter((x) => S.cluster(x.cluster)).length;
    mount(`<div class="capp">${topTitle(T.accTitle, null, demoChip())}
      <main class="c-body"><div class="c-pad">
        <div class="profile"><span class="avatar">${icon('user')}</span><div><b>${esc(T.countryCode)} ${esc(U.maskPhone(s.phone))}</b><small>${icon('check')}${esc(T.accVerified)}</small></div></div>
        <div class="consent-card">${icon('shield')}<span>${esc(T.accConsentOn(U.fmtDate(s.consentAt)))}</span></div>
        <nav class="menu">
          <a href="#/c/mine">${icon('list')}<span>${esc(T.accReports)}</span><span class="chip chip-new" style="margin-left:auto">${kh(n)}</span></a>
          <button type="button" id="terms">${icon('info')}<span>${esc(T.accTerms)}</span>${icon('chev', 'chev')}</button>
          <a href="#/">${icon('home')}<span>${esc(T.accHome)}</span>${icon('chev', 'chev')}</a>
        </nav>
        <button type="button" class="btn btn-outline btn-lg" id="out">${icon('logout')}${esc(T.accLogout)}</button>
        <div class="danger-zone">
          <button type="button" class="btn btn-ghost-danger btn-lg" id="wd">${icon('trash')}${esc(T.accWithdraw)}</button>
          <div class="danger-box" id="wdBox" hidden><span>${esc(T.accWithdrawWarn)}</span><button type="button" class="btn btn-danger" id="wdGo">${esc(T.accWithdrawConfirm)}</button></div>
        </div>
        <p class="note blue">${icon('info')}<span>${esc(T.accDemo)}</span></p>
        <p class="copy">${esc(T.copyright)}</p>
      </div></main>${tabs('acc')}</div>`);
    $('#terms').addEventListener('click', C.termsSheet);
    $('#out').addEventListener('click', () => { S.logout(); IJ.draft = null; IJ.lastSent = null; U.toast(T.accLoggedOut); location.hash = '#/'; });
    $('#wd').addEventListener('click', () => { const b = $('#wdBox'); b.hidden = !b.hidden; if (!b.hidden) $('#wdGo').focus(); });
    $('#wdGo').addEventListener('click', () => { S.withdraw(); IJ.draft = null; IJ.lastSent = null; U.toast(T.accWithdrawn); location.hash = '#/'; });
  };
})();
