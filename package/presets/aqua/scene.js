// Registered media library for the Aqua engine.
// glsl: the winner's picture-fitted light (scene.glsl.js). registration: the small differences between
// each control's box and the glass the winner fitted to it, [dx, dy, dw, dh, radius] in design units.
import glsl from './scene.glsl.js'
export async function libraryScene(wallpaper) {
  const [optics,player] = await Promise.all(['optics','player'].map(async key => {
    const res=await fetch(new URL(key+'.glsl',import.meta.url))
    if (!res.ok) throw Error('Missing library shader '+key)
    return res.text()
  }))
  return {...geometry, wallpaper, fragment:optics.replace('/*PLAYER*/',player),
    isWallpaper: el => el instanceof HTMLImageElement && el.src === wallpaper,
    uniforms(root, u) {
      const stage=root.querySelector('.zb-artboard')
      const row=root.querySelector('.zb-track.current')
      const scale=stage.getBoundingClientRect().width/2368
      return {
        scale:1/u.px,
        shown:!stage.matches('.minimized,.closed'),
        album:!root.querySelector('.zb-album').hidden,
        expanded:!root.querySelector('.zb-playlist-region').classList.contains('collapsed'),
        navTop:154+(root.querySelector('nav button.active')?.offsetTop??-900),
        rowTop:row ? 934+row.getBoundingClientRect().top/scale-root.querySelector('.zb-tracks').getBoundingClientRect().top/scale : -700
      }
    }
  }
}
const geometry = {
  glsl,
  // The boxes (design units, before registration) this scene was fitted at, at the measured scale. Hidden elements
  // are skipped; any other difference switches the scene off.
  fit: {tolerance: .5, boxes: {
    '.zb-window': [6, -14, 2355, 1765],
    '#sidebar': [25, 154, 495, 1368],
    '#main': [553, 154, 1789, 1368],
    '#back': [545, 51, 70, 71], '#forward': [613, 51, 70, 71], '#query': [710, 48, 784, 77],
    '#bell': [1764, 48, 79, 77], '#profile': [1883, 48, 330, 77],
    '#playlistRegion': [43, 469, 460, 1048],
    '#tableWell': [581.5, 846.7969, 1705.5938, 670],
    '#cover': [608, 213, 399, 406],
    '#albumPlay': [601, 669, 144, 145], '#albumSave': [791, 697, 92, 94], '#download': [929, 697, 92, 94], '#albumMore': [1066, 697, 92, 94],
    '.zb-bar': [19.3594, 1544.1094, 2329.4219, 192.9219],
    '#play': [1136, 1568, 94, 94],
  }},
  registration: {
    '#query': [.5, -.4, .5, 1, 39],
    '#upgrade': [.425, -.2, 2.14, .7, 38.8],
    '#bell': [0, -.6, -.5, 1.5, 39],
    '#profile': [0, -.4, -.5, 1, 39],
    '#home': [1, 0, 0, -.5, 31],
    '#sidebar': [.5, .4, -.2, 0],
    '#main': [-1.16, .4, 1.49, -.2],
    '#playlistRegion': [0, 0, -.2, -5],
    '#tracks>.zb-row': [-.7, 0, .2, -.1, 23],
    '#listScroll': [-.4, 0, 0, 0],
    '#albumPlay': [.5, .3, -1, 0],
    '#albumSave': [.1, 0, .2, .2],
    '#download': [-.3, 0, .2, .2],
    '#albumMore': [.3, .3, -.4, -.4],
    '.zb-bar': [.010625, .000625, .008125, .008125],
    '#play': [.055, -.49, 0, 0],
  },
}
