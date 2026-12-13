/* GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
/* Shared UI helpers: Khmer numbers/dates, icons, toast, bottom sheet, maps, photos. */
(function () {
  const IJ = window.IJ;
  const KD = '០១២៣៤៥៦៧៨៩';
  const kh = (v) => String(v).replace(/[0-9]/g, (d) => KD[d]);
  const toLatinDigits = (v) => String(v).replace(/[០-៩]/g, (d) => String(KD.indexOf(d)));
  const MONTHS = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
  const fmtDate = (ts) => { const d = new Date(ts); return `${kh(d.getDate())} ${MONTHS[d.getMonth()]} ${kh(d.getFullYear())}`; };
  const fmtTime = (ts) => { const d = new Date(ts); return kh(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`); };
  const daysSince = (ts) => Math.max(0, Math.floor((Date.now() - ts) / 86400000));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* Phone formatting: 012345678 -> ០១២ ៣៤៥ ៦៧៨ */
  function fmtPhone(p) {
    const d = String(p || '').replace(/\D/g, '');
    const g = d.length === 10 ? [d.slice(0, 3), d.slice(3, 6), d.slice(6)] : [d.slice(0, 3), d.slice(3, 6), d.slice(6)];
    return kh(g.filter(Boolean).join(' '));
  }
  function maskPhone(p) {
    const d = String(p || '').replace(/\D/g, '');
    if (d.length < 6) return fmtPhone(d);
    return kh(d.slice(0, 3)) + ' ••• ' + kh(d.slice(-3));
  }

  /* ---------- toast ---------- */
  let toastTimer = null;
  function toast(msg, action) {
    const el = $('#toast');
    if (!el) return;
    clearTimeout(toastTimer);
    el.innerHTML = `<span>${esc(msg)}</span>` + (action ? `<button type="button" class="toast-act">${esc(action.label)}</button>` : '');
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('show'));
    if (action) $('.toast-act', el).onclick = () => { hideToast(); action.fn(); };
    toastTimer = setTimeout(hideToast, action ? 6000 : 3200);
  }
  function hideToast() {
    const el = $('#toast');
    if (!el) return;
    el.classList.remove('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 250);
  }

  /* ---------- bottom sheet / dialog ---------- */
  let openSheet = null;
  function sheet(html, opts) {
    opts = opts || {};
    closeSheet();
    hideToast();
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap' + (opts.cls ? ' ' + opts.cls : '');
    wrap.innerHTML = `<div class="sheet-scrim" data-close></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(opts.label || '')}">
        <div class="sheet-grip" aria-hidden="true"></div>
        <button type="button" class="sheet-x" data-close aria-label="${esc(T.close)}">${icon('close')}</button>
        <div class="sheet-body">${html}</div>
      </div>`;
    document.body.appendChild(wrap);
    const onKey = (e) => { if (e.key === 'Escape') closeSheet(); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
    requestAnimationFrame(() => wrap.classList.add('show'));
    openSheet = { wrap, onKey, onClose: opts.onClose };
    const f = wrap.querySelector('.sheet-body button, .sheet-body a, .sheet-body input');
    setTimeout(() => (f || wrap.querySelector('.sheet-x')).focus({ preventScroll: true }), 60);
    return { el: wrap.querySelector('.sheet-body'), close: closeSheet };
  }
  function closeSheet() {
    if (!openSheet) return;
    const { wrap, onKey, onClose } = openSheet;
    openSheet = null;
    document.removeEventListener('keydown', onKey);
    wrap.classList.remove('show');
    setTimeout(() => wrap.remove(), 220);
    if (onClose) onClose();
  }
  const sheetOpen = () => !!openSheet;

  /* ---------- maps ---------- */
  const maps = [];
  const timers = [];
  function makeMap(el, opts) {
    opts = opts || {};
    const m = L.map(el, {
      zoomControl: false,
      attributionControl: true,
      tap: true,
      preferCanvas: false,
      minZoom: 11,
      maxZoom: 18,
      maxBounds: [[11.38, 104.70], [11.75, 105.10]],
      maxBoundsViscosity: 0.8
    }).setView(opts.center || IJ.CENTER, opts.zoom || 13);
    m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© អ្នករួមចំណែក <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).on('tileerror', () => el.classList.add('tiles-off')).addTo(m);
    if (opts.zoomControl) L.control.zoom({ position: 'bottomright', zoomInTitle: 'ពង្រីក', zoomOutTitle: 'បង្រួម' }).addTo(m);
    maps.push(m);
    return m;
  }
  function pinIcon(c) {
    if (c.status === 'fixed') {
      return L.divIcon({ className: 'pin-wrap', html: `<span class="pin pin-fx">${icon('check')}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });
    }
    const size = Math.round(28 + Math.min(c.count, 12) * 1.4);
    return L.divIcon({
      className: 'pin-wrap',
      html: `<span class="pin pin-s${c.sev}${c.status === 'seen' || c.status === 'prog' ? ' pin-seen' : ''}" style="width:${size}px;height:${size}px">${kh(c.count)}</span>`,
      iconSize: [size, size], iconAnchor: [size / 2, size / 2]
    });
  }
  function heatPoints(list) {
    return list.filter((c) => c.status !== 'fixed').map((c) => [c.lat, c.lng, Math.min(1, (c.count * c.sev) / 12 + 0.15)]);
  }
  function heatLayer(list) {
    return L.heatLayer(heatPoints(list), {
      radius: 30, blur: 24, maxZoom: 15, minOpacity: 0.35,
      gradient: { 0.25: '#F6CF3F', 0.55: '#EE8A1A', 0.85: '#D92B1E' }
    });
  }
  function meIcon() { return L.divIcon({ className: 'pin-wrap', html: '<span class="me-dot"></span>', iconSize: [18, 18], iconAnchor: [9, 9] }); }

  function later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; }
  function cleanup() {
    // A zoom animation still running when the map is removed would fire on a dead map (Leaflet binds its
    // transition-end timer early, but skips it when _animatingZoom is false), so stop it first.
    maps.splice(0).forEach((m) => { try { m.stop(); m._animatingZoom = false; m.remove(); } catch (e) { } });
    timers.splice(0).forEach(clearTimeout);
    closeSheet();
  }

  /* ---------- photos ---------- */
  function loadImage(src) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  }
  function readFile(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }
  /* Shrink on the phone: about 720 px, JPEG. Drawing to canvas also drops EXIF data. */
  async function shrinkPhoto(file, max) {
    max = max || 720;
    const url = URL.createObjectURL(file);
    let im;
    try { im = await loadImage(url); }
    catch (e) { im = await loadImage(await readFile(file)); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#777'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(im, 0, 0, w, h);
    return cv.toDataURL('image/jpeg', 0.72);
  }

  /* Live Phnom Penh weather (MEF DataEF public API, no key). One request per page load; null if slow or offline. */
  const WX_URL = 'https://data.mef.gov.kh/api/v1/realtime-api/weather';
  const WXK = { 1000: 'sun', 1003: 'pcloud', 1006: 'cloud', 1009: 'cloud', 1030: 'fog', 1135: 'fog', 1147: 'fog', 1063: 'patchy', 1150: 'light', 1153: 'light', 1180: 'light', 1183: 'light', 1240: 'light', 1186: 'mod', 1189: 'mod', 1243: 'mod', 1192: 'heavy', 1195: 'heavy', 1246: 'heavy', 1087: 'thunder', 1273: 'thunder', 1276: 'thunder' };
  const RAIN = ['patchy', 'light', 'mod', 'heavy', 'thunder'];
  let wxP = null;
  function weather() {
    if (!wxP) {
      wxP = Promise.race([
        fetch(WX_URL).then((r) => (r.ok ? r.json() : null)).then((j) => {
          const d = j && j.data && j.data.find((x) => /phnom penh/i.test(x.name));
          if (!d) return null;
          let kind = WXK[d.condition && d.condition.code] || null;
          if (kind === 'sun' && !d.is_day) kind = 'clear';
          return { temp: d.temp_c, kind, text: (d.condition && d.condition.text) || '', rain: RAIN.includes(kind) || d.precip_mm > 0.2, mm: d.precip_mm, updated: d.last_updated };
        }),
        new Promise((r) => setTimeout(() => r(null), 6000))
      ]).catch(() => null);
    }
    return wxP;
  }
  /* "Patchy rain nearby" has no Khmer label on purpose: the line shows only place and temperature (the rain note stays). */
  const wxLabel = (w) => (w.kind === 'patchy' ? '' : (w.kind && T.wxCond[w.kind]) || w.text);

  /* Size illustration on the cards: the pothole next to a motorbike tyre (1 = smaller, 2 = bigger) */
  function sevArt(sev) {
    const r = sev === 2 ? [21, 11] : [8, 4.5];
    const warn = sev === 2 ? '<path d="M14 6l8 14H6z" fill="#fff" stroke="#1B1F23" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 11v4.5" stroke="#1B1F23" stroke-width="2" stroke-linecap="round"/><circle cx="14" cy="17.8" r="1.1" fill="#1B1F23"/>' : '';
    const tyre = '<circle cx="48" cy="17" r="10" fill="none" stroke="#fff" stroke-width="3"/><circle cx="48" cy="17" r="3" fill="#fff"/>';
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="14" fill="#3B4249"/>
      <path d="M2 54h60" stroke="#F2C230" stroke-width="2.2" stroke-dasharray="8 6"/>
      <ellipse cx="30" cy="42" rx="${r[0] + 3}" ry="${r[1] + 2}" fill="#5E666E"/><ellipse cx="30" cy="42" rx="${r[0]}" ry="${r[1]}" fill="#16191C"/>${tyre}${warn}</svg>`;
  }

  /* GPS inside a JPEG photo (EXIF). Read from the original file, before shrinking (the canvas drops EXIF).
     Returns {lat, lng} or null. Any problem (HEIC, no EXIF, stripped by the phone or a chat app) counts as "no GPS". */
  async function readExif(file) {
    try {
      const buf = await file.slice(0, 256 * 1024).arrayBuffer();
      const v = new DataView(buf);
      if (v.getUint16(0) !== 0xFFD8) return null;
      let o = 2;
      while (o + 4 < v.byteLength) {
        const marker = v.getUint16(o), len = v.getUint16(o + 2);
        if (marker === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) return { gps: safe(() => gpsFromTiff(v, o + 10)), date: safe(() => dateFromTiff(v, o + 10)) };
        if ((marker & 0xFF00) !== 0xFF00) return null;
        o += 2 + len;
      }
    } catch (e) { }
    return null;
  }
  const safe = (f) => { try { return f(); } catch (e) { return null; } };
  async function readGps(file) { const e = await readExif(file); return e && e.gps; }
  /* Day the photo was taken (EXIF DateTimeOriginal, else DateTime) as "YYYY-MM-DD", or null */
  function dateFromTiff(v, t) {
    const le = v.getUint16(t) === 0x4949;
    const u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
    const entries = (ifd) => { const n = u16(t + ifd), out = {}; for (let i = 0; i < n; i++) { const e = t + ifd + 2 + i * 12; out[u16(e)] = e; } return out; };
    const ifd0 = entries(u32(t + 4));
    const ex = ifd0[0x8769] ? entries(u32(ifd0[0x8769] + 8)) : {};
    const e = ex[0x9003] || ifd0[0x0132];
    if (!e) return null;
    const p = t + u32(e + 8); let s = '';
    for (let i = 0; i < 10; i++) s += String.fromCharCode(v.getUint8(p + i));
    const m = /^(\d{4}):(\d\d):(\d\d)$/.exec(s);
    return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
  }
  function gpsFromTiff(v, t) {
    const le = v.getUint16(t) === 0x4949;
    const u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
    const entries = (ifd) => { const n = u16(t + ifd), out = {}; for (let i = 0; i < n; i++) { const e = t + ifd + 2 + i * 12; out[u16(e)] = e; } return out; };
    const ifd0 = entries(u32(t + 4));
    if (!ifd0[0x8825]) return null;
    const g = entries(u32(ifd0[0x8825] + 8));
    if (!g[2] || !g[4]) return null;
    const rat = (e) => { const p = t + u32(e + 8); const r = (i) => u32(p + i * 8) / (u32(p + i * 8 + 4) || 1); return r(0) + r(1) / 60 + r(2) / 3600; };
    const ref = (e) => (e ? String.fromCharCode(v.getUint8(e + 8)) : '');
    let lat = rat(g[2]), lng = rat(g[4]);
    if (ref(g[1]) === 'S') lat = -lat;
    if (ref(g[3]) === 'W') lng = -lng;
    return isFinite(lat) && isFinite(lng) && (lat || lng) ? { lat, lng } : null;
  }

  const sevName = (s) => T.sev[s][0];
  const chip = (cls, txt) => `<span class="chip ${cls}">${esc(txt)}</span>`;
  const sevChip = (s) => chip('chip-s' + s, sevName(s));

  IJ.ui = { kh, toLatinDigits, fmtDate, fmtTime, daysSince, esc, icon, $, $$, fmtPhone, maskPhone, toast, hideToast, sheet, closeSheet, sheetOpen, makeMap, pinIcon, heatLayer, heatPoints, meIcon, later, cleanup, shrinkPhoto, readGps, readExif, weather, wxLabel, sevArt, sevName, chip, sevChip };
})();
