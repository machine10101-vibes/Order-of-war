import { books, factions, lines, groups } from './catalog.js'
import { Battle, dist, is, factory, clamp } from './battle.js'
const $ = (id) => document.getElementById(id)
const paths = {
  swords:
    'M3 3l4 1 14 16-1 1L4 7zM15 21l6-6M9 21l-6-6m1 6 6-7m4-5 4-5 3-1-1 4-4 4',
  intel: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M8 5l9 5',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  gear: 'M10 2h4l.6 2.5L17 6l2.5-.7 2 3.5-1.9 1.9v2.6l1.9 1.9-2 3.5L17 18l-2.4 1.5L14 22h-4l-.6-2.5L7 18l-2.5.7-2-3.5 1.9-1.9v-2.6L2.5 8.8l2-3.5L7 6l2.4-1.5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  right: 'm9 5 7 7-7 7',
  next: 'm5 5 7 7-7 7m8-14 7 7-7 7',
  volume: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  target: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6',
  close: 'M5 5l14 14M5 19 19 5',
  pause: 'M8 5v14m8-14v14',
  power: 'M14 2 4 14h7l-1 8 10-13h-7z',
  home: 'M2 12 12 3l10 9M5 10v11h14V10',
  army: 'M3 6l9 5 9-5M3 12l9 5 9-5',
}
const svg = (n) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8"><path d="' +
  paths[n] +
  '"/></svg>'
const icon = (id, n, label) =>
  `<button class="square" id="${id}" aria-label="${label}" title="${label}">${svg(n)}</button>`
const panel = $('panel')
let pref = { audio: true, quality: 1.5, health: false }
try {
  Object.assign(pref, JSON.parse(localStorage.order3030))
} catch {}
function save() {
  try {
    localStorage.order3030 = JSON.stringify(pref)
  } catch {}
}
let ctx
function sound(f = 340, d = 0.09, g = 0.04, end = 80) {
  if (!pref.audio || !window.AudioContext) return
  ctx ??= new AudioContext()
  const o = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime
  o.type = 'triangle'
  o.frequency.value = f
  o.frequency.exponentialRampToValueAtTime(end, t + d)
  gain.gain.value = g
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(gain).connect(ctx.destination)
  o.start()
  o.stop(t + d)
}
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('button')) sound()
  },
  true,
)
$('sparks').innerHTML = Array.from(
  { length: 52 },
  () =>
    `<b style="left:${Math.random() * 99}%;top:${35 + Math.random() * 71}%;width:${2 + Math.random() * 5}px;height:1px;animation-delay:-${Math.random() * 13}s;animation-duration:${6 + Math.random() * 7}s"></b>`,
).join('')
$('place').innerHTML =
  '<div>Khepri Basin<small>34° 16′ N &nbsp; 116° 52′ E</small></div>' +
  svg('target')
function tools() {
  $('tools').innerHTML =
    icon(
      'volume',
      pref.audio ? 'volume' : 'mute',
      pref.audio ? 'Mute sound' : 'Enable sound',
    ) +
    (document.fullscreenEnabled
      ? icon('full', 'full', 'Toggle fullscreen')
      : '')
  $('volume').onclick = () => {
    pref.audio = !pref.audio
    tools()
    save()
    sound()
  }
  if ($('full'))
    $('full').onclick = () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
}
tools()
let game,
  view,
  selection = [],
  tab = 0,
  place = null,
  choice = 0,
  level = 1,
  enemy = -1,
  group = 0,
  boxMode = false
