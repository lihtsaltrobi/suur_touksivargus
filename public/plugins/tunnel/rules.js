import {waltz,dance} from '../../tunes.js'
// B885: Balti jaama tunnel with its three real arms (OpenStreetMap ways 24455227, 53294758
// and 119958278). World metres for the ends; the room's origin is where the arms meet.
export const middle={x:270.5,z:-171.4}
export const half=2.8,height=3.4
const arm=(id,name,x,z)=>{
  const u=x-middle.x,v=z-middle.z,length=Math.hypot(u,v)
  return {id,name,x,z,u:u/length,v:v/length,length}
}
export const arms=[arm('nunne','Nunne tänav',304.6,-161.1),arm('park','Toompark',275.3,-133.6),arm('jaam','Balti jaam',245,-191.8)]
export const [nunne,park,jaam]=arms
// A place d metres along an arm and off metres to the right of somebody walking outwards.
export const along=(a,d,off=0)=>({x:a.u*d-a.v*off,z:a.v*d+a.u*off})
// The heading of someone who looks outwards along the arm, or back in.
export const heading=(a,inwards)=>inwards?Math.atan2(a.u,a.v):Math.atan2(-a.u,-a.v)
// Outside, in front of the stairs: where people come up and where they go down.
export const outside=a=>({x:a.x+a.u*4.2,z:a.z+a.v*4.2,a:heading(a)})
export const nearestArm=q=>arms.reduce((a,b)=>Math.hypot(q.x-b.x,q.z-b.z)<Math.hypot(q.x-a.x,q.z-a.z)?b:a)
// The last metre is a landing. The same treads drive the mesh and the
// walking surface, so walking back down also steps down into the tunnel.
export const stairs={count:10,rise:.16,depth:.32,start:4.4,exit:1.05}
export function stepHeight(a,x,z){
  const d=x*a.u+z*a.v-a.length+stairs.start
  return Math.max(0,Math.min(stairs.count,Math.floor(d/stairs.depth)+1))*stairs.rise
}
export const leaving=q=>arms.find(a=>q.x*a.u+q.z*a.v>a.length-stairs.exit&&Math.abs(q.z*a.u-q.x*a.v)<half)
// The walls as straight runs [from, to], with the corners where two arms meet.
export function walls(){
  const order=[...arms].sort((a,b)=>Math.atan2(a.v,a.u)-Math.atan2(b.v,b.u)),runs=[]
  order.forEach((a,i)=>{
    const b=order[(i+1)%order.length],turn=(Math.atan2(b.v,b.u)-Math.atan2(a.v,a.u)+Math.PI*2)%(Math.PI*2),m=Math.atan2(a.v,a.u)+turn/2,r=half/Math.sin(turn/2)
    const corner={x:Math.cos(m)*r,z:Math.sin(m)*r}
    runs.push([corner,along(a,a.length,half)],[along(b,b.length,-half),corner])
  })
  return runs
}

// The musicians take turns, the same for everybody in the tunnel.
export const players=[
  {id:'accordion',who:'Lõõtsamängija',tune:waltz,goal:100,cause:'KOGUN JUHILOA JAOKS',thanks:'Aitäh! Varsti saan juhiloa',reached:'Lõõtsamängija sai juhiloa raha kokku!',arm:nunne,at:8,side:1},
  {id:'violin',who:'Viiuldaja',tune:dance,goal:40,cause:'UUTE KEELTE JAOKS',thanks:'Suur tänu!',reached:'Viiuldaja sai uued keeled!',arm:nunne,at:26,side:-1},
]
export const turn=44,playing=40
// Who plays at a time in seconds and how far their tune is; nobody in the short pause between.
export function onStage(t){
  const i=Math.floor(t/turn)%players.length,at=t%turn
  return at<playing?{i,at}:{i:-1,at}
}
export const loudness=metres=>Math.max(0,1-metres/45)**1.5
export const gift=2
export const collected=(jar,goal)=>({now:(jar||0)%goal,times:Math.floor((jar||0)/goal)})

// The dodging run: from the park stairs to the station stairs, against the crowd.
export const run={from:33,to:28,lanes:[-1.8,-.6,.6,1.8],gap:1.15,lives:3,reach:.68,limit:60,pay:5,clean:10}
export const course=run.from+run.to
// s metres along the course, off metres to the right of the runner.
export function onCourse(s,off=0){
  const d=run.from-s,bend=Math.max(0,Math.min(1,(s-run.from+4)/8))
  const right=[park.v*(1-bend)-jaam.v*bend,-park.u*(1-bend)+jaam.u*bend],l=Math.hypot(...right)
  const q=d>0?along(park,d):along(jaam,-d)
  return {x:q.x+right[0]/l*off,z:q.z+right[1]/l*off}
}
export const progress=q=>{
  const a=q.x*park.u+q.z*park.v,b=q.x*jaam.u+q.z*jaam.v
  return a>b?run.from-a:run.from+b
}
const kinds=['suitcase','trolley','bike','pram']
const rand=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
// What comes towards the runner t seconds after the start. Everything follows from the seed,
// so all clients see the same crowd. Never more than two side by side.
export function crowd(seed,t){
  const out=[]
  for(let k=0;k*run.gap<t+6;k++)for(const twin of rand(seed+k*7+3)>.75?[0,1]:[0]){
    const n=seed%9973+k*7+twin*3,kind=kinds[Math.floor(rand(n+1)*kinds.length)],speed=kind==='bike'?5.6:4.4+rand(n+2)*.7
    const lane=(Math.floor(rand(seed%9973+k*7)*4)+twin*2)%4,s=course+9-speed*(t-k*run.gap+6)
    if(s>1.5&&s<course+3)out.push({id:k*2+twin,kind,off:run.lanes[lane],s})
  }
  return out
}
// One step of a run r={start, seed, hits:Set}: 'hit' with the thing, 'done', 'lost' or ''.
export function judge(r,q,now){
  const t=now-r.start,hit=crowd(r.seed,t).find(o=>{const c=onCourse(o.s,o.off);return !r.hits.has(o.id)&&Math.hypot(c.x-q.x,c.z-q.z)<run.reach})
  if(hit){r.hits.add(hit.id);return r.hits.size>=run.lives?'lost':'hit'}
  if(t>run.limit)return 'lost'
  return progress(q)>=course-1?'done':''
}
export const prize=r=>r.hits.size?run.pay:run.clean
