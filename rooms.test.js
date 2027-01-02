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

test('public queue counts each player once, removes dropouts, then launches four humans automatically',async t=>{
  const client=await start(t)
  const enter=async name=>{
    const ws=await client({op:'hello',oxygen:true,name,zip:true})
    await ws.read('hall')
    return ws
  }
  const a=await enter('Quartz'),b=await enter('Jet'),c=await enter('Slate')
  a.send({op:'queue'});a.send({op:'queue'})
  b.send({op:'queue'})
  await a.read('hall',m=>m.waiting===2&&m.queued)
  b.send({op:'cancelQueue'})
  await b.read('hall',m=>!m.queued&&m.waiting===1)
  const dropped=await enter('Lost')
  dropped.send({op:'queue'})
  await dropped.read('hall',m=>m.queued)
  dropped.close()
  await a.read('hall',m=>m.online===3&&m.waiting===1)
  a.send(settings)
  assert.match((await a.read('issue')).text,/Leave the queue/)
  b.send({op:'queue'});c.send({op:'queue'})
  await a.read('hall',m=>m.waiting===3)
  const d=await enter('Granite')
  d.send({op:'queue'})
  const four=[a,b,c,d]
  const tickets=await Promise.all(four.map(s=>s.read('ticket')))
  assert.equal(new Set(tickets.map(v=>v.code)).size,1)
  const frames=await Promise.all(four.map(s=>s.read('frame')))
  assert.equal(new Set(frames.map(v=>v.map)).size,1)
  assert.equal(new Set(frames.map(v=>v.slots[0])).size,4)
  assert.equal(new Set(frames.map(v=>v.teams[0].f)).size,4)
  assert.deepEqual(frames.map(v=>v.teams[0].pilot),['Quartz','Jet','Slate','Granite'])
  assert.ok(frames.every(f=>f.teams.every(s=>!s.ai)&&f.mode==='nexus'))
  const e=await enter('Newcomer')
  e.send({op:'queue'})
  const waiting=await e.read('hall',m=>m.queued)
  assert.equal(waiting.waiting,1)
  assert.deepEqual(waiting.players,[])
})
test('custom invitations support accepting, declining and withdrawing without leaking private codes to others',async t=>{
  const client=await start(t)
  const enter=name=>client({op:'hello',oxygen:true,name})
  const a=await enter('North'),b=await enter('South'),c=await enter('West'),d=await enter('East')
  const all=await a.read('hall',m=>m.players.length===4)
  const id=name=>all.players.find(p=>p.name===name).id
  assert.ok(all.players.every(p=>!p.token&&!p.code))
  a.send(settings)
  const ticket=await a.read('ticket')
  a.send({op:'invite',to:id('South')})
  const invite=await b.read('invitation')
  assert.equal(invite.from,'North')
  assert.equal(invite.code,ticket.code)
  b.send({op:'join',code:invite.code})
  const joined=await a.read('lobby',r=>r.people.length===2)
  assert.equal(joined.people[1].name,'South')
  b.send({op:'invite',to:id('East')})
  const offer=await d.read('invitation')
  d.send({op:'decline',code:offer.code,sender:offer.sender})
  await b.read('response',m=>m.text.includes('declined'))
  const hall=await c.read('hall',m=>m.players.length===2)
  assert.ok(!JSON.stringify(hall).includes(ticket.code))
  c.send({...settings,slot:3})
  const other=await c.read('ticket')
  const e=await enter('Visitor')
  const fresh=await e.read('hall')
  c.send({op:'invite',to:fresh.you})
  assert.equal((await e.read('invitation')).code,other.code)
  c.send({op:'leave'})
  assert.equal((await e.read('withdrawn')).code,other.code)
})

test('older clients get an update prompt before taking an online seat', async t=>{
  const client=await start(t)
  const old=await client({op:'hello',name:'Legacy'})
  assert.match((await old.read('issue')).text,/update your app/)
  old.send(settings)
  assert.match((await old.read('issue')).text,/0.18.0/)
  const fresh=await client({op:'hello',name:'Current',oxygen:true})
  assert.equal((await fresh.read('hall')).online,1)
})
