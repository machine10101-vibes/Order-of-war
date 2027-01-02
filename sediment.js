import * as T from './assets/three.js'
import {strata} from './geology.js'

// A seamless tile shared by all maps. Red carries bump height, green is
// sediment, blue is distance to a fracture and alpha is fine grit.
let tile
export function sediment(){
  if(tile)return tile
  const n=1024, pixels=new Uint8Array(n*n*4)
  let seed=15413
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const noise=new Float32Array(n*n)
  for(let step=128;step>=2;step/=2){
    const l=n/step, amp=step**.46*10
    const grid=Float32Array.from({length:l*l},random)
    for(let z=0;z<n;z++){
      const top=Math.floor(z/step)*l, bottom=(top+l)%(l*l)
      const v=z%step/step, t=v*v*(3-2*v)
      for(let x=0;x<n;x++){
        const left=Math.floor(x/step),right=(left+1)%l
        const u=x%step/step,s=u*u*(3-2*u)
        const a=grid[top+left]*(1-s)+grid[top+right]*s
        const b=grid[bottom+left]*(1-s)+grid[bottom+right]*s
        noise[z*n+x]+=amp*(a*(1-t)+b*t-.5)
      }
    }
  }
  const centers=Float32Array.from({length:16*16*2},()=>random()*.82+.09)
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    let d=9,e=9
    const i=z*n+x, u=x/64,v=z/64
    for(let b=Math.floor(v)-1;b<=Math.floor(v)+1;b++)
      for(let a=Math.floor(u)-1;a<=Math.floor(u)+1;a++){
        const j=((a&15)+(b&15)*16)*2
        const r=(u-a-centers[j])**2+(v-b-centers[j+1])**2
        if(r<d){e=d;d=r}else if(r<e)e=r
      }
    const grit=random()
    pixels[i*4]=Math.max(0,Math.min(255,105+noise[i]+grit*46))
    pixels[i*4+1]=Math.max(0,Math.min(255,128+noise[i]*1.6))
    pixels[i*4+2]=Math.min(255,470*(Math.sqrt(e)-Math.sqrt(d)))
    pixels[i*4+3]=grit*255
  }
  tile=new T.DataTexture(pixels,n,n)
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.magFilter=T.LinearFilter
  tile.minFilter=T.LinearMipMapLinearFilter
  tile.generateMipmaps=true
  tile.repeat.set(10,10)
  tile.needsUpdate=true
  return tile
}

export function groundMaterial(tex){
  const mat=new T.MeshStandardMaterial({
    vertexColors:true,map:tex,bumpMap:sediment(),bumpScale:.084,roughness:1
  })
  const climate=new T.Vector4()
  mat.userData.setClimate=m=>{
    const wind=strata[m.id][5]
    climate.set(['Desert','Tundra','Volcanic','Forest','Salt','Badlands'].indexOf(m.biome),
      Math.cos(wind),Math.sin(wind),m.id)
  }
  mat.onBeforeCompile=shader=>{
    shader.uniforms.climate={value:climate}
    shader.vertexShader='attribute float road; varying vec3 groundInfo;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n groundInfo=vec3(road,position.y,normal.y);')
    shader.fragmentShader='uniform vec4 climate; varying vec3 groundInfo;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',surface)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.21,wet);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=heat;')
  }
  return mat
}

