import * as T from './assets/three.js'
import {strata} from './geology.js'

// Baked vertex colours carry the mineral bands and the dark undersides of boughs.
function shape(draw) {
  const vertices=[],colors=[]
  const tri=(a,b,c,tint)=>{
    vertices.push(...a,...b,...c)
    const color=new T.Color(tint)
    for(let i=0;i<3;i++) colors.push(color.r,color.g,color.b)
  }
  draw(tri)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}
export function crag(angular=false) {
  return shape(tri=>{
    const rings=angular?[[-.36,1],[.18,.91],[.6,.81],[.94,.72],[1,.62]]:
      [[-.36,1],[.21,.95],[.38,.78],[.45,.89],[.74,.81],[.94,.64],[1,.45]]
    const n=angular?6:8
    let last
    for(const [j,[y,r]] of rings.entries()){
      const row=Array.from({length:n},(_,i)=>{
        const a=i*2*Math.PI/n
        const size=r*(1+.14*Math.sin(23*i)+.074*Math.sin(i+j*2))
        return [size*Math.cos(a)+y*.16,y+.065*Math.cos(9*i+j*.6),size*Math.sin(a)]
      })
      for(let i=0;i<n;i++){
        const k=(i+1)%n
        if(last){
          const color=[0,0xa5a4a0,0xdbd7d1,0x999190,0xe2dad4,0xc1b6ac,0xf7f4ed][j]
          tri(last[i],row[i],row[k],color)
          tri(row[k],last[k],last[i],color)
        }
        if(j===rings.length-1)tri(row[i],[.16,1.02,0],row[k],0xffffff)
      }
      last=row
    }
  })
}
export function canopy(tree){
  return shape(tri=>{
    if(tree)for(let i=0;i<5;i++){
      const foot=a=>[.034*Math.cos(a),-.14,.034*Math.sin(a)]
      tri(foot(i*1.257),[0,.8,0],foot((i+1)*1.257),0x896443)
    }
    for(let i=0;i<(tree?33:9);i++){
      const t=i/(tree?33:9),a=i*2.4,c=Math.cos(a),s=Math.sin(a)
      const r=tree?.31*(1-t*.84)*(.89+.15*Math.sin(i*4)):.52*(1-t*.9)
      const w=tree?r*.52:.069
      const h=tree?.16+.76*t:0
      const top=[0,tree?h+.15:-.12,0]
      const toe=[r*c,tree?h-.083*(1-t):.44+t*.58,r*s]
      const left=[r*.53*c-s*w,h,r*.53*s+c*w],right=[r*.53*c+s*w,h,r*.53*s-c*w]
      const tone=tree?(i%3===0?0xb1ba99:t>.6?0xfdfbd6:0xd9e2cb):0xfffcd6
      tri(top,left,toe,tone)
      tri(top,toe,right,0x98ac88)
    }
  })
}

const rockColors=[0x845443,0x9fd2e0,0x473c3d,0x666b50,0xe8ded3,0xb55432,
  0xbdd7e7,0x3d3336,0x657055,0xb16233,0xe6d1c6,0xb1673b,0x78c2d6,0x503f3a,0x76724e,0x895338]
