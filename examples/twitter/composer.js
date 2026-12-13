// Composer controls use native artboard coordinates. Draft content lives only in this tab.
const audiences = ['Everyone', 'Followers', 'Only me']
const emojis = [
  ['😀', 'Grinning face'], ['😊', 'Smiling face'], ['😂', 'Tears of joy'], ['😍', 'Heart eyes'], ['😎', 'Sunglasses'], ['😉', 'Wink'],
  ['💙', 'Blue heart'], ['❤️', 'Red heart'], ['👍', 'Thumbs up'], ['👏', 'Clapping'], ['👋', 'Wave'], ['🎉', 'Party popper'],
  ['☀️', 'Sun'], ['🌈', 'Rainbow'], ['🌊', 'Wave of water'], ['🌸', 'Blossom'], ['✨', 'Sparkles'], ['🌙', 'Moon']
]

function element(tag, parent, label, content) {
  const node = document.createElement(tag)
  if (label) node.setAttribute('aria-label', label)
  if (content) node.textContent = content
  parent.append(node)
  return node
}

function action(parent, label, run, content = label, classes = 'zb-button') {
  const node = element('button', parent, label, content)
  node.className = classes
  node.type = 'button'
  node.onclick = run
  return node
}

function submit(form, label, save) {
  const button = element('button', form, label, label)
  button.type = 'submit'
  button.className = 'zb-button zb-button--primary'
  form.onsubmit = event => {
    event.preventDefault()
    save()
  }
}

function field(form, label, value = '', type = 'text') {
  const input = element('input', form, label)
  input.className = type === 'datetime-local' ? 'zb-field zb-field--small' : 'zb-field'
  input.type = type
  input.placeholder = label
  input.value = value
  input.required = true
  input.autocomplete = 'off'
  input.maxLength = 80
  input.oninput = () => input.setCustomValidity('')
  return input
}

function validName(input) {
  if (!input.value.trim()) {
    input.setCustomValidity('Enter some text.')
    return input.reportValidity()
  }
  return true
}

const formatDate = ms => new Date(ms).toLocaleString([], {
  month:'short', day:'numeric', hour:'numeric', minute:'2-digit'
})

