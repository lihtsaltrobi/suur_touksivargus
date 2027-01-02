// B1478: the inside of a city bus, trolleybus or tram as a list of parts, pure so a node test can count the seats and
// see their backs and the ceiling. bus-cabin.js draws it for the vehicle you ride. A part is in the frame of its
// section's group (buses.js coach(): faces -z, y over the road): m the material (hard, cloth, glow, glass, screen),
// s the shape (box, soft box with round edges r, tube, ring), size w h d, turned by ry then tilted by rx, colour c.
import {gap,doorsIn} from './buswalk-rules.js'

export const W=1.2
const yellow=0xf2c230,rubber=0x3a3f47,wall=0xd9dcdf,roof=0xeceeee,plastic=0x5d6572,floorPaint=0x3f7f6e,skin=0xe8c39e
const part=(m,s,c,x,y,z,w,h,d,o={})=>({m,s,c,x,y,z,w,h,d,...o})
// One seat: a cushion, a backrest leaning back, the plastic shell behind it with a handle on top, and its leg.
// u to the seat's right, v to its back; a turns it (0 faces the front, -π/2 the aisle from the left wall).
export function seat(F,s,z0=0){
  const a=s.a||0,cs=Math.cos(a),sn=Math.sin(a),w=s.hx*2-.04
  const at=(u,v)=>({x:s.x+u*cs+v*sn,z:s.z-z0-u*sn+v*cs})
  const put=(m,shape,c,u,y,v,pw,ph,pd,o={})=>{const q=at(u,v);return part(m,shape,c,q.x,y,q.z,pw,ph,pd,{ry:a,...o})}
  return [
    put('cloth','soft',0xffffff,0,F+.45,-.03,w,.11,.42,{r:.04,k:'cushion'}),
    put('cloth','soft',0xffffff,0,F+.8,.19,w-.02,.5,.08,{r:.035,rx:.12,k:'back'}),
    put('hard','soft',plastic,0,F+.78,.235,w+.01,.66,.035,{r:.015,rx:.12,k:'shell'}),
    put('hard','soft',plastic,0,F+.36,-.02,w,.06,.44,{r:.02}),
    put('hard','soft',0x9aa1ab,0,F+1.12,.27,Math.min(.16,w*.5),.04,.05,{r:.015,rx:.12}),
    put('hard','box',0x2b2f36,0,F+.17,0,.09,.34,.09),
    put('hard','box',0x2b2f36,0,F+.01,0,.28,.02,.26)
  ]
}
// Doors (on the right) and the window posts of section i follow the outside's window grid (buses.js: 9 bays).
// B1821: with doors at places of their own the stretches between them are parted into windows of some 1.3 m.
export const bays=(c,i=0)=>{
  if(c.doorsBy){
    const w=c.wide||1.15,out=[],end=c.L*.4325
    let from=-end
    for(const d of [...doorsIn(c,i),null]){
      const to=d==null?end:d-w/2,n=Math.max(0,Math.round((to-from)/1.3))
      for(let k=0;k<n;k++)out.push({z:from+(k+.5)*(to-from)/n,w:(to-from)/n,door:false})
      if(d!=null){out.push({z:d,w,door:true});from=d+w/2}
    }
    return out
  }
  const n=9,pitch=c.L*.865/n
  return [...Array(n)].map((_,i)=>({z:(i+.5-n/2)*pitch,w:pitch,door:[0,(n-1)/2,n-1].includes(i)}))
}
// Everything in section i of cabin c. who: the driver of a bus, {skin, coat} (B2443: the one seen through the windscreen).
export function interior(c,i=0,who=null){
  const F=c.floor,C=c.ceil,L=c.L,z0=i*(c.L+gap),out=[],add=(...a)=>out.push(part(...a))
  const first=!i,last=i===c.n-1,tram=c.cab.x===0,front=-L/2+(first?.06:.02),back=last&&c.rearAt||L/2-(last?.06:.02),mid=(front+back)/2,len=back-front
  // Floor, ceiling and the coves between ceiling and walls.
  add('hard','box',floorPaint,0,F-.02,mid,2*W,.04,len,{k:'floor'})
  add('hard','box',roof,0,C+.02,mid,2*W-.5,.04,len,{k:'ceiling'})
  for(const d of [-1,1]){
    add('hard','box',roof,d*(W-.13),C-.08,mid,.32,.04,len,{rz:-d*.5})
    add('hard','box',wall,d*(W-.01),2.56,mid,.03,.22,len)
    // Two strips of light and the rails hung from the ceiling over the seats.
    for(let z=front+.6;z<back-.7;z+=2.2){const l=Math.min(2,back-.6-z);add('glow','box',0xfff6df,d*.52,C-.005,z+l/2,.16,.02,l,{k:'light'})}
    const rail=F+1.82,from=first&&d<0?c.cab.z+c.cab.hz+.1-z0:front+.4
    add('hard','tube',yellow,d*.45,rail,(from+back-.3)/2,.036,back-.3-from,.036,{rx:Math.PI/2,k:'rail'})
    for(let z=from+.3;z<back-.3;z+=1.4)add('hard','tube',yellow,d*.45,(rail+C)/2,z,.03,C-rail,.03)
  }
  // The walls bay by bay: a panel below the window, the sill, glass you see out of, a post between bays; doors on the right.
  for(const b of bays(c,i))for(const d of [-1,1]){
    if(d>0&&b.door){
      const w=b.w-.08
      add('hard','box',0x2a2e35,d*(W-.12),F-.015,b.z,.24,.03,w)
      add('hard','box',0xffcb32,d*(W-.25),F+.004,b.z,.03,.012,w)
      for(const s of [-1,1]){
        add('hard','box',rubber,d*W,(F+2.42)/2,b.z+s*w/2,.06,2.42-F,.06)
        add('glass','box',0x9fc4d8,d*(W+.02),F+1.08,b.z+s*w/4,.01,1.7,w/2-.06,{k:'pane'})
        add('hard','box',rubber,d*(W+.02),F+1.08,b.z+s*.02,.03,1.72,.04)
        add('hard','box',0xffcb32,d*(W+.01),F+1.08,b.z+s*.035,.02,1.72,.015)
        // A yellow pole each side of the door, with a stop button.
        add('hard','tube',yellow,d*(W-.22),(F+2.36)/2,b.z+s*(w/2-.08),.04,2.36-F,.04,{k:'pole'})
        add('hard','box',0xd8262b,d*(W-.22)-.03,F+1.3,b.z+s*(w/2-.08),.04,.08,.06)
      }
      add('hard','box',rubber,d*W,2.47,b.z,.06,.1,w)
      add('hard','box',0x1a1e24,d*(W-.03),2.45,b.z,.02,.05,.5)
      continue
    }
    pane(b.z-b.w/2,b.z+b.w/2,d)
  }
  // The ends of the side walls before the first bay and after the last.
  const all=bays(c,i)
  for(const d of [-1,1]){pane(front,all[0].z-all[0].w/2,d);pane(all.at(-1).z+all.at(-1).w/2,back,d)}
  function pane(z,e,d){
    z=Math.max(front,z);e=Math.min(back,e)
    const w=e-z,m=(z+e)/2
    if(w<.05)return
    add('hard','box',wall,d*W,(F+1.42)/2,m,.04,1.42-F,w,{k:'wall'})
    add('hard','box',0xc4c8cc,d*(W-.04),1.43,m,.1,.03,w)
    add('glass','box',0x9fc4d8,d*(W+.03),1.95,m,.01,1.02,w-.06,{k:'pane'})
    add('hard','box',rubber,d*(W+.01),2.44,m,.04,.04,w)
    add('hard','box',rubber,d*(W+.01),1.45,m,.04,.04,w)
    add('hard','box',rubber,d*W,1.95,z,.06,1.06,.06)
  }
  // Seats and the poles at the aisle beside every other row.
  for(const s of c.seats)if(Math.abs(s.z-z0-(front+back)/2)<L/2){
    out.push(...seat(F,s,z0).map(q=>({...q,seat:s})))
    if(!s.a&&Math.abs(Math.abs(s.x)-c.aisle-(c.half-c.aisle)/4)<.01&&Math.round((s.z-c.rows[0])/c.pitch)%2===1)
      add('hard','tube',yellow,Math.sign(s.x)*(c.aisle+.02),(F+C)/2,s.z-z0-.26,.04,C-F,.04,{k:'pole'})
  }
  if(first)out.push(...(tram?tramCab(c,F,C,front):busCab(c,F,C,front,who||{skin,coat:0x24427a})))
  else for(const s of [-1,1])add('hard','box',0x30353c,s*(W-.1),(F+C)/2,front+.02,.2,C-F,.08) // the joint to the section ahead
  if(last){
    // The back wall below the rear window and above it.
    add('hard','box',wall,0,(F+1.3)/2,back,2*W,1.3-F,.04,{k:'wall'})
    add('glass','box',0x9fc4d8,0,1.92,back+.02,2*W-.2,1.04,.01,{k:'pane'})
    add('hard','box',wall,0,(2.45+C)/2,back,2*W,C-2.45,.04)
    for(const s of [-1,1])add('hard','box',rubber,s*(W-.05),1.9,back-.01,.1,1.1,.04)
    add('hard','box',rubber,0,1.36,back-.02,2*W,.05,.06)
  }else for(const s of [-1,1])add('hard','box',0x30353c,s*(W-.1),(F+C)/2,back-.02,.2,C-F,.08)
  return out
}
// The driver on the left behind the windscreen, the cab's low wall with glass above, the front door on the right.
function busCab(c,F,C,front,who){
  const out=[],add=(...a)=>out.push(part(...a)),{x,z,hx,hz}=c.cab,right=x+hx,rear=z+hz
  // Windscreen and the dashboard under it, the destination box over it.
  add('glass','box',0x9fc4d8,0,1.75,front-.03,2*W,1.2,.01,{k:'windscreen'})
  add('hard','soft',0x2c3038,-.1,F+.86,front+.2,2*W-.1,.24,.34,{r:.08})
  add('hard','soft',0x23272e,-.1,F+.42,front+.16,2*W-.1,.7,.26,{r:.04})
  add('hard','box',0x15181d,0,(2.36+C)/2,front+.05,2*W,C-2.36,.12)
  add('hard','box',rubber,0,2.36,front+.05,2*W,.05,.14)
  for(const s of [-1,1])add('hard','box',rubber,s*(W-.03),1.75,front+.03,.08,1.3,.08)
  add('hard','box',0x0d1016,x+.35,F+1.0,front+.3,.3,.16,.02,{rx:-.6})
  // The cab: a wall behind the driver and beside the aisle, glass above it.
  add('hard','box',wall,(right+-W)/2,(F+1.25)/2,rear,right+W,1.25-F,.05,{k:'cab'})
  add('hard','box',wall,right,(F+1.25)/2,(front+rear)/2+.15,.05,1.25-F,rear-front-.3)
  add('glass','box',0xbfd7e3,(right+-W)/2,1.65,rear,right+W,.8,.01)
  add('glass','box',0xbfd7e3,right,1.65,(front+rear)/2+.15,.01,.8,rear-front-.3)
  // Over the cab's back wall, facing the passengers: the line and the next stop.
  add('hard','box',0x15181d,x,C-.19,rear+.02,.92,.26,.05)
  add('screen','card',0xffffff,x,C-.19,rear+.05,.86,.21,.01,{k:'screen'})
  for(const [px,pz] of [[right,rear],[-W+.03,rear]])add('hard','tube',yellow,px,(F+2.05)/2,pz,.04,2.05-F,.04)
  add('hard','box',rubber,(right+-W)/2,2.06,rear,right+W,.04,.06)
  // The driver: seat, trousers, shirt, waistcoat, head and cap, hands on the wheel.
  const y=F,dz=z-.05
  add('hard','soft',0x2b2f36,x,y+.45,dz,.5,.14,.5,{r:.05})
  add('hard','soft',0x2b2f36,x,y+.85,dz+.25,.48,.72,.12,{r:.05,rx:.1})
  add('hard','soft',0x26314a,x,y+.53,dz-.18,.4,.16,.42,{r:.05})
  for(const s of [-1,1])add('hard','soft',0x26314a,x+s*.1,y+.27,dz-.38,.14,.46,.14,{r:.05})
  add('hard','soft',0xeef1f6,x,y+.86,dz-.02,.42,.58,.26,{r:.09,k:'driver'})
  add('hard','soft',who.coat,x,y+.84,dz,.44,.5,.24,{r:.08})
  add('hard','soft',who.skin,x,y+1.27,dz-.03,.19,.24,.21,{r:.08})
  add('hard','soft',who.coat,x,y+1.4,dz-.04,.23,.08,.25,{r:.04})
  add('hard','box',0x15181d,x,y+1.37,dz-.18,.18,.02,.1)
  for(const s of [-1,1]){
    add('hard','soft',0xeef1f6,x+s*.2,y+.95,dz-.25,.1,.1,.36,{r:.04,rx:-.3})
    add('hard','soft',who.skin,x+s*.17,y+1.02,dz-.45,.07,.07,.08,{r:.03})
  }
  add('hard','ring',0x15181d,x,y+1.05,dz-.42,.42,.42,.04,{rx:-1.1})
  add('hard','tube',0x2a2f38,x,y+.88,dz-.52,.05,.36,.05,{rx:.5})
  // At the front door: a ticket validator on its pole, and the mirror the driver sees the door in.
  add('hard','tube',yellow,.55,(F+2.36)/2,rear-.3,.04,2.36-F,.04,{k:'pole'})
  add('hard','soft',0x1f8f4d,.55,F+1.2,rear-.36,.14,.24,.1,{r:.02})
  add('glow','box',0xffd84a,.55,F+1.25,rear-.415,.08,.05,.005)
  return out
}
// A tram's cab is across the whole front: a wall with glass and a door, the driver seen through it.
function tramCab(c,F,C,front){
  const out=[],add=(...a)=>out.push(part(...a)),wallZ=c.cab.z+c.cab.hz
  add('glass','box',0x9fc4d8,0,1.75,front-.03,2*W,1.2,.01,{k:'windscreen'})
  add('hard','soft',0x2c3038,0,F+.86,front+.28,2*W-.1,.24,.5,{r:.08})
  add('hard','box',0x15181d,0,(2.36+C)/2,front+.05,2*W,C-2.36,.12)
  for(const s of [-1,1]){
    add('hard','box',wall,s*(W+.4)/2,(F+C)/2,wallZ,W-.4,C-F,.05,{k:'cab'})
  }
  add('hard','box',wall,0,(F+1.2)/2,wallZ,.8,1.2-F,.05)
  add('glass','box',0xbfd7e3,0,1.75,wallZ,.8,1.1,.01)
  add('hard','box',wall,0,(2.3+C)/2,wallZ,.8,C-2.3,.05)
  add('hard','box',0x15181d,-.75,C-.19,wallZ+.02,.92,.26,.05)
  add('screen','card',0xffffff,-.75,C-.19,wallZ+.05,.86,.21,.01,{k:'screen'})
  const x=0,y=F,dz=c.cab.z
  add('hard','soft',0x2b2f36,x,y+.85,dz+.25,.48,.72,.12,{r:.05,rx:.1})
  add('hard','soft',0x24427a,x,y+.84,dz,.44,.5,.24,{r:.08,k:'driver'})
  add('hard','soft',skin,x,y+1.27,dz-.03,.19,.24,.21,{r:.08})
  add('hard','soft',0x24427a,x,y+1.4,dz-.04,.23,.08,.25,{r:.04})
  return out
}
// The seated eye in seat s (cabin frame): over the cushion, near the backrest, looking the way the seat faces.
export function seatEye(c,s){
  const a=s.a||0
  return {x:s.x+Math.sin(a)*.1,y:1.18,z:s.z+Math.cos(a)*.1,a}
}
