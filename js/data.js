/* GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */
/* Demo data: Phnom Penh roads (centrelines from OpenStreetMap, simplified) and sample pothole reports.
   No backend: this is copied into the browser's storage on first visit. */
(function () {
  const IJ = (window.IJ = window.IJ || {});

  IJ.CENTER = [11.5564, 104.9200];
  IJ.DEMO_LOC = { lat: 11.55242, lng: 104.88684, acc: 8 }; // Street 271, next to sample report s1
  IJ.DEMO_PHOTO_GPS = { lat: 11.55395, lng: 104.88619 }; // presenter mode: a sample gallery photo whose GPS is on Street 271
  IJ.MERGE_M = 20;      // reports closer than this become one pothole (+1)
  IJ.ROAD_SNAP_M = 150; // max distance to name the road

  // type: 1 = small street, 2 = secondary road, 3 = boulevard (also the score weight)
  IJ.ROADS = [
    { id: 'r271', name: 'ផ្លូវ ២៧១', type: 3, line: [[11.55512, 104.88515], [11.55513, 104.88611], [11.55333, 104.88620], [11.55331, 104.88671], [11.54830, 104.88743]] },
    { id: 'rnorodom', name: 'មហាវិថីព្រះនរោត្តម', type: 3, line: [[11.53202, 104.93035], [11.53657, 104.92871], [11.54166, 104.92783], [11.55400, 104.92887], [11.55607, 104.92850]] },
    { id: 'rmonivong', name: 'មហាវិថីព្រះមុនីវង្ស', type: 3, line: [[11.53027, 104.93138], [11.52983, 104.92859], [11.53069, 104.92630], [11.53163, 104.92512], [11.53324, 104.92411], [11.58480, 104.91609]] },
    { id: 'rsihanouk', name: 'មហាវិថីព្រះសីហនុ', type: 3, line: [[11.55749, 104.90829], [11.55569, 104.91083], [11.55595, 104.92588], [11.55622, 104.93317], [11.55650, 104.93445], [11.55632, 104.93493]] },
    { id: 'rmao', name: 'មហាវិថីម៉ៅសេទុង', type: 3, line: [[11.54422, 104.92791], [11.54397, 104.91560], [11.54417, 104.91247], [11.54491, 104.91098], [11.55121, 104.90304], [11.55199, 104.90226], [11.56986, 104.90004]] },
    { id: 'rrussia', name: 'មហាវិថីសហព័ន្ធរុស្ស៊ី', type: 3, line: [[11.53638, 104.83144], [11.54049, 104.83476], [11.54783, 104.83774], [11.54886, 104.83844], [11.56080, 104.85264], [11.56233, 104.85524], [11.56292, 104.85720], [11.56311, 104.85902], [11.56263, 104.87328], [11.56271, 104.87882], [11.56320, 104.88123], [11.56337, 104.88482], [11.56370, 104.88574], [11.56629, 104.88918], [11.56924, 104.89711], [11.57172, 104.91816]] },
    { id: 'rkrom', name: 'មហាវិថីកម្ពុជាក្រោម', type: 3, line: [[11.56564, 104.88845], [11.56812, 104.91120], [11.56946, 104.92019]] },
    { id: 'rsisowath', name: 'មហាវិថីព្រះស៊ីសុវត្ថិ', type: 3, line: [[11.58594, 104.91940], [11.58507, 104.91966], [11.58048, 104.92248], [11.57249, 104.92919], [11.56838, 104.93063], [11.56147, 104.93520], [11.55694, 104.93543]] },
    { id: 'r598', name: 'ផ្លូវ ៥៩៨', type: 2, line: [[11.56574, 104.88843], [11.58329, 104.88746], [11.58546, 104.88926], [11.59092, 104.89710]] },
    { id: 'rvengsreng', name: 'មហាវិថីវេងស្រេង', type: 2, line: [[11.53381, 104.83096], [11.52858, 104.83742], [11.52832, 104.83817], [11.53477, 104.88537]] },
    { id: 'r371', name: 'ផ្លូវ ៣៧១', type: 2, line: [[11.52578, 104.88763], [11.52538, 104.89060], [11.52071, 104.90664], [11.51894, 104.91569], [11.51984, 104.91882], [11.52093, 104.92039], [11.52212, 104.92088], [11.52655, 104.92120]] },
    { id: 'r63', name: 'ផ្លូវ ៦៣', type: 1, line: [[11.55582, 104.87077], [11.55921, 104.87742]] },
    { id: 'r155', name: 'ផ្លូវ ១៥៥', type: 1, line: [[11.54390, 104.91522], [11.53307, 104.91553]] },
    { id: 'rnr6', name: 'ផ្លូវជាតិលេខ៦', type: 3, line: [[11.58956, 104.92765], [11.59370, 104.93014], [11.59471, 104.93056], [11.59662, 104.93081], [11.59752, 104.93069], [11.60025, 104.93067], [11.60123, 104.93060], [11.60926, 104.92862], [11.61018, 104.92852], [11.61106, 104.92831], [11.61194, 104.92808], [11.61279, 104.92775], [11.62774, 104.92403], [11.62866, 104.92371], [11.63028, 104.92286], [11.63111, 104.92254], [11.63277, 104.92163], [11.63366, 104.92123], [11.63991, 104.91890], [11.64165, 104.91813]] },
    { id: 'rnr1', name: 'ផ្លូវជាតិលេខ១', type: 3, line: [[11.53372, 104.97788], [11.53340, 104.97872], [11.53314, 104.97964], [11.53299, 104.98056], [11.53293, 104.98158], [11.53296, 104.98254], [11.53323, 104.98621], [11.53327, 104.98822], [11.53317, 104.98927], [11.53242, 104.99328], [11.53188, 104.99523], [11.52643, 105.01180]] }
  ];
  IJ.OTHER_ROAD = { id: 'rother', name: null, type: 1, line: [] };

  const P = (k) => `assets/photos/pothole-${k}.svg`;
  const F = (k) => `assets/photos/fixed-${k}.svg`;

  // days = how many days ago it was first reported. sev here is the old 3-level scale; the store maps it to 2 sizes.
  IJ.SEED = [
    { id: 's1', road: 'r271', lat: 11.55242, lng: 104.88684, sev: 3, count: 11, status: 'new', days: 3, photo: P('a'), notes: ['នៅជិតសាលារៀន។ ក្មេងៗជិះកង់កាត់ទីនេះរាល់ព្រឹក។'] },
    { id: 's2', road: 'r271', lat: 11.55400, lng: 104.88617, sev: 2, count: 4, status: 'new', days: 6, photo: P('b') },
    { id: 's3', road: 'r271', lat: 11.55036, lng: 104.88713, sev: 3, count: 6, status: 'seen', days: 9, seenDays: 2, photo: P('c') },
    { id: 's4', road: 'rnorodom', lat: 11.53490, lng: 104.92931, sev: 2, count: 3, status: 'new', days: 2, photo: P('b') },
    { id: 's5', road: 'rnorodom', lat: 11.54086, lng: 104.92797, sev: 1, count: 2, status: 'new', days: 5, photo: P('a') },
    { id: 's6', road: 'rnorodom', lat: 11.54695, lng: 104.92828, sev: 3, count: 5, status: 'prog', days: 12, seenDays: 4, progDays: 1, photo: P('c') },
    { id: 's7', road: 'rmonivong', lat: 11.53476, lng: 104.92387, sev: 3, count: 7, status: 'new', days: 4, photo: P('a') },
    { id: 's8', road: 'rmonivong', lat: 11.55477, lng: 104.92076, sev: 2, count: 3, status: 'new', days: 1, photo: P('c') },
    { id: 's9', road: 'rmonivong', lat: 11.57479, lng: 104.91765, sev: 1, count: 1, status: 'fixed', days: 25, seenDays: 20, fixedDays: 3, photo: P('b'), after: F('a') },
    { id: 's10', road: 'rsihanouk', lat: 11.55575, lng: 104.91453, sev: 2, count: 4, status: 'seen', days: 8, seenDays: 3, photo: P('b') },
    { id: 's11', road: 'rsihanouk', lat: 11.55603, lng: 104.92817, sev: 1, count: 2, status: 'new', days: 3, photo: P('a') },
    { id: 's12', road: 'rmao', lat: 11.54406, lng: 104.92013, sev: 3, count: 9, status: 'new', days: 5, photo: P('c'), notes: ['ពេលភ្លៀង ទឹកដក់ពេញ មើលមិនឃើញគ្រលុក។'], kind: 4 },
    { id: 's13', road: 'rmao', lat: 11.54875, lng: 104.90613, sev: 2, count: 5, status: 'new', days: 7, photo: P('a') },
    { id: 's14', road: 'rmao', lat: 11.56224, lng: 104.90099, sev: 3, count: 4, status: 'seen', days: 4, seenDays: 1, photo: P('b') },
    { id: 's15', road: 'rrussia', lat: 11.55568, lng: 104.84655, sev: 2, count: 6, status: 'new', days: 10, photo: P('c') },
    { id: 's16', road: 'rrussia', lat: 11.56783, lng: 104.89332, sev: 3, count: 3, status: 'new', days: 2, photo: P('a') },
    { id: 's17', road: 'rkrom', lat: 11.56651, lng: 104.89640, sev: 1, count: 2, status: 'new', days: 6, photo: P('b') },
    { id: 's18', road: 'rsisowath', lat: 11.57226, lng: 104.92927, sev: 1, count: 1, status: 'fixed', days: 30, seenDays: 26, fixedDays: 6, photo: P('a'), after: F('b') },
    { id: 's19', road: 'rkrom', lat: 11.56828, lng: 104.91228, sev: 2, count: 3, status: 'new', days: 9, photo: P('c') },
    { id: 's20', road: 'r63', lat: 11.55667, lng: 104.87243, sev: 2, count: 2, status: 'fixed', days: 18, seenDays: 12, fixedDays: 2, photo: P('b'), after: F('a'), verifiedN: 1, kind: 2 },
    { id: 's21', road: 'r63', lat: 11.55836, lng: 104.87576, sev: 1, count: 1, status: 'new', days: 1, photo: P('a') },
    { id: 's22', road: 'rnorodom', lat: 11.55305, lng: 104.92879, sev: 2, count: 2, status: 'seen', days: 6, seenDays: 2, photo: P('c') },
    { id: 's23', road: 'r155', lat: 11.54119, lng: 104.91530, sev: 3, count: 4, status: 'new', days: 3, photo: P('a') },
    { id: 's24', road: 'r155', lat: 11.53578, lng: 104.91545, sev: 1, count: 1, status: 'new', days: 2, photo: P('b') },
    { id: 's25', road: 'r598', lat: 11.57319, lng: 104.88802, sev: 3, count: 5, status: 'new', days: 11, photo: P('c'), kind: 3 },
    { id: 's26', road: 'r598', lat: 11.58662, lng: 104.89092, sev: 2, count: 2, status: 'new', days: 4, photo: P('a') },
    { id: 's27', road: 'rvengsreng', lat: 11.52900, lng: 104.84317, sev: 3, count: 8, status: 'new', days: 14, photo: P('b') },
    { id: 's28', road: 'rvengsreng', lat: 11.53285, lng: 104.87130, sev: 2, count: 3, status: 'seen', days: 7, seenDays: 3, photo: P('c') },
    { id: 's29', road: 'r371', lat: 11.52343, lng: 104.89730, sev: 2, count: 3, status: 'new', days: 5, photo: P('a') },
    { id: 's30', road: 'r371', lat: 11.51922, lng: 104.91665, sev: 1, count: 1, status: 'new', days: 2, photo: P('c') },
    { id: 's31', road: 'rnr6', lat: 11.60349, lng: 104.93004, sev: 3, count: 7, status: 'new', days: 2, photo: P('b') },
    { id: 's32', road: 'rnr6', lat: 11.62071, lng: 104.92578, sev: 1, count: 4, status: 'prog', days: 9, seenDays: 6, progDays: 2, photo: P('a'), kind: 3 },
    { id: 's33', road: 'rnr1', lat: 11.53293, lng: 104.98208, sev: 3, count: 5, status: 'seen', days: 5, seenDays: 2, photo: P('c') },
    { id: 's34', road: 'rnr1', lat: 11.53290, lng: 104.99079, sev: 1, count: 3, status: 'new', days: 1, photo: P('a'), kind: 4 },
    { id: 's35', road: 'rother', lat: 11.50532, lng: 104.86118, sev: 3, count: 2, status: 'new', days: 4, photo: P('b') }
  ];

  /* Extra example potholes spread along each road, so the map, heatmap and
     dashboard look like a city that has been using the app for a few weeks.
     Generated with a fixed seed: every visitor sees the same example data. */
  (function addExamples() {
    let seed = 20261208;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const perRoad = { r271: 3, rnorodom: 3, rmonivong: 4, rsihanouk: 3, rmao: 2, rrussia: 4, rkrom: 3, rsisowath: 3, r598: 2, rvengsreng: 3, r371: 2, r63: 2, r155: 2 };
    const photos = ['a', 'b', 'c'];
    let n = 31;
    IJ.ROADS.forEach((r) => {
      const k = perRoad[r.id] || 2;
      for (let i = 0; i < k; i++) {
        const seg = Math.floor(rnd() * (r.line.length - 1));
        const t = 0.15 + rnd() * 0.7;
        const a = r.line[seg], b = r.line[seg + 1];
        const lat = +(a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * 0.0003).toFixed(5);
        const lng = +(a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * 0.0003).toFixed(5);
        const sv = rnd();
        const sev = sv < 0.4 ? 1 : sv < 0.78 ? 2 : 3;
        const st = rnd();
        const status = st < 0.62 ? 'new' : st < 0.84 ? 'seen' : 'fixed';
        const days = 1 + Math.floor(rnd() * 26);
        const count = 1 + Math.floor(rnd() * (sev === 3 ? 4 : 3));
        const item = { id: 's' + n++, road: r.id, lat, lng, sev, count, status, days, photo: P(photos[Math.floor(rnd() * 3)]) };
        if (status !== 'new') item.seenDays = Math.max(0, days - 1 - Math.floor(rnd() * 3));
        if (status === 'fixed') { item.fixedDays = Math.max(0, item.seenDays - 1 - Math.floor(rnd() * 3)); item.after = F(photos[Math.floor(rnd() * 2)] === 'a' ? 'a' : 'b'); }
        IJ.SEED.push(item);
      }
    });
  })();

  // Reports an admin has hidden from the public map (kept, never deleted), so the admin screens have examples.
  // hidden.days = how many days ago it was hidden
  IJ.SEED.push(
    { id: 'h1', road: 'r271', lat: 11.55470, lng: 104.88560, sev: 3, count: 1, status: 'new', days: 2, photo: P('b'), hidden: { reason: 'dup', days: 1 } },
    { id: 'h2', road: 'rmonivong', lat: 11.56020, lng: 104.91990, sev: 2, count: 2, status: 'new', days: 3, photo: P('a'), hidden: { reason: 'privacy', days: 2 } }
  );

  // Sample entries in "My reports" so all three statuses and before/after can be shown on any device.
  IJ.SEED_MINE = [
    { id: 'm1', cluster: 's20', sev: 2, days: 18, sample: true },
    { id: 'm2', cluster: 's14', sev: 3, days: 4, sample: true },
    { id: 'm3', cluster: 's8', sev: 2, days: 1, sample: true },
    { id: 'm4', cluster: 'h2', sev: 2, days: 3, sample: true } // hidden by an admin: shows the reporter still sees it, with the reason
  ];

  IJ.SAMPLE_PHOTOS = [P('a'), P('b'), P('c')];
  IJ.SAMPLE_AFTER = [F('a'), F('b')];
})();
