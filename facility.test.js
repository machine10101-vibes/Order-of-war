import {test} from 'node:test'
import assert from 'node:assert/strict'
import {books} from './catalog.js'
import {createHash} from 'node:crypto'

test('88 buildings have distinct meshes in both detail modes with stable rotating mounts',async()=>{
  const ctx={fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try{
    const {model}=await import('./models.js')
    const hashes=new Set(),surfaces=new Set()
    for(const {buildings,core} of books){
      for(const d of [...buildings,core]){
        const joints=d.i===21?['hull','glass']:d.i>=10&&d.i<=14?['base','turret']:[5,15,18].includes(d.i)?['base','spin']:['hull']
        let last=0
        for(const close of [false,true]){
          const m=model(d,close),other=model(d,close)
          const hash=createHash('sha256')
          assert.deepEqual(m.children.map(x=>x.name),joints,d.name)
          let size=0
          for(const [j,mesh] of m.children.entries()){
            const g=mesh.geometry
            assert.equal(g,other.children[j].geometry)
            assert.notEqual(mesh,other.children[j])
            if(d.i!==21)surfaces.add(mesh.material)
            const {normal,position,uv,finish}=g.attributes
            assert.ok(position.count>0)
            for(const attr of (d.i===21?[position,normal]:[position,normal,uv,finish])){
              assert.equal(attr.count,position.count)
              assert.ok(attr.array.every(Number.isFinite),d.name)
            }
            hash.update(position.array)
            size+=position.count
          }
          assert.ok(size>last,d.name)
          last=size
          hashes.add(hash.digest('hex'))
        }
      }
    }
    assert.equal(surfaces.size,1)
    assert.equal(hashes.size,176)
  }finally{delete globalThis.document}
})
