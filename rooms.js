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
// Only local development and Render previews use their own server.
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const host=local||location.hostname.endsWith('.onrender.com')?location.host:'order-of-war-3030.onrender.com'
const endpoint=(local&&location.protocol==='http:'?'ws://':'wss://')+host+'/rooms'
export function connect({show,exit,onStart,notice,onError,onHall,onOffer,onStatus,name}){
  let ws,game,closed=false,retry,timeout,attempt=0,token,sequence=Promise.resolve(),hall
  let queued=false,settingUp=false,request
  function send(msg){
    if(closed||ws?.readyState!==1)return false
    if(msg.op==='setup')settingUp=true
    if(msg.op==='queue'||msg.op==='cancelQueue')queued=msg.op==='queue'
    if(['join','create','resume'].includes(msg.op))request=msg
    ws.send(JSON.stringify(msg))
    return true
  }
  function inviteList(){
    const select=$('onlinePilots')
    if(!select||!hall)return
    const previous=select.value
    const available=hall.players.filter(p=>p.id!==hall.you)
    select.replaceChildren(new Option(available.length?'Select player ('+available.length+')':'No players available',''))
    for(const p of available)select.add(new Option(p.name,p.id))
    if(available.some(p=>p.id===previous))select.value=previous
    $('sendInvite').disabled=!select.value
    select.onchange=()=>{$('sendInvite').disabled=!select.value}
    $('sendInvite').onclick=()=>send({op:'invite',to:select.value})
  }
  function leave(){
    if(closed)return
    send({op:'leave'})
    closed=true;if(token||request?.op==='resume')store(null);clearTimeout(retry);clearTimeout(timeout)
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
      ${slots.length<4?'<div class="pilotInvite"><select id="onlinePilots" aria-label="Available players"></select><button id="sendInvite" disabled>Invite player</button></div>':''}
      <div class="roomBody"><div><canvas id="roomChart"></canvas><h3>${m.name}</h3><small>${m.biome} · 360 × 360 m · ${r.mode}</small></div>
      <section><small>${slots.length} / 4 human players</small>
      ${corners.map((label,i)=>{
        const person=r.people.find(p=>p.slot===i)
        const tag=person?(person.online?i===r.host?'Host':'Human':'Reconnecting'):r.fill?'AI if empty':'Open'
        return `<div class="seat" style="--side:${colors[full.indexOf(i)]||'#81909e'}"><b>${label}</b><span>${person?person.name+' · '+factions[person.f].name:'—'} ${i===r.you?' · You':''}</span><small>${tag}</small></div>`
      }).join('')}
      <div class="roomSettings"><label>Your faction<select id="roomFaction">${factions.map(({id,name})=>`<option value="${id}" ${team.f===id?'selected':r.people.some(p=>p.f===id)?'disabled':''}>${name}</option>`).join('')}</select></label>
      <label>Start<select id="roomSeat">${corners.map((name,i)=>`<option value="${i}" ${r.you===i?'selected':slots.includes(i)?'disabled':''}>${name}</option>`).join('')}</select></label></div>
      <label class="fillSetting"><input id="fillAI" type="checkbox" ${r.fill?'checked':''} ${admin?'':'disabled'}> Fill empty seats with AI</label>
      <p id="roomStatus" role="status">${admin?(slots.length<2&&!r.fill?'Invite a player or enable AI.':'Launch when everyone has joined.'):'Waiting for the host to launch.'}</p>
      </section></div><div class="row"><button id="leaveRoom">Leave room</button>${admin?`<button class="primary" id="launchRoom" ${(slots.length<2&&!r.fill)||r.people.some(p=>!p.online)?'disabled':''}>Launch battle</button>`:''}</div>`,false,cancel)
    $('panel').classList.add('roomDialog')
    preview($('roomChart'),m,full.length,0,full)
    inviteList()
    $('leaveRoom').onclick=cancel
    $('roomFaction').onchange=e=>send({op:'choose',f:+e.target.value})
    $('roomSeat').onchange=e=>send({op:'choose',slot:+e.target.value})
    $('fillAI').onchange=e=>send({op:'fill',fill:e.target.checked})
    if(admin)$('launchRoom').onclick=()=>send({op:'launch'})
    $('invite').onclick=async()=>{
      const base=local?location.origin+'/':'https://'+host+'/'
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
    if(msg.op==='hall'){
      hall=msg;name=msg.name
      if(!token&&!request){attempt=0;clearTimeout(timeout)}
      if(!token&&!settingUp&&!request)onHall(msg)
      inviteList()
      return
    }
    if(msg.op==='invitation'&&!token&&!settingUp&&!queued)return onOffer(msg)
    if(msg.op==='response'&&$('roomStatus'))$('roomStatus').textContent=msg.text
    if(msg.op==='withdrawn'&&$('inviteOffer')?.dataset.code===msg.code)$('inviteOffer').hidden=true
    if(msg.op==='issue'){
      // A rejected resume never receives a ticket. Exit the frozen
      // match and remove the expired seat instead of staying in the hall.
      if(request?.op==='resume')return fail(msg.text)
      if(!token&&!request){
        if(msg.text.includes('busy'))queued=false
        if($('joinIssue'))$('joinIssue').textContent=msg.text
        return
      }
      if(!token)return fail(msg.text)
      if(game)notice(msg.text,true)
      else if($('roomStatus'))$('roomStatus').textContent=msg.text
    }
    if(msg.op==='expired')return fail('This room has closed.')
    if(msg.op==='ticket'){
      if($('queueGame')){
        $('queueGame').disabled=true
        $('queueGame').textContent='Match found · Deploying…'
      }
      clearTimeout(timeout);request=null;queued=false;attempt=0;token={op:'resume',code:msg.code,token:msg.token}
      store(token)
      if(game)notice('Reconnected')
    }
    if(msg.op==='lobby')lobby(msg)
    if(msg.op==='frame'){
      if(!Number.isFinite(msg.teams[0].o))return fail('This browser needs the updated oxygen server. Please retry shortly.')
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

    let current
    try{current=ws=new WebSocket(endpoint)}
    catch{return fail('This browser could not open the room connection.')}
    ws.binaryType='arraybuffer'
    timeout=setTimeout(()=>{if(ws===current)current.close()},token?8000:60000)
    ws.onopen=()=>{
      if(ws!==current||closed)return
      send({op:'hello',name,zip,oxygen:true})
      if(token||request)send(token||request)
      else if(queued)send({op:'queue'})
      else if(settingUp)send({op:'setup'})
    }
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
      if(++attempt>7)return fail('Connection lost. Please reconnect.')
      if(!token)onStatus('Reconnecting to the server…')
      if(game)notice('Reconnecting to the room…',true)
      else if($('roomStatus'))$('roomStatus').textContent='Reconnecting…'
      retry=setTimeout(open,Math.min(5000,700*attempt))
    }
  }
  open()
  return Object.assign(leave,{send})
}
