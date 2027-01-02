import {initRecon} from './recon.js'
import {Battle} from './battle.js'
import {books,oxygen,BIODOME} from './catalog.js'
import {maps,frontiers} from './maps.js'

// Reference table preserves shared targets, in-flight ordnance and escort cycles.
// Definitions are rebound to the catalog so model and terrain caches stay shared.
const fixed = [...maps,...books,...books.flatMap(b=>[...b.units,...b.structures.slice(0,21)]),...frontiers,
  // Append only. Changing earlier indexes corrupts version 9 saves.
  ...books.map(b=>b.structures[BIODOME])]
const keys = new Map(fixed.map((v,i)=>[v,-1-i]))
export function checkpoint(game,groups=[],selection=[],camera={}) {
 if(game.end!==null)throw Error('Battle finished')
 const ids=new Map(keys),nodes=[]
 function encode(v) {
   if(typeof v==='number'&&!Number.isFinite(v))return {number:String(v)}
   if(!v||typeof v!=='object')return v
   if(!ids.has(v)){
     ids.set(v,nodes.length)
     const node=Array.isArray(v)?[]:{}
     nodes.push(node)
     for(const [k,x] of Object.entries(v))if(typeof x!=='function'&&x!==undefined)node[k]=encode(x)
   }
   return {ref:ids.get(v)}
 }
 const root=encode({game,groups,selection,camera})
 return JSON.stringify({version:9,root,nodes})
}
export function restore(raw) {
 const {version,root,nodes}=JSON.parse(raw)
 if(version!==9||!Array.isArray(nodes))throw Error('Incompatible checkpoint')
 function decode(v) {
   if(!v||typeof v!=='object')return v
   if(v.number==='-Infinity')return -Infinity
   if(v.number==='Infinity')return Infinity
   if(!Number.isInteger(v.ref))throw Error('Invalid reference')
   const obj=v.ref<0?fixed[-1-v.ref]:nodes[v.ref]
   if(!obj)throw Error('Missing object')
   return obj
 }
 for(const node of nodes)for(const k of Object.keys(node))node[k]=decode(node[k])
 const data=decode(root),g=data.game
 if(![...maps,...frontiers].includes(g.map)||g.end!==null||g.network||g.teams.length<2||g.teams.length>g.map.starts.length||
   g.teams.some(s=>s.book!==books[s.f]||(!s.out&&!g.all.includes(s.core)))||
   g.all.some(u=>!keys.has(u.d))||!Number.isFinite(g.clock))throw Error('Invalid checkpoint')
 Object.setPrototypeOf(g,Battle.prototype)
 g.size=g.map.size;g.slots??=[0,1];g.teams.forEach((s,i)=>s.ai??=i>0)
 for(const s of g.teams){
   s.o??=oxygen.start
   g.oxygenSupply(s)
 }
 g.outcrops??=[] // Preserve older layouts without spawning rocks under existing bases.
 initRecon(g)
 return data
}
