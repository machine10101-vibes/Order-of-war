import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {randomBytes,randomInt} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {deflateSync} from 'node:zlib'
import {Battle} from './battle.js'
import {frame} from './frames.js'
import {execute} from './orders.js'
import {positions} from './frontier.js'
const Socket=createRequire(import.meta.url)('faye-websocket')
const integer=(x,n)=>Number.isInteger(x)&&x>=0&&x<n
const key=()=>randomBytes(18).toString('base64url')
const send=(ws,msg)=>{if(ws?.readyState===1)ws.send(JSON.stringify(msg))}
const warn=(ws,text)=>send(ws,{op:'issue',text})
const mime={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',png:'image/png',webp:'image/webp',jpg:'image/jpeg',apk:'application/vnd.android.package-archive',exe:'application/octet-stream',txt:'text/plain',oow:'application/octet-stream'}
const root=fileURLToPath(new URL('./',import.meta.url))
async function serve(req,res){
  const path=req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options','nosniff')
  if(path==='/healthz'){res.end('Order of War • rooms v1');return}
  const name=path==='/'?'index.html':path.slice(1)
  const type=mime[name.split('.').pop()]
  if(type&&/^(?:[a-z0-9-]+\.(?:js|css|html)|(?:assets|updates|downloads)\/[a-zA-Z0-9_.-]+)$/.test(name)){
    try{
      const bytes=await readFile(root+name)
      res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'})
      res.end(bytes);return
    }catch{}
  }
  res.writeHead(404);res.end()
}
export function rooms(){
  const server=createServer(serve),games=new Map(),connections=new Set()
  const departed=60000
  const queue=new Set()
  const nickname=(raw,ws)=>{
    const clean=typeof raw==='string'?raw.replace(/[^A-Za-z0-9 _-]/g,'').trim().slice(0,16):''
    const used=name=>[...connections].some(v=>v!==ws&&v.name?.toLowerCase()===name.toLowerCase())
    if(clean&&!used(clean))return clean
    if(ws.name)return ws.name
    let name
    do{name='Pilot-'+randomBytes(2).toString('hex').toUpperCase()}while(used(name))
    return name
  }
  function available(ws){
    return ws.readyState===1&&ws.inHall&&!ws.busy&&!ws.player&&!queue.has(ws)
  }
  let dirty=false
  function refreshHall(){dirty=true}
  function publish(){
    dirty=false
    const active=[...connections].filter(ws=>ws.readyState===1&&!ws.leaving&&ws.name)
    const players=active.filter(available).map(ws=>({id:ws.publicId,name:ws.name}))
    for(const ws of active){
      if(ws.room?.g||!ws.inHall||ws.tcp.writableLength>100000)continue
      send(ws,{op:'hall',you:ws.publicId,name:ws.name,online:active.length,players,
        queued:queue.has(ws),waiting:queue.size,elapsed:queue.has(ws)?Math.floor((Date.now()-ws.since)/1000):0})
    }
  }
  function allocate(map,level,mode,fill,quick=false){
    let code
    do{code=randomBytes(4).toString('hex').toUpperCase()}while(games.has(code))
    const room={code,map,level,mode,fill,quick,people:[],born:Date.now()}
    games.set(code,room)
    return room
  }
  function match(){
    for(const w of queue)if(w.readyState!==1||w.player)queue.delete(w)
    while(queue.size>=4&&games.size<20){
      const group=[...queue].slice(0,4)
      const room=allocate(randomInt(16),1,'nexus',false,true)
      const slots=positions(randomInt(4),4)
      const factions=[0,1,2,3]
      for(const [i,w] of group.entries()){
        queue.delete(w)
        enlist(w,room,factions.splice(randomInt(factions.length),1)[0],slots[i])
      }
      launch(room)
    }
  }
  function lobby(r){
    for(const p of r.people)send(p.ws,{op:'lobby',code:r.code,map:r.map,level:r.level,mode:r.mode,
      you:p.slot,host:r.people[0].slot,fill:r.fill,
      people:r.people.map(({slot,f,ws,name})=>({slot,f,name,online:!!ws}))})
  }
  function withdraw(r,from){
    for(const w of connections)if(w.offer?.code===r.code&&(!from||w.offer.from===from)){
      send(w,{op:'withdrawn',code:r.code})
      w.offer=null
    }
  }
  function remove(r,p){
    if(!r.people.includes(p))return
    r.people.splice(r.people.indexOf(p),1)
    if(!r.people.length){games.delete(r.code);return}
    if(r.g)r.g.eliminate(p.team)
    else lobby(r)
  }
  function enlist(ws,r,choice,slot){
    const f=[choice,0,1,2,3].find(f=>integer(f,4)&&!r.people.some(p=>p.f===f))
    ws.name??=nickname(null,ws)
    const p={slot,f,token:key(),ws,name:ws.name}
    r.people.push(p)
    ws.player=p;ws.room=r
    send(ws,{op:'ticket',code:r.code,token:p.token})
    ws.offer=null
    if(r.people.length===4)withdraw(r)
    if(!r.quick)lobby(r)
    refreshHall()
  }
  function receive(ws,msg){
    if(ws.leaving||!msg||typeof msg.op!=='string')return
    const p=ws.player,r=ws.room
    if(msg.op==='leave'){
      // The client initiates the close handshake after sending its surrender.
      ws.leaving=true;ws.inHall=false;queue.delete(ws)
      if(p?.ws===ws){withdraw(r,ws);p.ws=null;remove(r,p)}
      refreshHall()
      setTimeout(()=>{if(ws.readyState===1)ws.close()},3000).unref()
      return
    }
    if(!p){
      // Earlier clients cannot decode building 21 or manage oxygen. Explain
      // the update before they can reserve a seat in a live battle.
      if(msg.op==='hello')ws.needsUpdate=msg.oxygen!==true
      if(ws.needsUpdate){
        return warn(ws,'Biodomes require version 0.18.0 or later. Refresh the page or update your app to play online.')
      }
      if(msg.op==='hello'){
        if(!ws.inHall){
          ws.inHall=true;ws.publicId=randomBytes(8).toString('hex')
          ws.name=nickname(msg.name,ws)
        }
        return refreshHall()
      }
      if(ws.inHall){
        if(msg.op==='cancelQueue'){queue.delete(ws);return refreshHall()}
        if(msg.op==='queue'){
          if(queue.has(ws))return
          if(games.size>=20)return warn(ws,'All battlefields busy. Try again shortly.')
          ws.offer=null;ws.since=Date.now();ws.busy=false;queue.add(ws)
          refreshHall();return match()
        }
        if(queue.has(ws))return warn(ws,'Leave the queue before joining a custom room.')
        if(msg.op==='name'){
          const old=ws.name
          ws.name=nickname(msg.name,ws)
          if(old===ws.name&&msg.name!==old)warn(ws,'Choose a different callsign using letters, numbers, spaces or dashes.')
          return refreshHall()
        }
        if(msg.op==='setup'){ws.busy=true;return refreshHall()}
        if(msg.op==='decline'){
          const sender=games.get(msg.code)?.people.find(p=>p.ws?.publicId===msg.sender)
          if(sender&&ws.offer?.from===sender.ws&&ws.offer.code===msg.code){
            send(sender.ws,{op:'response',text:ws.name+' declined the invitation.'})
            ws.offer=null
          }
          return
        }
      }
      if(msg.op==='create'){
        if(games.size>=20)return warn(ws,'All rooms busy. Try again later.')
        if(!integer(msg.map,16)||!integer(msg.level,3)||!integer(msg.slot,4)||!integer(msg.f,4)||
           !['nexus','control','crown'].includes(msg.mode))return warn(ws,'Invalid room settings.')
        const room=allocate(msg.map,msg.level,msg.mode,msg.fill===true)
        return enlist(ws,room,msg.f,msg.slot)
      }
      const room=games.get(msg.code)
      if(!room)return warn(ws,'Room not found. Check the code or create a new room.')
      if(msg.op==='resume'){
        const member=room.people.find(u=>u.token===msg.token)
        if(!member)return warn(ws,'Your seat has expired.')
        const previous=member.ws
        member.ws=ws;ws.room=room;ws.player=member
        ws.name=member.name
        refreshHall()
        if(previous)previous.close()
        send(ws,{op:'ticket',code:room.code,token:member.token})
        if(!room.g)lobby(room)
        return
      }
      if(msg.op!=='join'||room.g||room.people.length>=4)return warn(ws,'This room is full or already playing.')
      const slot=positions(room.people[0].slot,4).find(i=>!room.people.some(v=>v.slot===i))
      return enlist(ws,room,msg.f,slot)
    }
    if(p.ws!==ws)return
    if(r.g){
      if(msg.op==='order'&&!execute(r.g,p.team,msg))warn(ws,'Order unavailable')
      return
    }
    if(msg.op==='invite'){
      if(r.people.length>=4)return warn(ws,'This room is full.')
      const target=[...connections].find(w=>available(w)&&w.publicId===msg.to)
      if(!target)return warn(ws,'That player is no longer available.')
      const now=Date.now()
      if(now<ws.nextInvite||now<target.nextOffer)return warn(ws,'Please wait before inviting again.')
      ws.nextInvite=now+2000;target.nextOffer=now+8000
      target.offer={code:r.code,from:ws}
      send(target,{op:'invitation',sender:ws.publicId,from:p.name,map:r.map,mode:r.mode,code:r.code})
      return send(ws,{op:'response',text:'Invitation sent to '+target.name+'.'})
    }
    if(msg.op==='choose'){
      if(integer(msg.f,4)&&!r.people.some(u=>u.f===msg.f))p.f=msg.f
      if(integer(msg.slot,4)&&!r.people.some(u=>u.slot===msg.slot))p.slot=msg.slot
      return lobby(r)
    }
    if(p!==r.people[0])return warn(ws,'Only the host can change this.')
    if(msg.op==='fill'){r.fill=msg.fill===true;return lobby(r)}
    if(msg.op!=='launch')return
    if(!r.fill&&r.people.length<2)return warn(ws,'Invite another player or enable AI.')
    if(r.people.some(u=>!u.ws))return warn(ws,'Waiting for a player to reconnect.')
    launch(r)
  }
  function launch(r){
    withdraw(r)
    const factions=r.people.map(p=>p.f),slots=r.people.map(p=>p.slot),ai=[]
    r.people.forEach((p,i)=>p.team=i)
    if(r.fill)for(let slot=0;slot<4;slot++)if(!slots.includes(slot)){
      ai.push(factions.length);slots.push(slot)
      factions.push([0,1,2,3].find(f=>!factions.includes(f)))
    }
    r.g=new Battle(factions[0],factions[1],r.level,undefined,r.map,r.mode,{slots,factions,ai,network:true})
    r.g.teams.forEach((team,i)=>{team.pilot=r.people[i]?.name})
    r.born=Date.now()
    r.start=r.born+(r.quick?8000:4500)
    refreshHall()
  }
  server.on('upgrade',(req,socket,head)=>{
    const origin=req.headers.origin
    const ok=origin==='https://machine10101-vibes.github.io'||origin==='https://appassets.androidplatform.net'||
      origin==='null'||origin==='https://'+req.headers.host||origin==='http://'+req.headers.host||!origin
    if(!ok||req.url!=='/rooms'||!Socket.isWebSocket(req)||connections.size>=96){socket.destroy();return}
    const ws=new Socket(req,socket,head,null,{maxLength:8192,ping:15})
    ws.tcp=socket;connections.add(ws)
    let since=Date.now(),count=0
    ws.on('message',({data})=>{
      if(typeof data!=='string')return
      if(Date.now()-since>=1000){count=0;since=Date.now()}
      if(++count>35){ws.close();return}
      try{
        const msg=JSON.parse(data)
        if(!ws.player&&typeof msg?.zip==='boolean')ws.zip=msg.zip
        receive(ws,msg)
      }catch{warn(ws,'Invalid request')}
    })
    const limit=setTimeout(()=>{if(!ws.player&&!ws.inHall&&!ws.needsUpdate)ws.close()},15000)
    ws.on('error',()=>socket.destroy())
    ws.on('close',()=>{
      clearTimeout(limit);connections.delete(ws);queue.delete(ws);refreshHall()
      const p=ws.player
      if(p?.ws===ws){
        withdraw(ws.room,ws);p.ws=null;p.left=Date.now()
        if(!ws.room.g)lobby(ws.room)
      }
    })
  })
  let even=false
  const timer=setInterval(()=>{
    even=!even
    const now=Date.now()
    if(queue.size>=4)match()
    if(dirty)publish()
    for(const r of games.values()){
      try{
        for(const p of [...r.people])if(!p.ws&&now-p.left>(r.g?departed:15000))remove(r,p)
        if(!r.people.length)continue
        if(now-r.born> (r.g?10800000:1800000)||now-r.finished>60000){
          withdraw(r)
          for(const p of r.people){send(p.ws,{op:'expired'});p.ws?.close()}
          games.delete(r.code);continue
        }
        if(!r.g)continue
        if(now>=r.start&&r.g.end===null)r.g.tick(.05)
        if(r.g.end!==null)r.finished??=now
        if(!even)continue
        for(const p of r.people){
          const ws=p.ws
          if(!ws||ws.readyState!==1||ws.tcp.writableLength>200000||ws.final)continue
          const data=frame(r.g,p.team)
          data.countdown=Math.max(0,Math.ceil((r.start-now)/1000))
          const json=JSON.stringify(data)
          ws.send(ws.zip?deflateSync(json,{level:2}):json)
          if(data.end!==null)ws.final=true
        }
      }catch(e){
        console.error('Room halted',e.message)
        for(const p of r.people){warn(p.ws,'Room closed. Please start a new match.');p.ws?.close()}
        games.delete(r.code)
      }
    }
  },50)
  server.shutdown=()=>{
    clearInterval(timer)
    for(const ws of connections)ws.tcp.destroy()
    server.close()
  }
  server.on('close',()=>clearInterval(timer))
  return server
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const server=rooms()
  server.listen(Number(process.env.PORT)||8133,'0.0.0.0',()=>console.log('Order of War rooms ready'))
  process.on('SIGTERM',()=>server.shutdown())
}
