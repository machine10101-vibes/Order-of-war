import {colors} from './frontier.js'
// Central relay profiles. Site elevations blend back into the original terrain at 13 m.
const profiles = [
  ['Solar vault',     'drive',  18, 6,  0.65, 0.16],
  ['Rime beacon',     'mend',   16, 5,  1.15, 0.62],
  ['Basalt aegis',    'guard',  19, 8,  0.94, 0.37],
  ['Canopy lens',     'focus',  17, 4,  0.42, 0.78],
  ['Mirror chamber',  'mend',   20, 7,  0.25, 0.31],
  ['Crimson gate',    'focus',  15, 6,  1.28, 0.45],
  ['Aurora wheel',    'guard',  16, 5, -0.92, 0.15],
  ['Furnace arc',     'drive',  21, 8,  1.34, 0.74],
  ['Root lattice',    'mend',   19, 4,  1.16, 0.36],
  ['Daybreak lens',   'focus',  20, 7,  0.51, 0.09],
  ['Pearl bastion',   'guard',  17, 6, -0.61, 0.53],
  ['Rust dynamo',     'drive',  16, 5,  0.83, 0.49],
  ['Prism needle',    'focus',  18, 8, -0.82, 0.21],
  ['Cinder bulwark',  'guard',  21, 4,  1.02, 0.69],
  ['Verdant spindle', 'drive',  19, 7,  1.24, 0.34],
  ['Dawn reservoir',  'mend',   17, 6,  0.48, 0.11],
]
const fields={
  drive:['+20% speed','#6af0ff'],
  mend:['+8 HP/s','#73f6b5'],
  guard:['−15% incoming damage','#ffcc75'],
  focus:['+3 m weapon range','#d5abff'],
}
export function crown(id) {
  const [name,type,radius,arms,rise,angle]=profiles[id]
  const [bonus,color]=fields[type]
  return {name,type,radius,arms,rise,angle,bonus,color,x:90,z:90}
}

// Control of the relay persists without a garrison. Its field and Crown timer require occupation.
export function holder(game) {
  const r=game.relays[0]
  return r.owner!==null&&r.occupant===r.owner?r.owner:null
}
export function powered(game,u,type) {
  const p=game.map.crown
  return p.type===type&&!u.d.b&&!u.d.air&&u.hp>0&&holder(game)===u.t&&
    (u.x-p.x)**2+(u.z-p.z)**2<=p.radius**2
}
export function paintCrown(c,p){
  c.save()
  c.translate(p.x,p.z)
  c.strokeStyle=p.color
  c.lineWidth=1.2
  c.setLineDash([2.7,2])
  c.beginPath()
  c.arc(0,0,p.radius,0,Math.PI*2)
  c.stroke()
  c.setLineDash([])
  c.fillStyle='#101926'
  c.fillRect(-6,-6,12,12)
  c.lineWidth=1.7
  c.beginPath()
  c.moveTo(-4,-2)
  c.lineTo(-2,1)
  c.lineTo(0,-3)
  c.lineTo(2,1)
  c.lineTo(4,-2)
  c.lineTo(3,3)
  c.lineTo(-3,3)
  c.closePath()
  c.stroke()
  c.restore()
}

export function tower(field,game){
  const p=game.map.crown
  const {x,z,arms,type,angle}=p
  const y=game.map.height(x,z),t=game.clock
  const blocks=(...args)=>field.part(field.blocks,...args)
  const lights=(...args)=>field.part(field.light,...args)
  const disk=(...args)=>field.part(field.marks,...args)
  const hue=colors[holder(game)]??p.color
  const height=4.1+.29*arms
  disk(0x1a2530,x,y+.09,z,4.5,6,4.5)
  disk(0x53606c,x,y+.23,z,3.54,3,3.54)
  disk(0x232936,x,y+.41,z,2.8,8,2.8)
  blocks(0x141f2d,x,y+height*.45,z,.96,height*.9,.96,angle)
  for(let i=0;i<arms;i++){
    const a=angle+i*2*Math.PI/arms
    const at=r=>[x+Math.sin(a)*r,z+Math.cos(a)*r]
    const [X,Z]=at(3.4)
    const h=type==='guard'?3.75:type==='focus'?2.55:1.7+.42*Math.sin(i*2+t)
    blocks(0x283849,X,y+.58,Z,1.37,.9,1.41,a)
    blocks(0x687c89,X,y+h*.5+.7,Z,.78,h,.77,a,.17)
    lights(hue,X-.08*h*Math.cos(a),y+h+.75,Z+.08*h*Math.sin(a),.78,.18,.79,a,.17)
    const [A,B]=at(1.27)
    blocks(0x415260,A,y+height*.43,B,.58,height*.8,.6,a)
    lights(hue,A,y+height*.54,B,.18,height*.52,.65,a)
    const rot=a+t*(type==='drive'?1:.38)
    const r=type==='drive'?2.34:type==='guard'?1.91:1.46
    const u=x+Math.sin(rot)*r,v=z+Math.cos(rot)*r
    const lift=type==='mend'?.68*Math.sin(t*2+a):0
    blocks(0x9aa9ba,u,y+height+lift,v,type==='guard'?1.29:.54,type==='focus'?2.73:1.09,.44,rot,.39)
    lights(hue,u,y+height+lift,v,.18,type==='focus'?1.93:.67,.5,rot,.39)
  }
  for(let j=0;j<32;j++){
    const a=angle+j*Math.PI/16
    lights(j%4?0x678092:hue,x+Math.sin(a)*4.07,y+.23,z+Math.cos(a)*4.07,.67,.06,.16,a)
  }
  lights(hue,x,y+height+.48+.19*Math.sin(t*2),z,1.23,1.23,1.23,t,.78)
}
