// Mirrored forward magazines. Both armies can use either service ring.
const sites = [
 ['Dune vault',74,116], ['Ice lock',52,118], ['Cinder forge',88,132],
 ['Fern harbor',46,106], ['Glass silo',58,114], ['Garnet dock',28,112],
 ['Polar pit',94,134], ['Ember quay',54,118], ['Timber vault',68,138],
 ['Helios rack',62,126], ['Spiral pier',20,102], ['Ochre cache',48,110],
 ['Floefront',68,106], ['Anvil works',46,112], ['Moss silo',86,118], ['Dust pier',26,106],
]
export function depots(id) {
 const [name,x,z]=sites[id]
 return [[x,z],[180-x,180-z]].map(([x,z],i)=>({name,x,z,i,radius:7}))
}

export function reloadPads(g,dt){
 for(const p of g.pads){
   const near=g.all.filter(u=>!u.d.b&&!u.d.air&&u.hp>0&&Math.abs(p.x-u.x)<=7&&Math.hypot(p.x-u.x,p.z-u.z)<=7)
   p.contested=near.some(u=>u.t!==near[0].t)
   p.team=p.contested?null:near[0]?.t??null
   p.loading=0
   if(p.contested)continue
   for(const u of near){
     if(!u.d.dmg||u.primedUntil>g.clock)continue
     if(u.pad!==p.i||u.padTick<g.clock-dt-1e-6)u.load=0
     u.pad=p.i
     u.padTick=g.clock
     u.load+=dt
     if(u.load>=3-1e-6){
       u.primedUntil=g.clock+20
       u.load=0
       g.teams[u.t].reloads++
       if(!u.t)g.alert('Rapid fire ready',p)
     }
     p.loading=Math.max(p.loading,u.load/3)
   }
 }
}
export function paintPads(c,pads){
 c.save()
 for(const p of pads){
   c.save()
   c.translate(p.x,p.z)
   c.fillStyle='#0c2630'
   c.strokeStyle=p.contested?'#ff9872':p.team===0?'#ffcf64':p.team!=null?'#ff6450':'#55f4e4'
   c.lineWidth=1.4
   c.fillRect(-5,-5,10,10)
   c.strokeRect(-5,-5,10,10)
   for(let j=-1;j<=1;j++){
     c.beginPath()
     c.moveTo(j*2.4,2.6)
     c.lineTo(j*2.4,-2.6)
     c.stroke()
   }
   c.restore()
 }
 c.restore()
}
