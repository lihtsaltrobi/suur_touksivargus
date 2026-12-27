// B1800: riding a horse, as pure numbers (tests/riding-rules.test.mjs): its gaits, its wind, jumps, what it refuses, and the way home of one
// left alone. riding.js puts it in the game, horse-gait.js moves the legs. Metres, seconds; it looks along (-sin a, -cos a).
export const ride='Horse' // p.ride of a rider; not a row of `vehicles` (motion.js), as the skis are not
export const onHorse=r=>r===ride
export const pace={walk:1.7,trot:4.2,gallop:11.5,back:-1.1},top=14 // top: what the server lets a horse do (leap.mjs, position.mjs)
export const wind={lasts:24,back:32,walkBack:18,again:.35} // seconds of gallop, to get the breath back at the trot and at the walk or standing; rested enough to gallop again
export const jump={up:4.9,gravity:9.81,least:2.6,tuck:.62,rest:.35} // tuck: how much higher than its hooves' path the drawn-up legs clear
export const nose=1.35
export const fresh=(x=0,y=0,z=0,a=0)=>({x,y,z,a,speed:0,vy:0,air:-1,stamina:1,winded:false,since:0,refused:0})
export const turnRate=v=>{v=Math.abs(v);return v<.4?1.7:v<2.5?1.55:v<6?1.55-(v-2.5)*.11:Math.max(.72,1.16-(v-6)*.08)}
// How fast it goes on ground that rises by grade (metres a metre) ahead, and on something hard.
export function going(want,grade,hard){
  if(want<=0)return want
  const up=grade>0?Math.max(.24,1-Math.max(0,grade-.08)*2.6):Math.max(.38,1-Math.max(0,-grade-.14)*1.9)
  return want*up*(hard?want>6?.66:.86:1)
}
// Too steep to set a hoof on.
export const steep=.95
const toward=(a,b,by)=>a<b?Math.min(b,a+by):Math.max(b,a-by)
// One step of dt. input: forward -1..1, side -1..1 (left positive), run, walk, jump. env: height(x,z), blocked(x,z,y) a wall higher
// than y there, deep(x,z) water it will not enter, hard: asphalt or stone underfoot. Returns what happened: '', 'jump', 'land', 'refuse'.
export function step(s,input,dt,env){
  dt=Math.min(dt,.1);let happened=''
  const flying=s.air>=0,sin=Math.sin(s.a),cos=Math.cos(s.a)
  s.since+=dt
  if(!flying)s.a+=input.side*turnRate(s.speed)*dt*(s.speed<0?-1:1)
  const here=env.height(s.x,s.z),grade=(env.height(s.x-sin*1.2,s.z-cos*1.2)-here)/1.2
  // The wind: a gallop spends it, anything slower brings it back; blown, it will not gallop until it has got some.
  const run=input.run&&input.forward>0&&!s.winded
  if(s.speed>6.5)s.stamina=Math.max(0,s.stamina-dt/wind.lasts)
  else s.stamina=Math.min(1,s.stamina+dt/(s.speed>2.6?wind.back:wind.walkBack))
  if(s.stamina<=0)s.winded=true;else if(s.winded&&s.stamina>=wind.again)s.winded=false
  if(!flying){
    const want=input.forward>0?input.walk?pace.walk:run?pace.gallop:pace.trot:input.forward<0?s.speed>.4?0:pace.back:0
    const aim=going(want,grade*Math.sign(want||1),env.hard)
    s.speed=toward(s.speed,aim,dt*(aim>s.speed?s.speed>4?3.4:3:input.forward<0?7:3.2))
  }
  // What stands or lies ahead: from half a second on it is seen, and refused; a hedge or a fence is for jumping.
  if(!flying&&s.speed>0){
    const look=nose+Math.min(3,s.speed*.22),x=s.x-sin*look,z=s.z-cos*look
    if(env.deep(x,z)||grade>steep){if(s.speed>1)happened='refuse';s.speed=0}
    else if(input.jump&&s.speed>jump.least&&s.since>jump.rest){s.vy=jump.up*(.86+.14*Math.min(1,s.speed/8));s.air=0;s.airs=2*s.vy/jump.gravity;s.since=0;happened='jump'}
  }
  const go=s.speed*dt,back=s.speed<0,reach=back?-1.2:nose,x=s.x-Math.sin(s.a)*go,z=s.z-Math.cos(s.a)*go,over=s.y+(s.air>=0?jump.tuck:.42)
  if(go&&(env.blocked(x-Math.sin(s.a)*reach,z-Math.cos(s.a)*reach,over)||env.blocked(x,z,over)||back&&env.deep(x,z))){
    if(Math.abs(s.speed)>1&&s.since>.6)happened='refuse',s.since=0
    s.speed=0
  }else{s.x=x;s.z=z}
  const ground=env.height(s.x,s.z)
  if(s.air>=0){
    s.vy-=jump.gravity*dt;s.y+=s.vy*dt;s.air=Math.min(1,Math.max(s.air+dt/s.airs,.5-s.vy/(jump.gravity*s.airs)))
    if(s.vy<0&&s.y<=ground){s.y=ground;s.vy=0;s.air=-1;s.since=0;happened='land'}
  }else if(ground<s.y-.7){s.vy=0;s.air=.5;s.airs=1} // off a ledge
  else s.y=ground
  return happened
}
// ---- Left alone it grazes a while and then walks home the straight way; where it is, from the clock alone, the same for everybody.
export const alone={graze:90,pace:1.8}
export const homeAfter=(s,home)=>alone.graze+Math.hypot(home.x-s.x,home.z-s.z)/alone.pace
// s: {x,z,a,at} where and when (ms) it was left; home {x,z}; fills out {x,z,a,does,way}; null when it is home again.
export function wandering(s,home,now,out){
  const t=(now-s.at)/1000-alone.graze,dx=home.x-s.x,dz=home.z-s.z,l=Math.hypot(dx,dz)
  if(t<0){out.x=s.x;out.z=s.z;out.a=s.a;out.does=t+alone.graze<4?'stand':'graze';out.way=0;return out}
  const w=t*alone.pace;if(w>=l)return null
  out.x=s.x+dx*w/l;out.z=s.z+dz*w/l;out.a=Math.atan2(-dx,-dz);out.does='walk';out.way=w;return out
}
// B1800: the ones that are home again need no entry; on(id): is that player still here. The server calls it before it takes a new one, or
// the sixty places would fill up with horses nobody rides.
const seen={}
export function clear(values,now,on){
  for(const k in values)if(k.startsWith('horse:')){
    const s=values[k];if(s===null||!(s.by!==undefined&&on(s.by))&&Array.isArray(s.h)&&wandering(s,{x:s.h[0],z:s.h[1]},now,seen)===null)delete values[k]
  }
  return values
}
// ---- The shared state 'horse:<id>' of one that is not at home (server/state.mjs): ridden (by) or left somewhere (at).
export const key=id=>'horse:'+id
export const most=60
// A herd of the fields has its tile's place for a name, one of the open air museum or a farm a word (vabaohu-place.js herds).
const id=/^((-?\d{1,5}:-?\d{1,5}|[a-z]{3,20})\/[0-3]|kuldar-\d{1,9})$/
// h: its home, where it walks back to.
const fields=new Set(['id','x','z','a','at','by','coat','h']),spot=n=>Number.isFinite(n)&&Math.abs(n)<500000
export const validHorse=(k,o)=>!!o&&k===key(o.id)&&id.test(o.id)&&Object.keys(o).every(f=>fields.has(f))&&[o.x,o.z,o.a].every(spot)&&Array.isArray(o.h)&&o.h.length===2&&o.h.every(spot)&&
  Number.isFinite(o.at)&&(o.by===undefined||Number.isSafeInteger(o.by))&&Number.isInteger(o.coat)&&o.coat>=0&&o.coat<4
