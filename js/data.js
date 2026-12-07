/* Demo data: Phnom Penh roads (approximate lines) and sample pothole reports.
   No backend: this is copied into the browser's storage on first visit. */
(function () {
  const IJ = (window.IJ = window.IJ || {});

  IJ.CENTER = [11.5564, 104.9200];
  IJ.DEMO_LOC = { lat: 11.5450, lng: 104.8960, acc: 8 }; // Street 271, next to sample report s1
  IJ.MERGE_M = 20;      // reports closer than this become one pothole (+1)
  IJ.ROAD_SNAP_M = 150; // max distance to name the road

  // type: 1 = small street, 2 = secondary road, 3 = boulevard (also the score weight)
  IJ.ROADS = [
    { id: 'r271', name: 'ផ្លូវ ២៧១', type: 3, line: [[11.5650, 104.8930], [11.5550, 104.8950], [11.5450, 104.8960], [11.5350, 104.8980], [11.5250, 104.9000]] },
    { id: 'rnorodom', name: 'មហាវិថីព្រះនរោត្តម', type: 3, line: [[11.5760, 104.9238], [11.5650, 104.9262], [11.5564, 104.9282], [11.5450, 104.9300], [11.5330, 104.9325]] },
    { id: 'rmonivong', name: 'មហាវិថីព្រះមុនីវង្ស', type: 3, line: [[11.5850, 104.9180], [11.5700, 104.9180], [11.5580, 104.9175], [11.5450, 104.9170], [11.5330, 104.9165]] },
    { id: 'rsihanouk', name: 'មហាវិថីព្រះសីហនុ', type: 3, line: [[11.5545, 104.9050], [11.5555, 104.9150], [11.5560, 104.9230], [11.5564, 104.9282], [11.5555, 104.9340]] },
    { id: 'rmao', name: 'មហាវិថីម៉ៅសេទុង', type: 3, line: [[11.5390, 104.9330], [11.5395, 104.9200], [11.5405, 104.9050], [11.5480, 104.8960], [11.5600, 104.8920]] },
    { id: 'rrussia', name: 'មហាវិថីសហព័ន្ធរុស្ស៊ី', type: 3, line: [[11.5700, 104.9120], [11.5650, 104.9000], [11.5600, 104.8850], [11.5520, 104.8650], [11.5480, 104.8500]] },
    { id: 'rkrom', name: 'មហាវិថីកម្ពុជាក្រោម', type: 3, line: [[11.5700, 104.9180], [11.5690, 104.9100], [11.5680, 104.9000], [11.5670, 104.8920]] },
    { id: 'rsisowath', name: 'មហាវិថីព្រះស៊ីសុវត្ថិ', type: 3, line: [[11.5800, 104.9255], [11.5700, 104.9295], [11.5620, 104.9320], [11.5560, 104.9340]] },
    { id: 'r217', name: 'ផ្លូវ ២១៧', type: 2, line: [[11.5720, 104.9080], [11.5600, 104.9050], [11.5480, 104.9020], [11.5350, 104.9000]] },
    { id: 'r598', name: 'ផ្លូវ ៥៩៨', type: 2, line: [[11.5900, 104.8950], [11.5905, 104.9050], [11.5910, 104.9150]] },
    { id: 'rvengsreng', name: 'មហាវិថីវេងស្រេង', type: 2, line: [[11.5300, 104.8900], [11.5200, 104.8750], [11.5100, 104.8600]] },
    { id: 'r371', name: 'ផ្លូវ ៣៧១', type: 2, line: [[11.5320, 104.8850], [11.5250, 104.8900], [11.5150, 104.8950]] },
    { id: 'r63', name: 'ផ្លូវ ៦៣', type: 1, line: [[11.5600, 104.9235], [11.5530, 104.9238], [11.5460, 104.9240]] },
    { id: 'r51', name: 'ផ្លូវ ៥១', type: 1, line: [[11.5700, 104.9255], [11.5620, 104.9258], [11.5540, 104.9262]] },
    { id: 'r155', name: 'ផ្លូវ ១៥៥', type: 1, line: [[11.5480, 104.9185], [11.5400, 104.9190], [11.5330, 104.9195]] }
  ];
  IJ.OTHER_ROAD = { id: 'rother', name: null, type: 1, line: [] };

  const P = (k) => `assets/photos/pothole-${k}.svg`;
  const F = (k) => `assets/photos/fixed-${k}.svg`;

  // days = how many days ago it was first reported
  IJ.SEED = [
    { id: 's1', road: 'r271', lat: 11.5450, lng: 104.8960, sev: 3, count: 11, status: 'new', days: 3, photo: P('a') },
    { id: 's2', road: 'r271', lat: 11.5520, lng: 104.8953, sev: 2, count: 4, status: 'new', days: 6, photo: P('b') },
    { id: 's3', road: 'r271', lat: 11.5370, lng: 104.8976, sev: 3, count: 6, status: 'seen', days: 9, seenDays: 2, photo: P('c') },
    { id: 's4', road: 'rnorodom', lat: 11.5610, lng: 104.9270, sev: 2, count: 3, status: 'new', days: 2, photo: P('b') },
    { id: 's5', road: 'rnorodom', lat: 11.5480, lng: 104.9295, sev: 1, count: 2, status: 'new', days: 5, photo: P('a') },
    { id: 's6', road: 'rnorodom', lat: 11.5380, lng: 104.9312, sev: 3, count: 5, status: 'seen', days: 12, seenDays: 4, photo: P('c') },
    { id: 's7', road: 'rmonivong', lat: 11.5760, lng: 104.9180, sev: 3, count: 7, status: 'new', days: 4, photo: P('a') },
    { id: 's8', road: 'rmonivong', lat: 11.5520, lng: 104.9172, sev: 2, count: 3, status: 'new', days: 1, photo: P('c') },
    { id: 's9', road: 'rmonivong', lat: 11.5400, lng: 104.9168, sev: 1, count: 1, status: 'fixed', days: 25, seenDays: 20, fixedDays: 3, photo: P('b'), after: F('a') },
    { id: 's10', road: 'rsihanouk', lat: 11.5552, lng: 104.9120, sev: 2, count: 4, status: 'seen', days: 8, seenDays: 3, photo: P('b') },
    { id: 's11', road: 'rsihanouk', lat: 11.5558, lng: 104.9310, sev: 1, count: 2, status: 'new', days: 3, photo: P('a') },
    { id: 's12', road: 'rmao', lat: 11.5398, lng: 104.9120, sev: 3, count: 9, status: 'new', days: 5, photo: P('c') },
    { id: 's13', road: 'rmao', lat: 11.5440, lng: 104.9005, sev: 2, count: 5, status: 'new', days: 7, photo: P('a') },
    { id: 's14', road: 'rmao', lat: 11.5395, lng: 104.9250, sev: 3, count: 4, status: 'seen', days: 4, seenDays: 1, photo: P('b') },
    { id: 's15', road: 'rrussia', lat: 11.5625, lng: 104.8930, sev: 2, count: 6, status: 'new', days: 10, photo: P('c') },
    { id: 's16', road: 'rrussia', lat: 11.5540, lng: 104.8700, sev: 3, count: 3, status: 'new', days: 2, photo: P('a') },
    { id: 's17', road: 'rkrom', lat: 11.5685, lng: 104.9040, sev: 1, count: 2, status: 'new', days: 6, photo: P('b') },
    { id: 's18', road: 'rsisowath', lat: 11.5740, lng: 104.9280, sev: 1, count: 1, status: 'fixed', days: 30, seenDays: 26, fixedDays: 6, photo: P('a'), after: F('b') },
    { id: 's19', road: 'r217', lat: 11.5560, lng: 104.9040, sev: 2, count: 3, status: 'new', days: 9, photo: P('c') },
    { id: 's20', road: 'r63', lat: 11.5510, lng: 104.9238, sev: 2, count: 2, status: 'fixed', days: 18, seenDays: 12, fixedDays: 2, photo: P('b'), after: F('a') },
    { id: 's21', road: 'r63', lat: 11.5575, lng: 104.9236, sev: 1, count: 1, status: 'new', days: 1, photo: P('a') },
    { id: 's22', road: 'r51', lat: 11.5600, lng: 104.9258, sev: 2, count: 2, status: 'seen', days: 6, seenDays: 2, photo: P('c') },
    { id: 's23', road: 'r155', lat: 11.5420, lng: 104.9188, sev: 3, count: 4, status: 'new', days: 3, photo: P('a') },
    { id: 's24', road: 'r155', lat: 11.5350, lng: 104.9194, sev: 1, count: 1, status: 'new', days: 2, photo: P('b') },
    { id: 's25', road: 'r598', lat: 11.5905, lng: 104.9020, sev: 3, count: 5, status: 'new', days: 11, photo: P('c') },
    { id: 's26', road: 'r598', lat: 11.5908, lng: 104.9120, sev: 2, count: 2, status: 'new', days: 4, photo: P('a') },
    { id: 's27', road: 'rvengsreng', lat: 11.5180, lng: 104.8730, sev: 3, count: 8, status: 'new', days: 14, photo: P('b') },
    { id: 's28', road: 'rvengsreng', lat: 11.5120, lng: 104.8630, sev: 2, count: 3, status: 'seen', days: 7, seenDays: 3, photo: P('c') },
    { id: 's29', road: 'r371', lat: 11.5240, lng: 104.8905, sev: 2, count: 3, status: 'new', days: 5, photo: P('a') },
    { id: 's30', road: 'r371', lat: 11.5180, lng: 104.8935, sev: 1, count: 1, status: 'new', days: 2, photo: P('c') }
  ];

  /* Extra example potholes spread along each road, so the map, heatmap and
     dashboard look like a city that has been using the app for a few weeks.
     Generated with a fixed seed: every visitor sees the same example data. */
  (function addExamples() {
    let seed = 20261208;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const perRoad = { r271: 3, rnorodom: 3, rmonivong: 4, rsihanouk: 3, rmao: 2, rrussia: 4, rkrom: 3, rsisowath: 3, r217: 3, r598: 2, rvengsreng: 3, r371: 2, r63: 2, r51: 2, r155: 2 };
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

  // Sample entries in "My reports" so all three statuses and before/after can be shown on any device.
  IJ.SEED_MINE = [
    { id: 'm1', cluster: 's20', sev: 2, days: 18, sample: true },
    { id: 'm2', cluster: 's14', sev: 3, days: 4, sample: true },
    { id: 'm3', cluster: 's8', sev: 2, days: 1, sample: true }
  ];

  IJ.SAMPLE_PHOTOS = [P('a'), P('b'), P('c')];
  IJ.SAMPLE_AFTER = [F('a'), F('b')];
})();
