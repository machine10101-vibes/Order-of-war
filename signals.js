// Shared definitions for the simulation, pre-match briefing and tactical map.
export const protocols = [
  {name:'Iron curtain', detail:'All units and buildings take 25% less damage.', duration:18},
  {name:'Redline rush', detail:'Units move 22% faster. Units and buildings fire 35% faster.', duration:15},
  {name:'Deep spectrum', detail:'Add 16 m of vision and 4 m of weapon and interception range.', duration:20},
  {name:'Hive surge', detail:'Build and train 40% faster. Completed assets regenerate 1% of maximum health per second.', duration:18},
]
// First tower, array design, and circulation around its approaches, in battlefield meters.
const charts = [
  ['Quartz beacon',23,71,3,'Use the western air lane to scout the dune approach.'],
  ['Rime lens',53,95,4,'Stage ground forces on the shelf before crossing the divide.'],
  ['Magma crown',47,56,5,'Watch the rim for artillery as you approach the northern tower.'],
  ['Canopy array',65,68,6,'Cover the approach from the middle terrace.'],
  ['Silver prism',86,119,4,'Use the open southern flats to spread out the defenders.'],
  ['Garnet needle',59,77,3,'Send a scout through the gap before committing armor.'],
  ['Aurora arc',50,56,6,'Pair a ground escort with air reconnaissance across the ice.'],
  ['Caldera coil',50,89,5,'Guard the western approach and keep the center in range.'],
  ['Briar spire',62,50,3,'Push along the northern treeline with a repair escort.'],
  ['Solar harp',41,65,4,'Screen the exposed western route with fast patrols.'],
  ['Pearl helix',53,47,6,'Stage a reserve outside the northern curve.'],
  ['Rust antenna',29,68,5,'Advance up the west edge in a narrow column.'],
  ['Glacier crown',56,50,4,'Send armor north while aircraft cover the far tower.'],
  ['Kiln aperture',38,92,3,'Build a defensive line on the western flank.'],
  ['Bark lattice',86,137,5,'Turn east from the base and secure the southern approach.'],
  ['Horizon mast',59,86,6,'Secure the near tower before advancing on the central relay.'],
]
export function signals(id) {
  const [name,x,z,arms,tip]=charts[id]
  return [[x,z],[180-x,180-z]].map(([x,z],index)=>({name,x,z,arms,tip,index,radius:8}))
}
export function paintSignals(ctx,list) {
  ctx.save()
  for(const p of list) {
    ctx.save()
    ctx.translate(p.x,p.z)
    ctx.lineWidth=1.5
    ctx.strokeStyle=p.contested?'#ff9f67':p.owner===0?'#ffcc63':p.owner!=null?'#ff6652':'#ff99ee'
    ctx.fillStyle='#381e3c'
    ctx.beginPath()
    ctx.arc(0,0,5.4,0,Math.PI*2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-2.4,2.6)
    ctx.lineTo(0,-2.8)
    ctx.lineTo(2.4,2.6)
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}
export function updateSignals(game,dt) {
  for(const s of game.teams) s.uplinks=0
  for(const p of game.signals){
    let sides=0
    for(const u of game.all){
      if(u.hp<=0||u.site||u.d.b||u.d.air||Math.abs(p.x-u.x)>8)continue
      if(Math.hypot(u.x-p.x,u.z-p.z)<=8)sides|=1<<u.t
    }
    p.contested=!!(sides&(sides-1))
    const t=sides&&!(sides&(sides-1))?Math.log2(sides):null
    if(t!==p.claim){p.claim=t;p.progress=0}
    if(t!==null)p.progress=Math.min(4,p.progress+dt)
    const prev=p.owner
    p.owner=p.progress>=4-1e-6?t:null
    if(p.owner!==null)game.teams[p.owner].uplinks++
    if(prev!==p.owner&&(p.owner===0||prev===0))game.alert(p.owner===0?'Uplink online':'Uplink lost',p,p.owner!==0)
  }
  for(const s of game.teams) {
    if(game.clock>=s.until)s.charge=Math.min(100,s.charge+dt*(1+s.uplinks*1.5))
  }
}
export function fireProtocol(game,t) {
  const s=game.teams[t]
  if(!s||game.end!==null||s.core.hp<=0||s.charge<100||s.until>game.clock)return false
  const p=protocols[s.f]
  s.charge=0
  s.until=game.clock+p.duration
  s.uses++
  game.refresh()
  game.alert((t?'Enemy · ':'')+p.name,s.core,!!t)
  return true
}
