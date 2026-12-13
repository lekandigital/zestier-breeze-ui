// Registration of the fitted scene to the example's zb- elements.
// box: the element's border box (artboard px, relative to the artboard) the scene was fitted with;
// radius: the element's CSS corner radius at that time. All other numbers are the fitted values
// (outer/inner bevel bounds, per-corner radii in TL,TR,BL,BR order, lens centres and radii).
// A uniform always follows its element: fitted + (measured - box). The scene is only applied while
// every registered element is within TOLERANCE of its box (see check()).
export const TOLERANCE = .5;

export const PANES = {
  frame:    {box: [383, 25, 1485, 1002], radius: 30, outer: [383.02, 24.94, 1485.21, 1001.62], inner: [388.2, 30.42, 1480.67, 996.1],
             r: [32.53, 30.88, 32., 32.2], ir: [28.05, 26.27, 26.5, 23.94]},
  nav:      {box: [28, 27, 362, 832], radius: 30, outer: [27.89, 27.13, 361.76, 832.36], inner: [33.94, 33.48, 356.12, 826.43],
             r: [37.35, 29.29, 28.9, 28.36], ir: [31.36, 26.46, 25.12, 24.8]},
  account:  {box: [31, 886, 362, 989], radius: 30, outer: [31.29, 886.43, 361.66, 988.54], inner: [37.44, 891.34, 355.49, 982.66],
             r: [26.94, 25.6, 27.78, 28.19], ir: [23.4, 21.08, 23.7, 23.44]},
  composer: {box: [398, 97, 1094, 258], radius: 22, outer: [397.87, 96.99, 1093.93, 258.08], inner: [403.63, 102.47, 1087.64, 254.74],
             r: [22.69, 22.09, 19.78, 19.96], ir: [18.69, 18.7, 16.36, 16.87]},
  feed:     {box: [398, 272, 1094, 1001], radius: 22, outer: [397.83, 271.76, 1093.91, 1001.49], inner: [402.89, 274.12, 1088.9, 996.58],
             r: [19.79, 19.85, 24.65, 24.54], ir: [19.81, 17.55, 20.91, 20.14], clip: [402, 275, 1090, 997]},
  side:     {box: [1110, 102, 1466, 833], radius: 22, outer: [1109.55, 102.43, 1465.67, 833.14], inner: [1116.66, 111.46, 1457.62, 824.64],
             r: [22.1, 22.12, 22.24, 21.74], ir: [18.2, 17.7, 18.56, 17.87]},
  lower:    {box: [1109, 847, 1465, 978], radius: 22, outer: [1109.47, 847.43, 1465.42, 977.58], inner: [1114.03, 851.49, 1461.44, 973.43],
             r: [21.83, 19.38, 20.86, 19.35], ir: [16.9, 15.64, 16.6, 16.61]},
  tile:     {box: [1131, 178, 1443, 309], radius: 22, outer: [1131.08, 177.68, 1442.53, 308.84], r: [21.28]},
  square:   {box: [1141, 191, 1246, 298], radius: 14, outer: [1141.33, 190.63, 1245.83, 297.66], r: [13.57]}
};
// Lenses: centre and radius (search: centre and half length of the straight part).
export const LENSES = {
  search:   {box: [1046, 42, 1395, 84], lens: [1220.569392, 62.930926, 153.459597]},
  gear:     {box: [1413, 42, 1458, 85], lens: [1435.39, 63.17, 22.72, 21.64]},
  dot:      {box: [296, 244, 323, 271], lens: [309.52, 257.61, 13.83, 13.48]},
  down:     {box: [1403, 776, 1439, 811], lens: [1421.12, 793.35, 18.13, 17.63]},
  profile:  {box: [56, 906, 118, 967], lens: [87.02, 936.34, 30.65, 30.63]},
  audience: {box: [836, 195, 969, 234], lens: [902.4256, 214.6812, 66.3351, 19.7293]},
  submit:   {box: [984, 194, 1071, 235], lens: [1027.3013, 214.7843, 43.2252, 20.4492]},
  home:     {box: [54, 122, 338, 171], bounds: [55.232667, 121.902855, 338.175005, 170.384166]},
  post:     {box: [55, 740, 329, 801], bounds: [55.351717, 739.827836, 328.580937, 800.921225]}
};
// Suspended drops (materials.json Bubbles rows: centre, half axes).
export const BUBBLES = [
  {box: [12, 22, 26, 37], lens: [18.83, 29.55, 7.22, 7.79]},
  {box: [315, 595, 332, 612], lens: [323.4, 603.83, 8.35, 8.49]},
  {box: [264, 624, 294, 656], lens: [278.88, 640.05, 15.02, 15.72]},
  {box: [128, 834, 156, 863], lens: [141.99, 848.62, 13.84, 14.38]},
  {box: [222, 849, 249, 876], lens: [235.76, 862.59, 13.42, 13.34]},
  {box: [1502, 207, 1521, 227], lens: [1511.45, 217.37, 9.18, 9.93]},
  {box: [1424, 134, 1436, 147], lens: [1430.0, 140.4, 6.5, 6.5]},
  {box: [1440, 157, 1457, 174], lens: [1448.4, 165.6, 8.8, 8.8]},
  {box: [1493, 352, 1528, 386], lens: [1510.43, 369.08, 17.6, 17.21]},
  {box: [1495, 444, 1504, 454], lens: [1499.5, 449.0, 4.5, 4.5]},
  {box: [1498, 850, 1529, 881], lens: [1513.7, 865.44, 15.69, 15.75]}
];