export function initComposer({art, button, open, close, post, notice}) {
  const publications = []
  const draft = {}
  let audience = audiences[0]
  const text = element('textarea', art, 'Write a post')
  text.id = 'composer'
  text.className = 'zb-field zb-field--bare'
  text.dir = 'auto'
  const extras = element('div', art)
  extras.id = 'draft-previews'

  function tool(id, label, x, run) {
    const trigger = button(art, label, x-21,193,42,42, [x-18,196,36,36])
    trigger.id = id
    trigger.onclick = () => run(trigger)
    if (id !== 'media') trigger.setAttribute('aria-haspopup', 'dialog')
    return trigger
  }
  const media = tool('media', 'Add photo or video', 519, () => picker.click())
  const gif = tool('gif', 'Add GIF', 569, showGIFs)
  const poll = tool('poll', 'Create poll', 619, showPoll)
  tool('emoji', 'Add emoji', 669, showEmoji)
  const schedule = tool('schedule', 'Schedule post', 719, showSchedule)
  const location = tool('location', 'Add location', 768, showLocation)
  const audienceButton = button(art, 'Post audience',836,195,133,39,[845,199,120,31],'zb-pill')
  audienceButton.id = 'audience'
  audienceButton.setAttribute('aria-haspopup', 'dialog')
  const audienceLabel = element('span', audienceButton)
  audienceLabel.className = 'zb-label'
  audienceButton.onclick = () => open(audienceButton, 'Post audience', body => {
    for (const name of audiences) {
      const choice = action(body, name, () => {
        audience = name
        audienceLabel.textContent = name
        focus()
      })
      choice.setAttribute('aria-pressed', String(name === audience))
      choice.className = 'zb-button'
    }
  })
  const send = button(art, 'Post',984,194,87,41,null,'zb-button zb-button--glass')
  send.id = 'post'
  send.setAttribute('aria-disabled', 'true')
  send.onclick = publish
  const sendLabel = element('span', send)
  sendLabel.className = 'zb-label'

  const picker = element('input', art, 'Choose photo or video')
  picker.id = 'post-media'
  picker.type = 'file'
  picker.accept = 'image/*,video/*'
  picker.hidden = true
  picker.onchange = () => {
    const file = picker.files[0]
    picker.value = ''
    if (!file) return
    const type = file.type.split('/')[0]
    if (type !== 'image' && type !== 'video') return notice('Choose a photo or video.')
    attach({url:URL.createObjectURL(file), type})
  }

  text.oninput = refresh
  text.onfocus = text.onblur = refresh
  text.onkeydown = event => {
    if (!event.isComposing && event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      publish()
    }
  }

  function focus() {
    close()
    text.focus({preventScroll:true})
  }

  function canPublish() {
    return Boolean(text.value.trim() || draft.media || draft.poll)
  }

  function refresh() {
    const ready = canPublish()
    send.setAttribute('aria-disabled', String(!ready))
    sendLabel.textContent = ready || document.activeElement === text || extras.childElementCount
      ? (draft.scheduledAt ? 'Schedule' : 'Post') : ''
  }

  function remove(key) {
    if (key === 'media' && draft.media?.url.startsWith('blob:')) URL.revokeObjectURL(draft.media.url)
    delete draft[key]
  }

  function renderExtras() {
    extras.replaceChildren()
    for (const [key, name, caption] of [
      ['media', 'attachment', ''],
      ['poll', 'poll', draft.poll?.options.join(' · ')],
      ['location', 'location', draft.location],
      ['scheduledAt', 'schedule', draft.scheduledAt && formatDate(draft.scheduledAt)]
    ]) {
      if (!draft[key]) continue
      const chip = element('div', extras)
      chip.className = 'zb-chip'
      if (key === 'media') {
        const item = draft.media
        const preview = element(item.type === 'video' ? 'video' : 'img', chip, 'Attachment preview')
        if (item.type === 'video') preview.muted = preview.playsInline = true
        preview.onerror = () => {
          if (draft.media === item) {
            remove('media')
            renderExtras()
            notice('Unable to open that file.')
          }
        }
        preview.src = item.url
      } else {
        const label = element('span', chip, null, caption)
        label.title = caption
      }
      action(chip, 'Remove '+name, () => {
        remove(key)
        renderExtras()
        text.focus()
      }, '×', '')
    }
    text.classList.toggle('zb-field--compact', extras.childElementCount > 0)
    for (const [node, active] of [[media,draft.media?.url.startsWith('blob:')], [gif,draft.media && !draft.media.url.startsWith('blob:')],
      [poll,draft.poll], [location,draft.location], [schedule,draft.scheduledAt]]) {
      node.setAttribute('aria-pressed', String(Boolean(active)))
    }
    refresh()
  }

  function attach(item) {
    remove('media')
    draft.media = item
    renderExtras()
    focus()
  }

  function showGIFs(anchor) {
    open(anchor, 'Add GIF', body => {
      body.classList.add('gif-picker')
      for (const name of ['Bubbles', 'Sunrise', 'Starlight']) {
        const url = new URL('./assets/'+name.toLowerCase()+'.gif', import.meta.url).href
        const choice = action(body, name, () => attach({type:'image', url}), name, 'zb-button zb-button--media')
        const img = element('img', choice)
        img.className = 'zb-cover zb-cover--thumb'
        img.alt = ''
        img.src = url
        choice.prepend(img)
      }
    })
  }

  function showEmoji(anchor) {
    open(anchor, 'Add emoji', body => {
      body.classList.add('emoji-picker')
      for (const [emoji, label] of emojis) {
        action(body, label, () => {
          text.setRangeText(emoji, text.selectionStart, text.selectionEnd, 'end')
          focus()
          text.dispatchEvent(new Event('input', {bubbles:true}))
        }, emoji, 'zb-button zb-button--emoji')
      }
    })
  }

  function showPoll(anchor) {
    open(anchor, draft.poll ? 'Edit poll' : 'Create poll', body => {
      const form = element('form', body)
      const list = element('div', form)
      list.className = 'poll-options'
      const add = action(form, 'Add choice', () => addOption('').focus())
      function relabel() {
        const rows = Array.from(list.children)
        rows.forEach((row, i) => {
          const name = 'Choice '+(i+1)
          row.firstChild.setAttribute('aria-label', name)
          row.firstChild.placeholder = name
          if (i > 1) row.lastChild.setAttribute('aria-label', 'Remove choice '+(i+1))
        })
        add.hidden = rows.length >= 4
      }
      function addOption(value) {
        const row = element('div', list)
        const input = field(row, 'Choice', value)
        if (list.childElementCount > 2) action(row, 'Remove choice', () => {
          row.remove()
          relabel()
          add.focus()
        }, '×', 'zb-button zb-button--glyph')
        relabel()
        return input
      }
      for (const name of draft.poll?.options || ['', '']) addOption(name)
      submit(form, 'Save poll', () => {
        const inputs = Array.from(list.querySelectorAll('input'))
        if (!inputs.every(validName)) return
        const options = inputs.map(item => item.value.trim())
        draft.poll = {options, votes:options.map(() => 0)}
        renderExtras()
        focus()
      })
    })
  }

  function showLocation(anchor) {
    open(anchor, 'Add location', body => {
      const form = element('form', body)
      const input = field(form, 'Location', draft.location)
      submit(form, 'Save location', () => {
        if (!validName(input)) return
        draft.location = input.value.trim()
        renderExtras()
        focus()
      })
    })
  }

  function showSchedule(anchor) {
    open(anchor, 'Schedule post', body => {
      const form = element('form', body)
      const label = element('label', form, null, 'Publish at')
      const input = field(label, 'Publish at', '', 'datetime-local')
      input.step = '1'
      if (draft.scheduledAt) {
        const date = new Date(draft.scheduledAt)
        input.value = new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,19)
      }
      submit(form, 'Set schedule', () => {
        const when = Date.parse(input.value)
        if (!(when > Date.now())) {
          input.setCustomValidity('Choose a time in the future.')
          input.reportValidity()
          return
        }
        draft.scheduledAt = when
        renderExtras()
        focus()
      })
    })
  }

  function queue(item) {
    publications.push(item)
    notice('Scheduled for '+formatDate(item.scheduledAt))
    function check() {
      const delay = item.scheduledAt - Date.now()
      if (delay > 0) return setTimeout(check, Math.min(delay, 2147483647))
      const index = publications.indexOf(item)
      if (index === -1) return
      publications.splice(index, 1)
      post(item)
    }
    check()
  }

  function publish() {
    if (!canPublish()) return focus()
    close()
    const item = {text:text.value.trim(), location:'', audience, ...draft}
    if (item.scheduledAt > Date.now()) queue(item)
    else post(item)
    text.value = ''
    // Published attachments now belong to the feed, including pending posts.
    for (const key of Object.keys(draft)) delete draft[key]
    renderExtras()
  }

  return {focus, publications}
}
