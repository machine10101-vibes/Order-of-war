// Lighting directions use horizontal metres per 84 m of elevation. This
// also gives the contact shadows and the command map the same orientation.
export const daylight = [
  // sun X/Z, direct, sky colour, bounce, sky strength, rim, cloud cover
  [-106,-43,3.85,0xfff2ce,0x896052,1.06, .92,.20], // Khepri
  [ -58,-76,3.14,0xddefff,0x719ad4,1.35, .89,.54], // Frostline
  [ -92,-71,3.32,0xf4ad92,0x774054,1.24,1.31,.54], // Cinder
  [ -68,-42,3.28,0xfffce0,0x678483,1.34,1.02,.43], // Verdant
  [ -55,-38,2.68,0xdeffff,0x70a6b0,1.28, .86,.24], // Mirror
  [-110,-64,4.25,0xffdeb3,0x9c5750,1.13, .92,.27], // Needles
  [-105,-46,3.45,0xffebe1,0x9995c5,1.42,1.04,.32], // Polaris
  [ -65,-84,2.99,0xffb78d,0x735181,1.18,1.56,.66], // Ember
  [-102,-73,3.52,0xe4f6f7,0x537c84,1.4,1.21,.61], // Bracken
  [ -38,-47,3.21,0xfff6de,0xa37659,1.14, .86,.16], // Helios
  [ -86,-62,3.15,0xffebed,0xad84ac,1.28, .88,.38], // White Spiral
  [ -54,-79,3.74,0xffedc4,0x987268,1.2, .96,.33], // Ochre
  [ -67,-43,2.86,0xd9fcff,0x5282b9,1.29,1.03,.44], // Icebreaker
  [-101,-35,3.66,0xffd8b7,0x6c4250,1.13,1.25,.42], // Anvil
  [-113,-37,4.05,0xffefc2,0x67725b,1.32,1.04,.45], // Mossback
  [ -77,-93,3.83,0xffdfbc,0x846473,1.18,1.06,.34], // Meridian
]

const clamp = x => Math.min(1, Math.max(0,x))
const shore = {
  Desert:[157,88,46], Tundra:[59,157,201], Volcanic:[248,85,22],
  Forest:[29,112,123], Salt:[35,176,182], Badlands:[138,60,41],
}

// Render the satellite base layer once per map. Sampling the height image
// also keeps previewing a theatre independent of loading the WebGL scene.
export function reliefChart(m,n,pixels,pigment){
  const size=n+12, elevations=new Float32Array(size*size)
  const cell=m.size/n
  for(let j=0;j<size;j++)for(let i=0;i<size;i++)
    elevations[j*size+i]=m.height((i-6)*cell,(j-6)*cell)
  const [sx,sz]=daylight[m.id],len=Math.hypot(sx,sz,84)
  const wetColor=shore[m.biome], ash=m.biome==='Volcanic'
  const lake=m.biome==='Forest'||m.biome==='Salt'||m.biome==='Tundra'
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=(j+6)*size+i+6,x=i*cell,z=j*cell,h=elevations[k]
    const a=(elevations[k-1]-elevations[k+1])/(2*cell)
    const b=(elevations[k-size]-elevations[k+size])/(2*cell)
    const normal=1/Math.sqrt(1+a*a+b*b)
    const slope=((sx*a+sz*b+84)*normal-84)/len
    const crest=h-.25*(elevations[k-6]+elevations[k+6]+elevations[k-6*size]+elevations[k+6*size])
    const light=.98+.47*slope+.19*Math.tanh(crest*.91)
    const wet=m.moisture?.(x,z)??0
    const channel=clamp((wet-.49)*3.8)
    const depth=lake?clamp((-h-.83)*1.03):0
    const mask=Math.max(channel,depth)*clamp((normal-.66)*4.9)
    const wetness=mask*(lake?.84:ash?.89:.45)
    const c=pigment(m,x,z)
    const value=ash?.86+.19*channel:1.12-.29*depth
    const shadow=light*(1-.21*mask)+.21*mask
    const at=4*(j*n+i)
    for(let t=0;t<3;t++)
      pixels[at+t]=((1-wetness)*c[t]+wetColor[t]*value*wetness)*shadow
    pixels[at+3]=255
  }
}