function show(title, html, compact = false, exit = () => panel.close()) {
  panel.className = compact ? 'compact' : ''
  panel.innerHTML =
    `<header><h2>${title}</h2>${icon('close', 'close', 'Close')}</header>` +
    html
  $('close').onclick = exit
  panel.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
}
function settings() {
  show(
    'Settings',
    `<div class="row">Graphics<select id="quality"><option value="1">Performance</option><option value="1.5">High</option><option value="2">Ultra</option></select></div>
 <div class="row">Sound effects<button id="audio">${pref.audio ? 'On' : 'Off'}</button></div>
 <div class="row">Health bars<button id="health">${pref.health ? 'Always' : 'Contextual'}</button></div>`,
    true,
    back,
  )
  $('quality').value = pref.quality
  $('quality').onchange = (e) => {
    pref.quality = +e.target.value
    save()
    view?.resize()
  }
  for (const p of ['audio', 'health'])
    $(p).onclick = () => {
      pref[p] = !pref[p]
      save()
      tools()
      settings()
    }
}
function back() {
  game ? pause() : panel.close()
}
function manual() {
  show(
    'Field manual',
    `<h3 class="gold">01 &nbsp; Eliminate the enemy Nexus</h3><p>In 3030, four machine intelligences are fighting for the last metal reserves of Khepri Basin. Your Nexus is in the southwest. Destroy the red core in the northeast before yours falls.</p>
 <h3 class="gold">02 &nbsp; Build your economy</h3><p>Select the Nexus or an engineer. Pick a structure and place it inside a gold build radius. Set metal drills on blue ore for +16 metal per second. Engineers automatically salvage wrecks within 9 m. Solar arrays supply energy. Costs drain as work progresses. Shortages slow every queue.</p>
 <h3 class="gold">03 &nbsp; Raise an army</h3><p>Select your Assembly bay to train light units. Construct other factories for armor, walkers, aircraft and siege weapons. Tap a queued unit to cancel it and refund spent resources. Set a factory rally point on the terrain. Each side supports 100 mobile units.</p>
 <h3 class="gold">04 &nbsp; Give orders</h3><p>Tap a unit or drag a selection box. On touch screens, use Box first. Tap ground to move or tap a visible enemy to focus fire. Right-click also issues orders. Hold Shift to queue waypoints. Army selects all armed units. Stop clears orders. Units automatically fire at nearby enemies.</p>
 <h3 class="gold">05 &nbsp; Read the battlefield</h3><p>Pan with WASD, middle drag, one-finger drag or the minimap. Zoom with the wheel or pinch. Space returns to base. Escape cancels placement or pauses. High ridges block direct fire. Use artillery over ridges, flak against aircraft and missile guards against rockets. Radar extends vision through the fog.</p>`,
    true,
    back,
  )
}
function thumb(v) {
  const i = v.f * 55 + (v.b ? 35 : 0) + v.i
  return `<i class="thumb" style="background-position:${(i % 11) * 10}% ${(Math.floor(i / 11) * 100) / 19}%"></i>`
}
function cards() {
  return (
    '<div class="cards">' +
    factions
      .map(
        (f, i) =>
          `<button style="--c:${f.color}" class="card ${choice === i ? 'on' : ''}" data-f="${i}" aria-pressed="${choice === i}"><div class="face" style="background-position:${(i % 2) * 100}% ${i > 1 ? 99 : 0}%"></div><h3>${f.name}</h3><small>${f.style}</small></button>`,
      )
      .join('') +
    '</div>'
  )
}
function pick(fn) {
  for (const el of panel.querySelectorAll('.card'))
    el.onclick = () => {
      choice = +el.dataset.f
      if (enemy === choice) enemy = -1
      fn()
    }
}
function setup() {
  const f = factions[choice]
  show(
    'Choose your faction',
    cards() +
      `<p>${f.lore}<br><strong style="color:${f.color}">${f.bonus}</strong></p>
 <div class="row"><label>Opponent<select id="enemy"><option value="-1">Random AI</option>${factions
   .filter((v) => v !== f)
   .map((v) => `<option value="${v.id}">${v.name}</option>`)
   .join('')}</select></label>
 <label>Difficulty<select id="level"><option>Recruit</option><option>Veteran</option><option>Brutal</option></select></label>
 <button class="primary" id="deploy">Deploy ${svg('next')}</button></div><small>Khepri Basin &nbsp; / &nbsp; Destroy the enemy Nexus to win</small>`,
  )
  pick(setup)
  $('enemy').value = enemy
  $('level').selectedIndex = level
  $('level').onchange = (e) => (level = e.target.selectedIndex)
  $('enemy').onchange = (e) => (enemy = +e.target.value)
  $('deploy').onclick = start
}
function intel() {
  const book = books[choice],
    b = group === 5
  const list = b ? book.buildings : book.units.filter((v) => v.line === group)
  show(
    'Faction intel',
    cards() +
      `<div class="row"><div class="tabs">${[...lines, 'Buildings'].map((v, i) => `<button class="${i === group ? 'on' : ''}" data-g="${i}">${v}</button>`).join('')}</div><small>35 units / 20 buildings</small></div>
 <div class="scroll"><table><thead><tr><th>Name</th><th>${b ? 'Function' : 'Role'}</th><th>Metal</th><th>Energy</th><th>HP</th><th>Range</th><th>DPS</th></tr></thead><tbody>${list.map((v) => `<tr><td>${thumb(v)}${v.name}</td><td>${v.info || v.role}</td><td>${v.m}</td><td>${v.e}</td><td>${v.hp}</td><td>${Math.round(v.range) || '–'}</td><td>${Math.round(v.dmg / v.reload) || '–'}</td></tr>`).join('')}</tbody></table></div>`,
  )
  pick(intel)
  panel.querySelectorAll('[data-g]').forEach(
    (el) =>
      (el.onclick = () => {
        group = +el.dataset.g
        intel()
      }),
  )
}
const options = [
  ['New skirmish', 'swords', setup],
  ['Faction intel', 'intel', intel],
  ['Field manual', 'book', manual],
  ['Settings', 'gear', settings],
]
$('options').innerHTML = options
  .map(
    ([label, n], i) =>
      `<button class="${i ? '' : 'primary'}">${svg(n)}${label}${svg(i ? 'right' : 'next')}</button>`,
  )
  .join('')