// Element box in artboard px.
export function measure(el, art) {
  const a = art.getBoundingClientRect(), s = a.width / (art.offsetWidth || 1), r = el.getBoundingClientRect();
  return [(r.left - a.left) / s, (r.top - a.top) / s, (r.right - a.left) / s, (r.bottom - a.top) / s];
}
// Used corner radii (TL, TR, BL, BR) in element px, after CSS clamping.
export function cornerRadii(el) {
  const cs = getComputedStyle(el), w = el.offsetWidth, h = el.offsetHeight;
  const r = ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map(k => parseFloat(cs['border' + k + 'Radius']) || 0);
  const f = Math.min(1, w / (r[0] + r[1] || 1), w / (r[2] + r[3] || 1), h / (r[0] + r[2] || 1), h / (r[1] + r[3] || 1));
  return r.map(v => v * f);
}
const shift = (fitted, box, now) => fitted.map((v, i) => v + (now[i % 4] - box[i % 4]));
// Lens centre/radius follow the element's centre and half size.
function lens(fitted, box, now) {
  const c0 = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], h0 = [(box[2] - box[0]) / 2, (box[3] - box[1]) / 2];
  const c = [(now[0] + now[2]) / 2, (now[1] + now[3]) / 2], h = [(now[2] - now[0]) / 2, (now[3] - now[1]) / 2];
  const out = [fitted[0] + c[0] - c0[0], fitted[1] + c[1] - c0[1]];
  if (fitted.length === 3) out.push(fitted[2] + h[0] - h0[0]);
  else out.push(fitted[2] + h[0] - h0[0], fitted[3] + h[1] - h0[1]);
  return out;
}
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= TOLERANCE);

// elements: {frame, nav, ..., search, gear, ..., bubbles: [el...]} (null = missing)
// Returns {ok, reason, uniforms, patch(tables)}
export function register(art, elements) {
  const u = {}, reasons = [], boxes = {};
  for (const [name, f] of Object.entries(PANES)) {
    const el = elements[name];
    if (!el) { reasons.push(name + ' missing'); continue; }
    const now = boxes[name] = measure(el, art), r = cornerRadii(el);
    if (!near(now, f.box)) reasons.push(name + ' moved');
    if (r.some(v => Math.abs(v - f.radius) > TOLERANCE)) reasons.push(name + ' radius');
    const dr = r.map(v => v - f.radius);
    f.now = {outer: shift(f.outer, f.box, now), inner: f.inner && shift(f.inner, f.box, now),
      r: f.r.length === 1 ? [f.r[0] + dr[0]] : f.r.map((v, i) => v + dr[i]), ir: f.ir && f.ir.map((v, i) => v + dr[i]),
      clip: f.clip && shift(f.clip, f.box, now)};
  }
  for (const [name, f] of Object.entries(LENSES)) {
    const el = elements[name];
    if (!el) { reasons.push(name + ' missing'); continue; }
    const now = measure(el, art);
    if (!near(now, f.box)) reasons.push(name + ' moved');
    f.now = f.lens ? lens(f.lens, f.box, now) : shift(f.bounds, f.box, now);
  }
  (elements.bubbles || []).forEach((el, i) => {
    const f = BUBBLES[i];
    if (!f) return;
    const now = measure(el, art);
    if (!near(now, f.box)) reasons.push('bubble ' + i + ' moved');
    f.now = lens(f.lens, f.box, now);
  });
  if ((elements.bubbles || []).length !== BUBBLES.length) reasons.push('bubbles');
  if (reasons.length) return {ok: false, reason: reasons.join(', ')};
  const P = PANES, L = LENSES;
  Object.assign(u, {
    outerBounds: P.frame.now.outer, navBounds: P.nav.now.outer, accountBounds: P.account.now.outer,
    uFrameInner: P.frame.now.inner, uNavInner: P.nav.now.inner, uAccountInner: P.account.now.inner,
    uFrameR: P.frame.now.r, uNavR: P.nav.now.r, uAccountR: P.account.now.r,
    uFrameInnerR: P.frame.now.ir, uNavInnerR: P.nav.now.ir, uAccountInnerR: P.account.now.ir,
    // Pane partition: half way between the navigation column and the frame, and between nav and account.
    uSplit: [(P.nav.now.outer[2] + P.frame.now.outer[0]) / 2, (P.nav.now.outer[3] + P.account.now.outer[1]) / 2],
    uPlateR: ['composer', 'feed', 'side', 'lower'].flatMap(k => P[k].now.r),
    uPlateInsetR: ['composer', 'feed', 'side', 'lower'].flatMap(k => P[k].now.ir),
    uTile: P.tile.now.outer, uTileR: P.tile.now.r[0], uSquare: P.square.now.outer, uSquareR: P.square.now.r[0],
    uFeedInner: [P.feed.now.inner[1], P.feed.now.inner[3]], uSheetClip: P.feed.now.clip,
    uSearchLens: L.search.now, uGear: L.gear.now, uDot: L.dot.now, uDown: L.down.now, uProfile: L.profile.now,
    uHomeLens: L.home.now, uPostLens: L.post.now
  });
  // Material-table records that hold geometry.
  function patch(tables) {
    const m = tables.materials;
    ['composer', 'feed', 'side', 'lower'].forEach((k, i) => { m.Panels[i] = [...P[k].now.outer, ...P[k].now.inner]; });
    for (const [k, name] of [['audience', 'Audience'], ['submit', 'Submit']]) m[name][0].splice(0, 4, ...L[k].now);
    BUBBLES.forEach((b, i) => m.Bubbles[i].splice(0, 4, ...b.now));
  }
  return {ok: true, reason: '', uniforms: u, patch};
}
