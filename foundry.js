import * as T from './assets/three.js'

// One shared 2K sheet. The upper three rows carry interchangeable plates.
// The last row holds individual stencils in roster order.
function sheet(structure) {
  const el=document.createElement('canvas')
  el.width=el.height=2048
  const g=el.getContext('2d')
  let seed=structure?71023:34001
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647
  const rect=(c,...args)=>{g.fillStyle=c;g.fillRect(...args)}
  const line=(c,w,...p)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath()
    for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.stroke()
  }
  const tex=new T.CanvasTexture(el)
  tex.anisotropy=4
  if(!g.beginPath)return tex
  rect('#aaa',0,0,2048,2048)
  for(let j=0;j<12;j++){
    g.save();g.translate(j%4*512,Math.floor(j/4)*512)
    g.beginPath();g.rect(0,0,512,512);g.clip()
    rect('#dcdcdc',0,0,512,512)
    for(let k=0;k<56;k++){
      const a=rnd()*510,b=rnd()*510
      let r=g.createRadialGradient(a,b,0,a,b,90*rnd()+8)
      r.addColorStop(0,'#30291d2a');r.addColorStop(1,'#20181000')
      rect(r,0,0,512,512)
    }
    const edge=[11,42,42,11,470,11,501,42,501,470,470,501,42,501,11,470,11,42]
    const paths=[edge]
    if(j%3!==0)paths.push([11,152,104,152,136,120,382,120,408,146,501,146])
    if(j%4===0)paths.push([316,11,316,205,364,253,364,501])
    if(j%4===1)paths.push([11,335,125,335,149,359,342,359,369,332,501,332])
    for(const p of paths){
      line('#201c172d',20,...p);line('#11151bc9',6,...p)
      line('#fff9',2,...p.map((v,i)=>i%2?v+4:v))
    }
    for(const x of [49,463])for(const y of [49,463,251]){
      for(const [r,c,dy] of [[15,'#0003',2],[11,'#383839',0],[8,'#ddd',0],[6,'#8c8881',1],[4,'#222',0]]){
        g.fillStyle=c;g.beginPath();g.arc(x,y+dy,r,0,7);g.fill()
      }
    }
    if(j%3===1||j===8){
      for(let k=0;k<6;k++){
        const x=312+k*20
        line('#fafafa',11,x,228,x-18,301);line('#202226',13,x,223,x-18,295)
      }
    }
    if(j%3===2){
      rect('#333638',93,418,148,38)
      for(let k=0;k<6;k++)line('#ddd',12,100+k*23,454,118+k*23,420)
    }
    for(let k=0;k<6100;k++){
      const x=rnd()*512,y=rnd()*512
      rect(rnd()<.49?'#251d1748':'#ffffff70',x,y,1+rnd()**6*12,.4+rnd()*1.7)
    }
    for(let k=0;k<170;k++){
      const x=rnd()*512,y=rnd()*512
      line('#1618193d',1+rnd(),x,y,x+rnd()*55,y+rnd()*13)
    }
    for(let k=0;k<4;k++){
      g.rotate(Math.PI/2);g.translate(0,-512)
      for(let n=0;n<220;n++)rect(rnd()>.44?'#130e0c36':'#fff9',rnd()*512,rnd()**4*22,rnd()*27,rnd()*6)
    }
    g.restore()
  }
  // Randomized scuffing breaks up uninterrupted painted and machined areas.
  const finish=g.getImageData(0,0,2048,1536)
  for(let i=0;i<finish.data.length;i+=4){
    const v=(rnd()-.57)*49
    for(let ch=i;ch<i+3;ch++)finish.data[ch]+=v
  }
  g.putImageData(finish,0,0)
  // The lower strip carries one ID per structure. IDs stay legible on the
  // service hatch even when a vehicle and its factory share a faction.
  const per=structure?21:35
  for(let j=0;j<4*per;j++){
    const x=j%16*128,y=1536+Math.floor(j/16)*56
    rect('#151a22',x,y,128,56);rect('#ddd',x+5,y+5,5,46)
    g.font='bold 43px sans-serif';g.fillStyle='white'
    g.fillText('BVAM'[Math.floor(j/per)]+(structure?' / ':'-')+String(j%per+1).padStart(2,'0'),x+15,y+43,106)
  }
  return tex
}
const metals=new Map()
export function foundry(structure=false){
 if(metals.has(structure))return metals.get(structure)
 const map=sheet(structure)
 const metal=new T.MeshStandardMaterial({map,vertexColors:true,bumpMap:map,bumpScale:.0019,roughness:.47,metalness:.26})
 metal.onBeforeCompile=s=>{
   s.vertexShader='attribute vec4 finish; varying vec4 vFinish;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFinish=finish;')
   s.fragmentShader='varying vec4 vFinish;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
     #include <color_fragment>
     float wear = vFinish.x;
     float emitter = vFinish.y;
     float steel = vFinish.z;
     float grit = sampledDiffuseColor.r;
     float chip = smoothstep(.81,.99,grit)*wear;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.52,.53),.61*chip);
     diffuseColor.rgb*=1.+.21*wear;
     float pitting=smoothstep(.40,.96,grit);
     diffuseColor.rgb*=.48+.66*pitting;
     float edgeGlow=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
     diffuseColor.rgb+=vec3(.073,.094,.107)*pow(edgeGlow,4.);
     totalEmissiveRadiance+=vColor.rgb*emitter*.63;
   `)
   .replace('#include <normal_fragment_begin>',`
     metalnessFactor = clamp(steel+chip*.45,0.,.92);
     roughnessFactor = clamp(vFinish.w + (.74-grit)*.39 - .13*wear,.14,.85);
     #include <normal_fragment_begin>
   `)
   .replace('#include <opaque_fragment>',`
     // Broad sky and strip reflections in world space also work off the battlefield.
     vec3 ref=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
     float gleam=pow(max(0.,dot(ref,normalize(vec3(.7,.52,.2)))),mix(125.,5.,roughnessFactor));
     float horizon=1.-smoothstep(.03,.24+roughnessFactor*.3,abs(ref.y-.17));
     float fres=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),4.);
     outgoingLight+=vec3(.62,.80,1.)*(.08+steel*.57+fres*.46)*(.15*max(0.,ref.y)+.32*horizon+gleam)*(.32+.68*grit);
     #include <opaque_fragment>
   `)
 }
 metals.set(structure,metal)
 return metal
}

// Assign UVs in part space so panel fasteners follow the local plate even on swept wings.
export function finishPart(a,k,type,j,id,w,h,l,kind,uv,finish){
 const X=a.position.getX(k),Y=a.position.getY(k),Z=a.position.getZ(k)
 const x=Math.abs(a.normal.getX(k)),y=Math.abs(a.normal.getY(k)),z=Math.abs(a.normal.getZ(k))
 const top=y>x&&y>z,side=!top&&x>z
 const u=side?Z:X,v=top?-Z:Y
 if(kind===5){
   uv.push(((id%16)*128+64+u*125)/2048,1-(1536+Math.floor(id/16)*56+28-v*54)/2048)
 }else{
   const slot=(j+(top?4:side?7:0))%12
   const full=(side?l:w)>.27&&(top?l:h)>.19&&type!==1
   const span=full?.924:.235
   uv.push((slot%4+.5+u*span)/4,1-(Math.floor(slot/4)+.5-v*span)/4)
 }
 const edge=type===0||type===5?1-Math.pow(Math.max(x,y,z),7):0
 finish.push(edge,kind===1?1:0,[.32,.08,.16,.76,.56,.16][kind],[.5,.21,.65,.34,.17,.6][kind])
}
