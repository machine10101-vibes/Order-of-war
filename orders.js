// Only explicitly listed player actions can cross the network. The server
// resolves every unit, definition and team using its own authoritative state.
import {deploy,discharge,designate} from './recon.js'
import {jump,refit,scrapUnit,transfer,deployLoop} from './workshop.js'
const extras={jump,refit,scrapUnit,transfer,deployLoop,deploy,discharge,designate,
  silent(g,list,on){for(const v of list)v.silent=on},
  hold(g,u,on){u.hold=on},
  repeat(g,u,on){u.repeat=on},
  stop(g,list){
    for(const u of list){
      u.orders=[];u.braced=u.salvage=u.service=false;u.deployLoop=[]
      u.rally=null;u.waypoints=[]
    }
  }
}
const schema=new Map(Object.entries({
  setReserve:'ti',configureBay:'uib',distribute:'tdi',activate:'t',mobilePolicy:'lav',
  scan:'tp',overdrive:'u',link:'u',burn:'l',escort:'lu',guard:'lu',circuit:'lr',patch:'u',
  fly:'li',brace:'lb',salvage:'l',setFormation:'ta',setFunding:'ub',retreat:'l',
  strike:'tp',patrol:'lp',prioritize:'ui',fortify:'u',recycle:'u',cyclePriority:'u',
  build:'thp',batch:'udi',cancel:'ui',order:'lpebb',deploy:'tu',discharge:'t',designate:'te',
  jump:'til',refit:'u',scrapUnit:'u',transfer:'uiu',deployLoop:'ur',silent:'lb',hold:'ub',repeat:'ub',stop:'l'
}))
const xy=p=>[p.x,p.z]
function encode(type,a){
  switch(type){
    case 't':return 0
    case 'u':case 'e':return a?.id??null
    case 'd':case 'h':return a.i
    case 'l':return a.map(u=>u.id)
    case 'p':return xy(a)
    case 'r':return a.map(xy)
    case 'b':return !!a
    default:return a
  }
}
export function packet(name,args){
  return {op:'order',name,args:[...schema.get(name)].map((type,i)=>encode(type,args[i]))}
}
export function extra(g,name,...args){
  if(g.transmit)g.transmit(packet(name,args))
  return extras[name](g,...args)
}
export function controls(g,send){
  g.transmit=send
  return new Proxy(g,{get(target,name){
    const value=target[name]
    if(!schema.has(name)||Object.prototype.hasOwnProperty.call(extras,name))return value
    return (...args)=>{
      send(packet(name,args))
      // Predict feedback locally. Internal calls run on the raw simulation,
      // so a composite action never generates duplicate network orders.
      return value.apply(target,args)
    }
  }})
}
export function execute(g,t,msg){
  const s=g.teams[t],spec=schema.get(msg.name)
  if(!spec||!Array.isArray(msg.args)||msg.args.length!==spec.length||g.end!==null||!s||s.out||s.ai)return false
  const bad=()=>{throw new RangeError('Invalid order')}
  const unit=(id,enemy=false)=>{
    const v=g.all.find(u=>u.id===id&&u.hp>0)
    if(!v||(enemy?v.t===t||!g.sees(t,v):v.t!==t))bad()
    return v
  }
  function pos(p){
    if(!Array.isArray(p)||p.length!==2||!p.every(n=>Number.isFinite(n)&&n>=0&&n<=g.size))bad()
    return {x:p[0],z:p[1]}
  }
  function read(key,a){
    switch(key){
      case 't':return t
      case 'u':return unit(a)
      case 'e':return a===null&&msg.name==='order'?null:unit(a,true)
      case 'h':case 'd':{
        const d=Number.isInteger(a)&&(key==='h'?s.book.structures:s.book.units)[a]
        if(!d||d===s.book.core)bad()
        return d
      }
      case 'l':
        if(!Array.isArray(a)||!a.length||a.length>160)bad()
        return [...new Set(a)].map(id=>unit(id))
      case 'p':return pos(a)
      case 'r':if(!Array.isArray(a)||a.length>6)bad();return a.map(pos)
      case 'i':if(!Number.isInteger(a)||a<0||a>1100)bad();return a
      case 'v':if([0,1,2].includes(a))return a
      case 'b':if(typeof a!=='boolean')bad();return a
      case 'a':if(typeof a!=='string'||a.length>20)bad();return a
      default:bad()
    }
  }
  try{
    const args=[...spec].map((type,i)=>read(type,msg.args[i]))
    if(msg.name==='fly'&&!g.map.sky.lanes[args[1]])return false
    if(msg.name==='batch'&&args[2]>12)return false
    if(msg.name==='build'&&g.all.filter(u=>u.t===t&&u.d.b).length>=100)return false
    if(msg.name==='order'&&args[3]&&args[0].some(u=>u.orders.length>=32||u.waypoints?.length>=32))return false
    if(msg.name==='burn')args.push(t)
    const result=Object.prototype.hasOwnProperty.call(extras,msg.name)?extras[msg.name](g,...args):g[msg.name](...args)
    return result!==false&&(msg.name!=='build'||!!result)
  }catch(e){if(e instanceof RangeError)return false;throw e}
}
