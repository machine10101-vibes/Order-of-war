import {daylight} from './daylight.js'
import {colors as teamColor} from './frontier.js'
import {seesPoint,sensors,tracks,paintPosts} from './recon.js'
import {paintGates} from "./gates.js"
import {holder,paintCrown} from './crown.js'
import {paintPads} from './depots.js'
import {paintSignals} from './signals.js'
import {paintCover,inCover} from './tactics.js'
import { vision, drawLanes } from './flight.js'
import { Field } from './field.js'
import { paintCaches } from './routes.js'
import * as T from './assets/three.js'
import { model } from './models.js'
import { clamp, is, dist, GRID } from './battle.js'
import { factions } from './catalog.js'
const tilt = 0.768,
  side = Math.sqrt(1 - tilt * tilt),
  tau = Math.PI * 2
const $ = (id) => document.getElementById(id)
const c = $('overlay').getContext('2d'),
  map = $('map').getContext('2d')
import { Landscape } from './landscape.js'
import { maps, chart, paintStations, paintHeat, benefits } from './maps.js'
const gold = '#ffce56',
  blue = '#7eecff',
  red = '#ff634f'
function ring(ctx, x, y, r, color, width = 1, fill = false) {
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * tilt, 0, 0, tau)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
  if (fill) {
    ctx.fillStyle = color + '22'
    ctx.fill()
  }
}
function line(a, b, color, w = 1) {
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
function glow(x, y, r, col) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, '#fffddd')
  g.addColorStop(0.21, col)
  g.addColorStop(1, col + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export class View {
  constructor(pref, mapId = 0) {
    this.pref = pref
    this.scene = new T.Scene()
    this.field = new Field(this.scene)
    this.camera = new T.OrthographicCamera(-50, 50, 30, -30, 0.5, 900)
    const renderer = (this.renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    }))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    $('world').replaceChildren(renderer.domElement)
    this.scene.background = new T.Color(0x161719)
    const sun = (this.sun = new T.DirectionalLight(0xffebce, 3.24))
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, {
      left: -59,
      right: 59,
      top: 59,
      bottom: -59,
      near: 1,
      far: 310,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.045
    sun.shadow.bias = -0.00022
    this.scene.add(
      sun,
      sun.target,
      this.skyLight = new T.HemisphereLight(),
    )
    const tex = (this.tex = new T.TextureLoader().load('./assets/ground.webp'))
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    this.land = new Landscape(this.scene, tex)
    this.rim = new T.DirectionalLight(0xb4ddff, 1.04)
    this.rim.position.set(36, 17, -48)
    this.scene.add(this.rim)
    this.fog = document.createElement('canvas')
    this.fog.width = this.fog.height = 540
    this.models = new Map()
    this.reset(mapId)
  }
  reset(mapId = this.map ?? 0) {
    const terrain=typeof mapId==='number'?maps[mapId]:mapId
    if(this.map!==terrain){
      this.map=terrain
      this.fog.width=this.fog.height=terrain.size*3
      this.land.set(this.map)
      this.sun.color.set(this.map.palette[3])
      this.rim.color.set(this.map.palette[4])
      const [x,z,direct,sky,bounce,fill,rim]=daylight[terrain.id]
      this.sun.intensity=direct
      this.skyLight.color.set(sky)
      this.skyLight.groundColor.set(bounce)
      this.skyLight.intensity=fill
      this.rim.intensity=rim
      this.rim.position.set(-x*.45,19,z*.69)
    }
    for (const m of this.models.values()) this.scene.remove(m)
    this.models.clear()
    this.x = 36
    this.z = 143
    this.span = innerWidth > innerHeight ? 48 : 66
    this.resize()
  }
  resize() {
    const w = (this.w = innerWidth),
      h = (this.h = innerHeight),
      r = Math.min(
        devicePixelRatio,
        this.pref.quality,
        Math.sqrt(4800000 / (w * h)),
      )
    this.renderer.setPixelRatio(r)
    this.renderer.setSize(w, h, false)
    this.renderer.shadowMap.enabled = this.pref.quality > 1
    $('overlay').width = w * r
    $('overlay').height = h * r
    c.setTransform(r, 0, 0, r, 0, 0)
    this.moveto(this.x, this.z)
  }
  moveto(x, z) {
    this.x = clamp(x,0,this.map.size)
    this.z = clamp(z,0,this.map.size)
    const w = this.w,
      h = this.h,
      cam = this.camera,
      s = (this.s = Math.min(h / this.span, w / Math.min(46, this.span * 0.86)))
    cam.left = -w / (2 * s)
    cam.right = -cam.left
    cam.top = h / (2 * s)
    cam.bottom = -cam.top
    cam.position.set(this.x, 360 * tilt, this.z + 360 * side)
    cam.lookAt(this.x, 0, this.z)
    cam.updateProjectionMatrix()
    const [sunX,sunZ]=daylight[this.map.id]
    this.sun.position.set(this.x+sunX,84,this.z+sunZ)
    this.sun.target.position.set(this.x, 0, this.z)
  }
  zoom(r) {
    this.span = clamp(this.span * r, 19, this.map.size*.86)
    this.moveto(this.x, this.z)
  }
  project(p, y = 0) {
    return [
      this.w / 2 + (p.x - this.x) * this.s,
      this.h / 2 +
        ((p.z - this.z) * tilt - (this.map.height(p.x, p.z) + y) * side) *
          this.s,
    ]
  }
  point(x, y) {
    const X = this.x + (x - this.w / 2) / this.s,
      Z = this.z + (y - this.h / 2) / this.s / tilt
    let z = Z
    for (let i = 0; i < 4; i++) z = Z + (this.map.height(X, z) * side) / tilt
    return { x: X, z }
  }
  pick(game, x, y) {
    let best = 1,
      id
    for (const u of game.all) {
      if (!u.visible) continue
      const [a, b] = this.project(u, u.d.air ? 4 : u.d.r * 0.84)
      const q = Math.hypot(x - a, y - b) / Math.max(15, u.d.r * this.s * 1.33)
      if (q < best) {
        id = u
        best = q
      }
    }
    return id
  }
  buildGrid(game, focus) {
    // A local patch follows the actual height field. Grid intersections are
    // legal snap coordinates. Fade out the edges instead of outlining a box.
    const step=GRID
    const x=Math.round(focus.x/step)*step,z=Math.round(focus.z/step)*step
    const [cx,cy]=this.project({x,z}),radius=this.s*step*10
    c.save()
    const ink=c.createRadialGradient(cx,cy,0,cx,cy,radius)
    ink.addColorStop(0,'#cbf8ff99')
    ink.addColorStop(.64,'#b9efff4f')
    ink.addColorStop(1,'#a0dbe500')
    c.strokeStyle=ink
    c.lineWidth=1
    c.beginPath()
    for(const axis of [0,1])for(let i=-12;i<=12;i++){
      let start=true
      for(let j=-12;j<=12;j++){
        const a=x+(axis?i:j)*step,b=z+(axis?j:i)*step
        if(a<0||b<0||a>game.size||b>game.size)continue
        const v=this.project({x:a,z:b})
        if(start)c.moveTo(...v)
        else c.lineTo(...v)
        start=false
      }
    }
    c.stroke()
    c.restore()
  }
  render(game, selection, place, pointer, drag, targeting = false) {
    const { s, w, h } = this
    const { veins } = this.map
    const pulse = game.teams[0].pulse
    const active = pulse?.until > game.clock
    for (const [u, m] of this.models)
      if (u.hp <= 0 || !game.all.includes(u)) {
        this.scene.remove(m)
        this.models.delete(u)
      }
    for (const u of game.all) {
      const d = u.d
      let m = this.models.get(u)
      if (!u.visible) {
        if (m) m.visible = false
        continue
      }
      // Swap only the buffers on zoom. Keep the same object and joint transforms.
      const close=this.pref.quality>1 && s*d.r>(d.b?(m?.fine?33:41):(m?.fine?17:21))
      if(m && m.fine!==close){
        const next=model(d,close,this.map.biome)
        m.children.forEach((part,j)=>part.geometry=next.children[j].geometry)
        m.fine=close
      }
      if (!m) {
        m = model(d,close,this.map.biome)
        m.fine=close
        this.models.set(u, m)
        this.scene.add(m)
      }
      m.visible = true
      const y =
        this.map.height(u.x, u.z) +
        (d.air ? 4 + Math.sin(game.clock * 3 + u.id) * 0.18 : 0)
      m.position.set(u.x, y, u.z)
      m.scale.set(d.r, d.r * (u.site ? Math.max(0.04, u.site.p) : 1), d.r)
      const heading = Math.atan2(u.vx || 0, u.vz || 0)
      m.rotation.y = d.b ? 0 : u.angle
      if (d.air) {
        const delta = u.angle - (m.lastAngle ?? u.angle)
        m.rotation.z =
          m.rotation.z * 0.82 +
          Math.max(-0.13, Math.min(0.13, Math.sin(delta) * 0.44))
        m.rotation.x = game.clock - u.moved < 0.11 ? 0.085 : 0
        m.lastAngle = u.angle
      }
      const moving = game.clock - u.moved < 0.11
      if (!d.b && !d.air) {
        m.rotation.order = 'YXZ'
        m.rotation.z =
          (this.map.height(
            u.x + 0.7 * Math.cos(u.angle),
            u.z - 0.7 * Math.sin(u.angle),
          ) -
            y) *
          0.55
        m.rotation.x =
          (y -
            this.map.height(
              u.x + 0.7 * Math.sin(u.angle),
              u.z + 0.7 * Math.cos(u.angle),
            )) *
          0.55
      }
      for (const j of m.children) {
        if (j.name === 'tracks') j.rotation.y = moving ? heading - u.angle : 0
        if (j.name === 'turret') j.rotation.y = u.angle
        if (j.name === 'hull' && !d.b) {
          const recoil = Math.max(0, u.cool - d.reload + 0.18)
          j.position.z = -recoil * 0.65
          j.position.y =
            moving && d.line === 2 ? Math.abs(Math.sin(u.walk * 1.94)) * 0.1 : 0
          j.rotation.y =
            moving && d.line === 2 ? 0.08 * Math.sin(u.walk * 1.94) : 0
        }
        if (j.name === 'spin') j.rotation.y = game.clock * 1.5
        if (j.name === 'left' || j.name === 'right') {
          let t = Math.sin(u.walk * 1.94) * (j.name === 'left' ? 1 : -1)
          j.position.z = t * 0.32
          j.position.y = Math.max(0, t) * 0.21
        }
      }
    }
    // One cached translucent blueprint. Its geometry is shared with the finished model.
    if (this.ghost) this.ghost.visible = false
    const cursor=place && (pointer?this.point(...pointer):{x:this.x,z:this.z})
    const site=place && game.snap(place,cursor)
    const error=place && game.siteError(0,place,cursor)
    if (place && pointer) {
      if (this.ghost?.asset !== place) {
        if (this.ghost) this.scene.remove(this.ghost)
        this.previewMaterial ??= new T.MeshStandardMaterial({
          transparent: true,
          depthWrite: true,
          opacity: 0.66,
          roughness: 0.5,
          flatShading: true,
        })
        const g = (this.ghost = model(place,true,this.map.biome))
        g.asset = place
        g.scale.setScalar(place.r)
        for (const child of g.children) {
          child.material = this.previewMaterial
          child.castShadow = false
        }
        this.scene.add(g)
      }
      const p = site
      this.previewMaterial.color.set(
        error ? 0xff4c47 : 0x59ffd1,
      )
      this.ghost.position.set(p.x, this.map.height(p.x, p.z) + 0.05, p.z)
      this.ghost.visible = true
    }
    this.land.updateField(game)
    this.land.pylons.visible=this.land.pad.visible=this.coverage || game.mode!=='nexus'
    this.land.landmarks.visible=!this.land.pad.visible
    this.field.update(game, !!this.coverage)
    this.land.detailAt(s*this.renderer.getPixelRatio())
    this.land.floor.material.userData.phase.value=game.clock
    this.renderer.render(this.scene, this.camera)
    c.clearRect(0, 0, w, h)
    const fog = this.fog.getContext('2d')
    fog.setTransform(3, 0, 0, 3, 0, 0)
    fog.fillStyle = '#090e15'
    fog.fillRect(0, 0, this.map.size, this.map.size)
    fog.globalCompositeOperation = 'destination-out'
    const sources=sensors(game,0)
    for (const u of [...game.teams[0].army,...sources.map(p=>({...p,d:{vision:p.range}}))]) {
      const r = vision(u),
        g = fog.createRadialGradient(u.x, u.z, r * 0.74, u.x, u.z, r)
      g.addColorStop(0, 'black')
      g.addColorStop(1, 'transparent')
      fog.fillStyle = g
      fog.fillRect(u.x - r, u.z - r, r * 2, r * 2)
    }
    fog.globalCompositeOperation = 'source-over'
    const left = w / 2 - this.x * s,
      top = h / 2 - this.z * s * tilt
    c.globalAlpha = 0.66
    const fw=s*this.map.size,fh=fw*tilt
    // Continue the fog across the scenery skirt to avoid a bright square rim.
    c.fillStyle='#090e15'
    c.beginPath()
    c.rect(0,0,w,h)
    c.rect(left,top,fw,fh)
    c.fill('evenodd')
    c.drawImage(this.fog,left,top,fw,fh)
    c.globalAlpha = 1
    if(place)this.buildGrid(game,site)
    const intel=this.coverage && !place
    if (active) {
      const a = this.project(pulse)
      ring(c, ...a, s * 32, blue, 1.5, true)
      ring(c, ...a, s * 32 * ((game.clock % 2) / 2), '#7eecff88', 2)
      c.fillStyle = blue
      c.textAlign = 'center'
      c.font = '16px Raj'
      c.fillText(
        'SCAN  ' + Math.ceil(pulse.until - game.clock) + ' s',
        a[0],
        a[1] - s * 23,
      )
    }
    const memory=tracks(game).filter(t=>!t.unit)
    c.save()
    c.textAlign='center'
    c.font='bold 13px Raj'
    if(intel)for(const p of memory){
      const [x,y]=this.project(p)
      c.strokeStyle='#ffbb82'
      c.setLineDash([4,3]);c.strokeRect(x-8,y-8,16,16);c.setLineDash([])
      c.fillStyle='#ffdfb0'
      c.fillText('? '+Math.ceil(game.clock-p.time)+'s',x,y-12)
    }
    const beacon=game.teams[0].beacon
    if(intel||beacon)for(const p of [...(intel?game.posts:[]),...(beacon?[beacon]:[])]){
      const [x,y]=this.project(p)
      const color=p.contested?'#f48763':p.owner===0?gold:p.owner!=null?teamColor[p.owner]:'#61ffe7'
      if(this.coverage&&(p.owner===0||p===beacon))ring(c,x,y,p.range*s,color,1.3,true)
      ring(c,x,y,(p===beacon?12:7)*s,color,1.4)
      if(this.span>83&&!this.coverage)continue
      const status=p===beacon?'PROBE  '+Math.ceil(p.until-game.clock)+'s':p.name.toUpperCase()+' / '+
        (p.contested?'BLOCKED':p.owner!==null?(p.claim===null?Math.ceil(p.until-game.clock)+'s':'ONLINE'):p.progress?Math.floor(p.progress*25)+'%':p.range+' m')
      const w=c.measureText(status).width+14
      c.fillStyle='#09141ee0';c.fillRect(x-w/2,y+7*s,w,19)
      c.fillStyle=color;c.fillText(status,x,y+7*s+14)
    }
    c.restore()
    const showSky = intel
    if (showSky) {
      c.save()
      c.lineCap = 'round'
      c.lineJoin = 'round'
      for (const path of game.map.sky.lanes) {
        c.beginPath()
        for (const p of path) c.lineTo(...this.project(p, 4))
        c.strokeStyle = '#78eaff14'
        c.lineWidth = 10 * s
        c.stroke()
        c.setLineDash([10, 12])
        c.strokeStyle = '#88efff9a'
        c.lineWidth = 1.5
        c.stroke()
        c.setLineDash([])
      }
      c.restore()
    }
    if(intel)for(const p of game.map.gates){
      const [x,y]=this.project(p)
      const wait=Math.ceil((game.teams[0].jumpReady||0)-game.clock)
      c.save()
      ring(c,x,y,8*s,wait>0?'#a8adbc':'#92caff',1.6,true)
      if(this.span<85||this.coverage){
        const label=p.name.toUpperCase()+'  /  '+('ABCD'[p.i])+(wait>0?'  ·  '+wait+'s':'')
        c.font='bold 13px Raj'
        c.textAlign='center'
        const width=c.measureText(label).width+18
        c.fillStyle='#0c182bee';c.fillRect(x-width/2,y-8*s-20,width,19)
        c.fillStyle='#c1e8ff';c.fillText(label,x,y-8*s-6)
      }
      c.restore()
    }
    if(intel)for(const p of game.pads){
      const [x,y]=this.project(p)
      const col=p.contested?'#ffac68':p.team===0?gold:p.team!=null?teamColor[p.team]:'#68ffea'
      c.save()
      ring(c,x,y,p.radius*s,col,1.45,true)
      if(this.span<90||this.coverage){
        c.font='bold 13px Raj'
        c.textAlign='center'
        const label=p.contested?'CONTESTED':p.loading?'REARM '+Math.floor(100*p.loading)+'%':'REARM'
        const w=c.measureText(label).width+14
        c.fillStyle='#07141cee'
        c.fillRect(x-w/2,y-6*s-18,w,18)
        c.fillStyle=col
        c.fillText(label,x,y-6*s-5)
      }
      c.restore()
    }
    if(intel)for(const p of game.signals){
      const [x,y]=this.project(p)
      const col=p.contested?'#ffa475':p.owner===0?gold:p.owner!=null?teamColor[p.owner]:'#ffa1f0'
      ring(c,x,y,p.radius*s,col,1.65,true)
      c.save()
      c.fillStyle=col
      c.textAlign='center'
      c.font='bold 13px Raj'
      const state=p.contested?'CONTESTED':p.owner===0?'LINKED':p.owner!=null?'HOSTILE':p.progress?Math.floor(p.progress*25)+'%':'UPLINK'
      c.fillText(state,x,y-7*s-5)
      c.restore()
    }
    if(intel)for(const p of game.map.cover){
      const [x,y]=this.project(p)
      c.setLineDash([5,4]);ring(c,x,y,p.radius*s,'#83eaa5',1.4,true);c.setLineDash([])
      if(this.span<65||this.coverage){c.fillStyle='#b7f9ce';c.font='bold 13px Raj';c.textAlign='center';c.fillText('COVER · −15%',x,y-p.radius*s*.77-5)}
    }
    if(intel || place?.i===7)for (const p of game.map.vents) {
      if (game.all.some((u) => u.visible && is(u, 7) && dist(p, u) < 3))
        continue
      const [x, y] = this.project(p)
      ring(c, x, y, 3.1 * s, '#ff9c4c', 1.4, true)
      glow(x, y, 1.82 * s, '#fb6024')
      c.save()
      for (let j = 0; j < 14; j++) {
        const t = (game.clock * 0.48 + j / 14) % 1
        c.globalAlpha = 0.32 * (1 - t)
        c.fillStyle = j % 4 ? '#fde2be' : '#ff8538'
        c.beginPath()
        c.arc(
          x + s * (Math.sin(j * 3.4) * 0.72 + t * t),
          y - s * (0.31 + t * 5),
          s * (0.3 + t * 0.68),
          0,
          tau,
        )
        c.fill()
      }
      c.restore()
      if (
        this.span < 100 &&
        !(place?.i === 7 && pointer && dist(this.point(...pointer), p) < 9)
      ) {
        c.textAlign = 'center'
        c.font = 'bold 13px Raj'
        c.fillStyle = '#241712ed'
        c.fillRect(x - 49, y - s * 4.3 - 20, 98, 19)
        c.fillStyle = '#ffc581'
        c.fillText('VENT  +' + p.output + ' E/s', x, y - s * 4.3 - 6)
      }
    }
    if (intel) {
      for (const u of game.teams[0].army) {
        if (!u.d.b) continue
        const range =
          game.reach(u) || { 3: 11, 15: vision(u), 16: 17, 17: 15, 18: 22 }[u.d.i]
        if (!range) continue
        const color = is(u, 13) ? '#b997ff' : u.d.dmg ? '#ffb547' : '#5cdbf7'
        c.setLineDash([8, 5])
        ring(c, ...this.project(u), s * range, color, 1.6, true)
        c.setLineDash([])
      }
    }
    if(intel)for (const p of game.stations) {
      const [x, y] = this.project(p)
      const col = p.contested
        ? '#ff9955'
        : p.owner == null
          ? '#d9a5ff'
          : teamColor[p.owner]
      c.setLineDash([7, 5])
      ring(c, x, y, s * 11, col, 1.6, true)
      c.setLineDash([])
      c.textAlign = 'center'
      c.font = 'bold 13px Raj'
      const tag = p.contested
        ? 'CONTESTED'
        : p.owner == null
          ? p.type.toUpperCase()
          : p.owner
            ? 'HOSTILE • ' + p.type.toUpperCase()
            : benefits[p.type]
      const w = c.measureText(tag).width + 16
      c.fillStyle = '#100f19ee'
      c.fillRect(x - w / 2, y - s * 4 - 23, w, 19)
      c.fillStyle = col
      c.fillText(tag, x, y - s * 4 - 9)
    }
    if(intel)for (const r of game.relays) {
      const col = r.owner === null ? '#f5f9ff' : teamColor[r.owner]
      const [x, y] = this.project(r)
      if(r===game.relays[0]){
        const p=game.map.crown
        c.save()
        c.setLineDash([9,6])
        ring(c,x,y,p.radius*s,holder(game)===null?p.color:col,1.65,holder(game)!==null)
        c.restore()
      }
      ring(c, x, y, 8 * s, col, 1.4, true)
      c.beginPath()
      c.ellipse(
        x,
        y,
        8 * s,
        0.768 * 8 * s,
        0,
        -Math.PI / 2,
        -Math.PI / 2 + Math.abs(r.influence) * tau,
      )
      c.strokeStyle = r.influence > 0 ? gold : red
      c.lineWidth = 4
      c.stroke()
      const crown=r===game.relays[0]
      const status=r.contested?'CONTESTED':r.owner===null?(r.influence?Math.floor(Math.abs(r.influence)*100)+'%':'NEUTRAL'):r.owner?'HOSTILE':'HELD'
      const tag=(crown?game.map.crown.name.toUpperCase():'RELAY')+'  /  '+status
      c.font='bold 13px Raj'
      c.textAlign='center'
      const labelW=c.measureText(tag).width+15,labelY=y-(crown?7.7:4.4)*s-9
      c.fillStyle='#10161dea'
      c.fillRect(x-labelW/2,labelY-14,labelW,20)
      c.fillStyle=r.contested?'#ff976e':col
      c.fillText(tag,x,labelY)
      if(crown&&holder(game)!==null&&this.span<95){
        c.fillStyle='#0b151ee6'
        c.fillRect(x-74,y+6.6*s,148,18)
        c.fillStyle=game.map.crown.color
        c.fillText(game.map.crown.bonus,x,y+6.6*s+13)
      }
    }
    if(intel || place?.i===5)for (const p of veins) {
      if (game.all.some((u) => u.visible && is(u, 5) && dist(u, p) < 3))
        continue
      const [x, y] = this.project(p)
      ring(c, x, y, s * 1.55, blue, 1, true)
      for (let i = 0; i < 7; i++)
        glow(
          x + Math.sin(i * 8) * s * 0.85,
          y + Math.cos(i * 3) * s * 0.5,
          s * 0.43,
          '#31caef',
        )
    }
    if(intel)for (const crate of game.caches) {
      if (crate.taken) continue
      const [x, y] = this.project(crate)
      ring(c, x, y, 4 * s, '#75ffad', 1.5, true)
      if (this.span < 110) {
        c.fillStyle = '#0a1919e6'
        c.fillRect(x - 35, y - 3 * s - 19, 70, 18)
        c.fillStyle = '#91ffc1'
        c.font = '13px Raj'
        c.textAlign = 'center'
        c.fillText(crate.m==null?'SUPPLY':Math.ceil(crate.m)+'M '+Math.ceil(crate.e)+'E', x, y - 3 * s - 6)
      }
    }
    for(const v of game.outcrops){
      if(!v.hp||(!intel && v.hp===120)||!seesPoint(game,0,v))continue
      const [x,y]=this.project(v,v.r+1)
      c.fillStyle='#131c21'
      c.fillRect(x-19,y,38,4)
      c.fillStyle='#d3b384'
      c.fillRect(x-18,y+1,36*v.hp/120,2)
      if(intel){c.textAlign='center';c.font='bold 13px Raj';c.fillText('ROCK · 60 M',x,y-4)}
    }
    for (const p of game.scrap) {
      if (
        !seesPoint(game,0,p)
      )
        continue
      const [x, y] = this.project(p)
      if (p.age < 15)
        for (let i = 0; i < 6; i++) {
          const f = (p.age * 0.45 + i / 6) % 1,
            r = (0.27 + 0.66 * f) * s * p.r
          const px = x + (f * 0.85 + Math.sin(i) * 0.3) * r,
            py = y - s * p.r * (0.7 + 1.8 * f)
          const g = c.createRadialGradient(px, py, 0, px, py, r)
          g.addColorStop(0, '#242120c9')
          g.addColorStop(1, '#38353200')
          c.globalAlpha = (1 - f) * (1 - p.age / 15)
          c.fillStyle = g
          c.fillRect(px - r, py - r, r * 2, r * 2)
        }
      c.globalAlpha = 1
      if (this.span < 45) {
        c.font = '13px Raj'
        c.fillStyle = '#14191ce6'
        c.fillRect(x - 27, y + 10, 54, 18)
        c.fillStyle = gold
        c.textAlign = 'center'
        c.fillText('+' + p.m + ' M', x, y + 23)
      }
    }
    for (const u of game.all) {
      if (!u.visible) continue
      const d = u.d
      if (u.repairing?.hp > 0 && u.repairing.visible) {
        const a = this.project(u, d.air ? 4 : d.r * 1.4),
          b = this.project(u.repairing, u.repairing.d.air ? 4 : u.repairing.d.r)
        line(a, b, '#58ffb847', 6)
        line(a, b, '#94ffe2', 1.6)
        for (let j = 0; j < 3; j++) {
          const t = (game.clock * 1.1 + j / 3) % 1
          glow(
            a[0] + t * (b[0] - a[0]),
            a[1] + t * (b[1] - a[1]),
            s * 0.24,
            '#51ffc3',
          )
        }
      }
      if ((intel || selection.includes(u)) && (is(u, 17) || d.gun === 'shield') && !u.site) {
        const [x, y] = this.project(u),
          r = (d.b ? 15 : 9) * s
        ring(c, x, y, r, '#7dcaff', 1.4, true)
        c.strokeStyle = '#99deff73'
        c.lineWidth = 1
        for (let j = -1; j < 2; j++) {
          c.beginPath()
          c.ellipse(
            x,
            y,
            r * (1 - Math.abs(j) * 0.28),
            r * 0.84,
            j * 0.78,
            Math.PI,
            2 * Math.PI,
          )
          c.stroke()
        }
        for (let j = 0; j < 6; j++) {
          const a = game.clock * 0.42 + (j * tau) / 6
          glow(x + Math.cos(a) * r, y + Math.sin(a) * r * tilt, s * 0.31, blue)
        }
      }
      if (d.air) {
        for (const side of [-1, 1]) {
          const boost = u.burnUntil > game.clock,
            length = game.clock - u.moved < 0.11 ? (boost ? 3.4 : 1.4) : 0.49
          const tail = (r) =>
            this.project(
              {
                x:
                  u.x +
                  d.r *
                    (side * 0.62 * Math.cos(u.angle) - r * Math.sin(u.angle)),
                z:
                  u.z -
                  d.r *
                    (side * 0.62 * Math.sin(u.angle) + r * Math.cos(u.angle)),
              },
              4 + Math.sin(game.clock * 3 + u.id) * 0.18,
            )
          line(
            tail(1.38),
            tail(1.38 + length),
            boost ? '#ffad52' : '#88eaff96',
            Math.max(2, s * 0.14),
          )
          glow(...tail(1.46), s * 0.44, blue)
        }
      }
    }
    for (const q of game.strikes) {
      const [x, y] = this.project(q),
        t = q.at - game.clock
      ring(c, x, y, 10 * s, red, 2, true)
      ring(c, x, y, Math.max(0.1, t / 3) * 10 * s, red, 1.4)
      c.textAlign = 'center'
      c.font = 'bold 16px Raj'
      c.fillStyle = '#270e0a'
      c.fillRect(x - 67, y - 26, 134, 24)
      c.fillStyle = '#ffafa0'
      c.fillText('IMPACT   ' + t.toFixed(1) + ' s', x, y - 9)
      if (t < 0.42) {
        line([x, y], [x, 0], '#ff7846a6', s * 1.45)
        line([x, y], [x, 0], '#fff4c3', s * 0.52)
        glow(x, y, s * 4, red)
      }
    }
    for (const u of game.all) {
      if (!u.visible) continue
      const d = u.d,
        [x, y] = this.project(u, d.air ? 4 : 0),
        sel = selection.includes(u),
        col = teamColor[u.t]
      const r = d.r * s
      if(u.marked>game.clock||u.jammed>game.clock){
        c.save()
        c.strokeStyle=u.marked>game.clock?'#ff704d':'#6cffff'
        c.lineWidth=2
        c.strokeRect(x-r-4,y-r-4,2*r+8,2*r+8)
        c.textAlign='center';c.font='bold 13px Raj'
        c.fillStyle='#041018';c.fillRect(x-42,y-r-38,84,18)
        c.fillStyle=c.strokeStyle
        c.fillText((u.marked>game.clock?'LOCK '+Math.ceil(u.marked-game.clock)+'s ':'')+(u.jammed>game.clock?'EMP':''),x,y-r-24)
        c.restore()
      }
      if (sel) {
        ring(c, x, y, r * 1.48, col, 2)
        if (d.range && selection.length === 1 && (intel || !d.b))
          ring(c, x, y, s * game.reach(u), '#ffe5a345')
        let start = [x, y]
        for (const o of u.deployLoop?.length ? u.deployLoop : u.rally
          ? [u.rally, ...(u.waypoints || [])]
          : u.orders) {
          const end = this.project(o.target?.visible ? o.target : o)
          c.setLineDash([6, 6])
          line(
            start,
            end,
            o.retreat
              ? '#84ffae'
              : o.loop
                ? '#77f7ef'
                : o.attack
                  ? '#ff8155'
                  : '#ffec92b0',
            2,
          )
          c.setLineDash([])
          ring(c, ...end, o.attack ? 9 : 5, o.attack ? '#ff8155' : gold, 2)
          start = end
        }
      }
      const Y = y - r * (d.b ? 1.8 : 2.2) - 5
      if (u.linked && (sel || intel)) {
        c.save()
        c.setLineDash([s * 0.4, s * 0.18])
        ring(c, x, y, r * 1.28, factions[d.f].color, 2)
        c.restore()
        if (sel || this.coverage) {
          if (d.f === 1) ring(c, x, y, s * 12, '#ff9367', 1.7)
          if (d.f === 2) ring(c, x, y, s * vision(u), blue, 1.7)
        }
      }
      if((sel||intel) && (u.braced||inCover(game.map,u))){
       ring(c,x,y,r*1.3,'#98f5b2',2)
       if(u.braced){c.fillStyle='#98f5b2';c.fillRect(x-r*.6,Y-7,r*1.2,3)}
      }
      if (u.fortified && (sel || intel)) {
        ring(c, x, y, r * 1.6, '#67ffdc', 2)
        c.fillStyle = '#62ecc9'
        c.fillRect(x - 10, Y - 9, 20, 4)
      }
      if (
        u.primedUntil>game.clock || u.rank ||
        u.silent ||
        u.surgeUntil > game.clock ||
        (sel &&
          selection.length === 1 &&
          (u.burnUntil > game.clock || u.orders[0]?.escort))
      ) {
        c.font = 'bold 13px Raj'
        c.textAlign = 'center'
        const badge = [
          u.burnUntil > game.clock
            ? 'BOOST'
            : sel && u.orders[0]?.escort
              ? 'ESCORT'
              : '',
          u.primedUntil>game.clock?'RAPID '+Math.ceil(u.primedUntil-game.clock)+'s':'',
          u.rank ? 'R' + u.rank : '',
          u.silent ? (w < 650 || this.span > 40 ? 'II' : 'HOLD FIRE') : '',
          u.surgeUntil > game.clock ? 'OVERDRIVE' : '',
        ]
          .filter(Boolean)
          .join('  ')
        const width = c.measureText(badge).width + 12
        c.fillStyle = '#0b111bea'
        c.fillRect(x - width / 2, Y - 21, width, 18)
        c.fillStyle = gold
        c.fillText(badge, x, Y - 7)
      }
      if (u.t || sel || this.pref.health || game.clock - u.hurt < 4 || u.site) {
        const width = clamp(r * 1.9, 21, 92)
        c.fillStyle = '#0b0c0e'
        c.fillRect(x - width / 2 - 1, Y - 1, width + 2, 6)
        c.fillStyle = u.site ? blue : u.t ? teamColor[u.t] : '#91d76c'
        c.fillRect(x - width / 2, Y, width * (u.site?.p ?? u.hp / d.hp), 4)
      }
      if (intel && (is(u, 20) || is(u, 0)) && this.span < 77) {
        c.font = '14px Raj'
        c.textAlign = 'center'
        const labelY = y + r * 1.22 + 10
        c.fillStyle = '#101317de'
        c.fillRect(x - 50, labelY - 14, 100, 20)
        c.fillStyle = col
        c.fillText(is(u, 20) ? 'NEXUS' : 'ASSEMBLY BAY', x, labelY)
      }
      if (u.site) {
        const a = this.project(u, d.r * u.site.p * 2.4)
        ring(c, ...a, r * 1.22, blue, 1.5, true)
      }
    }
    if (targeting && pointer) {
      const p = this.point(...pointer)
      ring(
        c,
        ...pointer,
        s * 10,
        game.strikeError(0, p) ? '#aaaaaa' : red,
        2,
        true,
      )
    }
    if (place && pointer) {
      const p=site,err=error
      const anchor=game.anchor(0,p)
      if(anchor && !err)line(this.project(anchor),this.project(p),'#7dffca9c',1.5)
      const spot = this.project(p)
      ring(c, ...spot, place.r * s, err ? red : '#68ff9d', 3, true)
      const label =
        err ||
        (place.i === 5
          ? veins.includes(p)
            ? 'ORE LOCK  +16 M/s'
            : '+7 M/s'
          : place.i === 7 && game.map.vents.includes(p)
            ? 'HEAT LOCK  +' + (64 + p.output) + ' E/s'
            : 'SITE CLEAR · '+Math.ceil(dist(anchor,p))+' m')
      c.font = '15px Raj'
      c.textAlign = 'center'
      c.fillStyle = '#101519ef'
      const width=c.measureText(label).width+18
      c.fillRect(spot[0] - width/2, spot[1] - place.r * s - 29, width, 22)
      c.fillStyle = err ? red : blue
      c.fillText(label, spot[0], spot[1] - place.r * s - 13)
      if (place.range) ring(c, ...spot, place.range * s, '#fff7')
    }
    for (const q of game.shots) {
      if (!q.u.visible && !q.v.visible) continue
      const t = 1 - q.life / q.time,
        arc = ['missile', 'mortar'].includes(q.g)
          ? Math.sin(t * Math.PI) * 6
          : 0
      const a = this.project(q.u, q.u.d.air ? 4 : q.u.d.r * 1.3)
      const b = this.project(
        q,
        arc + (q.u.d.air ? 4 : 1.3) * (1 - t) + (q.v.d.air ? 4 : 1.3) * t,
      )
      let col = factions[q.u.d.f].color
      if (q.time < 0.15) {
        c.shadowColor = col
        c.shadowBlur = 12
        line(a, b, col, 5)
        c.shadowBlur = 0
        line(a, b, 'white', 1)
      } else
        line(
          [b[0] + (a[0] - b[0]) * 0.14, b[1] + (a[1] - b[1]) * 0.14],
          b,
          '#ffe6ab99',
          2,
        )
      if (q.g === 'missile' || q.g === 'mortar') {
        for (let i = 1; i < 11; i++) {
          const f = Math.max(0, t - i * 0.018),
            pos = { x: q.ox + (q.tx - q.ox) * f, z: q.oz + (q.tz - q.oz) * f }
          const [x, y] = this.project(
            pos,
            Math.sin(f * Math.PI) * 6 +
              (q.u.d.air ? 4 : 1.3) * (1 - f) +
              (q.v.d.air ? 4 : 1.3) * f,
          )
          c.globalAlpha = (11 - i) * 0.043
          c.beginPath()
          c.arc(x, y, s * (0.12 + 0.023 * i), 0, tau)
          c.fillStyle = '#eee4dc'
          c.fill()
        }
        c.globalAlpha = 1
      }
      glow(...b, s * 0.7, col)
    }
    for (const f of game.fx) {
      const [x, y] = this.project(f),
        t = 1 - f.life / f.time,
        R = s * f.r * (f.kind === 'blast' ? 3 : 0.9)
      c.globalAlpha = 1 - t
      if (f.kind === 'blast' || f.kind === 'intercept') {
        ring(c, x, y, R * (0.4 + 1.6 * t), '#ffdc97', Math.max(1, 5 * (1 - t)))
        for (let i = 0; i < 24; i++) {
          const a = i * 2.4,
            r = R * t * (2 + Math.sin(i * 37))
          line(
            [x + r * Math.cos(a), y + r * Math.sin(a) - R * t],
            [x + r * 1.23 * Math.cos(a), y + r * 1.23 * Math.sin(a) - R * t],
            '#ffbd5c',
            2,
          )
          if (i % 3 === 0) {
            const px = x + Math.cos(a) * R * 0.66,
              py = y - R * t * 1.7 + Math.sin(a) * R * 0.54
            const smoke = c.createRadialGradient(px, py, 0, px, py, R * 0.88)
            smoke.addColorStop(0, '#282630')
            smoke.addColorStop(1, '#39303300')
            c.fillStyle = smoke
            c.fillRect(px - R, py - R, R * 2, R * 2)
          }
        }
      }
      if (f.kind === 'blast')
        for (let j = 0; j < 16; j++)
          glow(
            x + Math.cos(j * 7) * t * R,
            y + Math.sin(j * 7) * t * R - t * s,
            R * 0.35,
            '#ff691c',
          )
      glow(
        x,
        y,
        R * (0.4 + t),
        ['salvage', 'intercept'].includes(f.kind) ? blue : '#ff8a25',
      )
      c.globalAlpha = 1
    }
    if (drag?.box) {
      const { x, y, X, Y } = drag
      c.fillStyle = '#ffca4222'
      c.fillRect(x, y, X - x, Y - y)
      c.strokeStyle = gold
      c.strokeRect(x, y, X - x, Y - y)
    }
    map.setTransform(720 / this.map.size, 0, 0, 720 / this.map.size, 0, 0)
    map.drawImage(chart(this.map), 0, 0, this.map.size, this.map.size)
    map.globalAlpha = 0.63
    map.drawImage(this.fog, 0, 0, this.map.size, this.map.size)
    map.globalAlpha = 1
    for(const [i,slot] of game.slots.entries()){
      const p=this.map.starts[slot]
      if(game.teams[i].out)continue
      map.lineWidth=2.5
      map.strokeStyle=teamColor[i]
      map.strokeRect(p.x-8,p.z-8,16,16)
    }
    for (const u of [...veins, ...game.all]) {
      if (u.visible === false) continue
      const r = u.d?.b ? 2.5 : 1.6
      map.fillStyle = !u.d ? blue : teamColor[u.t]
      map.fillRect(u.x - r, u.z - r, r * 2, r * 2)
    }
    for (const r of game.relays) {
      map.save()
      map.translate(r.x, r.z)
      map.rotate(Math.PI / 4)
      map.lineWidth = 1.6
      map.strokeStyle = r.owner === null ? 'white' : teamColor[r.owner]
      map.strokeRect(-3, -3, 6, 6)
      map.restore()
    }
    if (active) {
      map.beginPath()
      map.arc(pulse.x, pulse.z, 32, 0, tau)
      map.strokeStyle = blue
      map.stroke()
    }
    paintCaches(map, game.caches)
    if (showSky) drawLanes(map, game.map.sky)
    paintStations(map, game.stations)
    paintHeat(map, game.map.vents)
    paintCover(map,game.map.cover)
    paintSignals(map,game.signals)
    paintPads(map,game.pads)
    paintCrown(map,game.map.crown)
    paintGates(map,game.map.gates)
    paintPosts(map,game.posts)
    map.save()
    if(game.teams[0].beacon)paintPosts(map,[game.teams[0].beacon])
    map.strokeStyle='#ffbf78';map.lineWidth=1
    for(const p of memory)map.strokeRect(p.x-2,p.z-2,4,4)
    map.restore()
    for (const q of game.strikes) {
      map.beginPath()
      map.arc(q.x, q.z, 10, 0, tau)
      map.strokeStyle = red
      map.lineWidth = 1.5
      map.stroke()
    }
    for (const p of game.alerts) {
      map.beginPath()
      map.arc(p.x, p.z, 4 + (game.clock % 1) * 6, 0, tau)
      map.strokeStyle = p.danger ? red : gold
      map.stroke()
    }
    map.strokeStyle = 'white'
    map.strokeRect(-left / s, -top / s / tilt, w / s, h / s / tilt)
  }
}
