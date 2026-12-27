// B1391: the timetable of Balti jaam. Five platform tracks, each with a train of its own every cycle: it runs in from
// Lilleküla, stands at the platform and runs out again on the other main line. Everything follows from the server
// clock alone, so every player sees the same train in the same place. No drawing here; trains.js does that.
import {tracks,crossings} from './trains-data.js'
import {cycle,dwell,phase,order,held,first} from './trains-slots.js'
export {crossings,cycle,dwell,order}

// B1875: the third track, by the platform you arrive on, is the Vikerrong trains' own (server/trains.json). The two kinds
// share the points and the main lines, so these times were searched for (tools/train-slots.mjs) with theirs: no two trains
// meet (tests/trains.test.mjs, tests/train-clash.test.mjs), and all of it comes round every hour.
export const ownTrack=2,headway=cycle/order.length
// Whether the change from train n of a track (its place i in the order) to the next one is left out for a Vikerrong.
const hourly=3600/cycle,stays=(i,n)=>held[i].includes((n%hourly+hourly)%hourly)
export const halt=4.5 // metres from the rail end to the nose of a standing train
export const kinds={
  // Car lengths in metres over the gangways, cab cars at both ends. middle: the cars between them.
  // doors: how far from the car's middle, towards the cab +.
  skoda:{name:'Škoda',cars:[26.4,26.4,26.4],doors:[-6.2,5.4],high:4.25},
  flirt:{name:'Punane',cars:[19.6,17.6,17.6,19.6],doors:[-4.3,4.3],high:4.2},
  short:{name:'Diisel',cars:[19.6,17.6,19.6],doors:[-4.3,4.3],high:4.2}
}
for(const k of Object.values(kinds))k.length=k.cars.reduce((n,l)=>n+l,0)
// Half of the trains are the new Škoda ones, and a platform does not see the same kind twice in a row.
export const kindAt=(track,n)=>((first[order.indexOf(track)]+n)%2+2)%2?((order.indexOf(track)>>1)+n>>1)%2?'short':'flirt':'skoda'

const lines=tracks.map(t=>Object.fromEntries(Object.entries(t).map(([way,flat])=>{
  const at=[0];for(let i=2;i<flat.length;i+=2)at.push(at.at(-1)+Math.hypot(flat[i]-flat[i-2],flat[i+1]-flat[i-1]))
  return [way,{flat,at,length:at.at(-1)}]
})))
export const reach=Math.min(...lines.flatMap(l=>[l.in.length,l.out.length]))
// The point d metres from the buffer.
export function along(line,d){place(line,d);return [spot[0],spot[1]]}
// B1730: the same into spot, for closed(), which asks some hundreds of points a frame.
const spot=new Float64Array(2)
function place({flat,at},d){
  let a=1,b=at.length-1
  while(a<b){const m=a+b>>1;if(at[m]<d)a=m+1;else b=m}
  const f=(d-at[a-1])/(at[a]-at[a-1]),i=a*2
  spot[0]=flat[i-2]+f*(flat[i]-flat[i-2]);spot[1]=flat[i-1]+f*(flat[i+1]-flat[i-1])
}
// How far out the nose nearest the buffer is, t seconds after leaving: away from the platform with a calm push, slowly
// over the points and faster on the open line. An arrival is the same run backwards.
const push=.55,slow=11,points=430,fast=22,step=.25
const run=[halt]
for(let v=0;run.at(-1)<reach+20;){
  v=Math.min(run.at(-1)<points?slow:fast,v+push*step)
  run.push(run.at(-1)+v*step)
}
export const running=(run.length-1)*step
export const out=t=>{
  const i=Math.max(0,Math.min(running,t))/step,k=Math.min(run.length-2,Math.floor(i))
  return run[k]+(i-k)*(run[k+1]-run[k])
}
// Every train on the line at this time: its track, way, the place of its inner nose and its speed.
export function trains(time){
  const list=[]
  for(const [i,track] of order.entries()){
    const base=time-phase-i*headway
    // n counts the trains of this platform; one may still run out while the next comes in.
    let n=Math.floor((base-dwell-running)/cycle);while(stays(i,n-1))n--
    for(let next;n<=Math.ceil((base+running)/cycle);n=next){
      next=n+1;while(stays(i,next-1))next++ // B1875: it stands for the ones left out too
      const t=base-n*cycle,stay=(next-1-n)*cycle+dwell // seconds since this train came to a stand, and how long it stands
      if(t<-running||t>stay+running)continue
      const kind=kindAt(track,n),way=t<stay/2?'in':'out',gone=t<0?-t:t-stay,d=gone>0?out(gone):halt
      const length=kinds[kind].length
      if(d+length>reach)continue
      const speed=gone>0?(out(gone+.5)-out(Math.max(0,gone-.5)))/Math.min(1,gone+.5):0
      list.push({id:track+':'+n,track,n,kind,way,d,length,speed,standing:gone<=0,since:t,leaves:stay-t})
    }
  }
  return list
}
// B1982: whether all of a train is over `reach` metres from x, z, without working out its cars: no point of it is further from
// both its ends than half its length.
export function away({track,way,d,length},x,z,reach){
  const line=lines[track][way],far=reach+length/2
  place(line,d);if(Math.hypot(spot[0]-x,spot[1]-z)<=far)return false
  place(line,Math.min(line.length,d+length));return Math.hypot(spot[0]-x,spot[1]-z)>far
}
// The cars of a train from the buffer outwards: middle, heading of their long axis and length. Each stands on its
// two bogies, so it turns gradually through a bend.
export function cars({track,way,d,kind}){
  const line=lines[track][way];let from=d
  return kinds[kind].cars.map((length,i,all)=>{
    const m=from+length/2,[x,z]=along(line,m-length*.34),[u,v]=along(line,m+length*.34);from+=length
    // x along the car points out of the station; the cab of the last one looks that way, of the first one back.
    return {x:(x+u)/2,z:(z+v)/2,a:Math.atan2(z-v,u-x),length,ends:[[x,z],[u,v]],cab:i===0?-1:i===all.length-1?1:0}
  })
}
// Crossings a train is on or about to reach: cars wait there.
export function closed(list,warn=7){
  return crossings.filter(([x,z])=>list.some(t=>{
    if(!t.speed)return false
    const line=lines[t.track][t.way],ahead=t.speed*warn
    const from=t.d-(t.way==='in'?ahead:0),to=t.d+t.length+(t.way==='out'?ahead:0)
    for(let d=Math.max(0,from);d<=Math.min(line.length,to);d+=6){
      place(line,d);const u=spot[0]-x,v=spot[1]-z
      if(Math.abs(u)<7&&Math.abs(v)<7&&Math.hypot(u,v)<7)return true
    }
    return false
  }))
}
