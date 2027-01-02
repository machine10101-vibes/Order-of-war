import {test} from 'node:test'
import assert from 'node:assert/strict'
import {books} from './catalog.js'
test('All 140 units preserve joint order and use shared detail buffers at both zoom levels',async()=>{
 const ctx={createImageData:()=>({data:new Uint8Array(512*512*4)}),putImageData(){},strokeRect(){},fillRect(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
   const {model}=await import('./models.js')
   const surfaces=new Set()
   for(const book of books)for(const d of book.units){
     const hi=model(d),low=model(d,false)
     assert.deepEqual(hi.children.map(m=>m.name),low.children.map(m=>m.name))
     const size=g=>g.children.reduce((a,m)=>a+m.geometry.attributes.position.count,0)
     assert.ok(size(hi)>size(low),d.name)
     for(const [rig,level] of [[hi,true],[low,false]]){
       const copy=model(d,level)
       for(const [i,m] of rig.children.entries()){
         assert.equal(m.geometry,copy.children[i].geometry)
         surfaces.add(m.material)
         const {position,normal,finish,uv}=m.geometry.attributes
         for(const a of [position,normal,finish,uv]){
           assert.equal(a.count,position.count,d.name)
           assert.ok(a.array.every(Number.isFinite),d.name)
         }
       }
     }
   }
   assert.equal(surfaces.size,1)
 }finally{delete globalThis.document}
})
