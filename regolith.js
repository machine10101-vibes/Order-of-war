import * as T from './assets/three.js'

// Stamp chipped stones into a seamless relief tile. R = reflected light,
// G = cavity shadow, B = mineral value, A = coverage. Built once per client.
let aggregate
export function gravel(){
  if(aggregate)return aggregate
  const n=2048,pixels=new Uint8Array(n*n*4)
  let seed=443901
  const next=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<pixels.length;i+=4){
    pixels[i]=107+next()*42;pixels[i+1]=255;pixels[i+2]=128
  }
  for(let j=0;j<38500;j++){
    const x=next()*n,z=next()*n,r=1.4+next()**5*10+(j<470?next()*27:0)
    const a=next()*6.28,c=Math.cos(a),s=Math.sin(a),ratio=.43+next()*.55
    const k=next()*.38-.19,grey=66+next()*130,tilt=next()-.5
    for(let Y=Math.floor(z-r*1.6);Y<=z+r*1.6;Y++)
      for(let X=Math.floor(x-r*1.6);X<=x+r*1.6;X++){
        const dx=(X-x)/r,dz=(Y-z)/r,u=dx*c-dz*s,v=(dz*c+dx*s)/ratio
        const d=Math.max(Math.abs(u),Math.abs(v+k*u),.73*Math.abs(u+v),.81*Math.abs(u-v))
        if(d>=1.42)continue
        const i=((X&(n-1))+(Y&(n-1))*n)*4
        if(d>.91){
          pixels[i+1]*=.34+.66*(d-.91)/.51
        }else{
          const light=d<.48?tilt:Math.sign(-dx-dz)*(.29+.53*d)
          pixels[i]=128+light*106+next()*28-14
          pixels[i+1]=243-d*36
          pixels[i+2]=grey+next()*25
          pixels[i+3]=255
        }
      }
  }
  aggregate=new T.DataTexture(pixels,n,n)
  aggregate.wrapS=aggregate.wrapT=T.RepeatWrapping
  aggregate.magFilter=T.LinearFilter
  aggregate.minFilter=T.LinearMipmapLinearFilter
  aggregate.anisotropy=4
  aggregate.generateMipmaps=true
  aggregate.needsUpdate=true
  return aggregate
}

// A single 8 MiB contact map covers the entire battlefield, including tile
// boundaries. This pass also grounds scenery when mobile shadows are off.
export function contactMap(){
  const n=2048,data=new Uint8Array(n*n*2)
  const tex=new T.DataTexture(data,n,n,T.RGFormat)
  tex.magFilter=tex.minFilter=T.LinearFilter
  function stamp(x,z,r,strength,foundation=false){
    const X=(x+16)*5-.5,Z=(z+16)*5-.5,R=Math.max(1.2,r*5)
    for(let b=Math.max(0,Math.floor(Z-R));b<=Z+R&&b<n;b++){
      for(let a=Math.max(0,Math.floor(X-R));a<=X+R&&a<n;a++){
        const d=((a-X)**2+(b-Z)**2)/(R*R)
        if(d>=1)continue
        const i=2*(a+n*b)
        data[i]=Math.max(data[i],strength*(1-d)**2)
        if(foundation)data[i+1]=Math.max(data[i+1],Math.round(255*(1-d)))
      }
    }
  }
  return {tex,stamp,clear(){data.fill(0);tex.needsUpdate=true}}
}
