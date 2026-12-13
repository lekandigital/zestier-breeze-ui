// Logo marks of the mockup's brand. They stay in the example and never move into package/.
// Source: winners/spotify/src/icons.js (spotify) and winners/spotify/src/page.js (wordmark).
import {icons, svg, line, paint, dot} from '../../package/icons/icons.js'

icons.spotify = '<defs><linearGradient id="spotify-G" x1=".65" y1="0" x2=".5" y2="1"><stop stop-color="#c3ff6b"/><stop offset=".23" stop-color="#89f33a"/><stop offset=".70" stop-color="#66dc23"/><stop offset="1" stop-color="#88ee3c"/></linearGradient></defs>' + dot(24, 24, 23.5, 'url(#spotify-G)') + line('M10 16.5C16 14.2 30 13.4 38.5 18.5', 4.2, '#0e230f') + line('M10.9 24.3C18 21.6 29.4 22.1 36.3 26.5', 3.6, '#102512') + line('M12 31C18 28.6 27.5 29 33.3 32.9', 3, '#102512')

// Geometric lettering for the logo, separate from the album and UI type.
export const wordmark = svg(
  paint('M21 10.8C17 7.7 13.7 6.7 10.1 7C5.1 7.4 4.8 12 11.3 13.4L15.9 14.6C21.5 16 24 18.9 24 23.3C24 29.4 19.5 33 12.3 33C7.8 33 3.4 31.8 0 28.4L3.7 23.5C7.4 26.8 10.3 27.6 14.1 27.4C19.5 27 19.4 22.1 14.2 21L9.3 19.6C3.6 18.2 1.2 15.5 1.2 10.9C1.2 5.1 5.9 1.4 12.2 1.4C17 1.4 20.8 2.6 24 5.6Z') +
  '<path fill="currentColor" fill-rule="evenodd" d="M26 9H32V11.8Q35 8.5 39.5 8.5C54.3 8.5 54.3 33 39.5 33Q35 33 32 29.9V40H26ZM38.2 14.1C29.7 14.1 29.7 27.4 38.2 27.4C46.7 27.4 46.7 14.1 38.2 14.1Z M64.7 8.5A12.4 12.25 0 1 0 64.71 8.5ZM64.7 14.1A6.35 6.7 0 1 0 64.71 14.1Z"/>' +
  paint('M81 3H87V9H93V14H87V24.7Q87 28.5 93 26.4V31.6C88.2 34.3 81 33.2 81 26V14H78V9H81ZM96 9H102V32.5H96ZM107 9Q107 -1.5 119 1.7V7Q113 5 113 9H123L129 25L135 9H141L132 32.7C129 40.7 124.5 41.6 118.2 38.8L120 34Q124.3 36.1 125.8 32L118 14H113V32.5H107V14H104V9Z') + dot(99, 3.3, 3.55),
  '0 0 141 41').replace('<svg ', '<svg class="wordmark" ')