const surface=`
  vec2 p=vMapUv*206.;
  vec2 q=mat2(climate.y,climate.z,-climate.z,climate.y)*p+climate.w*3.87;
  vec4 bed=texture2D(bumpMap,q*.012);
  vec4 grain=texture2D(bumpMap,q*.073);
  vec4 grit=texture2D(bumpMap,p*.32);
  float gritLight=dot(texture2D(map,vMapUv).rgb,vec3(.25,.59,.16));
  float scatter=(bed.g-.5)*.82+(grain.g-.5)*.36+(grit.g-.5)*.18;
  float dust=grit.a-.5;
  float cracks=texture2D(bumpMap,(q+vec2(bed.g,bed.r)*2.6+grain.gr*.54+grit.gr*.11)*.019).b;
  float fracture=1.-smoothstep(.015,.112,cracks);
  float h=groundInfo.y;
  float face=smoothstep(.022,.19,1.-groundInfo.z+.068*scatter);
  float ledge=sin(h*9.+3.*bed.g+grain.g)+.58*sin(h*21.+bed.g*5.);
  float layer=.73+.14*ledge+.19*scatter;
  vec3 soil=diffuseColor.rgb*(.64+1.28*gritLight)*(1.+.86*scatter+.25*(grit.g-.5)+.23*dust);
  vec3 heat=vec3(0.);
  float wet=0.;
  float road=1.-smoothstep(2.92,3.71,groundInfo.x+scatter*.54);
  float habitat=smoothstep(3.35,5.88,groundInfo.x);
  if(climate.x<.5){
    float wave=sin(q.x*10.+3.5*sin(q.y*.53+q.x*.42)+bed.g*22.+grain.g*2.);
    float ripple=wave*.071+.025*sin(2.*wave);
    soil*=1.+ripple*(1.-face)+.11*scatter;
    soil=mix(soil,vec3(.245,.118,.066)*layer,face*.86);
  }else if(climate.x<1.5){
    float glaze=1.-smoothstep(-1.7,1.2,h+scatter*3.6);
    vec3 ice=mix(vec3(.025,.143,.22),vec3(.26,.64,.75),bed.g+.18*grain.g);
    soil=mix(soil,ice,glaze*.79);
    soil=mix(soil,vec3(.064,.136,.186)*layer,face*.95);
    soil*=1.-fracture*(.12+glaze*.48);
    soil+=vec3(.5,.81,.93)*.24*smoothstep(.66,.83,grain.g+grit.g*.17);
    wet=glaze*.92;
  }else if(climate.x<2.5){
    float fuel=climate.w==7.?smoothstep(.45,3.2,-h):smoothstep(.15,4.8,h);
    float fire=smoothstep(.23,.8,fuel*.72+scatter*1.72+.24);
    float vein=1.-smoothstep(.017,.14+fire*.07,cracks);
    heat=habitat*fire*(vec3(.38,.023,.003)*vein+vec3(2.5,.36,.012)*fracture*fracture+vec3(.13,.009,.001)*fire);
    soil*=layer*(1.-.72*fracture);
  }else if(climate.x<3.5){
    float moss=smoothstep(-.28,.26,scatter+grit.g*.31-.16);
    soil=mix(soil,vec3(.031,.07,.023),moss*.8);
    soil=mix(soil,vec3(.134,.115,.083)*layer,face*.92);
    wet=(1.-smoothstep(-3.,-1.,h+scatter*3.))*habitat;
    soil=mix(soil,vec3(.021,.09,.085)*(1.+scatter),wet*.86);
  }else if(climate.x<4.5){
    float pool=1.-smoothstep(-1.28,-.3,h+scatter*1.6);
    soil=mix(soil,vec3(.88,.86,.8),.29+.35*fracture);
    soil=mix(soil,vec3(.026,.21,.24)*(1.+scatter),pool*.9);
    soil*=1.-.15*fracture;
    wet=pool;
  }else{
    soil*=.94+.13*ledge+.11*scatter-.23*fracture;
    soil=mix(soil,vec3(.26,.09,.038)*layer,face*.78);
  }
  float tread=1.-smoothstep(.13,.51,abs(groundInfo.x-1.66));
  float rim=1.-smoothstep(.038,.14,abs(groundInfo.x-2.92));
  vec3 lane=vec3(.105,.11,.121)*(.68+grain.r+gritLight*.44+dust*.56)*(1.-.51*tread);
  lane+=vec3(.46,.32,.13)*rim*(.37+grit.g);
  diffuseColor.rgb=mix(soil,lane,road*.94);
  wet*=1.-road;
`
