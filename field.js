import {colors} from './frontier.js'
import {seesPoint} from './recon.js'
import {drawRecon} from './arrays.js'
import {drawGates} from "./gates.js"
import {tower} from './crown.js'
import * as T from './assets/three.js'
import { dist } from './battle.js'

// Reuse instance buffers for roadside markers, supply pods and salvage.
export class Field {
  constructor(scene) {
    const layer = (shape, n, bright = false) => {
      const mat = bright
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({
            roughness: 0.68,
            metalness: 0.28,
            flatShading: true,
          })
      const mesh = new T.InstancedMesh(shape, mat, n)
      mesh.count = 0
      mesh.castShadow = mesh.receiveShadow = !bright
      mesh.frustumCulled = false
      scene.add(mesh)
      return mesh
    }
    this.blocks = layer(new T.BoxGeometry(), 4608)
    // Local box coordinates keep the edge bevel aligned with articulated
    // components on gates, stations, sensors and moving gantries.
    this.blocks.material.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 panelUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n panelUV=position;')
      s.fragmentShader='varying vec3 panelUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 margin=.5-abs(panelUV);
        float d=min(max(margin.x,margin.y),min(max(margin.x,margin.z),max(margin.z,margin.y)));
        float bevel=1.-smoothstep(.011,.045,d);
        float gasket=1.-smoothstep(.008,.026,abs(d-.08));
        float fade=1.-smoothstep(.05,.18,fwidth(d));
        diffuseColor.rgb=diffuseColor.rgb*(1.-.41*gasket*fade)+vec3(.105,.124,.145)*bevel*fade;
      `)
    }
    this.light = layer(new T.BoxGeometry(), 3000, true)
    this.debris = layer(new T.DodecahedronGeometry(), 1800)
    this.marks = layer(new T.CylinderGeometry(0.84, 1, 0.04, 17), 520)
    this.o = new T.Object3D()
    this.col = new T.Color()
  }
  part(mesh, col, x, y, z, w, h, d, a = 0, b = 0) {
    if (mesh.count >= mesh.instanceMatrix.count) return
    const o = this.o
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(0, a, b)
    o.updateMatrix()
    mesh.setMatrixAt(mesh.count, o.matrix)
    mesh.setColorAt(mesh.count++, this.col.set(col))
  }
  set(m) {
    const points=m.size===360?[]:m.route.points
    this.blocks.count = this.light.count = 0
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        len = dist(a, b),
        dx = (b.x - a.x) / len,
        dz = (b.z - a.z) / len
      for (let j = 3; j < len; j += 6) {
        const cx = a.x + dx * j,
          cz = a.z + dz * j
        for (const side of [-1, 1]) {
          const x = cx + dz * 3.6 * side,
            z = cz - dx * 3.6 * side,
            h = m.height(x, z)
          const theta = Math.atan2(dx, dz)
          this.part(
            this.blocks,
            0x35363c,
            x,
            h + 0.05,
            z,
            0.33,
            0.64,
            1.43,
            theta,
          )
          this.part(
            this.light,
            0xffcb6c,
            x,
            h + 0.39,
            z,
            0.18,
            0.058,
            0.78,
            theta,
          )
        }
      }
    }
    // Only place guide lights on the outside of a junction, never in the lane.
    const sites=[...m.stations,...m.gates,...m.pads,...m.relays,...m.route.caches,...m.veins]
    const used=[]
    const tint={Tundra:0xffb352,Forest:0x89ecd8,Desert:0x81dffe,Volcanic:0xffb363,
      Badlands:0x8cecff,Salt:0x7cbef3}[m.biome]
    for(const [a,b] of m.route.spurs){
      const len=dist(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len
      for(let j=4;j<len-4;j+=8)for(const side of [-1,1]){
        const x=a.x+j*dx+side*3.56*dz,z=a.z+j*dz-side*3.56*dx
        if(m.route.offset(x,z)<3.38||sites.some(p=>(x-p.x)**2+(z-p.z)**2<25)||
          used.some(p=>(x-p.x)**2+(z-p.z)**2<6.25))continue
        used.push({x,z})
        const y=m.height(x,z),theta=Math.atan2(dx,dz)
        this.part(this.blocks,0x252d35,x,y+.06,z,.42,.53,1.44,theta)
        this.part(this.blocks,0x73818a,x,y+.32,z,.32,.16,1.17,theta)
        this.part(this.light,tint,x,y+.413,z,.18,.045,.73,theta)
      }
    }
    this.guides=used
    for(const p of m.cover){
      const a=p.angle
      for(let j=-2;j<=2;j++){
        const x=p.x+Math.cos(a)*j*2.14-Math.sin(a)*5.9,z=p.z-Math.sin(a)*j*2.14-Math.cos(a)*5.9
        const y=m.height(x,z)
        this.part(this.blocks,0x343b42,x,y+.22,z,2.02,.56,1.22,a)
        this.part(this.blocks,0x788b84,x,y+.64,z,1.88,.41,.61,a)
        for(const k of [-1,1]){
          const X=x+.74*k*Math.cos(a),Z=z-.74*k*Math.sin(a)
          this.part(this.blocks,0x272e32,X,y+.49,Z,.28,1.13,1.04,a)
          this.part(this.blocks,0xc89043,X,y+.975,Z,.31,.2,1.09,a)
        }
        this.part(this.light,0x85efa0,x,y+.89,z,.55,.055,.10,a)
        this.part(this.blocks,0x4c5152,x,y+.1,z,2.13,.18,2.5,a)
      }
    }
    this.fixed = [this.blocks.count, this.light.count]
  }
  update(game, intel=true) {
    const { blocks, light, debris, marks } = this
    if (!this.fixed || this.map !== game.map) {
      this.map = game.map
      this.set(this.map)
    }
    ;[blocks.count, light.count] = this.fixed
    marks.count = debris.count = 0
    const show=intel || game.mode!=='nexus'
    if(!show)blocks.count=light.count=0
    if(show){
      drawGates(this,game)
      drawRecon(this,game)
      // Segmented rearming platform with direction lights and paired loading arms.
      for(const p of game.pads){
        const {x,z}=p,y=game.map.height(x,z)
        const tint=p.contested?0xff9460:(colors[p.team]??0x51fbe3)
        this.part(marks,0x1b2630,x,y+.09,z,3.11,6,3.11)
        this.part(marks,0x475763,x,y+.22,z,2.44,3,2.44)
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6
          this.part(light,i<12*p.loading?0xffffff:tint,x+Math.sin(a)*2.69,y+.25,z+Math.cos(a)*2.69,1.08,.11,.14,a)
        }
        for(let j=-1;j<=1;j++)this.part(light,tint,x+j*.65,y+.31,z,.32,.062,2.44)
        for(const a of [-1,1]){
          const X=x+a*3.3
          this.part(blocks,0x20262d,X,y+.9,z,.92,2.24,2.43)
          this.part(blocks,0x82939b,X,y+2,z,.97,.31,2.52)
          for(let j=-1;j<=1;j++){
            const Y=y+2.41+.22*Math.sin(game.clock*3+j)
            this.part(blocks,0x303b44,X,Y,z+j*.75,.54,.86,.53)
            this.part(light,tint,X,Y+.43,z+j*.75,.48,.12,.47)
          }
        }
      }
      // Signal arrays use a rotating upper cage and fixed, terrain-anchored feet.
      for(const p of game.signals) {
        const {x,z,arms}=p,y=game.map.height(x,z)
        const lightColor=p.contested?0xff8f54:(colors[p.owner]??0xfa91ea)
        this.part(marks,0x232733,x,y+.09,z,2.8,5,2.8)
        this.part(blocks,0x303341,x,y+2.24,z,.56,4.4,.56)
        this.part(light,lightColor,x,y+4.9,z,.7,.7,.7,game.clock,.7854)
        for(let j=0;j<arms;j++){
          const a=j*2*Math.PI/arms,b=a+game.clock*.52
          const X=x+Math.sin(a)*1.83,Z=z+Math.cos(a)*1.83
          this.part(blocks,0x505768,X,y+1.12,Z,.74,2.18,.75,a)
          this.part(light,lightColor,X,y+2.25,Z,.6,.16,.58,a)
          this.part(blocks,0x9ba8b3,x+Math.sin(b)*1.34,y+3.57,z+Math.cos(b)*1.34,.48,1.81,.4,b,.29)
          this.part(light,lightColor,x+Math.sin(b)*1.34,y+4.47,z+Math.cos(b)*1.34,.43,.12,.45,b)
          this.part(blocks,0x6c7c8c,x+Math.sin(b)*.76,y+2.91,z+Math.cos(b)*.76,.21,.23,1.54,b)
        }
      }
      // Signal crowns rotate around each relay. Ownership changes the indicator color.
      tower(this,game)
      for (const p of game.relays) {
        if(p===game.relays[0])continue
        const { x, z } = p,
          y = this.map.height(x, z)
        const tint = colors[p.owner]??0x98ebff
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6,
            dx = Math.sin(a),
            dz = Math.cos(a)
          this.part(
            blocks,
            0x455364,
            x + dx * 2.3,
            y + 0.3,
            z + dz * 2.3,
            1.1,
            0.48,
            0.6,
            a,
          )
          this.part(
            light,
            tint,
            x + dx * 2.32,
            y + 0.56,
            z + dz * 2.32,
            0.83,
            0.06,
            0.17,
            a,
          )
          this.part(
            blocks,
            0x202934,
            x + dx * 1.2,
            y + 2.7,
            z + dz * 1.2,
            0.57,
            0.27,
            0.4,
            a,
          )
          this.part(
            light,
            tint,
            x + dx * 1.2,
            y + 2.88,
            z + dz * 1.2,
            0.51,
            0.08,
            0.26,
            a,
          )
          if (j % 3 === 0) {
            const b = a + game.clock * 0.85,
              X = x + Math.sin(b) * 1.63,
              Z = z + Math.cos(b) * 1.63
            this.part(blocks, 0x8d99a8, X, y + 3.24, Z, 0.45, 1.6, 0.34, b, 0.34)
            this.part(light, tint, X, y + 4.06, Z, 0.38, 0.14, 0.35, b)
          }
        }
        this.part(
          light,
          tint,
          x,
          y + 4.8 + 0.2 * Math.sin(game.clock * 2),
          z,
          0.9,
          0.9,
          0.9,
          game.clock,
          0.785,
        )
      }
    }
    // Basalt fumaroles remain visible through the fog, just like ore sites.
    for (const p of game.map.vents) {
      const { x, z } = p,
        y = this.map.height(x, z)
      if (
        game.all.some(
          (u) => u.visible && u.d.b && u.d.i === 7 && dist(p, u) < 3,
        )
      )
        continue
      this.part(marks, 0x281c18, x, y + 0.06, z, 2.95, 5, 2.95)
      const mineral = {
        Tundra: 0x87cfeb,
        Forest: 0x788360,
        Volcanic: 0x3e3442,
        Desert: 0xb27348,
        Salt: 0xc5e0e2,
        Badlands: 0xac5b45,
      }[game.map.biome]
      for (let j = 0; j < 17; j++) {
        const a = j * 2.4 + game.map.id,
          R = 4.7 + Math.sin(13 * j) * 0.7,
          X = x + R * Math.sin(a),
          Z = z + R * Math.cos(a)
        const H = game.map.height(X, Z)
        this.part(
          debris,
          mineral,
          X,
          H - 0.1,
          Z,
          0.54,
          0.44 + 0.22 * Math.cos(j),
          0.93,
          a,
          0.23,
        )
        if (j % 4 === 0)
          this.part(light, 0xfa913d, X, H + 0.23, Z, 0.08, 0.05, 0.71, a)
      }
      for (let j = 0; j < 13; j++) {
        const a = (j * Math.PI * 2) / 13,
          X = x + Math.sin(a) * 2.36,
          Z = z + Math.cos(a) * 2.36,
          h = 0.6 + Math.sin(j * 24.7) * 0.41
        this.part(
          debris,
          j % 2 ? 0x432f29 : 0x623e2f,
          X,
          y + h * 0.5,
          Z,
          0.97,
          h,
          1.14,
          a,
          0.13,
        )
        this.part(
          light,
          0xfe7124,
          x + Math.sin(a) * 1.72,
          y + 0.31,
          z + Math.cos(a) * 1.72,
          0.7,
          0.14,
          0.34,
          a,
        )
        if (j % 2 === 0)
          this.part(
            light,
            0xffbc42,
            x + Math.sin(a) * 0.7,
            y + 0.3,
            z + Math.cos(a) * 0.7,
            0.15,
            0.14,
            1.18,
            a,
          )
      }
    }
    if(show)for (const p of game.stations) {
      const { x, z, type } = p,
        y = this.map.height(x, z)
      const tint = colors[p.owner]??0xd790ff
      this.part(marks,0x141d27,x,y+.03,z,4.55,7,4.55)
      this.part(marks,0x52616e,x,y+.144,z,3.63,2,3.63)
      this.part(marks,0x252e3a,x,y+.176,z,2.89,1,2.89)
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4
        this.part(blocks,0x81909b,x+Math.sin(a)*2.91,y+.217,z+Math.cos(a)*2.91,1.36,.14,.32,a)
        this.part(light,tint,x+Math.sin(a)*2.93,y+.31,z+Math.cos(a)*2.93,.66,.055,.12,a)
      }
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          dx = Math.sin(a),
          dz = Math.cos(a)
        this.part(
          blocks,
          0x455769,
          x + dx * 3.9,
          y + 0.32,
          z + dz * 3.9,
          1.38,
          0.51,
          0.9,
          a,
        )
        this.part(
          light,
          tint,
          x + dx * 3.9,
          y + 0.6,
          z + dz * 3.9,
          1.07,
          0.06,
          0.2,
          a,
        )
        if (i % 4 === 2) {
          const X = x + dx * 3.28,
            Z = z + dz * 3.28,
            h = type === 'Bastion' ? 3.1 : 2
          this.part(blocks, 0x18232c, X, y + h / 2, Z, 1.14, h, 1.08, a)
          this.part(blocks, 0x75808d, X, y + h, Z, 1.28, 0.58, 1.18, a)
          this.part(light, tint, X, y + h + 0.34, Z, 1, 0.16, 0.72, a)
          if (type === 'Arsenal')
            for (const d of [-1, 1])
              this.part(
                blocks,
                0x777079,
                X + dz * d * 0.31,
                y + 3.2,
                Z - dx * d * 0.31,
                0.41,
                2.21,
                0.41,
                a,
                0.23,
              )
        }
      }
      for (let i = 0; i < 2; i++)
        this.part(
          light,
          tint,
          x,
          y + 0.29 + i * 0.02,
          z,
          3.6,
          0.08,
          0.67,
          i * (type === 'Repair' ? Math.PI / 2 : Math.PI / 3) +
            (type === 'Repair' ? 0 : game.clock),
        )
    }
    // Temporary gantries and a moving printer rail follow construction.
    for (const u of game.all) {
      if (!u.visible || !u.site) continue
      const { x, z, d } = u,
        r = d.r * 1.1,
        y = this.map.height(x, z),
        h = r * 2
      const yRail = y + 0.5 + u.site.p * h,
        slide = Math.sin(game.clock * 3) * r
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
          this.part(
            blocks,
            0x282e36,
            x + r * a,
            y + h / 2,
            z + r * b,
            0.28,
            h,
            0.28,
          )
          for (let k = 1; k <= 4; k++)
            this.part(
              blocks,
              0xf5ac22,
              x + r * a,
              y + (h * k) / 4,
              z + r * b,
              0.39,
              0.23,
              0.39,
            )
        }
        this.part(blocks, 0x667889, x + r * a, yRail, z, 0.32, 0.36, r * 2.1)
        this.part(light, 0x75e5ff, x, yRail, z + r * a, r * 2, 0.08, 0.12)
      }
      this.part(light, 0x8dffff, x, yRail + 0.13, z + slide, r * 2, 0.09, 0.16)
    }
    for (const c of game.caches) {
      if (c.taken) continue
      const { x, z } = c,
        y = this.map.height(x, z)
      this.part(blocks, 0x172226, x, y + 0.27, z, 3.72, 1.02, 2.91)
      this.part(blocks, 0x426659, x, y + 1.17, z, 3.28, 1.33, 2.58)
      for (const a of [-1, 1]) {
        this.part(blocks, 0x252c30, x + a * 1.12, y + 1.24, z, 0.47, 1.62, 2.83)
        this.part(light, 0x69ffa4, x + a * 1.12, y + 2.08, z, 0.22, 0.045, 1.93)
        this.part(light, 0x69ffa4, x, y + 1.26, z + a * 1.31, 1.51, 0.18, 0.07)
      }
      for(const a of [-1,1])for(const b of [-1,1]){
        this.part(blocks,0x92a598,x+1.55*a,y+1.08,z+1.26*b,.28,1.62,.29)
        this.part(blocks,0x303a3f,x+1.55*a,y+1.88,z+1.26*b,.37,.37,.38)
      }
      this.part(light, 0xaeffd7, x, y + 1.91, z, 0.31, 0.05, 1.4)
      this.part(light, 0xaeffd7, x, y + 1.92, z, 1.4, 0.05, 0.31)
    }
    for (const w of game.scrap) {
      if (
        !seesPoint(game,0,w)
      )
        continue
      const { x, z, r } = w,
        y = this.map.height(x, z)
      this.part(marks, 0x332925, x, y + 0.06, z, r * 1.52, 1, r * 1.4)
      this.part(
        blocks,
        0x2e3236,
        x,
        y + r * 0.32,
        z,
        r * 1.63,
        r * 0.62,
        r * 1.21,
        x,
        0.24,
      )
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4 + x,
          R = r * (0.48 + j * 0.1),
          X = x + R * Math.cos(a),
          Z = z + R * Math.sin(a),
          H = this.map.height(X, Z)
        this.part(
          debris,
          j % 2 ? 0x4b4847 : 0x272827,
          X,
          H + 0.14 * r,
          Z,
          r * 0.43,
          r * 0.32,
          r * 0.25,
          a,
          a,
        )
        if (j < 4)
          this.part(
            blocks,
            0x69625b,
            X,
            H + 0.49 * r,
            Z,
            r * 0.68,
            r * 0.16,
            r * 0.55,
            a,
            a * 0.7,
          )
        if (w.age < 14 && j % 3 === 0)
          this.part(
            light,
            0xff8237,
            X,
            H + 0.43 * r,
            Z,
            r * 0.16,
            r * 0.09,
            r * 0.11,
            a,
          )
      }
    }
    for (const mesh of [blocks, light, debris, marks]) {
      if (mesh.count) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
      }
    }
  }
}
