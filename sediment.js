import {daylight} from './daylight.js'
import * as T from './assets/three.js'
import {regions} from './wilderness.js'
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
  tile.anisotropy=4
  tile.repeat.set(10,10)
  tile.needsUpdate=true
  return tile
}

export function groundMaterial(tex,contacts){
  const mat=new T.MeshStandardMaterial({
    vertexColors:true,map:tex,bumpMap:sediment(),bumpScale:.084,roughness:1
  })
  const world={value:180},overcast={value:0}
  const time=mat.userData.phase={value:0}
  const climate=new T.Vector4(),highland=new T.Color()
  mat.userData.setClimate=m=>{
    highland.set(regions[m.id][1])
    overcast.value=daylight[m.id][7]
    world.value=m.size
    const wind=strata[m.id][5]
    climate.set(['Desert','Tundra','Volcanic','Forest','Salt','Badlands'].indexOf(m.biome),
      Math.cos(wind),Math.sin(wind),m.id)
  }
  mat.onBeforeCompile=shader=>{
    shader.uniforms.overcast=overcast
    shader.uniforms.highland={value:highland}
    shader.uniforms.contacts={value:contacts}
    shader.uniforms.gravelMap={value:gravel()}
    shader.uniforms.phase=time
    shader.uniforms.extent=world
    shader.uniforms.climate={value:climate}
    shader.vertexShader='attribute vec3 course; varying vec3 pathJoint; attribute float road; attribute float moisture; varying float drainage; varying vec3 groundInfo;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n pathJoint=course; drainage=moisture; groundInfo=vec3(road,position.y,normal.y);')
    shader.fragmentShader='uniform sampler2D contacts, gravelMap; uniform float phase, extent, overcast; uniform vec4 climate; uniform vec3 highland; varying vec3 pathJoint; varying float drainage; varying vec3 groundInfo;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',surface)
      .replace('#include <color_fragment>','')
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,viewMatrix[1].xyz,liquid*.83)
            +viewMatrix[0].xyz*waveNormal.x+viewMatrix[2].xyz*waveNormal.y);
      `)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.32,wet);')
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
  // Low frequency shade drifts in world coordinates, independent of camera pan.
  vec2 skyUV=(q+phase*vec2(.97,.24))*.0041;
  float cloud=texture2D(bumpMap,skyUV).g;
  float sunPatch=smoothstep(.26,.73,cloud+.085*(bed.g-.5));
  float hollows=1.-smoothstep(.12,.87,bed.g+.31*(grain.g-.5));
  float cracks=texture2D(bumpMap,(q+vec2(bed.g,bed.r)*2.6+grain.gr*.54+grit.gr*.11)*.019).b;
  float fracture=1.-smoothstep(.015,.112,cracks);
  float h=groundInfo.y;
  vec2 worldXZ=vec2(p.x,206.-p.y)-13.;
  vec2 contact=texture2D(contacts,(worldXZ+16.)*(5./2048.)).rg;
  float ao=contact.r;
  float footing=smoothstep(.025,.39,contact.g+.077*scatter);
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
  float habitat=smoothstep(3.35,5.88,groundInfo.x)*(1.-footing);
  float basin=drainage*habitat;
  float contour=basin+.112*scatter+.037*(grit.g-.5);
  float pool=1.-smoothstep(-1.94,-.77,h+scatter*.79);
  float bank=smoothstep(.23,.69,contour);
  float rubble=clamp(.15+face*.69+stain*.23+scatter*.53+ao,0.,1.);
  // Large weather fronts and wind-carved streaks sit beneath the fine gravel.
  vec4 driftMap=texture2D(bumpMap,q*vec2(.0057,.016)+.031*bed.gr);
  float sweep=smoothstep(.22,.79,driftMap.g+scatter*.43);
  float exposure=smoothstep(-1.,4.3,h+2.3*(sweep-.5));
  vec3 base=mix(vColor.rgb,highland,.22*exposure);
  float scaleFade=1.-smoothstep(.08,.35,fwidth(p.x)+fwidth(p.y));
  float folds=sin(q.y*6.7+bed.g*6.+grain.g+sin(q.x*.86));
  float lines=1.-smoothstep(.03,.21,abs(fract(h*.81+bed.g*.72+grain.g*.11)-.5));
  vec3 soil=base;
  vec3 heat=vec3(0.);
  float wet=0.,liquid=0.;
  vec2 waveNormal=vec2(0.);
  if(climate.x<.5){
    // Lee side of the dunes: ripples collect in the sand between gravel fans.
    float ridge=q.x*8.+bed.g*13.+grain.g*1.6+1.5*sin(q.y*1.22);
    float crest=sin(ridge)+.38*sin(ridge*2.);
    float sand=(1.-rubble)*(1.-smoothstep(.6,1.8,fwidth(ridge)));
    soil=mix(base,vec3(.52,.31,.15),.31);
    soil*=.84+.145*crest*sand+.14*stain-.29*basin;
    soil=mix(soil,vec3(.288,.126,.064)*layer,face*.82);
    float dune=.5+.5*cos(q.y*1.23+driftMap.g*9.+bed.g*3.7+sin(q.x*.54));
    soil=mix(soil,highland*(.71+.15*crest*scaleFade),dune*.39*(1.-face));
    soil*=.87+.21*sweep+.15*dune-.45*fracture*bank-.18*lines*face;
    // Scoured gravel beds and wide ribbons of windblown sand.
    float lee=sin(q.x*.41+driftMap.g*4.6+sin(q.y*.38+bed.g));
    float blow=smoothstep(-.21,.82,lee+scatter*.44);
    soil=mix(soil,vec3(.197,.073,.029),smoothstep(.43,.86,contour)*.64);
    soil*=.82+.26*blow+.12*lee;
    soil+=highland*.13*blow*(1.-bank)*(1.-face);
    rubble+=.33*(1.-blow);
    waveNormal=.032*vec2(climate.y,-climate.z)*crest*(1.-face)*scaleFade;
  }else if(climate.x<1.5){
    float ice=max(pool,bank)*(1.-face);
    float drift=smoothstep(.13,.83,bed.g+scatter+.12*stain);
    soil=mix(base*.64,vec3(.62,.76,.87),.38+.5*drift);
    soil=mix(soil,vec3(.13,.172,.218)*layer,face*.85);
    vec3 shelf=mix(vec3(.024,.128,.199),vec3(.164,.44,.51),grain.g+scatter);
    shelf+=.09*fragments+.19*fracture;
    soil=mix(soil,shelf,ice*.94);
    soil*=1.-.51*fracture*ice-.24*seam*face;
    float splinter=1.-smoothstep(.006,.058,cracks);
    float snow=smoothstep(.29,.78,grain.g*.54+.57*sweep+.063*folds);
    soil=mix(soil,highland*.88,snow*.46*(1.-ice));
    soil=mix(soil,vec3(.023,.16,.26),ice*(.11+.29*sweep));
    soil+=ice*(vec3(.38,.74,.88)*splinter+vec3(.13,.32,.42)*fragments*.42);
    soil*=1.+.063*folds*scaleFade*(1.-ice)-.26*seam*face;
    float cuts=texture2D(bumpMap,q*.012+.006*grain.gr+.009*driftMap.gr).b;
    float split=smoothstep(.18,.64,grain.g+.34*(bed.g-.5));
    float cleft=(1.-smoothstep(.008,.081,cuts))*split;
    float lip=(1.-smoothstep(.0,.062,abs(cuts-.087)))*split;
    soil=mix(soil,vec3(.014,.067,.134),ice*cleft*.83);
    soil+=vec3(.26,.45,.53)*ice*lip*.67;
    soil*=1.-ice*.34*hollows;
    soil=mix(soil,vec3(.13,.19,.29),.49*face*stain);
    soil+=.063*vec3(.7,.83,1.)*scaleFade*smoothstep(.77,.96,grit.a);
    wet=ice*.96;rubble*=.21+.53*face;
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
    float coal=1.-smoothstep(.018,.162,crust);
    float magma=habitat*smoothstep(.51,.97,contour+grain.g*.21-.06);
    float flow=sin(q.y*3.2+q.x*.7+bed.g*8.+phase*.69);
    heat+=vec3(1.,.13,.009)*(magma*(.28+.67*coal+.17*flow)+.24*fire*fracture);
    heat+=vec3(1.,.48,.025)*magma*coal*max(0.,flow+.22);
    soil=mix(soil,vec3(.017,.018,.024),.44*sweep);
    soil+=highland*.087*stain*(1.-bank);
    soil*=1.-.28*coal-.16*seam;
    // Glow beyond the incandescent cores illuminates the cold clinker.
    float halo=(1.-smoothstep(.025,.62,cracks))*fire;
    heat+=vec3(.72,.06,.004)*habitat*(halo*.63+.5*magma*(1.-crust));
    heat+=vec3(.63,.19,.022)*habitat*glow*glow;
    soil=mix(soil,vec3(.019,.023,.038)*(.91+.21*ledge),.68*face+.22*stain);
    rubble+=.28;
  }else if(climate.x<4.5){
    bool forest=climate.x<3.5;
    if(forest){
      vec3 moss=mix(vec3(.021,.049,.024),vec3(.202,.235,.064),stain);
      soil=mix(base*.59,moss,.44);
      float meadow=smoothstep(.25,.76,.43*grain.g+.44*driftMap.g+scatter*.34+.13*chip.g);
      soil=mix(soil,highland*.57,meadow*.71);
      soil=mix(soil,vec3(.012,.052,.029),(1.-meadow)*.56);
      soil+=vec3(.114,.071,.01)*smoothstep(.54,.75,fines.b)*meadow;
      soil=mix(soil,vec3(.117,.105,.079)*layer,face*.86);
      soil=mix(soil,vec3(.057,.039,.023),bank*.57);
      float litter=smoothstep(.44,.7,chip.g+grain.g*.21)*hollows;
      soil=mix(soil,vec3(.169,.082,.027),.48*litter);
      soil+=vec3(.095,.113,.014)*smoothstep(.68,.82,chip.g)*meadow;
      soil*=vec3(.82,.98,.91);
    }else{
      soil=mix(base,vec3(.74,.713,.625),.55);
      float crust=texture2D(bumpMap,q*.036+.016*bed.gr+.003*grit.gr).b;
      float plate=1.-smoothstep(.015,.12,crust);
      soil=mix(soil,highland,.24*sweep);
      soil*=.89+.11*fracture-.21*fragments-.21*bank-.32*plate;
      soil+=vec3(.19,.17,.16)*smoothstep(.05,.13,crust)*(1.-smoothstep(.13,.25,crust));
    }
    float waterline=max((contour-.66)*2.,(pool-.58)*(forest?.77:1.38))-.45*face;
    liquid=smoothstep(-.134,.123,waterline)*habitat;
    wet=max(bank*.81,liquid);
    float rim=1.-smoothstep(.0,.144,abs(waterline+.106));
    vec2 uv=q*vec2(.064,.117)+vec2(phase*.005,-phase*.024);
    vec2 wave=texture2D(bumpMap,uv).rg+texture2D(bumpMap,uv.yx*.93+phase*.016).gr-1.;
    waveNormal=wave*liquid*vec2(.065,.093);
    float shallow=1.-smoothstep(.0,.72,waterline+.21*scatter);
    vec3 deep=forest?vec3(.005,.039,.064):vec3(.004,.065,.157);
    vec3 water=mix(deep,forest?vec3(.087,.18,.13):vec3(.123,.46,.439),shallow);
    water+=vec3(.063,.095,.14)*smoothstep(.1,.74,wave.y*.62+scatter*.67+.22);
    float current=sin(p.y*8.7+wave.x*6.+sin(p.x*2.18)+phase*1.11);
    float foam=1.-smoothstep(.018,.133,abs(waterline+.033*current+.071*(chip.g-.52)));
    float glint=smoothstep(.44,.79,wave.x+.26*current+.13*wave.y);
    water=mix(water,forest?vec3(.007,.089,.104):vec3(.008,.108,.203),.44*(1.-shallow));
    water+=vec3(.27,.52,.51)*(glint*.78+fragments*.17*shallow+.044*current)*scaleFade;
    // Broken sky reflections and a shelf of submerged sand near the bank.
    float shoal=smoothstep(.27,.95,shallow);
    vec3 shelfColor=forest?vec3(.034,.215,.162):vec3(.083,.65,.58);
    water=mix(water,deep,.61*(1.-shoal));
    water=mix(water,shelfColor,.56*shoal);
    float reflection=smoothstep(.25,.74,wave.x+.48*wave.y+.2*current+.25*sunPatch);
    water+=vec3(.085,.132,.186)*reflection;
    soil=mix(soil,water+.014*wave.x,liquid);
    soil+=vec3(.32,.52,.49)*foam*(.19+.41*chip.g)*habitat;
    waveNormal+=vec2(.009,.041)*current*liquid*scaleFade;
    soil+=rim*(forest?.014:.19)*(.73+scatter)*habitat;
  }else{
    soil=mix(base,vec3(.292,.114,.058),.23)*(.84+.13*ledge+.15*stain-.22*fracture-.36*seam);
    soil=mix(soil,vec3(.213,.076,.042)*layer,face*.7);
    float bench=smoothstep(.23,.74,.5+.5*sin(h*3.1+bed.g*3.+grain.g*.67));
    soil=mix(soil,highland*.72,(.14+.39*face)*bench);
    soil=mix(soil,vec3(.184,.061,.039),.45*bank);
    float clay=smoothstep(.21,.72,.5+.49*cos(h*2.71+grain.g*.56+bed.g*1.8));
    soil=mix(soil,vec3(.56,.275,.114),clay*face*.46);
    soil*=.78+.31*sweep-.28*lines-.16*seam*face+.05*folds*scaleFade;
    soil*=1.-.31*fracture*(1.-face)-.21*bank;
    soil+=highland*(.063+.13*face)*smoothstep(.78,.92,clay)*lines;
  }
  soil*=max(.28,1.+(.63*scatter+.23*(grit.g-.5)+.18*dust
    +.24*(gritLight-.46)+rubble*(relief+.64*silt)-.28*seam*face)*(1.-liquid*.94));
  soil*=.81+.35*sweep;
  soil=mix(soil,base*.45+vec3(.039,.042,.049),footing*.65);
  waveNormal*=1.-road;
  // Local minerals collect in shallow drainage grooves. Rotate the second
  // layer into the prevailing wind to avoid the repeating square texture.
  vec4 clast=texture2D(gravelMap,(q.yx+.62*bed.gr)*.123);
  float shale=smoothstep(.28,.84,.38*face+.34*bank+.49*clast.a+.28*stain);
  float grains=(clast.r-.5)*.58+(clast.b-.5)*.41+(clast.g-1.)*.36;
  float dry=1.-max(liquid,wet*.84);
  soil*=1.+dry*(shale*grains-.13*fracture*face);
  soil=mix(soil,highland*(.55+.44*clast.r),dry*.19*shale*scaleFade);
  waveNormal+=dry*scaleFade*.078*(clast.rb-.5)*(1.-road);
  // Weathered unpaved tracks follow the movement corridors. Ruts soften at
  // junctions and dust drifts across the shoulders and the ends of roads.
  float d=groundInfo.x+.32*(grain.g-.5)+.13*(chip.r-.5);
  float treads=1.-smoothstep(.14,.49,abs(d-1.48));
  float chevron=sin(pathJoint.x*14.+abs(d-1.48)*8.);
  float worn=smoothstep(.19,.81,.64*grain.g+.36*bed.g);
  float wheel=treads*(.37+.59*worn)*smoothstep(.1,.84,length(pathJoint.xy));
  vec3 finesColor=mix(base,vec3(.218,.161,.111),.37);
  if(climate.x>.5&&climate.x<1.5)finesColor=vec3(.36,.48,.55);
  if(climate.x>1.5&&climate.x<2.5)finesColor=vec3(.072,.051,.048);
  vec3 track=mix(soil,finesColor,.38+.24*worn);
  track*=.93+.29*grains+.12*silt+.23*scatter-wheel*(.29+.08*chevron*scaleFade);
  road=1.-smoothstep(1.95,4.1,d+.62*scatter+.31*(clast.g-.5));
  diffuseColor.rgb=mix(max(soil,vec3(.002)),track,road*.94)*(1.-ao*.79);
  vec3 skyFill=mix(vec3(.44,.56,.73),vec3(1.22,1.17,1.07),sunPatch);
  diffuseColor.rgb*=mix(vec3(1.),skyFill,overcast);
  diffuseColor.rgb*=1.-.19*hollows*(1.-road);
  heat*=(1.-ao)*(1.-road);
  wet*=1.-road;
`