export function scatter(m,layers,put,rand){
  const {rocks,ridges,trees,tufts,scree}=layers
  const [, , , , ,wind,density]=strata[m.id]
  const ice=m.biome==='Tundra',ash=m.biome==='Volcanic',salt=m.biome==='Salt'
  const woods=m.biome==='Forest',desert=m.biome==='Desert'
  const sites=[...m.vents,...m.stations,...m.signals,...m.pads,...m.gates,...m.posts,
    ...m.veins,...m.route.caches,...m.relays,...m.cover,...(m.domes||[])]
  const clear=(x,z,r)=> m.route.offset(x,z)>3.82+r &&
    !sites.some(p=>(x-p.x)**2+(z-p.z)**2<(4.4+r)**2) &&
    m.starts.every(p=>(x-p.x)**2+(z-p.z)**2>((m.size===360?25:16)+r)**2)
  const col=new T.Color()
  const add=(mesh,x,z,w,h,d,color,angle,lean=0)=>{
    if(mesh.count>=mesh.instanceMatrix.count || !clear(x,z,w))return
    put(mesh,x,m.height(x,z)-.05*h,z,w,h,d,col.set(color).multiplyScalar(.53+rand()*.64),angle,lean)
  }
  for(let i=0;i<820*density*(m.size/180)**2;i++){
    const X=rand()*(m.size+18)-9,Z=rand()*(m.size+18)-9
    const edge=Math.min(X,Z,m.size-X,m.size-Z)<5
    const y=m.height(X,Z)
    const high=y>1.45||edge
    const size=edge?2.2+rand()*2.6:high?.66+rand()*1.28:.18+rand()*.48
    const w=wind+(rand()-.5)*1.72
    if(!clear(X,Z,.25))continue
    if(woods){
      const cluster=Math.sin(X*.18+Z*.23)+Math.sin(Z*.39+X*.051)
      if(cluster>.23||edge||high)for(let j=0;j<6;j++){
        const h=(.86+rand()**2*3.68)*(edge?1.41:y<-2?.68:1)
        add(trees,X+rand()*7-3.5,Z+rand()*7-3.5,h,h,h,
          [0x215237,0x3e6535,0x638036,0x294e38,0x789244][(rand()*5)|0],rand()*6)
      }
    }else if(high||rand()<(ice?.19:salt?.067:.1)){
      const count=ash?6:ice?4:3
      for(let j=0;j<count;j++){
        const scale=size*(1-j/(count+1)),r=scale*(ice?.42:ash?.53:salt?.32:1.06)
        const h=scale*(.71+rand()*.92)*(ice?1.53:desert?.71:m.id===5?1.8:1)
        add(ice||ash||salt?ridges:rocks,X+size*(.57*j*Math.cos(w)+rand()-.5),Z+size*(.57*j*Math.sin(w)+rand()-.5),
          r,h,r*(ice?1.9:1.04),rockColors[m.id],w+rand()*.46,ice||salt?rand()*.55-.275:0)
      }
    }
    for(let j=0;j<6;j++){
      const x=X+rand()*6-3,z=Z+rand()*6-3
      const r=(rand()**3+.18)*Math.min(size,.83)
      add(scree,x,z,r,r*(rand()*.52+.34),r*.77,rockColors[m.id],rand()*6)
      if(woods||desert||m.biome==='Badlands'){
        const s=(woods?.27:.16)+rand()*.46
        add(tufts,x+.33,z+.16,s,s,s,woods?0x91a748:0xe1b562,rand()*6)
      }
    }
  }
}

