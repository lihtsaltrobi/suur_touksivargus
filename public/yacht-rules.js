// B2079: the big yacht "Merineitsi" (craft-types.js): a ship one walks about on while it goes. Pure rules for the game, the server and the
// tests: its shape as boxes, how it sails, where it may lie, and the one idea that keeps everybody on their feet:
//
// HOW PEOPLE WALK ON A MOVING DECK
// One aboard has no place in the world, only a place on the ship: p.deck {id,x,y,z,a} in the ship's own frame. The ship has one pose a frame
// (yacht.js poseOf), and whatever is aboard is that pose times its own place: oneself, the others, a helicopter on the pad.
// 1. A frame moves the walker first, over the ship's bodies where they stood in the picture before, by the ordinary walking of
//    movement.js. Nothing moves meanwhile, so it is the same as walking in a house that stands still.
// 2. Then the ship gets this frame's pose, and the walker is put from his old place in the ship to the same place in the new pose, turned as
//    much as the ship turned. The feet's clock and the camera's soft anchor go along (movement never sees the ship move).
// 3. The page sends the place on the ship. The others put it onto the ship as they draw it: whatever the network does to the ship's
//    pose (it is seen 100-300 ms late, and in every page a little differently), one stands on the same plank everywhere, still.
//    So the ship's lateness shows only against the shore, never under the feet.
// 4. Whoever has the wheel moves the ship on their own page and sends its pose beside their own place on it, so they too may let go of the wheel
//    and walk about while it goes. Nobody at the wheel: it lies where the city's state has it.
// 5. When the ship's pose comes from another source (the captain lets go, a connection drops), the difference is eased out over a second. It takes
//    everybody aboard with it, so it is not felt either.
import {isOwn} from './own-id-rules.js'

export const type='merineitsi'
export const size={length:52,beam:10,draw:2.4}
// ---- The ship's frame: x to the right, z to the stern, y up from the water.
export const toShip=(s,x,y,z,a=0)=>{const c=Math.cos(s.a),n=Math.sin(s.a),dx=x-s.x,dz=z-s.z;return {x:dx*c-dz*n,y:y-s.y,z:dx*n+dz*c,a:wrap(a-s.a)}}
export const toWorld=(s,q)=>{const c=Math.cos(s.a),n=Math.sin(s.a);return {x:s.x+q.x*c+q.z*n,y:s.y+q.y,z:s.z-q.x*n+q.z*c,a:(q.a||0)+s.a}}
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

