/* Indrajal. Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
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
      html: `<span class="pin pin-s${c.sev}${c.status === 'seen' ? ' pin-seen' : ''}" style="width:${size}px;height:${size}px">${kh(c.count)}</span>`,
      iconSize: [size, size], iconAnchor: [size / 2, size / 2]
    });
  }
  function heatPoints(list) {
    return list.filter((c) => c.status !== 'fixed').map((c) => [c.lat, c.lng, Math.min(1, (c.count * c.sev) / 18 + 0.15)]);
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

  /* Severity illustration used on the rating cards */
  function sevArt(sev) {
    const r = { 1: [9, 5], 2: [15, 8], 3: [22, 12] }[sev];
    const warn = sev === 3 ? '<path d="M50 6l9 16H41z" fill="#fff" stroke="#1B1F23" stroke-width="1.5" stroke-linejoin="round"/><path d="M50 12v5" stroke="#1B1F23" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="19.6" r="1.1" fill="#1B1F23"/>' : '';
    const wheel = sev === 2 ? '<circle cx="50" cy="15" r="8" fill="none" stroke="#fff" stroke-width="2"/><circle cx="50" cy="15" r="2" fill="#fff"/><path d="M50 7v16M42 15h16" stroke="#fff" stroke-width="1"/>' : '';
    const hand = sev === 1 ? '<path d="M45 22v-8.5a1.6 1.6 0 0 1 3.2 0V12a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3.2 0v1.6a1.5 1.5 0 0 1 3 0V20c0 3-2 5.2-5.4 5.2h-1.5c-2 0-3.2-.9-4.2-2.2l-2.8-3.6a1.4 1.4 0 0 1 2.2-1.7z" fill="#fff"/>' : '';
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="14" fill="#3B4249"/>
      <path d="M2 46h60" stroke="#F2C230" stroke-width="2.2" stroke-dasharray="8 6"/>
      <ellipse cx="30" cy="40" rx="${r[0] + 3}" ry="${r[1] + 2}" fill="#5E666E"/><ellipse cx="30" cy="40" rx="${r[0]}" ry="${r[1]}" fill="#16191C"/>${warn}${wheel}${hand}</svg>`;
  }

  const sevName = (s) => T.sev[s][0];
  const chip = (cls, txt) => `<span class="chip ${cls}">${esc(txt)}</span>`;
  const sevChip = (s) => chip('chip-s' + s, sevName(s));

  IJ.ui = { kh, toLatinDigits, fmtDate, fmtTime, daysSince, esc, icon, $, $$, fmtPhone, maskPhone, toast, hideToast, sheet, closeSheet, sheetOpen, makeMap, pinIcon, heatLayer, heatPoints, meIcon, later, cleanup, shrinkPhoto, sevArt, sevName, chip, sevChip };
})();