// ---- The rider astride: how far the hips go up and down with the back, by the gait (cycle-pose.js settle takes it).
// speed, phase of the stride, air 0..1 in a jump or -1.
const seat={body:[0,0,0],up:0,back:0,legs:[[0,0,0],[0,0,0]],arms:[0,0,0]}
export function astride(high,speed,phase,air=-1){
  const v=Math.abs(speed),trot=Math.max(0,1-Math.abs(v-4)/2.2),fast=Math.max(0,Math.min(1,(v-6)/3)),beat=2*Math.PI*phase
  // At the trot one rises and sits with every other beat, at the gallop one stands in the stirrups, leaning forward.
  const rise=trot*.055*(1+Math.sin(beat))+fast*(.09+.025*Math.sin(beat)),hop=air>=0?Math.sin(Math.PI*Math.min(1,air)):0
  seat.up=high+rise+hop*.10;seat.back=.02-fast*.05-hop*.08
  seat.body[0]=-.03-trot*.10-fast*.42-hop*.38
  const knee=rise+hop*.1
  for(let i=0;i<2;i++){const l=seat.legs[i];l[0]=1.02-knee*2.0;l[1]=-1.12+knee*3.0;l[2]=(i?1:-1)*.40}
  seat.arms[0]=.52+fast*.55+hop*.4+.05*Math.sin(beat*2);seat.arms[1]=.85-fast*.35-hop*.3;seat.arms[2]=.06
  return seat
}
