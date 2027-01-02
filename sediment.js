import * as T from './assets/three.js'
import {gravel} from './regolith.js'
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

export function groundMaterial(tex,contacts){
  const mat=new T.MeshStandardMaterial({
    vertexColors:true,map:tex,bumpMap:sediment(),bumpScale:.084,roughness:1
  })
  const world={value:180}
  const domes=Array.from({length:4},()=>new T.Vector2())
  const time=mat.userData.phase={value:0}
  const climate=new T.Vector4()
  mat.userData.setClimate=m=>{
    world.value=m.size
    domes.forEach((v,i)=>v.set(m.domes?.[i]?.x??-500,m.domes?.[i]?.z??-500))
    const wind=strata[m.id][5]
    climate.set(['Desert','Tundra','Volcanic','Forest','Salt','Badlands'].indexOf(m.biome),
      Math.cos(wind),Math.sin(wind),m.id)
  }
  mat.onBeforeCompile=shader=>{
    shader.uniforms.domes={value:domes}
    shader.uniforms.contacts={value:contacts}
    shader.uniforms.gravelMap={value:gravel()}
    shader.uniforms.phase=time
    shader.uniforms.extent=world
    shader.uniforms.climate={value:climate}
    shader.vertexShader='attribute float road; attribute float moisture; varying float drainage; varying vec3 groundInfo;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n drainage=moisture; groundInfo=vec3(road,position.y,normal.y);')
    shader.fragmentShader='uniform vec2 domes[4]; uniform sampler2D contacts, gravelMap; uniform float phase, extent; uniform vec4 climate; varying float drainage; varying vec3 groundInfo;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',surface)
      .replace('#include <color_fragment>','')
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,viewMatrix[1].xyz,liquid*.83)
            +viewMatrix[0].xyz*waveNormal.x+viewMatrix[2].xyz*waveNormal.y);
      `)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.42,wet);')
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
  vec2 worldXZ=vec2(p.x,206.-p.y)-13.;
  float ao=texture2D(contacts,(worldXZ+16.)*(5./2048.)).r;
  vec4 stones=texture2D(gravelMap,worldXZ*.088);
  vec4 fines=texture2D(gravelMap,q*.247);
  float relief=(stones.r-.5)*1.33+(stones.b-.5)*.89+(stones.g-1.)*.87;
  float silt=(fines.r-.5)*.94+(fines.b-.5)*.72+(fines.g-1.)*.73;
  float seam=1.-smoothstep(.02,.17,abs(fract(h*1.11+scatter*.82+bed.g*.52)-.4));
  float stain=smoothstep(.25,.76,strataGrain.g+scatter*.46);
  float face=smoothstep(.034,.225,1.-groundInfo.z+.096*scatter);
  float ledge=sin(h*7.+5.*bed.g+grain.g*3.)+.58*sin(h*19.+bed.g*5.);
  float layer=.83+.082*ledge+.19*scatter;
  float road=1.-smoothstep(2.86,3.72,groundInfo.x+scatter*.71);
  float domeRange=500.;
  for(int i=0;i<4;i++)domeRange=min(domeRange,distance(worldXZ,domes[i]));
  float perimeter=1.-smoothstep(5.57,7.14,domeRange+scatter*.64);
  float habitat=smoothstep(3.35,5.88,groundInfo.x)*(1.-perimeter);
  float basin=drainage*habitat;
  float contour=basin+.112*scatter+.037*(grit.g-.5);
  float pool=1.-smoothstep(-1.94,-.77,h+scatter*.79);
  float bank=smoothstep(.23,.69,contour);
  float rubble=clamp(.15+face*.69+stain*.23+scatter*.53+ao,0.,1.);
  vec3 base=vColor.rgb;
  vec3 soil=base;
  vec3 heat=vec3(0.);
  float wet=0.,liquid=0.;
  vec2 waveNormal=vec2(0.);
  if(climate.x<.5){
    // Lee side of the dunes: ripples collect in the sand between gravel fans.
    float ridge=q.x*15.+bed.g*42.+grain.g*2.3+1.5*sin(q.y*1.22);
    float crest=sin(ridge)+.38*sin(ridge*2.);
    float sand=(1.-rubble)*(1.-smoothstep(.6,1.8,fwidth(ridge)));
    soil=mix(base,vec3(.52,.31,.15),.31);
    soil*=.84+.145*crest*sand+.14*stain-.29*basin;
    soil=mix(soil,vec3(.288,.126,.064)*layer,face*.82);
    soil*=1.-.42*fracture*bank;
  }else if(climate.x<1.5){
    float ice=max(pool,bank)*(1.-face);
    float drift=smoothstep(.13,.83,bed.g+scatter+.12*stain);
    soil=mix(base*.64,vec3(.62,.76,.87),.38+.5*drift);
    soil=mix(soil,vec3(.13,.172,.218)*layer,face*.85);
    vec3 shelf=mix(vec3(.024,.128,.199),vec3(.164,.44,.51),grain.g+scatter);
    shelf+=.09*fragments+.19*fracture;
    soil=mix(soil,shelf,ice*.94);
    soil*=1.-.51*fracture*ice-.24*seam*face;
    wet=ice*.86;rubble*=.32+.56*face;
  }else if(climate.x<2.5){
    // Oxidised ash gives way to a black crust with narrow incandescent joints.
    float fuel=climate.w==7.?smoothstep(.45,3.2,-h):smoothstep(.15,4.8,h);
    float fire=smoothstep(.29,.86,fuel*.41+scatter*1.26+.28+bank*.26);
    float crust=texture2D(bumpMap,q*.048+bed.gr*.12).b;
    float fissure=1.-smoothstep(.006,.089+.18*fire,cracks+.046*grain.g);
    float channel=smoothstep(.59,.98,contour+.043*sin(q.y+phase*.4));
    float glow=habitat*max(fire*fissure,channel*(1.-smoothstep(.08,.49,crust)));
    heat=vec3(1.,.106,.006)*glow*(1.4+.36*sin(phase*1.2+grain.g*8.))
        +vec3(1.56,.68,.065)*pow(glow,3.)+vec3(.34,.038,.002)*channel*(1.-crust);
    soil=mix(base*.41,vec3(.049,.042,.046),.54)*layer;
    soil*=1.-.49*fragments-.21*bank;
    rubble+=.22;
  }else if(climate.x<4.5){
    bool forest=climate.x<3.5;
    if(forest){
      vec3 moss=mix(vec3(.021,.049,.024),vec3(.202,.235,.064),stain);
      soil=mix(base*.59,moss,.44);
      soil=mix(soil,vec3(.117,.105,.079)*layer,face*.86);
      soil=mix(soil,vec3(.057,.039,.023),bank*.57);
      soil+=vec3(.085,.048,.014)*smoothstep(.74,.885,chip.g);
    }else{
      soil=mix(base,vec3(.74,.713,.625),.55);
      soil*=.95+.15*fracture-.26*fragments-.16*bank;
    }
    float waterline=max((contour-.66)*2.,(pool-.58)*(forest?.77:1.38))-.45*face;
    liquid=smoothstep(-.134,.123,waterline)*habitat;
    wet=max(bank*.81,liquid);
    float rim=1.-smoothstep(.0,.144,abs(waterline+.106));
    vec2 uv=q*vec2(.064,.117)+vec2(phase*.005,-phase*.024);
    vec2 wave=texture2D(bumpMap,uv).rg+texture2D(bumpMap,uv.yx*.93+phase*.016).gr-1.;
    waveNormal=wave*liquid*vec2(.065,.093);
    float shallow=1.-smoothstep(.0,.72,waterline+.21*scatter);
    vec3 deep=forest?vec3(.015,.062,.058):vec3(.014,.126,.175);
    vec3 water=mix(deep,forest?vec3(.087,.18,.13):vec3(.123,.46,.439),shallow);
    water+=vec3(.063,.095,.14)*smoothstep(.1,.74,wave.y*.62+scatter*.67+.22);
    soil=mix(soil,water+.022*wave.x,liquid);
    soil+=rim*(forest?.014:.19)*(.73+scatter)*habitat;
  }else{
    soil=mix(base,vec3(.292,.114,.058),.23)*(.84+.13*ledge+.15*stain-.22*fracture-.36*seam);
    soil=mix(soil,vec3(.213,.076,.042)*layer,face*.7);
    soil*=1.-.33*bank;
  }
  soil*=max(.28,1.+(.63*scatter+.23*(grit.g-.5)+.18*dust
    +.38*(gritLight-.46)+rubble*(relief+.64*silt)-.28*seam*face)*(1.-liquid*.94));
  if(perimeter>0.){
    float line=1.-smoothstep(.02,.067,abs(domeRange-5.5));
    float joint=1.-smoothstep(.0,.027,abs(sin(domeRange*7.)));
    vec3 gritBed=mix(vec3(.121,.12,.11),base,.22)*max(.31,.91+relief+.62*silt-.42*joint);
    soil=mix(soil,gritBed+.27*line,perimeter);
    wet*=1.-perimeter;
  }
  // Each starting apron is graded into the ground. Tile joints and painted
  // chevrons sit below the playable structures and fade into local sediment.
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
  lane*=.81+.23*(chip.g-.5)-.21*fragments+.35*silt+.32*relief;
  lane=mix(lane,soil,.27*smoothstep(2.15,3.18,groundInfo.x+scatter));
  diffuseColor.rgb=mix(max(soil,vec3(.002)),lane,road*.94)*(1.-ao*.81);
  heat*=1.-ao;
  wet*=1.-road;
`
