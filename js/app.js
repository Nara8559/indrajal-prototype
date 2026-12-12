/* GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
/* Router, landing page and start-up. Hash routes work on GitHub Pages without server config. */
(function () {
  const IJ = window.IJ, U = IJ.ui, S = IJ.store;
  const { kh, esc, icon, $ } = U;

  const MINI_MAP = `<svg viewBox="0 0 200 410" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="200" height="410" fill="#E9ECEF"/>
    <g fill="#DCE0E4"><rect x="10" y="60" width="50" height="60" rx="3"/><rect x="72" y="60" width="50" height="60" rx="3"/><rect x="10" y="138" width="50" height="70" rx="3"/><rect x="72" y="138" width="50" height="70" rx="3"/><rect x="10" y="226" width="50" height="60" rx="3"/><rect x="72" y="226" width="50" height="60" rx="3"/><rect x="134" y="60" width="26" height="60" rx="3"/><rect x="134" y="138" width="26" height="70" rx="3"/></g>
    <path d="M172 40C160 120 186 200 168 280S176 380 182 410H200V40z" fill="#C3DCEC"/>
    <g stroke="#fff" stroke-linecap="round" fill="none"><path d="M0 129H166M0 217H166M0 298H170" stroke-width="9"/><path d="M66 40V410M128 40V410" stroke-width="9"/><path d="M0 370L160 90" stroke-width="6"/></g>
    <rect width="200" height="44" fill="#fff"/><rect x="12" y="12" width="20" height="20" rx="6" fill="#1E2328"/><rect x="38" y="15" width="56" height="7" rx="3" fill="#1E2328"/><rect x="38" y="25" width="38" height="5" rx="2" fill="#B5BDC4"/>
    <g stroke="#fff" stroke-width="3" font-family="Kantumruy Pro, sans-serif" font-weight="700" text-anchor="middle">
      <circle cx="66" cy="217" r="17" fill="#D62B1F"/><text x="66" y="223" font-size="15" fill="#fff" stroke="none">១២</text>
      <circle cx="128" cy="129" r="13" fill="#E8730C"/><text x="128" y="134" font-size="13" fill="#fff" stroke="none">៥</text>
      <circle cx="30" cy="298" r="12" fill="#E9B000"/><text x="30" y="303" font-size="13" fill="#16191D" stroke="none">២</text>
      <circle cx="128" cy="270" r="14" fill="#D62B1F"/><text x="128" y="275" font-size="13" fill="#fff" stroke="none">៨</text>
      <circle cx="36" cy="160" r="12" fill="#17945A"/>
    </g>
    <path d="M30.5 160.5l4 4 7-7.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="14" y="338" width="172" height="44" rx="12" fill="#F5B800"/><rect x="60" y="355" width="80" height="9" rx="4" fill="#16191D"/>
  </svg>`;

  function landing() {
    document.body.className = 'm-land';
    const all = S.clusters();
    const reports = all.reduce((t, c) => t + c.count, 0);
    const roads = S.roadStats().filter((s) => s.open > 0 && s.road.id !== 'rother').length;
    const fixed = all.filter((c) => c.status === 'fixed').length;
    const st = S.citizenState();
    document.getElementById('app').innerHTML = `<div class="land">
      <section class="land-hero"><div class="land-in">
        <nav class="land-nav"><a class="brand" href="#/"><img src="assets/icon.svg" alt=""><span><b>${T.brand}</b><small>${esc(T.motto)}</small></span></a>${S.isDemo() ? `<span class="chip chip-demo">${esc(T.demoBadge)}</span>` : ''}</nav>
        <div class="land-hero-grid">
          <div>
            <p class="land-eyebrow">${icon('pin')}${esc(T.city)}</p>
            <h1>${esc(T.landTitle)}</h1>
            <p class="land-lead">${esc(T.landLead)}</p>
            <div class="land-stats">
              <div><b>${kh(reports)}</b><span>${esc(T.landStatsReports)}</span></div>
              <div><b>${kh(roads)}</b><span>${esc(T.landStatsRoads)}</span></div>
              <div><b>${kh(fixed)}</b><span>${esc(T.landStatsFixed)}</span></div>
            </div>
          </div>
          <div class="land-visual"><div class="mini-phone"><div class="mini-screen">${MINI_MAP}</div></div></div>
        </div>
      </div></section>
      <div class="land-in">
        <section class="land-cards">
          <article class="entry"><span class="entry-ic">${icon('phone')}</span><h2>${esc(T.landCitTitle)}</h2><p>${esc(T.landCitText)}</p>
            <a class="btn btn-primary btn-lg" href="${st === 'ok' ? '#/c' : '#/c/login'}">${icon('camera')}${esc(T.landCitBtn)}</a><a class="btn-link" href="#/c/dash">${esc(T.landDash)}</a></article>
          <article class="entry entry--op"><span class="entry-ic">${icon('chart')}</span><h2>${esc(T.landOpTitle)}</h2><p>${esc(T.landOpText)}</p>
            <a class="btn btn-dark btn-lg" href="${S.opLoggedIn() ? '#/op' : '#/op/login'}">${icon('city')}${esc(T.landOpBtn)}</a></article>
        </section>
        <section class="land-how"><h2>${esc(T.howTitle)}</h2>
          <ol class="how-grid">${T.how.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ol>
        </section>
        <footer class="land-foot"><span>${esc(T.landNote)}</span><button type="button" class="btn-link" id="reset">${icon('refresh')} ${esc(T.landReset)}</button><p class="copy">${esc(T.copyright)}</p></footer>
      </div></div>`;
    $('#reset').addEventListener('click', () => { S.resetAll(); IJ.draft = null; IJ.lastSent = null; U.toast(T.landResetDone); landing(); });
    window.scrollTo(0, 0);
  }

  const routes = [
    [/^#?\/?$/, () => landing()],
    [/^#\/c\/?$/, () => IJ.c.home()],
    [/^#\/c\/login$/, () => IJ.c.login()],
    [/^#\/c\/otp$/, () => IJ.c.otp()],
    [/^#\/c\/consent$/, () => IJ.c.consent()],
    [/^#\/c\/rate$/, () => IJ.c.rate()],
    [/^#\/c\/sent$/, () => IJ.c.sent()],
    [/^#\/c\/mine$/, () => IJ.c.mine()],
    [/^#\/c\/dash$/, () => IJ.c.dash()],
    [/^#\/c\/report$/, () => IJ.c.report()],
    [/^#\/c\/account$/, () => IJ.c.account()],
    [/^#\/op\/?$/, () => IJ.op.dash()],
    [/^#\/op\/login$/, () => IJ.op.login()],
    [/^#\/op\/road\/([\w-]+)$/, (id) => IJ.op.road(id)]
  ];
  function route() {
    U.cleanup();
    const h = location.hash || '#/';
    for (const [re, fn] of routes) {
      const m = h.match(re);
      if (m) { fn(...m.slice(1)); return; }
    }
    location.replace('#/');
  }

  function boot() {
    const q = new URLSearchParams(location.search);
    if (q.has('demo')) {
      // ?demo=1 : presenter mode (fixed location on Street 271, fresh sample data, logged out)
      // ?demo=0 : back to normal mode with real GPS (keeps the data on this device)
      const on = q.get('demo') !== '0';
      S.setDemo(on);
      if (on) S.resetAll();
      history.replaceState(null, '', location.pathname + (location.hash || '#/'));
    }
    S.ensureSeed();
    window.addEventListener('hashchange', route);
    // Keep the two sides in sync when they are open in two tabs of the same browser
    let t = null;
    window.addEventListener('storage', (e) => {
      if (!e.key || !e.key.startsWith('ij1.')) return;
      clearTimeout(t);
      t = setTimeout(() => {
        const h = location.hash;
        if (U.sheetOpen() || /\/(rate|login|otp|consent)$/.test(h)) return;
        route();
      }, 250);
    });
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
