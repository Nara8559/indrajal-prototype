/* GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
/* Operator (authority) side: sign in, dashboard with ranked roads + heatmap, road detail with status updates. */
(function () {
  const IJ = window.IJ, U = IJ.ui, S = IJ.store;
  const { kh, esc, icon, $, $$ } = U;
  const O = (IJ.op = {});
  const app = () => document.getElementById('app');
  O.state = { filter: 'all', mapMode: 'heat' };

  function mount(html) {
    document.body.className = 'm-op';
    app().innerHTML = html;
    window.scrollTo(0, 0);
  }
  function need() {
    if (S.opLoggedIn()) return false;
    location.replace('#/op/login');
    return true;
  }
  const isAdmin = () => S.opRole() === 'admin';
  function top() {
    const role = S.opRole();
    return `<header class="op-top"><div class="op-top-in">
      <a class="brand" href="#/op"><img src="assets/icon.svg" alt=""><span><b>${T.brand}</b><small>${esc(T.opLoginTitle)}</small></span></a>
      <nav class="op-nav"><a href="#/op" class="on">${esc(T.opNavDash)}</a></nav>
      <span class="op-sp"></span>
      <div class="op-user"><span class="av av-${role}">${esc(T.roleAvatar[role])}</span><span>${esc(role === 'admin' ? T.opAdminName : T.opUserName)}<small class="op-role">${esc(T.roles[role][0])}</small></span></div>
      <button class="icon-btn" id="opOut" type="button" aria-label="${esc(T.opLogout)}" title="${esc(T.opLogout)}">${icon('logout')}</button>
    </div></header>`;
  }
  function bindTop() {
    const b = $('#opOut');
    if (b) b.addEventListener('click', () => { S.opLogout(); location.hash = '#/op/login'; });
  }
  const statusChip = (st) => U.chip('chip-' + st, T.opStatus[st]);
  const roadName = (r) => r.name || T.otherRoads;
  /* Re-draw the current screen in place: remove old maps first and keep the scroll position */
  function rerender(fn) { const y = window.scrollY; U.cleanup(); fn(); window.scrollTo(0, y); }

  /* ---------------- Sign in ---------------- */
  O.login = function () {
    if (S.opLoggedIn()) return location.replace('#/op');
    const top3 = S.roadStats().slice(0, 3);
    mount(`<div class="op-auth">
      <section class="op-auth-form"><div class="op-auth-in">
        <a class="brand" href="#/"><img src="assets/icon.svg" alt=""><span><b>${T.brand}</b><small>${esc(T.motto)}</small></span></a>
        <div><h1>${esc(T.opLoginTitle)}</h1><p class="lead">${esc(T.opLoginLead)}</p></div>
        <form id="f" style="display:grid;gap:14px">
          <fieldset class="role-pick"><legend>${esc(T.roleLabel)}</legend>
            ${['official', 'admin'].map((r, i) => `<label class="role-opt"><input type="radio" name="role" value="${r}"${i === 0 ? ' checked' : ''}><span class="av av-${r}">${esc(T.roleAvatar[r])}</span><span><b>${esc(T.roles[r][0])}</b><small>${esc(T.roles[r][1])}</small></span></label>`).join('')}
          </fieldset>
          <div class="field"><label for="uid">${esc(T.opUserLabel)}</label><input class="text-field" id="uid" value="${kh('02715')}" autocomplete="username"></div>
          <div class="field"><label for="pw">${esc(T.opPassLabel)}</label><input class="text-field" id="pw" type="password" value="demo1234" autocomplete="current-password"></div>
          <button class="btn btn-dark btn-lg btn-block" type="submit">${esc(T.opLoginBtn)}</button>
        </form>
        <p class="note blue">${icon('info')}<span>${esc(T.opLoginDemo)}</span></p>
        <a class="crumb" href="#/">${icon('back')}${esc(T.opToHome)}</a>
        <p class="copy">${esc(T.copyright)}</p>
      </div></section>
      <aside class="op-auth-art" aria-hidden="true">
        <h2>${esc(T.opArtTitle)}</h2><p>${esc(T.opArtText)}</p>
        <div class="art-rank">${top3.map((s, i) => `<div><i>${kh(i + 1)}</i><span>${esc(roadName(s.road))}</span><b>${kh(s.score)}</b></div>`).join('')}</div>
      </aside></div>`);
    const uid = $('#uid');
    $$('input[name="role"]').forEach((r) => r.addEventListener('change', () => { uid.value = r.value === 'admin' ? kh('00001') : kh('02715'); }));
    $('#f').addEventListener('submit', (e) => {
      e.preventDefault();
      const picked = $('input[name="role"]:checked');
      S.opLogin(picked ? picked.value : 'official');
      location.hash = '#/op';
    });
  };

  /* ---------------- Helpers ---------------- */
  const n2 = (x) => kh((Math.round(x * 100) / 100).toFixed(2));
  /* RR formula: fixed-scale factors, weights (a proposal; admin can edit on this device), and a worked example from the top road */
  function formulaSheet() {
    const w = S.weights();
    const admin = isAdmin();
    const top = S.roadStats().find((s) => s.open > 0);
    const keys = ['R', 'S', 'C', 'P'];
    const ex = top ? (() => {
      const f = top.f;
      const parts = keys.map((k) => `${kh(w[k])}×${n2(f[k])}`).join(' + ');
      const khans = [...new Set(top.openList.map((c) => c.khan))].map((k) => (S.khan(k) || {}).name).filter(Boolean).join(', ');
      return `<div class="formula-ex"><b>${esc(T.formulaExampleHead(roadName(top.road)))}</b>
        <ul class="fx-list">
          <li>R = ${kh(f.reporters)} ÷ ${kh(S.RR.repCap)} = ${n2(f.R)}</li>
          <li>S = ${kh(f.big)} ÷ ${kh(top.open)} = ${n2(f.S)}</li>
          <li>C = ${kh(top.road.type)} ÷ ៣ = ${n2(f.C)}</li>
          <li>P = ${kh(Math.round(f.pop).toLocaleString('en-US'))} ÷ ៣០០,០០០ = ${n2(f.P)}${khans ? ` <small>(${esc(khans)})</small>` : ''}</li>
        </ul>
        <div>RR = (${parts}) × ១០០ = <b>${kh(top.score)}</b></div></div>`;
    })() : '';
    const sh = U.sheet(`<h2>${esc(T.formulaTitle)}</h2><div class="formula-box">${esc(T.formula)}</div>
      <dl class="fx-def">${keys.map((k) => `<div><dt>${esc(T.factors[k][0])}</dt><dd>${esc(T.factors[k][1])}</dd></div>`).join('')}</dl>
      <h3 class="fx-h">${esc(T.weightsTitle)}</h3>
      <div class="w-grid">${keys.map((k, i) => `<label><span>w${'₁₂₃₄'[i]} · ${k}</span><input type="number" class="text-field" data-w="${k}" min="0" max="1" step="0.05" value="${w[k]}"${admin ? '' : ' disabled'}></label>`).join('')}</div>
      <p class="field-hint" id="wsum">${esc(T.weightsSum(kh(keys.reduce((t, k) => t + w[k], 0).toFixed(2))))}</p>
      ${admin ? `<div class="w-actions"><button type="button" class="btn btn-dark" id="wSave">${esc(T.weightsSave)}</button><button type="button" class="btn btn-outline" id="wReset">${esc(T.weightsReset)}</button></div><p class="field-hint">${esc(T.weightsAdmin)}</p>`
        : `<p class="field-hint">${esc(T.weightsView)}</p>`}
      ${ex}
      <p class="field-hint">${esc(T.formulaNote)}</p>
      <p class="note blue">${icon('info')}<span>${esc(T.formulaNext)}</span></p>
      <button class="btn btn-dark btn-lg" data-close>${esc(T.close)}</button>`, { label: T.formulaTitle });
    if (!admin) return;
    const read = () => { const o = {}; $$('[data-w]', sh.el).forEach((i) => { o[i.dataset.w] = Math.max(0, Math.min(1, parseFloat(i.value) || 0)); }); return o; };
    $$('[data-w]', sh.el).forEach((i) => i.addEventListener('input', () => { const o = read(); $('#wsum', sh.el).textContent = T.weightsSum(kh(keys.reduce((t, k) => t + o[k], 0).toFixed(2))); }));
    const after = () => { U.toast(T.weightsSaved); const h = location.hash; rerender(() => (h.startsWith('#/op/road/') ? O.road(h.split('/').pop()) : O.dash())); };
    $('#wSave', sh.el).addEventListener('click', () => { S.setWeights(read()); after(); });
    $('#wReset', sh.el).addEventListener('click', () => { S.setWeights(null); after(); });
  }
  /* Who can do what: citizen / official / admin */
  function permSheet() {
    const cell = (ok) => `<td class="${ok ? 'yes' : 'no'}">${ok ? icon('check') : icon('close')}<span class="sr">${esc(ok ? T.permCan : T.permCannot)}</span></td>`;
    U.sheet(`<h2>${esc(T.permTitle)}</h2>
      <div class="perm-wrap"><table class="perm">
        <thead><tr><th></th>${['citizen', 'official', 'admin'].map((r) => `<th scope="col">${esc(T.roles[r][0])}</th>`).join('')}</tr></thead>
        <tbody>${T.permRows.map(([a, c, o, ad]) => `<tr><th scope="row">${esc(a)}</th>${cell(c)}${cell(o)}${cell(ad)}</tr>`).join('')}</tbody>
      </table></div>
      <p class="note">${icon('shield')}<span>${esc(T.permNote)}</span></p>
      <button class="btn btn-dark btn-lg" data-close>${esc(T.close)}</button>`, { label: T.permTitle });
  }
  /* Admin: hide a report with a reason (kept, not deleted) */
  function hideSheet(cid, after) {
    let reason = null;
    const sh = U.sheet(`<h2>${esc(T.hideTitle)}</h2><p class="field-hint">${esc(T.hideLead)}</p>
      <div class="reason-list" role="radiogroup" aria-label="${esc(T.hideTitle)}">
        ${Object.keys(T.hideReasons).map((k) => `<label class="reason"><input type="radio" name="why" value="${k}"><span>${esc(T.hideReasons[k])}</span></label>`).join('')}
      </div>
      <button type="button" class="btn btn-danger btn-lg" id="hideGo">${esc(T.hideConfirm)}</button>
      <button type="button" class="btn-link" data-close style="justify-self:center;color:var(--muted)">${esc(T.cancel)}</button>`, { label: T.hideTitle });
    $$('input[name="why"]', sh.el).forEach((r) => r.addEventListener('change', () => { reason = r.value; }));
    $('#hideGo', sh.el).addEventListener('click', () => {
      if (!reason) { U.toast(T.hideNeedReason); return; }
      S.hide(cid, reason);
      U.closeSheet();
      U.toast(T.hiddenToast);
      after();
    });
  }
  const roleName = (r) => (T.roles[r] || T.roles.official)[0];
  function logCard() {
    const items = S.log().slice(0, 12);
    return `<div class="card"><div class="card-h"><div><h2>${esc(T.logTitle)}</h2><p>${esc(T.logSub)}</p></div></div>
      ${items.length ? `<ol class="log-list">${items.map((e) => `<li><span class="av av-${esc(e.role)}">${esc(T.roleAvatar[e.role] || '')}</span>
        <span><b>${esc(roleName(e.role))}</b> ${esc(T.logAct[e.act] || e.act)}${e.reason && T.hideReasons[e.reason] ? ` · ${esc(T.hideReasons[e.reason])}` : ''}
        <small>${e.road ? esc(roadName(S.road(e.road))) + ' · ' : ''}${esc(U.fmtDate(e.at))} ${esc(U.fmtTime(e.at))}</small></span></li>`).join('')}</ol>`
        : `<p class="field-hint" style="padding:0 16px 16px">${esc(T.logEmpty)}</p>`}</div>`;
  }
  function hiddenCard() {
    const items = S.hiddenClusters().sort((a, b) => b.hidden.at - a.hidden.at);
    return `<div class="card"><div class="card-h"><div><h2>${esc(T.hiddenTitle)}</h2><p>${esc(T.hiddenSub)}</p></div></div>
      ${items.length ? `<ul class="ph-list">${items.map(hiddenItem).join('')}</ul>`
        : `<p class="field-hint" style="padding:0 16px 16px">${esc(T.hiddenEmpty)}</p>`}</div>`;
  }
  function hiddenItem(c) {
    const photo = S.photoOf(c);
    return `<li class="ph-item is-hidden"><div class="ph-item-top"><img src="${esc(photo)}" alt="" loading="lazy" data-zoom="${esc(photo)}">
      <div><div class="chips">${U.sevChip(c.sev)}${U.chip('chip-hidden', T.hiddenChip)}</div>
        <b>${esc(roadName(S.road(c.road)))}</b>
        <small>${esc(T.hiddenReasonOn(T.hideReasons[c.hidden.reason] || c.hidden.reason, U.fmtDate(c.hidden.at)))}</small></div></div>
      <div class="ph-actions"><button type="button" class="btn btn-outline btn-sm" data-act="unhide" data-id="${esc(c.id)}">${icon('eye')}${esc(T.unhide)}</button></div></li>`;
  }
  function exportCsv() {
    const rows = [T.csvHead];
    const d = (ts) => { if (!ts) return ''; const x = new Date(ts); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    S.clusters().forEach((c) => {
      const r = S.road(c.road);
      rows.push([c.id, r.name || T.otherRoads, T.roadType[r.type || 1], c.lat.toFixed(5), c.lng.toFixed(5), T.sev[c.sev][0], c.count, T.opStatus[c.status], d(c.createdAt), d(c.fixedAt), (S.khan(c.khan) || {}).name || '', c.verifiedN || 0]);
    });
    const csv = '﻿' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'gr4all-reports.csv';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 800);
    U.toast(T.opExported);
  }
  function popupHtml(c) {
    const r = S.road(c.road);
    return `<div class="popup"><b>${esc(r.name || T.otherRoads)}</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${U.sevChip(c.sev)}${statusChip(c.status)}</div>
      <div style="margin-top:4px">${esc(T.reportersN(kh(c.count)))}</div>
      <a class="btn btn-dark" href="#/op/road/${esc(r.id)}">${esc(T.openRoad)}</a></div>`;
  }
  /* CamDX (MPWT) sandbox snapshot: what the ministry already has, and our report in its Incident format */
  const CX = () => IJ.CAMDX || { incidents: [], alerts: [], roads: [] };
  const FROZEN = Date.parse('2026-12-02T09:00:00+07:00'); // the sandbox data is frozen at this time
  const cxActive = () => CX().alerts.filter((a) => a.status === 'ACTIVE' && Date.parse(a.ends_at) >= FROZEN);
  const MPWT_ROAD = { rsihanouk: 'Preah Sihanouk Blvd', rnorodom: 'Preah Norodom Blvd', rsisowath: 'Preah Sisowath Quay', r63: 'Street 63' };
  function toIncident(c) {
    const rd = CX().roads.find((r) => r.road_name === MPWT_ROAD[c.road]);
    const iso = (ts) => new Date(ts + 7 * 3600000).toISOString().slice(0, 19) + '+07:00';
    return {
      incident_type: 'POTHOLE', road_id: rd ? rd.road_id : null, area_id: null,
      latitude: +c.lat.toFixed(5), longitude: +c.lng.toFixed(5), reported_at: iso(c.createdAt),
      severity: c.sev === 2 ? 'HIGH' : 'MEDIUM', report_count: c.count,
      status: c.hidden ? 'REJECTED' : { new: 'REPORTED', seen: 'VERIFIED', prog: 'IN_PROGRESS', fixed: 'RESOLVED' }[c.status],
      source_owner_id: 'GR4ALL'
    };
  }
  function mpwtSheet(c) {
    const json = JSON.stringify(toIncident(c), null, 2);
    const sh = U.sheet(`<h2>${esc(T.mpwtTitle)}</h2><pre class="json">${esc(json)}</pre>
      <p class="field-hint">${esc(T.mpwtMap)}</p><p class="note blue">${icon('info')}<span>${esc(T.mpwtNote)}</span></p>
      <div class="w-actions"><button type="button" class="btn btn-outline" id="cpy">${esc(T.copyJson)}</button><button type="button" class="btn btn-dark" data-close>${esc(T.close)}</button></div>`, { label: T.mpwtTitle });
    $('#cpy', sh.el).addEventListener('click', () => { try { navigator.clipboard.writeText(json).then(() => U.toast(T.copied)); } catch (e) { } });
  }
  function camdxCard() {
    const pot = CX().incidents.filter((i) => i.incident_type === 'POTHOLE');
    const by = {}; pot.forEach((i) => { by[i.status] = (by[i.status] || 0) + 1; });
    const act = cxActive().slice(0, 5);
    return `<section class="card camdx"><div class="card-h"><div><h2>${esc(T.camdxTitle)}</h2><p>${esc(T.camdxSub)}</p></div></div>
      <div class="cx-grid"><div><h3>${esc(T.camdxPotholes)} · ${kh(pot.length)}</h3>
        <ul class="cx-stat">${Object.keys(T.incStatus).filter((k) => by[k]).map((k) => `<li><span>${esc(T.incStatus[k])}</span><b>${kh(by[k])}</b></li>`).join('')}</ul></div>
      <div><h3>${esc(T.camdxAlerts)} · ${kh(cxActive().length)}</h3>
        <ul class="cx-alerts">${act.map((a) => `<li>${U.chip('chip-al-' + esc(a.severity), T.alertSev[a.severity] || a.severity)} ${esc(T.alertType[a.alert_type] || a.alert_type)} · ${esc(a.title)}</li>`).join('')}</ul></div></div>
      <p class="field-hint" style="padding:0 16px 14px">${esc(T.camdxNote)}</p></section>`;
  }
  function photoSheet(src) {
    U.sheet(`<div class="ph-photo" style="aspect-ratio:4/3"><img src="${esc(src)}" alt=""></div>`, { label: T.roadPotholes });
  }

  /* ---------------- Dashboard ---------------- */
  O.dash = function () {
    if (need()) return;
    const all = S.clusters();
    const stats = S.roadStats();
    const n = { new: 0, seen: 0, prog: 0, fixed: 0 };
    let reports = 0, danger = 0;
    all.forEach((c) => { n[c.status] += 1; reports += c.count; if (c.status !== 'fixed' && c.sev === 2) danger += 1; });
    const f = O.state.filter;
    let rows = stats.slice();
    if (f !== 'all') rows = rows.filter((s) => s.n[f] > 0);
    if (f === 'fixed') rows = rows.slice().sort((a, b) => b.n.fixed - a.n.fixed);
    const visible = f === 'all' ? all : all.filter((c) => c.status === f);
    const roadCounts = { all: stats.length };
    ['new', 'seen', 'prog', 'fixed'].forEach((k) => { roadCounts[k] = stats.filter((s) => s.n[k] > 0).length; });

    const rowHtml = (s, i) => {
      const tot = s.sevMix[1] + s.sevMix[2] || 1;
      return `<li><a class="road-row" href="#/op/road/${esc(s.road.id)}">
        <span class="rank-no">${kh(i + 1)}</span>
        <span class="road-main"><b>${esc(roadName(s.road))}</b>
          <span class="road-meta">${esc(T.roadType[s.road.type])} · ${esc(T.potholesN(kh(s.open)))} · ${esc(T.reportsN(kh(s.reports)))}${s.n.fixed ? ' · ' + esc(T.fixedN(kh(s.n.fixed))) : ''}</span>
          <span class="sevbar" aria-hidden="true"><i class="b2" style="width:${(s.sevMix[2] / tot) * 100}%"></i><i class="b1" style="width:${(s.sevMix[1] / tot) * 100}%"></i></span>
        </span>
        <span class="road-score"><b>${kh(s.score)}</b><span>${esc(T.scoreLabel)}</span></span>
      </a></li>`;
    };
    const kpi = (k, label, val, sub) => `<div class="kpi" style="--k:${k}"><span>${esc(label)}</span><b>${kh(val)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
    const filt = (key, label) => `<button type="button" data-f="${key}" class="${f === key ? 'on' : ''}" aria-pressed="${f === key}">${esc(label)}<em>${kh(roadCounts[key])}</em></button>`;

    mount(`<div class="op">${top()}
      <main class="op-main">
        <div class="op-head"><div><h1>${esc(T.opDashTitle)}</h1><p>${esc(T.opDashSub(U.fmtDate(Date.now()) + ' ' + U.fmtTime(Date.now())))}</p><p class="wx-op" id="wxOp" hidden></p></div>
          <div class="op-actions"><button class="btn btn-outline btn-sm" id="perm" type="button">${icon('shield')}${esc(T.permBtn)}</button><button class="btn btn-outline btn-sm" id="fx" type="button">${icon('info')}${esc(T.formulaBtn)}</button><button class="btn btn-dark btn-sm" id="csv" type="button">${icon('download')}${esc(T.opExport)}</button></div></div>
        <section class="kpis">
          ${kpi('var(--ink)', T.kpiTotal, reports, T.kpiTotalSub(kh(all.length)))}
          ${kpi('var(--brand)', T.kpiNew, n.new, T.kpiUnit)}
          ${kpi('var(--seen)', T.kpiSeen, n.seen + n.prog, T.kpiUnit)}
          ${kpi('var(--fixed)', T.kpiFixed, n.fixed, T.kpiUnit)}
          ${kpi('var(--s3)', T.kpiDanger, danger, T.kpiUnit)}
        </section>
        <section class="op-grid">
          <div class="card">
            <div class="card-h"><div><h2>${esc(T.rankTitle)}</h2><p>${esc(T.rankSub)} · <button type="button" class="btn-link btn-inline" id="fx2">${esc(T.formulaLink)}</button></p></div></div>
            <div class="filters" role="group">${filt('all', T.filterAll)}${filt('new', T.opStatus.new)}${filt('seen', T.opStatus.seen)}${filt('prog', T.opStatus.prog)}${filt('fixed', T.opStatus.fixed)}</div>
            ${rows.length ? `<ol class="road-list">${rows.map(rowHtml).join('')}</ol>` : `<p class="field-hint" style="padding:16px">${esc(T.emptyFilter)}</p>`}
          </div>
          <div class="card mapcard">
            <div class="card-h"><h2>${esc(T.mapTitle)}</h2>
              <div class="seg" role="group"><button type="button" data-m="heat" class="${O.state.mapMode === 'heat' ? 'on' : ''}">${esc(T.mapHeat)}</button><button type="button" data-m="points" class="${O.state.mapMode === 'points' ? 'on' : ''}">${esc(T.mapPoints)}</button></div></div>
            <div class="map-wrap"><div id="omap" class="map" role="application" aria-label="${esc(T.mapTitle)}"></div></div>
            <div class="map-legend">${[1, 2].map((s) => `<span><i style="background:var(--s${s})"></i>${esc(T.sev[s][0])}</span>`).join('')}<span><i style="background:var(--fixed)"></i>${esc(T.opStatus.fixed)}</span></div>
          </div>
        </section>
        ${camdxCard()}
        ${isAdmin() ? `<section class="op-grid op-grid--even">${hiddenCard()}${logCard()}</section>` : ''}
        <p class="op-note">${icon('info')}<span>${esc(T.opNote)}</span></p>
        <p class="copy">${esc(T.copyright)}</p>
      </main></div>`);
    bindTop();
    U.weather().then((w) => {
      const el = $('#wxOp');
      if (!w || !el) return;
      el.hidden = false;
      el.classList.toggle('rain', w.rain);
      el.innerHTML = `${icon(w.rain ? 'warning' : 'info')}<span>${esc(T.wxPlace)} ${kh(Math.round(w.temp))}°C${U.wxLabel(w) ? ' · ' + esc(U.wxLabel(w)) : ''}${w.rain ? ' · ' + esc(T.wxRainOp) : ''} <small>(MEF DataEF)</small></span>`;
    });
    $('#fx').addEventListener('click', formulaSheet);
    $('#fx2').addEventListener('click', formulaSheet);
    $('#perm').addEventListener('click', permSheet);
    $('#csv').addEventListener('click', exportCsv);
    $$('[data-zoom]').forEach((im) => im.addEventListener('click', () => photoSheet(im.dataset.zoom)));
    $$('[data-act="unhide"]').forEach((b) => b.addEventListener('click', () => { S.unhide(b.dataset.id); U.toast(T.unhidden); rerender(O.dash); }));
    $$('[data-f]').forEach((b) => b.addEventListener('click', () => { O.state.filter = b.dataset.f; rerender(O.dash); }));

    const map = U.makeMap($('#omap'), { zoom: 13, zoomControl: true });
    const pts = visible.length ? visible : all;
    if (pts.length) map.fitBounds(L.latLngBounds(pts.map((c) => [c.lat, c.lng])).pad(0.08), { animate: false });
    const heat = U.heatLayer(f === 'fixed' ? [] : visible);
    const markers = L.layerGroup(visible.map((c) => L.marker([c.lat, c.lng], { icon: U.pinIcon(c), riseOnHover: true }).bindPopup(popupHtml(c))));
    // Fixed potholes have no heat, so that filter always shows points without changing the saved choice
    function setMode(m, byUser) {
      if (byUser) O.state.mapMode = m;
      const eff = f === 'fixed' ? 'points' : m;
      $$('[data-m]').forEach((b) => { b.classList.toggle('on', b.dataset.m === eff); b.disabled = f === 'fixed' && b.dataset.m === 'heat'; });
      if (eff === 'heat') { map.removeLayer(markers); heat.addTo(map); }
      else { map.removeLayer(heat); markers.addTo(map); }
    }
    $$('[data-m]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.m, true)));
    setMode(O.state.mapMode);
  };

  /* ---------------- Road detail ---------------- */
  O.road = function (id) {
    if (need()) return;
    const stats = S.roadStats();
    const idx = stats.findIndex((s) => s.road.id === id);
    if (idx < 0) return location.replace('#/op');
    const st = stats[idx];
    const r = st.road;
    const order = { new: 0, seen: 1, prog: 2, fixed: 3 };
    const list = st.clusters.slice().sort((a, b) => order[a.status] - order[b.status] || (b.count * b.sev) - (a.count * a.sev));
    const w = S.weights();
    const khanNames = st.khans.map((k) => (S.khan(k) || {}).name).filter(Boolean);
    const admin = isAdmin();
    const hid = admin ? S.hiddenClusters().filter((c) => c.road === r.id) : [];
    const reporters = st.clusters.reduce((t, c) => t + c.count, 0);
    const oldest = st.oldest ? U.daysSince(st.oldest) : 0;
    const stat = (k, label, val) => `<div class="kpi" style="--k:${k}"><span>${esc(label)}</span><b>${val}</b></div>`;

    const item = (c) => {
      const photo = S.photoOf(c);
      const days = U.daysSince(c.createdAt);
      let actions = '';
      if (admin) {
        // Admins never change repair status; they can only hide a false or privacy-breaking report (with a reason)
        actions = (c.status === 'fixed' ? `<span class="field-hint">${esc(T.fixedOn(U.fmtDate(c.fixedAt)))}</span>` : '')
          + `<button type="button" class="btn btn-outline btn-sm" data-act="hide" data-id="${esc(c.id)}">${icon('close')}${esc(T.hideBtn)}</button>`;
      } else {
        if (c.status === 'new') actions = `<button type="button" class="btn btn-blue btn-sm" data-act="seen" data-id="${esc(c.id)}">${icon('eye')}${esc(T.markSeen)}</button>`;
        if (c.status === 'seen') actions = `<button type="button" class="btn btn-amber btn-sm" data-act="prog" data-id="${esc(c.id)}">${icon('refresh')}${esc(T.markProg)}</button>`;
        if (c.status === 'seen' || c.status === 'prog') actions += `<button type="button" class="btn btn-green btn-sm" data-act="fix" data-id="${esc(c.id)}">${icon('check')}${esc(T.markFixed)}</button>`;
        if (c.status === 'fixed') actions = `<span class="field-hint">${esc(T.fixedOn(U.fmtDate(c.fixedAt)))}</span><button type="button" class="btn-link" data-act="reopen" data-id="${esc(c.id)}">${esc(T.reopen)}</button>`;
      }
      const media = c.status === 'fixed' && c.after
        ? `<div class="ba"><figure><img src="${esc(photo)}" alt="" loading="lazy"><figcaption>${esc(T.before)}</figcaption></figure><figure><img src="${esc(c.after)}" alt="" loading="lazy"><figcaption>${esc(T.after)}</figcaption></figure></div>`
        : '';
      return `<li class="ph-item" id="p-${esc(c.id)}">
        <div class="ph-item-top"><img src="${esc(photo)}" alt="" loading="lazy" data-zoom="${esc(photo)}">
          <div><div class="chips">${U.chip('chip-kind', T.kinds[c.kind || 1])}${U.sevChip(c.sev)}${statusChip(c.status)}</div>
            <b>${esc(T.reportersN(kh(c.count)))}</b>
            <small>${esc(T.firstReported(U.fmtDate(c.createdAt)))}${c.status !== 'fixed' ? ' · ' + esc(T.openDays(kh(days))) : ''}${S.khan(c.khan) ? ' · ' + esc(T.khanLabel(S.khan(c.khan).name)) : ''}${c.takenAt && U.fmtDate(c.takenAt) !== U.fmtDate(c.createdAt) ? ' · ' + esc(T.takenOn(U.fmtDate(c.takenAt))) : ''}</small>
            <small class="auth-line">${icon('city')}${esc(T.respBy(T.authFull(c.auth, (S.khan(c.khan) || {}).name)))}</small>
            ${c.status === 'fixed' && c.verifiedN ? `<small class="ver">${icon('shield')}${esc(T.verifiedN(kh(c.verifiedN)))}</small>` : ''}</div></div>
        ${(c.notes || []).length ? `<div class="notes"><b>${esc(T.notesTitle)}</b>${c.notes.map((n) => `<p>«${esc(n.text)}»<small>${esc(U.fmtDate(n.at))}</small></p>`).join('')}</div>` : ''}
        ${media}<div class="ph-actions">${actions}<button type="button" class="btn-link" data-act="mpwt" data-id="${esc(c.id)}">${esc(T.mpwtBtn)}</button></div></li>`;
    };

    mount(`<div class="op">${top()}
      <main class="op-main">
        <a class="crumb" href="#/op">${icon('back')}${esc(T.backToList)}</a>
        <div class="road-head"><div><h1>${esc(roadName(r))}</h1><div class="chips"><span class="chip chip-new">${esc(T.roadType[r.type])} · ${esc(T.roadWeight(n2(r.type / 3)))}</span>${khanNames.map((k) => `<span class="chip chip-seen">${esc(T.khanLabel(k))}</span>`).join('')}${idx < 3 && st.score > 0 ? `<span class="chip chip-s3">${esc(T.rankTitle)} · ${kh(idx + 1)}</span>` : ''}</div></div>
          <div class="score-pill"><span>${esc(T.scoreLabel)}</span><b>${kh(st.score)}</b></div></div>
        <section class="road-stats">
          ${stat('var(--brand)', T.opStatus.new, kh(st.n.new))}
          ${stat('var(--seen)', T.opStatus.seen, kh(st.n.seen))}
          ${stat('var(--prog)', T.opStatus.prog, kh(st.n.prog))}
          ${stat('var(--fixed)', T.opStatus.fixed, kh(st.n.fixed))}
          ${stat('var(--ink)', T.statReporters, kh(reporters))}
          ${stat('var(--s3)', T.statOldest, esc(T.daysN(kh(oldest))))}
        </section>
        <section class="card fx-card"><div class="card-h"><div><h2>${esc(T.formulaTitle)}</h2><p>${esc(T.formula)}</p></div><button type="button" class="btn btn-outline btn-sm" id="fx3">${icon('info')}${esc(T.formulaBtn)}</button></div>
          <ul class="fx-bars">${['R', 'S', 'C', 'P'].map((k) => `<li><span>${esc(T.factors[k][0])}</span><i><b style="width:${st.f[k] * 100}%"></b></i><em>${n2(st.f[k])} × ${kh(w[k])} = ${n2(st.f[k] * w[k])}</em></li>`).join('')}</ul></section>
        <section class="op-grid">
          <div class="card">
            <div class="card-h"><h2>${esc(T.roadPotholes)}</h2>${st.n.new && !admin ? `<button type="button" class="btn btn-outline btn-sm" id="allSeen">${icon('eye')}${esc(T.markAllSeen)}</button>` : ''}</div>
            <ul class="ph-list">${list.map(item).join('')}${hid.map(hiddenItem).join('')}</ul>
          </div>
          <div class="card mapcard">
            <div class="card-h"><h2>${esc(T.mapTitle)}</h2></div>
            <div class="map-wrap"><div id="rmapop" class="map" role="application" aria-label="${esc(T.mapTitle)}"></div></div>
            <div class="map-legend">${[1, 2].map((s) => `<span><i style="background:var(--s${s})"></i>${esc(T.sev[s][0])}</span>`).join('')}<span><i style="background:var(--fixed)"></i>${esc(T.opStatus.fixed)}</span></div>
          </div>
        </section>
        <p class="copy">${esc(T.copyright)}</p>
      </main></div>`);
    bindTop();
    $('#fx3').addEventListener('click', formulaSheet);

    const map = U.makeMap($('#rmapop'), { zoom: 15, zoomControl: true });
    if (r.line.length) {
      L.polyline(r.line, { color: '#16191D', weight: 9, opacity: 0.18, interactive: false }).addTo(map);
      L.polyline(r.line, { color: '#F5B800', weight: 4, opacity: 0.95, dashArray: '10 8', interactive: false }).addTo(map);
    }
    const pts = r.line.concat(list.map((c) => [c.lat, c.lng]));
    if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(0.15), { animate: false });
    list.forEach((c) => L.marker([c.lat, c.lng], { icon: U.pinIcon(c) }).on('click', () => {
      const el = document.getElementById('p-' + c.id);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.style.boxShadow = '0 0 0 3px var(--brand)'; setTimeout(() => { el.style.boxShadow = ''; }, 1400); }
    }).addTo(map));

    $$('[data-zoom]').forEach((im) => im.addEventListener('click', () => photoSheet(im.dataset.zoom)));
    $$('[data-act]').forEach((b) => b.addEventListener('click', () => {
      const cid = b.dataset.id;
      if (b.dataset.act === 'seen') { S.setStatus(cid, 'seen'); U.toast(T.updated); rerender(() => O.road(id)); }
      if (b.dataset.act === 'prog') { S.setStatus(cid, 'prog'); U.toast(T.updated); rerender(() => O.road(id)); }
      if (b.dataset.act === 'reopen') { S.setStatus(cid, 'new'); U.toast(T.updated); rerender(() => O.road(id)); }
      if (b.dataset.act === 'fix') fixSheet(cid, id);
      if (b.dataset.act === 'mpwt') { const c = S.cluster(cid); if (c) mpwtSheet(c); }
      if (b.dataset.act === 'hide' && admin) hideSheet(cid, () => rerender(() => O.road(id)));
      if (b.dataset.act === 'unhide' && admin) { S.unhide(cid); U.toast(T.unhidden); rerender(() => O.road(id)); }
    }));
    const all = $('#allSeen');
    if (all) all.addEventListener('click', () => { list.filter((c) => c.status === 'new').forEach((c) => S.setStatus(c.id, 'seen')); U.toast(T.updated); rerender(() => O.road(id)); });
  };

  /* After-repair photo, then mark fixed */
  function fixSheet(cid, roadId) {
    let photo = null;
    const sh = U.sheet(`<h2>${esc(T.fixSheetTitle)}</h2><p class="field-hint">${esc(T.fixSheetText)}</p>
      <div class="fix-preview" id="fp">${icon('image')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <label class="btn btn-outline" for="fixFile" style="cursor:pointer">${icon('camera')}${esc(T.fixPick)}</label>
        <button type="button" class="btn btn-outline" id="fixSample">${icon('image')}${esc(T.fixSample)}</button>
      </div>
      <input type="file" id="fixFile" accept="image/*" hidden>
      <button type="button" class="btn btn-green btn-lg" id="fixSave" disabled>${icon('check')}${esc(T.markFixed)}</button>
      <button type="button" class="btn-link" data-close style="justify-self:center;color:var(--muted)">${esc(T.cancel)}</button>`, { label: T.fixSheetTitle });
    const fp = $('#fp', sh.el), save = $('#fixSave', sh.el);
    const show = (src) => { photo = src; fp.innerHTML = `<img src="${esc(src)}" alt="">`; save.disabled = false; };
    $('#fixSample', sh.el).addEventListener('click', () => show(IJ.SAMPLE_AFTER[Math.floor(Date.now() / 1000) % IJ.SAMPLE_AFTER.length]));
    $('#fixFile', sh.el).addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try { show(await U.shrinkPhoto(f, 720)); } catch (err) { U.toast(T.photoError); }
    });
    save.addEventListener('click', () => {
      if (!photo) { U.toast(T.fixNeedPhoto); return; }
      const ok = S.setStatus(cid, 'fixed', photo);
      U.closeSheet();
      U.toast(ok ? T.updatedFixed : T.afterNotSaved);
      rerender(() => O.road(roadId));
    });
  }
})();
