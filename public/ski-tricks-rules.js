// B1887: tricks on skis and on a snowboard. Pure rules for ski.js (the ride), slopes.js, ski-play.js, the relay and the
// tests: how the two feel, the jump loaded with Space, turning in the air, how a landing is judged, what it is worth.
// Points are only points: they never turn into money.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),TURN=2*Math.PI
export const wrap=a=>a-TURN*Math.round(a/TURN)
// The nearest whole step to an angle: half turns for a spin (landing backwards counts as straight), turns for a flip.
export const near=(a,step)=>step*Math.round(a/step)
export const ease=(rate,dt)=>1-Math.exp(-rate*dt)

// Skis: faster, onto the edge quicker, tighter turns. The board: wider turns, slower edge to edge, spins easier.
// turn rad/s at a standstill, wide how the turn opens with speed, quick 1/s onto the edge, grip m/s² sideways before
// the edge lets go, spin and flip rad/s in the air.
export const feel={
  Ski:{friction:.032,drag:.0034,turn:2.05,wide:.05,quick:9,grip:13,push:2.4,brake:6.6,spin:7.6,flip:8},
  Board:{friction:.039,drag:.0043,turn:1.5,wide:.058,quick:4.8,grip:10.5,push:1.7,brake:6,spin:9.8,flip:7.6},
}
export const feelOf=type=>feel[type]||feel.Ski

// The jump: Space held loads it, letting go pops. After a lip there is still a moment (late) to let go.
export const pop={least:2.8,more:3.2,time:.7,late:.2}
export const loaded=(load,dt)=>Math.min(1,load+dt/pop.time)
export const lift=load=>pop.least+pop.more*clamp(load)
// Against launches to the sky: at most this much upward speed over the slope ahead (grade: its rise a metre).
export const ceiling=10.5
export const launch=(vy,speed,grade)=>Math.min(vy,Math.max(4,clamp(grade,-1,1)*speed+ceiling))

// Turning in the air. s: yaw (the skis' angle to the way they go), flip, tilt (the lean of the skis with the ground),
// their speeds and lock: keys held since before a hop that was not a jump do nothing until they are let go, so carving
// or skating over a bump never starts a trick. steer > 0 is left, lean > 0 forwards.
export function rotate(s,{steer=0,lean=0,grab=0},dt,k,ground){
  if(!steer)s.lockSide=false
  if(!lean)s.lockLean=false
  const side=s.lockSide?0:clamp(steer,-1,1),over=s.lockLean?0:-clamp(lean,-1,1)
  s.spinV+=(side*k.spin-s.spinV)*ease(side?8:7,dt);s.yaw+=s.spinV*dt
  s.flipV+=(over*k.flip-s.flipV)*ease(over?8:7,dt);s.flip+=s.flipV*dt
  // Hands off, the last bit straightens out by itself.
  if(!side){const d=near(s.yaw,Math.PI)-s.yaw;if(Math.abs(d)<.8)s.yaw+=d*ease(4,dt)}
  if(!over){const d=near(s.flip,TURN)-s.flip;if(Math.abs(d)<1)s.flip+=d*ease(4,dt)}
  s.tilt+=(ground-s.tilt)*ease(3,dt) // the skier levels the skis to the ground below
  s.airT+=dt
  s.grab=grab
  if(grab===1)s.nose+=dt
  if(grab===2)s.tail+=dt
}

// A landing: yaw how far the skis point across the way they go (0 along it, forwards or backwards), pitch how far
// they are from lying along the slope, both in radians, into the speed into the slope in m/s.
export const limits={yaw:[.44,1.08],pitch:[.42,1.05],into:[12,13.8]}
export function judge({yaw=0,pitch=0,into=0}){
  const over=i=>Math.abs(yaw)>limits.yaw[i]||Math.abs(pitch)>limits.pitch[i]||into>limits.into[i]
  return over(1)?'bad':over(0)?'sloppy':'clean'
}
// What the landing does to the speed: a clean one after real air gives a little, a sloppy one takes a third.
export const boost=air=>air<.6?0:Math.min(2.4,.5+.9*air)
export const after=(verdict,speed,into,air)=>verdict==='sloppy'?speed*.65:speed*(1-.08*clamp(into/limits.into[1]))+boost(air)