// The floors: the cabins, the main deck, the upper deck with the bridge, its roof; the swimming platform at the stern.
export const level={platform:.7,lower:.5,main:3.2,upper:6.1,roof:8.9}
// Half the hull's width at z on the main deck.
export const half=z=>z<-6?Math.max(.12,5*(1-((-6-z)/20)**3)):z>18?5-(z-18)*.04:5
export const pad={x:0,z:15.2,r:4.5,y:level.main}
export const helm={x:0,z:-7.05,y:level.upper,a:0}
export const tub={x:0,z:3.4,r:1.5,y:level.upper,rim:.62}
export const gangway={x:0,y:level.platform+.05,z:24.6,a:0} // where one comes aboard
export const tender={x:-6.1,z:22.6,a:0}
export const bar={x:2.35,z:3.2}
// ---- The bodies. [kind, x, z, w, d, bottom, top]; stand: one may stand on its top. A ramp rises along its depth.
const parts=[]
const put=(kind,x,z,w,d,base,top,more)=>parts.push({kind,x,z,w,d,base,top,...more})
const floorOf=(kind,x0,x1,z0,z1,y,thick=.2)=>x1-x0>.05&&z1-z0>.05&&put(kind,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y-thick,y,{stand:true})
// A wall along x or z from a to b, with openings [[from,to],…]; a window is drawn, not walked through.
function wall(kind,axis,at,a,b,base,top,gaps=[],thick=.14){
  let from=a
  for(const [u,v] of [...gaps,[b,b]]){
    if(u-from>.02)axis==='x'?put(kind,(from+u)/2,at,u-from,thick,base,top):put(kind,at,(from+u)/2,thick,u-from,base,top)
    if(v>u)axis==='x'?put(kind+'-over',(u+v)/2,at,v-u,thick,base+2.15,top):put(kind+'-over',at,(u+v)/2,thick,v-u,base+2.15,top)
    from=v
  }
}
const ramp=(kind,x,w,low,high,y0,y1)=>put(kind,x,(low+high)/2,w,Math.abs(high-low),y0,y1,{stand:true,ramp:true,up:high>low?1:-1})
const L=level,cut=[1.9,3.5,-5.9,-1.2],side=[-4.95,-3.75,2,7] // the holes: the stairs down to the cabins, the stairs up outside
const M={x:3.7,z0:-11.4,z1:7},B={x:3,z0:-8.6,z1:-3}
// The main deck in slices as the hull goes, open over the cabin stairs.
for(let z=-25;z<20.6;z+=z<-11?1:2){
  const step=z<-11?1:Math.min(2,20.6-z),w=half(z+(z<-6?0:step/2))
  const cuts=[z,...[cut[2],cut[3]].filter(c=>c>z&&c<z+step),z+step]
  for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],m=(a+b)/2;if(m>cut[2]&&m<cut[3]){floorOf('deck',-w,cut[0],a,b,L.main);floorOf('deck',cut[1],w,a,b,L.main)}else floorOf('deck',-w,w,a,b,L.main)}
}
// The hull's sides, so that nobody swims through it; behind them the cabins.
for(let z=-25;z<20.6;z+=3){const w=half(z+1.5),d=Math.min(3,20.6-z);for(const s of [-1,1])put('hull',s*Math.max(.1,w-.35),z+d/2,.5,d,-3,L.main-.2)}
put('hull',0,20.75,9.6,.3,-3,L.main-.2)
// The stern: the platform, two stairs up to the main deck.
floorOf('teak',-4.7,4.7,20.6,26,L.platform,.4)
for(const s of [-1,1])ramp('stair',s*3.9,1.3,24.4,20.5,L.platform,L.main)
// The cabins.
floorOf('carpet',-3.8,3.8,-14,2,L.lower,.25)
wall('inner','x',-14,-3.8,3.8,L.lower,L.main-.2);wall('inner','x',2,-3.8,3.8,L.lower,L.main-.2)
for(const s of [-1,1])wall('inner','z',s*3.8,-14,2,L.lower,L.main-.2)
wall('inner','z',-.75,-13.95,-1.1,L.lower,L.main-.2,[[-10.6,-9.5],[-4.7,-3.6]])
wall('inner','z',.75,-13.95,-1.2,L.lower,L.main-.2,[[-9.9,-8.8]])
wall('inner','x',-7.2,-3.8,-.75,L.lower,L.main-.2);wall('inner','x',-1.1,-3.8,-.75,L.lower,L.main-.2)
wall('inner','x',-6.2,.75,3.8,L.lower,L.main-.2);wall('inner','z',1.82,-6.2,-1.2,L.lower,L.main-.2)
ramp('stair',(cut[0]+cut[1])/2,cut[1]-cut[0],cut[3],cut[2]-.02,L.lower,L.main)
wall('inner','z',3.58,-6.2,-1.2,L.lower,L.main-.2)
for(const [x,z,w,d] of [[-2.7,-12.4,2.1,2.2],[-2.7,-5.4,2.1,2.2],[2.6,-12,2.3,2.4]])put('bed',x,z,w,d,L.lower,L.lower+.55,{stand:true})
put('wardrobe',-1.35,-13.6,1,.6,L.lower,L.lower+2.1);put('wardrobe',-1.35,-6.8,1,.6,L.lower,L.lower+2.1);put('wardrobe',3.4,-7,.7,1.4,L.lower,L.lower+2.1)
// The saloon and the dining room on the main deck.
wall('house','x',M.z0,-M.x,M.x,L.main,L.upper-.2);wall('house','x',M.z1,-M.x,M.x,L.main,L.upper-.2,[[-1.3,1.3]])
wall('house','z',-M.x,M.z0,M.z1,L.main,L.upper-.2,[[-8,-6.7]]);wall('house','z',M.x,M.z0,M.z1,L.main,L.upper-.2,[[-8,-6.7]])
wall('inner','z',cut[0]-.12,cut[2],cut[3],L.main,L.main+1,[],.08) // the banister by the cabin stairs, which open to the dining room
wall('inner','x',cut[3]+.05,cut[0]-.16,3.66,L.main,L.main+1,[],.08)
put('table',-.6,-9.7,3.2,1.2,L.main,L.main+.78);for(const x of [-1.8,-.6,.6])for(const z of [-10.75,-8.65])put('chair',x,z,.5,.5,L.main,L.main+.5,{stand:true})
put('sofa',-3.05,1.6,1,4.4,L.main,L.main+.46,{stand:true});put('sofa',-1.4,-.55,2.2,.9,L.main,L.main+.46,{stand:true});put('low',-1.3,1.7,1.1,1.8,L.main,L.main+.42,{stand:true})
put('bar',bar.x,bar.z,.6,3.4,L.main,L.main+1.1);put('shelf',3.45,bar.z,.36,3.4,L.main,L.main+2.3);for(const z of [2,3.2,4.4])put('stool',1.65,z,.4,.4,L.main,L.main+.72)
// The upper deck, open over the outer stairs, and the bridge.
for(const [x0,x1,z0,z1] of [[-3.6,4.9,-9,8.4],[-4.9,-3.6,-9,side[2]],[-4.9,-3.6,side[3],8.4]])floorOf('deck',x0,x1,z0,z1,L.upper)
floorOf('roof',-3.95,3.95,M.z0-.35,-9,L.upper) // over the dining room's front
ramp('stair',(side[0]+side[1])/2,side[1]-side[0],side[3]-.05,side[2]-.05,L.main,L.upper)
wall('house','x',B.z0,-B.x,B.x,L.upper,L.roof-.2);wall('house','x',B.z1,-B.x,B.x,L.upper,L.roof-.2,[[-.75,.75]])
for(const s of [-1,1])wall('house','z',s*B.x,B.z0,B.z1,L.upper,L.roof-.2)
floorOf('roof',-3.5,3.5,-9.2,-2.2,L.roof)
put('console',0,-7.95,4.6,.8,L.upper,L.upper+1.05);put('sofa',2.3,-4.4,.9,2,L.upper,L.upper+.46,{stand:true})
for(const z of [6.2,7.4])for(const x of [-2,2])put('lounger',x,z,1.9,.75,L.upper,L.upper+.36,{stand:true})
// The hot tub: a rim of four sides, the floor in it.
for(const s of [-1,1]){put('tub',tub.x+s*(tub.r-.12),tub.z,.24,tub.r*2,L.upper,L.upper+tub.rim,{stand:true});put('tub',tub.x,tub.z+s*(tub.r-.12),tub.r*2-.48,.24,L.upper,L.upper+tub.rim,{stand:true})}
put('step',tub.x,tub.z+tub.r+.25,1.4,.5,L.upper,L.upper+.31,{stand:true});put('step',tub.x,tub.z,tub.r*2-.48,tub.r*2-.48,L.upper-.1,L.upper+.2,{stand:true})
// The rails: 1 m; open where the stairs and the platform are.
const rail=(x0,z0,x1,z1,y)=>put('rail',(x0+x1)/2,(z0+z1)/2,Math.max(.08,Math.abs(x1-x0)),Math.max(.08,Math.abs(z1-z0)),y,y+1)
for(let z=-25;z<20.6;z+=z<-6?1:3){const d=Math.min(z<-6?1:3,20.6-z);for(const s of [-1,1])rail(s*(half(z+(z<-6?0:d/2))-.06),z,s*(half(z+(z<-6?0:d/2))-.06),z+d,L.main)}
rail(-3.2,20.6,3.2,20.6,L.main)
for(const s of [-1,1])rail(s*4.86,-9,s*4.86,8.4,L.upper)
rail(-4.9,8.36,4.9,8.36,L.upper);rail(-4.9,-9,-3.1,-9,L.upper);rail(3.1,-9,4.9,-9,L.upper)
rail(-3.62,side[2],-3.62,side[3],L.upper);rail(-4.9,side[3],-3.62,side[3],L.upper)
put('winch',0,-21.5,1.2,.9,L.main,L.main+.7,{stand:true});put('sunbed',0,-15.5,4,3,L.main,L.main+.42,{stand:true})
export {parts}
// Whether a place in the ship's frame is over the ship at all (one who is not is overboard), with a little to spare for a leap.
export const over=(x,y,z,room=.4)=>z>-26.5-room&&z<26+room&&Math.abs(x)<half(Math.min(z,20))+room&&y>-.4&&y<40
// The floor under a place in the ship at or below y+.35, or null.
export function floorAt(x,z,y,list=parts){
  let best=null
  for(const b of list){if(!b.stand||Math.abs(x-b.x)>b.w/2||Math.abs(z-b.z)>b.d/2)continue;const t=topOf(b,z);if(t<=y+.35&&!(best>=t))best=t}
  return best
}
export const topOf=(b,z)=>b.ramp?b.base+(b.top-b.base)*Math.max(0,Math.min(1,(b.up*(z-b.z)+b.d/2)/b.d)):b.top
// Under a roof of the ship: out of the rain and the sun.
export const roofed=(x,y,z)=>parts.some(b=>b.base>y+1.5&&(b.kind==='deck'||b.kind==='roof')&&Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2)

