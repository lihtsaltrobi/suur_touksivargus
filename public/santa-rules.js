// B1937: Santa (Jõuluvana) drives a sleigh with four reindeer round the Old Town from 23 to 27 December 2026 and gives
// everybody he meets 20 euros. Where he is follows from the shared clock: a closed loop on the streets (santa-route.js),
// a rest at each place of `halts`, so every page and the server have him in the same spot with nothing sent. For a
// player on foot he stops for real: the server then sends one short hold {from, until}, and the ground lost by all the holds
// before it is `lag`. Pure rules for santa.js, server/santa.mjs and the tests.
import {line} from './santa-route.js'

export const name='Jõuluvana',days=[20261223,20261227]
export const gift=20,every=10*60e3 // euros, and ms until the same player gets another
export const speed=5,pull=1 // m/s on the way, and m/s² setting off and stopping
export const rest=25 // seconds at each halt
export const near={gift:8,talk:7,stop:13,slack:6} // metres from the sleigh or the reindeer; slack: the server's allowance for lag
export const hold={ms:12000,ramp:1500,ahead:400,again:60e3} // a stop for somebody: how long, how gently, how soon, and when for the same one again
export const team=[3.15,5.5] // metres the two pairs of reindeer are ahead of the sleigh's middle

// The calendar is slow to ask and this is asked in every frame, so once a minute is enough.
let asked=NaN,answer=false
const tallinn=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'})
export const dayOf=now=>+tallinn.format(now).replaceAll('-','')
export function season(now){
  const minute=Math.floor(now/60000)
  if(minute!==asked){const d=dayOf(now);asked=minute;answer=d>=days[0]&&d<=days[1]}
  return answer
}

// ---- The loop.
const loop=[...line,line[0]],sums=[0]
for(let i=1;i<loop.length;i++)sums.push(sums[i-1]+Math.hypot(loop[i][0]-loop[i-1][0],loop[i][1]-loop[i-1][1]))
export const length=sums.at(-1)
export function point(s,out={}){
  s=((s%length)+length)%length
  let a=0,b=sums.length-1
  while(b-a>1){const m=a+b>>1;if(sums[m]<=s)a=m;else b=m}
  const f=(s-sums[a])/(sums[b]-sums[a]);out.x=loop[a][0]+(loop[b][0]-loop[a][0])*f;out.z=loop[a][1]+(loop[b][1]-loop[a][1])*f
  return out
}
// Something `half` metres long each way standing on the loop at s: its middle and heading (0 along -z) by its two ends,
// so that it goes round a corner as a thing on runners does.
const A={},B={}
export function pose(s,half,out={}){
  point(s+half,A);point(s-half,B)
  out.x=(A.x+B.x)/2;out.z=(A.z+B.z)/2;out.a=Math.atan2(B.x-A.x,B.z-A.z)
  return out
}
// Where he rests, clear of the bus stops, crossings and lights: metres along the loop.
export const halts=[
  {s:570,where:'Mere puiesteel'},{s:950,where:'Viru väljakul'},{s:1270,where:'Pärnu maanteel'},{s:1730,where:'Vabaduse väljakul'},
  {s:2590,where:'Toompuiesteel Falgi tee juures'},{s:2860,where:'Toompuiestee 35 juures'},{s:3460,where:'Rannamäe teel'}]
// The time table of a round: from each halt to the next one, and the rest there.
const legs=halts.map((h,i)=>{const d=((halts[(i+1)%halts.length].s-h.s)+length)%length;return {from:h.s,d,seconds:d/speed+speed/pull,to:(i+1)%halts.length}})
let sum=0
for(const l of legs){l.at=sum;sum+=l.seconds+rest}
export const round=sum
// Metres driven t seconds after setting off over d metres.
function driven(t,d,T){
  const r=speed/pull
  if(t<r)return pull*t*t/2
  if(t>T-r)return d-pull*(T-t)*(T-t)/2
  return speed*(t-r/2)
}

