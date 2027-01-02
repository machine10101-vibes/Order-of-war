import {blueprint} from './architecture.js'
import {factions} from './catalog.js'
import {sediment} from './sediment.js'
import * as T from './assets/three.js'

// Bake the original habitat into two shared meshes per design: machinery
// and glass. The normal building transform handles placement and construction.
const alloyFinish=new T.MeshStandardMaterial({roughness:.61,metalness:.17,vertexColors:true})
export function biodome(d,close,biome){
  const brand=blueprint(d.f,d.i)
  const body=[],glass=[]
  const metal=0x939ca1, carbon=0x202936,porcelain=0xe9e3d4
  const trim=Symbol('trim'), light=Symbol('status'), foliage=Symbol('leaves')
  const climates={
    Desert:[0xc67a33,0x83ffed,0x89ad43,0x68b7bb],
    Tundra:[0xde5424,0x72eaff,0x39b885,0x88c7ea],
    Volcanic:[0xeaba3a,0xff8a38,0xa6c948,0xbd9280],
    Forest:[0x41968a,0xd1ff8b,0x84c542,0x67ae99],
    Salt:[0x35668d,0x98f6ff,0xb5cd7a,0x6dc9d4],
    Badlands:[0xb95131,0x89faff,0x8ca654,0x83adbd]
  }
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  const up=v(0,1,0)
  const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,close?8:4)
  const leaf=new T.OctahedronGeometry(1)
  const ring=new T.TorusGeometry(1,.018,close?6:3,close?64:26).rotateX(Math.PI/2)
  const drum=new T.CylinderGeometry(1,1,1,close?44:20)
  function part(g,color,p,w,h,d,yaw=0,axis=null){
    const q=new T.Quaternion()
    if(axis)q.setFromUnitVectors(up,axis)
    else q.setFromAxisAngle(up,yaw)
    body.push({g,color,p,w,h,d,q})
  }
  function beam(a,b,r,color){
    const dir=b.clone().sub(a)
    part(tube,color,a.clone().lerp(b,.5),r,dir.length(),r,0,dir.normalize())
  }
  const slate=0x3a444c,alloy=0xc2bfb1
  part(drum,slate,v(0,.19,0),4.72,.84,4.72)
  part(drum,alloy,v(0,.61,0),4.58,.16,4.58)
  part(drum,0x253734,v(0,.7,0),4.27,.06,4.27)
  // Recessed fan banks, radial service manifolds and exterior floodlights.
  const radial=(a,r,h,w,b,d,t)=>part(box,t,v(Math.sin(a)*r,h,Math.cos(a)*r),w,b,d,a)
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16
    radial(a,4.66,.32,.886,.59,.26,i%4?metal:trim)
    radial(a,4.81,.34,.74,.38,.069,carbon)
    for(let j=0;j<4;j++)radial(a,4.861,.21+.084*j,.64,.032,.08,metal)
    if(i%4===0&&i){
      radial(a,4.69,.64,.66,1.44,.81,carbon)
      radial(a,4.76,1.38,.71,.12,.84,porcelain)
      radial(a,5.106,.7,.48,.95,.061,trim)
      radial(a,5.14,1.11,.36,.1,.09,light)
      radial(a,4.79,1.47,.46,.079,.52,slate)
      for(let j=-1;j<=1;j++)radial(a,4.79+.136*j,1.525,.4,.045,.049,metal)
      beam(v(Math.sin(a)*5.21,.14,Math.cos(a)*5.21),v(Math.sin(a)*4.69,1.36,Math.cos(a)*4.69),.076,alloy)
    }
  }
  for(const [r,y,t] of [[4.36,.83,carbon],[4.51,.72,metal],[4.7,.08,slate],[4.39,.98,trim]])
    part(ring,t,v(0,y,0),r,r,r)
  // A pressure door faces the approach. A short stair stays within the graded pad.
  part(box,carbon,v(0,.62,4.65),1.78,1.88,1.11)
  part(box,metal,v(0,1.65,4.68),2.07,.21,1.22)
  part(box,trim,v(0,1.78,4.68),1.96,.084,1.1)
  for(const sign of [-1,1]){
    part(box,porcelain,v(sign*.824,.86,5.19),.214,1.5,.28)
    part(box,slate,v(sign*.33,.84,5.228),.628,1.21,.056)
    part(box,0x142a34,v(sign*.33,1.1,5.274),.43,.29,.042)
    part(box,light,v(sign*.33,1.48,5.29),.51,.052,.088)
    part(box,trim,v(sign*.822,.68,5.344),.184,.28,.044)
  }
  for(let i=0;i<3;i++)part(box,i%2?metal:slate,v(0,.23-.089*i,5.29+.14*i),1.53,.114,.26)
  // Individual folded leaves grow from trunks on concentric irrigated beds.
  for(let i=0;i<19;i++){
    const a=i*2.4,r=.8*Math.sqrt(i),x=Math.sin(a)*r,z=Math.cos(a)*r
    const h=1.1+(1-r/4)*1.56+.52*Math.sin(i*23)**2
    part(tube,slate,v(x,.92,z),.68,.33,.68)
    part(tube,0x423529,v(x,1.11,z),.61,.06,.61)
    part(tube,0x655537,v(x,1.05+h*.38,z),.055,h*.83,.055)
    for(let j=0;j<17;j+=close?1:3){
      const t=j/17,b=j*2.4+a,dir=v(Math.cos(b),.15+t*.93,Math.sin(b)).normalize()
      const w=(.54+.14*Math.cos(j*7))*(1-.32*t)
      const pos=v(x,1.18+h*(.13+.63*t),z).addScaledVector(dir,w*.76)
      part(leaf,j%4===0?foliage:j%3===0?0x31754a:j%2?0x245136:0x5e962f,pos,.205,w,.118,0,dir)
    }
  }
  const polar=(row,k)=>{
    const a=Math.PI*k/10+(row%2)*Math.PI/20,b=row*.216
    return v(4.42*Math.sin(a)*Math.cos(b),.72+4.35*Math.sin(b),4.42*Math.cos(a)*Math.cos(b))
  }
  const tri=(a,b,c)=>glass.push(...a.toArray(),...b.toArray(),...c.toArray())
  for(let j=0;j<7;j++)for(let i=0;i<20;i++){
    const a=polar(j,i),b=polar(j,i+1),c=polar(j+1,i),d=polar(j+1,i+1)
    if(j%2){tri(a,b,d);tri(a,d,c);beam(a,d,.026,alloy)}
    else{tri(a,b,c);tri(c,b,d);beam(b,c,.026,alloy)}
    beam(a,c,.027,slate);beam(a,b,j===0?.088:.024,alloy)
    if(close&&j<6)part(leaf,porcelain,a,.066,.066,.066)
    if(i%5===0){
      const rail=y=>v(4.51*Math.sin(i*Math.PI/10)*Math.cos(y),.72+4.46*Math.sin(y),4.51*Math.cos(i*Math.PI/10)*Math.cos(y))
      beam(rail(j*.216),rail((j+1)*.216),.079,porcelain)
      beam(rail(j*.216+.025),rail((j+1)*.216-.025),.086,j%3?metal:trim)
    }
  }
  part(drum,slate,v(0,5.07,0),.59,.24,.59)
  part(drum,carbon,v(0,5.074,0),.91,.196,.91)
  part(drum,porcelain,v(0,5.195,0),.824,.085,.824)
  part(drum,slate,v(0,5.25,0),.692,.065,.692)
  part(ring,light,v(0,5.291,0),.614,1.64,.614)
  for(let i=0;i<14;i++)radial(i*Math.PI/7,.356,5.31,.083,.071,.344,metal)
  part(tube,trim,v(0,5.365,0),.204,.174,.204)
  part(tube,carbon,v(0,5.68,0),.039,.62,.039)
  part(tube,light,v(0,6.04,0),.064,.134,.064)
  // Adjustable louvers close further on hot, exposed planets.
  const louvers=[]
  for(let i=0;i<brand.bays;i++){
    const a=(i+.5)*2*Math.PI/brand.bays
    radial(a,1.37,5.015,.43,.054,.84,metal)
    louvers.push([body[body.length-1],a])
    radial(a,1.37,5.045,.346,.028,.73,0x1a394e)
    louvers.push([body[body.length-1],a])
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(glass,3));geo.computeVertexNormals();geo.scale(1/d.r,1/d.r,1/d.r)
  // Faceted glazing reflects the sky at grazing angles. Keep plants readable
  // through the centre. One front-face pass avoids sorted overlapping shells.
  const coating=new T.MeshPhongMaterial({specular:0xf3fffe,shininess:96,transparent:true,depthWrite:false,flatShading:true})
  coating.onBeforeCompile=s=>{
    s.uniforms.condensation={value:sediment()}
    s.vertexShader='varying vec3 domePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n domePos=position*5.4;')
    s.fragmentShader='varying vec3 domePos; uniform sampler2D condensation;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(mix(normalize(domePos-vec3(0.,.72,0.)),inverseTransformDirection(normal,viewMatrix),.34));
      vec3 V=inverseTransformDirection(vec3(0.,0.,1.),viewMatrix);
      vec3 R=reflect(-V,N);
      vec4 mist=texture2D(condensation,domePos.xz*.19+domePos.y*.06);
      float cloud=texture2D(condensation,R.xz*vec2(.37,.86)+.013*mist.rg).g;
      float edge=pow(1.-max(dot(N,V),0.),2.6);
      vec3 sky=mix(vec3(.05,.215,.36),vec3(.9,.96,1.),smoothstep(.43,.77,cloud)*.82);
      sky=mix(vec3(.016,.061,.082),sky,smoothstep(-.16,.21,R.y));
      float sunDot=max(0.,dot(R,normalize(vec3(-91.,84.,-51.))));
      float sunspot=pow(sunDot,86.);
      outgoingLight=outgoingLight*.26+sky*(.56+edge*.49)+vec3(1.,.9,.68)*sunspot*1.84;
      diffuseColor.a=clamp(.19+edge*.62+sunspot*.64+.156*mist.g+.13*cloud,.21,.94);
      #include <opaque_fragment>
    `)
  }
  const [paint,lamp,crop,glaze]=climates[biome]
  coating.color.set(glaze)
  const deploy={Desert:.96,Tundra:.44,Volcanic:1.08,Forest:.31,Salt:.72,Badlands:.79}[biome]
  for(const [panel,angle] of louvers){
    panel.d=(panel.color===metal?.84:.73)*deploy
    const radius=.956+.42*deploy
    panel.p.x=Math.sin(angle)*radius;panel.p.z=Math.cos(angle)*radius
    panel.p.y=5.17-.137*deploy+(panel.color===metal?0:.047)
    panel.q.setFromEuler(new T.Euler(.31,angle,0,'YXZ'))
  }
  const badge=new T.Color(factions[d.f].color)
  const palette=new Map([[trim,badge.clone().lerp(new T.Color(paint),.21)],
    [light,badge.clone().lerp(new T.Color(lamp),.32).multiplyScalar(1.8)],[foliage,crop]])
  const matrix=new T.Matrix4(),normal=new T.Matrix3(),tint=new T.Color(),point=new T.Vector3()
  const pos=[],norm=[],rgb=[],indices=[]
  for(const {g,color,p,w,h,d:depth,q} of body){
    const start=pos.length/3
    matrix.compose(p,q,v(w,h,depth))
    normal.getNormalMatrix(matrix)
    tint.set(palette.get(color)??color)
    for(let i=0;i<g.attributes.position.count;i++){
      point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(matrix).divideScalar(d.r)
      pos.push(point.x,point.y,point.z)
      point.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(normal)
      norm.push(point.x,point.y,point.z)
      rgb.push(tint.r,tint.g,tint.b)
    }
    const count=g.index?.count??g.attributes.position.count
    for(let i=0;i<count;i++)indices.push(start+(g.index?g.index.getX(i):i))
  }
  const frame=new T.BufferGeometry()
  for(const [key,data] of [['position',pos],['normal',norm],['color',rgb]])
    frame.setAttribute(key,new T.Float32BufferAttribute(data,3))
  frame.setIndex(indices)
  const hull=new T.Mesh(frame,alloyFinish),panes=new T.Mesh(geo,coating)
  hull.name='hull';panes.name='glass'
  hull.castShadow=hull.receiveShadow=true
  return new T.Group().add(hull,panes)
}
