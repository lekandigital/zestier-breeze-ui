// Check the DOM against the design boxes before using the fixed shader geometry.
export const TOLERANCE = .5;

export const PANES = {
  frame:    {box: [383, 25, 1485, 1002], radius: 30},
  nav:      {box: [28, 27, 362, 832], radius: 30},
  account:  {box: [31, 886, 362, 989], radius: 30},
  composer: {box: [398, 97, 1094, 258], radius: 22},
  feed:     {box: [398, 272, 1094, 1001], radius: 22},
  side:     {box: [1110, 102, 1466, 833], radius: 22},
  lower:    {box: [1109, 847, 1465, 978], radius: 22},
  tile:     {box: [1131, 178, 1443, 309], radius: 22},
  square:   {box: [1141, 191, 1246, 298], radius: 14}
};
export const LENSES = {
  search:   {box: [1046, 42, 1395, 84]},
  gear:     {box: [1413, 42, 1458, 85]},
  dot:      {box: [296, 244, 323, 271]},
  down:     {box: [1403, 776, 1439, 811]},
  profile:  {box: [56, 906, 118, 967]},
  audience: {box: [836, 195, 969, 234]},
  submit:   {box: [984, 194, 1071, 235]},
  home:     {box: [54, 122, 338, 171]},
  post:     {box: [55, 740, 329, 801]}
};
export const BUBBLES = [
  {box: [12, 22, 26, 37]},
  {box: [315, 595, 332, 612]},
  {box: [264, 624, 294, 656]},
  {box: [128, 834, 156, 863]},
  {box: [222, 849, 249, 876]},
  {box: [1502, 207, 1521, 227]},
  {box: [1424, 134, 1436, 147]},
  {box: [1440, 157, 1457, 174]},
  {box: [1493, 352, 1528, 386]},
  {box: [1495, 444, 1504, 454]},
  {box: [1498, 850, 1529, 881]}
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
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= TOLERANCE);

// elements: {frame, nav, ..., search, gear, ..., bubbles: [el...]} (null = missing)
export function register(art, elements) {
  const reasons = [];
  for (const [name, f] of Object.entries(PANES)) {
    const el = elements[name];
    if (!el) { reasons.push(name + ' missing'); continue; }
    const now = measure(el, art), r = cornerRadii(el);
    if (!near(now, f.box)) reasons.push(name + ' moved');
    if (r.some(v => Math.abs(v - f.radius) > TOLERANCE)) reasons.push(name + ' radius');
  }
  for (const [name, f] of Object.entries(LENSES)) {
    const el = elements[name];
    if (!el) { reasons.push(name + ' missing'); continue; }
    const now = measure(el, art);
    if (!near(now, f.box)) reasons.push(name + ' moved');
  }
  (elements.bubbles || []).forEach((el, i) => {
    const f = BUBBLES[i];
    if (!f) return;
    const now = measure(el, art);
    if (!near(now, f.box)) reasons.push('bubble ' + i + ' moved');
  });
  if ((elements.bubbles || []).length !== BUBBLES.length) reasons.push('bubbles');
  if (reasons.length) return {ok: false, reason: reasons.join(', ')};
  return {ok: true, reason: ''};
}
