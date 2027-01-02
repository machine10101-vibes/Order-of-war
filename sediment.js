import * as T from './assets/three.js'
import {strata} from './geology.js'

// A seamless tile shared by all maps. Red carries bump height, green is
// sediment, blue is distance to a fracture and alpha is fine grit.
let tile
export function sediment(){
  if(tile)return tile
  const n=2048, pixels=new Uint8Array(n*n*4)
  let seed=15413
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const noise=new Float32Array(n*n)
  for(let step=256;step>=2;step/=2){
    const l=n/step, amp=step**.46*7.5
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
    const i=z*n+x, u=x/128,v=z/128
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
    vertexColors:true,map:tex,bumpMap:sediment(),bumpScale:.062,roughness:1
  })
  const world={value:180}
  const climate=new T.Vector4()
  mat.userData.setClimate=m=>{
    world.value=m.size
    const wind=strata[m.id][5]
    climate.set(['Desert','Tundra','Volcanic','Forest','Salt','Badlands'].indexOf(m.biome),
      Math.cos(wind),Math.sin(wind),m.id)
  }
  mat.onBeforeCompile=shader=>{
    shader.uniforms.extent=world
    shader.uniforms.climate={value:climate}
    shader.vertexShader='attribute float road; attribute float moisture; varying float drainage; varying vec3 groundInfo;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n drainage=moisture; groundInfo=vec3(road,position.y,normal.y);')
    shader.fragmentShader='uniform float extent; uniform vec4 climate; varying float drainage; varying vec3 groundInfo;\n'+shader.fragmentShader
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
  // Break up the tiling at two different scales and bring out fine aggregate.
  vec4 chip=texture2D(bumpMap,(p.yx+grain.gr*.12)*.154);
  vec4 strataGrain=texture2D(bumpMap,(q*vec2(.031,.174)+.017*bed.gr));
  float fragments=1.-smoothstep(.015,.145,chip.b);
  float speck=clamp(.25+chip.g*.65+grain.g*.32-grit.r*.31,0.,1.);
  float cracks=texture2D(bumpMap,(q+vec2(bed.g,bed.r)*2.6+grain.gr*.54+grit.gr*.11)*.019).b;
  float fracture=1.-smoothstep(.015,.112,cracks);
  float h=groundInfo.y;
  float strataH=h+scatter*.72+.08*grit.g+.32*bed.g;
  float seam=1.-smoothstep(.018,.128,abs(fract(strataH*1.36)-.42));
  float stain=smoothstep(.25,.76,strataGrain.g+scatter*.46);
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
  // Water collects in eroded channels. Clay banks, frost rims and cooling
  // crust follow the same drainage field as the environmental scatter.
  float basin=drainage*habitat;
  float flow=smoothstep(.36,.87,basin+.22*scatter)*(1.-face);
  float bank=basin*(1.-flow);
  float foam=smoothstep(.4,.52,basin)*(1.-smoothstep(.52,.62,basin));
  float ripple=.5+.5*sin(.77*q.x+q.y*6.2+4.*grain.g+9.*bed.g);
  if(climate.x<.5||climate.x>4.5){
    soil*=1.-.37*basin;
    soil=mix(soil,vec3(.27,.112,.048)*(.81+scatter),bank*.5);
    soil*=1.-.44*fracture*basin;
  }else if(climate.x<1.5){
    soil=mix(soil,vec3(.024,.175,.248)+.21*fracture+.058*ripple,flow*.88);
    soil+=foam*.117;wet=max(wet,flow);
  }else if(climate.x<2.5){
    heat+=vec3(1.33,.175,.007)*flow*(.09+fracture+.44*fragments);
    soil*=1.-.43*bank;
  }else{
    vec3 shallows=climate.x<3.5?vec3(.017,.081,.072):vec3(.027,.255,.284);
    soil=mix(soil,shallows*(.71+.48*ripple)+.024*grain.g,flow*.95);
    soil+=foam*(climate.x<3.5?.036:.21)*(.62+scatter);
    wet=max(wet,flow);
  }
  float bevel=smoothstep(.006,.125,1.-groundInfo.z+.04*scatter);
  float rubble=clamp(.06+bevel*.57+stain*.26+scatter*.49,0.,1.);
  float mineral=clamp(.46+scatter*.84+.23*chip.g+.24*stain,0.,1.);
  vec3 rockTint=mix(vec3(.069,.052,.043),vec3(.34,.27,.185),mineral);
  if(climate.x<.5){
    float ripples=sin(18.*q.x+bed.r*45.+grain.g*2.7+1.4*sin(q.y*1.8));
    soil*=1.+.103*ripples+.27*(stain-.5);
    rockTint*=vec3(1.05,.81,.66);
  }else if(climate.x<1.5){
    rockTint*=vec3(.37,.89,1.6);
    float drift=smoothstep(.36,.85,bed.g+scatter+.18*stain);
    soil=mix(soil,vec3(.74,.89,.99),drift*.62*(1.-face));
    soil=mix(soil,vec3(.014,.12,.18),fracture*.48*(1.-drift));
    soil+=vec3(.089,.14,.17)*fragments*wet;
  }else if(climate.x<2.5){
    rockTint*=vec3(.41,.36,.43);
    soil*=1.-.57*fragments;
    heat+=vec3(.86,.102,.005)*fragments*habitat*smoothstep(.53,.89,stain+scatter)*(.31+.69*fracture);
  }else if(climate.x<3.5){
    rockTint*=vec3(.64,.79,.59);
    vec3 moss=mix(vec3(.015,.038,.014),vec3(.275,.32,.079),speck*speck);
    soil=mix(soil,moss,(1.-wet)*.7*stain);
    soil+=vec3(.054,.035,.009)*smoothstep(.73,.93,chip.g)*(1.-wet);
  }else if(climate.x<4.5){
    rockTint*=vec3(1.15,1.27,1.52);
    soil=mix(soil,vec3(.98,.91,.77),fracture*(1.-wet)*.65);
    soil*=1.-fragments*.28*(1.-wet);
    soil+=vec3(.01,.11,.1)*stain*wet;
  }else{
    rockTint*=vec3(1.43,.69,.49);
    soil*=1.+.25*(stain-.5)-.33*seam;
  }
  rockTint*=.76+.44*chip.g-.27*fragments-.32*seam+.17*ledge;
  soil=mix(soil,rockTint,bevel*.72*(1.-wet));
  soil*=max(.28,1.+(speck-.53)*.58+.41*(chip.r-.5)-.34*fragments*rubble);
  // Each starting apron is graded into the ground. Tile joints and painted
  // chevrons sit below the playable structures and fade into local sediment.
  vec2 worldXZ=vec2(p.x,206.-p.y)-13.;
  vec2 local=worldXZ.x<90.?worldXZ-vec2(32.,148.):vec2(148.,32.)-worldXZ;
  if(extent>200.)local=abs(worldXZ-180.)-132.;
  float pad=max(max(abs(local.x),abs(local.y)),dot(abs(local),vec2(.66)));
  float edge=1.-smoothstep(10.9,15.4,pad+2.85*scatter);
  if(edge>0.){
    vec2 block=abs(fract((local+1.8)/3.6)-.5)*3.6;
    float joint=1.-smoothstep(.014,.071,min(block.x,block.y));
    float bolt=1.-smoothstep(.041,.09,length(block-.19));
    float hatch=step(.52,fract((local.x+local.y)*.81));
    float stripe=1.-smoothstep(.14,.205,abs(pad-10.75));
    float lip=1.-smoothstep(.023,.081,abs(pad-11.14));
    float treadMarks=1.-smoothstep(.055,.24,abs(abs(local.x+local.y*.35)-2.55));
    vec3 slab=mix(vec3(.092,.12,.146),soil,.091+.17*stain);
    slab*=.96+.34*scatter+.4*dust-.57*joint-.36*bolt-.24*treadMarks;
    slab=mix(slab,vec3(.72,.381,.047),(.46*lip+.81*stripe*hatch)*(.65+grain.g*.37));
    float drain=1.-smoothstep(.07,.16,abs(pad-9.68));
    float marker=1.-smoothstep(.08,.153,abs(pad-9.16));
    float bars=step(.77,fract((local.x+local.y)*.56));
    slab*=1.-drain*(.48+.36*step(.41,fract((local.x-local.y)*3.8)));
    slab+=vec3(.19,.19,.17)*marker*bars;
    slab+=vec3(.09,.41,.54)*lip*step(.865,fract((local.x+local.y)*.19));
    soil=mix(soil,slab,edge);
    heat*=1.-edge;
    wet*=1.-edge;
  }
  float tread=1.-smoothstep(.13,.51,abs(groundInfo.x-1.66));
  float rim=1.-smoothstep(.038,.14,abs(groundInfo.x-2.92));
  vec3 lane=vec3(.105,.11,.121)*(.68+grain.r+gritLight*.44+dust*.56)*(1.-.51*tread);
  lane+=vec3(.46,.32,.13)*rim*(.37+grit.g);
  lane*=1.+.36*(chip.g-.5)-.26*fragments;
  diffuseColor.rgb=mix(max(soil,vec3(.002)),lane,road*.94);
  wet*=1.-road;
`
