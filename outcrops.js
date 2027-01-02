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
    const n=angular?10:14
    let last
    for(const [j,[y,r]] of rings.entries()){
      const row=Array.from({length:n},(_,i)=>{
        const a=i*2*Math.PI/n
        const size=r*(1+.148*Math.sin(23*i)+.067*Math.sin(i+j*2)+.052*Math.cos(8*i-j*.48))
        return [size*Math.cos(a)+y*.16,y+.087*Math.cos(9*i+j*.6)+.074*Math.sin(i-j*.38),size*Math.sin(a)]
      })
      for(let i=0;i<n;i++){
        const k=(i+1)%n
        if(last){
          const color=[0,0x83786c,0xcec2ad,0xaa9c89,0xc2b8ac,0xc1b6ac,0xf7f4ed][j]
          tri(last[i],row[i],row[k],color)
          tri(row[k],last[k],last[i],color)
        }
        if(j===rings.length-1)tri(row[i],[.16,1.02,0],row[k],0xffffff)
      }
      last=row
    }
  })
}
export function grass(){
  return shape(tri=>{
    for(let i=0;i<16;i++){
      const t=i/16,a=i*2.4,c=Math.cos(a),s=Math.sin(a),r=.5*(1-t*.89)
      const tip=[r*c,.36+t*.63,r*s],left=[r*.21*c-s*.034,-.1,r*.21*s+c*.034]
      const right=[r*.21*c+s*.034,-.1,r*.21*s-c*.034]
      tri(left,tip,right,i%2?0xfffcd6:0xb2ab75)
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
    ...m.veins,...m.route.caches,...m.relays,...m.cover,...(m.clearings||[])]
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
        const h=(1.32+rand()**2*4.03)*(edge?1.41:y<-2?.68:1)
        add(trees,X+rand()*7-3.5,Z+rand()*7-3.5,h,h,h,
          [0x215237,0x3e6535,0x779552,0x345d47,0x9faa56][(rand()*5)|0],rand()*6)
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
export function stoneFinish(mesh,tile,cap){
  // Apply identical deformation in the colour and shadow passes.
  const warp=`
      float seed=dot(instanceMatrix[3].xz,vec2(.231,1.091));
      transformed.xz*=1.+.083*sin(position.y*5.1+seed+position.zx*2.8);
      transformed.y+=.096*position.x*sin(seed)+.096*position.z*cos(1.71*seed);
      transformed.x+=.113*position.y*cos(seed);
    `

  mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  mesh.customDepthMaterial.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+warp)
  }
  mesh.material.onBeforeCompile=s=>{
    s.uniforms.rockCap=cap
    s.uniforms.mineralMap={value:tile}
    s.vertexShader='varying vec3 strataPosition;\n'+s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n'+warp+' strataPosition=(instanceMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader='varying vec3 strataPosition; uniform sampler2D mineralMap; uniform vec3 rockCap;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=strataPosition.xz+strataPosition.y*vec2(.32,.82);
      vec4 flakes=texture2D(mineralMap,(strataPosition.zy+strataPosition.x*.472)*.31);
      vec4 grit=texture2D(mineralMap,p*.68);
      vec4 fissures=texture2D(mineralMap,p*.052+flakes.gr*.019+grit.rg*.004);
      float crevice=1.-smoothstep(.013,.126,fissures.b);
      vec4 chips=texture2D(mineralMap,p*.126);
      float band=strataPosition.y*1.6+chips.g*.42+sin(p.x+p.y)*.16+.19*flakes.g+.06*grit.g;
      float joint=1.-smoothstep(.008,.155,abs(fract(band)-.38));
      float flake=1.-smoothstep(.02,.17,chips.b);
      float top=abs(normalize(cross(dFdx(strataPosition),dFdy(strataPosition))).y);
      // Triplanar breakup preserves fissures across vertical cliff faces.
      vec3 planes=abs(normalize(cross(dFdx(strataPosition),dFdy(strataPosition))));
      vec3 weights=planes*planes;
      vec4 bedrock=texture2D(mineralMap,strataPosition.zy*vec2(.119,.207))*weights.x+
        texture2D(mineralMap,strataPosition.xy*vec2(.119,.207))*weights.z+chips*weights.y;
      float split=1.-smoothstep(.016,.093,bedrock.b);
      float patina=smoothstep(.3,.71,fissures.g+.22*flakes.r-.12);
      diffuseColor.rgb*=mix(vec3(.79,.78,.76),vec3(1.14,1.075,.94),patina);
      float cap=smoothstep(.54,.94,top+.27*(patina-.5)+.31*(flakes.g-.5));
      float frost=smoothstep(.61,.93,rockCap.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,rockCap,cap*(.23+.49*frost));
      diffuseColor.rgb*=.81+.38*bedrock.g-.34*split;
      diffuseColor.rgb+=rockCap*.13*joint*patina*(1.-top);
      diffuseColor.rgb*=1.-.23*(1.-cap)*smoothstep(.25,.87,grit.g);
      diffuseColor.rgb*=max(.14,.73+.64*chips.g+.115*sin(6.28*band)-.24*joint-.32*flake-.53*crevice+.65*(flakes.g-.5)+.69*(grit.r-.5)+.28*(grit.a-.5));
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+.19*vec3(bedrock.gr-.5,-split)+.28*vec3(grit.rg-.5,flakes.g-.5)+.17*vec3(chips.gr-.5,0.));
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
    // The taller seed stalks make clustered undergrowth readable between
    // pines and palms. Draw them in the same instance as the leaf rosette.
    for(let j=0;j<4;j++){
      const a=j*2.4,x=.27*Math.cos(a),z=.27*Math.sin(a),h=.67+.12*j
      tri([-.018,0,0],[.018,0,.04],[x,h,z],0xada752)
      for(let k=0;k<4;k++){
        const b=k*1.571+a
        const petal=(r,v,t)=>[x+r*Math.cos(b)+v*Math.sin(b),h+t,z+r*Math.sin(b)-v*Math.cos(b)]
        tri([x,h,z],petal(.133,.066,.042),petal(.135,-.062,.067),k%2?0xffb044:0xfff1ae)
      }
    }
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
  const sites=[...m.veins,...m.pads,...m.signals,...m.posts,...m.stations,...m.gates,...m.route.caches,...m.vents,...m.relays,...m.cover,...(m.clearings||[])]
  const free=(x,z,w)=>m.route.offset(x,z)>4.5+w&&
    !m.starts.some(p=>(p.x-x)**2+(p.z-z)**2<(26+w)**2)&&
    !sites.some(p=>(p.x-x)**2+(p.z-z)**2<(7+w)**2)
  const hue=new T.Color()
  // Alpine copses and short reeds occupy sheltered shoulders, clear of sites.
  if(biome===1||biome===3){
    let state=91+417*m.id
    const roll=()=> (state=state*16807%2147483647)/2147483647
    for(let i=0;i<1100;i++){
      const x=roll()*360,z=roll()*360,damp=m.moisture(x,z)
      if(biome===1?(damp>.31||m.height(x,z)<.5||i%4!==0):(damp<.28||damp>.73))continue
      for(let j=0;j<7;j++){
        const X=x+roll()*6-3,Z=z+roll()*6-3,h=biome===1?.87+roll()*2.9:.27+roll()*.94
        if(!free(X,Z,h*.43))continue
        const c=biome===1?(j%2?0x738e92:0xb1c7b8):(j%3?0x879644:0xba9c58)
        put(biome===1?l.trees:l.tufts,X,m.height(X,Z),Z,h*.78,h,h*.86,hue.set(c),roll()*6.28)
      }
    }
  }
  const tint=[0xc98754,0xbfe4ff,0x42363c,0x788668,0xe6e9ec,0xba623d][biome]
  const wind=strata[m.id][5]
  for(let i=0;i<1100;i++){
    const x=rand()*368-4,z=rand()*368-4,h=m.height(x,z)
    const damp=m.moisture(x,z)
    const exposure=Math.abs(m.height(x+1,z)-m.height(x-1,z))+Math.abs(m.height(x,z+1)-m.height(x,z-1))
    if((biome===3||biome===0||biome===5)&&exposure<1.3&&rand()<damp+.22){
      for(let j=0;j<9;j++){
        const X=x+rand()*8-4,Z=z+rand()*8-4,r=.39+rand()**2*(biome===3?1.39:1.04)
        if(free(X,Z,r))put(l.brush,X,m.height(X,Z),Z,r,r,r,hue.set(biome===3?0xb3d575:damp>.5?0xa6b563:0xe1a955).multiplyScalar(.55+rand()*.65),rand()*6)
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

// Broken prismatic ore with dark host rock, translucent-looking bands and a
// chisel termination. Same footprint and cyan identifier as the original vein.
export function oreShard(){
  return shape(tri=>{
    const row=(i,y,r)=>[r*Math.cos(i*Math.PI/3)+.09*y,y,r*Math.sin(i*Math.PI/3)]
    const rings=[[-.54,.56],[-.19,.484],[-.15,.36],[.12,.319],[.144,.323],[.352,.31]]
    for(let i=0;i<6;i++){
      const j=i+1
      for(let k=1;k<rings.length;k++){
        const a=row(i,...rings[k-1]),b=row(j,...rings[k-1]),c=row(i,...rings[k]),d=row(j,...rings[k])
        const tint=[0,0x274059,0x469ba9,i%2?0x5a9eb1:0xb0faff,0xe1ffff,0x8bd5ee][k]
        tri(a,c,b,tint);tri(c,d,b,tint)
      }
      const base=row(i,-.39,.61),peak=row(i,-.11,.47)
      tri(base,peak,row(j,-.32,.62),i%2?0x3a5160:0x567381)
      tri(peak,row(j,-.18,.48),row(j,-.32,.62),0x2d4a58)
      tri(row(i,.352,.31),[.132,.57,-.05],row(j,.352,.31),i%2?0xffffff:0xbaf5ff)
    }
  })
}
