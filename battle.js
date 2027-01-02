import {initRecon,remember,seesPoint,updatePosts,designate} from './recon.js'
import {jump,refit} from './workshop.js'
import {holder,powered} from './crown.js'
import {reloadPads} from './depots.js'
import {fireProtocol,updateSignals} from './signals.js'
import {inCover} from './tactics.js'
import { segmentDistance, vision } from './flight.js'
import { turn,positions } from './frontier.js'
import { maps,frontiers } from './maps.js'
import { books, oxygen, BIODOME } from './catalog.js'
export const GRID = 2, BUILD_RADIUS = 32
export const size = 180,
  clamp = (x, a = 0, b = size) => Math.min(b, Math.max(a, x))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const maxTargetRadius = Math.max(...books.flatMap(b=>[...b.units,...b.structures].map(d=>d.r)))
const ready = (u) => u.hp > 0 && !u.site
export const factory = (u) => u.d.b && u.d.i < 5
export const is = (u, i) => u.d.b && u.d.i === i
const point = (n,x,z) => ({x:clamp(x,2,n-2),z:clamp(z,2,n-2)})
function nearest(list, u, range, valid) {
  let best = null
  for (const v of list) {
    if (Math.abs(u.x - v.x) > range || Math.abs(u.z - v.z) > range || !valid(v))
      continue
    let d = dist(u, v)
    if (d <= range) {
      range = d
      best = v
    }
  }
  return best
}
function canHit(a, b, height) {
  const g = a.d.gun
  if (g === 'flak') return b.d.air
  if (b.d.air) return ['pulse', 'missile', 'rail', 'plasma'].includes(g)
  if (a.d.air || ['missile', 'mortar'].includes(g)) return true
  const y = height(a.x, a.z) + 2,
    h = height(b.x, b.z) + 1.5
  for (let t = 0.15; t < 1; t += 0.14)
    if (height(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > y + (h - y) * t)
      return false
  return true
}
export class Battle {
  constructor(
    f = 0,
    rival = 1,
    level = 1,
    seed = Math.ceil(Math.random() * 2147483646),
    mapId = 0,
    mode = 'nexus',
    roster = null,
  ) {
    this.seed=seed
    this.map = roster ? frontiers[mapId] : maps[mapId] ?? maps[0]
    this.size=this.map.size
    this.slots=roster?.slots??positions(0,2)
    this.network=!!roster?.network
    initRecon(this)
    this.relays = this.map.relays.map((p) => ({
      ...p,
      owner: null,
      influence: 0,
    }))
    this.stations = this.map.stations.map((p) => ({ ...p, owner: null }))
    this.signals=this.map.signals.map(p=>({...p,owner:null,claim:null,progress:0}))
    this.pads=this.map.pads.map(p=>({...p,team:null}))
    this.mode = mode
    this.alerts = []
    this.caches = this.map.route.caches.map((p) => ({ ...p, taken: false }))
    this.strikes = []
    this.level = level
    this.clock = 0
    this.id = 0
    this.all = []
    this.shots = []
    this.fx = []
    this.scrap = []
    this.outcrops = (this.map.outcrops||[]).map(p=>({...p,hp:120}))
    this.end = null
    this.nextWave = [135, 85, 52][level]
    this.brain = 4
    this.wave = 0
    this.aiStep = 0
    this.teams = (roster?.factions??[f,rival]).map((f,t) => ({
      ai:roster?roster.ai.includes(t):t===1,
      aiStep:0,wave:0,nextWave:this.nextWave+6*Math.max(0,t-1),
      f,
      book: books[f],
      reloads:0, reserve:0,
      charge:100, until:0, uplinks:0, uses:0,
      o: oxygen.start,
      m: 950,
      e: 1450,
      mi: 12,
      ei: 26,
      cap: 2400,
      kills: 0,
      score: 0,
      crates: 0,
      strikeAt: 0,
      trained: 0,
      built: 0,
      salvaged: 0,
      captured: 0,
      intercepted: 0,
      scanAt: 0,
      pulse: null,
    }))
    this.teams.forEach((s, t) => {
      const spawn=(d,x,z)=>{
        const p=this.homePoint(t,x,z)
        return this.add(t,d,p.x,p.z)
      }
      const { core, buildings: b, units: u } = s.book
      s.core = spawn(core, 32, 148)
      spawn(b[0], 44, 146)
      spawn(b[6], 23, 153)
      spawn(b[5], 24, 134)
      spawn(u[0], 32, 139)
      spawn(u[16], 39, 135)
      spawn(u[16], 43, 137)
      spawn(u[7], 47, 139)
      spawn(u[1], 50, 133)
    })
    this.refresh()
  }
  homePoint(t,x,z){
    if(this.size===180)return t?{x:180-x,z:180-z}:{x,z}
    return turn({x:x+16,z:z+164},this.slots[t])
  }
  sees(t,u){
    if(this.size===180)return u.seen
    return u.t===t || !!(u.sight & (1<<t))
  }
  random() {
    this.seed=(this.seed*16807)%2147483647
    return this.seed/2147483647
  }
  setReserve(t,amount) {
    if(![0,300,800,1100].includes(amount))return false
    this.teams[t].reserve=amount
    this.refresh()
    return true
  }
  configureBay(u,priority,fallback){
    if(!this.all.includes(u)||!ready(u)||!factory(u)||![0,1,2].includes(priority))return false
    u.dispatch={priority,fallback:!!fallback}
    return true
  }
  // Estimate finish time at full funding, splitting intervals at each boost expiry.
  finishTime(u,extra=0){
    const s=this.teams[u.t]
    let work=u.queue.reduce((v,j)=>v+j.d.time*(1-j.p),extra)
    const base=(s.f===3?1.2:1)*(s.boost.some(b=>ready(b)&&dist(u,b)<22)?1.35:1)
    let elapsed=0
    for(const end of [u.surgeUntil,s.f===3?s.until:0,Infinity].sort((a,b)=>a-b)){
      const now=this.clock+elapsed
      if(end<=now)continue
      const speed=base*(now<u.surgeUntil?1.5:1)*(s.f===3&&now<s.until?1.4:1)
      if(work<=(end-now)*speed)return elapsed+work/speed
      work-=(end-now)*speed
      elapsed=end-this.clock
    }
  }
  distribute(t,d,count){
    const s=this.teams[t]
    if(!s.book.units.includes(d)||!Number.isInteger(count)||count<1||count>100)return 0
    const bays=this.all.filter(u=>u.t===t&&ready(u)&&factory(u)&&u.d.i===d.line&&!u.hold)
    const work=u=>this.finishTime(u,d.time)
    let accepted=0
    while(accepted<count){
      const bay=bays.filter(u=>u.queue.length<12).sort((a,b)=>work(a)-work(b)||a.id-b.id)[0]
      if(!bay||!this.train(bay,d))break
      accepted++
    }
    return accepted
  }
  add(t, d, x, z) {
    let u = {
      id: ++this.id,
      t,
      d,
      x,
      z,
      hp: d.hp,
      orders: [],
      queue: [],
      cool: 0,
      fortified: false,
      priority: 0,
      victories: 0,
      rank: 0,
      surgeUntil: 0,
      boostReady: 0,
      angle: t ? -Math.PI / 4 : Math.PI * 0.75,
      walk: 0,
      visible: t === 0,
    }
    this.all.push(u)
    return u
  }
  activate(t) { return fireProtocol(this,t) }
  reach(u) {
    return u.d.range+(u.d.range&&u.d.dmg&&powered(this,u,"focus")?3:0)+(u.d.range && this.teams[u.t].until>this.clock && u.d.f===2 ? 4 : 0)
  }
  mobilePolicy(list,action,value) {
    let count=0
    for(const u of list){
      if(!ready(u)||u.d.b)continue
      if(action==='focus'&&[0,1,2].includes(value)&&u.d.dmg)u.priority=value
      else if(action==='fallback'){
        u.fallback=!!value
        u.withdrawing=false
      }else if(action==='service'&&['repair','build'].includes(u.d.gun)){
        u.service=!!value
        u.salvage=false
        u.orders=[]
      }else continue
      count++
    }
    return count
  }
  oxygenSupply(s){
    const count=s.army.filter(u=>ready(u)&&is(u,BIODOME)).length
    s.oi=count*oxygen.output
    s.oCap=oxygen.capacity+count*oxygen.perDome
    s.o=Math.min(s.o,s.oCap)
  }
  refresh() {
    for (let t = 0; t < this.teams.length; t++) {
      const s = this.teams[t]
      s.army = this.all.filter((u) => u.t === t && ready(u))
      for(const u of s.army)u.spectrum=s.f===2&&s.until>this.clock
      this.oxygenSupply(s)
      s.count = s.army.filter((u) => !u.d.b).length
      s.shields = s.army.filter((u) => is(u, 17) || u.d.gun === 'shield')
      s.fields = s.army.filter((u) => u.linked && u.d.f === 1)
      s.boost = s.army.filter((u) => is(u, 18))
      s.cap = 2400 + 2000 * s.army.filter((u) => is(u, 9)).length
      s.owned = this.relays.filter((v) => v.owner === t).length
      s.mi = 11 + 5 * s.owned
      s.ei = 25 + 8 * s.owned
      let room = Math.max(0, s.cap - s.m),
        power = Math.max(0, s.e - Math.max(60,s.reserve))
      for (const u of s.army) {
        if (is(u, 5))
          s.mi += this.map.veins.some((v) => dist(u, v) < 3) ? 16 : 7
        if (is(u, 6)) s.ei += 19
        if (is(u, 7))
          s.ei += 64 + (this.map.vents.find((v) => dist(u, v) < 3)?.output || 0)
        if (is(u, 8)) {
          // Scale to the remaining capacity and preserve a 60-energy reserve.
          const metal = Math.min(16, room, power * 0.8)
          power -= metal * 1.25
          room -= metal
          s.ei -= metal * 1.25
          s.mi += metal
          u.conversion = metal
        }
      }
    }
    for(const u of this.all){
      u.sight=0
      for(let t=0;t<this.teams.length;t++){
        if(t===u.t||this.teams[t].out)continue
        if(this.scanned(t,u)||this.teams[t].army.some(v=>{
          const r=vision(v)+u.d.r
          return (v.x-u.x)**2+(v.z-u.z)**2<=r*r
        }))u.sight|=1<<t
      }
      u.seen=!!(u.sight & (u.t?1:2))
      u.visible=!u.t||u.seen
    }
    remember(this)
  }
  scanned(t, p) {
    const {pulse:a,beacon:b}=this.teams[t]
    return !!(a?.until>this.clock && dist(a,p)<=32 ||
      b?.until>this.clock && dist(b,p)<=b.range ||
      this.posts.some(q=>q.owner===t&&dist(q,p)<=q.range))
  }
  scan(t, p) {
    const s = this.teams[t]
    if (this.end!==null||!p||![p.x,p.z].every(Number.isFinite)||s.e < 300 || s.scanAt > this.clock) return false
    s.e -= 300
    s.scanAt = this.clock + 40
    s.pulse = { ...point(this.size,p.x, p.z), until: this.clock + 12 }
    this.refresh()
    return true
  }
  capture(dt) {
    let changed=false
    for (const r of this.relays) {
      let mask=0
      for(const u of this.all)if(ready(u)&&!u.d.b&&!u.d.air&&dist(r,u)<=8)mask|=1<<u.t
      r.contested=!!(mask&(mask-1))
      const t=r.occupant=!mask||r.contested?null:Math.log2(mask)
      if(t===null)continue
      const old=r.owner
      let amount=Math.abs(r.influence)
      const last=r.claim??(r.influence<0?1:0)
      if(amount&&last!==t){
        amount-=dt/6
        if(amount<=1e-6){r.owner=null;amount=Math.max(0,-amount);r.claim=t}
      }else{r.claim=t;amount=Math.min(1,amount+dt/6)}
      r.influence=amount<1e-6?0:r.claim===0?amount:-amount
      if(amount>.9999&&r.claim===t&&r.owner!==t){
        this.alert(t?'Enemy claimed relay':'Relay secured',r,!!t)
        r.owner=t
        this.teams[t].captured++
      }
      if(old!==r.owner)changed=true
    }
    if(changed)this.refresh()
  }
  alert(label, p, danger = false) {
    const last = this.alerts.find((a) => a.label === label && dist(a, p) < 12)
    if (last && last.until > this.clock + 2) return
    this.alerts.unshift({
      label,
      x: p.x,
      z: p.z,
      danger,
      until: this.clock + 9,
    })
    this.alerts.length = Math.min(4, this.alerts.length)
  }
  // Caches are neutral and cannot be collected under enemy occupation.
  updateStations(dt) {
    for (const p of this.stations) {
      const nearby = this.all.filter(
        (v) => ready(v) && !v.d.b && !v.d.air && dist(p, v) <= 11,
      )
      const side = nearby[0]?.t
      p.contested = nearby.some((v) => v.t !== side)
      p.owner = p.contested || side === undefined ? null : side
      if (p.owner !== null && p.type === 'Repair')
        for (const v of nearby) v.hp = Math.min(v.d.hp, v.hp + 10 * dt)
    }
  }
  benefit(u, type) {
    return (
      !u.d.air &&
      !u.d.b &&
      this.stations.some(
        (p) => p.type === type && p.owner === u.t && dist(u, p) <= 11,
      )
    )
  }
  overdrive(u) {
    const s = this.teams[u.t]
    if (
      !ready(u) ||
      !factory(u) ||
      u.hold ||
      !u.queue.length || s.count>=100 ||
      s.e < 400 ||
      this.clock < u.boostReady
    )
      return false
    s.e -= 400
    u.surgeUntil = this.clock + 15
    u.boostReady = this.clock + 60
    return true
  }

  link(u) {
    if (!u?.d.b || !ready(u) || u.linked || !this.all.includes(u)) return false
    const s = this.teams[u.t]
    if (s.m < 120 || s.e < 250) return false
    s.m -= 120
    s.e -= 250
    u.linked = true
    this.refresh()
    return true
  }
  burn(list,t=0) {
    const wing = [...new Set(list)].filter(
      (u) => u.t === t && u.d.air && ready(u) && !(u.burnReady > this.clock),
    )
    const s = this.teams[t]
    if (!wing.length || s.e < wing.length * 60) return false
    s.e -= wing.length * 60
    for (const u of wing) {
      u.burnUntil = this.clock + 6
      u.burnReady = this.clock + 30
    }
    return true
  }
  escort(list, leader) {
    if (!leader || leader.d.b || !ready(leader)||!this.all.includes(leader)) return false
    const wing = [...new Set(list)].filter(
      (v) => this.all.includes(v) && v !== leader && v.d.air && ready(v) && v.t === leader.t,
    )
    if (!wing.length || leader.orders.some((o) => o.escort)) return false
    wing.forEach((u, i) => {
      u.service=u.salvage=false
      const angle = i * 2.4
      const radius = 4 + Math.sqrt(i) * 1.6
      const dx=Math.sin(angle)*radius,dz=Math.cos(angle)*radius
      u.orders = [
        {
          ...point(this.size,leader.x+dx,leader.z+dz),
          escort: leader,
          dx,dz,
        },
      ]
    })
    return true
  }
  guard(list,leader){
    if(!leader||!ready(leader)||leader.d.air||leader.d.b||!this.all.includes(leader)||
       leader.orders.some(o=>o.escort))return 0
    const escorts=[...new Set(list)].filter(u=>u!==leader&&ready(u)&&!u.d.air&&!u.d.b&&
      u.t===leader.t&&this.all.includes(u))
    escorts.forEach((u,i)=>{
      const ring=Math.floor(i/6),n=Math.min(6,escorts.length-ring*6)
      const angle=(i%6)*Math.PI*2/n+ring*.51
      const radius=leader.d.r+u.d.r+2+ring*3.6
      const dx=Math.cos(angle)*radius,dz=Math.sin(angle)*radius
      u.braced=u.service=u.salvage=false
      u.orders=[{...point(this.size,leader.x+dx,leader.z+dz),escort:leader,dx,dz}]
    })
    return escorts.length
  }
  circuit(list,points){
    if(!Array.isArray(points)||points.length<2||points.length>6||
       !points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&
       Math.min(p.x,p.z,this.size-p.x,this.size-p.z)>=0))return false
    const units=[...new Set(list)].filter(u=>ready(u)&&!u.d.b&&this.all.includes(u))
    if(!units.length)return false
    points.forEach((p,i)=>this.order(units,p,null,i>0,true))
    for(const u of units)for(const o of u.orders)o.loop=true
    return true
  }
  patch(u){
    if(!u||this.end!==null||!this.all.includes(u)||!ready(u)||!u.d.b||
      u.hp>=u.d.hp||u.patchUntil>this.clock)return false
    const s=this.teams[u.t]
    if(s.m<75||s.e<180)return false
    s.m-=75;s.e-=180
    u.patchUntil=this.clock+60
    u.hp=Math.min(u.d.hp,u.hp+Math.ceil(u.d.hp*.22))
    this.effect('salvage',u)
    return true
  }
  fly(list, lane) {
    const wing = list.filter((u) => u.d.air && ready(u))
    if (!wing.length) return
    const path = this.map.sky.lanes[lane]
    const route = dist(wing[0],path[path.length-1])<dist(wing[0],path[0]) ? [...path].reverse() : path
    for (const [i, p] of route.entries()) this.order(wing, p, null, i > 0)
  }
  brace(list,enabled){
    const ground=list.filter(u=>ready(u)&&!u.d.b&&!u.d.air&&u.d.dmg)
    for(const u of ground){u.braced=enabled;if(enabled){u.orders=[];u.vx=u.vz=0}}
    return ground.length
  }
  salvage(list){
    const engineers=list.filter(u=>ready(u)&&u.d.gun==='build'&&!u.d.b)
    for(const u of engineers){u.salvage=true;u.service=false;u.orders=[];u.braced=false}
    return engineers.length
  }
  setFormation(t,formation){
    if(!['Grid','Line','Column'].includes(formation))return false
    this.teams[t].formation=formation;return true
  }
  setFunding(u,priority){
    if(!u||u.hp<=0||!this.all.includes(u)||!(u.site||factory(u)))return false
    u.funding=!!priority;return true
  }
  retreat(list) {
    const runs = new Map()
    for (const u of list) {
      if (u.d.b || !ready(u)) continue
      const s = this.teams[u.t]
      const dest =
        nearest(
          s.army,
          u,
          this.size*1.45,
          (v) => ready(v) && (is(v, 16) || (u.d.air && is(v, 3))),
        ) || nearest(s.army,u,this.size*1.45,v=>v!==u&&ready(v)&&!v.orders.length&&
          !v.salvage&&!v.service&&['repair','build'].includes(v.d.gun)) || s.core
      if (!runs.has(dest)) runs.set(dest, [])
      runs.get(dest).push(u)
    }
    for (const [dest, group] of runs) {
      const offset = dest.d.r + 3
      this.order(group, {
        x: dest.x + (dest.x < this.size/2 ? offset : -offset),
        z: dest.z,
      })
      for (const u of group) u.orders[0].retreat = true
    }
  }
  objectives(dt) {
    updatePosts(this,dt)
    updateSignals(this,dt)
    reloadPads(this,dt)
    this.updateStations(dt)
    this.alerts = this.alerts.filter((a) => a.until > this.clock)
    for (const c of this.caches) {
      if (c.taken) continue
      const teams = this.teams.map((s) =>
        s.army.some((u) => !u.d.b && !u.d.air && ready(u) && dist(c, u) <= 4),
      )
      if (teams.filter(Boolean).length!==1) continue
      const t = teams.indexOf(true),
        s = this.teams[t]
      const metal=Math.min(c.m??180,Math.max(0,s.cap-s.m))
      const energy=Math.min(c.e??320,Math.max(0,s.cap*2-s.e))
      if(!metal&&!energy)continue
      c.m=(c.m??180)-metal
      c.e=(c.e??320)-energy
      s.m+=metal
      s.e+=energy
      if(c.m>0||c.e>0)continue
      c.taken = true
      c.by = t
      s.crates++
      if (!t) {
        this.alert('Supplies collected', c)
        this.effect('salvage', c)
      }
    }
    const t=holder(this)
    if(this.mode==='crown'&&t!==null){
      const s=this.teams[t]
      s.score+=dt
      if(s.score>=60-1e-6){
        s.score=60
        this.end=t
        this.reason='Crown secured'
        return
      }
    }
    if (this.mode === 'control') {
      for (const [t, s] of this.teams.entries()) {
        if(s.out)continue
        if (this.relays.filter((r) => r.owner === t).length > this.relays.length/2) s.score += dt
        if (s.score >= 89.999999) {
          s.score = 90
          this.end = t
          this.reason = 'Relay control'
        }
      }
    }
    for (const q of this.strikes) {
      if (q.at > this.clock || this.teams[q.t].out) continue
      this.fracture(q,10,120)
      this.effect('blast', { ...q, d: { r: 3.6 } }, 1.2)
      for (const u of this.all) {
        const r = dist(u, q)
        if (u.hp <= 0 || u.t === q.t || u.d.air || r > 10) continue
        this.damage(u, q.t, (u.d.b ? 190 : 310) * (1 - (0.55 * r) / 10))
      }
    }
    this.strikes = this.strikes.filter((q) => q.at > this.clock)
  }
  strikeError(t, p) {
    const s = this.teams[t]
    if (this.end !== null || !s || s.out) return 'Battle over'
    if (s.strikeAt > this.clock) return 'Strike recharging'
    if (s.e < 800) return 'Requires 800 energy'
    if (!p || ![p.x,p.z].every(Number.isFinite) || Math.min(p.x, p.z, this.size - p.x, this.size - p.z) < 0)
      return 'Outside battlefield'
    if (
      !this.scanned(t, p) &&
      !s.army.some((u) => ready(u) && dist(p, u) <= vision(u))
    )
      return 'Scout or scan this area first'
    return ''
  }
  strike(t, p) {
    if (this.strikeError(t, p)) return false
    const s = this.teams[t]
    s.e -= 800
    s.strikeAt = this.clock + 65
    this.strikes.push({ t, x: p.x, z: p.z, at: this.clock + 3 })
    if (t) this.alert('Incoming strike', p, true)
    return true
  }
  patrol(list, p) {
    list=list.filter(u=>ready(u)&&!u.d.b)
    this.order(list, p, null, false, true)
    for (const u of list)
      if (!u.d.b) {
        u.orders[0].loop = true
        u.orders.push({ x: u.x, z: u.z, attack: true, loop: true })
      }
  }
  prioritize(u, i) {
    if (!ready(u) || !factory(u) || !Number.isInteger(i) || i <= 0 || i >= u.queue.length) return false
    u.queue.unshift(...u.queue.splice(i, 1))
    return true
  }
  snap(d, p) {
    if (!p || !d.b) return p
    const grid={x:Math.round(p.x/GRID)*GRID,z:Math.round(p.z/GRID)*GRID}
    if (![5,7].includes(d.i)) return grid
    const resources = d.i === 5 ? this.map.veins : this.map.vents
    const free = (v) =>
      !this.all.some(
        (u) => !u.d.air && u.hp > 0 && dist(u, v) < u.d.r + d.r + 0.6,
      )
    return (
      nearest(resources, p, 7, free) ||
      nearest(resources, p, 5, () => true) ||
      grid
    )
  }
  siteError(t, d, p) {
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return 'Outside the battlefield'
    if (Math.min(p.x,p.z,this.size-p.x,this.size-p.z)<0) return 'Outside the battlefield'
    p = this.snap(d,p)
    if (this.outcrops.some(v=>v.hp>0 && dist(v,p)<v.r+d.r+.6)) return 'Clear rock with an engineer'
    if(this.posts.some(g=>dist(p,g)<d.r+g.radius))return 'Keep the watchpost clear'
    if(this.map.gates.some(g=>dist(p,g)<d.r+g.radius))return 'Keep the gate clear'
    if (!p || Math.min(p.x, p.z, this.size - p.x, this.size - p.z) < d.r + 1)
      return 'Outside the battlefield'
    if (d.i !== 5 && this.map.veins.some((v) => dist(v, p) < d.r + 1.5))
      return 'Reserve ore for drills'
    if (d.i !== 7 && this.map.vents.some((v) => dist(v, p) < d.r + 2))
      return 'Reserve vent for fusion'
    if (this.caches.some((c) => !c.taken && dist(c, p) < d.r + 2))
      return 'Collect supplies first'
    if (this.relays.some((v) => dist(v, p) < d.r + 2))
      return 'Keep the relay clear'
    if(this.pads.some(v=>dist(v,p)<d.r+v.radius))return 'Keep the rearm pad clear'
    if(this.signals.some(v=>dist(v,p)<d.r+3))return 'Keep the uplink clear'
    if (this.stations.some((v) => dist(v, p) < d.r + 4))
      return 'Keep the station clear'

    if (this.all.some((u) => u.hp > 0 && !u.d.air && dist(u, p) < u.d.r + d.r + 0.6))
      return 'Site obstructed'
    if (!this.anchor(t,p)) return 'Build within '+BUILD_RADIUS+' m of a building'
    return ''
  }
  anchor(t,p) {
    return nearest(this.all,p,BUILD_RADIUS,u=>u.t===t && u.d.b && ready(u))
  }
  fracture(p,radius,damage) {
    for(const v of this.outcrops){
      if(v.hp<=0 || dist(p,v)>radius+v.r)continue
      v.hp=v.hp<=damage+1e-7?0:v.hp-damage
      if(!v.hp){
        this.effect('blast',{...v,d:{r:v.r*.58}})
        this.scrap.push({x:v.x,z:v.z,m:60,r:1.3,age:0})
      }
    }
  }
  fortify(u) {
    if (
      !u ||
      !u.d.b ||
      u.d.i === 20 ||
      !ready(u) ||
      u.fortified ||
      !this.all.includes(u)
    )
      return false
    const s = this.teams[u.t]
    if (s.m < 100 || s.e < 150) return false
    s.m -= 100
    s.e -= 150
    u.fortified = true
    return true
  }
  recycle(u) {
    if (
      !u ||
      !u.d.b ||
      !ready(u) ||
      u.d.i === 20 ||
      u.queue.length ||
      !this.all.includes(u)
    )
      return false
    const s = this.teams[u.t],
      refund = Math.floor((0.5 * u.d.m * u.hp) / u.d.hp)
    u.hp = 0
    this.all = this.all.filter((v) => v !== u)
    this.refresh()
    s.m = Math.min(s.cap, s.m + refund)
    s.e = Math.min(s.cap * 2, s.e)
    this.effect('salvage', u)
    return true
  }
  cyclePriority(u) {
    if (!ready(u) || !u.d.b || !u.d.dmg) return
    u.priority = (u.priority + 1) % 3
  }
  build(t, d, p) {
    if (!this.teams[t].book.buildings.includes(d) || this.siteError(t, d, p))
      return
    p = this.snap(d, p)
    const u = this.add(t, d, p.x, p.z)
    u.hp = d.hp * 0.1
    u.site = { d, p: 0 }
    return u
  }
  train(u, d) {
    if (
      !ready(u) ||
      !factory(u) ||
      u.d.i !== d.line ||
      u.d.f !== d.f ||
      u.queue.length >= 12
    )
      return false
    u.queue.push({ d, p: 0 })
    return true
  }
  batch(u, d, n = 1) {
    let added = 0
    while (added < n && this.train(u, d)) added++
    return added
  }
  cancel(u, i = 0) {
    if(!u||u.hp<=0||!this.all.includes(u))return
    const job = u.site || u.queue[i]
    if (!job) return
    const s = this.teams[u.t]
    s.m = Math.min(s.cap, s.m + job.p * job.d.m)
    s.e = Math.min(s.cap * 2, s.e + job.p * job.d.e)
    if(job.d.o)s.o=Math.min(s.oCap,s.o+job.p*job.d.o)
    if (u.site) {u.hp=0;this.all = this.all.filter((v) => v !== u)}
    else u.queue.splice(i, 1)
  }
  produce(t, dt) {
    const s = this.teams[t],
      jobs = []
    let m = 0, o = 0,
      e = 0
    for (const u of this.all) {
      if (
        u.t !== t || u.hp<=0 ||
        u.hold ||
        (!u.site && (!u.queue.length || s.count >= 100))
      )
        continue
      const job = u.site || u.queue[0],
        d = job.d
      const helpers = u.site
        ? s.army.filter(
            (v) => ready(v) && v.d.gun === 'build' && dist(v, u) <= 12,
          ).length
        : 0
      const baseSpeed = !u.site
        ? (this.clock < u.surgeUntil ? 1.5 : 1) *
          (s.f === 3 ? 1.2 : 1) *
          (s.boost.some((v) => ready(v) && dist(u, v) < 22) ? 1.35 : 1)
        : 1 + 0.25 * Math.min(2, helpers)
      const boost=baseSpeed*(s.f===3&&s.until>this.clock?1.4:1)
      const amount = Math.min(1 - job.p, (dt * boost) / d.time)
      m += d.m * amount
      e += d.e * amount
      o += (d.o||0) * amount
      job.speed = boost
      jobs.push({ u, job, amount })
    }
    s.m += s.mi * dt
    s.e += s.ei * dt
    s.o += s.oi * dt
    // Fund urgent jobs first. Unused income passes to regular jobs in the same tick.
    let spentM=0,spentE=0,spentO=0
    s.oxygenLimited=false
    for(const urgent of [true,false]){
      const tier=jobs.filter(j=>!!j.u.funding===urgent)
      // Limit only unit work by available oxygen. Construction, especially
      // replacement domes, can proceed even with an empty oxygen tank.
      const need=tier.reduce((sum,j)=>sum+j.amount*(j.job.d.o||0),0)
      const share=need?Math.min(1,s.o/need):1
      if(share<.999999)s.oxygenLimited=true
      let tm=0,te=0
      for(const {job,amount} of tier){
        const work=amount*(job.d.o?share:1)
        tm+=job.d.m*work
        te+=job.d.e*work
      }
      const rate=clamp(Math.min(tm?s.m/tm:1,te?(s.e-s.reserve)/te:1),0,1)
      for(const {job} of tier)job.rate=rate*(job.d.o?share:1)
      const used=need*share*rate
      s.o=Math.max(0,s.o-used)
      s.m=Math.max(0,s.m-tm*rate);s.e=Math.max(0,s.e-te*rate)
      spentM+=tm*rate;spentE+=te*rate;spentO+=used
    }
    s.o=Math.min(s.oCap,s.o)
    s.actualO=s.oi-spentO/dt
    s.netO=s.oi-o/dt
    s.m=Math.min(s.cap,s.m);s.e=Math.min(s.cap*2,s.e)
    s.rate=m?spentM/m:e?spentE/e:1
    s.actualM=s.mi-spentM/dt;s.actualE=s.ei-spentE/dt
    s.dm = s.mi - m / dt
    s.de = s.ei - e / dt
    for (const { u, job, amount } of jobs) {
      const rate=job.rate??1
      job.p += rate * amount
      if (u.site) u.hp = Math.min(u.d.hp,u.hp+u.d.hp * 0.9 * amount * rate)
      if (job.p < 0.999999) continue
      if (u.site) {
        u.site = null
        s.built++
        if(is(u,BIODOME))this.refresh()
        continue
      }
      if (s.count >= 100) continue
      const first=u.deployLoop?.[0]||u.rally
      for (let i = 0; i < 36; i++) {
        let a =
            i * 2.4 +
            (first
              ? Math.atan2(first.x - u.x, first.z - u.z)
              : t
                ? 0
                : Math.PI),
          r = u.d.r + job.d.r + 1 + Math.floor(i / 10) * 2
        const p = point(this.size,u.x + Math.sin(a) * r, u.z + Math.cos(a) * r)
        if (
          this.all.some(
            (v) => v.hp>0 && !!v.d.air === !!job.d.air && dist(v, p) < v.d.r + job.d.r,
          )
        )
          continue
        const v = this.add(t, job.d, p.x, p.z)
        if(u.dispatch){
          if(v.d.dmg)v.priority=u.dispatch.priority
          v.fallback=u.dispatch.fallback
        }
        if (u.deployLoop?.length) v.orders=u.deployLoop.map(o=>({...o}))
        else if (u.rally)
          v.orders.push(
            ...[u.rally, ...(u.waypoints || [])].map((o) => ({ ...o })),
          )
        u.queue.shift()
        if (u.repeat) this.train(u, job.d)
        s.trained++
        s.count++
        break
      }
    }
  }
  order(list, p, target = null, append = false, attack = false) {
    const mobile = list.filter((v) => !v.d.b)
    const spacing = Math.max(3.4, ...mobile.map((v) => v.d.r * 2 + 0.55))
    const axis = Math.atan2(
      p.x - (mobile[0]?.x || 0),
      p.z - (mobile[0]?.z || 0),
    )
    let n = mobile.length,
      w = this.teams[mobile[0]?.t]?.formation==='Column'?Math.max(Math.min(2,n||1),Math.ceil(n/Math.floor(166/spacing))):this.teams[mobile[0]?.t]?.formation==='Line'?Math.min(n||1,Math.floor(150/spacing)):Math.ceil(Math.sqrt(n)),
      i = 0
    // Translate the whole grid inside the map instead of stacking clamped destinations.
    const halfWidth = ((w - 1) * spacing) / 2
    const halfDepth = n ? ((Math.ceil(n / w) - 1) * spacing) / 2 : 0
    const dx =
      Math.abs(Math.cos(axis)) * halfWidth +
      Math.abs(Math.sin(axis)) * halfDepth
    const dz =
      Math.abs(Math.sin(axis)) * halfWidth +
      Math.abs(Math.cos(axis)) * halfDepth
    const cx = clamp(p.x, 2 + dx, this.size-2 - dx),
      cz = clamp(p.z, 2 + dz, this.size-2 - dz)
    for (const u of list) {
      if (factory(u)) {
        u.deployLoop=[]
        const step = { ...point(this.size,p.x, p.z), target, attack }
        if (append && u.rally) (u.waypoints ??= []).push(step)
        else {
          u.rally = step
          u.waypoints = []
        }
        continue
      }
      if (u.d.b) continue
      u.braced=false;u.salvage=false;u.service=false
      const row = Math.floor(i / w),
        cols = Math.min(w, n - row * w)
      const across = ((i % w) - (cols - 1) / 2) * spacing
      const depth = ((Math.ceil(n / w) - 1) / 2 - row) * spacing
      const pos = point(this.size,
        cx + across * Math.cos(axis) + depth * Math.sin(axis),
        cz - across * Math.sin(axis) + depth * Math.cos(axis),
      )
      if (append && u.orders.some((o) => o.loop))
        for (const o of u.orders) o.loop = false
      // Escort orders persist indefinitely. An appended instruction releases the escort.
      if (!append||u.orders[0]?.escort) u.orders = []
      u.orders.push({ ...pos, target, attack })
      i++
    }
  }
  think(){
    for(const [t,s] of this.teams.entries())if(s.ai&&!s.out)this.commandAI(t,s)
  }
  commandAI(t,s){
    const brain=this.size===180?this:s
    const targets=this.teams.filter(v=>v!==s&&!v.out)
      .sort((a,b)=>dist(a.core,s.core)-dist(b.core,s.core))
    if(!targets.length)return
    const core=targets[(brain.wave+t)%targets.length].core
    const foes=targets.flatMap(v=>v.army)
    const slot=this.slots[t]
    const transform=([i,x,z])=>{
      const p=this.homePoint(t,180-x,180-z)
      return [i,p.x,p.z]
    }
    if(this.level>0&&s.e>=1100&&!(s.markAt>this.clock)){
      const target=this.all.filter(v=>v.t!==t&&v.hp>0&&this.sees(t,v)&&
        s.army.some(u=>u.hp>0&&u.d.dmg&&dist(u,v)<=this.reach(u)+v.d.r))
        .sort((a,b)=>b.d.hp-a.d.hp)[0]
      if(target)designate(this,t,target)
    }
    const plan = [
      [10, 139, 46],
      [BIODOME, 166, 47],
      [2, 158, 31],
      [6, 160, 39],
      [1, 142, 21],
      [5, 129, 23],
      [3, 148, 11],
      [BIODOME, 128, 18],
      [7, 166, 24],
      [4, 123, 34],
      [13, 145, 43],
      [16, 150, 36],
      [14, 127, 47],
      [12, 132, 41],
      [17, 140, 34],
      [18, 147, 24],
    ].map(transform)
    // Replace destroyed infrastructure before expanding. Try neighboring foundations if occupied.
    if (s.m > 180) {
      const backlog = [
        ...[[0,136,34],[5,156,46],[6,157,27]].map(transform),
        ...plan.slice(0, brain.aiStep),
      ]
      const missing = backlog.find(
        ([i, x, z]) =>
          !this.all.some(
            (u) => u.t === t && is(u, i) && dist(u, { x, z }) < 11,
          ),
      )
      const slot = missing || plan[brain.aiStep]
      if (slot) {
        const [i, x, z] = slot
        for (let j = 0; j < 13; j++) {
          const radius = j ? 6 + Math.floor(j / 6) * 2 : 0
          if (
            this.build(t, s.book.structures[i], {
              x: x + radius * Math.cos(j * 2.4),
              z: z + radius * Math.sin(j * 2.4),
            })
          )
            break
        }
        if (!missing) brain.aiStep++
      }
    }
    const air = foes.some((u) => u.d.air && this.sees(t,u))
    // Invest from surplus and keep resources available for replacement factories.
    if (s.m > 700 && s.e > 1050) {
      const node = s.army.find(
        (u) => u.d.b && !u.linked && (is(u, 20) || factory(u) || u.d.dmg),
      )
      if (node) this.link(node)
    }
    for (const u of s.army.filter(factory)) {
      if (u.queue.length || s.count >= [12, 38, 65][this.level] || s.m < 75)
        continue
      const choices = [
        [2, 3, 4, 5],
        [0, 1, 3, 4, 5],
        [1, 2, 4, 5, 6],
        [2, 3, 4],
        [0, 1, 2, 4, 5, 6],
      ][u.d.i]
      const k =
        air && [1, 2, 3].includes(u.d.i) && brain.wave % 2 === 0
          ? [0, 2, 3, 1][u.d.i]
          : choices[Math.floor(this.random() * choices.length)]
      this.train(u, s.book.units[7 * u.d.i + k])
    }
    const breach = nearest(foes, s.core, 42, (v) => this.sees(t,v))
    const army = s.army.filter((u) => !u.d.b && u.d.dmg)
    // Refit one high-value unit from surplus. Preserve the recruit opening.
    if(this.level>0&&s.m>900&&s.e>1250&&this.clock>32){
      const candidate=army.filter(u=>!u.refit&&dist(u,s.core)<=24).sort((a,b)=>b.d.m-a.d.m)[0]
      if(candidate)refit(this,candidate)
    }
    // A flanking group takes the short route if possible. Unavailable gates never stall the wave.
    const gate=this.map.gates[slot]
    if(s.raiders?.length){
      const group=army.filter(u=>s.raiders.includes(u.id)&&ready(u))
      if(breach||this.clock>=s.raidDeadline||group.every(u=>dist(u,gate)<=8)){
        if(!breach)jump(this,t,slot,group)
        this.order(group,breach||core,breach||core)
        s.raiders=[]
      }
    }
    if(s.charge>=100 && (breach || this.clock>=brain.nextWave || (s.f===3 && this.clock>35)))this.activate(t)
    if(this.clock>26&&!breach&&army.length>=6&&this.clock<brain.nextWave){
      const post=this.signals[slot]
      if(post.owner!==t && !army.some(u=>u.orders.some(o=>o.link)||(!u.d.air&&dist(u,post)<8))){
        const scout=army.find(u=>!u.d.air&&u.d.speed>=5&&!u.orders.length)
        if(scout){this.order([scout],post);scout.orders[0].link=true}
      }
    }
    if(this.mode==='nexus'&&!breach&&this.level>0&&army.length>=8&&this.clock+20<brain.nextWave){
      const post=this.posts[slot]
      if(post.owner!==t&&!army.some(u=>u.orders.some(o=>o.watch)||(!u.d.air&&dist(u,post)<=7))){
        const scout=army.find(u=>!u.d.air&&u.d.speed>=5&&!u.orders.length&&dist(u,s.core)<30)
        if(scout){this.order([scout],post);scout.orders[0].watch=true}
      }
    }
    // Stage a pair of fast ground escorts on the pad before a Nexus assault.
    const leadTime=brain.nextWave-this.clock
    if(this.mode==='nexus'&&!breach&&leadTime>7&&leadTime<=25&&brain.stagedWave!==brain.wave){
      const pad=this.pads[slot]
      const escorts=army.filter(u=>ready(u)&&!u.d.air&&!u.orders.length&&
        u.d.speed>=5&&dist(u,pad)/u.d.speed+3<leadTime&&
        !this.signals.some(p=>dist(p,u)<=8)).slice(0,2)
      if(escorts.length){
        this.order(escorts,pad)
        brain.stagedWave=brain.wave
      }
    }
    if(this.mode==='crown'&&!breach){
      const center=this.relays[0]
      const mobile=army.filter(u=>ready(u)&&!u.d.air)
      const candidates=mobile.filter(u=>!u.orders.length&&dist(u,center)>7)
        .sort((a,b)=>dist(a,center)-dist(b,center))
      const n=mobile.filter(u=>dist(u,center)<=8).length
      if(candidates.length&&n<5)this.order(candidates.slice(0,5-n),center)
      if(this.clock>=brain.nextWave){
        brain.wave++
        brain.nextWave=this.clock+[87,52,33][this.level]
        this.order(army.filter(u=>dist(u,center)>8).slice(0,8),center)
      }
      return
    }
    if (this.mode === 'control' && !breach) {
      const targets = this.relays
        .filter((r) => r.owner !== t)
        .sort((a, b) => dist(s.core, a) - dist(s.core, b))
      const idle = army.filter((u) => !u.d.air && !u.orders.length)
      for (const r of targets) {
        if (!idle.length) break
        if (army.some((u) => !u.d.air && dist(u, r) < 8)) continue
        this.order(idle.splice(0, 2), r, null, false, true)
      }
    }
    if (breach)
      this.order(
        army.filter((u) => dist(u, s.core) < 48),
        breach,
        breach,
      )
    else if (this.clock >= brain.nextWave) {
      brain.wave++
      brain.nextWave = this.clock + [87, 52, 33][this.level]
      const force = army.slice(0, Math.max(1, army.length - 2))
      const flank =
        this.relays.find((r) => r.owner!==null&&r.owner!==t) || this.relays[brain.wave % this.relays.length]
      const scout = force.find((v) => !v.d.air && v.d.speed > 5)
      if (scout && force.length > 4) {
        force.splice(force.indexOf(scout), 1)
        const loot = this.caches.find((c) => !c.taken && dist(c, s.core) < 87)
        if (loot) this.order([scout], loot)
        this.order([scout], flank, null, !!loot, true)
      }
      if(this.mode==='nexus'&&this.level>0&&force.length>=6&&s.e>=700&&!(s.jumpReady>this.clock)){
        const raiders=force.filter(u=>!u.d.air&&u.d.speed>=5&&dist(u,gate)+dist(this.map.gates[slot^1],core)<dist(u,core)-8).slice(0,3)
        if(raiders.length){
          for(const u of raiders)force.splice(force.indexOf(u),1)
          this.order(raiders,gate)
          s.raiders=raiders.map(u=>u.id)
          s.raidDeadline=this.clock+26
        }
      }
      this.order(force, this.size===360?this.relays.slice().sort((a,b)=>dist(a,s.core)+dist(a,core)-dist(b,s.core)-dist(b,core))[0]:flank,null,false,true)
      this.order(force, core, core, true)
    }
  }
  fire(u, v) {
    const g = u.d.gun
    const time = ['rail', 'pulse', 'shield'].includes(g)
      ? 0.095
      : dist(u, v) / (g === 'mortar' ? 24 : 42) + 0.06
    // Predict the impact point for unguided rounds against moving targets.
    const lead =
      ['shell', 'flak', 'mortar', 'bomb'].includes(g) &&
      v.moved > this.clock - 0.11
        ? time
        : 0
    this.shots.push({
      u,
      v,
      g,
      ox: u.x,
      oz: u.z,
      x: u.x,
      z: u.z,
      tx: clamp(v.x + (v.vx || 0) * lead,0,this.size),
      tz: clamp(v.z + (v.vz || 0) * lead,0,this.size),
      life: time,
      time,
    })
    u.cool = u.d.reload / (u.primedUntil>this.clock ? 1.25 : 1) / (this.benefit(u, 'Arsenal') ? 1.2 : 1) / (u.d.f===1&&this.teams[u.t].until>this.clock?1.35:1)
    u.angle = Math.atan2(v.x - u.x, v.z - u.z)
    this.effect('shot', u, 0.15)
  }
  effect(kind, p, time = 0.6) {
    if (!this.network && p.visible === false) return
    this.fx.push({ kind, x: p.x, z: p.z, life: time, time, r: p.d?.r || 1 })
  }
  hit(q) {
    const area = {
      mortar: 6,
      bomb: 6,
      missile: 4,
      flak: 4,
      plasma: 3,
      shell: 2.5,
    }[q.g]
    if(area && !q.v.d.air)this.fracture(q,area,q.u.d.dmg)
    for (const v of area ? this.all : [q.v]) {
      if (
        v.t === q.u.t ||
        v.hp <= 0 ||
        (v !== q.v && (!area || dist(v, q) > area || !!v.d.air !== !!q.v.d.air))
      )
        continue
      if (
        !['missile', 'pulse', 'rail', 'shield'].includes(q.g) &&
        dist(v, q) > (area || 1) + v.d.r
      )
        continue
      this.damage(
        v,
        q.u.t,
        q.u.d.dmg *
          (1 + q.u.rank * 0.1) *
          (v === q.v ? 1 : 0.72 - (0.48 * dist(v, q)) / area),
      )
      if (v.hp <= 0 && !q.u.d.b && q.u.hp > 0) {
        const u = q.u
        u.victories++
        const rank = Number(u.victories >= 2) + Number(u.victories >= 5)
        if (rank > u.rank) {
          u.rank = rank
          if (!u.t) this.alert(u.d.name + ' • Rank ' + rank, u)
        }
      }
    }
  }
  damage(v, attacker, amount) {
    if (v.hp <= 0 || this.end !== null) return
    const guard = this.teams[v.t].shields.some(
      (a) => ready(a) && dist(a, v) < (a.d.b ? 15 : 9),
    )
    v.hp -=
      amount *
      (v.marked>this.clock?1.2:1) *
      (v.refit&&v.d.f===0?.88:1) *
      (v.d.f===0&&this.teams[v.t].until>this.clock?.75:1) *
      (powered(this,v,"guard")?.85:1)*(v.fortified ? 0.75 : 1) * (v.braced?.8:1)*(inCover(this.map,v)?.85:1)*
      (v.linked && v.d.f === 0 && v.hp <= v.d.hp * 0.5 ? 0.8 : 1) *
      (guard ? 0.7 : 1) *
      (this.benefit(v, 'Bastion') ? 0.8 : 1)
    v.hurt = this.clock
    if (!v.t && v.d.b)
      this.alert(
        is(v, 20) ? 'Nexus under attack' : 'Structure under fire',
        v,
        true,
      )
    if (v.hp <= 0) {
      this.effect('blast', v, 1.1)
      this.teams[attacker].kills++
      if(is(v,BIODOME)&&!v.site)this.refresh()
      if(is(v,9)&&!v.site){
        this.refresh()
        const s=this.teams[v.t]
        s.m=Math.min(s.m,s.cap)
        s.e=Math.min(s.e,2*s.cap)
      }
      if (is(v, 20)) {
        this.eliminate(v.t)
      } else
        this.scrap.push({
          x: v.x,
          z: v.z,
          m: Math.round(v.d.m * 0.28 * (v.site?.p??1)),
          r: v.d.r,
          age: 0,
        })
    } else this.effect('hit', v, 0.3)
  }
  eliminate(t){
    const team=this.teams[t]
    if(!team||team.out||this.end!==null)return
    team.out=true
    for(const u of this.all)if(u.t===t)u.hp=0
    for(const r of this.relays)if(r.owner===t||r.claim===t){r.owner=null;r.claim=null;r.influence=0}
    for(const p of [...this.posts,...this.signals])if(p.owner===t){p.owner=p.claim=null;p.progress=0}
    this.strikes=this.strikes.filter(q=>q.t!==t)
    this.shots=this.shots.filter(q=>q.u.t!==t)
    this.alert('Nexus destroyed',team.core,true)
    this.refresh()
    const alive=this.teams.filter(v=>!v.out)
    if(alive.length===1||(!t&&!this.network)){
      this.end=this.teams.indexOf(alive[0])
      this.reason='Nexus destroyed'
    }
  }
  updateShots(dt) {
    // Resolve missiles in time-to-impact order without moving other weapon slots.
    if (!this.shots.length) return
    const incoming = this.shots
      .filter((q) => q.g === 'missile')
      .sort((a, b) => b.life - a.life)
    for (const shot of this.shots) {
      const q = shot.g === 'missile' ? incoming.pop() : shot
      if(this.teams[q.u.t].out)continue
      q.life -= dt
      if (['missile', 'rail', 'pulse', 'shield'].includes(q.g)) {
        q.tx = q.v.x
        q.tz = q.v.z
      }
      const t = 1 - Math.max(q.life, 0) / q.time
      const prev = { x: q.x, z: q.z }
      q.x = q.ox + (q.tx - q.ox) * t
      q.z = q.oz + (q.tz - q.oz) * t
      if (q.g === 'missile') {
        // Use the nearest battery, keeping distant coverage free for other salvos.
        let a=null,best=Infinity
        for(const v of this.teams[q.v.t].army){
          if(!ready(v)||v.d.gun!=='intercept'||v.cool>0||v.jammed>this.clock)continue
          const d=segmentDistance(v,prev,q)
          if(d<=this.reach(v)&&d<best){a=v;best=d}
        }
        if (a) {
          this.teams[a.t].intercepted++
          a.cool = 0.8
          q.life = 0
          this.effect('intercept', q)
          continue
        }
      }
      if (q.life <= 0) this.hit(q)
    }
    this.shots = this.shots.filter((q) => q.life > 0)
  }
  act(u, dt) {
    const d = u.d,
      s = this.teams[u.t]
    u.cool -= dt
    if(u.refit&&s.f===3&&this.clock-(u.hurt??-Infinity)>=6)u.hp=Math.min(d.hp,u.hp+3*dt)
    if(powered(this,u,"mend"))u.hp=Math.min(d.hp,u.hp+8*dt)
    if (s.f===3&&s.until>this.clock)u.hp=Math.min(d.hp,u.hp+.01*d.hp*dt)
    if (u.fallback && !d.b) {
      if(u.hp/d.hp>.65)u.withdrawing=false
      if(!u.withdrawing && u.hp/d.hp<=.30){
        u.withdrawing=true
        this.retreat([u])
        if(u.t===0)this.alert(d.name+' falling back',u)
      }
    }
    // Reset stale movement samples each tick when no displacement occurs.
    if(u.moved<this.clock-dt-.00001 || !u.orders.length){u.vx=u.vz=0;u.moved=-Infinity}
    if (is(u, 20) && d.f === 3 && this.clock - (u.hurt ?? 0) >= 10)
      u.hp = Math.min(d.hp, u.hp + 3 * dt)
    if (u.linked && d.f === 3 && this.clock - (u.hurt ?? 0) >= 6)
      u.hp = Math.min(d.hp, u.hp + 6 * dt)
    if (is(u, 3)) {
      let budget=(s.f===2?15:12)*dt
      u.repairing=null
      const injured=s.army.filter(v=>v.d.air&&ready(v)&&v.hp<v.d.hp&&dist(u,v)<=11)
      injured.sort((a,b)=>a.hp/a.d.hp-b.hp/b.d.hp)
      for(const v of injured){
        if(budget<=0)break
        const amount=Math.min(v.d.hp-v.hp,budget)
        u.repairing??=v
        v.hp=Math.min(v.d.hp,v.hp+amount)
        budget-=amount
      }
    }
    if (is(u, 16) || ['repair', 'build'].includes(d.gun)) {
      const radius = is(u, 16) ? 17 : 12
      let remaining = (s.f === 2 ? 1.25 : 1) * (is(u, 16) ? 24 : 14) * dt
      u.repairing = null
      while (remaining > 1e-7) {
        let a = null
        for (const v of s.army) {
          if (v === u || !ready(v) || v.hp >= v.d.hp || dist(u, v) > radius)
            continue
          const score = (v) => v.hp / v.d.hp - (d.air && v.d.air ? 1 : 0)
          if (!a || score(v) < score(a)) a = v
        }
        if (!a) break
        const healed = Math.min(remaining, a.d.hp - a.hp)
        a.hp = Math.min(a.d.hp, a.hp + healed)
        remaining -= healed
        u.repairing = a
      }
      if (d.gun === 'build' && !u.silent) this.fracture(u,5,24*dt)
      if (d.gun === 'build')
        for (const w of this.scrap)
          if (w.m && dist(w, u) < 9) {
            const amount = Math.min(w.m, Math.floor(s.cap - s.m))
            if (amount <= 0) continue
            s.salvaged += amount
            s.m += amount
            w.m -= amount
            this.effect('salvage', w)
          }
    }
    if(u.service){
      // Dispatch uses the same air-first triage as the repair beam.
      const urgency=v=>v.hp/v.d.hp-(d.air&&v.d.air?1:0)
      let patient=null
      for(const v of s.army)if(v!==u&&ready(v)&&v.hp<v.d.hp&&dist(u,v)<=55&&
        (!patient||urgency(v)<urgency(patient)))patient=v
      u.orders=patient&&dist(u,patient)>10?[{x:patient.x,z:patient.z,service:true}]:[]
    }
    if(u.salvage){
      const wreck=nearest(this.scrap,u,75,w=>w.m>0&&s.cap-s.m>=1&&seesPoint(this,u.t,w))
      u.orders=wreck&&dist(u,wreck)>=8?[{x:wreck.x,z:wreck.z,sweep:true}]:[]
    }
    let o = u.orders[0],
      p = o?.target
    while (p && p.hp <= 0) {
      u.orders.shift()
      o = u.orders[0]
      p = o?.target
    }
    if(p&&this.sees(u.t,p)){o.x=p.x;o.z=p.z}
    if (o?.escort) {
      const leader = o.escort
      if (!ready(leader)) {
        u.orders.shift()
        return
      }
      Object.assign(o, point(this.size,leader.x + o.dx, leader.z + o.dz))
    }
    if (d.dmg && !(u.jammed>this.clock) && !u.silent && !o?.retreat) {
      const range=this.reach(u)
      const valid = (v) =>
        v.t !== u.t && v.hp > 0 && this.sees(u.t,v) && canHit(u, v, this.map.height)
      let v = p && valid(p) && dist(u, p) <= range + p.d.r ? p : null
      if (!v && u.priority) {
        for (const other of this.all) {
          if (dist(u, other) > range + other.d.r || !valid(other)) continue
          const score = (q) => (u.priority === 1 ? q.d.hp : -q.hp / q.d.hp)
          if (!v || score(other) > score(v)) v = other
        }
      }
      if (!v)
        v = nearest(
          this.all,
          u,
          range + maxTargetRadius,
          (a) => valid(a) && dist(u, a) <= range + a.d.r,
        )
      if (v) {
        if (u.cool <= 0) this.fire(u, v)
        // Keep closing on the commanded target while firing opportunistically.
        if (!o || (p ? v === p : o.attack || s.ai)) return
      }
    }
    if (!o || !d.speed || u.braced){u.vx=u.vz=0;u.moved=-Infinity;return}
    const dest = p && this.sees(u.t,p) ? p : o
    if (dist(u, dest) < (p && dest === p ? p.d.r + u.d.r + 0.3 : 1.1)) {
      u.vx=u.vz=0;u.moved=-Infinity
      if (o.escort) return
      const done = u.orders.shift()
      if (done?.loop) u.orders.push(done)
      return
    }
    const x = u.x,
      z = u.z
    const speed =
      (u.refit&&s.f===1?1.16:1) *
      (s.f===1&&s.until>this.clock?1.22:1) *
      (powered(this,u,"drive")?1.2:1) *
      (u.burnUntil > this.clock ? 1.6 : 1) *
      (d.air && this.map.sky.contains(u) ? 1.35 : 1) *
      (s.fields.some((v) => ready(v) && dist(u, v) <= 12) ? 1.18 : 1)
    move(u, dest, this.all, dt * speed, this.map.height, this.map.route,this.size,this.outcrops)
    u.vx = (u.x - x) / dt
    u.vz = (u.z - z) / dt
    u.moved = this.clock
  }
  tick(dt) {
    if (this.end !== null) return
    const expiring=this.teams.some(s=>(s.until>this.clock&&s.until<=this.clock+dt)||
      (s.pulse?.until>this.clock&&s.pulse.until<=this.clock+dt))
    this.clock += dt
    if(expiring)this.refresh()
    this.capture(dt)
    this.objectives(dt)
    if (this.end !== null) return
    this.sense = (this.sense || 0) - dt
    if (this.sense <= 0) {
      this.refresh()
      this.sense = 0.18
    }
    for(const [t,s] of this.teams.entries())if(!s.out)this.produce(t,dt)
    if (this.clock >= this.brain) {
      this.brain = this.clock + [18, 8, 4][this.level]
      this.think()
    }
    for (const u of this.all) if (ready(u)) {const x=u.x,z=u.z;this.act(u,dt);if(u.x===x&&u.z===z){u.vx=u.vz=0;u.moved=-Infinity}}
    this.updateShots(dt)
    this.all = this.all.filter((v) => v.hp > 0)
    this.fx = this.fx.filter((f) => (f.life -= dt) > 0)
    this.scrap = this.scrap.filter((w) => w.m && (w.age += dt) < 120)
  }
}
// Sweep alternative headings around foundations, then separate moving hulls.
function move(u, p, list, dt, height, route,n,rocks) {
  let a = Math.atan2(p.x - u.x, p.z - u.z)
  const air = u.d.air
  const grade = air
    ? 0
    : height(u.x + Math.sin(a), u.z + Math.cos(a)) - height(u.x, u.z)
  const speed = Math.min(
    dist(u,p),
    u.d.speed *
      dt *
      (!air && route.offset(u.x, u.z) < 3.4 ? 1.28 : 1) *
      clamp(1 - grade * 0.72, 0.5, 1.12),
  )
  const near = air
    ? []
    : list.filter((v) => v.hp>0&&v.d.b && dist(u, v) < v.d.r + u.d.r + speed + 1)
  if(!air)for(const rock of rocks){
    const contact=rock.r+u.d.r
    if(rock.hp<=0||Math.abs(rock.x-u.x)>contact+speed+1||dist(u,rock)>contact+speed+1)continue
    near.push({x:rock.x,z:rock.z,d:rock})
  }
  for (let i = 0; i <= 16; i++) {
    const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.28
    const next = point(n,u.x + Math.sin(b) * speed, u.z + Math.cos(b) * speed)
    if (
      near.some(
        (v) => dist(next, v) < v.d.r + u.d.r && dist(next, v) < dist(u, v),
      )
    )
      continue
    let x = next.x,
      z = next.z
    for (const v of list) {
      if (
        v === u || v.hp<=0 ||
        v.d.b ||
        !!air !== !!v.d.air ||
        Math.abs(v.x - x) > 5 ||
        Math.abs(v.z - z) > 5
      )
        continue
      const r = Math.hypot(v.x - x, v.z - z) || 0.01,
        k = Math.max(0, (v.d.r + u.d.r) * 0.94 - r) / r
      x += (x - v.x) * k * 0.55
      z += (z - v.z) * k * 0.55
    }
    // Hull separation must not push a second unit into a seam.
    if(near.some(v=>!v.d.b && Math.hypot(x-v.x,z-v.z)<Math.min(v.d.r+u.d.r,dist(u,v)))){
      x=next.x
      z=next.z
    }
    u.x = clamp(x, 1, n-1)
    u.z = clamp(z, 1, n-1)
    u.angle = b
    u.walk += speed
    break
  }
}