Array.from($('options').children).forEach(
  (el, i) => (el.onclick = options[i][2]),
)
let noticeTime = 0,
  lastKey = '',
  pointer,
  drag,
  keys = {},
  touches = new Map(),
  pinch = 0
const clock = () =>
  Math.floor(game.clock / 60) +
  ':' +
  String(Math.floor(game.clock % 60)).padStart(2, '0')
function notice(text, bad = false) {
  $('notice').textContent = text
  $('notice').className = bad ? 'bad' : ''
  noticeTime = game.clock + 3
}
function choose(list) {
  selection = list
  place = null
  boxMode = false
  lastKey = ''
  hud()
}
function home() {
  const u = game.teams[0].core
  view.moveto(u.x + 4, u.z - 5)
  choose([u])
}
async function start() {
  const button = $('deploy')
  if (button) {
    button.disabled = true
    button.textContent = 'Deploying…'
  }
  try {
    if (!view) {
      const { View } = await import('./view.js')
      view = new View(pref)
    } else view.reset()
  } catch (e) {
    console.error(e)
    show(
      'Graphics unavailable',
      '<p>This battle requires a browser with WebGL 2 and hardware acceleration enabled.</p>',
      true,
    )
    return
  }
  if (!panel.open) return
  game = new Battle(
    choice,
    enemy < 0 ? (choice + 1 + Math.floor(Math.random() * 3)) % 4 : enemy,
    level,
  )
  panel.close()
  $('home').hidden = true
  $('play').hidden = false
  $('top').innerHTML =
    `<b style="color:${factions[choice].color}">${factions[choice].name.toUpperCase()}</b><span title="Metal">${svg('intel')}<output id="metal"></output></span><span title="Energy">${svg('power')}<output id="energy"></output></span><span title="Unit capacity">${svg('army')}<output id="count"></output></span><time></time>${icon('base', 'home', 'Center on Nexus')}${icon('pause', 'pause', 'Pause')}`
  $('base').onclick = home
  $('pause').onclick = pause
  $('objective').innerHTML =
    'Destroy the <strong>' +
    factions[game.teams[1].f].name +
    ' Nexus</strong> &nbsp; ↗'
  tab = 0
  acc = 0
  notice('Select the Assembly bay to train units')
  home()
  sound(120, 0.65, 0.1, 390)
}
function quit() {
  game = null
  panel.close()
  $('home').hidden = false
  $('play').hidden = true
  view.reset()
  touches.clear()
  drag = null
}
function pause() {
  if (!game) return
  keys = {}
  touches.clear()
  drag = null
  const done = game.end !== null
  const resume = () => panel.close()
  show(
    done ? (game.end === 0 ? 'Victory' : 'Defeat') : 'Skirmish paused',
    `<p>Khepri Basin &nbsp; / &nbsp; ${clock()} &nbsp; / &nbsp; ${game.teams[0].kills} enemies destroyed</p>
 <div class="row">${done ? '' : '<button id="help">Field manual</button><button id="prefs">Settings</button>'}<button id="quit">Main menu</button><button class="primary" id="resume">${done ? 'Rematch' : 'Resume'}</button></div>`,
    true,
    done ? quit : resume,
  )
  $('resume').onclick = done ? start : resume
  $('quit').onclick = done
    ? quit
    : () => {
        show(
          'Leave skirmish?',
          '<p>The current battle will be lost.</p><div class="row"><button id="stay">Back</button><button id="exit">Leave battle</button></div>',
          true,
          pause,
        )
        $('stay').onclick = pause
        $('exit').onclick = quit
      }
  if (!done) {
    $('help').onclick = manual
    $('prefs').onclick = settings
  }
}
function hud() {
  const s = game.teams[0],
    book = s.book
  if (game.clock > noticeTime) $('notice').textContent = ''
  const amount = (n, d) =>
    Math.floor(n) +
    ' <small class="' +
    (d < 0 ? 'red' : '') +
    '">' +
    (d >= 0 ? '+' : '') +
    Math.round(d || 0) +
    '/s</small>'
  $('metal').innerHTML = amount(s.m, s.dm)
  $('energy').innerHTML = amount(s.e, s.de)
  $('count').textContent = s.count + '/100'
  document.querySelector('time').textContent = clock()
  selection = selection.filter((u) => game.all.includes(u))
  const u = selection[0],
    d = u?.d,
    job = u?.site || u?.queue[0]
  const hash = [
    u?.id,
    selection.length,
    tab,
    place?.i,
    boxMode,
    !!u?.site,
    u?.queue.map((v) => v.d.i).join(','),
    s.rate < 0.99,
  ].join('/')
  if (hash !== lastKey) {
    lastKey = hash
    let title =
      selection.length > 1
        ? selection.length + ' selected'
        : d?.name || 'Command'
    let head = `<div class="bar"><b>${title}</b><button id="army">Army</button><button class="${boxMode ? 'on' : ''}" id="box">Box</button><button id="stop">Stop</button><button id="clear">${place ? 'Cancel' : 'Clear'}</button></div>`
    let body = '',
      tail = '',
      list = []
    if (place) {
      body = `<div class="hint"><strong>${place.name}</strong> · ${place.info}<br>Tap open ground inside a gold ring to build. ${place.time}s</div>`
      tail =
        '<small>Cost &nbsp; ' +
        place.m +
        ' metal &nbsp; ' +
        place.e +
        ' energy</small>'
    } else if (u?.site) {
      body = '<div>Under construction <progress max="1"></progress></div>'
      tail = '<button data-cancel="0">Cancel construction</button>'
    } else if (
      selection.length === 1 &&
      u &&
      (d.gun === 'build' || is(u, 20))
    ) {
      list = book.buildings.slice(tab * 5, tab * 5 + 5)
      tail = groups
        .map(
          (n, i) =>
            `<button class="${i === tab ? 'on' : ''}" data-tab="${i}">${n}</button>`,
        )
        .join('')
    } else if (u && factory(u)) {
      list = book.units.filter((v) => v.line === d.i)
      tail = job
        ? u.queue
            .map(
              ({ d }, i) => `<button data-cancel="${i}">${d.name} ×</button>`,
            )
            .join('')
        : '<small>Select unit to train · Tap ground to set rally point</small>'
      if (job) body = '<progress max="1"></progress>'
    } else {
      body =
        '<div class="hint">' +
        (u
          ? d.b
            ? d.info
            : selection.length > 1
              ? 'Tap terrain to move or an enemy to attack. Hold Shift for waypoints.'
              : d.role +
                ' · ' +
                d.gun +
                ' · ' +
                d.hp +
                ' HP · ' +
                Math.round(d.range) +
                ' m reach'
          : 'Select your Nexus to build or a factory to train units. Drag to select a group.') +
        '</div>'
      if (u && !d.b) {
        const kinds = [...new Set(selection.map((v) => v.d))]
        body =
          '<div class="squad">' +
          kinds
            .map(
              (v) =>
                `<button data-type="${v.i}">${thumb(v)}${v.name} ×${selection.filter((a) => a.d === v).length}</button>`,
            )
            .join('') +
          '</div>' +
          body
      }
      tail =
        '<button id="hq">Nexus</button>' +
        s.army
          .filter(factory)
          .map((v) => `<button data-find="${v.id}">${v.d.role}</button>`)
          .join('')
    }
    if (list.length)
      body =
        `<div class="choices">${list.map((v, i) => `<button data-item="${i}" title="${v.info || v.role} · ${v.time}s">${thumb(v)}${v.b ? v.role : v.name}<small>${v.b ? v.time + ' sec' : v.role}</small><span>${v.m} M · ${v.e} E</span></button>`).join('')}</div>` +
        body
    $('orders').innerHTML =
      head +
      body +
      '<div class="bar queue">' +
      (s.rate < 0.99 ? '<strong>Low resources</strong>' : '') +
      tail +
      '</div>'
    $('army').onclick = () => choose(s.army.filter((v) => !v.d.b && v.d.dmg))
    $('box').onclick = () => {
      boxMode = !boxMode
      place = null
      hud()
    }
    $('clear').onclick = () => choose(place ? selection : [])
    $('stop').onclick = () => {
      for (const a of selection) {
        a.orders = []
        a.rally = null
      }
      place = null
      hud()
    }
    $('orders')
      .querySelectorAll('[data-type]')
      .forEach(
        (el) =>
          (el.onclick = () =>
            choose(selection.filter((v) => v.d.i === +el.dataset.type))),
      )
    if ($('hq')) $('hq').onclick = home
    $('orders')
      .querySelectorAll('[data-find]')
      .forEach(
        (el) =>
          (el.onclick = () => {
            const v = s.army.find((v) => v.id === +el.dataset.find)
            if (v) {
              view.moveto(v.x, v.z)
              choose([v])
            }
          }),
      )
    $('orders')
      .querySelectorAll('[data-tab]')
      .forEach(
        (el) =>
          (el.onclick = () => {
            tab = +el.dataset.tab
            hud()
          }),
      )
    $('orders')
      .querySelectorAll('[data-item]')
      .forEach(
        (el) =>
          (el.onclick = () => {
            const v = list[el.dataset.item]
            if (v.b) {
              place = v
              pointer = null
            } else if (!game.train(u, v)) notice('Queue full', true)
            else notice(v.name + ' queued')
            hud()
          }),
      )
    $('orders')
      .querySelectorAll('[data-cancel]')
      .forEach(
        (el) =>
          (el.onclick = () => {
            game.cancel(u, +el.dataset.cancel)
            hud()
          }),
      )
  }
  const prog = document.querySelector('progress')
  if (prog && job) prog.value = job.p
}
function tap(x, y, right, shift) {
  const p = view.point(x, y),
    hit = view.pick(game, x, y)
  if (place) {
    if (right) {
      choose(selection)
      return
    }
    const err = game.siteError(0, place, p)
    if (err) {
      notice(err, true)
      return
    }
    game.build(0, place, p)
    sound(490, 0.26)
    notice('Construction started')
    if (!shift) place = null
  } else if (!right && hit && !hit.t) {
    choose(
      shift && !hit.d.b
        ? [...new Set([...selection.filter((u) => !u.d.b), hit])]
        : [hit],
    )
    sound()
  } else if (selection.some((u) => !u.d.b || factory(u))) {
    const target = hit?.t ? hit : null
    game.order(selection, p, target, shift)
    sound(280, 0.12, 0.055, 510)
    if (target) notice('Target · ' + target.d.name)
  } else choose([])
  hud()
}
const board = $('overlay')
board.oncontextmenu = (e) => e.preventDefault()
board.onpointerdown = (e) => {
  board.setPointerCapture(e.pointerId)
  const { clientX: x, clientY: y } = e
  touches.set(e.pointerId, [x, y])
  pointer = [x, y]
  if (touches.size > 1) {
    drag = null
    pinch = 0
    return
  }
  drag = {
    x,
    y,
    X: x,
    Y: y,
    right: e.button === 2,
    pan: e.button === 1 || (e.pointerType === 'touch' && !boxMode),
    shift: e.shiftKey,
  }
}
board.onpointermove = (e) => {
  const { clientX: x, clientY: y } = e
  pointer = [x, y]
  if (!touches.has(e.pointerId)) return
  touches.set(e.pointerId, pointer)
  if (touches.size > 1) {
    const [a, b] = touches.values(),
      r = Math.hypot(a[0] - b[0], a[1] - b[1])
    if (pinch && r) view.zoom(pinch / r)
    pinch = r
    return
  }
  if (!drag) return
  if (Math.hypot(x - drag.x, y - drag.y) > 6) drag.moved = true
  if (drag.moved) {
    if (drag.pan)
      view.moveto(
        view.x + (drag.X - x) / view.s,
        view.z + (drag.Y - y) / view.s / 0.768,
      )
    else if (!place) drag.box = true
  }
  drag.X = x
  drag.Y = y
}
board.onpointerup = (e) => {
  touches.delete(e.pointerId)
  if (!drag) return
  const a = drag
  drag = null
  if (a.box) {
    let list = game.teams[0].army.filter((u) => {
      const [x, y] = view.project(u, u.d.air ? 4 : 1)
      return !u.d.b && (x - a.x) * (x - a.X) <= 0 && (y - a.y) * (y - a.Y) <= 0
    })
    choose(
      a.shift
        ? [...new Set([...selection.filter((u) => !u.d.b), ...list])]
        : list,
    )
  } else if (!a.moved || (place && !a.pan))
    tap(e.clientX, e.clientY, a.right, a.shift)
}
board.onpointercancel = () => {
  touches.clear()
  drag = null
}
board.onwheel = (e) => {
  e.preventDefault()
  view.zoom(Math.exp(e.deltaY * 0.0012))
}
function mapMove(e) {
  const r = $('map').getBoundingClientRect()
  view.moveto(
    ((e.clientX - r.left) / r.width) * 180,
    ((e.clientY - r.top) / r.height) * 180,
  )
}
$('map').onpointerdown = (e) => {
  $('map').setPointerCapture(e.pointerId)
  mapMove(e)
}
$('map').onpointermove = (e) => {
  if (e.buttons) mapMove(e)
}
window.onresize = () => view?.resize()
window.onkeydown = (e) => {
  if (!game || panel.open) return
  keys[e.code] = true
  if (e.code === 'Escape') {
    e.preventDefault()
    if (place || boxMode) choose(selection)
    else pause()
  }
  if (e.code === 'Space') {
    e.preventDefault()
    home()
  }
  if (e.code === 'KeyQ') $('army').click()
}
window.onkeyup = (e) => (keys[e.code] = false)
window.onblur = () => {
  keys = {}
  touches.clear()
  drag = null
}
document.onvisibilitychange = () => {
  if (document.hidden && game && !panel.open) pause()
}
let last = 0,
  acc = 0,
  hudTime = 0,
  noise = 0
function loop(now) {
  const dt = Math.min(0.25, (now - last) / 1000)
  last = now
  if (game && !panel.open) {
    acc += dt
    while (acc >= 0.05) {
      game.tick(0.05)
      acc -= 0.05
    }
    const dx = +!!keys.KeyD - +!!keys.KeyA,
      dz = +!!keys.KeyS - +!!keys.KeyW
    if (dx || dz)
      view.moveto(view.x + dx * view.span * dt, view.z + dz * view.span * dt)
    if (game.fx.length && now > noise) {
      const blast = game.fx.some((f) => f.kind === 'blast')
      sound(blast ? 105 : 175, blast ? 0.42 : 0.15, blast ? 0.16 : 0.038, 32)
      noise = now + 135
    }
    if (now >= hudTime) {
      hud()
      hudTime = now + 150
    }
    view.render(game, selection, place, pointer, drag)
    if (game.end !== null) pause()
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