// Where one may sit aboard: the seat in the ship's frame, looking along a (0 is ahead); out: where one stands up to, else a step ahead.
const E=-Math.PI/2,W=Math.PI/2,S=Math.PI
export const seats=[
  ...[[-.98,tub.z,E],[.98,tub.z,W],[0,tub.z-.98,S],[0,tub.z+.98,0]].map(([x,z,a])=>({kind:'tub',x,y:L.upper+.3,z,a,out:{x:x*.4,z:tub.z+tub.r+.75}})),
  ...[.2,1.6,3].map(z=>({kind:'sofa',x:-2.95,y:L.main+.47,z,a:E})),...[-2,-.8].map(x=>({kind:'sofa',x,y:L.main+.47,z:-.5,a:S})),
  ...[2,3.2,4.4].map(z=>({kind:'stool',x:1.65,y:L.main+.73,z,a:E,out:{x:.95,z}})),
  ...[-1.8,-.6,.6].flatMap(x=>[{kind:'chair',x,y:L.main+.51,z:-10.75,a:S,out:{x:x+.6,z:-10.75}},{kind:'chair',x,y:L.main+.51,z:-8.65,a:0,out:{x:x+.6,z:-8.65}}]),
  ...[-5,-3.8].map(z=>({kind:'sofa',x:2.2,y:L.upper+.47,z,a:W})),
  {kind:'bed',x:-2.7,y:L.lower+.56,z:-11.5,a:S},{kind:'bed',x:-2.7,y:L.lower+.56,z:-4.5,a:S},{kind:'bed',x:2.6,y:L.lower+.56,z:-11,a:S},
  ...[6.2,7.4].flatMap(z=>[{kind:'lounger',x:1.7,y:L.upper+.37,z,a:W},{kind:'lounger',x:-1.7,y:L.upper+.37,z,a:E}]),
  ...[-1.2,0,1.2].map(x=>({kind:'sunbed',x,y:L.main+.43,z:-16.7,a:0})),
]
export const seatWords={tub:'Istu mullivanni',sofa:'Istu diivanile',stool:'Istu baaripukile',chair:'Istu laua taha',bed:'Istu voodile',lounger:'Istu lamamistoolile',sunbed:'Istu päevitusalusele'}
// Metres from the hull's side for a place at the water, below 0 inside it.
export function besideHull(x,z){const u=Math.abs(x)-(z>20.6?4.7:half(Math.max(-25.9,Math.min(20,z)))),v=Math.max(-26-z,z-26);return u<0&&v<0?Math.max(u,v):Math.hypot(Math.max(0,u),Math.max(0,v))}

