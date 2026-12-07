/* Local data layer. No backend: everything lives in this browser's localStorage.
   Clusters = potholes on the map (one per spot, with a reporter count).
   Subs     = this user's own submissions, linked to a cluster. */
(function () {
  const IJ = window.IJ;
  const V = 'ij1.';
  const K = { clusters: V + 'clusters', subs: V + 'subs', session: V + 'session', op: V + 'op', seeded: V + 'seeded', demo: V + 'demo' };
  const mem = {}; // fallback when storage is blocked
  const DAY = 86400000;

  function read(k, d) {
    try {
      const v = localStorage.getItem(k);
      if (v != null) return JSON.parse(v);
    } catch (e) { /* blocked or corrupt */ }
    return k in mem ? JSON.parse(mem[k]) : d;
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
      id: s.id, road: s.road, lat: s.lat, lng: s.lng, sev: s.sev, count: s.count, status: s.status,
      createdAt: now - s.days * DAY - 3600000 * 3,
      seenAt: s.seenDays != null ? now - s.seenDays * DAY : null,
      fixedAt: s.fixedDays != null ? now - s.fixedDays * DAY : null,
      photo: s.photo, after: s.after || null, sample: true
    }));
    const subs = IJ.SEED_MINE.map((m) => ({ id: m.id, cluster: m.cluster, sev: m.sev, at: now - m.days * DAY - 3600000 * 3, photo: null, sample: true }));
    write(K.clusters, clusters);
    write(K.subs, subs);
    write(K.seeded, 1);
  }
  function ensureSeed() { if (!read(K.seeded, 0)) seed(); }
  function resetAll() {
    remove(K.session); remove(K.op);
    seed();
  }
  function isDemo() { return !!read(K.demo, 0); }
  function setDemo(on) { if (on) write(K.demo, 1); else remove(K.demo); }

  /* ---------- clusters & subs ---------- */
  const clusters = () => read(K.clusters, []);
  const saveClusters = (c) => write(K.clusters, c);
  const subs = () => read(K.subs, []);
  const saveSubs = (s) => write(K.subs, s);
  const cluster = (id) => clusters().find((c) => c.id === id) || null;
  function photoOf(c) {
    if (!c) return IJ.SAMPLE_PHOTOS[0];
    if (c.photo) return c.photo;
    if (c.photoSub) { const s = subs().find((x) => x.id === c.photoSub); if (s && s.photo) return s.photo; }
    return IJ.SAMPLE_PHOTOS[0];
  }
  let seq = 0;
  function uid(p) { seq += 1; return p + Date.now().toString(36) + '-' + seq.toString(36) + Math.floor(Math.random() * 1296).toString(36); }

  /* Add a citizen report. Merges into an open pothole within MERGE_M metres. */
  function addReport({ lat, lng, sev, photo }) {
    const all = clusters();
    const p = { lat, lng };
    let near = null, nd = Infinity;
    all.forEach((c) => {
      if (c.status === 'fixed') return;
      const d = dist(p, c);
      if (d < nd) { nd = d; near = c; }
    });
    const now = Date.now();
    const subId = uid('u');
    let c, merged = false;
    if (near && nd <= IJ.MERGE_M) {
      c = near; merged = true;
      c.count += 1;
      c.sev = Math.max(c.sev, sev);
    } else {
      const r = roadAt(p);
      c = { id: uid('c'), road: r ? r.id : 'rother', lat, lng, sev, count: 1, status: 'new', createdAt: now, seenAt: null, fixedAt: null, photo: null, photoSub: subId, after: null };
      all.push(c);
    }
    saveClusters(all);
    const list = subs();
    const sub = { id: subId, cluster: c.id, sev, at: now, photo: photo || null };
    list.unshift(sub);
    let ok = saveSubs(list);
    let lostPhoto = false;
    if (!ok && photo) { // storage full: keep the report, drop the photo
      sub.photo = null; lostPhoto = true;
      ok = saveSubs(list);
    }
    return { cluster: c, merged, sub, lostPhoto };
  }

  function deleteSub(id) {
    const list = subs();
    const i = list.findIndex((s) => s.id === id);
    if (i < 0) return null;
    const [sub] = list.splice(i, 1);
    saveSubs(list);
    const all = clusters();
    const ci = all.findIndex((c) => c.id === sub.cluster);
    let removedCluster = null, prev = null;
    if (ci >= 0) {
      prev = { count: all[ci].count, photoSub: all[ci].photoSub };
      all[ci].count = Math.max(0, all[ci].count - 1);
      if (all[ci].count === 0 && !all[ci].sample) { removedCluster = all.splice(ci, 1)[0]; }
      else if (all[ci].photoSub === sub.id && sub.photo) { all[ci].photo = sub.photo; all[ci].photoSub = null; }
      saveClusters(all);
    }
    return function undo() {
      const l = subs(); l.splice(Math.min(i, l.length), 0, sub); saveSubs(l);
      const a = clusters();
      if (removedCluster) a.push(removedCluster);
      else {
        const c = a.find((x) => x.id === sub.cluster);
        if (c && prev) { c.count = prev.count; if (prev.photoSub) { c.photoSub = prev.photoSub; if (c.photo === sub.photo) c.photo = null; } }
      }
      saveClusters(a);
    };
  }

  function setStatus(id, status, after) {
    const all = clusters();
    const c = all.find((x) => x.id === id);
    if (!c) return false;
    const now = Date.now();
    c.status = status;
    if (status === 'new') { c.seenAt = null; c.fixedAt = null; c.after = null; }
    if (status === 'seen') { c.seenAt = c.seenAt || now; c.fixedAt = null; }
    if (status === 'fixed') { c.seenAt = c.seenAt || now; c.fixedAt = now; if (after) c.after = after; }
    let ok = saveClusters(all);
    if (!ok && after && after.startsWith('data:')) { c.after = IJ.SAMPLE_AFTER[0]; ok = saveClusters(all); }
    return ok;
  }

  /* Road ranking: score = sum(count x severity) x road weight, open potholes only */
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

  /* ---------- citizen session ---------- */
  const session = () => read(K.session, null);
  function setPhone(phone) { write(K.session, { phone, verifiedAt: null, consentAt: null }); }
  function verify() { const s = session(); if (s) { s.verifiedAt = Date.now(); write(K.session, s); } }
  function consent() { const s = session(); if (s) { s.consentAt = Date.now(); s.consentVersion = 1; write(K.session, s); } }
  function logout() { remove(K.session); }
  function withdraw() {
    // delete this user's submissions and their effect on counts, then the session
    subs().slice().forEach((s) => deleteSub(s.id));
    saveSubs([]);
    remove(K.session);
  }
  function citizenState() {
    const s = session();
    if (!s || !s.phone) return 'login';
    if (!s.verifiedAt) return 'otp';
    if (!s.consentAt) return 'consent';
    return 'ok';
  }

  /* ---------- operator session ---------- */
  const opLoggedIn = () => !!read(K.op, null);
  const opLogin = () => write(K.op, { at: Date.now() });
  const opLogout = () => remove(K.op);

  IJ.store = {
    K, ensureSeed, resetAll, isDemo, setDemo,
    clusters, cluster, subs, photoOf, addReport, deleteSub, setStatus, roadStats, road, roadAt, dist,
    session, setPhone, verify, consent, logout, withdraw, citizenState,
    opLoggedIn, opLogin, opLogout
  };
})();
