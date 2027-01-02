import test from 'node:test'
import assert from 'node:assert/strict'
import { maps, frontiers, pigment } from './maps.js'
import { relief, strata } from './geology.js'
import { Landscape } from './landscape.js'
import * as T from './assets/three.js'

test('Each theatre has its own erosion, lighting and reversible orientation',()=>{
  assert.equal(maps.length,16)
  assert.equal(strata.length,maps.length)
  assert.equal(new Set(maps.map(m=>m.palette.join())).size,maps.length)
  const profiles=new Set()
  for (const m of maps){
    const samples=[]
    for(let x=-90;x<=90;x+=7)for(let z=-90;z<=90;z+=9){
      const t=relief(m.id,x,z,3.7)
      assert.ok(Math.abs(t-relief(m.id,-x,-z,3.7))<1e-8)
      samples.push(t.toFixed(2))
      assert.ok(pigment(m,x+90,z+90).every(v=>v>=0&&v<=255))
    }
    profiles.add(samples.join())
  }
  assert.equal(profiles.size,16)
})

test('All 16 rendered floors follow simulation height and keep roads and objectives clear',()=>{
  const land=new Landscape(new T.Scene(),new T.Texture())
  const meshes=[land.rocks,land.scree,land.tufts,land.ridges,land.trees]
  const pos=land.floor.geometry.attributes.position
  const matrix=new T.Matrix4()
  const snapshot=()=>meshes.map(mesh=>mesh.instanceMatrix.array.slice(0,mesh.count*16))
  land.set(maps[0])
  const first=snapshot()
  for(const m of maps){
    land.set(m)
    assert.equal(pos.count,413*413)
    for(let i=0;i<pos.count;i+=37){
      assert.ok(Math.abs(pos.getY(i)-m.height(pos.getX(i),pos.getZ(i)))<1e-5)
    }
    assert.ok(land.scree.count>0)
    assert.equal(land.trees.count>0,m.biome==='Forest')
    for(const mesh of meshes){
      assert.ok(mesh.count<=mesh.instanceMatrix.count)
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix)
        const x=matrix.elements[12],z=matrix.elements[14]
        assert.ok(m.route.offset(x,z)>3.81)
        for(const p of [...m.relays,...m.stations,...m.vents,...m.veins])
          assert.ok((x-p.x)**2+(z-p.z)**2>4.39**2)
      }
    }
  }
  land.set(maps[0])
  assert.deepEqual(snapshot(),first)
})

test('Nexus pads are level and all terrain surfaces are finite after weathering',()=>{
  for(const m of maps){
    for(const [x,z] of [[32,148],[148,32]]){
      for(let dx=-8;dx<=8;dx++)for(let dz=-8;dz<=8;dz++){
        assert.ok(Math.abs(m.height(x+dx,z+dz))<.01,m.name)
      }
    }
    for(let x=-13;x<=193;x++)for(let z=-13;z<=193;z++)
      assert.ok(Number.isFinite(m.height(x,z)),m.name)
  }
})

test('No prebuilt habitats, groves stay on land and zoom keeps all objectives',()=>{
  const scene=new T.Scene(),l=new Landscape(scene,new T.Texture())
  for(const map of frontiers){
    l.set(map)
    assert.equal(l.tiles.length,36)
    assert.ok(!scene.children.some(o=>o.material?.transparent))
    assert.equal(map.domes,undefined)
    assert.equal(map.route.domes,undefined)
    for(const mesh of l.clusters){
      const source=mesh.userData.source
      for(let i=0;i<mesh.count;i++){
        const x=mesh.instanceMatrix.array[16*i+12],z=mesh.instanceMatrix.array[16*i+14]
        if(map.biome==='Forest'&&source===l.trees){
          assert.ok(map.moisture(x,z)<.611)
          assert.ok(map.height(x,z)>-1.091)
        }
      }
    }
    l.detailAt(3)
    assert.equal(l.ore.count,216)
    assert.equal(l.pad.count,5)
    for(const m of l.clusters){
      if(m.userData.source===l.trees)assert.equal(m.geometry,l.farPine)
      if(m.userData.source===l.scree)assert.equal(m.visible,false)
    }
    l.detailAt(20)
    for(const m of l.clusters){
      assert.ok(m.visible)
      assert.equal(m.geometry,m.userData.source.geometry)
    }
  }
})
