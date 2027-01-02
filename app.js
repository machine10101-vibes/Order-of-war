import {connect,session} from './rooms.js'
import {interpolate} from './frames.js'
import {corners,colors as teams,positions} from './frontier.js'
import {extra} from './orders.js'
import {deploy,designate,discharge,tracks,sensors,paintPosts} from './recon.js'
import {chart} from './maps.js'
import {jumpPlan,jump,quote,refits,refit,scrapUnit,deployLoop,transfer} from './workshop.js'
import {holder,powered} from './crown.js'
import {checkpoint,restore} from './checkpoint.js'
import {protocols} from './signals.js'
import {inCover} from './tactics.js'
import { vision, systems } from './flight.js'
import { doctrines } from './architecture.js'
import { frontiers as maps, preview, benefits } from './maps.js'
import { books, factions, lines, groups, BIODOME, oxygen } from './catalog.js'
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
    `<h3 class="gold">01 &nbsp; Eliminate the enemy Nexus</h3><p>In 3030, four machine intelligences are fighting for the last metal reserves across sixteen battlefields. Choose one of four starting zones. Protect your gold Nexus and eliminate all rival cores. Create an online room to share a code with up to three others. Enable AI fill to occupy unused seats at launch.</p>
 <h3 class="gold">02 &nbsp; Build your economy</h3><p>Select the Nexus or an engineer. Pick a structure. The 2 m grid appears only while building. Place within 32 m of any completed friendly building. Set metal drills on blue ore for +16 metal per second. Engineers automatically salvage wrecks within 9 m. Solar arrays supply energy. Every unit consumes oxygen during training. Select Resources → Biodome to produce ${oxygen.output} O₂/s and store an extra ${oxygen.perDome} O₂. If your starting ${oxygen.start} O₂ runs out, units wait and construction continues. Costs drain as work progresses. During shortages, urgent jobs are funded first.</p>
 <h3 class="gold">03 &nbsp; Raise an army</h3><p>Select your Assembly bay to train light units. Construct other factories for armor, walkers, aircraft and siege weapons. Tap a queued unit to cancel it and refund spent resources. Set a factory rally point on the terrain. Each side supports 100 mobile units.</p>
 <h3 class="gold">04 &nbsp; Give orders</h3><p>Tap a unit or drag a selection box. On touch screens, use Box first. Tap ground to move or tap a visible enemy to focus fire. Right-click also issues orders. Hold Shift to queue waypoints. Army selects all armed units. Stop clears orders. Units automatically fire at nearby enemies.</p>
 <h3 class="gold">05 &nbsp; Read the battlefield</h3><p>Pan with WASD, middle drag, one-finger drag or the minimap. Zoom with the wheel or pinch. Space returns to base. Escape cancels placement or pauses. High ridges block direct fire. Use artillery over ridges, flak against aircraft and missile guards against rockets. Radar extends vision through the fog.</p>
 <h3 class="gold">06 &nbsp; Relays and orbital scans</h3><p>Hold a white diamond with ground units for six seconds to claim +5 metal and +8 energy per second. Enemies contest capture. Taking an occupied relay requires twelve seconds. Pan to a target and use Scan to reveal a 32 m radius for 12 seconds. Scans cost 300 energy and recharge in 40 seconds.</p>
 <h3 class="gold">07 &nbsp; Field commands</h3><p>Choose Attack move before tapping a destination to engage contacts along the way. Select troops and tap an empty group number, or choose Set then a number to replace it. Tap a saved number to recall. Keyboard controls are Ctrl + 1–3 to assign, 1–3 to recall, and F for attack move.</p>
 <h3 class="gold">08 &nbsp; Production</h3><p>Choose ×1 or ×5 to change batch size. Repeat returns each completed order to the back of its factory queue. Cancel an order to remove it from rotation. A drill within 7 m of a blue vein snaps onto it.</p>
 <h3 class="gold">09 &nbsp; Supply routes</h3><p>Ground units move 28% faster on marked roads. Approach a green supply pod within 4 m to collect 180 metal and 320 energy once, up to storage limits. Contested pods remain sealed.</p>
 <h3 class="gold">10 &nbsp; Field orders</h3><p>Plan (P) freezes battle time while you issue orders. Select Patrol and tap ground to loop between the start and destination. Tap Map (M) to expand the minimap. Right-click it to issue orders or activate Patrol or Attack move and tap it.</p>
 <h3 class="gold">11 &nbsp; Orbital strike</h3><p>Press Strike and select a visible location on the ground or the map. Scan to reveal distant targets. For 800 energy you can hit hostile ground assets within 10 m after a 3 s delay. Recharge takes 65 seconds. Aircraft are immune.</p>
 <h3 class="gold">12 &nbsp; Relay control</h3><p>In Control mode, own at least three of five relays for 90 cumulative seconds to win. Losing the majority pauses your timer. The last remaining Nexus wins in any mode. Tap a field alert to jump to its location. In factories, Hold suspends spending. The up arrow moves a job to the front without losing progress.</p>
<h3 class="gold">13 &nbsp; Field stations</h3><p>Hold the purple hexagon with ground units. Enemies inside the 11 m ring disable the station. Repair restores 10 HP/s, Arsenal increases firing rate by 20% and Bastion reduces incoming damage by 20%. Only mobile ground units in the ring benefit. Stations do not count as relays.</p>
<h3 class="gold">14 &nbsp; Squad commands</h3><p>Damaged selects units below half health in your selection. Retreat replaces orders and runs to a repair building or your Nexus without firing. Hold fire silences weapons until Fire at will is selected. A mobile unit earns +10% weapon damage at two kills and +20% at five.</p>
<h3 class="gold">15 &nbsp; Production network</h3><p>Tap metal, energy or oxygen for a budget, or the unit counter to jump to any factory. Overdrive costs 400 energy for 15 seconds of 50% faster training and has a 60 second recharge. The timer runs even if the queue stops. Tap Chain rally or hold Shift to place several rally points. Tap Stop to clear them. Up to two engineers within 12 m each speed up a construction site by 25%.</p>
<h3 class="gold">16 &nbsp; Structure controls</h3><p>Tap Base (B) to locate structures by condition or Intel (C) to show friendly weapon, defense and support ranges. Select a completed building and tap Manage for its stats and 3D model. Armed structures can target the nearest, heaviest or lowest-health enemy in range. Heaviest uses maximum HP. Fortify once for 100 metal and 150 energy to reduce incoming damage by 25%. Recycle an empty structure to recover up to half its metal value depending on remaining health.</p>
<h3 class="gold">17 &nbsp; Expansion</h3><p>Orange triangles mark thermal vents. Build a fusion stack on one to add the local bonus to 64 energy/s. Expand by completing buildings along the route. Engineers clear nearby breakable outcrops in 5 seconds and salvage 60 metal. Blast damage also breaks rocks. Use Intel (C) for tactical markings. Drills and fusion stacks snap to available matching resources within 7 m.</p>
<h3 class="gold">18 &nbsp; Air operations</h3><p>Open Forces (R) to locate units. Flight control commands the full air fleet from Forces or selected aircraft from Flight. The cyan corridors add 35% airspeed. Fly orders start at your base. Escort follows a friendly unit until a new order, Stop or the leader’s destruction. Boost costs 60 energy per ready aircraft. Flight decks repair the nearest damaged aircraft within 11 m.</p>
<h3 class="gold">19 &nbsp; Faction systems</h3><p>Manage a completed structure to install its faction system once for 120 metal and 250 energy. The upgrade lasts until the structure is destroyed or recycled.</p>
<h3 class="gold">20 &nbsp; Ground operations</h3><p>Choose Tactics for Grid, Line or Column formation destinations. Brace stops ground combat units and reduces incoming damage by 20%; move, patrol or Stop releases the stance. Engineers can sweep visible wrecks within 75 m. Open Sites (O) to locate green cover emplacements: mobile ground units inside their 7 m radius take 15% less damage. Toggle urgent funding in a queue or in Production priorities to direct scarce resources.</p>
<h3 class="gold">21 &nbsp; Faction command</h3><p>Open Command (U) to activate your faction ability at 100 charge. Hold a pink uplink with ground troops for four uncontested seconds to increase recharge from 1 to 2.5 per second, or 4 with both towers held. Recharge resumes after the ability ends. Enemy AI can use the same system.</p>
<h3 class="gold">22 &nbsp; Squad automation</h3><p>Open Tactics to choose a target priority, enable auto-retreat at 30% health, or send engineers and repair units to seek damaged allies. Auto-retreat triggers once and rearms after recovery above 65%. A move or Stop order ends field service. Auto-retreat stays enabled until switched off.</p>
<h3 class="gold">23 &nbsp; Forward logistics</h3><p>Find cyan rearm pads under Sites. Keep armed ground units inside an uncontested ring for 3 seconds. Their weapons cycle 25% faster for 20 seconds. If storage fills during supply collection, leftover supplies stay on the field.</p>
<h3 class="gold">24 &nbsp; Reinforcements</h3><p>Tap unit capacity, then Reinforcements. Orders spread across operational factories by remaining work. Each factory can give new units a target priority and auto-retreat through Manage. Open Energy to protect charge from production spending.</p>
<h3 class="gold">25 &nbsp; Checkpoint</h3><p>Offline only. In online rooms the battle continues while menus are open. In a skirmish, pause and save to this browser. Continue from the main menu. Loading starts in planning mode. Select Run to resume. A new checkpoint replaces the previous one.</p>
<h3 class="gold">26 &nbsp; Crown</h3><p>Occupy the central 8 m ring for six seconds with ground units to claim it. A lone occupying army with ownership activates the map bonus for its ground units in the dashed circle. Contests and empty rings pause the field. In Crown mode, accumulate 60 active seconds or eliminate every rival to win.</p>
<h3 class="gold">27 &nbsp; Squad routes</h3><p>In Tactics, plot two to six points to patrol in sequence. Set a friendly ground leader to send selected ground escorts along with it. Stop or move to cancel. Aircraft use Flight for escorts.</p>
<h3 class="gold">28 &nbsp; Emergency repairs</h3><p>In Manage, restore up to 22% of a completed structure’s health. Each structure recharges for 60 seconds. Repairs cost 75 metal and 180 energy.</p>
<h3 class="gold">29 &nbsp; Transit gates</h3><p>Select a ground squad and open Sites → Transit gates. Each gate links to its opposite, A to B or C to D. Use Send to move up to five units into the 8 m ring. Reopen the panel when they arrive. A jump costs 80 energy per unit with 35 seconds between uses. Clear the entrance of enemies first.</p>
<h3 class="gold">30 &nbsp; Nexus workshop</h3><p>Open Forces → Nexus workshop. Bring units within 24 m of your Nexus to install a permanent faction refit or recycle a hull. Repair and service units can also use the workshop.</p>
<h3 class="gold">31 &nbsp; Factory orders</h3><p>Open the unit count → Transfer production to move a partially completed order between factories of the same type. Under Manage → Deployment patrol, draw a repeating route for future units. Use rally restores prior rally points. A new rally order or Stop cancels the loop.</p>
 <h3 class="gold">32 &nbsp; Reconnaissance</h3><p>Press N or open Sites → Reconnaissance. Tap the radar to aim a scan. Mark a live target for 200 energy to boost damage by 20% for 12 seconds. Last sightings stay for up to 30 seconds or until you clear the area.</p>
 <p>Select a ground unit to plant a probe for 160 energy. Detonate it to stop enemy units firing within 12 m for 5 seconds. A new probe is available 30 seconds after deployment if the old one is gone. Ground units can also power a watchpost after 4 seconds. An enemy in the circle cuts its signal immediately.</p>`,
    true,
    back,
  )
}
function thumb(v) {
  if(v.b&&v.i===BIODOME)return `<i class="thumb habitat" style="background-position:${v.f*100/3}% center"></i>`
  const i = v.f * 56 + (v.b ? 35 : 0) + v.i
  return `<i class="thumb" style="background-position:${(i % 11) * 10}% ${(Math.floor(i / 11) * 100) / 20}%"></i>`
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
let planning = false,
  patrolMode = false,
  targeting = false,
  mode = 'nexus',
  ranking = 'catalog'
let chain = false
let mapId = 0,
  attack = false,
  squads = [],
  batch = 1,
  assign = false
function mapPicker() {
  show(
    'Select battlefield',
    `<div class="theatreFilters"><select id="biome" aria-label="Filter terrain">${['All', ...new Set(maps.map((m) => m.biome))].map((b) => `<option value="${b}">${b === 'All' ? 'All biomes' : b}</option>`).join('')}</select><select id="bonusFilter" aria-label="Crown field"><option value="">All fields</option><option value="drive">Speed</option><option value="mend">Repair</option><option value="focus">Range</option><option value="guard">Armor</option></select><select id="watchFilter" aria-label="Watchpost range"><option value="">All sensors</option><option value="1">Long · 40 m+</option><option value="2">Short · under 40 m</option></select><input type="search" aria-label="Search maps"  id="lookup" placeholder="Find map or landmark"><small id="total"></small></div><div class="legend"><span>◆ Relay</span><span>● Metal</span><span>■ Your Nexus</span><span>■ Enemy</span><span>✚ Supply</span><span>⬡ Field station</span><span>▲ Heat vent</span><span style="color:#85eaff">┄ Air lane</span><span style="color:#94f2b6">○ Cover</span><span style="color:#ffa1f0">◬ Uplink</span><span style="color:#66f8e8">▥ Rearm</span><span style="color:#ffcf76">♛ Crown</span><span style="color:#96c7ff">A ↔ B / C ↔ D</span><span style="color:#57ffe1">◎ Watchpost</span></div><div class="maps">${maps.map((m) => `<button class="${m.id === mapId ? 'on' : ''}" data-map="${m.id}"><canvas></canvas><div><small>${String(m.id + 1).padStart(2, '0')} / ${m.biome}</small><h3>${m.name}</h3><small>${m.route.name}</small><div class="oreCount">${m.veins.length} ore · ${m.stations[0].type}</div><div class="fieldTag" style="color:${m.crown.color}">${m.crown.bonus} · ${m.crown.radius} m</div><span class="gateTag">${m.gates[0].name} · ${Math.round(dist(...m.gates))} m</span><span class="postTag">◎ ${m.posts[0].name} · ${m.posts[0].range} m</span></div></button>`).join('')}</div>`,
    false,
    setup,
  )
  panel.classList.add('picker')
  function filterMaps() {
    let n = 0
    for (const b of panel.querySelectorAll('[data-map]')) {
      const m = maps[+b.dataset.map]
      b.hidden =
        ($('watchFilter').value==='1'&&m.posts[0].range<40)||
        ($('watchFilter').value==='2'&&m.posts[0].range>=40)||
        ($('bonusFilter').value&&m.crown.type!==$('bonusFilter').value)||
        ($('biome').value !== 'All' && m.biome !== $('biome').value) ||
        !(
          m.name +
          ' ' +
          m.route.name +
          ' ' +
          m.biome +
          ' ' +
          m.stations[0].type +
          ' ' +
          m.stations[0].landmark +
          ' ' +
          m.vents[0].name +
          ' ' +
          m.sky.name+' '+m.cover[0].name+' '+m.signals[0].name+' '+m.pads[0].name+' '+m.crown.name+' '+m.crown.bonus+' '+m.gates[0].name+' '+m.posts[0].name
        )
          .toLowerCase()
          .includes($('lookup').value.toLowerCase().trim())
      if (!b.hidden) n++
    }
    $('total').textContent = n ? n + ' / 16 maps' : 'No maps found'
  }
  $('watchFilter').onchange=$('bonusFilter').onchange=$('biome').onchange = $('lookup').oninput = filterMaps
  filterMaps()
  for (const b of panel.querySelectorAll('[data-map]')) {
    const m = maps[+b.dataset.map]
    const draw=()=>preview(b.querySelector('canvas'),m,4,first)
    if(typeof IntersectionObserver==='undefined')draw()
    else{
      const observer=new IntersectionObserver(rows=>{if(rows.some(r=>r.isIntersecting)){observer.disconnect();draw()}})
      observer.observe(b)
    }
    b.onclick = () => {
      mapId = m.id
      setup()
    }
  }
}
function bindGroup(i, save) {
  const list = selection.filter((u) => !u.d.b && u.hp > 0)
  if (save || !squads[i]?.length) {
    if (!list.length) {
      notice('Select mobile units to assign', true)
      return
    }
    squads[i] = list
    notice('Group ' + (i + 1) + ' assigned')
  } else {
    const group = squads[i].filter((u) => u.hp > 0)
    if (group.length) {
      choose(group)
      view.moveto(group[0].x, group[0].z)
    }
  }
  assign = false
  hud()
}
let players=4,first=0,leaveRoom,hosting=false,fill=false
let queueClock,offerClock
function stopHall(){
  clearInterval(queueClock);clearTimeout(offerClock)
}
panel.addEventListener('close',()=>{
  if(panel.open)return
  stopHall()
  if(!game&&leaveRoom){leaveRoom();leaveRoom=null}
})
function enterRoom(request){
  if(!leaveRoom?.send(request)){
    if($('joinIssue'))$('joinIssue').textContent='Connecting… Try again in a moment.'
    if($('goal'))$('goal').textContent='Connecting… Try again in a moment.'
    return
  }
  stopHall()
  show('Joining room','<p id="roomStatus">Waiting for the server…</p>',true,()=>{leaveRoom?.();leaveRoom=null;online()})
}
function online(issue='',failed=false){
  stopHall();leaveRoom?.();leaveRoom=null
  hosting=false
  const invite=new URLSearchParams(location.search).get('room')
  const ticket=session()
  show('Online multiplayer',`<div class="onlineHome">
    <div class="serverLine"><span id="serverState" role="status">Connecting to Order of War…</span><button id="retryServer" hidden>Retry</button></div>
    <form id="pilotForm"><label for="pilotName">Your callsign</label><div><input id="pilotName" aria-label="Your callsign" placeholder="Assign automatically" autocomplete="off" maxlength="16"><button disabled id="savePilot">Set name</button></div></form>
    <section id="inviteOffer" hidden><strong id="offerTitle"></strong><div class="row"><button id="declineOffer">Decline</button><button class="primary" id="acceptOffer">Accept</button></div></section>
    ${ticket?'<button id="rejoin" disabled>Reconnect to your room</button>':''}
    <div class="matchTypes">
      <section class="quickPlay"><small>Public · 4 humans</small><h3>Quick match</h3>
        <p>Random map · Nexus victory. <br>Starts when four players queue.</p>
        <div class="queueMeter"><span id="waitingCount">0 / 4 waiting</span><time id="waitTime"></time></div>
        <div id="queueSlots"><i></i><i></i><i></i><i></i></div>
        <button class="primary" id="queueGame" disabled>Join queue</button>
      </section>
      <section class="customPlay"><small>Private · Optional AI</small><h3>Custom game</h3>
        <p>Choose your map and rules. Invite players or share a code.</p>
        <button id="hostGame" disabled>Create room ${svg('next')}</button>
        <form id="joinForm"><label for="inviteCode">Room code</label><div><input id="inviteCode" autocomplete="off" maxlength="8" placeholder="8 characters"><button id="joinGame" disabled>Join</button></div></form>
      </section>
    </div>
    <p id="joinIssue" role="status"></p>
  </div>`,false)
  panel.classList.add('hallDialog')
  if(invite&&/^[a-f0-9]{8}$/i.test(invite))$('inviteCode').value=invite
  $('joinIssue').textContent=typeof issue==='string'?issue:''
  let name='',queued=false,ready=false
  try{name=localStorage.getItem('order3030.name')||''}catch{}
  $('pilotName').value=name
  const status=(label,ok=false)=>{
    ready=ok
    if(!$('serverState'))return
    $('serverState').textContent=label
    $('serverState').classList.toggle('connected',ok)
    for(const id of ['hostGame','rejoin','joinGame','savePilot','inviteCode','pilotName'])if($(id))$(id).disabled=!ok||queued
    $('queueGame').disabled=!ok
  }
  $('retryServer').onclick=()=>online()
  if(failed){status('Offline');$('retryServer').hidden=false;return}
  status('Connecting to Order of War…')
  function onHall(h){
    if(!$('serverState'))return
    queued=h.queued
    status('Connected · '+h.online+' online',true)
    if(document.activeElement!==$('pilotName'))$('pilotName').value=h.name
    try{localStorage.setItem('order3030.name',h.name)}catch{}
    $('waitingCount').textContent=Math.min(h.waiting,4)+' / 4 waiting'
    ;[...$('queueSlots').children].forEach((e,i)=>e.classList.toggle('filled',i<h.waiting))
    $('queueGame').textContent=queued?'Leave queue':'Join queue'
    $('queueGame').classList.toggle('searching',queued)
    $('queueGame').setAttribute('aria-pressed',String(queued))
    clearInterval(queueClock)
    $('waitTime').textContent=''
    if(queued){
      $('inviteOffer').hidden=true
      const since=Date.now()-1000*h.elapsed
      const tick=()=>{
        const s=Math.floor((Date.now()-since)/1000)
        if($('waitTime'))$('waitTime').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
      }
      tick();queueClock=setInterval(tick,1000)
    }
  }
  function onOffer(msg){
    const offer=$('inviteOffer')
    if(!offer||queued)return
    offer.dataset.code=msg.code
    offer.hidden=false
    $('offerTitle').textContent=msg.from+' invited you to '+maps[msg.map].name+' · '+msg.mode
    $('acceptOffer').onclick=()=>enterRoom({op:'join',code:msg.code,f:choice})
    $('declineOffer').onclick=()=>{
      leaveRoom.send({op:'decline',code:msg.code,sender:msg.sender})
      offer.hidden=true
    }
    clearTimeout(offerClock);offerClock=setTimeout(()=>offer.hidden=true,60000)
  }
  leaveRoom=connect({
    name,show,onHall,onOffer,onStatus:status,
    exit:()=>{leaveRoom=null;online()},notice:(msg,bad)=>{if(game)notice(msg,bad)},
    onError:msg=>{if(game)quit();leaveRoom=null;online(msg,msg.startsWith('Connection lost')||msg.startsWith('This browser'))},
    onStart:async g=>{
      stopHall()
      choice=g.teams[0].f;mapId=g.map.id;level=g.level;mode=g.mode
      await start({online:g})
    }
  })
  $('pilotForm').onsubmit=e=>{
    e.preventDefault()
    if(!ready||queued)return
    $('pilotName').blur()
    $('joinIssue').textContent=''
    leaveRoom.send({op:'name',name:$('pilotName').value.trim()})
  }
  $('queueGame').onclick=()=>{
    $('joinIssue').textContent=''
    leaveRoom.send({op:queued?'cancelQueue':'queue'})
  }
  $('hostGame').onclick=()=>{leaveRoom.send({op:'setup'});hosting=true;setup()}
  if(ticket)$('rejoin').onclick=()=>enterRoom(ticket)
  $('joinForm').onsubmit=e=>{
    e.preventDefault()
    if(!ready||queued)return
    const code=$('inviteCode').value.trim().toUpperCase()
    if(!/^[A-F0-9]{8}$/.test(code)){$('joinIssue').textContent='Enter the eight-character room code.';return}
    enterRoom({op:'join',code,f:choice})
  }
}
function localGame(){
  const others=[0,1,2,3].filter(i=>i!==choice)
  for(let i=others.length-1;i>0;i--){
    const n=Math.floor(Math.random()*(i+1))
    ;[others[i],others[n]]=[others[n],others[i]]
  }
  if(others.includes(enemy))others.unshift(...others.splice(others.indexOf(enemy),1))
  const factions=[choice,...others].slice(0,players)
  return new Battle(choice,factions[1],level,undefined,mapId,mode,
    {factions,slots:positions(first,players),ai:factions.map((_,i)=>i).slice(1)})
}
function gamePreview(canvas,g){
  preview(canvas,g.map,g.slots.length,0,g.slots)
}
function setup() {
  const f = factions[choice],
    theatre = maps[mapId],
    post = theatre.stations[0]
  show(
    hosting?'Create online room':'Skirmish setup',
    cards() +
      `<div class="brief"><div><small>Selected doctrine</small><h3 style="color:${f.color}">${f.style}</h3><p>${f.bonus}</p><button id="tour" style="color:${f.color}">3D · ${doctrines[choice].label} ›</button></div><button id="changeMap"><canvas></canvas><div><small>Battlefield / ${maps[mapId].biome}</small><h3>${maps[mapId].name}</h3><span>${maps[mapId].route.tip}</span><span class="laneLabel">${theatre.sky.name} · +35% airspeed</span><span class="coverLabel">${theatre.cover[0].name} · −15% ground damage</span></div><b>Change map ${svg('right')}</b></button></div>
 <button id="briefing"><b>${protocols[choice].name}</b><span>${protocols[choice].detail}</span><strong>Mission briefing ↗</strong></button>
 <div class="mission"><div><small>⬡ &nbsp; ${post.type} stations</small><b>${post.landmark}</b></div><div>${benefits[post.type]} for ground units<br><small>Hold the 11 m zone uncontested</small></div><div><b>${theatre.veins.length}</b> ore sites</div><div><b>+${theatre.vents[0].output} E/s</b> per vent</div><div><b>5</b> relays</div></div>
 <div class="victoryDeck" role="group" aria-label="Victory rules">${[
  ['nexus','Nexus','Last Nexus standing','M3 6l9-4 9 4v7l-9 9-9-9zM8 10l4 4 4-4'],
  ['control','Control','Hold three relays · 90 s','M2 12l5-5 5 5-5 5zM12 12l5-5 5 5-5 5z'],
  ['crown','Crown','Hold the center · 60 s','M3 6l5 5 4-7 4 7 5-5-2 12H5zM5 21h14']
 ].map(([id,n,hint,path])=>`<button data-rule="${id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="${path}"/></svg><span><b>${n}</b><small>${hint}</small></span></button>`).join('')}</div>
 <div class="battleSize">
   <strong>360 × 360 m <small>4 starting zones</small></strong>
   ${hosting?'<label class="fillSetting"><input id="autoFill" type="checkbox" '+(fill?'checked':'')+'> Fill empty seats with AI</label>':'<label>Armies<select id="players"><option value="2">2 · Duel</option><option value="3">3 · Free for all</option><option value="4">4 · Free for all</option></select></label>'}
   <label>Your base<select id="corner">${['Southwest','Northeast','Northwest','Southeast'].map((c,i)=>`<option value="${i}">${c}</option>`).join('')}</select></label>
 </div>
 <div class="row"><label id="opponentLabel">First rival<select id="enemy"><option value="-1">Random AI</option>${factions
   .filter((v) => v !== f)
   .map((v) => `<option value="${v.id}">${v.name}</option>`)
   .join('')}</select></label>
 
 <label>AI difficulty<select id="level"><option>Recruit</option><option>Veteran</option><option>Brutal</option></select></label>
 <button class="primary" id="deploy">${hosting?'Create room':'Deploy'} ${svg('next')}</button></div><small id="goal"></small>`,
  )
  panel.classList.add('setup')
  const paint=()=>preview($('changeMap').querySelector('canvas'),theatre,hosting?4:players,first)
  paint()
  $('corner').value=first
  $('corner').onchange=e=>{first=+e.target.value;paint()}
  if(hosting){
    $('opponentLabel').style.display='none'
    $('autoFill').onchange=e=>{fill=e.target.checked}
  }else{
    $('players').value=players
    $('players').onchange=e=>{players=+e.target.value;paint()}
  }
  $('briefing').onclick=briefing
  $('changeMap').onclick = mapPicker
  $('tour').onclick = () => openViewer(books[choice].core, setup)
  pick(setup)
  function rule(id){
    mode=id
    for(const b of panel.querySelectorAll('[data-rule]'))b.setAttribute('aria-pressed',b.dataset.rule===id)
    $('goal').textContent=mode==='crown'?theatre.crown.name+' · '+theatre.crown.bonus+' within '+theatre.crown.radius+' m. Only uncontested ground occupation scores. Last Nexus standing also wins.':
      mode==='nexus'?'Eliminate all enemy Nexuses • Marked roads grant +28% ground speed':'Hold a majority of relays for 90 seconds total or eliminate every rival'
  }
  for(const b of panel.querySelectorAll('[data-rule]'))b.onclick=()=>rule(b.dataset.rule)
  rule(mode)
  $('enemy').value = enemy
  $('level').selectedIndex = level
  $('level').onchange = (e) => (level = e.target.selectedIndex)
  $('enemy').onchange = (e) => (enemy = +e.target.value)
  $('deploy').onclick = hosting?()=>enterRoom({op:'create',map:mapId,f:choice,level,mode,slot:first,fill}):start
}
const priorities = ['Nearest', 'Heaviest', 'Lowest health %']
async function openViewer(d, back) {
  const { f, i } = d,
    b = books[f],
    all = d.b ? b.structures : b.units
  show(
    d.name,
    `<div class="showroom" style="--accent:${factions[f].color}">
 <section><div id="studio">Loading model…</div><div class="modelBar"><button id="spinModel">Rotate</button><button data-zoom="-.15" aria-label="Zoom out">−</button><button data-zoom=".15" aria-label="Zoom in">+</button><button data-camera="iso">Reset</button><button data-camera="side">Side</button><button data-camera="top">Top</button></div></section>
 <section><small>${factions[f].name} / ${d.role}</small><h3>${d.b ? doctrines[f].label : lines[d.line] + ' / ' + d.gun}</h3><strong>${d.trait}</strong><p>${d.b ? d.info + ' · ' + systems[f].join(' — ') : d.speed.toFixed(1) + ' m/s · ' + d.time + ' s training · ' + (d.reload ? (d.dmg / d.reload).toFixed(1) + ' DPS' : d.role)}</p>
 <div class="specs">${[
   ['Health', d.hp],
   ['Sight', d.vision + ' m'],
   ['Weapon range', d.range ? Number(d.range.toFixed(1)) + ' m' : '—'],
   ['Damage', d.dmg || '—'],
   ['Metal', d.m ?? '—'],
   ['Energy', d.e ?? '—'],
   ...(d.o ? [['Oxygen', d.o]] : []),
 ]
   .map(([n, k]) => `<div><small>${n}</small><b>${k}</b></div>`)
   .join('')}</div>
 <button id="compareDesign">Compare factions ↗</button><div class="modelBar"><button id="prevDesign">‹ Prev</button><small>${i + 1} / ${all.length}</small><button id="nextDesign">Next ›</button></div>
 </section></div><div id="designs">${factions.map((v, j) => `<button data-brand="${j}" style="--accent:${v.color}" class="${j === f ? 'active' : ''}">${v.name}</button>`).join('')}</div>`,
    false,
    back,
  )
  panel.classList.add('designPanel')
  $('compareDesign').onclick=()=>compareAssets(d,back)
  $('prevDesign').onclick = () =>
    openViewer(all[(i + all.length - 1) % all.length], back)
  $('nextDesign').onclick = () => openViewer(all[(i + 1) % all.length], back)
  for (const btn of panel.querySelectorAll('[data-brand]'))
    btn.onclick = () => {
      const other = books[+btn.dataset.brand]
      openViewer(
        d.b ? other.structures[i] : other.units[i],
        back,
      )
    }
  const host = $('studio')
  try {
    const { inspect } = await import('./studio.js')
    if (host.isConnected && panel.open) inspect(host, d)
  } catch (err) {
    host.textContent = '3D preview unavailable. Check WebGL 2 support.'
    console.error(err)
  }
}
function directory(filter = 'All') {
  const all = game.all.filter((v) => !v.t && v.hp > 0 && v.d.b)
  const list = all.filter(
    (v) =>
      filter === 'All' ||
      (filter === 'Damaged'
        ? v.hp < v.d.hp && !v.site
        : filter === 'Building'
          ? v.site
          : v.d.i === 20 || (v.d.i >= 10 && v.d.i < 15)),
  )
  list.sort((a, b) => a.hp / a.d.hp - b.hp / b.d.hp)
  dashboard(
    'Base directory',
    `<div class="modelBar">${['All', 'Damaged', 'Building', 'Defense'].map((v) => `<button data-filter="${v}" class="${filter === v ? 'on' : ''}">${v}</button>`).join('')}</div>
 <section class="network">${list.map((u) => `<button data-structure="${u.id}">${thumb(u.d)}<div><b>${u.d.name}</b><small>${u.d.role} ${u.site ? ' · Building' : u.fortified ? ' · Fortified' : ''}</small><i style="--fill:${(100 * u.hp) / u.d.hp}%"></i></div><strong>${Math.ceil((u.hp / u.d.hp) * 100)}% ↗</strong></button>`).join('') || '<p>No matching structures</p>'}</section><p>Choose a structure to center the camera and open its controls.</p>`,
  )
  for (const b of panel.querySelectorAll('[data-filter]'))
    b.onclick = () => directory(b.dataset.filter)
  for (const b of panel.querySelectorAll('[data-structure]'))
    b.onclick = () => {
      const u = list.find((v) => v.id === +b.dataset.structure)
      panel.close()
      $('play').classList.remove('enlarged')
      view.moveto(u.x, u.z)
      choose([u])
    }
}
function retire(u) {
  const refund = Math.floor((0.5 * u.d.m * u.hp) / u.d.hp)
  show(
    'Recycle ' + u.d.name + '?',
    `<p>This removes the structure and recovers up to ${refund} metal, subject to remaining storage. ${is(u, 9) ? 'Storage capacity will fall by 2,000 metal and 4,000 energy. Excess stock will be lost.' : is(u,BIODOME) ? 'You lose '+oxygen.output+' O₂/s and '+oxygen.perDome+' O₂ capacity. Excess oxygen will be lost.' : ''}</p><div class="row"><button id="stay">Keep building</button><button id="recover">Recycle</button></div>`,
    true,
    () => manage(u),
  )
  $('stay').onclick = () => manage(u)
  $('recover').onclick = () => {
    if (game.recycle(u)) {
      panel.close()
      choose([])
      notice('Structure recycled')
    } else manage(u)
  }
}
function compareAssets(d,back){
  const peers=books.map(book=>d.b?book.structures[d.i]:book.units[d.i])
  const fields=[
    ['Hull',a=>a.hp],['Sight',a=>a.vision,' m'],['Range',a=>a.range,' m'],
    ['DPS',a=>a.reload?a.dmg/a.reload:0],['Speed',a=>a.speed,' m/s'],
    ['Metal',a=>a.m,'',true],['Energy',a=>a.e,'',true],['Oxygen',a=>a.o,'',true],
    ['Base time',a=>a.time,' s',true],
  ].filter(([,read])=>peers.some(a=>read(a)))
  show('Compare factions',`<div class="compareRole"><b>${d.role}</b><span>Highlighted values lead this comparison</span></div>
    <div class="compareGrid">${peers.map(a=>{
      const f=factions[a.f]
      return `<section class="compareCard" style="--accent:${f.color}">
        <small>${f.name}</small><h3>${a.name}</h3>
        ${thumb(a)}
        ${fields.map(([label,read,suffix='',low])=>{
          const v=read(a),values=peers.map(read),best=(low?Math.min:Math.max)(...values)
          return `<div class="compareStat"><span>${label}</span><b class="${v===best&&Math.min(...values)!==Math.max(...values)?'leads':''}">${v?+v.toFixed(2)+suffix:'—'}</b></div>`
        }).join('')}
        <p>${a.trait}</p><button data-inspect="${a.f}">Inspect 3D</button></section>`
    }).join('')}</div><small>Base times exclude production boosts. DPS shows direct damage per second.</small>`,false,()=>openViewer(d,back))
  for(const b of panel.querySelectorAll('[data-inspect]'))b.onclick=()=>openViewer(peers[+b.dataset.inspect],back)
}
function briefing(){
  const m=maps[mapId],p=m.signals[0],f=factions[choice],ability=protocols[choice]
  show('Mission briefing',`<div class="missionGrid" style="--accent:${f.color}"><canvas id="briefChart"></canvas>
    <section><small>${m.biome} / ${mode==='control'?'Relay control':mode==='crown'?'Crown · 60 s':'Nexus destruction'}</small>
    <h3>${m.name}</h3><p>${m.hint}</p>
    <div class="briefItem" style="border-color:${m.crown.color}"><b style="color:${m.crown.color}">${m.crown.name} · ${m.crown.bonus}</b><p>Occupy the 8 m center ring to power a ${m.crown.radius} m field for your ground units. ${mode==='crown'?'Score 60 seconds in total to win.':''}</p></div>
    <div class="briefItem padBrief"><b>${m.pads[0].name} · 4 rearm pads</b><p>Follow the service road and hold the cyan ring for 3 uncontested seconds. Armed ground units gain 25% faster fire for 20 seconds.</p></div>
    <div class="briefItem"><b>${p.name} · 4 uplinks</b><p>${p.tip} Hold an uplink for four seconds with an uncontested ground unit to accelerate command recharge.</p></div>
    <div class="briefItem"><b>${f.name} / ${ability.name}</b><p>${ability.detail} Lasts ${ability.duration} seconds.</p></div>
    <div class="briefItem"><b>${m.route.name}</b><p>${m.route.tip} Ground units on marked roads gain 28% speed.</p></div>
    <div class="commands"><button id="briefMap">Change map</button><button class="primary" id="briefBack">Back to setup</button></div></section></div>`,false,setup)
  preview($('briefChart'),m,hosting?4:players,first)
  $('briefMap').onclick=mapPicker
  $('briefBack').onclick=setup
}
function protocolBoard(){
  const s=game.teams[0],ability=protocols[s.f],f=factions[s.f]
  const remaining=Math.ceil(s.until-game.clock),rate=1+1.5*s.uplinks
  const ready=remaining<=0&&s.charge>=100
  dashboard('Faction command',`<section class="ability" style="--accent:${f.color}">
    <small>${f.name} / ${ability.duration} s</small><h3>${ability.name}</h3>
    <p>${ability.detail}</p>
    <div class="chargeLine"><b>${remaining>0?'Active · '+remaining+'s':ready?'Ready':Math.ceil((100-s.charge)/rate)+'s until ready'}</b><span>${Math.floor(s.charge)} / 100</span></div>
    <progress value="${s.charge}" max="100"></progress>
    <button id="activate" class="primary" ${ready?'':'disabled'}>Activate ${ability.name}</button>
    </section><div class="uplinkHeading"><b>Signal uplinks</b><small>${s.uplinks}/${game.signals.length} held · +${rate}/s while recharging</small></div>
    <p>Keep a ground unit within 8 m for four seconds. Each uncontested uplink adds 1.5 charge per second. Leaving or contesting the zone breaks the link.</p>
    <div class="objectiveList">${game.signals.map((p,i)=>`<button data-link="${i}"><i style="background:#ef9be6"></i><span><b>${p.name} ${i+1}</b><small>${signalStatus(p)}</small></span><strong>${p.x}, ${p.z} ↗</strong></button>`).join('')}</div>`)
  $('activate').onclick=()=>{
    if(game.activate(0)){
      panel.close()
      hud()
      notice(ability.name+' active · '+ability.duration+'s')
      sound(410,.23,.045,850)
    }
  }
  for(const b of panel.querySelectorAll('[data-link]'))b.onclick=()=>{
    const p=game.signals[+b.dataset.link]
    panel.close()
    $('play').classList.remove('enlarged')
    view.moveto(p.x,p.z)
  }
}
function signalStatus(p){
  if(p.contested)return 'Contested'
  if(p.owner!==null)return p.owner?'Enemy uplink':'Linked'
  if(p.progress)return (p.claim?'Enemy':'Friendly')+' · '+Math.floor(p.progress*25)+'%'
  return 'Neutral uplink'
}

function circuitPlanner(list,bay=null){
  const points=bay?.deployLoop?.map(o=>({...o}))||[]
  dashboard(bay?'Deployment patrol':'Patrol route',`${bay?'<p>'+bay.d.name+' #'+bay.id+' · Applies to future units in place of the rally route.</p>':''}<p>Tap the map to place 2–6 patrol points. The squad engages enemies along the way and repeats the loop.</p>
   <div class="routeMap"><canvas id="routeChart" aria-label="Patrol map"></canvas>
   <div><div class="logTitle">Waypoints</div><div id="routePoints"></div><button id="undoPoint">Undo last</button></div></div>
   <div class="commands"><button id="routeBack">${bay?'Manage':'Tactics'}</button>${bay?'<button id="removeLoop">Use rally</button>':''}<button class="primary" id="routeIssue">${bay?'Save patrol':'Start patrol'}</button></div>`)
  const chart=$('routeChart')
  function draw(){
    gamePreview(chart,game)
    const ctx=chart.getContext('2d')
    ctx.setTransform(chart.width/game.size,0,0,chart.width/game.size,0,0)
    for(const u of list){ctx.fillStyle='#ffdb4e';ctx.fillRect(u.x-2,u.z-2,4,4)}
    ctx.beginPath()
    for(const p of points)ctx.lineTo(p.x,p.z)
    ctx.closePath()
    ctx.lineWidth=3.5;ctx.strokeStyle='#041622';ctx.stroke()
    ctx.lineWidth=1.7;ctx.strokeStyle='#65f7ff';ctx.stroke()
    points.forEach((p,i)=>{
      ctx.fillStyle='#05222b';ctx.beginPath();ctx.arc(p.x,p.z,7,0,2*Math.PI);ctx.fill();ctx.stroke()
      ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(i+1,p.x,p.z+3)
    })
    $('routePoints').innerHTML=points.map((p,i)=>`<div><b>${i+1}</b> ${p.x}, ${p.z}</div>`).join('')||'<small>Select a starting point</small>'
    $('routeIssue').disabled=points.length<2
    $('undoPoint').disabled=!points.length
  }
  chart.onclick=e=>{
    if(points.length===6)return
    const r=chart.getBoundingClientRect()
    points.push({x:clamp(Math.round(game.size*(e.clientX-r.left)/r.width),2,game.size-2),z:clamp(Math.round(game.size*(e.clientY-r.top)/r.height),2,game.size-2)})
    draw()
  }
  $('undoPoint').onclick=()=>{points.pop();draw()}
  $('routeBack').onclick=bay?()=>manage(bay):tacticalBoard
  if(bay)$('removeLoop').onclick=()=>{extra(game,'deployLoop',bay,[]);manage(bay)}
  $('routeIssue').onclick=()=>{
    if(bay){if(extra(game,'deployLoop',bay,points))manage(bay);return}
    if(game.circuit(list,points)){panel.close();choose(list);notice('Patrol · '+points.length+' points')}
  }
  draw()
}
function tacticalBoard(){
 const list=selection.filter(u=>!u.d.b&&u.hp>0),s=game.teams[0],ground=list.filter(u=>!u.d.air&&u.d.dmg),workers=list.filter(u=>u.d.gun==='build')
 const form=s.formation||'Grid'
 const escorts=list.filter(u=>!u.d.air)
 const leaders=s.army.filter(u=>!u.d.air&&!u.d.b&&u.hp>0&&!u.orders.some(o=>o.escort)&&escorts.some(v=>v!==u))
 leaders.sort((a,b)=>Number(list.includes(a))-Number(list.includes(b)))
 dashboard('Ground tactics',`<p>${list.length} selected · ${ground.length} ground combat units · ${workers.length} engineers</p>
 <section class="tacticsGrid">${['Grid','Line','Column'].map((n,i)=>`<button data-formation="${n}" class="${form===n?'on':''}"><span class="formationDiagram shape${i}">${'<i></i>'.repeat(6)}</span><b>${n}</b><small>${['Compact advance','Wide firing front','Narrow passage'][i]}</small></button>`).join('')}</section>
 <div class="tacticalRoutes">
 <button id="routePlan">Plot patrol route ↗</button>
 ${leaders.length?`<select id="leaderSelect" aria-label="Ground leader">${leaders.map(u=>`<option value="${u.id}">${u.d.name} #${u.id}</option>`).join('')}</select><button id="guardGround">Guard</button>`:''}
 </div>
 <div class="wingRow"><span><b>Brace</b><small>Hold position with 20% less incoming damage. Movement orders release the stance.</small></span><button id="brace" ${ground.length?'':'disabled'}>${ground.length&&ground.every(v=>v.braced)?'Release':'Brace'}</button></div>
 <div class="wingRow"><span><b>Salvage sweep</b><small>Engineers seek visible wrecks within 75 m and recover metal. A movement order or Stop cancels it.</small></span><button id="sweep" ${workers.length?'':'disabled'}>Sweep</button></div>
 <div class="wingRow"><span><b>Target priority</b><small>Applies to armed units. Direct attack orders take precedence.</small></span>
 <select id="focusMode" aria-label="Target priority" ${list.some(u=>u.d.dmg)?'':'disabled'}><option value="-1" disabled>Mixed priorities</option>${priorities.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select></div>
 <div class="wingRow"><span><b>Auto-retreat</b><small>Fall back to repairs at 30% health. Rearms above 65%.</small></span><button id="fallback">${list.every(u=>u.fallback)?'Enabled':'Enable'}</button></div>
 ${list.some(u=>['repair','build'].includes(u.d.gun))?`<div class="wingRow"><span><b>Field service</b><small>Repair units seek damaged allies within 55 m. Move or Stop ends the assignment.</small></span><button id="service">${list.filter(v=>['repair','build'].includes(v.d.gun)).every(v=>v.service)?'End service':'Start service'}</button></div>`:''}
 <small>Green cover sites reduce incoming ground-unit damage by another 15%.</small>`)
 $('routePlan').onclick=()=>circuitPlanner(list)
 if($('guardGround'))$('guardGround').onclick=()=>{
   const leader=leaders.find(u=>u.id===+$('leaderSelect').value)
   const n=game.guard(escorts,leader)
   if(n){panel.close();choose(escorts.filter(u=>u!==leader));notice(n+' guarding '+leader.d.name)}
 }
 const armed=list.filter(u=>u.d.dmg)
 $('focusMode').value=armed.length&&armed.every(v=>v.priority===armed[0].priority)?armed[0].priority:-1
 $('focusMode').onchange=()=>{game.mobilePolicy(armed,'focus',+$('focusMode').value);hud()}
 $('fallback').classList.toggle('on',list.every(v=>v.fallback))
 $('fallback').onclick=()=>{game.mobilePolicy(list,'fallback',!list.every(v=>v.fallback));tacticalBoard();hud()}
 if($('service'))$('service').onclick=()=>{
   const active=list.filter(v=>['repair','build'].includes(v.d.gun)).every(v=>v.service)
   game.mobilePolicy(list,'service',!active)
   panel.close()
   notice(active?'Field service stopped':'Field service active')
   hud()
 }
 for(const b of panel.querySelectorAll('[data-formation]'))b.onclick=()=>{game.setFormation(0,b.dataset.formation);tacticalBoard();hud()}
 $('brace').onclick=()=>{game.brace(ground,!ground.every(v=>v.braced));panel.close();hud();notice(ground.every(v=>v.braced)?'Braced in position':'Brace released')}
 $('sweep').onclick=()=>{game.salvage(workers);panel.close();choose(workers);notice('Salvage sweep active')}
}
function gateBoard(){
 const gates=game.map.gates,[a,b]=gates,s=game.teams[0]
 const ground=selection.filter(u=>u.hp>0&&!u.d.b&&!u.d.air&&!u.t)
 const plans=gates.map((_,i)=>jumpPlan(game,0,i,ground))
 dashboard(a.name,`<section class="transit"><canvas id="jumpMap"></canvas><div><small>TRANSIT GATES  /  ${game.map.name}</small>
 <h3>${ground.length} ground units selected</h3><p>Move up to five into an 8 m ring, then jump to the opposite gate.</p>
 <b>80 E each · 35 s cooldown</b><p>Enemy troops block departure. Crowded exits prevent transit.</p></div></section>
 ${gates.map((p,i)=>{
  const q=plans[i],label='ABCD'[i]
  return `<section class="manifest"><div class="logTitle">Gate ${label} <small>${p.x}, ${p.z} · ${q.units.length} in range</small></div>
   <div class="gateActions"><button data-look="${i}">View ${label}</button><button data-march="${i}" ${ground.length?'':'disabled'}>Send ${Math.min(5,ground.length)}</button>
   <button data-jump="${i}" ${q.error?'disabled':''}>Jump to ${'ABCD'[i^1]} · ${q.cost} E</button></div>
   <small>${q.error||q.units.map(u=>u.d.name+' #'+u.id).join(' · ')}</small></section>`
 }).join('')}
 <div class="commands"><button id="backSites">Sites</button><button id="gateForces">Select forces</button><b>${Math.floor(s.e)} E</b></div>`)
 gamePreview($('jumpMap'),game)
 const ctx=$('jumpMap').getContext('2d')
 ctx.setTransform(ctx.canvas.width/game.size,0,0,ctx.canvas.height/game.size,0,0)
 ctx.strokeStyle='#cdeaff';ctx.lineWidth=1.5;ctx.setLineDash([4,4])
 ctx.beginPath();for(let i=0;i<gates.length;i+=2){ctx.moveTo(gates[i].x,gates[i].z);ctx.lineTo(gates[i+1].x,gates[i+1].z)}ctx.stroke()
 ctx.setLineDash([])
 for(const u of ground){ctx.fillStyle='#ffdd64';ctx.fillRect(u.x-1.6,u.z-1.6,3.2,3.2)}
 const focus=p=>{panel.close();$('play').classList.remove('enlarged');view.moveto(p.x,p.z)}
 for(const p of gates){
  const i=p.i
  ctx.fillStyle='#092743';ctx.beginPath();ctx.arc(p.x,p.z,8,0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText('ABCD'[i],p.x,p.z+3)
  panel.querySelector('[data-look="'+i+'"]').onclick=()=>focus(p)
  panel.querySelector('[data-march="'+i+'"]').onclick=()=>{
    const team=ground.slice().sort((u,v)=>dist(u,p)-dist(v,p)).slice(0,5)
    game.order(team,p);focus(p);choose(team);notice('Open Sites → Transit gates on arrival')
  }
  panel.querySelector('[data-jump="'+i+'"]').onclick=()=>{
    const moved=extra(game,'jump',0,i,ground)
    if(!moved)return gateBoard()
    focus(plans[i].exit);choose(moved);notice('Gate transit · '+moved.length+' arrived')
  }
 }
 $('backSites').onclick=objectiveBoard
 $('gateForces').onclick=()=>forceBoard('Ground')
}
function hangar(id,confirm=false,message=''){
 const s=game.teams[0],list=game.all.filter(u=>!u.t&&u.hp>0&&!u.d.b)
 const u=list.find(v=>v.id===id)||list[0]
 if(!u)return forceBoard()
 const q=quote(game,u),[name,detail]=refits[s.f]
 const reason=!q.near?'Outside service radius':s.m<q.cost||s.e<q.energy?'Low resources':''
 dashboard('Nexus workshop',`<section class="workDetail" style="--ink:${factions[s.f].color}">
 <small>${factions[s.f].name} / ${Math.floor(s.m)} M · ${Math.floor(s.e)} E</small>
 <select id="serviceUnit" aria-label="Select a unit">${list.map(v=>`<option value="${v.id}">${v.d.name} #${v.id} · ${v.d.role}</option>`).join('')}</select>
 <div class="workPortrait">${thumb(u.d)}<div><b>${u.d.name} · Rank ${u.rank}</b>
 <progress value="${u.hp}" max="${u.d.hp}"></progress>
 <small>${Math.ceil(u.hp)} / ${u.d.hp} HP · ${u.victories} kills</small><p>${u.d.trait}</p></div></div>
 <div class="workStatus">${q.near?'In service range':'Outside range'} · ${Math.ceil(dist(u,s.core))} m from Nexus / 24 m</div></section>
 <section class="manifest"><div class="logTitle">${name}<small>${u.refit?'ACTIVE':q.cost+' M · '+q.energy+' E'}</small></div>
 <p>${detail}</p><button class="buyKit" id="refit" ${u.refit||reason?'disabled':''}>${u.refit?'Installed':reason||'Install permanent refit'}</button></section>
 <div class="commands"><button id="backFleet">Forces</button><button id="locateUnit">${q.near?'Locate unit':'Return to Nexus'}</button>
 <button id="scrapUnit" ${!q.near||s.m+q.metal>s.cap?'disabled':''}>${s.m+q.metal>s.cap?'Storage full':confirm?'Confirm removal':'Recycle · +'+q.metal+' M'}</button></div>
 <p role="status">${confirm?'Permanently remove '+u.d.name+' #'+u.id+' for '+q.metal+' metal? Select Confirm removal to proceed.':message||'Recycling returns up to 40% of the hull cost based on remaining health.'}</p>`)
 $('serviceUnit').value=u.id
 $('serviceUnit').onchange=e=>hangar(+e.target.value)
 $('backFleet').onclick=()=>forceBoard()
 $('locateUnit').onclick=()=>{
    panel.close()
    if(!q.near)game.order([u],{x:s.core.x+8,z:s.core.z-8})
    choose([u]);view.moveto(u.x,u.z)
 }
 $('refit').onclick=()=>{if(extra(game,'refit',u)){hud();hangar(u.id,false,name+' installed.')}}
 $('scrapUnit').onclick=()=>{
   if(!confirm)return hangar(u.id,true)
   if(extra(game,'scrapUnit',u)){
     choose(selection.filter(v=>v!==u))
     hangar(null,false,u.d.name+' recycled · +'+q.metal+' metal')
   }
 }
}
function dispatchBoard(id,message=''){
 const bays=game.all.filter(u=>!u.t&&factory(u)&&!u.site&&u.hp>0)
 const u=bays.find(v=>v.id===id)||bays.find(v=>v.queue.length)||bays[0]
 if(!u)return network()
 const others=bays.filter(v=>v!==u&&v.d.i===u.d.i&&!v.hold&&v.queue.length<12)
 const eta=v=>Math.ceil(game.finishTime(v))+' s'
 dashboard('Transfer production',`<section class="manifest">
 <label>From<select id="sourceBay">${bays.map(v=>`<option value="${v.id}">${v.d.name} #${v.id} · ${v.queue.length}/12 · ${v.hold?'Paused':eta(v)}</option>`).join('')}</select></label>
 <label>To<select id="destBay" ${others.length?'':'disabled'}>${others.map(v=>`<option value="${v.id}">${v.d.name} #${v.id} · ${v.queue.length}/12 · ${eta(v)}</option>`).join('')||'<option>No compatible bay</option>'}</select></label>
 <small>Queue time assumes full funding. A transfer keeps completed work and uses the destination’s orders.</small></section>
 <p role="status">${message||(!others.length?'Build or resume a second factory of this type with an open slot.':'Move one job to the end of the destination queue.')}</p>
 <div class="dispatchList">${u.queue.map((j,i)=>`<div class="fundRow">${thumb(j.d)}<span><b>${j.d.name} · ${Math.floor(j.p*100)}%</b><progress value="${j.p}" max="1"></progress></span><button data-transfer="${i}" ${others.length?'':'disabled'}>Transfer</button></div>`).join('')||'<p>This factory has no orders.</p>'}</div>
 <button id="goNetwork">Factories</button>`)
 $('sourceBay').value=u.id
 $('sourceBay').onchange=e=>dispatchBoard(+e.target.value)
 $('goNetwork').onclick=network
 for(const b of panel.querySelectorAll('[data-transfer]'))b.onclick=()=>{
   const i=+b.dataset.transfer,dest=others.find(v=>v.id===+$('destBay').value),job=u.queue[i]
   if(extra(game,'transfer',u,i,dest)){hud();dispatchBoard(u.id,job.d.name+' moved to #'+dest.id+' with '+Math.round(job.p*100)+'% complete.')}
 }
}

function reconBoard(point=view,feedback=''){
  const s=game.teams[0],list=tracks(game),posts=game.posts,clock=game.clock
  const ground=selection.filter(u=>u.hp>0&&!u.t&&!u.d.b&&!u.d.air)
  const lead=ground[0],probe=s.beacon
  const wait=at=>Math.max(0,Math.ceil((at||0)-clock))
  const cost=(at,e,label)=>wait(at)?wait(at)+'s cooldown':label+' · '+e+' E'
  const flag=p=>p.contested?'Contested':p.owner===null?(p.progress?Math.round(p.progress*25)+'%':'Neutral'):
    (p.owner?'Hostile':'Online')+(p.claim===null?' · '+wait(p.until)+'s':'')
  const aim={x:clamp(Math.round(point.x),2,game.size-2),z:clamp(Math.round(point.z),2,game.size-2)}
  const focus=p=>{panel.close();$('play').classList.remove('enlarged');view.moveto(p.x,p.z);hud()}
  dashboard('Reconnaissance',`
  <div class="radarLine"><b>${game.map.name}</b><span>${ground.length} ground units selected</span><strong>${Math.floor(s.e)} E</strong></div>
  <div class="radarGrid">
    <section><canvas id="radar" width="720" height="720" aria-label="Tap to aim a 32 metre scan"></canvas>
    <div class="radarLine"><small>Tap to aim · 32 m radius</small><b id="aimCoords"></b></div>
    <div class="radarActions"><button id="remote" ${wait(s.scanAt)||s.e<300?'disabled':''}>${cost(s.scanAt,300,'Scan')}</button><button id="seeAim">View ↗</button></div>
    <div class="radarFeedback" role="status">${feedback||'Red outlines the enemy base. Amber squares are past sightings.'}</div></section>
    <section><div class="radarLine"><b>Watchposts</b><small>${posts.filter(p=>p.owner===0).length} / ${posts.length} online</small></div>
    <p>Hold the ring with ground units for 4 s. Vision lasts 15 s after leaving. Enemies cut the feed.</p>
    ${posts.map((p,i)=>`<div class="postRow"><button data-watch="${i}"><b>${p.name} ${i+1} ↗</b><small>${p.range} m · ${flag(p)}</small></button><button data-send="${i}" ${lead?'':'disabled'}>Send ${Math.min(5,ground.length)||''}</button></div>`).join('')}
    <div class="radarLine"><b>Sensor probe</b><small>${probe?wait(probe.until)+'s active':lead?lead.d.name+' #'+lead.id:'Select a ground unit'}</small></div>
    <p>Plant at the lead unit for 45 s of vision within ${s.f===2?34:26} m. Burn the probe to silence enemy units within 12 m for 5 s.</p>
    <div class="radarActions">${probe?`<button id="burnProbe">Trigger EMP</button><button id="findProbe">View probe ↗</button>`:`<button id="dropProbe" ${!lead||s.e<160||wait(s.probeAt)?'disabled':''}>${cost(s.probeAt,160,'Deploy')}</button><button id="pickScout">Forces ↗</button>`}</div>
    </section>
  </div>
  <div class="radarLine"><b>Contacts · ${list.length}</b><span>Mark for +20% damage for 12 s</span></div>
  <div class="trackList">${list.map((p,i)=>`<div class="postRow"><button data-track="${i}"><b>${p.d.name} #${p.id} ↗</b><small>${p.unit?'Live · '+Math.ceil(p.unit.hp)+' HP':'Last seen '+Math.ceil(clock-p.time)+'s ago'} · ${Math.round(p.x)}, ${Math.round(p.z)}</small></button>
  <button data-mark="${i}" ${!p.unit||wait(s.markAt)||s.e<200?'disabled':''}>${!p.unit?'Signal lost':p.unit.marked>clock?'Marked · '+wait(p.unit.marked)+'s':cost(s.markAt,200,'Mark')}</button></div>`).join('')||'<p>No contacts. Aim at the enemy base and scan to reveal targets.</p>'}</div>`)
  panel.classList.add('reconPanel')
  const canvas=$('radar'),c=canvas.getContext('2d')
  function draw(){
    c.setTransform(720/game.size,0,0,720/game.size,0,0)
    c.drawImage(chart(game.map),0,0,game.size,game.size)
    c.fillStyle='#04122495';c.fillRect(0,0,game.size,game.size)
    c.lineWidth=.38;c.strokeStyle='#e4ffff40'
    for(let i=0;i<game.size;i+=30)for(let j=0;j<game.size;j+=30)c.strokeRect(i,j,30,30)
    for(const p of sensors(game,0)){
      c.fillStyle='#59e9ff42';c.beginPath();c.arc(p.x,p.z,p.range,0,Math.PI*2);c.fill()
    }
    for(const u of s.army){c.fillStyle=ground.includes(u)?'#ffffff':'#ffcb55';c.fillRect(u.x-1.1,u.z-1.1,2.2,2.2)}
    for(const p of list){
      c.fillStyle='#ff5c4b';c.strokeStyle='#ffca83';c.lineWidth=.8
      if(p.unit)c.fillRect(p.x-1.5,p.z-1.5,3,3)
      else c.strokeRect(p.x-1.5,p.z-1.5,3,3)
    }
    for(const [i,slot] of game.slots.entries()){
      const {x,z}=game.map.starts[slot],color=teams[i]
      c.strokeStyle=color;c.lineWidth=1.15;c.strokeRect(x-4,z-4,8,8)
    }
    paintPosts(c,posts)
    if(probe)paintPosts(c,[probe])
    c.strokeStyle='#bafaff';c.lineWidth=1;c.beginPath();c.arc(aim.x,aim.z,32,0,Math.PI*2);c.stroke()
    c.fillStyle='white';c.fillRect(aim.x-4,aim.z-.35,8,.7);c.fillRect(aim.x-.35,aim.z-4,.7,8)
    $('aimCoords').textContent=aim.x+' / '+aim.z
  }
  draw()
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect()
    aim.x=clamp(Math.round((e.clientX-r.left)*game.size/r.width),2,game.size-2)
    aim.z=clamp(Math.round((e.clientY-r.top)*game.size/r.height),2,game.size-2)
    draw()
  }
  $('remote').onclick=()=>{if(game.scan(0,aim))reconBoard(aim,'Scan active for 12 s. Check Contacts below.')}
  $('seeAim').onclick=()=>focus(aim)
  if(probe){
    $('burnProbe').onclick=()=>{if(extra(game,'discharge',0)){focus(probe);notice('EMP discharged · 12 m radius')}}
    $('findProbe').onclick=()=>focus(probe)
  }else{
    $('dropProbe').onclick=()=>{if(extra(game,'deploy',0,lead))reconBoard(lead,'Probe deployed at '+lead.d.name+' #'+lead.id)}
    $('pickScout').onclick=()=>forceBoard('Ground')
  }
  for(const b of panel.querySelectorAll('[data-watch]'))b.onclick=()=>focus(posts[b.dataset.watch])
  for(const b of panel.querySelectorAll('[data-send]'))b.onclick=()=>{
    const p=posts[b.dataset.send],squad=ground.sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,5)
    game.order(squad,p);choose(squad);focus(p);notice('Squad en route to '+p.name)
  }
  for(const b of panel.querySelectorAll('[data-track]'))b.onclick=()=>focus(list[b.dataset.track])
  for(const b of panel.querySelectorAll('[data-mark]'))b.onclick=()=>{
    const p=list[b.dataset.mark]
    if(extra(game,'designate',0,p.unit))reconBoard(p,p.d.name+' marked. Damage increased for 12 s.')
  }
}


function objectiveBoard(){
 const m=game.map,hub=m.crown,center=game.relays[0]
 const ground=selection.filter(v=>!v.d.b&&!v.d.air&&v.hp>0)
 const state=center.contested?'Contested':holder(game)===0?'Friendly field':holder(game)!=null?'Enemy field':center.owner===null?'Neutral':'Unoccupied'
 const rows=[
  ...game.pads.map((p,i)=>({p,name:p.name+' '+(i+1),sub:p.contested?'Contested':p.loading?'Rearming · '+Math.floor(p.loading*100)+'%':'Rearm · +25% fire rate for 20 s',color:'#65efdb'})),
  ...game.signals.map((p,i)=>({p,name:p.name+' '+(i+1),sub:signalStatus(p),color:'#ffa1f0'})),
  ...game.relays.map((p,i)=>({p,name:i?'Relay '+(i+1):hub.name,sub:p.contested?'Contested':p.owner===null?'Neutral':p.owner===0?'Friendly':'Hostile',color:teams[p.owner]??'#c6d5db'})),
  ...m.cover.map((p,i)=>({p,name:p.name+' '+(i+1),sub:'Ground cover · −15% damage',color:'#92ecac'})),
  ...game.stations.map((p,i)=>({p,name:p.landmark+' '+(i+1),sub:p.type+' station',color:'#cfa8ff'})),
  ...m.vents.map((p,i)=>({p,name:p.name+' '+(i+1),sub:'+'+p.output+' E/s',color:'#ffb86b'}))
 ]
 dashboard('Battlefield objectives',`<div class="crownBrief" style="--hub:${hub.color}"><canvas id="objectiveChart"></canvas><div><small>${m.name} / ${state}</small>
 <h3>${hub.name}</h3><b>${hub.bonus} · ${hub.radius} m</b>
 <p>Capture in 6 s. Keep ground units inside the 8 m ring to power the field.</p>
 <div class="crownMeter"><i style="width:${100*Math.abs(center.influence)}%;background:${center.influence<0?'#f76f66':'#ffd473'}"></i></div>
 <small>${Math.floor(100*Math.abs(center.influence))}% control · ${game.teams[0].owned}/${game.relays.length} relays</small></div></div>
 <div class="commands"><button id="focusCenter">Center camera</button><button id="sendCenter" ${ground.length?'':'disabled'}>Send ground squad · ${ground.length}</button></div>
 <button class="jumpLink reconLink" id="goRecon"><span>◎ Reconnaissance · ${tracks(game).length} contacts</span><strong>${game.posts.filter(p=>p.owner===0).length}/${game.posts.length} online ↗</strong></button>
 <button class="jumpLink" id="goGates" ><span>Transit gates · ${m.gates[0].name}</span><strong>A ↔ B ${m.gates.length>2?'· C ↔ D':''} &nbsp; ${Math.round(dist(...m.gates))} m</strong></button>
 <div class="flightTabs" id="siteFilter">${['All','Relays','Supply','Support'].map(x=>`<button data-sites="${x}">${x}</button>`).join('')}</div>
 <div class="objectiveList">${rows.map((r,i)=>`<button data-site="${i}"><i style="background:${r.color}"></i><span><b>${r.name}</b><small>${r.sub}</small></span><strong>${r.p.x}, ${r.p.z} ↗</strong></button>`).join('')}</div>`)
 $('goRecon').onclick=()=>reconBoard()
 $('goGates').onclick=gateBoard
 gamePreview($('objectiveChart'),game)
 const focus=()=>{panel.close();$('play').classList.remove('enlarged');view.moveto(center.x,center.z)}
 $('focusCenter').onclick=focus
 $('sendCenter').onclick=()=>{
   const ordered=[...ground].sort((a,b)=>dist(a,center)-dist(b,center))
   game.order(ordered.slice(0,5),center)
   if(ordered.length>5)game.order(ordered.slice(5),center,null,false,true)
   focus();choose(ground);notice('Ground squad dispatched to '+hub.name)
 }
 const sections={All:()=>true,Relays:p=>game.relays.includes(p)||game.signals.includes(p),
    Supply:p=>game.pads.includes(p)||m.vents.includes(p),Support:p=>game.stations.includes(p)||m.cover.includes(p)}
 for(const btn of panel.querySelectorAll('[data-sites]'))btn.onclick=()=>{
   for(const b of panel.querySelectorAll('[data-sites]'))b.classList.toggle('active',b===btn)
   for(const b of panel.querySelectorAll('[data-site]'))b.hidden=!sections[btn.dataset.sites](rows[+b.dataset.site].p)
   panel.querySelector('.objectiveList').scrollTop=0
 }
 panel.querySelector('[data-sites]').click()
 for(const b of panel.querySelectorAll('[data-site]'))b.onclick=()=>{const p=rows[+b.dataset.site].p;panel.close();$('play').classList.remove('enlarged');view.moveto(p.x,p.z)}
}
function fundingBoard(){
 const s=game.teams[0]
 const jobs=game.all.filter(u=>u.t===0&&u.hp>0&&(u.site||factory(u)&&u.queue.length))
 dashboard('Production priorities',`<p>Urgent projects receive available metal, energy and oxygen first. Regular projects share the remainder.</p><div class="fundSummary"><span>Metal net <b>${Math.round(s.actualM??s.mi)}/s</b></span><span>Energy net <b>${Math.round(s.actualE??s.ei)}/s</b></span><span>O₂ net <b>${Math.round(s.actualO??s.oi)}/s</b></span></div><div class="objectiveList">${jobs.map(u=>{const j=u.site||u.queue[0];return `<div class="fundRow">${thumb(u.d)}<span><b>${u.d.name}</b><small>${u.hold?'Paused':j.d.name+' · '+Math.floor(j.p*100)+'% · '+Math.round(100*(j.rate??1))+'% resources'}</small><progress max="1" value="${j.p}"></progress></span><button data-fund="${u.id}" class="${u.funding?'on':''}">${u.funding?'Urgent':'Normal'}</button></div>`}).join('')||'<p>No active projects. Start construction or queue a unit.</p>'}</div><button id="backNetwork">Factories</button>`)
 for(const b of panel.querySelectorAll('[data-fund]'))b.onclick=()=>{const u=jobs.find(v=>v.id===+b.dataset.fund);game.setFunding(u,!u.funding);fundingBoard();hud()}
 $('backNetwork').onclick=network
}

function forceBoard(filter = 'All',line='',term='') {
  const team = game.teams[0],
    mobile = team.army.filter((v) => !v.d.b && v.hp > 0)
  const options = {
    All: () => true,
    Air: (v) => v.d.air,
    Ground: (v) => !v.d.air,
    Idle: (v) => !v.orders.length&&!v.braced&&!v.service&&!v.salvage,
    Critical: v=>v.hp<=v.d.hp*.3,
    Veterans: v=>v.rank>0,
    Damaged: (v) => v.hp < v.d.hp,
  }
  const list = mobile.filter(options[filter]).sort((a,b)=>a.hp/a.d.hp-b.hp/b.d.hp)
  const status = (u) =>
    u.braced?'Braced':u.salvage?'Salvaging':u.service?'Field service':
    u.orders[0]?.escort&&!u.d.air?'Guard · '+u.orders[0].escort.d.name:
    u.burnUntil > game.clock
      ? 'Boost · ' + Math.ceil(u.burnUntil - game.clock) + 's'
      : u.orders[0]?.escort
        ? 'Escort'
        : u.orders[0]?.retreat
          ? 'Retreat'
          : u.orders[0]?.loop
            ? 'Patrol'
            : u.orders.length
              ? 'Moving'
              : 'Idle'
  dashboard(
    'Forces',
    `<div class="forcePulse">${[['Deployed',mobile.length],['Critical',mobile.filter(options.Critical).length],['Veterans',mobile.filter(options.Veterans).length]].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
    <button class="jumpLink" id="workshop" ${mobile.length?'':'disabled'}><span>Nexus workshop · ${refits[team.f][0]}</span><strong>${mobile.filter(u=>u.refit).length} refitted ↗</strong></button>
    <div class="flightTabs">${Object.entries(options)
      .map(
        ([n, test]) =>
          `<button data-roster="${n}" class="${n === filter ? 'active' : ''}">${n} <b>${mobile.filter(test).length}</b></button>`,
      )
      .join('')}</div>
 <div class="intelSearch"><select class="scopeSelect" id="forceLine" aria-label="Filter by factory"><option value="">All lines</option>${lines.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select><input id="forceFind"  type="search" placeholder="Find name, role or unit number" aria-label="Search deployed units"><small id="found"></small></div>
 <div class="flightList">${list.map((u) => `<button data-focus="${u.id}">${thumb(u.d)}<span><b>${u.d.name} · ${u.id}${u.refit?' ◆':''}</b><small>${u.d.role} / ${status(u)}</small></span><span>${Math.ceil(u.hp)} / ${u.d.hp}<i style="--life:${(100 * u.hp) / u.d.hp}%"></i></span></button>`).join('') || '<p>No matching units. Build a Flight deck to train aircraft.</p>'}</div>
 <div class="commands"><button id="take" ${list.length ? '' : 'disabled'}>Select ${list.length} ${list.length === 1 ? 'unit' : 'units'}</button><button id="airOps">Flight control</button></div>`,
  )
  $('workshop').onclick=()=>hangar(selection.find(v=>!v.d.b)?.id)
  for (const b of panel.querySelectorAll('[data-roster]'))
    b.onclick = () => forceBoard(b.dataset.roster,$('forceLine').value,$('forceFind').value)
  const focus = (units) => {
    panel.close()
    choose(units)
    view.moveto(units[0].x, units[0].z)
  }
  for (const b of panel.querySelectorAll('[data-focus]'))
    b.onclick = () => focus([list.find((u) => u.id === +b.dataset.focus)])
  let matching=list
  $('forceLine').value=line
  $('forceFind').value=term
  $('forceLine').onchange=$('forceFind').oninput=()=>{
    const query=$('forceFind').value.toLowerCase().trim()
    matching=list.filter(u=>(!$('forceLine').value||u.d.line===+$('forceLine').value)&&(u.d.name+' '+u.d.role+' '+u.id).toLowerCase().includes(query))
    for(const b of panel.querySelectorAll('[data-focus]'))b.hidden=!matching.some(u=>u.id===+b.dataset.focus)
    $('take').disabled=!matching.length
    $('take').textContent='Select '+matching.length+' unit'+(matching.length===1?'':'s')
    $('found').textContent=matching.length+' / '+list.length
  }
  $('forceFind').oninput()
  $('take').onclick = () => focus(matching)
  $('airOps').onclick = () => flightControl(mobile.filter((u) => u.d.air))
}
function flightControl(wing) {
  const team = game.teams[0],
    sky = game.map.sky
  const available = wing.filter((u) => !(u.burnReady > game.clock))
  const leaders = team.army.filter(
    (v) =>
      !v.d.b && !v.orders.some((o) => o.escort) && wing.some((u) => u !== v),
  )
  const cooldown = Math.ceil(
    Math.min(...wing.map((u) => u.burnReady || 0)) - game.clock,
  )
  dashboard(
    'Flight control',
    `<div class="airChart"><canvas id="skyChart"></canvas><div><small>${game.map.name} / ${wing.length} aircraft</small><h3>${sky.name}</h3><p>The cyan lanes give +35% airspeed within 6 m. Each route starts at the end nearest your lead aircraft.</p></div></div>
 ${
   wing.length
     ? `<div class="commands">${sky.lanes.map((_,i)=>`<button data-lane="${i}">Lane ${i+1}</button>`).join('')}<button id="returnAir">Retreat</button></div>
 <div class="wingRow"><span><b>Afterburn · ${available.length} ready</b><small>+60% speed for 6 s · 30 s cooldown</small></span><button id="burn" ${!available.length || team.e < available.length * 60 ? 'disabled' : ''}>${available.length ? 'Boost · ' + available.length * 60 + ' E' : cooldown + 's'}</button></div>
 <div class="wingRow"><select aria-label="Escort leader" id="pilot">${leaders.map((v) => `<option value="${v.id}">${v.d.name} · ${v.id} / ${Math.ceil((v.hp / v.d.hp) * 100)}%</option>`).join('')}</select><button id="guard" ${leaders.length ? '' : 'disabled'}>Escort</button></div>`
     : '<p>Train aircraft from a Flight deck to fly these routes.</p>'
 }
 <small>Flight decks share ${team.f===2?15:12} HP/s among damaged aircraft within 11 m, prioritizing the lowest health percentage.</small>`,
  )
  gamePreview($('skyChart'),game)
  if (!wing.length) return
  function finish(msg) {
    panel.close()
    choose(wing)
    view.moveto(wing[0].x, wing[0].z)
    notice(msg)
  }
  for (const b of panel.querySelectorAll('[data-lane]'))
    b.onclick = () => {
      game.fly(wing, +b.dataset.lane)
      finish(b.textContent)
    }
  $('burn').onclick = () => {
    if (game.burn(wing)) finish('Afterburn engaged · 6 s')
  }
  $('guard').onclick = () => {
    const leader = leaders.find((v) => v.id === +$('pilot').value)
    if (game.escort(wing, leader))
      finish('Escorting ' + leader.d.name + ' · ' + leader.id)
  }
  $('returnAir').onclick = () => {
    game.retreat(wing)
    finish('Returning for service')
  }
}

function manage(u) {
  const wait=Math.ceil((u.patchUntil||0)-game.clock)
  const repair=Math.min(Math.ceil(u.d.hp*.22),Math.ceil(u.d.hp-u.hp))
  const canPay=game.teams[0].m>=75&&game.teams[0].e>=180
  const d = u.d,
    vent = game.map.vents.find((p) => dist(u, p) < 3)
  dashboard(
    d.name,
    `<div class="specHead">${thumb(d)}<div><small>${d.role} · ${Math.ceil(u.hp)} / ${d.hp} HP</small><h3>${d.trait}</h3><p>${d.info}</p></div></div>
 <p>${vision(u)} m sight ${d.range ? ' · ' + Number(d.range.toFixed(1)) + ' m range' : ''} ${is(u, 7) ? ' · +' + (64 + (vent?.output || 0)) + ' E/s' : ''}${is(u, 8) ? ' · +' + (u.conversion ?? 0).toFixed(1) + ' M/s' : ''}</p>
 <div class="patchRow"><div><b>Integrity · ${Math.ceil(u.hp/d.hp*100)}%</b><progress max="${d.hp}" value="${u.hp}"></progress><small>75 M · 180 E / 60 s recharge</small></div><button id="patch" ${wait>0||!repair||!canPay?'disabled':''}>${wait>0?'Ready in '+wait+' s':!repair?'Full health':!canPay?'Low resources':'Repair +'+repair+' HP'}</button></div>
 <div class="wingRow system" style="--accent:${factions[d.f].color}"><span><b>${systems[d.f][0]}</b><small>${systems[d.f][1]}</small></span><button id="link" ${u.linked ? 'disabled' : ''}>${u.linked ? 'Installed' : 'Install · 120 M / 250 E'}</button></div>
 ${factory(u)?`<section class="logPanel"><div class="logTitle">Deployment orders <small>New units only</small></div>
 <div class="logControls"><label>Target priority<select id="trainFocus">${priorities.map((p,i)=>`<option value="${i}">${p}</option>`).join('')}</select></label>
 <button id="trainRetreat" aria-pressed="${!!u.dispatch?.fallback}">Auto-retreat · ${u.dispatch?.fallback?'On':'Off'}</button></div><small>Applies on deployment. Retreat triggers at 30% health.</small><button class="jumpLink" id="autoRoute"><span>Deployment patrol</span><strong>${u.deployLoop?.length?u.deployLoop.length+' stops':'Plot route'} ↗</strong></button></section>`:''}
 <div class="commands"><button id="inspect">3D view</button>${d.dmg ? '<button id="aim">Target · ' + priorities[u.priority] + '</button>' : ''}
 ${d.i === 20 ? '' : `<button id="harden" ${u.fortified ? 'disabled' : ''}>${u.fortified ? 'Fortified · 25% less damage' : 'Fortify · 100 M / 150 E'}</button><button id="retire" ${u.queue.length ? 'disabled' : ''}>${u.queue.length ? 'Empty queue to recycle' : 'Recycle'}</button>`}</div>
 <p id="feedback">${u.fortified ? 'Armor reinforcement active.' : d.i !== 20 ? 'Fortification reduces incoming damage by 25%.' : 'The Nexus must survive.'}</p>`,
  )
  $('patch').onclick=()=>{if(game.patch(u)){hud();manage(u)}}
  if(factory(u)){
    $('autoRoute').onclick=()=>circuitPlanner([u],u)
    const focus=$('trainFocus')
    focus.value=u.dispatch?.priority??0
    focus.onchange=()=>game.configureBay(u,+focus.value,!!u.dispatch?.fallback)
    $('trainRetreat').onclick=()=>{
      if(!game.configureBay(u,+focus.value,!u.dispatch?.fallback))return directory()
      $('trainRetreat').textContent='Auto-retreat · '+(u.dispatch.fallback?'On':'Off')
      $('trainRetreat').setAttribute('aria-pressed',u.dispatch.fallback)
    }
  }
  $('link').onclick = () => {
    if (game.link(u)) {
      manage(u)
      hud()
    } else $('feedback').textContent = 'Requires 120 metal and 250 energy.'
  }
  $('inspect').onclick = () => openViewer(d, () => manage(u))
  if ($('aim'))
    $('aim').onclick = () => {
      game.cyclePriority(u)
      manage(u)
    }
  if ($('harden'))
    $('harden').onclick = () => {
      if (game.fortify(u)) {
        manage(u)
        hud()
      } else $('feedback').textContent = 'Requires 100 metal and 150 energy.'
    }
  if ($('retire')) $('retire').onclick = () => retire(u)
}

let query='',catalogScope=false,ceiling=''
function intel() {
  const book = books[choice],
    buildings = group === 5
  const list = catalogScope?[...book.units,...book.buildings]:buildings
    ? book.buildings
    : book.units.filter((v) => v.line === group)
  const dps = (v) => (v.reload ? v.dmg / v.reload : 0)
  show(
    'Faction intel',
    `<div class="factionsBar">${factions.map((f) => `<button data-f="${f.id}" style="--f:${f.color}" class="${choice === f.id ? 'on' : ''}">${f.name}</button>`).join('')}</div>
 <div class="row"><div class="tabs">${[...lines, 'Buildings'].map((v, i) => `<button class="${group === i ? 'on' : ''}" data-g="${i}">${v}</button>`).join('')}</div>
 <select id="sort" aria-label="Sort assets"><option value="catalog">Factory order</option><option value="damage">Highest DPS</option><option value="hp">Highest HP</option><option value="m">Lowest metal</option><option value="range">Longest range</option></select></div>
 <div class="intelSearch"><button id="fullRoster" aria-pressed="${catalogScope}">All 56</button><input id="assetSearch" type="search" placeholder="${catalogScope?'Search this faction':'Find a unit or building in this category'}" aria-label="Search assets"><small id="assetCount"></small></div><div class="rosterBudget"><b>${factions[choice].style}</b><span>${factions[choice].bonus}</span><label>Max metal <input id="metalLimit" type="number" min="0" max="99999" placeholder="Any"></label></div><div class="intelList"></div><small>Bars compare assets within the current roster. DPS is direct damage per second.</small>`,
  )
  panel.classList.add('intelligence')
  for (const el of panel.querySelectorAll('[data-f]'))
    el.onclick = () => {
      choice = +el.dataset.f
      if (choice === enemy) enemy = -1
      intel()
    }
  for (const el of panel.querySelectorAll('[data-g]'))
    el.onclick = () => {
      catalogScope=false;query=''
      group = +el.dataset.g
      intel()
    }
  $('assetSearch').value=query
  if(catalogScope)panel.querySelector('[data-g].on')?.classList.remove('on')
  $('fullRoster').onclick=()=>{catalogScope=!catalogScope;intel()}
  $('sort').value = ranking
  $('metalLimit').value=ceiling
  $('metalLimit').oninput=$('assetSearch').oninput=$('sort').onchange = () => {
    ceiling=$('metalLimit').value
    query=$('assetSearch').value
    ranking = $('sort').value
    const stat = (v, k) => (k === 'damage' ? dps(v) : v[k] || 0)
    const sorted = list.filter(v=>(!ceiling||v.m<=+ceiling)&&(v.name+' '+v.role+' '+(v.info||v.gun)+' '+v.trait+' '+(v.b?'Buildings':lines[v.line])).toLowerCase().includes($('assetSearch').value.toLowerCase().trim()))
    $('assetCount').textContent=sorted.length+'/'+list.length
    if (ranking !== 'catalog')
      sorted.sort(
        (a, b) =>
          (ranking === 'm' ? 1 : -1) * (stat(a, ranking) - stat(b, ranking)),
      )
    const container = panel.querySelector('.intelList')
    if(!sorted.length){
      container.innerHTML='<p>No matching designs. Try raising the metal limit or clearing your search.</p>'
      return
    }
    container.innerHTML = sorted
      .map(
        (v) =>
          `<article>${thumb(v)}<div><h3>${v.name}</h3><small>${v.info || v.role}</small><p>${v.m} M &nbsp; ${v.e} E${v.o?' · '+v.o+' O₂':''} &nbsp; ${v.time}s</p></div><section>${[
            ['hp', 'HP'],
            ['damage', 'DPS'],
            ['range', 'Range'],
          ]
            .map(
              ([k, l]) =>
                `<div>${l}<i style="--n:${(stat(v, k) * 100) / Math.max(1, ...list.map((a) => stat(a, k)))}%"></i>${Math.round(stat(v, k))}</div>`,
            )
            .join('')}</section></article>`,
      )
      .join('')
    {
      for (const [i, el] of Array.from(container.children).entries()) {
        const v = sorted[i]
        el.tabIndex = 0
        el.setAttribute('role', 'button')
        el.setAttribute('aria-label', 'Inspect ' + v.name + ' in 3D')
        el.querySelector('small').textContent =
          v.role + ' · ' + (v.info || v.gun)
        el.querySelector('p').insertAdjacentHTML(
          'afterend',
          '<b class="seeModel">'+(v.b?'Building':lines[v.line])+' · 3D ↗</b>',
        )
        el.onclick = () => openViewer(v, intel)
        el.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            el.click()
          }
        }
      }
    }
    if(!sorted.length)container.innerHTML='<p>No matches. Try All 56 or change the search.</p>'
    container.scrollTop = 0
  }
  $('sort').onchange()
}
const options = [
  ['New skirmish', 'swords', ()=>{hosting=false;setup()}],
  ['Online multiplayer','army',()=>online()],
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
const slot='oow3030.checkpoint.v9'
function updateContinue(){
  $('continueBattle')?.remove()
  let saved
  try{
    const raw=localStorage.getItem(slot)
    if(!raw)return
    saved=restore(raw)
  }catch{return}
  const button=document.createElement('button')
  button.id='continueBattle'
  button.innerHTML=svg('next')+'Continue'+svg('right')
  button.title=saved.game.map.name+' · '+factions[saved.game.teams[0].f].name
  button.onclick=()=>{
    const raw=localStorage.getItem(slot)
    let data
    try{data=restore(raw)}catch{show('Checkpoint unavailable','<p>This save could not be opened.</p>',true);return}
    const g=data.game
    show('Continue skirmish',`<div class="airChart"><canvas id="savedChart"></canvas><div><small>${factions[g.teams[0].f].name} / ${Math.floor(g.clock/60)}:${String(Math.floor(g.clock%60)).padStart(2,'0')}</small><h3>${g.map.name}</h3><p>${g.teams[0].count} units · ${g.teams[0].kills} kills</p></div></div><p>Restores your saved battle in planning mode. Select Run to advance time.</p><button class="primary" id="loadBattle">Load checkpoint</button>`,true)
    gamePreview($('savedChart'),g)
    $('loadBattle').onclick=()=>{
      choice=g.teams[0].f;enemy=g.teams[1].f;mode=g.mode;level=g.level;mapId=g.map.id;players=g.teams.length;first=g.slots[0]
      start(data)
    }
  }
  $('options').prepend(button)
}
updateContinue()
if(new URLSearchParams(location.search).has('room')||session())online()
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
  chain = false
  attack = patrolMode = targeting = false
  assign = false
  selection = list
  place = null
  boxMode = false
  lastKey = ''
  hud()
}
function home() {
  const u = game.teams[0].core
  view.moveto(u.x+4*Math.sign(game.size/2-u.x),u.z+5*Math.sign(game.size/2-u.z))
  choose([u])
}
async function start(data) {
  const saved=data?.game?data:null
  const terrain=saved?.game.map??data?.online?.map??maps[mapId]
  const button = $('deploy')
  if (button) {
    button.disabled = true
    button.textContent = 'Deploying…'
  }
  try {
    if (!view) {
      const { View } = await import('./view.js')
      view = new View(pref, terrain)
    } else view.reset(terrain)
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
  game=saved?.game??data?.online??localGame()
  planning = !!saved
  view.coverage = false
  $('play').classList.remove('enlarged')
  squads = saved?.groups??[[], [], []]
  batch = 1
  panel.close()
  $('home').hidden = true
  $('play').hidden = false
  $('top').innerHTML =
    `<b style="color:${factions[choice].color}">${factions[choice].name.toUpperCase()}</b><span title="Metal">${svg('intel')}<output id="metal"></output></span><span title="Energy">${svg('power')}<output id="energy"></output></span><span title="Oxygen"><output id="oxygen"></output></span><span title="Unit capacity">${svg('army')}<output id="count"></output></span><time></time><button id="plan">Plan</button><button id="expand" title="Toggle tactical map">Map</button>${icon('base', 'home', 'Center on Nexus')}${icon('pause', 'pause', 'Pause')}`
  $('toolsField').innerHTML =
    `<button id="protocol" title="Faction command (U)" style="--accent:${factions[choice].color}">Command</button><button id="scan" title="Scan camera center for 300 energy">${svg('target')}<span>Scan</span></button><button id="strike">Strike</button><button id="facilities" title="Base directory (B)">Base</button><button id="coverage" title="Show tactical markers and ranges (C)">Intel</button><button id="sites" title="Battlefield objectives (O)">Sites</button><button id="assign">Set</button>${[0, 1, 2].map((i) => `<button id="g${i}">${i + 1}</button>`).join('')}`
  for (const id of ['metal', 'energy', 'oxygen', 'count']) {
    const el = $(id).parentElement
    el.tabIndex = 0
    el.setAttribute('role', 'button')
    el.title =
      id === 'count' ? 'Open production network' : 'Open resource budget'
    el.onclick = id === 'count' ? network : budget
    el.onkeydown = (e) => {
      if (['Enter', ' '].includes(e.key)) {
        e.preventDefault()
        e.stopPropagation()
        el.click()
      }
    }
  }
  $('facilities').onclick = () => directory()
  $('protocol').onclick=protocolBoard
  $('sites').onclick=objectiveBoard
  $('coverage').onclick = () => {
    view.coverage = !view.coverage
    hud()
    notice(
      view.coverage
        ? 'Intel · Objectives, resources and defense ranges'
        : 'Intel hidden',
    )
  }
  $('expand').onclick = () => {
    $('play').classList.toggle('enlarged')
    hud()
  }
  $('plan').onclick = () => {
    if(game.network)return pause()
    planning = !planning
    acc = 0
    hud()
  }
  $('strike').onclick = () => {
    targeting = !targeting
    boxMode = attack = patrolMode = false
    place = null
    notice(
      targeting ? 'Strike · choose visible hostile ground' : 'Strike canceled',
    )
    hud()
  }
  $('scan').onclick = () => {
    if (game.scan(0, view)) notice('Orbital scan · 12 seconds')
    else notice('Scan needs 300 energy or more cooldown time', true)
    hud()
  }
  $('assign').onclick = () => {
    assign = !assign
    hud()
    if (assign) notice('Choose a group to replace')
  }
  for (let i = 0; i < 3; i++) $('g' + i).onclick = () => bindGroup(i, assign)
  $('base').onclick = home
  $('pause').onclick = pause
  $('objective').innerHTML=''
  tab = 0
  acc = 0
  if(saved){
    const {x,z,span}=saved.camera
    view.span=clamp(span,19,game.size*.86)
    view.moveto(x,z)
    choose(saved.selection.filter(u=>u.hp>0))
    notice('Checkpoint restored · Run to resume')
  }else{
    home()
  }
  sound(120, 0.65, 0.1, 390)
}
function quit() {
  leaveRoom?.();leaveRoom=null
  game = null
  panel.close()
  updateContinue()
  $('home').hidden = false
  $('play').hidden = true
  view.reset()
  touches.clear()
  drag = null
}
function dashboard(title, content) {
  keys = {}
  touches.clear()
  drag = null
  show(
    title,
    content +
      '<div class="row"><small>'+(game.network?'Live match · Time continues':'Battle time paused')+'</small><button class="primary" id="dashBack">Return to field</button></div>',
    true,
  )
  $('dashBack').onclick = () => panel.close()
}
function budget() {
  const s = game.teams[0]
  const item = (label, total, max, income, net) => {
    const spend = Math.max(0, income - net)
    const eta =
      net < 0
        ? Math.ceil(total / -net) + 's to empty'
        : net > 0
          ? total >= max
            ? 'Storage full'
            : Math.ceil((max - total) / net) + 's to full'
          : 'Balanced'
    return `<article><small>${label}</small><h3>${Math.floor(total)} <small>/ ${max}</small></h3><i style="--fill:${(100 * total) / max}%"></i>
   <div>Income <b>+${income}/s</b></div><div>Demand <b>${spend.toFixed(1)}/s</b></div>
   <div>Net <b class="${net < 0 ? 'loss' : 'profit'}">${net > 0 ? '+' : ''}${net.toFixed(1)}/s</b></div><strong>${eta}</strong></article>`
  }
  dashboard(
    'Resource budget',
    `<section class="budget">${item('Metal', s.m, s.cap, s.mi, s.dm ?? s.mi)}${item('Energy', s.e, s.cap * 2, s.ei, s.de ?? s.ei)}${item('Oxygen',s.o,s.oCap,s.oi,s.netO??s.oi)}</section>
 <div class="oxygenHelp"><span>Units consume O₂ as they train. Buildings need none.</span><button id="placeDome">Build Biodome · +${oxygen.output} O₂/s</button></div>
 <section class="logPanel"><div class="logTitle">Energy reserve <small id="protected"></small></div>
 <div class="reserveSet">${['Off','Scan','Strike','Both'].map((label,i)=>`<button data-reserve="${[0,300,800,1100][i]}">${label}<b>${[0,300,800,1100][i]} E</b></button>`).join('')}</div>
 <small>Limits factory and construction spending. Manual actions can still draw on the reserve.</small></section>
 <p>Production running at ${Math.round((s.rate ?? 1) * 100)}% · ${s.owned}/${game.relays.length} relays</p><p>Forecast at current demand. Hold a factory to free resources for other projects.</p><div class="commands"><button id="network">View factories →</button><button id="funding">Priorities</button></div>`,
  )
  function refreshReserve(){
    $('protected').textContent=Math.floor(Math.min(s.e,s.reserve))+' / '+s.reserve+' E held'
    for(const b of panel.querySelectorAll('[data-reserve]')){
      b.setAttribute('aria-pressed', +b.dataset.reserve===s.reserve)
      b.onclick=()=>{game.setReserve(0,+b.dataset.reserve);refreshReserve()}
    }
  }
  $('placeDome').onclick=()=>{
    panel.close()
    $('play').classList.remove('enlarged')
    tab=1
    home()
    place=s.book.structures[BIODOME]
    pointer=null
    hud()
  }
  refreshReserve()
  $('network').onclick = network
  $('funding').onclick=fundingBoard
}
function reinforcements(index=0,n=3,message=''){
  const s=game.teams[0]
  const bays=game.all.filter(u=>!u.t&&u.hp>0&&!u.site&&factory(u)&&!u.hold)
  const list=s.book.units.filter(d=>bays.some(u=>u.d.i===d.line))
  const d=list.find(v=>v.i===index)||list[0]
  if(!d)return network()
  const active=bays.filter(u=>u.d.i===d.line)
  const space=active.reduce((a,u)=>a+12-u.queue.length,0),amount=Math.min(n,space)
  dashboard('Reinforcements',`<section class="logPanel">
    <div class="logTitle">Production order <small>${active.length} active · ${space} slots</small></div>
    <div class="orderPreview">${thumb(d)}<div><small>${lines[d.line]} / ${d.role}</small>
    <select id="requestType" aria-label="Reinforcement type">${list.map(v=>`<option value="${v.i}">${v.name} · ${v.role}</option>`).join('')}</select>
    <p>${amount*d.m} metal · ${amount*d.e} energy · ${amount*d.o} O₂</p></div></div>
    <div class="reserveSet">${[1,3,5,10].map(q=>`<button data-size="${q}" aria-pressed="${q===n}">× ${q}</button>`).join('')}</div>
    <small>Jobs go to the matching factory with the earliest projected completion. Each factory uses its own rally point and deployment orders.</small>
    </section>
    <div class="logRows">${active.map((u,i)=>`<div><span>${u.d.name} #${u.id}</span><progress max="12" value="${u.queue.length}"></progress><b>${u.queue.length}/12</b></div>`).join('')}</div>
    <p role="status">${message|| (space<n?'Limited by available queue space.':'Resources are spent during production.')}</p>
    <div class="commands"><button id="toNetwork">Factories</button><button class="primary" id="sendRequest" ${amount?'':'disabled'}>Queue ${amount} × ${d.name}</button></div>`)
  $('requestType').value=d.i
  $('requestType').onchange=e=>reinforcements(+e.target.value,n)
  for(const b of panel.querySelectorAll('[data-size]'))b.onclick=()=>reinforcements(d.i,+b.dataset.size)
  $('toNetwork').onclick=network
  $('sendRequest').onclick=()=>{
    const added=game.distribute(0,d,n)
    hud()
    reinforcements(d.i,n,added+' × '+d.name+' queued.')
  }
}
function network() {
  const s = game.teams[0],
    bays = game.all.filter(
      (v) => v.t === 0 && v.hp > 0 && !v.site && factory(v),
    )
  dashboard(
    'Production network',
    `<p>${s.count} / 100 units &nbsp; · &nbsp; ${bays.filter((v) => !v.queue.length).length} idle factories &nbsp; · &nbsp; ${bays.filter((v) => v.hold).length} on hold</p>
 <button id="jobTransfer" class="jumpLink" ${bays.length?'':'disabled'}><span>Transfer production</span><strong>${bays.reduce((n,v)=>n+v.queue.length,0)} jobs ↗</strong></button>
 <section class="network">${
   bays
     .map((u, i) => {
       const j = u.queue[0]
       return `<button data-bay="${i}">${thumb(u.d)}<div><b>${u.d.name}</b><small>${u.hold ? 'On hold' : !j ? 'Idle' : u.surgeUntil > game.clock ? 'Overdrive' : 'Training'} ${j ? ' · ' + j.d.name + ' ' + Math.floor(100 * j.p) + '% · '+Math.ceil(game.finishTime(u))+' s queue' : ''}</small><i style="--fill:${100 * (j?.p || 0)}%"></i></div><strong>${u.queue.length}/12 ↗</strong></button>`
     })
     .join('') || '<p>Build a factory from the Nexus.</p>'
 }</section><div class="commands"><button id="request" class="primary" ${bays.some(b=>!b.hold)?'':'disabled'}>Reinforcements</button><button id="funding">Production priorities</button></div><p>Choose a factory to center the camera and open its queue.</p>`,
  )
  $('funding').onclick=fundingBoard
  $('jobTransfer').onclick=()=>dispatchBoard()
  $('request').onclick=()=>reinforcements()
  for (const b of panel.querySelectorAll('[data-bay]'))
    b.onclick = () => {
      panel.close()
      $('play').classList.remove('enlarged')
      const v = bays[+b.dataset.bay]
      view.moveto(v.x, v.z)
      choose([v])
    }
}
function pause() {
  if (!game) return
  keys = {}
  touches.clear()
  drag = null
  const done = game.end !== null
  const resume = () => panel.close()
  show(
    done ? (game.end===0?'Victory':'Defeat') : game.network?'Live match':'Skirmish paused',
    `<p>${game.reason?game.reason+' · ':''}${game.map.name} · ${clock()} ${game.network?' · Room '+game.room+(done?'':' · Time continues'):''}</p>
    <div class="standings">${game.teams.map((s,i)=>`<section style="--side:${teams[i]}">
    <b>${factions[s.f].name}</b><small>${i===0?'You':s.ai?'AI':s.pilot||'Human'} · ${corners[game.slots[i]]} · ${s.out?'Out':game.end===i?'Winner':Math.floor(s.score)+' s'}</small>
    <div>${Object.entries({kills:'Kills',trained:'Trained',built:'Built',salvaged:'Salvaged',captured:'Relays',uses:'Commands',intercepted:'Intercepted',crates:'Crates',reloads:'Rearmed'}).map(([k,label])=>`<span>${label} <b>${Math.floor(s[k]||0)}</b></span>`).join('')}</div></section>`).join('')}</div>
    ${done||game.network?'':'<section class="logPanel saveStrip"><div><b>Local checkpoint</b><small id="saveInfo" role="status">One save in this browser. Replaces the previous checkpoint.</small></div><button id="saveBattle">Save battle</button></section>'}
    <div class="row">${done?'':'<button id="help">Field manual</button><button id="prefs">Settings</button>'}<button id="quit">Main menu</button><button class="primary" id="resume">${done?(game.network?'Online rooms':'Rematch'):'Resume'}</button></div>`,
    true,done?quit:resume)
  $('resume').onclick=done?(game.network?()=>{quit();online()}:start):resume
  $('quit').onclick = done
    ? quit
    : () => {
        show(
          'Leave skirmish?',
          (game.network?'<p>Leaving will surrender your army.</p>':'<p>Unsaved progress will be lost. Your last checkpoint stays in this browser.</p>')+'<div class="row"><button id="stay">Back</button><button id="exit">Leave battle</button></div>',
          true,
          pause,
        )
        $('stay').onclick = pause
        $('exit').onclick = quit
      }
  if (!done) {
    if($('saveBattle'))$('saveBattle').onclick=()=>{
      try{
        const {x,z,span}=view
        localStorage.setItem(slot,checkpoint(game,squads,selection,{x,z,span}))
        $('saveInfo').textContent='Saved · '+game.map.name+' / '+clock()+'. Use Continue on the main menu.'
        $('saveBattle').textContent='Saved ✓'
        $('saveBattle').disabled=true
      }catch{$('saveInfo').textContent='Save failed. Check available browser storage before leaving.'}
    }
    $('help').onclick = manual
    $('prefs').onclick = settings
  }
}
function hud() {
  const s = game.teams[0],
    book = s.book
  if (game.clock > noticeTime) $('notice').textContent = ''
  function meter(n, d, max, label) {
    const rate = Math.round(d || 0)
    return `<small>${label} <em>/ ${max}</em></small><div>${Math.floor(n)} <small class="${rate < 0 ? 'red' : 'gain'}">${rate >= 0 ? '+' : ''}${rate}/s</small></div><i style="--pct:${Math.min(100, (100 * n) / max)}%"></i>`
  }
  $('metal').innerHTML = meter(s.m, s.actualM ?? s.mi, s.cap, 'Metal')
  $('energy').innerHTML = meter(s.e, s.actualE ?? s.ei, s.cap * 2, 'Energy')
  $('oxygen').innerHTML = meter(s.o, s.actualO ?? s.oi, s.oCap, 'O₂')
  $('oxygen').classList.toggle('starved',!!s.oxygenLimited)
  const rivals=game.teams.slice(1).filter(v=>!v.out)
  const lead=Math.floor(Math.max(0,...rivals.map(v=>v.score)))
  const held='Relays '+s.owned+'/'+game.relays.length
  let goal='<b>'+game.map.name+'</b> · '+rivals.length+' rival'+(rivals.length===1?'':'s')+' left'
  if(game.mode!=='nexus'){
    const crown=game.mode==='crown',who=holder(game)
    const status=game.relays[0].contested?'Contested':who===0?'Scoring':who!=null?'Hostile':'Paused'
    goal='<b>'+(crown?'Crown':'Control')+'</b> <strong>'+Math.floor(s.score)+'</strong> vs '+lead+' / '+(crown?60:90)+' s'
    if(crown)goal+=' · '+status
  }
  $('objective').innerHTML=goal+' <span id="held">'+held+'</span>'
  const active=s.until>game.clock
  $('protocol').textContent=active?protocols[s.f].name+' '+Math.ceil(s.until-game.clock)+'s':'Command '+Math.floor(s.charge)+'%'
  $('protocol').style.setProperty('--charge',(active?100*(s.until-game.clock)/protocols[s.f].duration:s.charge)+'%')
  $('protocol').classList.toggle('active',active)
  const wait = Math.ceil(s.strikeAt - game.clock)
  $('strike').textContent =
    wait > 0
      ? 'Strike ' + wait + 's'
      : targeting
        ? 'Cancel strike'
        : 'Strike · 800 E'
  $('strike').disabled = !targeting && (wait > 0 || s.e < 800)
  $('strike').classList.toggle('on', targeting)
  $('plan').classList.toggle('on', planning)
  $('plan').textContent = game.network?'Room':planning ? 'Run' : 'Plan'
  $('expand').classList.toggle('on', $('play').classList.contains('enlarged'))
  $('play').classList.toggle('planning', planning)
  const feed = $('alerts')
  const signature = game.alerts.map((a) => a.until + '-' + a.label).join(';')
  if (feed.dataset.signature !== signature) {
    feed.dataset.signature = signature
    feed.innerHTML = game.alerts
      .slice(0, 3)
      .map(
        (a) =>
          `<button class="${a.danger ? 'danger' : ''}">${svg('target')}${a.label}${svg('right')}</button>`,
      )
      .join('')
    Array.from(feed.children).forEach((b, i) => {
      const a = game.alerts[i]
      b.onclick = () => {
        view.moveto(a.x, a.z)
        $('play').classList.remove('enlarged')
      }
    })
  }
  const cooldown = Math.ceil(s.scanAt - game.clock)
  $('scan').querySelector('span').textContent =
    cooldown > 0 ? cooldown + 's' : 'Scan · 300 E'
  $('scan').disabled = cooldown > 0 || s.e < 300
  $('assign').classList.toggle('on', assign)
  squads.forEach((q, i) => {
    squads[i] = q.filter((u) => u.hp > 0)
    $('g' + i).innerHTML =
      i +
      1 +
      (squads[i].length ? '<small>' + squads[i].length + '</small>' : '')
    $('g' + i).classList.toggle(
      'on',
      squads[i].length > 0 &&
        selection.length === squads[i].length &&
        squads[i].every((u) => selection.includes(u)),
    )
  })
  $('coverage').classList.toggle('on', view.coverage)
  $('count').textContent = s.count + '/100'
  document.querySelector('time').textContent = clock()
  selection = selection.filter((u) => game.all.includes(u))
  if (!selection.length) patrolMode = attack = false
  const u = selection[0],
    d = u?.d,
    job = u?.site || u?.queue[0]
  const hash = [
    u?.id,
    selection.length,
    tab,
    place?.i,
    boxMode,
    attack,
    batch,
    patrolMode,
    chain,
    u?.priority,
    u?.fortified,
    u?.linked,u?.funding,s.formation,
    !!u?.hold,
    !!u?.repeat,
    !!u?.site,
    u?.queue.map((v) => v.d.i).join(','),
    s.rate < 0.99, s.oxygenLimited,
  ].join('/')
  if (hash !== lastKey) {
    lastKey = hash
    let title =
      selection.length > 1
        ? selection.length + ' selected'
        : d?.name || 'Command'
    let head = `<div class="bar"><b>${title}</b><small id="healthNow"></small>${d?.b && !u.site && !place ? '<button id="manage">Manage</button>' : ''}${u && !d.b ? `${selection.some((v) => v.d.air) ? '<button id="flight">Flight</button>' : ''}<button id="attack" class="${attack ? 'on' : ''}">Attack move</button><button id="tactics">Tactics</button><button id="patrol" class="${patrolMode ? 'on' : ''}">Patrol</button>` : ''}${u && factory(u) && !u.site ? `<button id="boost">Overdrive</button><button id="hold" class="${u.hold ? 'on' : ''}">${u.hold ? 'Resume' : 'Hold'}</button><button id="batch">×${batch}</button><button id="repeat" class="${u.repeat ? 'on' : ''}">Repeat</button>` : ''}<button id="army">Army</button><button id="forces">Forces</button><button class="${boxMode ? 'on' : ''}" id="box">Box</button><button id="stop">Stop</button><button id="clear">${place ? 'Cancel' : 'Clear'}</button></div>`
    let body = '',
      tail = '',
      list = []
    if (place) {
      body = `<div class="hint"><strong>${place.name}</strong> · ${place.role} · ${place.info}<br>Build within 32 m of a completed building · 2 m grid · ${place.time}s</div>`
      tail =
        '<small>Cost &nbsp; ' +
        place.m +
        ' metal &nbsp; ' +
        place.e +
        ' energy</small>'
    } else if (u?.site) {
      body =
        '<div>Under construction · Nearby engineers speed up work <progress max="1"></progress></div>'
      tail = '<button data-cancel="0">Cancel construction</button>'
    } else if (
      selection.length === 1 &&
      u &&
      (d.gun === 'build' || is(u, 20))
    ) {
      list = book.buildings.filter(v=>v.group===tab).sort((a,b)=>(b.i===BIODOME)-(a.i===BIODOME))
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
              ({ d }, i) =>
                `${i ? `<button data-front="${i}" title="Build ${d.name} first">↑</button>` : ''}<button data-cancel="${i}">${d.name} ×</button>`,
            )
            .join('')
        : '<small>Select unit to train · Shift-click for multiple rally points</small>'
      if (job) body = '<progress max="1"></progress>'
    } else {
      body =
        '<div class="hint">' +
        (u
          ? d.b
            ? d.role +
              ' · ' +
              d.info +
              (u.fortified ? ' · Fortified' : '') +
              (u.linked ? ' · ' + systems[d.f][0] : '') +
              (d.dmg ? ' · ' + priorities[u.priority] : '')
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
                `<button data-type="${v.i}">${thumb(v)}<span>${v.name} ×${selection.filter((a) => a.d === v).length}<i></i></span><small></small></button>`,
            )
            .join('') +
          '</div>' +
          body
      }
      tail =
        (u && !d.b
          ? '<button id="wounded">Damaged</button><button id="retreat">Retreat</button><button id="silent">Hold fire</button>'
          : '') +
        '<button id="hq">Nexus</button>' +
        s.army
          .filter(factory)
          .map((v) => `<button data-find="${v.id}">${v.d.role}</button>`)
          .join('')
    }
    if (u && factory(u) && !u.site)
      tail =
        '<button id="chain" class="' +
        (chain ? 'on' : '') +
        '">Chain rally</button>' +
        tail
    if(job&&!place)tail='<button id="fund">'+(u.funding?'Urgent':'Normal funding')+'</button>'+tail
    if (place) tail = '<button id="previewDesign">3D specs</button>' + tail
    if (list.length)
      body =
        `<div class="choices">${list.map((v, i) => `<button data-item="${i}" title="${v.info || v.role} · ${v.time}s">${thumb(v)}${v.b ? v.role : v.name}<small>${v.b ? v.name : v.role}</small><span>${v.m} M · ${v.e} E${v.o?' · '+v.o+' O₂':''}</span></button>`).join('')}</div>` +
        body
    $('orders').innerHTML =
      head +
      body +
      '<div class="bar queue">' +
      (s.oxygenLimited ? '<strong>Low O₂ · Build a Biodome</strong>' : s.rate < 0.99 ? '<strong>Low resources</strong>' : '') +
      (job ? '<span id="eta"></span>' : '') +
      tail +
      '</div>'
    for (const btn of $('orders').querySelectorAll('[data-front]'))
      btn.onclick = () => {
        game.prioritize(u, +btn.dataset.front)
        lastKey = ''
        hud()
      }
    if ($('manage')) $('manage').onclick = () => manage(u)
    if ($('previewDesign'))
      $('previewDesign').onclick = () => openViewer(place, () => panel.close())
    if ($('chain'))
      $('chain').onclick = () => {
        chain = !chain
        hud()
        notice(chain ? 'Tap successive rally points' : 'Single rally point')
      }
    if ($('boost'))
      $('boost').onclick = () => {
        if (game.overdrive(u)) notice('Overdrive · 15 seconds')
        else
          notice(
            u.hold
              ? 'Resume this factory first'
              : !u.queue.length
                ? 'Queue a unit first'
                : 'Needs 400 energy or recharge',
            true,
          )
        hud()
      }
    if ($('wounded'))
      $('wounded').onclick = () =>
        choose(selection.filter((v) => v.hp < v.d.hp * 0.5))
    if ($('retreat'))
      $('retreat').onclick = () => {
        game.retreat(selection)
        choose(selection)
        notice('Withdrawing to safety')
      }
    if ($('silent'))
      $('silent').onclick = () => {
        const next = !selection.every((v) => v.silent)
        extra(game,'silent',selection,next)
        hud()
        notice(next ? 'Fire suppressed' : 'Weapons active')
      }
    if ($('hold'))
      $('hold').onclick = () => {
        extra(game,'hold',u,!u.hold)
        hud()
      }
    if ($('patrol'))
      $('patrol').onclick = () => {
        patrolMode = !patrolMode
        boxMode = attack = targeting = false
        hud()
        notice(patrolMode ? 'Patrol · choose endpoint' : 'Patrol canceled')
      }
    if ($('batch'))
      $('batch').onclick = () => {
        batch = batch === 1 ? 5 : 1
        hud()
      }
    if ($('repeat'))
      $('repeat').onclick = () => {
        extra(game,'repeat',u,!u.repeat)
        hud()
      }
    if ($('attack'))
      $('attack').onclick = () => {
        patrolMode = targeting = false
        attack = !attack
        hud()
        if (attack) notice('Attack move · choose destination')
        else notice('Attack move canceled')
      }
    $('forces').onclick = () => forceBoard()
    if($('tactics'))$('tactics').onclick=tacticalBoard
    if($('fund'))$('fund').onclick=()=>{game.setFunding(u,!u.funding);hud()}
    if ($('flight'))
      $('flight').onclick = () =>
        flightControl(selection.filter((v) => v.d.air))
    $('army').onclick = () => choose(s.army.filter((v) => !v.d.b && v.d.dmg))
    $('box').onclick = () => {
      boxMode = !boxMode
      place = null
      attack = patrolMode = targeting = false
      hud()
    }
    $('clear').onclick = () => choose(place ? selection : [])
    $('stop').onclick = () => {
      if(selection.length)extra(game,'stop',selection)
      place = null
      attack = patrolMode = targeting = false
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
              targeting = false
              place = v
              pointer = null
            } else {
              const added = game.batch(u, v, batch)
              notice(
                added ? v.name + ' ×' + added + ' queued' : 'Queue full',
                !added,
              )
            }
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
  if ($('boost')) {
    const remain = Math.ceil(u.surgeUntil - game.clock),
      wait = Math.ceil(u.boostReady - game.clock)
    $('boost').textContent =
      remain > 0
        ? 'Boost ' + remain + 's'
        : wait > 0
          ? 'Ready ' + wait + 's'
          : 'Boost · 400 E'
    $('boost').classList.toggle('on', remain > 0)
    $('boost').disabled = wait > 0||s.count>=100
    if(s.count>=100&&wait<=0)$('boost').textContent='Unit cap reached'
  }
  if ($('silent')) {
    const n = selection.filter((v) => v.hp < v.d.hp * 0.5).length
    $('wounded').textContent = 'Damaged ' + n
    $('wounded').disabled = !n
    $('wounded').title = 'Select units below 50% HP'
    $('silent').textContent = selection.every((v) => v.silent)
      ? 'Fire at will'
      : 'Hold fire'
    $('silent').classList.toggle(
      'on',
      selection.every((v) => v.silent),
    )
    for (const btn of $('orders').querySelectorAll('[data-type]')) {
      const units = selection.filter((v) => v.d.i === +btn.dataset.type)
      const pct = Math.ceil(
        (100 * units.reduce((a, v) => a + v.hp / v.d.hp, 0)) / units.length,
      )
      btn.style.setProperty('--fill', pct + '%')
      btn.style.setProperty(
        '--hp',
        pct < 50 ? '#ff8565' : pct < 80 ? '#ffcf68' : '#90e2bc',
      )
      btn.querySelector('small').textContent = pct + '%'
    }
    if (selection.length === 1)
      $('orders').querySelector('.hint').textContent =
        d.role +
        ' · ' +
        u.victories +
        ' kills · Rank ' +
        u.rank +
        ' · +' +
        u.rank * 10 +
        '% damage · ' +
        Math.round(game.reach(u)) +
        ' m reach'+(u.refit?' · '+refits[d.f][0]:'')+(powered(game,u,game.map.crown.type)?' · '+game.map.crown.bonus:'')+(u.orders[0]?.escort?' · Guarding '+u.orders[0].escort.d.name:'')+(u.primedUntil>game.clock?' · Rapid fire '+Math.ceil(u.primedUntil-game.clock)+'s':'')+(u.braced?' · Braced':'')+(u.salvage?' · Salvage sweep':'')+(u.service?' · Field service':'')+(u.fallback?' · Auto-retreat':'')+(inCover(game.map,u)?' · In cover':'')
  }
  if (u && d?.b && !u.site && !factory(u) && !is(u, 20) && !place) {
    const hint = $('orders').querySelector('.hint')
    if (hint && is(u, 7))
      hint.textContent =
        d.role +
        ' · +' +
        (64 + (game.map.vents.find((v) => dist(u, v) < 3)?.output || 0)) +
        ' energy/s' +
        (u.fortified ? ' · Fortified' : '')
  }
  if ($('healthNow'))
    $('healthNow').textContent =
      selection.length === 1 ? Math.ceil(u.hp) + ' / ' + d.hp + ' HP' : ''
  if ($('eta') && job) {
    const speed = (job.speed ?? 1) * (job.rate ?? s.rate ?? 1)
    $('eta').textContent =
      (u.hold
        ? 'On hold'
        : job.p >= 0.99999
          ? 'Exit blocked'
          : !u.site && s.count >= 100
            ? 'Unit cap'
            : speed > 0
              ? Math.ceil(((1 - job.p) * job.d.time) / speed) + 's'
              : 'Stalled') +
      ' · ' +
      Math.floor(job.p * 100) +
      '%'
  }
  const prog = $('orders').querySelector('progress')
  if (prog && job) prog.value = job.p
}
function issueStrike(p, right) {
  if (right) {
    targeting = false
    notice('Strike canceled')
  } else if (game.strike(0, p)) {
    targeting = false
    notice('Strike inbound · 3 seconds')
  } else notice(game.strikeError(0, p), true)
  hud()
}
function tap(x, y, right, shift) {
  const p = view.point(x, y),
    hit = view.pick(game, x, y)
  // The camera can see past the perimeter. Keep movement packets inside
  // the same bounds used by the simulation without relocating buildings.
  const dest = { x: clamp(p.x,0,game.size), z: clamp(p.z,0,game.size) }
  if (targeting) return issueStrike(p, right)
  if (patrolMode) {
    if (!right) game.patrol(selection, dest)
    patrolMode = false
    hud()
    notice(right ? 'Patrol canceled' : 'Patrol started')
    return
  }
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
    if (!game.build(0, place, p)) {
      notice('Construction unavailable',true)
      return
    }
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
    game.order(selection, dest, target, shift || chain, attack)
    if (attack) notice('Attack move confirmed')
    attack = false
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
    pan: e.button === 1 || (e.pointerType === 'touch' && !boxMode && !place),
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
  const p = {
    x: clamp(((e.clientX - r.left) * game.size) / r.width,0,game.size),
    z: clamp(((e.clientY - r.top) * game.size) / r.height,0,game.size),
  }
  if (targeting) return issueStrike(p, e.button === 2)
  if (e.button === 2 || attack || patrolMode) {
    if (patrolMode) game.patrol(selection, p)
    else game.order(selection, p, null, e.shiftKey || chain, attack)
    attack = patrolMode = false
    notice('Map order confirmed')
    hud()
    return
  }
  view.moveto(p.x, p.z)
}
$('map').oncontextmenu = (e) => e.preventDefault()
let mapDragging = false
$('map').onpointerdown = (e) => {
  mapDragging = !targeting && e.button !== 2 && !attack && !patrolMode
  $('map').setPointerCapture(e.pointerId)
  mapMove(e)
}
$('map').onpointermove = (e) => {
  if (mapDragging && e.buttons) mapMove(e)
}
window.onresize = () => view?.resize()
window.onkeydown = (e) => {
  if (!game || panel.open || game.end !== null) return
  keys[e.code] = true
  if (e.code === 'Escape') {
    e.preventDefault()
    if ($('play').classList.contains('enlarged')) $('expand').click()
    else if (place || boxMode || attack || assign || patrolMode || targeting)
      choose(selection)
    else pause()
  }
  if (e.code === 'Space') {
    e.preventDefault()
    home()
  }
  if (!e.repeat && e.code === 'KeyP') $('plan').click()
  if (!e.repeat && e.code === 'KeyM') $('expand').click()
  if (!e.repeat && e.code === 'KeyB') $('facilities').click()
  if(!e.repeat&&e.code==='KeyU')protocolBoard()
  if(!e.repeat&&e.code==='KeyN')reconBoard()
  if(!e.repeat&&e.code==='KeyO')objectiveBoard()
  if (!e.repeat && e.code === 'KeyC') $('coverage').click()
  if (e.code === 'KeyF') $('attack')?.click()
  if (/^Digit[123]$/.test(e.code)) {
    e.preventDefault()
    bindGroup(+e.code.at(-1) - 1, e.ctrlKey || e.metaKey)
  }
  if (!e.repeat && e.code === 'KeyR') forceBoard()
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
    if(game.network)interpolate(game,now)
    else if (!planning) acc += dt
    while (acc >= 0.05) {
      game.tick(0.05)
      acc -= 0.05
    }
    const dx = +!!keys.KeyD - +!!keys.KeyA,
      dz = +!!keys.KeyS - +!!keys.KeyW
    if (dx || dz)
      view.moveto(view.x + dx * view.span * dt, view.z + dz * view.span * dt)
    if (!planning && game.fx.length && now > noise) {
      const blast = game.fx.some((f) => f.kind === 'blast')
      sound(blast ? 105 : 175, blast ? 0.42 : 0.15, blast ? 0.16 : 0.038, 32)
      noise = now + 135
    }
    if (now >= hudTime) {
      hud()
      hudTime = now + 150
    }
    view.render(game, selection, place, pointer, drag, targeting)
  }
  // Multiplayer keeps running while a dashboard is open. Resolve the
  // match immediately so stale controls cannot keep spending resources.
  if (game && game.end !== null && (!panel.open || !panel.classList.contains('results'))) {
    pause()
    panel.classList.add('results')
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
