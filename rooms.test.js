import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {inflateSync} from 'node:zlib'
import {rooms} from './server.mjs'
import {packet} from './orders.js'

async function start(t){
  const server=rooms().listen(0,'127.0.0.1')
  await once(server,'listening')
  const url='127.0.0.1:'+server.address().port
  const clients=[]
  t.after(()=>{for(const s of clients)s.close();server.shutdown()})
  assert.match(await (await fetch('http://'+url+'/healthz')).text(),/rooms v1/)
  return async (hello)=>{
    const ws=new WebSocket('ws://'+url+'/rooms')
    ws.binaryType='arraybuffer'
    const messages=[]
    clients.push(ws)
    ws.onmessage=e=>messages.push(JSON.parse(typeof e.data==='string'?e.data:inflateSync(e.data).toString()))
    const send=m=>ws.send(JSON.stringify(m))
    const read=async(op,check=()=>true)=>{
      const start=Date.now()
      while(Date.now()-start<12000){
        const i=messages.findIndex(m=>m.op===op&&check(m))
        if(i>=0)return messages.splice(0,i+1)[i]
        await new Promise(r=>setTimeout(r,12))
      }
      throw Error('Timed out reading '+op+' after '+messages.at(-1)?.op)
    }
    await once(ws,'open')
    send(hello)
    return {send,read,close:()=>ws.close()}
  }
}
const settings={op:'create',map:2,level:1,mode:'nexus',slot:2,f:0,fill:false,zip:true}
test('four real sockets, host privileges, movement, seat recovery and last commander standing',async t=>{
  const client=await start(t)
  const a=await client(settings)
  const {code}=await a.read('ticket')
  a.send({op:'launch'})
  assert.match((await a.read('issue')).text,/Invite/)
  const join={op:'join',code}
  const b=await client(join),c=await client(join),d=await client(join)
  const seat=await c.read('ticket')
  const lobby=await a.read('lobby',m=>m.people.length===4)
  assert.equal(new Set(lobby.people.map(p=>p.slot)).size,4)
  assert.equal(new Set(lobby.people.map(p=>p.f)).size,4)
  assert.ok(lobby.people.every(p=>p.online&&!p.token))
  b.send({op:'launch'})
  assert.match((await b.read('issue')).text,/host/)
  const full=await client(join)
  assert.match((await full.read('issue')).text,/full/)
  a.send({op:'launch'})
  const views=await Promise.all([a,b,c,d].map(s=>s.read('frame')))
  assert.deepEqual(views.map(f=>f.teams[0].f),[0,1,2,3])
  assert.ok(views.every(f=>f.teams.every(s=>!s.ai)&&f.units.length===9))
  const unit=f=>f.units.find(u=>!u.b)
  const u=unit(views[2]),point={x:185,z:155}
  c.send(packet('order',[[unit(views[0])],point]))
  assert.match((await c.read('issue')).text,/unavailable/)
  c.send(packet('order',[[u],point]))
  await c.read('frame',m=>unit(m).orders.length===1)
  c.close()
  const fake=await client({op:'resume',code,token:'wrong'})
  assert.match((await fake.read('issue')).text,/expired/)
  const resumed=await client({...seat,op:'resume',zip:true})
  const next=await resumed.read('frame',m=>m.clock>.4)
  assert.equal(unit(next).id,u.id)
  assert.notEqual(unit(next).x,u.x)
  assert.equal(next.teams[0].f,2)
  for(const s of [a,b,resumed])s.send({op:'leave'})
  const result=await d.read('frame',m=>m.end!==null)
  assert.equal(result.end,0)
})
test('AI fill is opt-in and leaves joined human players in control',async t=>{
  const client=await start(t)
  for(const fill of [false,true]){
    const a=await client(settings)
    const {code}=await a.read('ticket')
    const b=await client({op:'join',code,f:2})
    b.send({op:'choose',slot:0,f:3})
    const lobby=await a.read('lobby',m=>m.people[1]?.f===3)
    assert.equal(lobby.fill,false)
    assert.equal(lobby.people[1].slot,0)
    b.send({op:'fill',fill:true})
    assert.match((await b.read('issue')).text,/host/)
    a.send({op:'fill',fill})
    await b.read('lobby',m=>m.fill===fill)
    a.send({op:'launch'})
    const f=await b.read('frame')
    assert.equal(f.teams.length,fill?4:2)
    assert.equal(f.teams.filter(p=>p.ai).length,fill?2:0)
    assert.equal(f.teams[0].f,3)
    assert.equal(f.slots[0],0)
    a.send({op:'leave'});b.send({op:'leave'})
  }
})
