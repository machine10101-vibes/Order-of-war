import {daylight} from './daylight.js'
import {strata} from './geology.js'
import {specimen,grow,regions,weather} from './wilderness.js'
import {needles,pine} from './foliage.js'
import {contactMap} from './regolith.js'
import * as T from './assets/three.js'
import { pigment } from './maps.js'
import {groundMaterial} from './sediment.js'
import {crag,grass,oreShard,scatter,stoneFinish,formation,understory,habitats} from './outcrops.js'
// Reuse shared materials across rematches. Dispose map-specific buffers on reset.
export class Landscape {
  constructor(scene, tex) {
    const floor = new T.PlaneGeometry(206, 206, 412, 412)
      .rotateX(-Math.PI / 2)
      .translate(90, 0, 90)
    floor.setAttribute(
      'color',
      new T.BufferAttribute(
        new Float32Array(floor.attributes.position.count * 3),
        3,
      ),
    )
    floor.setAttribute(
      'road',
      new T.BufferAttribute(
        new Float32Array(floor.attributes.position.count),
        1,
      ),
    )
    floor.setAttribute('course',new T.BufferAttribute(new Float32Array(floor.attributes.position.count*3),3))
    this.contacts=contactMap()
    const mat = groundMaterial(tex,this.contacts.tex)
    this.scene=scene
    this.tiles=[]
    this.clusters=[]
    this.floor = new T.Mesh(floor, mat)
    this.floor.receiveShadow = true
    scene.add(this.floor)
    const instances = (geometry, n, emission = 0) => {
      const mesh = new T.InstancedMesh(
        geometry,
        new T.MeshStandardMaterial({
          vertexColors: !!geometry.attributes.color,
          side: geometry.attributes.color ? T.DoubleSide : T.FrontSide,
          flatShading: true,
          roughness: 0.7,
          emissive: emission,
        }),
        n,
      )
      mesh.receiveShadow = mesh.castShadow = true
      scene.add(mesh)
      return mesh
    }
    this.specimens=instances(new T.BufferGeometry(),1)
    this.specimens.material.vertexColors=true
    this.specimens.material.side=T.DoubleSide
    this.specimens.material.roughness=.78
    this.rockCap={value:new T.Color()}
    this.rocks = instances(crag(), 1700)
    this.seams=instances(this.rocks.geometry,32*11)
    this.landmarks=instances(this.rocks.geometry,32*9)
    this.landmarks.count=0
    stoneFinish(this.landmarks,mat.bumpMap,this.rockCap)
    this.seams.count=0
    stoneFinish(this.seams,mat.bumpMap,this.rockCap)
    this.scree = instances(new T.IcosahedronGeometry(1), 4200)
    this.scree.castShadow = false
    stoneFinish(this.rocks,mat.bumpMap,this.rockCap)
    stoneFinish(this.scree,mat.bumpMap,this.rockCap)
    this.ridges = instances(crag(true), 2200)
    stoneFinish(this.ridges,mat.bumpMap,this.rockCap)
    this.farPine=pine(12)
    this.trees = instances(pine(), 1600)
    this.trees.material.map=needles()
    this.trees.material.alphaTest=.32
    this.tufts = instances(grass(), 3200)
    this.ore = instances(
      oreShard(),
      240,
      0x002c36,
    )
    this.ore.material.roughness=.18
    this.ore.material.onBeforeCompile=s=>{
      s.uniforms.oreClock=mat.userData.phase
      s.vertexShader='varying vec3 facet;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n facet=position;')
      s.fragmentShader='uniform float oreClock; varying vec3 facet;\n'+s.fragmentShader.replace(
        '#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float top=smoothstep(-.17,.48,facet.y);
          float seam=sin(facet.y*38.+facet.x*9.+facet.z*14.);
          float spark=smoothstep(.84,.998,sin(4.7*facet.y+facet.x+oreClock*.93));
          totalEmissiveRadiance*=.3+top;
          totalEmissiveRadiance+=vec3(.08,.44,.65)*top*(.22+.09*seam+.35*spark);
        `)
    }
    this.pylons = instances(new T.CylinderGeometry(0.84, 1, 1, 8), 50)
    this.pad = instances(new T.CylinderGeometry(1, 1, 1, 24), 5)
    this.forms={Desert:formation(0)}
    this.columns=instances(this.forms.Desert,1)
    stoneFinish(this.columns,mat.bumpMap,this.rockCap)
    this.brush=instances(understory(),1)
    this.wind={value:new T.Vector4()}
    for(const mesh of [this.trees,this.tufts,this.brush,this.specimens])
      weather(mesh,mat.userData.phase,this.wind,mat.bumpMap,mesh===this.specimens)
    floor.setAttribute("moisture",new T.BufferAttribute(new Float32Array(floor.attributes.position.count),1))
  }
  set(m) {
    this.floor.material.userData.setClimate(m)
    this.floor.visible=m.size===180
    this.map=m
    this.rockCap.value.set(regions[m.id][2])
    this.trees.material.color.set(m.biome==='Tundra'?0xdff6ff:0xffffff)
    const angle=strata[m.id][5]
    this.wind.value.set(Math.cos(angle),Math.sin(angle),['Desert','Forest'].includes(m.biome)?1:0,m.biome==='Tundra'?1:0)
    this.detail=null
    this.foundationKey=null
    this.rockKey=null
    for(const mesh of this.clusters){this.scene.remove(mesh);mesh.dispose()}
    this.clusters=[]
    for(const mesh of this.tiles){this.scene.remove(mesh);mesh.geometry.dispose()}
    this.tiles=[]
    if(this.columns.geometry!==this.forms[m.biome]){
      this.forms[m.biome]??=formation(['Desert','Tundra','Volcanic','Forest','Salt','Badlands'].indexOf(m.biome))
      this.columns.geometry=this.forms[m.biome]
    }
    this.specimens.geometry.dispose()
    this.farSpecimen?.dispose()
    if(m.size===360){
      this.specimens.geometry=specimen(m.id)
      this.farSpecimen=specimen(m.id,true)
      // Half-metre terrain samples, culled in 64 m patches. Shared edge samples
      // and analytical normals avoid seams along the streaming boundaries.
      for(let z=-12;z<360;z+=64)for(let x=-12;x<360;x+=64){
        const g=new T.PlaneGeometry(64,64,128,128).rotateX(-Math.PI/2).translate(x+32,0,z+32)
        const n=g.attributes.position.count
        for(const [key,k] of [['color',3],['road',1],['moisture',1],['course',3]])g.setAttribute(key,new T.BufferAttribute(new Float32Array(n*k),k))
        const mesh=new T.Mesh(g,this.floor.material)
        mesh.receiveShadow=true;this.scene.add(mesh);this.tiles.push(mesh)
        this.paint(g,m)
      }
    }else this.paint(this.floor.geometry,m)
    this.populate(m)
  }
  // Switch only when the pixel footprint crosses a detail threshold.
  // At strategic zoom each tuft is subpixel. Keep all ore and objective meshes.
  detailAt(pixels){
    const level=pixels<5?0:pixels<10?1:2
    if(level===this.detail)return
    this.detail=level
    for(const mesh of this.clusters){
      const source=mesh.userData.source
      if(source===this.specimens)mesh.geometry=level===2?this.specimens.geometry:this.farSpecimen
      if(source===this.trees)mesh.geometry=level===2?this.trees.geometry:this.farPine
      if(source===this.tufts||source===this.scree||source===this.brush)mesh.visible=level>0
    }
  }
  paint(geom,m){
    const
      { position, color } = geom.attributes
    // Project the nearest road segment into a continuous 4 m repeating
    // joint pattern. Fade both markings where two segment projections meet.
    const courses=m.size===360?m.route.spurs.map(([a,b])=>{
      const len=Math.hypot(b.x-a.x,b.z-a.z)
      return {x:a.x,z:a.z,dx:(b.x-a.x)/len,dz:(b.z-a.z)/len,len}
    }):[]
    const col = new T.Color()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i)
      if(m.size===360){
        geom.attributes.uv.setXY(i,(x+13)/206,(193-z)/206)
        geom.attributes.moisture.setX(i,m.moisture(x,z))
        const a=m.height(x-.5,z)-m.height(x+.5,z),b=m.height(x,z-.5)-m.height(x,z+.5)
        const inv=1/Math.sqrt(1+a*a+b*b)
        geom.attributes.normal.setXYZ(i,a*inv,inv,b*inv)
      }
      const road=Math.min(6,m.route.offset(x,z))
      geom.attributes.road.setX(i,road)
      if(road<4.5&&courses.length){
        let best=64,second=64,along=0,lateral=0
        for(const path of courses){
          const u=x-path.x,v=z-path.z
          const t=Math.max(0,Math.min(path.len,u*path.dx+v*path.dz))
          const distance=(u-t*path.dx)**2+(v-t*path.dz)**2
          if(distance<best){second=best;best=distance;along=t;lateral=u*path.dz-v*path.dx}
          else second=Math.min(second,distance)
        }
        const strength=Math.min(1,(second-best)*.24)
        geom.attributes.course.setXYZ(i,Math.sin(along*Math.PI*.5)*strength,Math.cos(along*Math.PI*.5)*strength,lateral)
      }
      const [r, g, b] = pigment(m, x, z)
      col.setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace)
      color.setXYZ(i, col.r, col.g, col.b)
      position.setY(i, m.height(x, z))
    }
    geom.attributes.road.needsUpdate = true
    color.needsUpdate = position.needsUpdate = true
    if(m.size===180)geom.computeVertexNormals()
    geom.computeBoundingSphere()
  }
  updateField(game){
    // Only rewrite instance buffers when a foundation changes. A removed
    // structure restores the original small scenery, never a depleted seam.
    const bases=game.all.filter(u=>u.visible && u.hp>0 && u.d.b)
    const key=bases.map(u=>u.id+':'+u.x+':'+u.z).join(',')
    if(key!==this.foundationKey){
      this.foundationKey=key
      for(const chunk of this.clusters){
        const data=chunk.instanceMatrix.array
        const original=chunk.userData.initial??=data.slice()
        let dirty=false
        for(let i=0;i<data.length;i+=16){
          const x=original[i+12],z=original[i+14]
          const radius=Math.hypot(original[i],original[i+1],original[i+2])*.6
          const clear=bases.some(u=>Math.abs(u.x-x)<radius+u.d.r+.5 &&
            (u.x-x)**2+(u.z-z)**2<(radius+u.d.r+.5)**2)
          const y=clear?-80:original[i+13]
          if(data[i+13]!==y){data[i+13]=y;dirty=true}
        }
        if(dirty)chunk.instanceMatrix.needsUpdate=true
      }
    }
    const state=game.outcrops.map(p=>Math.ceil(p.hp/30)).join('')
    if(state===this.rockKey)return
    this.rockKey=state
    const mesh=this.seams,obj=new T.Object3D(),color=new T.Color()
    mesh.count=0
    for(const v of game.outcrops){
      const count=Math.ceil(v.hp/30)
      for(let i=0;i<11;i++){
        const a=2.4*i+v.x*.45+v.z*.78
        const r=v.r*(i<4?.31:.84)
        const x=v.x+Math.cos(a)*r,z=v.z+Math.sin(a)*r
        const width=v.r*(i<4?.58:.17+.11*Math.sin(a))
        const height=i<count?v.r*(1.04-i*.14):width*(count?.46:.14)
        obj.position.set(x,game.map.height(x,z)-.06,z)
        obj.rotation.set(.07,a,.17*Math.cos(a))
        obj.scale.set(width,height,width*.74)
        obj.updateMatrix()
        mesh.setMatrixAt(mesh.count,obj.matrix)
        color.copy(this.rockCap.value).multiplyScalar(i<count?.41+.12*i:.32)
        mesh.setColorAt(mesh.count++,color)
      }
    }
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    mesh.computeBoundingSphere()
  }
  populate(m){
    const col=new T.Color()
    let seed = 76 + m.id * 487
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const obj = new T.Object3D()
    const groups=new Map()
    // A coarse occupancy grid prevents palms and broadleaves sprouting from
    // boulders without testing every plant against every existing instance.
    const obstacles=new Uint8Array(360*360)
    const [sunX,sunZ]=daylight[m.id]
    const {clear,stamp}=this.contacts
    clear()
    for(const p of m.veins)stamp(p.x,p.z,2.24,198,true)
    for(const p of [...m.relays,...m.stations,...m.pads,...m.posts,...m.signals,...m.route.caches,...m.vents])
      stamp(p.x,p.z,5.5,174,true)
    for(const p of m.gates)stamp(p.x,p.z,6.7,184,true)
    for(const p of m.cover)for(let j=-2;j<=2;j++)
      stamp(p.x+Math.cos(p.angle)*j*2.14-Math.sin(p.angle)*5.9,p.z-Math.sin(p.angle)*j*2.14-Math.cos(p.angle)*5.9,2.1,168,true)
    const put = (mesh, x, y, z, w, h, l, paint, angle = 0, lean = 0) => {
      if(mesh!==this.pylons&&mesh!==this.ore&&mesh!==this.pad){
        const tree=mesh===this.trees||mesh===this.specimens,herb=mesh===this.tufts||mesh===this.brush
        // Clearance includes the canopy and rock lean, not just the centre.
        const reach=tree?w*.52:herb?w*.7:Math.max(w,l)*1.38+Math.abs(lean)*h
        if(m.outcrops?.some(p=>Math.abs(x-p.x)<p.r+reach && (x-p.x)**2+(z-p.z)**2<(p.r+reach)**2))return
        if(m.clearings?.some(p=>(x-p.x)**2+(z-p.z)**2<(6.1+reach)**2))return
        if(m.size===360&&(tree||herb)&&m.biome==='Forest'&&
          (m.moisture(x,z)>.61||m.height(x,z)<-1.09))return
        if(m.size===360&&(mesh===this.rocks||mesh===this.columns||mesh===this.ridges)){
          const r=Math.max(w,l)+.64
          for(let a=Math.max(0,Math.floor(x-r));a<=x+r&&a<360;a++)
            for(let b=Math.max(0,Math.floor(z-r));b<=z+r&&b<360;b++)obstacles[b*360+a]=1
        }
        // Small gravel should settle below the water surface. Leave the
        // larger shoreline boulders and all interactive deposits intact.
        if(mesh===this.scree&&m.size===360&&(m.biome==='Forest'||m.biome==='Salt')&&
          (m.moisture(x,z)>.61||m.height(x,z)<-1.24))return
        const radius=tree?w*.52:herb?w*.69:(w+l)*1.14
        stamp(x,z,radius,herb?133:236)
        if(h>.65)stamp(x-h*sunX/168,z-h*sunZ/168,radius*.86,172)
      }
      if(m.size===360&&mesh!==this.ore&&mesh!==this.pad&&mesh!==this.pylons){
        const cell=mesh===this.specimens||mesh===this.trees||mesh===this.ridges||mesh===this.tufts||mesh===this.scree?48:96
        const key=mesh.id+':'+Math.floor((x+12)/cell)+':'+Math.floor((z+12)/cell)
        if(!groups.has(key))groups.set(key,{mesh,parts:[]})
        groups.get(key).parts.push([x,y,z,w,h,l,paint.clone(),angle,lean])
        return
      }
      obj.position.set(x, y, z)
      obj.rotation.set(0, angle, lean)
      obj.scale.set(w, h, l)
      obj.updateMatrix()
      mesh.setMatrixAt(mesh.count, obj.matrix)
      mesh.setColorAt(mesh.count++, paint)
    }
    const layers = [this.rocks, this.scree, this.ridges, this.trees, this.tufts, this.ore, this.pylons, this.pad,this.columns,this.brush,this.specimens]
    for (const layer of layers) layer.count = 0
    scatter(m, this, put, rand)
    if(m.size===360){
      habitats(m,this,put,rand)
      grow(m,this.specimens,put,obstacles)
      for(const {mesh,parts} of groups.values()){
        const chunk=new T.InstancedMesh(mesh.geometry,mesh.material,parts.length)
        chunk.userData.source=mesh
        chunk.castShadow=mesh.castShadow
        chunk.customDepthMaterial=mesh.customDepthMaterial
        chunk.receiveShadow=true
        for(const [i,[x,y,z,w,h,l,tint,a,b]] of parts.entries()){
          obj.position.set(x,y,z);obj.rotation.set(0,a,b);obj.scale.set(w,h,l);obj.updateMatrix()
          chunk.setMatrixAt(i,obj.matrix);chunk.setColorAt(i,tint)
        }
        chunk.computeBoundingSphere()
        this.clusters.push(chunk);this.scene.add(chunk)
      }
    }
    // Low stratified ridges mark reserved sites while Intel is closed.
    const sites=this.landmarks
    sites.count=0
    for(const p of [...m.posts,...m.gates,...m.signals,...m.pads,...m.stations,...m.relays]){
      for(let i=0;i<9;i++){
        const a=p.x+i*2.4,r=.86*Math.sqrt(i),w=1.38-.114*i
        const x=p.x+r*Math.cos(a),z=p.z+r*Math.sin(a)
        obj.position.set(x,m.height(x,z)-.09,z)
        obj.scale.set(w,w*(.89+.36*Math.sin(a)),w*.77)
        obj.rotation.set(.09,a,.19)
        obj.updateMatrix()
        sites.setMatrixAt(sites.count,obj.matrix)
        sites.setColorAt(sites.count++,col.copy(this.rockCap.value).multiplyScalar(.37+.14*Math.sin(a)))
      }
    }
    sites.instanceMatrix.needsUpdate=true
    if(sites.instanceColor)sites.instanceColor.needsUpdate=true
    sites.computeBoundingSphere()
    for (const v of m.veins)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + v.x*.23 + v.z*.41,
          r = 0.425 * Math.sqrt(i),
          h = i === 0 ? 2.57 : 0.69 + rand() * 1.32
        put(
          this.ore,
          v.x + r * Math.cos(a),
          m.height(v.x + r * Math.cos(a), v.z + r * Math.sin(a)) + h * 0.36,
          v.z + r * Math.sin(a),
          .65+.18*Math.cos(a),
          h,
          .69+.14*Math.sin(a),
          col.set(i % 2 ? 0x168699 : 0x75d5d4),
          a,
          0.24 + rand() * 0.35,
        )
      }
    for (const { x, z } of m.relays) {
      const y = m.height(x, z)
      put(this.pad, x, y - 0.1, z, 2.2, 0.46, 2.2, col.set(0x263038))
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2,
          X = x + Math.cos(a) * 1.58,
          Z = z + Math.sin(a) * 1.58
        put(this.pylons, X, y + 0.71, Z, 0.39, 1.38, 0.39, col.set(0xacb0b4))
        put(this.pylons, X, y + 1.47, Z, 0.34, 0.18, 0.34, col.set(0x83ffff))
      }
      put(this.pylons, x, y + 1.9, z, 0.32, 3.8, 0.32, col.set(0x38414c))
      put(this.pylons, x, y + 3.8, z, 0.45, 0.6, 0.45, col.set(0xe7f4ff))
    }
    for (const layer of layers) {
      layer.instanceMatrix.needsUpdate = true
      if (layer.instanceColor) layer.instanceColor.needsUpdate = true
      layer.computeBoundingSphere()
    }
  }
}
