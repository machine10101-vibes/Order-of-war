import * as T from './assets/three.js'

// A cutout spray of needles, shared by all branches and their shadow pass.
// UV (0,0) is kept solid for the bark. No canvas or external asset required.
let spray
export function needles(){
  if(spray)return spray
  const n=256,data=new Uint8Array(n*n*4)
  let seed=731
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  function stroke(x,y,u,v,w,value){
    const len=Math.ceil(Math.hypot(u-x,v-y))
    for(let j=0;j<=len;j++){
      const t=j/len,X=x+(u-x)*t,Y=y+(v-y)*t,r=w*(1-.65*t)
      for(let a=Math.floor(X-r);a<=X+r;a++)for(let b=Math.floor(Y-r);b<=Y+r;b++){
        if(a<0||b<0||a>=n||b>=n)continue
        const k=(b*n+a)*4
        data[k]=data[k+1]=data[k+2]=value;data[k+3]=255
      }
    }
  }
  stroke(128,0,128,254,7,93)
  for(let i=0;i<38;i++){
    const t=i/39,y=1+213*t,s=i%2?1:-1,w=(1-.8*t)*(63+54*rand())
    const h=29+38*(1-t)*rand()
    stroke(128,y,128+s*w,y+h,4,141)
    for(let j=0;j<27;j++){
      const p=j/27,x=128+s*w*p,z=y+h*p
      stroke(x,z,x+s*(3+rand()*19),z+rand()*32-6,1.5+rand()*2,109+rand()*87+p*50)
    }
  }
  stroke(0,0,16,0,12,255)
  spray=new T.DataTexture(data,n,n)
  spray.magFilter=T.LinearFilter;spray.minFilter=T.LinearMipmapLinearFilter
  spray.generateMipmaps=spray.needsUpdate=true
  return spray
}

export function pine(count=46){
  const pos=[],uv=[],col=[]
  function tri(a,b,c,tone,coords){
    pos.push(...a,...b,...c)
    uv.push(...(coords||[0,0,0,0,0,0]))
    const color=new T.Color(tone)
    for(let k=0;k<3;k++)col.push(color.r,color.g,color.b)
  }
  for(let i=0;i<6;i++){
    const p=a=>[.031*Math.cos(a),-.14,.031*Math.sin(a)]
    tri(p(i*Math.PI/3),[0,1,0],p((i+1)*Math.PI/3),0x866346)
  }
  for(let i=0;i<count;i++){
    const t=i/count,a=i*2.4,c=Math.cos(a),s=Math.sin(a),y=.19+.85*t
    const r=.36*(1-t*.89)*(.92+.18*Math.cos(i*4)),w=r*.62
    const branch=(v,b,h)=>[v*r*c-b*w*s,y+h,v*r*s+b*w*c]
    const root=branch(0,0,.046),tip=branch(1,0,-r*.21+.076*t)
    for(const side of [-1,1]){
      const l=branch(0,side,-.019),e=branch(1,side,-r*.42+.058*t)
      const tone=t<.22?0x7f926c:t<.72?0xc9d5ad:0xfffede
      tri(root,l,tip,tone,[.5,0,.5+side*.5,0,.5,1])
      tri(l,e,tip,tone,[.5+side*.5,0,.5+side*.5,1,.5,1])
    }
  }
  const g=new T.BufferGeometry()
  for(const [k,arr,d] of [['position',pos,3],['color',col,3],['uv',uv,2]])
    g.setAttribute(k,new T.Float32BufferAttribute(arr,d))
  g.computeVertexNormals()
  return g
}