// ---- The stops for somebody. state: {lag, from, until}, ms.
export const still={lag:0,from:0,until:0}
export const costOf=q=>q.until>q.from?q.until-q.from-hold.ramp:0
function lost(now,{from,until}){
  const u=now-from,H=until-from,R=hold.ramp
  if(!(H>0)||u<=0)return 0
  if(u>=H)return H-R
  return u-(u<R?u-u*u/(2*R):u<H-R?R/2:R/2+(u-H+R)**2/(2*R))
}
export const holding=(now,q)=>now>=q.from&&now<q.until
// A stop beginning now, or the running one made longer; null while he is pulling away or his rest lasts long enough.
export function stopFor(now,q){
  const p=place(now,q)
  if(holding(now,q)||now<q.from)return now>q.until-hold.ramp-200?null:{...q,until:Math.max(q.until,now+hold.ms)}
  if(p.rest>hold.ms/1000)return null
  return {lag:q.lag+costOf(q),from:now+hold.ahead,until:now+hold.ahead+hold.ms}
}
// Where he is: s metres along the loop, v m/s, rest: the seconds left at a halt, at: which halt he stands at, or -1.
export function place(now,q=still,out={}){
  const t=(((now-q.lag-lost(now,q))/1000)%round+round)%round
  let l=legs.length-1;while(l&&legs[l].at>t)l--
  const g=legs[l],u=t-g.at
  if(u>=g.seconds){out.s=halts[g.to].s;out.v=0;out.rest=Math.max(0,g.seconds+rest-u);out.at=g.to}
  else{
    const r=speed/pull;out.s=(g.from+driven(u,g.d,g.seconds))%length;out.rest=0;out.at=-1
    out.v=pull*Math.min(u,g.seconds-u,r)
    if(holding(now,q)){const w=now-q.from,H=q.until-q.from,R=hold.ramp;out.v*=w<R?1-w/R:w<H-R?0:(w-H+R)/R}
  }
  return out
}
// Metres from x, z to the sleigh or the nearer pair.
export function metres(x,z,p){
  let best=Infinity
  for(const d of [0,...team]){point(p.s+d,A);best=Math.min(best,Math.hypot(A.x-x,A.z-z))}
  return best
}
// How high the sleigh hops (0..1) over what comes along the street without waiting for anybody (a bus, a tram, a car at
// speed): d metres to its nearest end. Up in the last metres before it, down again after it.
export const hop=d=>{const k=Math.max(0,Math.min(1,(9-d)/6));return k*k*(3-2*k)}
export const high=3.9 // metres: over a tram

// ---- The gift. p: the player as the server knows them, last: when they got the one before.
export const wait=(last,now)=>Math.max(0,(last||0)+every-now)
export const onFoot=p=>p.room==='city'&&!p.ride&&!p.seat&&!p.bus&&!p.heli&&!p.boat&&!(p.dead>0)
export function refused(p,last,now,at,slack=0){
  if(!onFoot(p))return 'Tule jalgsi jõuluvana juurde'
  if(metres(p.x,p.z,at)>near.gift+slack)return 'Jõuluvana on liiga kaugel'
  if(wait(last,now)>0)return later(wait(last,now))
  return null
}
export const minutes=ms=>Math.max(1,Math.ceil(ms/60e3))
export const later=ms=>{const n=minutes(ms);return 'Sinu kingitus on juba käes, kallis sõber. Järgmine ootab '+(n===1?'minuti':n+' minuti')+' pärast.'}

// ---- What he says.
export const says={
  gift:[
    'Rõõmsaid jõule! Siin on sulle 20 eurot, kuluta rõõmuga.','Ho-ho-hoo! Kotis oli täpselt sinu nimega 20 eurot.',
    'Tere, hea laps! Luuletuse jätame seekord ära, 20 eurot on sinu.','Häid pühi! Osta kellelegi midagi head. Või iseendale.',
    'Päkapikud kiitsid sind väga. Palun, 20 eurot!','Soojust südamesse ja 20 eurot taskusse!',
    'Kas piparkoogid said juba valmis? Siin on väike lisa jõululauale.','Kaunist jõuluaega sulle ja su perele! 20 eurot minu poolt.'],
  hello:['Ho-ho-hoo! Ilusat jõuluaega!','Kas kuusk on juba ehitud?','Põhjapõdrad armastavad porgandit, aga sammal on ka hea.','Rahu ja rõõmu sinu koju!',
    'Tallinn on jõulude ajal kõige ilusam linn.','Pai Välk, pai Täht, kohe sõidame edasi!','Ära unusta täna vanaemale helistada.'],
  hurt:['Ai-ai-ai! Jõulude ajal ei tulistata.','Nii küll ei tohi. Päkapikud panid selle kirja.','Pane see ära ja mõtle natuke järele, kallis laps.','Põhjapõdrad ehmusid. Palu neilt vabandust!']
}
export const lineOf=(kind,n)=>says[kind][Math.abs(Math.floor(n))%says[kind].length]
export const notice='🎅 Jõuluvana sõidab saaniga ümber vanalinna · leia ta kaardilt, igaühele 20 €'
