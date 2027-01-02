import * as T from './assets/three.js'

// One native species or mineral formation per theatre. The second colour is
// the sunlit soil, the third is the tint on upper rock faces.
export const regions = [
  ['Date palm',      0xffce86,0xf1b87c],
  ['Frost fans',     0xdcefff,0xeffaff],
  ['Cinder chimneys',0x936253,0x976c5c],
  ['Lime canopy',    0x9bc653,0x91b04d],
  ['Selenite',       0xfaeed9,0xffffed],
  ['Sandstone arch', 0xe09765,0xffb274],
  ['Ice shelves',    0xffece2,0xfffaff],
  ['Obsidian fins',  0x775465,0x726585],
  ['Copper beech',   0xa78743,0x9fa64f],
  ['Yucca',          0xffb15f,0xfbd486],
  ['Rose salt',      0xf8d9d9,0xffe3df],
  ['Caprock',        0xffb65d,0xf9bc73],
  ['Glacial sails',  0xb6f3ff,0xddfaff],
  ['Basalt pipes',   0xae7663,0xb09287],
  ['Amber alder',    0xbfc55d,0xb5ba5b],
  ['Fan palm',       0xe8af86,0xe9c49b],
]

const tau=Math.PI*2
export function specimen(id,far=false){
  const positions=[],colors=[]
  let seed=412+id*719
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const color=new T.Color()
  const tri=(a,b,c,tint,gain=1)=>{
    positions.push(...a,...b,...c)
    color.set(tint).multiplyScalar(gain)
    for(let k=0;k<3;k++)colors.push(color.r,color.g,color.b)
  }
  // Offset successive rings to form crooked trunks, leaning pillars and
  // overhangs. Each ring supplies the colour of the stratum below it.
  function stack(n,rings,irregular=.09){
    let prev
    const facets=Array.from({length:n},()=>rand()-.5)
    for(const [x,y,z,r,tint,depth=1] of rings){
      const row=facets.map((f,i)=>{
        const a=i*tau/n,w=r*(1+irregular*(f+rand()-.5))
        return [x+Math.cos(a)*w,y+(rand()-.5)*irregular*r,z+Math.sin(a)*w*depth]
      })
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        if(prev){
          tri(prev[i],row[i],row[j],tint,1+.25*facets[i])
          tri(row[j],prev[j],prev[i],tint,.9+.25*facets[i])
        }
        if(y===rings[rings.length-1][1])tri(row[i],[x,y+.06*r,z],row[j],tint,1.2)
      }
      prev=row
    }
  }
  if([3,8,14].includes(id)){
    const tones=id===3?[0x4d8e38,0xa7c74d,0x76ae42]:id===8?[0x993822,0xda6331,0xf7aa46]:[0x87992f,0xeab340,0xbacd46]
    stack(6,[[0,-.2,0,.095],[0,.27,0,.046,0x594537],[.04,.72,0,.023,0x786048]])
    for(let i=0;i<11;i+=far?3:1){
      const a=i*2.4,t=i/11,r=.32*(1-t),x=r*Math.cos(a),z=r*Math.sin(a),y=.45+t*.47
      stack(4,[[0,y-.25,0,.027],[x,y,z,.012,0x594c38]])
      const w=.16+rand()*.085,leaf=tones[i%3]
      stack(far?5:8,[[x,y-.1,z,w*.46],[x,y,z,w,0x44541c],[x,y+.091,z,w*.84,leaf],[x,y+.16,z,w*.43,leaf]],.42)
      for(let k=0;k<(far?0:28);k++){
        const b=k*2.4,h=rand(),d=w*(1-h*h*.65),u=x+d*Math.cos(b),v=z+d*Math.sin(b),l=y+.167*h
        tri([u-.044,l,v-.034],[u+.031,l+.044,v+.043],[u+.073*Math.cos(b),l-.077,v+.073*Math.sin(b)],leaf,.52+h*.9)
      }
    }
  }else if([0,9,15].includes(id)){
    const h=[.69,.29,.48][[0,9,15].indexOf(id)]
    stack(7,[[0,-.2,0,.055],[0,h*.34,0,.046,0x533021],[.054,h*.82,0,.031,0xb17d49],[.04,h,0,.058,0x805131]])
    for(let i=0;i<23;i+=far?2:1){
      const t=i/23,a=i*2.4,r=(.49-.26*t)*(.84+rand()*.28)
      const leaf=(u,v,y=0)=>[.04+r*u*Math.cos(a)-v*Math.sin(a),h+(.24+t*.34)*u-(id===9?.26:.51)*u*u+y,r*u*Math.sin(a)+v*Math.cos(a)]
      const shade=[0x728437,0x9dac43,0x418258,0x9c733a][i%4]
      for(let j=0;j<6;j+=far?2:1){
        const u=j/6,end=u+(far?2:1)/6
        const width=(id===15?.116:id===9?.03:.071)*Math.sin(Math.PI*(u+.08))
        for(const side of [-1,1]){
          const l=leaf(u+.12,width*side,-.048)
          tri(leaf(u,0),l,leaf(end,0),shade,.68+t*.61)
          if(!far)tri(l,leaf(end,0),leaf(end+.085,width*.71*side,-.042),shade,1.1)
        }
      }
    }
  }else if(id===5||id===11){
    for(const side of [-1,1]){
      const x=side*.32
      stack(far?5:8,[[x,-.29,0,.29],[x,.12,0,.23,0x833d2a],[x,.49,0,.15,0xb65336],
        [x,.57,0,.17,0xde8950],[x,.68,0,.14,0x9c4227],[x,.8,0,id===5?.21:.267,0xe49557],
        [id===5?x*.62:x,.89,0,.23,0xa55538],[id===5?x*.6:x,.93,0,.2,0xd99960]],.24)
    }
    if(id===5)stack(9,[[0,.72,0,.15],[0,.79,0,.35,0x8e4323,.49],[0,.92,0,.39,0xd88451,.5],[0,.97,0,.27,0xe9aa6c,.63]])
  }else{
    const basalt=id===2||id===7||id===13
    const pale=id===10?0xffcbc3:id===4?0xe2fff4:0xaeebff
    const dark=id===10?0xad6268:id===4?0x73a49d:0x3372a2
    for(let i=0;i<(far?4:8);i++){
      const a=i*2.4,x=.107*Math.sqrt(i)*Math.cos(a),z=.107*Math.sqrt(i)*Math.sin(a)
      const h=(1-.079*i)*(.78+rand()*.31),w=id===6?.24:id===12?.177:id===1?.104:.124
      const lean=id===7||id===1?1.32:id===13?.03:.57
      const u=x*(1+lean),v=z*(1+lean)
      if(basalt){
        const cap=id===7?.17:.89
        stack(6,[[x,-.26,z,w],[x,.15,z,w,0x322735],[u*.96,h*.62,v*.96,w*.95,0x51494c],
          [u,h*.69,v,w,0x211721],[u,h*.72,v,w*.94,id===13?0x866255:0xff6523],
          [u,h,v,w*cap,id===7?0x373447:0x625557],[u,h+.02,v,w*cap*.65,0x817772],
          [u,h+.025,v,w*cap*.53,id===2?0xff7825:0x423338]],.12)
      }else{
        const d=id===12?.31:id===6?.59:.76
        const H=h*(id===6?.46:1)
        stack(id===4?4:5,[[x,-.22,z,w,0,d],[x,H*.25,z,w,dark,d],[u,H*.73,v,w*.9,pale,d],
          [u,H*.81,v,w*.87,0xfaffff,d],[u,H*.92,v,w*.83,pale,d],[u+.031,H,v,w*(id===6?.69:.09),0xffffff,d]],.17)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}

// Keep the additional scenery out of combat sites, roads and spawn zones.
// A separate seed preserves the layout of the existing rocks and vegetation.
export function grow(m,mesh,put,obstacles){
  const forest=m.biome==='Forest',desert=m.biome==='Desert',stone=m.biome==='Badlands'
  let state=239747+173*m.id
  const roll=()=> (state=state*16807%2147483647)/2147483647
  const col=new T.Color()
  const sites=[...m.clearings,...m.pads,...m.gates,...m.posts,...m.stations,...m.signals,
    ...m.veins,...m.route.caches,...m.vents,...m.relays,...m.cover]
  const occupied=[]
  for(let i=0;i<1500;i++){
    const x=roll()*358+1,z=roll()*358+1,y=m.height(x,z),wet=m.moisture(x,z)
    const slope=Math.hypot(m.height(x+.7,z)-m.height(x-.7,z),m.height(x,z+.7)-m.height(x,z-.7))
    if(obstacles[360*Math.floor(z)+Math.floor(x)])continue
    if(slope>.83 || (forest&&(y<-1.07||wet>.57)) || (stone&&y<.75))continue
    // Gaps between colonies leave the low ground open.
    if(!desert&&!forest&&!stone&&Math.sin(.134*x+.044*z)+Math.cos(.23*z-.071*x)<-.03)continue
    if(stone&&roll()<.52)continue
    if(desert&&wet<.19&&roll()<.69)continue
    const size=(.51+.49*roll())*(forest?4.8:stone?5.4:desert?4.35:3.1)
    const radius=.72*size
    if(m.route.offset(x,z)<4.3+radius||m.starts.some(p=>Math.hypot(x-p.x,z-p.z)<26+radius)||
      sites.some(p=>(x-p.x)**2+(z-p.z)**2<(7+radius)**2)||
      occupied.some(p=>(x-p.x)**2+(z-p.z)**2<(radius+p.r)**2))continue
    occupied.push({x,z,r:radius})
    const angle=roll()*tau
    const tint=col.set(0xffffff).multiplyScalar(.64+roll()*.55)
    if(forest&&roll()<.47)tint.multiply(new T.Color(0x93d575))
    const wide=1+.13*Math.sin(x*1.64+z*.62)
    put(mesh,x,y,z,size*wide,size*(.72+.49*roll()),size/wide,tint,angle)
  }
}

// Bend the crowns and grasses with the simulation clock, keeping roots fixed.
// The same motion is applied to shadows. Geological specimens stay rigid.
export function weather(mesh,phase,climate,tile,regional=false){
  const wind=`
    vec2 place=instanceMatrix[3].xz;
    float gust=sin(dot(place,vec2(.21,.16))+season*1.68);
    // Vary branch spread and mineral fans using the instance location. Keep
    // the feet anchored and use the same profile in the shadow pass.
    float identity=dot(place,vec2(.837,.61));
    float habit=sin(identity+position.y*2.4+position.z);
    transformed.xz*=1.+.132*habit;
    transformed.y*=1.+.097*sin(identity+position.x*4.1);
    transformed.x+=.064*max(position.y,0.)*sin(identity);
    float heightWeight=max(0.,position.y);
    float bend=(.018*gust+.009*sin(season*3.1+place.x+position.z*3.))*heightWeight*heightWeight;
    transformed.xz+=breeze.xy*bend*(${regional?'breeze.z':'1.'});
  `
  const deform=shader=>{
    shader.uniforms.season=phase
    shader.uniforms.breeze=climate
    shader.vertexShader='uniform float season; uniform vec4 breeze; varying vec3 samplePoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n samplePoint=(instanceMatrix*vec4(position,1.)).xyz;\n'+wind)
  }
  const key=()=>regional?'regionalWind':'grassWind'
  const depth=mesh.customDepthMaterial=new T.MeshDepthMaterial({
    depthPacking:T.RGBADepthPacking,map:mesh.material.map,alphaTest:mesh.material.alphaTest
  })
  depth.onBeforeCompile=deform
  depth.customProgramCacheKey=mesh.material.customProgramCacheKey=key
  mesh.material.onBeforeCompile=shader=>{
    deform(shader)
    shader.uniforms.detailTile={value:tile}
    shader.fragmentShader='uniform sampler2D detailTile; uniform vec4 breeze; varying vec3 samplePoint;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=samplePoint.xz+samplePoint.y*vec2(.41,.78);
      vec4 flake=texture2D(detailTile,st*.27);
      vec4 ribs=texture2D(detailTile,vec2(samplePoint.x+.63*samplePoint.z,samplePoint.y)*vec2(.54,.078));
      float sunward=smoothstep(.14,.82,ribs.g+.22*(flake.r-.5));
      float vein=1.-smoothstep(.025,.112,ribs.b);
      diffuseColor.rgb*=mix(vec3(.64,.69,.66),vec3(1.21,1.16,.98),sunward);
      diffuseColor.rgb*=1.-.19*vein;
      float frost=smoothstep(.35,.81,flake.g+.16*flake.r);
      diffuseColor.rgb*=.69+.61*flake.g+.27*(flake.a-.5);
      ${regional?`
        float striation=sin(samplePoint.y*21.+flake.r*3.+samplePoint.x);
        diffuseColor.rgb*=1.+(1.-breeze.z)*(.105*striation-.34*(1.-smoothstep(.02,.12,flake.b)));
      `:`
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.79,.88),breeze.w*frost*.85);
      `}
    `)
  }
}
