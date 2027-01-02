// Kits are baked into existing joints. Coordinates use the same local axes as models.js.
export function hardware(d,{box,bar,spike,part,tube,plate,steel,black,dark,silver,c,glow}){
  const f=d.f,k=d.i%7,arms=[-1,1],pi=Math.PI
  function hoop(x,y,z,r,w,tilt=0) {
    for(let i=0;i<16;i++){
      const a=i*pi/8
      bar(i%4?c:glow,x+Math.cos(a)*r,y+Math.sin(a)*r,z,w,r*.41,w,0,tilt,a)
    }
  }
  function stack(x,y,z,r,n) {
    for(let j=0;j<n;j++){
      tube(j%2?steel:black,x,y+j*.105,z,r,.105,r)
      if(j===n-1)tube(glow,x,y+j*.105+.061,z,r*.68,.032,r*.68)
    }
  }
  if(d.b){
    // Front access works vary by purpose, leaving factory doors and gun arcs clear.
    const h=d.i===19?.41:d.i<5||d.i===20?1.21:d.i>=10&&d.i<=14?.67:.86
    const span=.91+(d.i%3)*.066
    for(const a of arms){
      const x=span*a,z=.88
      if(f===0) {
        box(black,x,.35,z,.54,.55,.81)
        box(plate,x,h*.49+.24,z,.49,h,.74,.24)
        for(let j=-1;j<2;j++)bar(j===0?c:dark,x+j*.13,h+.26,z+.04,.093,.048,.5,.24)
        bar(steel,x,h*.54+.17,1.265,.37,.12,.046)
      }else if(f===1) {
        box(black,x,.28,z,.34,.44,.52)
        spike(plate,x,h*.7+.34,z,.47,h*1.52,.71,.43,0,-a*.26)
        bar(glow,x+a*.05,h*.6+.3,1.144,.078,h,.055,.43,0,-a*.25)
      }else if(f===2) {
        tube(dark,x,h*.5+.14,z,.29,h,.29)
        stack(x,h+.12,z,.39,3)
        for(const b of arms)bar(silver,x+b*.19,h*.44+.23,z,.061,h*.88,.094)
      }else {
        for(let j=0;j<3;j++){
          part(4,j===1?plate:dark,x+a*.10*j,h*.38+.23,z-.3*j,.53,h*(1.02+j*.19),.64,.27,0,-a*.21)
          spike(c,x+a*.15*j,h*.92+.22,z-.3*j,.18,h*.62,.19,.38,0,-a*.29)
        }
      }
      if(d.i<5||d.i===20){
        for(let j=0;j<4;j++)bar(j%2?c:dark,a*.62,.18,1.17+j*.11,.15,.08,.09)
        bar(steel,a*.62,.11,1.32,.22,.13,.62)
      }
    }
    return
  }
  if(d.line===2||d.i===34){
    // Eight configurations per faction. Shoulder mass, crown and weapon hardpoints follow role.
    const [scale,n,offset]=[[.73,1,.1],[.89,2,.16],[1,2,.24],[.88,3,.09],[1.13,3,.2],[1.04,1,.31],[1.2,4,.25],[1.34,4,.33]][d.i===34?7:k]
    for(const a of arms){
      const x=a*1.13
      if(f===0){
        box(dark,x,2.58,-.21,.78*scale,.72*scale,1.26)
        box(plate,x,2.83,-.18,.88*scale,.46*scale,1.47,-.13)
        for(let j=0;j<n;j++){
          const z=.29-j*.29
          bar(black,x,3.01+(scale-1)*.2,z,.68*scale,.13,.23,-.13)
          bar(j===0?glow:steel,x,3.09+(scale-1)*.2,z,.55*scale,.06,.13,-.13)
        }
        box(plate,a*.65,1.75,.64,.34,.7,.23,-.19,0,-a*.24)
        box(c,a*.36,2.64,.27,.18,.24,.61)
      }else if(f===1){
        for(let j=0;j<n;j++){
          const h=(1.73-j*.22)*scale
          const cx=a*(1.13+.13*j)
          spike(plate,cx,2.83-.16*j,-.48+.19*j,.43,h,.56,-.62,0,-a*.48)
          bar(j===0?glow:c,cx+a*.06,2.79-.16*j,-.24+.19*j,.086,h*.78,.065,-.63,0,-a*.48)
        }
        spike(dark,a*.31,2.91,.02,.23,.92*scale,.31,-.4,0,-a*.35)
        bar(glow,a*.17,2.43,.73,.34,.07,.07,0,0,a*.31)
      }else if(f===2){
        tube(silver,a*1.07,2.69,-.38,.19,.91,.19)
        hoop(a*1.13,3.07,-.38,.49*scale,.074)
        part(4,glow,a*1.13,3.07,-.38,.32,.48,.32)
        for(let j=0;j<n;j++)bar(silver,a*(.72+.17*j),2.89,-.62,.084,.68+j*.16,.22,-.25)
        tube(black,a*.52,1.71,.58,.32,.13,.32,pi/2)
        tube(glow,a*.52,1.71,.66,.24,.036,.24,pi/2)
      }else{
        for(let j=0;j<n+1;j++){
          const cx=a*(.8+j*.17)
          part(4,plate,cx,2.69-j*.1,-.19,.83*scale,1.07*scale,.99,-.28,0,-a*.47)
          spike(j%2?dark:c,cx+a*.16,3.06-j*.12,-.32,.33,1.32*scale,.33,-.42,0,-a*.56)
        }
        spike(plate,a*.33,2.45,.75,.18,.88,.21,2.54,0,a*.29)
      }
      // Collars and forearm braces distinguish each weapon at gameplay distances.
      const z=1.03+k*.14
      tube(steel,a*.84,1.25,z,.52,.18,.52,pi/2)
      tube(c,a*.84,1.25,z+.11,.43,.06,.43,pi/2)
      if(d.gun==='rail')for(const b of arms)bar(silver,a*.84+b*.2,1.25,z+.18,.07,.12,.77)
      if(d.gun==='flak')for(const b of arms)tube(black,a*.84+b*.15,1.26,z+.35,.14,.78,.14,pi/2)
      if(d.gun==='plasma')hoop(a*.84,1.25,z+.17,.25+offset*.23,.055)
    }
    return
  }
  if(d.air) {
    const span=[1.45,1.75,1.62,1.96,2.11,1.48,2.15][k]
    const sweep=[.15,.62,.08,.52,.34,-.14,.17][k]+[0,.17,-.1,-.19][f]
    for(const a of arms){
      const x=a*span*.83,z=-.08-(span*.83-.43)*Math.tan(sweep)
      if(f===0){
        box(plate,x,.23,z,.39,.32,.97+.04*k,-.05)
        bar(c,x,.40,z,.19,.03,.72)
        tube(black,x,.26,z-.53,.31,.23,.31,pi/2)
      }else if(f===1){
        spike(plate,x,.4,z-.11,.24,1.32,.79,-.76,0,-a*.52)
        bar(glow,x+a*.1,.46,z-.02,.052,.75,.09,-.76,0,-a*.52)
      }else if(f===2){
        tube(steel,x,.16,z,.57,.16,.57)
        tube(black,x,.28,z,.5,.13,.5)
        tube(glow,x,.35,z,.36,.04,.36)
        tube(plate,x,.39,z,.23,.06,.23)
      }else {
        for(let j=0;j<3;j++)spike(j===1?c:plate,x-.14*j*a,.21,z+.1*j,.22,.71+.12*j,.32,-1.12,0,-a*.23)
      }
    }
    return
  }
  // Armored sight housing, missile alarm and side ports on ground hulls.
  const y=d.line===0?1.21:1.39
  for(const a of arms){
    const x=a*(.62+.021*k),z=-.22
    if(f===0){
      for(let j=0;j<3;j++)box(j===1?dark:plate,x,y+.09,z+.23*j,.19,.39,.18,0,0,-a*.28)
      bar(c,x,y+.31,z+.23,.1,.06,.45)
    }else if(f===1){
      spike(plate,x,y+.22,z,.23,.91,.36,-.72,0,-a*.51)
      bar(glow,x,y+.26,z+.13,.06,.61,.07,-.72,0,-a*.51)
    }else if(f===2){
      stack(x,y+.17,z,.32,3)
    }else{
      for(let j=0;j<3;j++)part(4,j===1?c:plate,x+a*.09,y+.17-j*.05,z+.19*j,.38,.56,.52,-.45,0,-a*.22)
    }
  }
}