// ---- Sailing. The lever stays where it is put, as on a ship: -1 astern … 1 full ahead. b {x,z,a,speed,rate,lever}.
export const sail={speed:10,back:2.5,accel:.55,brake:.9,turn:.16,gather:.7,lever:.9}
const near=(v,to,by)=>v+Math.max(-by,Math.min(by,to-v))
// clear(x,z): whether the ship may be there. One step; 'bump' when it ran against something: it stops, it is never through it.
export function steer(b,{lever=0,turn=0},dt,clear){
  b.lever=Math.max(-1,Math.min(1,b.lever+lever*sail.lever*dt))
  if(!lever&&Math.abs(b.lever)<.04)b.lever=0
  const want=b.lever>0?b.lever*sail.speed:b.lever*sail.back
  b.speed=near(b.speed,want,(Math.abs(want)>Math.abs(b.speed)?sail.accel:sail.brake)*dt)
  const grip=Math.max(-1,Math.min(1,b.speed/4)),rate=turn*sail.turn*grip
  b.rate+=(rate-b.rate)*(1-Math.exp(-dt*sail.gather))
  if(Math.abs(b.speed)<.005&&Math.abs(b.rate)<.0005)return ''
  const a=b.a+b.rate*dt,x=b.x-Math.sin(a)*b.speed*dt,z=b.z-Math.cos(a)*b.speed*dt
  // It may always leave a place it should not be in, never go deeper into it.
  if(fits(x,z,a,clear)||!fits(b.x,b.z,b.a,clear)&&tight(x,z,a,clear)<=tight(b.x,b.z,b.a,clear)){Object.assign(b,{x,z,a});return ''}
  b.lever=0;b.speed=0;b.rate=0
  return 'bump'
}
// The hull's outline with a metre of water round it.
export const outline=[]
for(let z=-27;z<=27;z+=3){const w=half(Math.max(-25.9,Math.min(20,z)))+1;outline.push([w,z],[-w,z])}
outline.push([0,-27],[0,27],[3,27],[-3,27])
const tight=(x,z,a,clear)=>{const c=Math.cos(a),n=Math.sin(a);let k=0;for(const [u,v] of outline)if(!clear(x+u*c+v*n,z-u*n+v*c))k++;return k}
export const fits=(x,z,a,clear)=>{const c=Math.cos(a),n=Math.sin(a);for(const [u,v] of outline)if(!clear(x+u*c+v*n,z-u*n+v*c))return false;return true}
// Metres of free water before the bow, up to far.
export function ahead(b,far,clear){
  const c=Math.cos(b.a),n=Math.sin(b.a)
  for(let r=0;r<=far;r+=4)for(const u of [-5,-2.5,0,2.5,5])if(!clear(b.x+u*c-(27+r)*n,b.z-u*n-(27+r)*c))return r
  return far
}

