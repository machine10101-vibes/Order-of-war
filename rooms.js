import {frontiers,preview} from './maps.js'
import {corners,colors} from './frontier.js'
import {factions} from './catalog.js'
import {clientGame,applyFrame} from './frames.js'

const $=id=>document.getElementById(id)
const ticket='order3030.room'
const zip=typeof DecompressionStream==='function'
export function session(){
  try{return JSON.parse(sessionStorage.getItem(ticket))}catch{return null}
}
function store(value){
  try{if(value)sessionStorage.setItem(ticket,JSON.stringify(value));else sessionStorage.removeItem(ticket)}catch{}
}
// Same-origin hosting for local development and the game service.
const remoteHost=''
const host=location.protocol==='file:'||location.hostname==='appassets.androidplatform.net'||location.hostname.endsWith('.github.io')
  ?remoteHost:location.host
const endpoint=(location.protocol==='http:'?'ws://':'wss://')+host+'/rooms'
export function connect(request,{show,exit,onStart,notice,onError}){
  let ws,game,closed=false,retry,timeout,attempt=0,token,sequence=Promise.resolve()
  function send(msg){
    if(!closed&&ws?.readyState===1)ws.send(JSON.stringify(msg))
  }
  function leave(){
    send({op:'leave'})
    closed=true;store(null);clearTimeout(retry);clearTimeout(timeout)
    ws?.close()
  }
  const cancel=()=>{leave();exit()}
  const fail=text=>{leave();onError(text)}
  function lobby(r){
    const m=frontiers[r.map],admin=r.host===r.you
    const team=r.people.find(p=>p.slot===r.you)
    const slots=[r.you,...r.people.filter(p=>p!==team).map(p=>p.slot)]
    const full=slots.concat(r.fill?[0,1,2,3].filter(s=>!slots.includes(s)):[])
    show('Online room',`<section class="roomHeader"><div><small>Invite code</small><strong>${r.code}</strong></div><button id="invite">Copy invite</button></section>
      <div class="roomBody"><div><canvas id="roomChart"></canvas><h3>${m.name}</h3><small>${m.biome} · 360 × 360 m · ${r.mode}</small></div>
      <section><small>${slots.length} / 4 human players</small>
      ${corners.map((label,i)=>{
        const person=r.people.find(p=>p.slot===i)
        const tag=person?(person.online?i===r.host?'Host':'Human':'Reconnecting'):r.fill?'AI if empty':'Open'
        return `<div class="seat" style="--side:${colors[full.indexOf(i)]||'#81909e'}"><b>${label}</b><span>${person?factions[person.f].name:i===r.you?'You':'—'} ${i===r.you?' · You':''}</span><small>${tag}</small></div>`
      }).join('')}
      <div class="roomSettings"><label>Your faction<select id="roomFaction">${factions.map(({id,name})=>`<option value="${id}" ${team.f===id?'selected':r.people.some(p=>p.f===id)?'disabled':''}>${name}</option>`).join('')}</select></label>
      <label>Start<select id="roomSeat">${corners.map((name,i)=>`<option value="${i}" ${r.you===i?'selected':slots.includes(i)?'disabled':''}>${name}</option>`).join('')}</select></label></div>
      <label class="fillSetting"><input id="fillAI" type="checkbox" ${r.fill?'checked':''} ${admin?'':'disabled'}> Fill empty seats with AI</label>
      <p id="roomStatus" role="status">${admin?(slots.length<2&&!r.fill?'Invite a player or enable AI.':'Launch when everyone has joined.'):'Waiting for the host to launch.'}</p>
      </section></div><div class="row"><button id="leaveRoom">Leave room</button>${admin?`<button class="primary" id="launchRoom" ${(slots.length<2&&!r.fill)||r.people.some(p=>!p.online)?'disabled':''}>Launch battle</button>`:''}</div>`,false,cancel)
    $('panel').classList.add('roomDialog')
    preview($('roomChart'),m,full.length,0,full)
    $('leaveRoom').onclick=cancel
    $('roomFaction').onchange=e=>send({op:'choose',f:+e.target.value})
    $('roomSeat').onchange=e=>send({op:'choose',slot:+e.target.value})
    $('fillAI').onchange=e=>send({op:'fill',fill:e.target.checked})
    if(admin)$('launchRoom').onclick=()=>send({op:'launch'})
    $('invite').onclick=async()=>{
      const base=location.protocol==='file:'||location.hostname==='appassets.androidplatform.net'?'https://'+host+'/':location.origin+location.pathname
      try{await navigator.clipboard.writeText(base+'?room='+r.code);$('invite').textContent='Invite copied'}
      catch{$('roomStatus').textContent='Share room code '+r.code}
    }
  }
  async function message(raw,current){
    if(typeof raw!=='string'){
      const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))
      raw=await new Response(stream).text()
    }
    if(closed||ws!==current)return
    const msg=JSON.parse(raw)
    if(msg.op==='issue'){
      if(!token)return fail(msg.text)
      if(game)notice(msg.text,true)
      else if($('roomStatus'))$('roomStatus').textContent=msg.text
    }
    if(msg.op==='expired')return fail('This room has closed.')
    if(msg.op==='ticket'){
      attempt=0;token={op:'resume',code:msg.code,token:msg.token}
      store(token)
      if(game)notice('Reconnected')
    }
    if(msg.op==='lobby')lobby(msg)
    if(msg.op==='frame'){
      if(!game){
        game=clientGame(msg,send)
        game.room=token.code
        await onStart(game)
      }else applyFrame(game,msg)
      if(msg.countdown&&game.countdown!==msg.countdown)notice('Deployment in '+msg.countdown+' s')
      game.countdown=msg.countdown
      if(msg.end!==null){store(null);closed=true;ws.close()}
    }
  }
  function open(){
    if(closed)return
    if(!host)return fail('Open the multiplayer server in a browser to play online.')
    let current
    try{current=ws=new WebSocket(endpoint)}
    catch{return fail('This browser could not open the room connection.')}
    ws.binaryType='arraybuffer'
    timeout=setTimeout(()=>{if(ws===current&&current.readyState!==1)current.close()},token?8000:60000)
    ws.onopen=()=>{clearTimeout(timeout);send({...token||request,zip})}
    // A busy GPU may stall the main thread. Retain only the newest complete
    // snapshot while decoding, preserving ordering of all lobby messages.
    let pending
    ws.onmessage=e=>{
      const snapshot=typeof e.data!=='string'||e.data.startsWith('{"op":"frame"')
      if(snapshot&&pending){pending.data=e.data;return}
      const job={data:e.data}
      pending=snapshot?job:null
      sequence=sequence.then(()=>{
        if(pending===job)pending=null
        return message(job.data,current)
      }).catch(err=>{
      console.error(err);fail('Could not synchronize this match.')
    })}
    ws.onclose=()=>{
      if(closed||ws!==current)return
      clearTimeout(timeout)
      if(!token||++attempt>7)return fail('Connection lost. The room may have closed.')
      if(game)notice('Reconnecting to the room…',true)
      else if($('roomStatus'))$('roomStatus').textContent='Reconnecting…'
      retry=setTimeout(open,Math.min(5000,700*attempt))
    }
  }
  show('Connecting', '<p id="roomStatus">Contacting the match server… The first connection can take a minute.</p>',true,cancel)
  open()
  return leave
}
