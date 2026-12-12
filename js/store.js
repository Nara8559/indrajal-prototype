/* GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
/* Local data layer. No backend: everything lives in this browser's localStorage.
   Clusters = potholes on the map (one per spot, with a reporter count).
   Subs     = submissions made on this device, linked to a cluster and to the phone number that made them. */
(function () {
  const IJ = window.IJ;
  const V = 'ij1.';
  const K = { clusters: V + 'clusters', subs: V + 'subs', session: V + 'session', op: V + 'op', seeded: V + 'seeded', demo: V + 'demo', log: V + 'log', weights: V + 'weights' };
  const SEED_V = 6; // bump whenever IJ.SEED / IJ.SEED_MINE change, so every browser gets the new example data
  /* Size changed on 11 Dec 2026 from 3 levels to 2 (smaller / bigger than a motorbike tyre).
     Old data: small and medium (palm, tyre-sized) -> 1, dangerous -> 2. Same rule for example data and kept reports. */
  const toSize = (v) => (v >= 3 ? 2 : 1);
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
  /* Khan code of a point: the khan whose OpenStreetMap outline contains it (crossing count), or null outside Phnom Penh */
  function khanAt(p) {
    const L = IJ.KHAN_LINES || {};
    for (const code in L) {
      let c = false;
      L[code].forEach((ln) => {
        for (let i = 1; i < ln.length; i++) {
          const a = ln[i - 1], b = ln[i];
          if ((a[0] > p.lat) !== (b[0] > p.lat) && p.lng < ((b[1] - a[1]) * (p.lat - a[0])) / (b[0] - a[0]) + a[1]) c = !c;
        }
      });
      if (c) return code;
    }
    return null;
  }
  const khan = (code) => (IJ.KHANS && IJ.KHANS[code]) || null;
  /* Which authority looks after the road at a point (team road-authority layer, Law on Roads 2014):
     MPWT (national roads, expressways) or MRD (rural roads) when one is within 20 m; otherwise Phnom Penh Capital Hall,
     through the office of the khan the point is in (khanAt, 14 khans). Also gives the nearest street name within 40 m. */
  let authSegs = null;
  function decodePoly(s) {
    const pts = []; let i = 0, lat = 0, lng = 0;
    while (i < s.length) {
      for (let k = 0; k < 2; k++) {
        let b, sh = 0, r = 0;
        do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
        const d = r & 1 ? ~(r >> 1) : r >> 1;
        if (k === 0) lat += d; else lng += d;
      }
      pts.push([lat / 1e5, lng / 1e5]);
    }
    return pts;
  }
  function authSegments() {
    if (!authSegs && IJ.AUTH) {
      authSegs = IJ.AUTH.segs.map(([a, n, b, p]) => {
        const line = decodePoly(p);
        let s = 90, w = 180, nn = -90, e = -180;
        line.forEach(([y, x]) => { if (y < s) s = y; if (y > nn) nn = y; if (x < w) w = x; if (x > e) e = x; });
        return { a, n, b, line, box: [s - 0.0005, w - 0.0005, nn + 0.0005, e + 0.0005] };
      });
    }
    return authSegs || [];
  }
  function authAt(p) {
    const A = IJ.AUTH;
    let near = null, nd = Infinity, named = null, ndn = Infinity;
    authSegments().forEach((g) => {
      if (p.lat < g.box[0] || p.lat > g.box[2] || p.lng < g.box[1] || p.lng > g.box[3]) return;
      for (let i = 0; i < g.line.length - 1; i++) {
        const d = distToSeg(p, g.line[i], g.line[i + 1]);
        if (g.a !== 2 && d < nd) { nd = d; near = g; }
        if (g.n >= 0 && d < ndn) { ndn = d; named = g; }
      }
    });
    const g = near && nd <= 20 && !(named && named.a === 2 && ndn < nd - 5) ? near : null;
    const nameSeg = g && g.n >= 0 ? g : named && ndn <= 40 ? named : null;
    const city = A ? A.basis.find((x) => x.indexOf('៥(៣)') >= 0) : null;
    return { code: g ? A.auth[g.a] : 'PPCA', khan: khanAt(p), name: nameSeg ? A.names[nameSeg.n] : null, basis: g ? A.basis[g.b] : city };
  }

  /* ---------- seed / demo ---------- */
  function seed(now) {
    now = now || Date.now();
    const clusters = IJ.SEED.map((s) => ({
      id: s.id, road: s.road, lat: s.lat, lng: s.lng, sev: toSize(s.sev), baseSev: toSize(s.sev), count: s.count, status: s.status,
      khan: khanAt(s), kind: s.kind || 1, auth: authAt(s).code, progAt: s.progDays != null ? now - s.progDays * DAY : null,
      createdAt: now - s.days * DAY - 3600000 * 3,
      seenAt: s.seenDays != null ? now - s.seenDays * DAY : null,
      fixedAt: s.fixedDays != null ? now - s.fixedDays * DAY : null,
      photo: s.photo, after: s.after || null, sample: true,
      notes: (s.notes || []).map((t) => ({ at: now - s.days * DAY, text: t, sub: null })),
      verifiedN: s.verifiedN || 0,
      hidden: s.hidden ? { reason: s.hidden.reason, at: now - s.hidden.days * DAY - 3600000 * 5, by: 'admin' } : null
    }));
    const subs = IJ.SEED_MINE.map((m) => ({ id: m.id, cluster: m.cluster, sev: toSize(m.sev), at: now - m.days * DAY - 3600000 * 3, photo: null, sample: true }));
    // Example activity log, built from the sample dates so it matches the dashboard
    const log = [];
    clusters.forEach((c) => {
      if (c.seenAt) log.push({ at: c.seenAt, role: 'official', act: 'seen', cluster: c.id, road: c.road });
      if (c.progAt) log.push({ at: c.progAt, role: 'official', act: 'prog', cluster: c.id, road: c.road });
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
    if (v && v < 5) { // reports kept from before the 2-size change
      keepC.forEach((c) => { c.sev = toSize(c.sev); c.khan = c.khan || khanAt(c); c.notes = c.notes || []; c.verifiedN = c.verifiedN || 0; });
      keepS.forEach((s) => { s.sev = toSize(s.sev); });
    }
    if (v && v < 6) keepC.forEach((c) => { c.kind = c.kind || 1; c.auth = c.auth || authAt(c).code; });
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
  function addReport({ lat, lng, sev, photo, comment, kind, takenAt }) {
    comment = String(comment || '').trim().slice(0, 200);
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
      c = { id: uid('c'), road: r ? r.id : 'rother', khan: khanAt(p), lat, lng, sev, count: 1, kind: kind || 1, auth: authAt(p).code, takenAt: takenAt || now, status: 'new', createdAt: now, seenAt: null, fixedAt: null, photo: null, photoSub: subId, after: null, notes: [], verifiedN: 0 };
      all.push(c);
    }
    if (comment) { c.notes = (c.notes || []).concat({ at: now, text: comment, sub: subId }).slice(-5); }
    const okC = saveClusters(all);
    const list = subs();
    const s = session();
    const sub = { id: subId, cluster: c.id, sev, kind: kind || 1, at: now, takenAt: takenAt || now, photo: photo || null, phone: s && s.phone ? s.phone : null, anon: !!(s && s.anon), comment: comment || null };
    list.unshift(sub);
    let okS = saveSubs(list);
    let lostPhoto = false;
    if (!okS && photo) { // storage full: keep the report, drop the photo
      sub.photo = null; lostPhoto = true;
      okS = saveSubs(list);
    }
    return { cluster: c, merged, sub, lostPhoto, saved: okC && okS };
  }

  /* Panel rule (11 Dec 2026): a citizen can delete a report only while it is "sent".
     Once an official has acknowledged the pothole (seen or fixed), it stays. If an official reopens it, it is "sent" again. */
  function canDelete(sub) {
    const c = sub && cluster(sub.cluster);
    return !!c && c.status === 'new';
  }
  /* Citizen confirms the repair (optional, own report only, after "fixed") */
  function verifyFix(subId) {
    const list = subs();
    const s = list.find((x) => x.id === subId);
    const all = allClusters();
    const c = s && all.find((x) => x.id === s.cluster);
    if (!s || !c || c.status !== 'fixed' || s.verified) return false;
    s.verified = Date.now();
    c.verifiedN = (c.verifiedN || 0) + 1;
    saveSubs(list);
    return saveClusters(all);
  }

  function deleteSub(id, force) {
    const list = subs();
    const i = list.findIndex((s) => s.id === id);
    if (i < 0) return null;
    if (!force && !canDelete(list[i])) return null;
    const [sub] = list.splice(i, 1);
    saveSubs(list);
    const all = allClusters();
    const ci = all.findIndex((c) => c.id === sub.cluster);
    let removedCluster = null, prev = null;
    if (ci >= 0) {
      const cl = all[ci];
      prev = { count: cl.count, photoSub: cl.photoSub, sev: cl.sev, notes: cl.notes };
      cl.count = Math.max(0, cl.count - 1);
      if (cl.notes) cl.notes = cl.notes.filter((n) => n.sub !== sub.id);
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
        if (c && prev) { c.count = prev.count; c.photoSub = prev.photoSub; c.sev = prev.sev; c.notes = prev.notes; }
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
    if (status === 'new') {
      c.seenAt = null; c.progAt = null; c.fixedAt = null; c.after = null; c.verifiedN = 0;
      const l = subs(); l.forEach((s) => { if (s.cluster === c.id) delete s.verified; }); saveSubs(l);
    }
    if (status === 'seen') { c.seenAt = c.seenAt || now; c.progAt = null; c.fixedAt = null; }
    if (status === 'prog') { c.seenAt = c.seenAt || now; c.progAt = c.progAt || now; c.fixedAt = null; }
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

  /* Road ranking (panel, 11 Dec 2026): RR = (w1 R + w2 S + w3 C + w4 P) x 100, open potholes only, hidden reports not counted.
     Every factor is on a fixed 0-1 scale so a score can be worked out by hand:
       R = reporters on open potholes / 50 (max 1)    S = share of open potholes bigger than a tyre
       C = road type / 3 (boulevard 1)                P = mean khan population of the open potholes / 300,000 (MEF 2019; khan from OSM outlines)
     The weights are a proposal: the team decides them; an admin can change them on this device. */
  const RR = { repCap: 50, popCap: 300000, weights: { R: 0.4, S: 0.3, C: 0.2, P: 0.1 } };
  function weights() {
    const w = read(K.weights, null);
    return w && ['R', 'S', 'C', 'P'].every((k) => typeof w[k] === 'number') ? w : Object.assign({}, RR.weights);
  }
  function setWeights(w) {
    if (w) write(K.weights, w); else remove(K.weights);
    addLog({ act: 'weights', road: null });
  }
  function factors(open, type) {
    if (!open.length) return { R: 0, S: 0, C: 0, P: 0, reporters: 0, big: 0, pop: 0 };
    const reporters = open.reduce((t, c) => t + c.count, 0);
    const big = open.filter((c) => c.sev === 2).length;
    const pops = open.map((c) => (khan(c.khan) || {}).pop || 0);
    const pop = pops.reduce((a, b) => a + b, 0) / pops.length;
    return { R: Math.min(1, reporters / RR.repCap), S: big / open.length, C: (type || 1) / 3, P: Math.min(1, pop / RR.popCap), reporters, big, pop };
  }
  function scoreOf(f, w) { return Math.round(100 * (w.R * f.R + w.S * f.S + w.C * f.C + w.P * f.P)); }
  function roadStats() {
    const all = clusters();
    const w = weights();
    const map = {};
    all.forEach((c) => {
      const r = road(c.road);
      const key = r.id;
      if (!map[key]) map[key] = { road: r, clusters: [], openList: [], score: 0, open: 0, n: { new: 0, seen: 0, prog: 0, fixed: 0 }, reports: 0, sevMix: { 1: 0, 2: 0 }, oldest: null };
      const s = map[key];
      s.clusters.push(c);
      s.n[c.status] += 1;
      s.reports += c.count;
      if (c.status !== 'fixed') {
        s.open += 1;
        s.openList.push(c);
        s.sevMix[c.sev] += 1;
        if (!s.oldest || c.createdAt < s.oldest) s.oldest = c.createdAt;
      }
    });
    return Object.values(map).map((s) => {
      s.f = factors(s.openList, s.road.type);
      s.score = s.open ? scoreOf(s.f, w) : 0;
      s.khans = [...new Set(s.clusters.map((c) => c.khan).filter(Boolean))];
      return s;
    }).sort((a, b) => b.score - a.score || b.reports - a.reports);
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
  /* Report without an account (mockup, 12 Dec 2026): no phone number; reports still count, but no updates */
  function startAnon() { pending = null; write(K.session, { anon: true, verifiedAt: Date.now(), consentAt: null }); }
  const isAnon = () => { const s = session(); return !!(s && s.anon); };
  function withdraw() {
    // Reports the authority has not seen yet are deleted (with their effect on counts, size and photos).
    // Reports already acknowledged stay for the officials, but without the phone number. Then the phone number is removed.
    mySubs().filter((s) => !s.sample).forEach((s) => {
      if (canDelete(s)) deleteSub(s.id, true);
      else { const l = subs(); const x = l.find((y) => y.id === s.id); if (x) { x.phone = null; x.anon = true; saveSubs(l); } }
    });
    pending = null;
    remove(K.session);
  }
  function citizenState() {
    const s = session();
    if (!s || (!s.phone && !s.anon)) return 'login';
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
    clusters, allClusters, hiddenClusters, cluster, subs, mySubs, photoOf, addReport, deleteSub, canDelete, verifyFix, setStatus, hide, unhide, log, roadStats, road, roadAt, dist,
    khanAt, khan, authAt, startAnon, isAnon, RR, weights, setWeights, scoreOf,
    session, setPhone, verify, consent, logout, withdraw, citizenState,
    opLoggedIn, opLogin, opLogout, opRole
  };
})();
