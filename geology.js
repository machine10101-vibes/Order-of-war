// The first three swatches describe sediment, soil and ridge tops.
// The remaining values are sun, reflected light, wind angle and outcrop density.
export const strata = [
  ['#54322b','#c39662','#f8d496',0xffdfb1,0xbbdeff,.42,.6],
  ['#193e60','#95becf','#f1fcff',0xe4f8ff,0x99eaff,.79,1],
  ['#170f1c','#503c3e','#896259',0xffbb87,0xff7644,-.31,1.4],
  ['#112c26','#6e8847','#a7af58',0xffedc6,0xbafa94,1.88,1.15],
  ['#175263','#a6c6c4','#f4eede',0xfff4df,0x96eeff,.2,.48],
  ['#401c21','#ad5639','#f0ac65',0xffd3ae,0xffc079,.93,1.15],
  ['#2a3550','#879db8','#fff6e4',0xffebe5,0x9fc7ff,.25,.85],
  ['#1a1219','#40383c','#70514c',0xffcb99,0xff5632,1.42,1],
  ['#10242c','#45653f','#98a356',0xfff1ce,0x91d5d7,-.24,1.4],
  ['#6e3823','#d5924b','#ffe6af',0xffd6a0,0xbfe7ff,1.38,.42],
  ['#51485e','#b4a7a0','#fff8ea',0xffede1,0xf5ceff,1.3,.94],
  ['#442524','#a06842','#ffc575',0xffe1b1,0xe2ae91,-.72,1.42],
  ['#12354c','#78b9c8','#edfaff',0xeaffff,0x80e2ff,1.57,1.15],
  ['#231723','#554749','#9e7764',0xffcea4,0xff8874,.68,1.6],
  ['#09292d','#547246','#bbab60',0xffdc9f,0xbce6c0,.74,1.08],
  ['#613927','#af7553','#e9ba86',0xffe4c2,0x9adaff,-.17,.94],
]
const {sin,cos,abs,hypot,min,max,exp} = Math
const ridge = t => exp(-t*t)
const crest = t => (1-abs(sin(t)))**2
// Local erosion is rotationally symmetric. Grade the added height to zero along
// convoy roads and on the spawn aprons before cutting the objective pads.
export function relief(id,x,z,h) {
  const a=x+2.4*sin(.17*z)+.65*sin(.58*x+.36*z)
  const b=z+3.1*sin(.12*x)+.66*sin(.54*z-.38*x)
  const r=hypot(a,b), u=a+b, v=a-b
  const ledge=min(1,max(0,h*.35))
  const rock=sin(a*.72)*sin(b*.59)*.34+sin(u*.93)*sin(v*.66)*.21
  switch(id){
    case 0: return 1.22*crest((a*2+b)*.102)+ledge*(1.8*crest(v*.13)+rock)
    case 1: return 1.65*ledge*crest(v*.29)-1.08*ridge((abs(u)-17)/3)+rock*.45
    case 2: return ridge((r-44)/8)*(2*crest(u*.2)+rock)-1.1*ridge((r-31)/3)
    case 3: return ledge*(.45*sin(h*3.6)+.8*crest(.13*v)+rock)+.36*cos(b*.28)
    case 4: return .65*ridge((r-54)/3)-.6*ridge((r-34)/9)+.14*cos(b*.47)
    case 5: return ledge*(2.3*crest(.14*u)+rock+.48*sin(h*3))-.63*crest(b*.22)
    case 6: return ridge((r-25)/5)*(1.9*crest(a*.29)+rock)+.4*ledge*sin(h*3)
    case 7: return -1.36*ridge((a-14*sin(b/19))/4)+.9*crest(a*.25)+rock
    case 8: return .9*ridge((r-42)/6)-.9*ridge((r-25)/4)+rock*.75+.36*cos(v*.24)
    case 9: return (1.4+ledge)*crest(a*.22+b*.08)*min(1,abs(x*z)/430)+rock*.22
    case 10: return ledge*(.68*sin(h*2.4)+1.8*crest(r*.21))-.47*crest(.13*u)
    case 11: return ledge*(1.9*crest(.23*u)+.64*sin(h*2.5)+rock)-.75*ridge(v/4)
    case 12: return -1.25*ridge((abs(b)-33-8*cos(a*.075))/4)+.72*crest(.31*a)+rock*.58
    case 13: return ledge*(1.4*crest(.3*b)+rock+.51*cos(h*3.6))+.68*crest(u*.15)
    case 14: return -1.25*ridge((u+14*sin(a/19))/4)+.64*crest(u*.14)+rock*.84
    case 15: return (1.08+1.55*ledge)*crest(.24*a+.036*b)+.25*cos(b*.42)
    default: return 0
  }
}

// Work in the local axes of each of the 37 ridge pairs. The mirrored copy
// inherits the strike and the same erosion pattern as the original.
export function weatheredPeak(id,index,[x0,z0,rx,rz,height,rotation=0]){
  const c=cos(rotation),s=sin(rotation),seed=id*2.17+index*4.41
  const flutes=4+(id+index*3)%6
  return (x,z)=>{
    const u=((x-x0)*c+(z-z0)*s)/rx
    const v=((z-z0)*c-(x-x0)*s)/rz
    const d=u*u+v*v
    if(d>9)return 0
    const bend=sin(u*4.2+seed)+.41*sin(8.7*v-3*u+seed)
    const channel=abs(sin(flutes*u+v*2.4+seed+bend*.87))
    const cut=exp(-channel*channel*11)
    const crown=exp(-d)
    const shelf=sin(crown*13.4+bend*.8)
    const rock=id===5||id===11||id===13
    const lee=sin(v*6.8+bend*1.4)
    const detail=(rock?.145:.076)*shelf+.095*lee+.047*bend-.245*cut
    return height*crown*(1+detail*min(1,.48+d*2.4))
  }
}

// Separate the seven large contour cuts from the smaller local ridges.
export function incision(id,x,z,h){
  const r=hypot(x,z),a=Math.atan2(z,x)
  switch(id){
    case 2:return 1.3*ridge((r-48)/3.4)*sin(9*a)**2-.94*ridge((r-38)/2.2)
    case 4:return .59*ridge((r-46-2*cos(6*a))/2.8)-.47*ridge((r-35)/4.8)
    case 7:return 1.06*ridge((abs(x-14*sin(z/19))-10)/3)-.85*ridge((x-14*sin(z/19))/2.6)
    case 8:return .98*ridge((r-31-3*cos(a*4))/3.2)-.68*ridge((r-21)/3)
    case 10:return .82*min(1,h/3)*sin(r*.95+2*a)
    case 12:return .83*ridge((abs(abs(z)-33-8*cos(x*.075))-8)/2.5)+.18*h
    case 14:return .69*ridge((abs(x+z+14*sin(x/19))-12)/3)-.78*ridge((x+z+14*sin(x/19))/3.5)
    default:return 0
  }
}
