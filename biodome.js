import * as T from './assets/three.js'

// One reusable greenhouse prototype per landscape. All four instances share
// the glazing, triangulated frame, planting trays and service machinery.
export function biodomes(scene){
  const body=[],glass=[]
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  const up=v(0,1,0)
  const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,8)
  const leaf=new T.IcosahedronGeometry(1,0)
  const drum=new T.CylinderGeometry(1,1,1,44)
  function part(g,color,p,w,h,d,yaw=0,axis=null){
    const q=new T.Quaternion()
    if(axis)q.setFromUnitVectors(up,axis)
    else q.setFromAxisAngle(up,yaw)
    body.push({g,color,p,w,h,d,q})
  }
  function beam(a,b,r,color){
    const dir=b.clone().sub(a)
    part(tube,color,a.clone().lerp(b,.5),r,dir.length(),r,0,dir.normalize())
  }
  const slate=0x3a444c,alloy=0xc2bfb1
  part(drum,slate,v(0,.19,0),4.72,.84,4.72)
  part(drum,alloy,v(0,.61,0),4.58,.16,4.58)
  part(drum,0x253734,v(0,.7,0),4.27,.06,4.27)
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,s=Math.sin(a),c=Math.cos(a)
    part(box,i%6===0?0xc48333:0x60686b,v(4.69*s,.24,4.69*c),1.12,.53,.28,a)
    if(i%3===0){
      part(box,slate,v(4.7*s,.62,4.7*c),.84,1.24,.8,a)
      part(box,0x89ffeb,v(4.7*s,1.26,4.7*c),.65,.065,.28,a)
    }
  }
  for(let i=-2;i<=2;i++){
    const n=4-Math.abs(i)
    part(box,0x7e8e82,v(i*1.32,.87,0),1.06,.32,n*1.71)
    for(let j=-n;j<n;j++){
      const h=.46+.55*Math.sin(i*13+j*7)**2
      for(const k of [-1,1]){
        part(leaf,k===1?0x7dba56:0x286044,v(i*1.32+k*.23,1.12+(k+1)*.1,j*.84+.4),.4,h*.78,.54,j)
      }
    }
  }
  const polar=(row,k)=>{
    const a=Math.PI*k/10+(row%2)*Math.PI/20,b=row*.216
    return v(4.42*Math.sin(a)*Math.cos(b),.72+4.35*Math.sin(b),4.42*Math.cos(a)*Math.cos(b))
  }
  const tri=(a,b,c)=>glass.push(...a.toArray(),...b.toArray(),...c.toArray())
  for(let j=0;j<7;j++)for(let i=0;i<20;i++){
    const a=polar(j,i),b=polar(j,i+1),c=polar(j+1,i),d=polar(j+1,i+1)
    if(j%2){tri(a,b,d);tri(a,d,c);beam(a,d,.026,alloy)}
    else{tri(a,b,c);tri(c,b,d);beam(b,c,.026,alloy)}
    beam(a,c,.036,slate);beam(a,b,j===0?.088:.037,alloy)
  }
  part(drum,slate,v(0,5.07,0),.59,.24,.59)
  part(drum,0xf4b95e,v(0,5.21,0),.38,.08,.38)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(glass,3));geo.computeVertexNormals()
  const panes=new T.InstancedMesh(geo,new T.MeshPhongMaterial({color:0x6fd6d8,specular:0xf3fffe,shininess:36,transparent:true,opacity:.34,depthWrite:false,flatShading:true}),4)
  scene.add(panes)
  const mat=new T.MeshStandardMaterial({roughness:.61,metalness:.17})
  const parts=[box,tube,leaf,drum].map(g=>{
    const list=body.filter(o=>o.g===g)
    const mesh=new T.InstancedMesh(g,mat,list.length*4)
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
    return {list,mesh}
  })
  return m=>{
    const matrix=new T.Matrix4(),tint=new T.Color()
    panes.count=0
    for(const {mesh} of parts)mesh.count=0
    for(const {x,z} of m.domes||[]){
      const y=m.height(x,z)
      panes.setMatrixAt(panes.count++,matrix.makeTranslation(x,y,z))
      for(const {mesh,list} of parts)for(const {color,p,w,h,d,q} of list){
        mesh.setColorAt(mesh.count,tint.set(color))
        mesh.setMatrixAt(mesh.count++,matrix.compose(v(x+p.x,y+p.y,z+p.z),q,v(w,h,d)))
      }
    }
    for(const mesh of [panes,...parts.map(o=>o.mesh)]){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
}