// Project rock detail in world space so neighbouring fragments share bedding.
export function stoneFinish(mesh,tile){
  mesh.material.onBeforeCompile=s=>{
    s.uniforms.mineralMap={value:tile}
    s.vertexShader='varying vec3 strataPosition;\n'+s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n strataPosition=(instanceMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 strataPosition; uniform sampler2D mineralMap;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=strataPosition.xz+strataPosition.y*vec2(.32,.82);
      vec4 chips=texture2D(mineralMap,p*.126);
      float band=strataPosition.y*2.4+chips.g*.37+sin(p.x+p.y)*.16;
      float joint=1.-smoothstep(.008,.155,abs(fract(band)-.38));
      float flake=1.-smoothstep(.02,.17,chips.b);
      diffuseColor.rgb*=max(.21,.77+.58*chips.g+.18*sin(6.28*band)-.38*joint-.33*flake);
    `)
  }
}

// Climate-specific silhouettes. Vary the cross-section with height so ledges,
// prismatic ice, basalt joints and eroded sandstone have distinct profiles.
export function formation(kind){
  return shape(tri=>{
    const rings=[
      [[-.22,.9],[.17,1],[.34,.57],[.49,.73],[.54,.56],[.74,.37],[.8,.13]],
      [[-.22,.87],[.44,.9],[.92,.38],[1.09,.04]],
      [[-.18,1],[.18,.97],[.77,.92],[.94,.83],[1,.66]],
      [[-.13,1],[.22,.84],[.56,.85],[.94,.58],[1,.12]],
      [[-.21,1],[.21,.89],[.28,1.04],[.38,.91],[.47,.73],[.53,.75]],
      [[-.15,1],[.14,.74],[.49,.68],[.62,.44],[.74,.49],[.82,.91],[.98,.77],[1,.47]]
    ][kind]
    const n=kind===2?6:kind===1?5:9
    for(let j=1;j<rings.length;j++){
      const vertex=(k,i)=>{
        const [y,r]=rings[k],a=i/n*6.283185
        const w=r*(1+.115*Math.cos(3*a+kind)+.067*Math.sin(7*a+k))
        return [Math.sin(a)*w+y*(kind===1?.31:.076),y+Math.sin(a*2+.34)*.056,Math.cos(a)*w]
      }
      for(let i=0;i<n;i++){
        const a=vertex(j-1,i),b=vertex(j-1,i+1),c=vertex(j,i),d=vertex(j,i+1)
        const col=kind===1?(i%2?0x85c5ee:0xe3faff):rings[j][1]>rings[j-1][1]?0x776154:j%2?0xf5eee1:0xc2b8ae
        tri(a,b,c,col);tri(b,d,c,col)
        if(j===rings.length-1)tri(c,d,[0,rings[j][0]+.035,0],0xffffff)
      }
    }
  })
}
export function understory(){
  return shape(tri=>{
    for(let i=0;i<17;i++){
      const a=i*2.4,c=Math.cos(a),s=Math.sin(a),h=.32+(i%5)*.13
      const leaf=(r,y,offset)=>[r*c-offset*s,y,r*s+offset*c]
      const base=[0,-.12,0],tip=leaf(.61-h*.3,h*.84,0)
      const l=leaf(.27,h*.69,-.084),r=leaf(.27,h*.65,.084),spine=leaf(.29,h*.77,0)
      tri(base,l,spine,0x758062);tri(base,spine,r,0x9ba176)
      tri(l,tip,spine,0xc9d5a2);tri(spine,tip,r,0xfbfcd2)
    }
  })
}
export function habitats(m,l,put,rand){
  const biome=['Desert','Tundra','Volcanic','Forest','Salt','Badlands'].indexOf(m.biome)
  const sites=[...m.veins,...m.pads,...m.signals,...m.posts,...m.stations,...m.gates,...m.route.caches,...m.vents,...m.relays,...m.cover,...(m.domes||[])]
  const free=(x,z,w)=>m.route.offset(x,z)>4.5+w&&
    !m.starts.some(p=>(p.x-x)**2+(p.z-z)**2<(26+w)**2)&&
    !sites.some(p=>(p.x-x)**2+(p.z-z)**2<(7+w)**2)
  const hue=new T.Color()
  const tint=[0xc98754,0xbfe4ff,0x42363c,0x788668,0xe6e9ec,0xba623d][biome]
  const wind=strata[m.id][5]
  for(let i=0;i<1100;i++){
    const x=rand()*368-4,z=rand()*368-4,h=m.height(x,z)
    const damp=m.moisture(x,z)
    const exposure=Math.abs(m.height(x+1,z)-m.height(x-1,z))+Math.abs(m.height(x,z+1)-m.height(x,z-1))
    if((biome===3||biome===0||biome===5)&&exposure<1.3&&rand()<damp+.22){
      for(let j=0;j<9;j++){
        const X=x+rand()*8-4,Z=z+rand()*8-4,r=.29+rand()**2*(biome===3?1.32:.73)
        if(free(X,Z,r))put(l.brush,X,m.height(X,Z),Z,r,r,r,hue.set(biome===3?0x90b451:damp>.5?0x8d9950:0xba8745).multiplyScalar(.55+rand()*.65),rand()*6)
      }
    }
    if(h<1.6&&exposure<1.34&&rand()>.07)continue
    const scale=(.53+rand()**2*1.45)*Math.min(1.55,.85+exposure*.22)
    for(let j=0;j<5;j++){
      const angle=j*2.4+wind,dx=Math.cos(angle)*Math.sqrt(j),dz=Math.sin(angle)*Math.sqrt(j)
      const X=x+dx*scale,Z=z+dz*scale,w=scale*(1.16-j*.165)*(biome===2?.55:1)
      if(!free(X,Z,w))continue
      const y=m.height(X,Z),height=w*[.88,1.92,2.53,1.07,.68,1.91][biome]*(.95+rand()*.32)
      put(l.columns,X,y-.19*height,Z,w,height,w*.8,hue.set(tint).multiplyScalar(.7+.5*rand()),angle,biome===1?.28*dx:0)
    }
  }
}