// The tricks of one jump: {spin,flip} in radians, {nose,tail,air} in seconds. Half turns count from 25° short.
const slack=.44
export const halves=spin=>Math.floor((Math.abs(spin)+slack)/Math.PI)
export const turns=flip=>Math.floor((Math.abs(flip)+slack*1.5)/TURN)
const often=['','','Topelt','Kolmik','Nelik']
export const grabTime=.25
export function tricks({spin=0,flip=0,nose=0,tail=0,air=0}){
  const out=[],n=turns(flip),h=halves(spin)
  if(n){
    const name=n>1?(often[n]||n+'x ')+'salto':'salto'
    out.push({name:flip>0?'Tagurpidi '+name.toLowerCase():name[0].toUpperCase()+name.slice(1),points:n*(150+50*n)})
  }
  if(h)out.push({name:'Pööre '+h*180,points:25*h*(h+1)})
  if(nose>=grabTime)out.push({name:'Ninahaare',points:Math.round(30+60*Math.min(nose,3))})
  if(tail>=grabTime)out.push({name:'Sabahaare',points:Math.round(30+60*Math.min(tail,3))})
  if(!out.length&&air>=1)out.push({name:'Õhulend',points:20})
  return out
}
// One jump: its name and points: the tricks, the time in the air, and a quarter more for each trick beyond the first.
export function score(jump){
  const list=tricks(jump)
  if(!list.length)return null
  const sum=list.reduce((s,t)=>s+t.points,0)+40*Math.max(0,Math.min(5,jump.air||0)-.6)
  return {name:list.map(t=>t.name).join(' + '),points:Math.round(sum*(1+.25*(list.length-1))/5)*5}
}
// A run down the slope. chain counts clean tricks in a row: each makes the next worth a quarter more, up to 3 times.
export const run=()=>({total:0,count:0,chain:0,best:null})
export const combo=chain=>Math.min(3,1+.25*chain)
export function add(r,verdict,jump){
  if(verdict==='bad'){r.chain=0;return null}
  const s=score(jump)
  if(!s)return null
  const times=verdict==='clean'?combo(r.chain):.5,points=Math.round(s.points*times)
  r.chain=verdict==='clean'?r.chain+1:0
  r.total+=points;r.count++
  if(!r.best||points>r.best.points)r.best={name:s.name,points}
  return {name:s.name,points,times,verdict}
}
const comma=n=>String(n).replace('.',',')
export const said={clean:'puhas maandumine',sloppy:'kõikuv maandumine'}
export const landing=t=>'+'+t.points+(t.times>1?' · ×'+comma(t.times):'')+' · '+said[t.verdict]
export const summary=r=>['Laskumine · '+r.total+' punkti','Parim: '+r.best.name+' · '+r.best.points]

// ---- What the others see: [pitch, yaw, lean] in hundredths of a radian, crouch in tenths, grab 0 none, 1 nose, 2 tail.
// Sent only while it is not all zero, and only on skis or a board.
export function pack({pitch=0,yaw=0,lean=0,crouch=0,grab=0}){
  const v=[...[pitch,yaw,lean].map(a=>Math.round(wrap(a)*100)||0),Math.round(clamp(crouch)*10),grab]
  return v.some(Boolean)?v:undefined
}
const most=[315,315,100,10,2]
export const validSki=v=>Array.isArray(v)&&v.length===5&&v.every((n,i)=>Number.isInteger(n)&&Math.abs(n)<=most[i]&&(i<3||n>=0))?[...v]:undefined
const still=[0,0,0,0,0]
export const unpack=v=>{const [a,b,c,d,e]=v||still;return {pitch:a/100,yaw:b/100,lean:c/100,crouch:d/10,grab:e}}
// The others' poses are drawn as late as their positions (interp.js): list holds [t, sent] in order, T is the time drawn.
export function poseAt(list,T){
  if(!list.length)return unpack()
  while(list.length>2&&list[1][0]<=T)list.shift()
  const [t0,v0]=list[0],[t1,v1]=list[1]||list[0],a=unpack(v0),b=unpack(v1)
  if(T<=t0||t1<=t0)return a
  const f=Math.min(1,(T-t0)/(t1-t0)),mix=k=>a[k]+wrap(b[k]-a[k])*f
  return {pitch:mix('pitch'),yaw:mix('yaw'),lean:mix('lean'),crouch:a.crouch+(b.crouch-a.crouch)*f,grab:f<.5?a.grab:b.grab}
}