// ---- Where it lies: on the open sea by the shore, with room to swing round its anchor. env: known, sea(x,z) salt water a ship may be in,
// ways(x,z,r) whether a street, a rail or a bridge is within r, busy [{x,z,r}].
export const berth={room:34,most:450,open:300}
export function anchorage(from,env,{room=berth.room,most=berth.most}={}){
  const wide=(x,z)=>{
    for(let r=8;r<=room;r+=6.5)for(let i=0;i<20;i++){const a=i*Math.PI/10+r;if(!env.sea(x+Math.cos(a)*r,z+Math.sin(a)*r))return false}
    return true
  }
  for(let r=0;r<=most;r+=12)for(let i=0,n=Math.max(1,Math.ceil(2*Math.PI*r/14));i<n;i++){
    const t=i*2*Math.PI/n,x=from.x+Math.cos(t)*r,z=from.z+Math.sin(t)*r
    if(!env.known(x,z)||!env.sea(x,z)||(env.busy||[]).some(b=>Math.hypot(b.x-x,b.z-z)<b.r+room)||!wide(x,z)||env.ways(x,z,room))continue
    // The bow towards the longest open water, which must be long and wide enough to sail away: no basin of a harbour. (450 m: what the page has loaded round the player.).
    let best=null
    for(let k=0;k<16;k++){
      const a=k*Math.PI/8;let far=room
      for(;far<400;far+=9)if([-10,-5,0,5,10].some(o=>!env.sea(x-Math.sin(a)*far+Math.cos(a)*o,z-Math.cos(a)*far-Math.sin(a)*o)))break
      if(!best||far>best.far)best={a,far}
    }
    if(best.far<berth.open)continue
    let shut=false;for(let f=0;f<berth.open&&!shut;f+=15)shut=env.ways(x-Math.sin(best.a)*f,z-Math.cos(best.a)*f,12)
    if(shut)continue
    return {x,z,a:best.a,d:r}
  }
  return null
}

export const goReach=3000 // metres from which the owner is taken aboard
// ---- On the wire. Place on a ship: {id,x,y,z,a}; the captain's ship: {id,x,z,a,v,t}.
const round=(v,n)=>Math.round(v*n)/n
export function validDeck(o){
  if(!o||typeof o!=='object'||!isOwn(o.id)||o.id.length>=60||![o.x,o.y,o.z,o.a].every(Number.isFinite))return undefined
  if(Math.abs(o.x)>8||Math.abs(o.z)>30||o.y<-3||o.y>45)return undefined
  return {id:o.id,x:round(o.x,1000),y:round(o.y,1000),z:round(o.z,1000),a:round(o.a,1000)}
}
export function validShip(o,now){
  if(!o||typeof o!=='object'||!isOwn(o.id)||o.id.length>=60||![o.x,o.z,o.a,o.v,o.t].every(Number.isFinite)||Math.abs(o.x)>500000||Math.abs(o.z)>500000||Math.abs(now-o.t)>30000)return undefined
  return {id:o.id,x:round(o.x,1000),z:round(o.z,1000),a:round(o.a,10000),v:round(Math.max(-5,Math.min(15,o.v)),100),t:o.t}
}
