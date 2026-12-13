// Read --zb-* tokens per element. Values are parsed as numbers, number lists,
// lengths (px) or colours (any CSS colour, resolved by the browser).
let probe = null;
const colours = new Map();
function colour(text, fallback = [0, 0, 0, 0]) {
  text = (text || '').trim();
  if (!text) return fallback;
  if (colours.has(text)) return colours.get(text);
  if (!probe) {
    probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;contain:strict';
    document.documentElement.append(probe);
  }
  probe.style.color = '';
  probe.style.color = text;
  const resolved = probe.style.color ? getComputedStyle(probe).color : '';
  let rgba = fallback;
  const m = resolved.match(/^rgba?\(([^)]+)\)/), c = resolved.match(/^color\(srgb ([^)]+)\)/);
  if (m) {
    const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    rgba = [v[0] / 255, v[1] / 255, v[2] / 255, v.length > 3 ? v[3] : 1];
  } else if (c) {
    const v = c[1].split(/[\s/]+/).filter(Boolean).map(Number);
    rgba = [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
  }
  colours.set(text, rgba);
  return rgba;
}
// "1.5", "2.49px", ".005 .125 .29" -> number or array of numbers
function numbers(text) {
  const parts = (text || '').trim().split(/[\s,]+/).filter(Boolean).map(s => parseFloat(s));
  if (!parts.length || parts.some(Number.isNaN)) return null;
  return parts.length === 1 ? parts[0] : parts;
}
function token(style, name, fallback = null) {
  const v = numbers(style.getPropertyValue(name));
  return v === null ? fallback : v;
}
function colourToken(style, name, fallback) {
  return colour(style.getPropertyValue(name), fallback);
}
