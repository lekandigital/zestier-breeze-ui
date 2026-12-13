import {icon, hydrate} from '../package/icons/icons.js'

// Local interaction examples. All state belongs to the mounted sample.
function feed(root) {
  const list = root.querySelector('.zb-list')
  const template = list.firstElementChild.cloneNode(true)
  const nav = [...root.querySelectorAll('.zb-nav-item')]
  const search = root.querySelector('[type=search]')
  const empty = document.createElement('p')
  empty.textContent = 'No matching posts.'
  list.append(empty)
  let view = 0
  function filter() {
    const query = search.value.toLowerCase().trim()
    for (const row of list.querySelectorAll('.zb-row')) {
      const match = [true, row.querySelector('[aria-label=Like]').ariaPressed === 'true',
        row.querySelector('[aria-label=Save]').ariaPressed === 'true', row.hasAttribute('data-mine')]
      row.hidden = !match[view] || !row.textContent.toLowerCase().includes(query)
    }
    empty.hidden = !!list.querySelector('.zb-row:not([hidden])')
  }
  search.oninput = filter
  nav.forEach((el,i) => el.onclick = () => {
    nav[view].removeAttribute('aria-current')
    el.ariaCurrent = 'page'
    view = i
    filter()
  })
  list.onclick = e => {
    const btn = e.target.closest('button')
    if (!btn) return
    const on = btn.ariaPressed !== 'true'
    btn.ariaPressed = String(on)
    const count = btn.querySelector('span')
    if (count) count.textContent = Number(count.textContent) + (on ? 1 : -1)
    filter()
  }
  root.querySelector('form').onsubmit = e => {
    e.preventDefault()
    const input = e.target.querySelector('input')
    if (!input.value.trim()) return
    const post = template.cloneNode(true)
    post.dataset.mine = ''
    for (const [cls,text] of Object.entries({title:'You',meta:'· now',avatar:'Y',text:input.value.trim()}))
      post.querySelector('.zb-' + cls).textContent = text
    post.querySelectorAll('button').forEach(b => b.ariaPressed = 'false')
    post.querySelector('button span').textContent = '0'
    list.prepend(post)
    input.value = search.value = ''
    nav[0].click()
    list.scrollTop = 0
  }
  filter()
}

export function bind(root, style) {
  if (style === 'meadow') { feed(root); return () => {} }
  const aqua = style === 'aqua'
  if (aqua) hydrate(root)
  const rows = [...root.querySelectorAll('.zb-main .zb-row, .zb-player .zb-row')]
  const play = root.querySelector('[data-zb-icon=play]')
  const time = root.querySelector(aqua ? '.zb-time' : '.zb-time--strong')
  const seek = root.querySelector('.zb-progress')
  const get = name => root.querySelector('[data-zb-icon=' + name + ']')
  let current = rows.findIndex(row => row.hasAttribute('aria-current'))
  let elapsed = aqua ? 0 : 84, duration, playing = false, timer
  function update() {
    elapsed = Math.max(0, Math.min(duration, Math.round(elapsed)))
    time.textContent = Math.floor(elapsed/60) + ':' + String(elapsed%60).padStart(2,'0')
    if (seek) {
      seek.ariaValueNow = elapsed
      seek.style.setProperty('--zb-value', elapsed / duration)
    }
  }
  function select(index, reset = true) {
    rows[current].removeAttribute('aria-current')
    current = (index + rows.length) % rows.length
    const row = rows[current]
    row.ariaCurrent = 'true'
    root.querySelector(aqua ? '.zb-bar .zb-meta' : '.zb-title').textContent = row.querySelector('.zb-row__title').textContent
    const end = row.querySelector('.zb-row__trail').textContent
    const [m,s] = end.split(':').map(Number)
    duration = m * 60 + s
    if (seek) {
      seek.ariaValueMax = duration
      root.querySelector('.zb-time--muted').textContent = end
    }
    if (reset) elapsed = 0
    update()
  }
  function step(delta) {
    const shuffle = get('shuffle')?.ariaPressed === 'true'
    const n = shuffle ? 1 + Math.floor(Math.random() * (rows.length-1)) : delta
    select(current + n)
  }
  play.onclick = () => {
    playing = !playing
    play.ariaPressed = String(playing)
    play.ariaLabel = playing ? 'Pause' : 'Play'
    if (aqua) play.innerHTML = icon(playing ? 'pause' : 'play')
    clearInterval(timer)
    if (playing) timer = setInterval(() => {
      if (++elapsed >= duration) {
        if (get('repeat')?.ariaPressed === 'true') select(current)
        else step(1)
      } else update()
    },1000)
  }
  rows.forEach((row,i) => row.onclick = () => select(i))
  get('next').onclick = () => step(1)
  get(aqua ? 'prev' : 'previous').onclick = () => step(-1)
  if (aqua) {
    const items = [...root.querySelectorAll('.zb-sidebar button')]
    items.forEach((item,i) => item.onclick = () => {
      items.forEach(el => el.removeAttribute('aria-current'))
      item.ariaCurrent = 'page'
      const title = root.querySelector('.zb-title')
      title.textContent = i ? item.textContent.trim() : 'A Girl Like Me'
      root.querySelector('.zb-main .zb-meta').textContent = i ? 'Playlist' : 'Album'
      const cover = root.querySelector('.zb-cover')
      cover.src = item.querySelector('img')?.src || '../examples/spotify/content/' + (i ? 'playlist-liked-songs' : 'album-cover') + '.png'
      cover.alt = title.textContent
      const order = [0,2,1,3,2][i]
      rows.forEach((_,j) => root.querySelector('.zb-main .zb-list').append(rows[(j+order)%rows.length]))
      select(order)
    })
  } else {
    for (const key of ['repeat','shuffle']) get(key).onclick = e => {
      e.currentTarget.ariaPressed = String(e.currentTarget.ariaPressed !== 'true')
    }
    const drag = e => {
      const r = seek.getBoundingClientRect()
      elapsed = (e.clientX - r.left) / r.width * duration
      update()
    }
    seek.onpointerdown = e => { seek.setPointerCapture(e.pointerId); drag(e) }
    seek.onpointermove = e => { if (seek.hasPointerCapture(e.pointerId)) drag(e) }
    seek.onkeydown = e => {
      const target = {ArrowLeft:elapsed-5,ArrowRight:elapsed+5,Home:0,End:duration}[e.key]
      if (target !== undefined) { e.preventDefault(); elapsed = target; update() }
    }
  }
  select(current,false)
  return () => clearInterval(timer)
}
