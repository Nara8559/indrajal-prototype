/* GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
/* Trip planner (prototype): one mock trip with 3 route options, mock alerts from several sources, and a car that drives the route. */
(function () {
  const IJ = window.IJ, U = IJ.ui;
  const { kh, esc, icon, $ } = U;

  const TT = {
    btn: 'ដំណើរ', title: 'ផែនការធ្វើដំណើរ', from: 'ចាប់ផ្ដើម', to: 'គោលដៅ', swap: 'ប្ដូរទិស', pick: 'ជម្រើសផ្លូវ',
    reco: 'ណែនាំ', min: 'នាទី', km: 'គ.ម.', none: 'គ្មានបញ្ហាលើផ្លូវនេះ', late: (n) => `យឺត +${kh(n)} នាទី`,
    src: 'ប្រភពព័ត៌មាន៖', start: 'ចាប់ផ្ដើមធ្វើដំណើរ', end: 'បញ្ចប់', pause: 'ផ្អាក', go: 'បន្ត', again: 'ធ្វើម្ដងទៀត',
    speed: (n) => `ល្បឿន ${kh(n)}×`, left: (m, k) => `នៅសល់ ${kh(m)} នាទី · ${kh(k)} គ.ម.`,
    ahead: (d, t) => `ពីមុខ ${kh(d)} ម៉ែត្រ៖ ${t}`, clear: 'ផ្លូវមុខល្អ អាចបន្តធ្វើដំណើរ', passed: (t) => `បានឆ្លងកាត់៖ ${t}`,
    noVoice: 'ឧបករណ៍នេះមិនមានសំឡេងខ្មែរ សូមមើលអក្សរជំនួស', voiceOn: 'បិទសំឡេង', voiceOff: 'បើកសំឡេង', kmh: (n) => `ល្បឿន ${kh(n)} គ.ម./ម៉.`,
    arrived: (p) => `បានមកដល់ ${p} ហើយ`, close: 'បិទ', find: 'ស្វែងរកផ្លូវ', back: 'ត្រឡប់ក្រោយ', pickHint: 'ជ្រើសរើសចំណុចចាប់ផ្ដើម និងគោលដៅ',
    names: ['ផ្លូវខ្លីបំផុត', 'ផ្លូវរលោង', 'ជៀសហានិភ័យ'],
    desc: ['ខ្លីជាងគេ ប៉ុន្តែមានបញ្ហាច្រើន', 'ជៀសផ្លូវគ្រលុកភាគច្រើន', 'មានហានិភ័យតិចបំផុត'],
    kind: { accident: 'តំបន់ងាយកើតគ្រោះថ្នាក់', build: 'សាងសង់ផ្លូវ', pothole: 'ផ្លូវគ្រលុក', flood: 'ទឹកលិចផ្លូវ', traffic: 'ចរាចរណ៍ស្ទះ' },
    source: { police: 'ប៉ូលិសចរាចរណ៍', stats: 'ទិន្នន័យគ្រោះថ្នាក់ចរាចរណ៍កន្លងមក', mpwt: 'ក្រសួងសាធារណការ និងដឹកជញ្ជូន', gr4all: 'ពលរដ្ឋ (GR4ALL)', wx: 'ទិន្នន័យអាកាសធាតុ' }
  };
  const KIND = { accident: { c: '#C42A1E', i: 'warning' }, build: { c: '#B47A00', i: 'cone' }, pothole: { c: '#E8730C', i: 'droppin' }, flood: { c: '#2C6CB3', i: 'drop' }, traffic: { c: '#66707A', i: 'clock' } };
  const PLACES = { a: { n: 'រង្វង់មូលកាណុង-កាំភ្លើង', e: 'Canon Rifle Roundabout', ll: [11.5841, 104.9170] }, b: { n: 'សណ្ឋាគារសុខា', e: 'Sokha Hotel', ll: [11.5690, 104.9377] } };
  // Mock alerts per route: t = place along the route (0 start, 1 end), delay = extra minutes
  const INC = [
    [{ t: .28, k: 'accident', s: 'stats', x: 'ចំណុចដែលធ្លាប់កើតគ្រោះថ្នាក់ញឹកញាប់ តាមទិន្នន័យ ១២ ខែចុងក្រោយ (៨ លើក)', d: 1 }, { t: .52, k: 'build', s: 'mpwt', x: 'កំពុងសាងសង់ បិទមួយគន្លងផ្លូវ', d: 3 }, { t: .78, k: 'pothole', s: 'gr4all', x: 'ពលរដ្ឋបានរាយការណ៍ ២ ចំណុច', d: 1 }],
    [{ t: .34, k: 'flood', s: 'wx', x: 'មានទឹកលិចផ្លូវបន្តិច សូមបើកយឺត', d: 2 }, { t: .7, k: 'pothole', s: 'gr4all', x: 'ពលរដ្ឋបានរាយការណ៍ ១ ចំណុច', d: 1 }],
    [{ t: .45, k: 'traffic', s: 'police', x: 'ចរាចរណ៍យឺតជុំវិញសាលារៀន', d: 1 }]
  ];
  const DUR = 45; // seconds a whole trip lasts at 1x

  function dec(s) {
    let i = 0, la = 0, lo = 0; const o = [];
    while (i < s.length) {
      for (let k = 0; k < 2; k++) {
        let sh = 0, r = 0, b;
        do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
        const v = (r & 1) ? ~(r >> 1) : (r >> 1);
        if (k === 0) la += v; else lo += v;
      }
      o.push([la / 1e5, lo / 1e5]);
    }
    return o;
  }
  const FAC = { accident: .3, build: .45, pothole: .4, flood: .35, traffic: .3 }; // how much the car slows down near each alert
  const dist = (a, b) => Math.hypot((a[0] - b[0]) * 111000, (a[1] - b[1]) * 109000);
  function build(rev) {
    return IJ.TRIP_ROUTES.map((r, i) => {
      let pts = dec(r.poly); if (rev) pts.reverse();
      const cum = [0]; for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + dist(pts[j - 1], pts[j]));
      const L = cum[cum.length - 1];
      const inc = INC[i].map((n) => Object.assign({}, n, { t: rev ? 1 - n.t : n.t })).sort((p, q) => p.t - q.t);
      inc.forEach((n) => { n.at = at({ pts, cum, L }, n.t); });
      const late = inc.reduce((a, n) => a + n.d, 0), eta = Math.round(r.s / 60 + late);
      return { i, pts, cum, L, inc, late, eta, km: (r.m / 1000).toFixed(1), base: r.s / 60, score: eta + inc.length * 2 };
    });
  }
  function at(r, f) {
    const d = Math.max(0, Math.min(1, f)) * r.L; let j = 1;
    while (j < r.cum.length - 1 && r.cum[j] < d) j++;
    const a = r.pts[j - 1], b = r.pts[j], seg = r.cum[j] - r.cum[j - 1] || 1, u = Math.max(0, Math.min(1, (d - r.cum[j - 1]) / seg));
    return { lat: a[0] + (b[0] - a[0]) * u, lng: a[1] + (b[1] - a[1]) * u, hd: Math.atan2((b[1] - a[1]) * .98, b[0] - a[0]) * 180 / Math.PI };
  }
  const car = () => '<svg viewBox="0 0 24 40" width="24" height="40" aria-hidden="true"><rect x="3" y="2" width="18" height="36" rx="8" fill="#F5B800" stroke="#16191D" stroke-width="2"/><path d="M6 13h12l-1.6-5.5H7.6z" fill="#A9D8FF" stroke="#16191D" stroke-width="1"/><rect x="6" y="28" width="12" height="4" rx="1.5" fill="#A9D8FF"/><circle cx="6.5" cy="4.5" r="1.7" fill="#fff"/><circle cx="17.5" cy="4.5" r="1.7" fill="#fff"/></svg>';

  function open(map, host) {
    let rev = false, routes = build(false), sel = 0, nav = null, raf = 0, carM = null, mode = 'pick', fk = 'a', tk = 'b';
    const reco = () => routes.reduce((b, r) => (r.score < routes[b].score ? r.i : b), 0);
    sel = reco();
    // Voice: pre-recorded Khmer clips (audio/trip/*.mp3, made by tools/build_trip_voice.py); one audio element so phones allow it after the Start tap
    const au = new Audio(); au.preload = 'auto';
    function say(key, hard) {
      if (!nav || !nav.voice) return false;
      if (!au.paused && !au.ended && !hard) return false;
      au.src = 'audio/trip/' + key + '.mp3?v=11';
      const pr = au.play(); if (pr && pr.catch) pr.catch(() => { });
      return true;
    }
    const lg = L.layerGroup().addTo(map);
    const panel = document.createElement('div');
    panel.className = 'trip-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', TT.title);
    host.appendChild(panel); host.classList.add('trip-on');
    const from = () => PLACES[rev ? 'b' : 'a'], to = () => PLACES[rev ? 'a' : 'b'];
    const chip = (n) => `<span class="chip" style="color:${KIND[n.k].c}">${icon(KIND[n.k].i)}${esc(TT.kind[n.k])}</span>`;

    const ptIcon = (c, t) => L.divIcon({ className: 'pin-wrap', html: `<span class="tp-pt tp-${c}">${t}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] });
    function draw() {
      lg.clearLayers();
      if (mode === 'pick') {
        L.marker(PLACES[fk].ll, { icon: ptIcon('a', 'ក'), interactive: false }).addTo(lg);
        L.marker(PLACES[tk].ll, { icon: ptIcon('b', 'ខ'), interactive: false }).addTo(lg);
        return;
      }
      routes.filter((r) => r.i !== sel).concat(routes[sel]).forEach((r) => {
        const on = r.i === sel;
        if (on) L.polyline(r.pts, { color: '#fff', weight: 11, opacity: .95, lineCap: 'round', interactive: false }).addTo(lg);
        L.polyline(r.pts, { color: on ? '#2C6CB3' : '#8A949E', weight: on ? 7 : 5, opacity: on ? 1 : .75, lineCap: 'round', lineJoin: 'round' })
          .on('click', () => { if (!nav) { sel = r.i; draw(); render(); } }).addTo(lg);
      });
      const r = routes[sel], a = r.pts[0], b = r.pts[r.pts.length - 1];
      L.marker(a, { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="tp-pt tp-a">ក</span>', iconSize: [26, 26], iconAnchor: [13, 13] }), interactive: false }).addTo(lg);
      L.marker(b, { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="tp-pt tp-b">ខ</span>', iconSize: [26, 26], iconAnchor: [13, 13] }), interactive: false }).addTo(lg);
      r.inc.forEach((n) => {
        L.marker([n.at.lat, n.at.lng], { icon: L.divIcon({ className: 'pin-wrap', html: `<span class="tp-inc" style="background:${KIND[n.k].c}">${icon(KIND[n.k].i)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }) })
          .bindPopup(`<b>${esc(TT.kind[n.k])}</b><br>${esc(n.x)}<br><small>${esc(TT.src)} ${esc(TT.source[n.s])} · ${esc(TT.late(n.d))}</small>`).addTo(lg);
      });
    }
    function fit() { if (nav) return; map.fitBounds(L.latLngBounds(mode === 'pick' ? [PLACES.a.ll, PLACES.b.ll] : routes[sel].pts), { paddingTopLeft: [24, 70], paddingBottomRight: [24, panel.offsetHeight + 16], animate: false }); }

    function render() {
      if (nav) return renderNav();
      if (mode === 'pick') return renderPick();
      const rc = reco(), r0 = routes[sel];
      panel.innerHTML = `
        <div class="tp-head"><button type="button" class="sheet-x" data-a="back" aria-label="${esc(TT.back)}">${icon('back')}</button><b>${icon('route')}${esc(TT.title)}</b><button type="button" class="sheet-x" data-a="close" aria-label="${esc(TT.close)}">${icon('close')}</button></div>
        <div class="tp-ft"><div class="tp-line"><span class="tp-pt tp-a">ក</span><b>${esc(from().n)}</b></div>
          <button type="button" class="tp-swap" data-a="swap" aria-label="${esc(TT.swap)}">${icon('swap')}</button>
          <div class="tp-line"><span class="tp-pt tp-b">ខ</span><b>${esc(to().n)}</b></div></div>
        <div class="tp-opts" role="radiogroup" aria-label="${esc(TT.pick)}">${routes.map((r) => `
          <button type="button" class="tp-opt${r.i === sel ? ' on' : ''}" role="radio" aria-checked="${r.i === sel}" data-a="sel" data-i="${r.i}">
            <span class="tp-top"><b>${esc(TT.names[r.i])}</b>${r.i === rc ? `<span class="chip" style="color:var(--fixed)">${esc(TT.reco)}</span>` : ''}<span class="tp-eta">${kh(r.eta)} <small>${esc(TT.min)}</small></span></span>
            <span class="tp-sub">${kh(r.km)} ${esc(TT.km)}${r.late ? ` · ${esc(TT.late(r.late))}` : ''} · ${esc(TT.desc[r.i])}</span>
            <span class="tp-chips">${r.inc.length ? r.inc.map(chip).join('') : `<span class="chip" style="color:var(--fixed)">${icon('check')}${esc(TT.none)}</span>`}</span>
          </button>`).join('')}</div>
        <p class="tp-src">${esc(TT.src)} ${[...new Set(r0.inc.map((n) => TT.source[n.s]))].map(esc).join(' · ') || '—'}</p>
        <button class="btn btn-primary tp-go" type="button" data-a="start">${icon('send')}<span>${esc(TT.start)}</span></button>`;
      fit();
    }

    function renderPick() {
      const opt = (v) => ['a', 'b'].map((k) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(PLACES[k].n)}</option>`).join('');
      panel.innerHTML = `
        <div class="tp-head"><b>${icon('route')}${esc(TT.title)}</b><button type="button" class="sheet-x" data-a="close" aria-label="${esc(TT.close)}">${icon('close')}</button></div>
        <p class="tp-src">${esc(TT.pickHint)}</p>
        <div class="tp-pick">
          <label class="tp-lab"><span class="tp-pt tp-a">ក</span><span><small>${esc(TT.from)}</small><select class="tp-sel" id="tf">${opt(fk)}</select></span></label>
          <button type="button" class="tp-swap" data-a="pswap" aria-label="${esc(TT.swap)}">${icon('swap')}</button>
          <label class="tp-lab"><span class="tp-pt tp-b">ខ</span><span><small>${esc(TT.to)}</small><select class="tp-sel" id="tt">${opt(tk)}</select></span></label>
        </div>
        <button class="btn btn-primary tp-go" type="button" data-a="find">${icon('route')}<span>${esc(TT.find)}</span></button>`;
      fit();
    }

    function renderNav() {
      panel.innerHTML = `
        <div class="tp-ban" id="tb"></div>
        <div class="tp-stats"><b id="tl"></b><span id="tv"></span></div>
        <div class="tp-ctl"><button type="button" class="btn btn-outline" data-a="pause" id="tpz">${icon('pause')}<span>${esc(TT.pause)}</span></button>
          <button type="button" class="btn btn-outline" data-a="speed" id="tsp"><span>${esc(TT.speed(nav.speed))}</span></button>
          <button type="button" class="btn btn-outline tp-vol" data-a="voice" id="tvo" aria-label="${esc(nav.voice ? TT.voiceOn : TT.voiceOff)}">${icon(nav.voice ? 'vol' : 'mute')}</button>
          <button type="button" class="btn btn-outline" data-a="end">${icon('close')}<span>${esc(TT.end)}</span></button></div>`;
      nav.bk = '';
    }

    function setPause(p) {
      nav.paused = p; const z = $('#tpz'); if (z) z.innerHTML = `${icon(p ? 'play' : 'pause')}<span>${esc(p ? TT.go : TT.pause)}</span>`;
    }
    function start() {
      const r = routes[sel];
      nav = { f: 0, speed: 1, fac: 1, voice: nav ? nav.voice : true, paused: false, last: null, done: new Set(), said: {}, bk: '' };
      lg.clearLayers(); host.classList.add('trip-nav');
      L.polyline(r.pts, { color: '#fff', weight: 11, opacity: .95, lineCap: 'round', interactive: false }).addTo(lg);
      L.polyline(r.pts, { color: '#2C6CB3', weight: 7, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(lg);
      r.inc.forEach((n) => L.marker([n.at.lat, n.at.lng], { interactive: false, icon: L.divIcon({ className: 'pin-wrap', html: `<span class="tp-inc" style="background:${KIND[n.k].c}">${icon(KIND[n.k].i)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(lg));
      const p0 = at(r, 0);
      if (carM) map.removeLayer(carM);
      carM = L.marker([p0.lat, p0.lng], { interactive: false, keyboard: false, zIndexOffset: 2000, icon: L.divIcon({ className: 'pin-wrap', html: `<span class="tp-car">${car()}</span>`, iconSize: [24, 40], iconAnchor: [12, 20] }) }).addTo(map);
      renderNav(); map.setView([p0.lat, p0.lng], 16, { animate: false });
      say('start_' + sel + '_' + (rev ? 'r' : 'f'), true);
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    function frame(ts) {
      if (!nav || !panel.isConnected || !map._container || !map._container.isConnected) { au.pause(); return; }
      const r = routes[sel];
      if (nav.last == null) nav.last = ts;
      const dt = Math.min(.6, (ts - nav.last) / 1000); nav.last = ts;
      // real-time slow-down: near an alert the car eases off, then speeds up again after it
      let tf = 1; r.inc.forEach((n) => { const dm = (n.t - nav.f) * r.L; if (dm < 200 && dm > -60) tf = Math.min(tf, FAC[n.k]); });
      nav.fac += (tf - nav.fac) * Math.min(1, dt * 3);
      if (!nav.paused && nav.f < 1) nav.f = Math.min(1, nav.f + dt * nav.speed * nav.fac / DUR);
      const p = at(r, nav.f); carM.setLatLng([p.lat, p.lng]);
      const el = carM.getElement(), c = el && el.firstChild; if (c) c.style.transform = `rotate(${p.hd.toFixed(1)}deg)`;
      map.panTo([p.lat, p.lng], { animate: false });
      r.inc.forEach((n, k) => { if (nav.f >= n.t && !nav.done.has(k)) { nav.done.add(k); U.toast(TT.passed(`${TT.kind[n.k]}`)); } });
      r.inc.forEach((n, k) => {
        const dm = (n.t - nav.f) * r.L, sd = nav.said;
        if (nav.paused || nav.f >= 1) return;
        if (dm > 250 && dm <= 800 && !sd['f' + k]) { if (say('far_' + n.k)) sd['f' + k] = 1; }
        else if (dm > 0 && dm <= 250 && !sd['n' + k]) { if (say('near_' + n.k, true)) { sd['n' + k] = 1; sd['f' + k] = 1; } }
        else if (dm <= -60 && dm > -400 && sd['n' + k] && !sd['p' + k]) { if (say('pass')) sd['p' + k] = 1; }
      });
      const next = r.inc.find((n, k) => !nav.done.has(k)), ahead = next ? Math.round((next.t - nav.f) * r.L / 10) * 10 : 0;
      const bk = nav.f >= 1 ? 'end' : next && ahead <= 1200 ? next.k + ahead : 'clear';
      const tb = $('#tb');
      if (tb && bk !== nav.bk) {
        nav.bk = bk;
        if (nav.f >= 1) { say(rev ? 'arr_a' : 'arr_b', true); tb.className = 'tp-ban ok'; tb.innerHTML = `${icon('check')}<span>${esc(TT.arrived(to().n))}</span>`; $('#tpz').outerHTML = `<button type="button" class="btn btn-outline" data-a="again" id="tpz">${icon('refresh')}<span>${esc(TT.again)}</span></button>`; }
        else if (next && ahead <= 1200) { tb.className = 'tp-ban'; tb.style.setProperty('--bc', KIND[next.k].c); tb.innerHTML = `${icon(KIND[next.k].i)}<span>${esc(TT.ahead(ahead, `${TT.kind[next.k]} · ${next.x}`))}</span>`; }
        else { tb.className = 'tp-ban ok'; tb.innerHTML = `${icon('check')}<span>${esc(TT.clear)}</span>`; }
      }
      const tv = $('#tv'); if (tv) { tv.textContent = TT.kmh(nav.f >= 1 || nav.paused ? 0 : Math.round(40 * nav.fac)); tv.classList.toggle('slow', nav.fac < .8 && nav.f < 1); }
      const tl = $('#tl');
      if (tl) tl.textContent = TT.left(Math.max(0, Math.round(r.base * (1 - nav.f) + r.inc.filter((n) => n.t > nav.f).reduce((a, n) => a + n.d, 0))), (r.km * (1 - nav.f)).toFixed(1));
      if (nav.f < 1 || nav.bk !== 'end') raf = requestAnimationFrame(frame);
    }
    function stop() {
      cancelAnimationFrame(raf); au.pause(); nav = null; host.classList.remove('trip-nav');
      if (carM) { map.removeLayer(carM); carM = null; }
      draw(); render();
    }
    function close() { cancelAnimationFrame(raf); au.pause(); nav = null; map.removeLayer(lg); if (carM) map.removeLayer(carM); panel.remove(); host.classList.remove('trip-on', 'trip-nav'); }

    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      const sync = () => { $('#tf').value = fk; $('#tt').value = tk; draw(); };
      if (a === 'close') close();
      else if (a === 'pswap') { const x = fk; fk = tk; tk = x; sync(); }
      else if (a === 'find') { rev = fk === 'b'; routes = build(rev); sel = reco(); mode = 'plan'; draw(); render(); }
      else if (a === 'back') { mode = 'pick'; fk = rev ? 'b' : 'a'; tk = rev ? 'a' : 'b'; draw(); render(); }
      else if (a === 'sel') { sel = +b.dataset.i; draw(); render(); }
      else if (a === 'swap') { rev = !rev; routes = build(rev); sel = reco(); draw(); render(); }
      else if (a === 'start' || a === 'again') start();
      else if (a === 'pause') { setPause(!nav.paused); if (nav.paused) au.pause(); }
      else if (a === 'voice') { nav.voice = !nav.voice; if (!nav.voice) au.pause(); b.innerHTML = icon(nav.voice ? 'vol' : 'mute'); b.setAttribute('aria-label', nav.voice ? TT.voiceOn : TT.voiceOff); }
      else if (a === 'speed') { nav.speed = nav.speed === 1 ? 2 : nav.speed === 2 ? 4 : 1; b.firstChild.textContent = TT.speed(nav.speed); }
      else if (a === 'end') stop();
    });
    panel.addEventListener('change', (e) => {
      if (e.target.id === 'tf') { fk = e.target.value; if (tk === fk) tk = fk === 'a' ? 'b' : 'a'; }
      else if (e.target.id === 'tt') { tk = e.target.value; if (fk === tk) fk = tk === 'a' ? 'b' : 'a'; }
      else return;
      $('#tf').value = fk; $('#tt').value = tk; draw();
    });
    draw(); render();
  }

  IJ.trip = { open, label: TT.btn };
})();
