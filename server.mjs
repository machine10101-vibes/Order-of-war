import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {randomBytes} from 'node:crypto'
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
  function lobby(r){
    for(const p of r.people)send(p.ws,{op:'lobby',code:r.code,map:r.map,level:r.level,mode:r.mode,
      you:p.slot,host:r.people[0].slot,fill:r.fill,
      people:r.people.map(({slot,f,ws})=>({slot,f,online:!!ws}))})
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
    const p={slot,f,token:key(),ws}
    r.people.push(p)
    ws.player=p;ws.room=r
    send(ws,{op:'ticket',code:r.code,token:p.token})
    lobby(r)
  }
  function receive(ws,msg){
    if(!msg||typeof msg.op!=='string')return
    const p=ws.player,r=ws.room
    if(!p){
      if(msg.op==='create'){
        if(games.size>=20)return warn(ws,'All rooms busy. Try again later.')
        if(!integer(msg.map,16)||!integer(msg.level,3)||!integer(msg.slot,4)||!integer(msg.f,4)||
           !['nexus','control','crown'].includes(msg.mode))return warn(ws,'Invalid room settings.')
        let code
        do{code=randomBytes(4).toString('hex').toUpperCase()}while(games.has(code))
        const room={code,map:msg.map,level:msg.level,mode:msg.mode,fill:msg.fill===true,people:[],born:Date.now()}
        games.set(code,room)
        return enlist(ws,room,msg.f,msg.slot)
      }
      const room=games.get(msg.code)
      if(!room)return warn(ws,'Room not found. Check the code or create a new room.')
      if(msg.op==='resume'){
        const member=room.people.find(u=>u.token===msg.token)
        if(!member)return warn(ws,'Your seat has expired.')
        const previous=member.ws
        member.ws=ws;ws.room=room;ws.player=member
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
    if(msg.op==='leave'){p.ws=null;remove(r,p);ws.close();return}
    if(r.g){
      if(msg.op==='order'&&!execute(r.g,p.team,msg))warn(ws,'Order unavailable')
      return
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
    const factions=r.people.map(p=>p.f),slots=r.people.map(p=>p.slot),ai=[]
    r.people.forEach((p,i)=>p.team=i)
    if(r.fill)for(let slot=0;slot<4;slot++)if(!slots.includes(slot)){
      ai.push(factions.length);slots.push(slot)
      factions.push([0,1,2,3].find(f=>!factions.includes(f)))
    }
    r.g=new Battle(factions[0],factions[1],r.level,undefined,r.map,r.mode,{slots,factions,ai,network:true})
    r.born=Date.now()
    r.start=r.born+4500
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
        if(!ws.player)ws.zip=msg?.zip===true
        receive(ws,msg)
      }catch{warn(ws,'Invalid request')}
    })
    const limit=setTimeout(()=>{if(!ws.player)ws.close()},15000)
    ws.on('error',()=>socket.destroy())
    ws.on('close',()=>{
      clearTimeout(limit);connections.delete(ws)
      const p=ws.player
      if(p?.ws===ws){
        p.ws=null;p.left=Date.now()
        if(!ws.room.g)lobby(ws.room)
      }
    })
  })
  let even=false
  const timer=setInterval(()=>{
    even=!even
    const now=Date.now()
    for(const r of games.values()){
      try{
        for(const p of [...r.people])if(!p.ws&&now-p.left>(r.g?departed:15000))remove(r,p)
        if(!r.people.length)continue
        if(now-r.born> (r.g?10800000:1800000)||now-r.finished>60000){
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
