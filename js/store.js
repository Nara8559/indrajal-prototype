/* Indrajal. Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
/* Local data layer. No backend: everything lives in this browser's localStorage.
   Clusters = potholes on the map (one per spot, with a reporter count).
   Subs     = submissions made on this device, linked to a cluster and to the phone number that made them. */
(function () {
  const IJ = window.IJ;
  const V = 'ij1.';
  const K = { clusters: V + 'clusters', subs: V + 'subs', session: V + 'session', op: V + 'op', seeded: V + 'seeded', demo: V + 'demo', log: V + 'log' };
  const SEED_V = 4; // bump whenever IJ.SEED / IJ.SEED_MINE change, so every browser gets the new example data
  const LOG_MAX = 200;
  const mem = {};   // holds values whose write to localStorage failed (blocked or full); always newer than storage
  const DAY = 86400000;

  function read(k, d) {
    if (k in mem) return JSON.parse(mem[k]);
    try {
      const v = localStorage.getItem(k);
      if (v != null) return JSON.parse(v);
    } catch (e) { /* blocked or corrupt */ }
    return d;
  }
  function write(k, v) {
    const s = JSON.stringify(v);
    try { localStorage.setItem(k, s); delete mem[k]; return true; }
    catch (e) { mem[k] = s; return false; }
  }
  function remove(k) { try { localStorage.removeItem(k); } catch (e) { } delete mem[k]; }

  /* ---------- geometry ---------- */
  function dist(a, b) {
    const R = 6371000, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  function distToSeg(p, a, b) {
    const ky = 110574, kx = 111320 * Math.cos(p.lat * Math.PI / 180);
    const ax = (a[1] - p.lng) * kx, ay = (a[0] - p.lat) * ky;
    const bx = (b[1] - p.lng) * kx, by = (b[0] - p.lat) * ky;
    const dx = bx - ax, dy = by - ay;
    const len = dx * dx + dy * dy;
    let t = len ? -(ax * dx + ay * dy) / len : 0;
    t = Math.max(0, Math.min(1, t));
    const x = ax + t * dx, y = ay + t * dy;
    return Math.sqrt(x * x + y * y);
  }
  function roadAt(p) {
    let best = null, bd = Infinity;
    IJ.ROADS.forEach((r) => {
      for (let i = 0; i < r.line.length - 1; i++) {
        const d = distToSeg(p, r.line[i], r.line[i + 1]);
        if (d < bd) { bd = d; best = r; }
      }
    });
    return bd <= IJ.ROAD_SNAP_M ? best : null;
  }
  function road(id) { return IJ.ROADS.find((r) => r.id === id) || IJ.OTHER_ROAD; }

  /* ---------- seed / demo ---------- */
  function seed(now) {
    now = now || Date.now();
    const clusters = IJ.SEED.map((s) => ({
      id: s.id, road: s.road, lat: s.lat, lng: s.lng, sev: s.sev, baseSev: s.sev, count: s.count, status: s.status,
      createdAt: now - s.days * DAY - 3600000 * 3,
      seenAt: s.seenDays != null ? now - s.seenDays * DAY : null,
      fixedAt: s.fixedDays != null ? now - s.fixedDays * DAY : null,
      photo: s.photo, after: s.after || null, sample: true,
      hidden: s.hidden ? { reason: s.hidden.reason, at: now - s.hidden.days * DAY - 3600000 * 5, by: 'admin' } : null
    }));
    const subs = IJ.SEED_MINE.map((m) => ({ id: m.id, cluster: m.cluster, sev: m.sev, at: now - m.days * DAY - 3600000 * 3, photo: null, sample: true }));
    // Example activity log, built from the sample dates so it matches the dashboard
    const log = [];
    clusters.forEach((c) => {
      if (c.seenAt) log.push({ at: c.seenAt, role: 'official', act: 'seen', cluster: c.id, road: c.road });
      if (c.fixedAt) log.push({ at: c.fixedAt, role: 'official', act: 'fixed', cluster: c.id, road: c.road });
      if (c.hidden) log.push({ at: c.hidden.at, role: 'admin', act: 'hide', cluster: c.id, road: c.road, reason: c.hidden.reason });
    });
    log.sort((a, b) => b.at - a.at);
    write(K.clusters, clusters);
    write(K.subs, subs);
    write(K.log, log.slice(0, LOG_MAX));
    write(K.seeded, SEED_V);
  }
  /* First visit: seed. Older example data: replace it. Reports that made their own pothole on this device are kept;
     reports that added +1 to an example pothole are reset together with the example data. */
  function ensureSeed() {
    const v = read(K.seeded, 0);
    if (v === SEED_V) return;
    const keepC = v ? allClusters().filter((c) => !c.sample) : [];
    const keepS = v ? subs().filter((s) => !s.sample && keepC.some((c) => c.id === s.cluster)) : [];
    seed();
    if (keepC.length) saveClusters(allClusters().concat(keepC));
    if (keepS.length) saveSubs(keepS.concat(subs()));
  }
  function resetAll() {
    pending = null;
    remove(K.session); remove(K.op);
    seed();
  }
  function isDemo() { return !!read(K.demo, 0); }
  function setDemo(on) { if (on) write(K.demo, 1); else remove(K.demo); }

  /* ---------- clusters & subs ----------
     allClusters = everything kept on the device, including reports an admin has hidden.
     clusters    = what the public map, the ranking and the citizen app may show (not hidden). */
  const allClusters = () => read(K.clusters, []);
  const clusters = () => allClusters().filter((c) => !c.hidden);
  const hiddenClusters = () => allClusters().filter((c) => c.hidden);
  const saveClusters = (c) => write(K.clusters, c);
  const subs = () => read(K.subs, []);
  const saveSubs = (s) => write(K.subs, s);
  const cluster = (id) => allClusters().find((c) => c.id === id) || null;
  function photoOf(c) {
    if (!c) return IJ.SAMPLE_PHOTOS[0];
    if (c.photo) return c.photo;
    if (c.photoSub) { const s = subs().find((x) => x.id === c.photoSub); if (s && s.photo) return s.photo; }
    return IJ.SAMPLE_PHOTOS[0];
  }
  let seq = 0;
  function uid(p) { seq += 1; return p + Date.now().toString(36) + '-' + seq.toString(36) + Math.floor(Math.random() * 1296).toString(36); }

  /* The signed-in person's reports (plus the shared sample ones) */
  function mySubs() {
    const s = session();
    const phone = s && s.consentAt ? s.phone : null;
    return subs().filter((x) => x.sample || (phone && x.phone === phone));
  }

  /* Add a citizen report. Merges into an open pothole within MERGE_M metres. */
  function addReport({ lat, lng, sev, photo }) {
    const all = allClusters();
    const p = { lat, lng };
    let near = null, nd = Infinity;
    all.forEach((c) => {
      if (c.status === 'fixed' || c.hidden) return;
      const d = dist(p, c);
      if (d < nd) { nd = d; near = c; }
    });
    const now = Date.now();
    const subId = uid('u');
    let c, merged = false;
    if (near && nd <= IJ.MERGE_M) {
      c = near; merged = true;
      if (c.sample && c.baseSev == null) c.baseSev = c.sev;
      c.count += 1;
      c.sev = Math.max(c.sev, sev);
    } else {
      const r = roadAt(p);
      c = { id: uid('c'), road: r ? r.id : 'rother', lat, lng, sev, count: 1, status: 'new', createdAt: now, seenAt: null, fixedAt: null, photo: null, photoSub: subId, after: null };
      all.push(c);
    }
    const okC = saveClusters(all);
    const list = subs();
    const s = session();
    const sub = { id: subId, cluster: c.id, sev, at: now, photo: photo || null, phone: s ? s.phone : null };
    list.unshift(sub);
    let okS = saveSubs(list);
    let lostPhoto = false;
    if (!okS && photo) { // storage full: keep the report, drop the photo
      sub.photo = null; lostPhoto = true;
      okS = saveSubs(list);
    }
    return { cluster: c, merged, sub, lostPhoto, saved: okC && okS };
  }

  function deleteSub(id) {
    const list = subs();
    const i = list.findIndex((s) => s.id === id);
    if (i < 0) return null;
    const [sub] = list.splice(i, 1);
    saveSubs(list);
    const all = allClusters();
    const ci = all.findIndex((c) => c.id === sub.cluster);
    let removedCluster = null, prev = null;
    if (ci >= 0) {
      const cl = all[ci];
      prev = { count: cl.count, photoSub: cl.photoSub, sev: cl.sev };
      cl.count = Math.max(0, cl.count - 1);
      if (cl.count === 0 && !cl.sample) {
        removedCluster = all.splice(ci, 1)[0];
      } else {
        // the deleted photo must not stay on the public pothole: switch to another report's photo, or the sample picture
        if (cl.photoSub === sub.id) {
          const alt = list.find((x) => x.cluster === cl.id && x.photo);
          cl.photoSub = alt ? alt.id : null;
        }
        // severity: recompute without this report
        const rest = list.filter((x) => x.cluster === cl.id).map((x) => x.sev);
        const base = cl.sample ? (cl.baseSev != null ? cl.baseSev : cl.sev) : 0;
        const sev = Math.max(base, ...rest);
        if (sev > 0) cl.sev = sev;
      }
      saveClusters(all);
    }
    return function undo() {
      const l = subs(); l.splice(Math.min(i, l.length), 0, sub); saveSubs(l);
      const a = allClusters();
      if (removedCluster) a.push(removedCluster);
      else {
        const c = a.find((x) => x.id === sub.cluster);
        if (c && prev) { c.count = prev.count; c.photoSub = prev.photoSub; c.sev = prev.sev; }
      }
      saveClusters(a);
    };
  }

  /* ---------- activity log: every operator action is recorded with role and time ---------- */
  const log = () => read(K.log, []);
  function addLog(entry) {
    const l = log();
    l.unshift(Object.assign({ at: Date.now(), role: opRole() }, entry));
    write(K.log, l.slice(0, LOG_MAX));
  }

  /* Only officials change repair status (the operator screen enforces this) */
  function setStatus(id, status, after) {
    const all = allClusters();
    const c = all.find((x) => x.id === id);
    if (!c) return false;
    const now = Date.now();
    c.status = status;
    if (status === 'new') { c.seenAt = null; c.fixedAt = null; c.after = null; }
    if (status === 'seen') { c.seenAt = c.seenAt || now; c.fixedAt = null; }
    if (status === 'fixed') { c.seenAt = c.seenAt || now; c.fixedAt = now; if (after) c.after = after; }
    const ok = saveClusters(all);
    addLog({ act: status, cluster: c.id, road: c.road });
    return ok;
  }

  /* Only admins hide reports. Hidden reports are kept (never deleted) and can be shown again. */
  function hide(id, reason) {
    const all = allClusters();
    const c = all.find((x) => x.id === id);
    if (!c || c.hidden) return false;
    c.hidden = { reason, at: Date.now(), by: opRole() };
    const ok = saveClusters(all);
    addLog({ act: 'hide', cluster: c.id, road: c.road, reason });
    return ok;
  }
  function unhide(id) {
    const all = allClusters();
    const c = all.find((x) => x.id === id);
    if (!c || !c.hidden) return false;
    const reason = c.hidden.reason;
    c.hidden = null;
    const ok = saveClusters(all);
    addLog({ act: 'unhide', cluster: c.id, road: c.road, reason });
    return ok;
  }

  /* Road ranking: score = sum(count x severity) x road weight, open potholes only (hidden reports are not counted) */
  function roadStats() {
    const all = clusters();
    const map = {};
    all.forEach((c) => {
      const r = road(c.road);
      const key = r.id;
      if (!map[key]) map[key] = { road: r, clusters: [], score: 0, open: 0, n: { new: 0, seen: 0, fixed: 0 }, reports: 0, sevMix: { 1: 0, 2: 0, 3: 0 }, oldest: null };
      const s = map[key];
      s.clusters.push(c);
      s.n[c.status] += 1;
      s.reports += c.count;
      if (c.status !== 'fixed') {
        s.open += 1;
        s.score += c.count * c.sev;
        s.sevMix[c.sev] += 1;
        if (!s.oldest || c.createdAt < s.oldest) s.oldest = c.createdAt;
      }
    });
    return Object.values(map).map((s) => { s.score = s.score * (s.road.type || 1); return s; })
      .sort((a, b) => b.score - a.score || b.reports - a.reports);
  }

  /* ---------- citizen session ----------
     Before consent, the phone number lives only in memory (nothing is written to the device).
     It is saved only when the person ticks the consent box. */
  let pending = null;
  const session = () => pending || read(K.session, null);
  function setPhone(phone) { remove(K.session); pending = { phone, verifiedAt: null, consentAt: null }; }
  function verify() { if (pending) pending.verifiedAt = Date.now(); }
  function consent() {
    const s = session();
    if (!s) return;
    s.consentAt = Date.now(); s.consentVersion = 1;
    write(K.session, s);
    pending = null;
  }
  function logout() { pending = null; remove(K.session); }
  function withdraw() {
    // delete this person's own reports (and their effect on counts, severity and photos), then the phone number
    mySubs().filter((s) => !s.sample).forEach((s) => deleteSub(s.id));
    pending = null;
    remove(K.session);
  }
  function citizenState() {
    const s = session();
    if (!s || !s.phone) return 'login';
    if (!s.verifiedAt) return 'otp';
    if (!s.consentAt) return 'consent';
    return 'ok';
  }

  /* ---------- operator session (role: 'official' or 'admin') ---------- */
  const OP_ROLES = ['official', 'admin'];
  const opLoggedIn = () => !!read(K.op, null);
  const opLogin = (role) => write(K.op, { at: Date.now(), role: OP_ROLES.includes(role) ? role : 'official' });
  const opLogout = () => remove(K.op);
  function opRole() { const o = read(K.op, null); return o && OP_ROLES.includes(o.role) ? o.role : 'official'; }

  IJ.store = {
    K, ensureSeed, resetAll, isDemo, setDemo,
    clusters, allClusters, hiddenClusters, cluster, subs, mySubs, photoOf, addReport, deleteSub, setStatus, hide, unhide, log, roadStats, road, roadAt, dist,
    session, setPhone, verify, consent, logout, withdraw, citizenState,
    opLoggedIn, opLogin, opLogout, opRole
  };
})();
