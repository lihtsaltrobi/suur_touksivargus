// B1195 (M128): the police chase what they see. Within range metres and in the line of sight of an officer, a
// squad van or a patrol car the player is in sight; out of it the police search a ring round where they saw it last.
// B2123: the ring lives: it begins at the last sighting, moves on the way the player went and grows with time, up to a
// limit; a new sighting or call moves it there. Time alone clears nobody: standing still within the ring the seconds do not
// run down. They do outside the ring, in a hiding place nobody saw one go into, and the quicker the less of what the police know is
// still true (known-rules.js, B2122); a search that has found nothing for CALLOFF seconds is given up.
// B1811: until the first police of a chase have seen the player they are on their way ('coming').
// Pure rules for police-sight.js and the server (wanted-rules.js).
export const range=55,every=.25
// How fast the wanted seconds run down, a second: in sight, searched for within the ring, in a hiding place, out of the ring.
export const drain={seen:0,coming:.25,search:0,hidden:1.2,lost:2.5}
export const TRICKLE=.5 // within the ring, once something they know is no longer true
export const CALLOFF=240
export const radius=wanted=>25+10*Math.ceil(Math.max(0,wanted)/10)
// The rate: by, how much quicker for what is no longer true (known-rules.js haste); 1 when all of it still is.
export function rate(sight,by=1){
  if(sight==='game'||sight==='seen')return 0
  if(sight==='search')return by>1?TRICKLE*by:0
  return Object.hasOwn(drain,sight??'')?drain[sight]*by:1 // a page from before says nothing: 1
}
// The ring t seconds after the last sighting {x,z,vx,vz} (m/s then): its middle goes on that way for LEAD seconds at a part of the pace, its
// edge grows faster after a car.
export const LEAD=14,ON=.55,MOST={foot:150,ride:320},GROW={foot:1.5,ride:7}
export function area(last,t,wanted){
  const v=Math.hypot(last.vx||0,last.vz||0),k=v>4.5?'ride':'foot',s=Math.max(0,t),go=v>.8?ON*LEAD*(1-Math.exp(-s/LEAD)):0
  return {x:last.x+(last.vx||0)*go,z:last.z+(last.vz||0)*go,r:Math.min(MOST[k],radius(wanted)+GROW[k]*s)}
}
// The chase's state: 'seen', or 'search' within the ring, 'lost' outside it; met: whether
// the police have seen the player in this chase, before that 'coming'.
export function state(seen,last,x,z,wanted,met=true,t=0,hidden=false){
  if(seen||!last)return 'seen'
  if(!met)return 'coming'
  const a=area(last,t,wanted)
  return Math.hypot(x-a.x,z-a.z)>a.r?'lost':hidden||t>CALLOFF?'hidden':'search'
}
// What an eye can see: the police on foot and in cars look ahead, half an angle each way, and notice close by all round. A helicopter looks down.
export const eyes={officer:{half:1.2,round:9,range},car:{half:1.05,round:12,range},heli:{half:Math.PI,round:0,range:150}}
export function inView(e,x,z,most=Infinity){
  const k=eyes[e.k]||eyes.officer,dx=x-e.x,dz=z-e.z,d=Math.hypot(dx,dz)
  if(d>Math.min(k.range,most))return false
  return d<=k.round||k.half>=Math.PI||(-Math.sin(e.a)*dx-Math.cos(e.a)*dz)>=Math.cos(k.half)*d
}
// The field of view as a shape on the map: [[x,z],…].
export function field(e,steps=6){
  const k=eyes[e.k]||eyes.officer,out=k.half>=Math.PI?[]:[[e.x,e.z]],n=k.half>=Math.PI?16:steps,h=Math.min(Math.PI,k.half)
  for(let i=0;i<=n;i++){const a=e.a-h+2*h*i/n;out.push([e.x-Math.sin(a)*k.range*.8,e.z-Math.cos(a)*k.range*.8])}
  return out
}
// Where officer i searches at time t: the first at the very spot of the last sighting, the others round the ring a, going
// slowly round, out to half of it at first and nearly to its edge later. close (0..1): how far the search has narrowed on goal: they
// look into every yard in the end.
export const turn=.06
export function hunt(last,i,t,wanted,a=null,close=0,goal=null){
  if(!i&&!(close>0))return {x:last.x,z:last.z}
  const c=a||{x:last.x,z:last.z,r:radius(wanted)},r=Math.min(90,c.r)*(.2+.3*((i*.618034)%1)),b=i*2.39996+t*turn
  const x=c.x+r*Math.cos(b),z=c.z+r*Math.sin(b)
  return goal&&close>0?{x:x+(goal.x-x)*close,z:z+(goal.z-z)*close}:{x,z}
}
// They comb the ring: by COMB seconds after the last sighting one who stays within it is as good as found.
export const COMB={from:25,to:80}
export const closing=t=>Math.max(0,Math.min(.92,(t-COMB.from)/(COMB.to-COMB.from)))
