// Zestier Breeze generic icons (48×48 grid unless noted). No logos or brand marks.
// Source: winners/spotify/src/icons.js (the Spotify logo was moved to examples/spotify/logo.js).
// icon(name) returns an inline <svg>; hydrate(root) fills every [data-zb-icon] element.
export const svg = (content, box = '0 0 48 48') => '<svg aria-hidden="true" focusable="false" viewBox="' + box + '" fill="none" xmlns="http://www.w3.org/2000/svg">' + content + '</svg>'
export const line = (d, w = 4.4, c = 'currentColor') => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"/>'
export const paint = (d, c = 'currentColor') => '<path d="' + d + '" fill="' + c + '"/>'
export const dot = (cx, cy, r, c = 'currentColor') => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + c + '"/>'

export const icons = {
  home: paint('M2 15Q2 13 4 11.6L21 1.2Q24 -1 27 1.2L44 11.6Q46 13 46 15V45Q46 47 43.5 47H31Q29.5 47 29.5 45V32Q29.5 30.5 28 30.5H20Q18.4 30.5 18.4 32V45Q18.4 47 16.4 47H4Q2 47 2 45Z'),
  search: '<circle cx="20.6" cy="20.6" r="17.6" stroke="currentColor" stroke-width="5"/>' + line('M33 33L46 46', 5),
  library: line('M5 5V43 M18 5V43', 5.5) + '<defs><linearGradient id="book"><stop stop-color="#e9f9ff"/><stop offset=".6" stop-color="#acd9fc"/><stop offset="1" stop-color="#d6f1ff"/></linearGradient></defs>' + paint('M28 4Q28 1 32 3L44 10Q46 11 46 14V43Q46 45 44 45H30Q28 45 28 43Z', 'url(#book)'),
  back: line('M41 24H7L22 9M7 24L22 39', 5),
  forward: line('M7 24H41L26 9M41 24L26 39', 5),
  bell: line('M5 36L10.5 26V18A13.5 13.5 0 0 1 37.5 18V26L43 36H5ZM19 37.5A5 5 0 0 0 29 37.5', 4.8),
  chevron: line('M15 6L34 24L15 42', 5.1),
  down: line('M4 16L24 34L44 16', 6.3),
  plus: line('M24 4V44M4.5 24H43.5', 5.8),
  download: line('M24 3V44M6 26L24 44L42 26', 6),
  more: [6, 24, 42].map(x => dot(x, 24, 4.4)).join(''),
  clock: '<circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="4.6"/>' + line('M24 13V25L33 28', 4.7),
  play: paint('M5 4Q5 0 8.6 2L42 21.4Q46 24 42 26.1L8.5 46Q5 48 5 44Z', '#000'),
  pause: '<rect x="4.4" y="1.2" width="12.5" height="45" rx="4" fill="#040606"/><rect x="31.2" y="1.2" width="12.4" height="45" rx="4" fill="#040606"/>',
  pin: paint('M29 2L46 18Q48 20 44 22L34 27L30 42L19 32L5 46L3 44L15 29L5 19L21 16Z', '#38e744'),
  equalizer: [1, 10.6, 19.6, 29.5].map((x, i) => '<rect x="' + x + '" y="' + [8, 17.5, 0, 5][i] + '" width="5.2" height="' + [24, 14.5, 32, 27][i] + '" rx="2.6" fill="url(#bars)"/>').join('') + '<defs><linearGradient id="bars" x2="0" y2="1"><stop stop-color="#91f574"/><stop offset="1" stop-color="#4de24d"/></linearGradient></defs>',
  circledPlus: '<circle cx="24" cy="24" r="21" stroke="currentColor" stroke-width="4.4"/>' + line('M14 24H34M24 14V34', 4.4),
  check: '<defs><linearGradient id="saved" x2="0" y2="1"><stop stop-color="#9afa53"/><stop offset=".56" stop-color="#65e73b"/><stop offset="1" stop-color="#77e339"/></linearGradient></defs>' + dot(24, 24, 23, 'url(#saved)') + line('M15 25L21 31L34 17', 5, '#063513'),
  prev: paint('M3 5Q3 2 6 2H8Q11 2 11 5V21L41 3Q45 1 45 6V42Q45 47 41 45L11 27V42Q11 46 8 46H6Q3 46 3 42Z'),
  shuffle: line('M4 11Q10 11 15 18M5 38C17 38 19 11 35 11H44L38 5M44 11L38 17M25 31Q30 38 36 38H44L38 32M44 38L38 44', 4.7),
  repeat: line('M13 39H11Q4 39 4 31V15Q4 8 12 8H36Q44 8 44 16V31Q44 39 36 39H23L29 33M23 39L29 45', 4.6),
  device: line('M14 32L13 30H6Q3 30 3 26V10Q3 6 7 6H41Q45 6 45 10V38Q45 42 41 42H26Q24 42 24 39V27M25 33H35L34 25M12 20H14L12 22M11 39V41L14 42', 4.45) + line('M28 19H33', 3.1, '#8ebdd088'),
  volume: line('M3 20Q3 17 7 17H12L25 7V41L12 31H7Q3 31 3 28ZM33.8 14.5Q41 24 33.8 33.5M40.2 9Q53.6 24 40.2 39', 4),
  mute: line('M4 19Q4 17 7 17H13L25 7V41L13 31H7Q4 31 4 28ZM33 18L45 30M45 18L33 30', 4.1),
  full: line('M8 6H40Q45 6 45 11V37Q45 42 40 42H8Q3 42 3 37V11Q3 6 8 6ZM14 30V33M34 30V33H27', 4.35) + paint('M11 13L26 15L24 18L16 19L13 23ZM30 21L33 14H36V21Z'),
  minimize: paint('M2 19H46V30H2Z'),
  maximize: '<path d="M6 5H42V42H6ZM15 20V33H33V20Z" fill-rule="evenodd" fill="currentColor"/>',
  close: paint('M1 3H15L24 15L34 3H47L31 23L47 44H34L24 32L14 44H1L17 23Z'),
  sparkles: paint('M22 15Q24 30 38 31Q24 33 22 47Q20 33 6 31Q20 29 22 15M37 5Q38 14 47 15Q38 16 37 25Q36 16 27 15Q36 14 37 5M10 1Q11 9 19 10Q11 11 10 19Q9 11 1 10Q9 9 10 1', '#fff486')
}
icons.next = '<g transform="translate(48,0) scale(-1,1)">' + icons.prev + '</g>'
icons.repeat1 = icons.repeat + line('M21 21L25 17V29', 3)

// Gradients inside repeated icons need unique ids.
let iconId = 0
export const icon = name => svg(icons[name] || '', name === 'equalizer' ? '0 0 36 32' : '0 0 48 48')
  .replace(/id="(saved|bars)"|url\(#(saved|bars)\)/g, ((id) => (s, a, b) => a ? 'id="' + a + id + '"' : 'url(#' + b + id + ')')(++iconId))

export function hydrate(root = document) {
  for (const el of root.querySelectorAll('[data-zb-icon]')) {
    if (el.dataset.zbIconDone === el.dataset.zbIcon) continue
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.zbIcon))
    el.dataset.zbIconDone = el.dataset.zbIcon
  }
}
