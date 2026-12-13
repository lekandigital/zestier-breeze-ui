// Music player example · track list and lyrics, built from .zb-row and .zb-cue.
(() => {
  // The first eight rows are local placeholders. Only the tail of the ninth
  // title and the lower edges of the tenth are visible behind the sleeve.
  const tracks = window.TRACKS = [
    ['endless', 155], ['thank you for recording', 125], ['family and friends', 198],
    ['obvious', 173], ['choke enough', 215], ['visa', 157], ['live on air', 124],
    ['take me by the hand', 168], ['plague dogs', 105], ['forces', 64],
    ['harvest sky', 233], ['want to wanna come back', 166], ['blade bird', 198]
  ].map(([title, duration]) => ({title, duration}));

  // Timing is synthetic. A line break here is a break in the printed excerpt.
  const cues = [
    ['I love the city and the', 'friends I got'],
    ['Somedays, I’m sitting', 'on a rock'],
    ['Hm, yeah'],
    ['I want to wanna want', 'to wanna come back'],
    ['I took a walk through', 'my neighborhood', 'street'],
    ['To take a break from', 'my bedroom sleep']
  ];
  const starts = [0, 16, 30, 45, 56.4165, 100, 166];
  const format = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const mark = (button, active) => {
    if (active) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  };
  function add(parent, tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value != null) el.textContent = value;
    parent.append(el);
    return el;
  }
  function digits(node, value) {
    node.replaceChildren();
    // Narrow the alternate one without changing the spacing of round figures.
    for (const c of value) {
      if (c === '1') add(node, 'span', node.firstChild ? 'zb-digit-1 zb-digit-1--inner' : 'zb-digit-1', c);
      else node.append(c);
    }
  }
  function moveListFocus(list, items) {
    list.addEventListener('keydown', e => {
      const n = items.indexOf(e.target);
      if (n < 0) return;
      const next = {ArrowUp:n-1, ArrowDown:n+1, Home:0, End:items.length-1}[e.key];
      if (next === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      items[Math.max(0, Math.min(items.length-1, next))].focus();
    });
  }

  window.createText = (app, callbacks) => {
    const $ = id => document.getElementById(id);
    const title = $('title'), elapsed = $('elapsed'), duration = $('duration');
    const list = $('tracks'), lyrics = $('lyrics'), pane = $('lyrics-pane');
    // Layout is in CSS px times --zb-scale. Offsets are rounded to half px at scale 1, as the reference does.
    // Measurements are in the scroller's own px (the artboard may be scaled by a transform).
    // Offsets are rounded to reference units (half a px at --zb-scale 1), as the reference does.
    const k = () => parseFloat(getComputedStyle(list).getPropertyValue('--zb-scale')) || 1;
    const q = v => Math.round(v * 2 / k()) * k() / 2;
    const zoom = el => el.getBoundingClientRect().width / parseFloat(getComputedStyle(el).width) || 1;
    // Browsers scroll in whole CSS px; the reference scrolls in half px. Scroll to the whole px and
    // move the content by the rest (--rest, see layout.css).
    const rest = box => parseFloat(box.style.getPropertyValue('--rest')) || 0;
    const position = box => box.scrollTop + rest(box);
    const offset = (el, box) => q((el.getBoundingClientRect().top - box.getBoundingClientRect().top) / zoom(box) - box.clientTop + box.scrollTop + rest(box));
    const height = el => q(el.getBoundingClientRect().height / zoom(el));
    const inner = el => q(el.getBoundingClientRect().height / zoom(el) - el.clientTop * 2);
    const end = box => {
      const last = box.lastElementChild, pad = parseFloat(getComputedStyle(box).paddingBottom) || 0;
      return q(offset(last, box) + height(last) + pad - inner(box));
    };
    function scroll(box, top, behavior = 'instant') {
      top = Math.max(0, Math.min(end(box), top));
      const whole = Math.floor(top + 1e-6);
      box.scrollTo({top: whole, behavior});
      const r = top - whole;
      if (r) box.style.setProperty('--rest', r + 'px'); else box.style.removeProperty('--rest');
    }

    const rows = tracks.map(({title, duration}, index) => {
      const button = add(list, 'button', 'zb-row');
      button.type = 'button';
      button.dataset.index = index;
      button.setAttribute('aria-label', 'Play track ' + (index+1) + ', ' + title + ', Oklou, ' + format(duration));
      digits(add(button, 'span', 'zb-row__lead'), String(index+1));
      add(button, 'span', 'zb-row__title', title);
      add(button, 'span', 'zb-row__sub', 'Oklou');
      digits(add(button, 'span', 'zb-row__trail'), format(duration));
      button.addEventListener('click', () => callbacks.select(index));
      return button;
    });
    moveListFocus(list, rows);
    // The sleeve masks the top-left corner. Keep the focused title clear of it.
    list.addEventListener('focusin', event => {
      const row = event.target;
      if (row.matches('.zb-row:focus-visible') && offset(row, list) - position(list) < 140 * k()) {
        scroll(list, offset(row, list) - 140 * k());
      }
    });

    let lastTrack = -1, lastTime = -1, lastCue = -1, length = 166;
    let manual = false, jump = false, idle = 0;
    function follow(animate) {
      const button = cueButtons[lastCue];
      if (!button || pane.hidden || manual) return;
      const top = offset(button, lyrics) - q((inner(lyrics) - height(button)) / 2);
      scroll(lyrics, top, animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant');
    }
    function handScroll() {
      manual = true;
      lyrics.style.removeProperty('--rest');
      clearTimeout(idle);
      idle = setTimeout(() => { manual = false; follow(true); }, 3000);
    }
    function resume() {
      manual = false;
      clearTimeout(idle);
    }
    const cueButtons = cues.map((lines, index) => {
      const button = add(lyrics, 'button', 'zb-cue');
      button.type = 'button';
      button.dataset.index = index;
      button.style.setProperty('--lines', lines.length);
      button.setAttribute('aria-label', 'Seek to ' + lines.join(' '));
      const body = add(button, 'span', 'zb-cue__body');
      for (const line of lines) {
        const row = add(body, 'span', 'zb-cue__line', line);
        row.dataset.text = line;
      }
      button.addEventListener('click', () => {
        resume();
        jump = true;
        callbacks.seek(starts[index] * length / 166);
      });
      return button;
    });
    moveListFocus(lyrics, cueButtons);
    lyrics.addEventListener('wheel', handScroll, {passive:true});
    lyrics.addEventListener('touchmove', handScroll, {passive:true});
    lyrics.addEventListener('focusin', e => {
      if (e.target.matches(':focus-visible')) handScroll();
    });
    lyrics.addEventListener('keydown', e => {
      if (['PageUp','PageDown','ArrowUp','ArrowDown','Home','End'].includes(e.key)) handScroll();
    });
    // The bottom of the panel clips an indistinct line. Reuse the first
    // line of the excerpt for the small blurred lead-in to the next pass.
    const tail = add(lyrics, 'div', 'zb-cue-echo', cues[0][0]);
    tail.setAttribute('aria-hidden','true');
    function reflectAtLip() {
      const s = k();
      const gap = position(lyrics) + inner(lyrics) - 2 * s - offset(tail, lyrics);
      // A reflection belongs to the rim. Dissolve it before the excerpt
      // reaches the open area below the last sung line.
      tail.style.opacity = Math.min(1, Math.max(0, (16.5 * s - gap) / (4 * s)));
      tail.style.setProperty('--lip', (gap + 11.75 * s) + 'px');
    }
    lyrics.addEventListener('scroll', reflectAtLip, {passive:true});

    function update(state) {
      const changed = state.index !== lastTrack;
      const opening = pane.hidden && state.lyrics;
      if (pane.hidden === state.lyrics) pane.hidden = !state.lyrics;
      if (changed) {
        title.textContent = tracks[state.index].title;
        length = state.duration;
        digits(duration, format(length));
        rows.forEach((row, i) => mark(row, i === state.index));
        const active = rows[state.index];
        const top = offset(active, list), h = height(active), ch = inner(list);
        if (lastTrack === -1) scroll(list, end(list));
        else if (top < position(list) + 140 * k() || top + h > position(list) + ch) {
          scroll(list, top - (ch - h) / 2);
        }
        lastTrack = state.index;
      }
      if (lastTime !== Math.floor(state.time)) {
        lastTime = Math.floor(state.time);
        digits(elapsed, format(state.time));
      }
      if (!state.lyrics) return;
      const time = state.time * 166 / length;
      let index = 0;
      while (index < cues.length - 1 && time + 1e-6 >= starts[index + 1]) index++;
      if (changed || opening) resume();
      if (changed || opening || jump || index !== lastCue) {
        cueButtons.forEach((button, i) => {
          mark(button, i === index);
          button.dataset.distance = Math.min(3, Math.abs(i-index));
        });
        lastCue = index;
        follow(!changed && !opening && !jump);
        reflectAtLip();
        jump = false;
      }
      const progress = (time - starts[index]) / (starts[index+1] - starts[index]);
      const lines = cueButtons[index].firstElementChild.children;
      // Interpolate by line, with a short feather on the advancing edge.
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const p = Math.max(0, Math.min(1, progress * lines.length - i));
        line.style.setProperty('--edge', `calc(${100*p}% + ${43*p-21.5} * var(--zb-u))`);
      }
    }
    return {update};
  };
})();
