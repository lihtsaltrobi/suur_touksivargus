// B2394: a kind of work for the missions (docs/missions.md, "The kinds of work"): rules alone, no drawing.
//   lights  a ship comes in the dark and follows what light it sees. The players bring whatever has headlights to the marks on the shore: one that stands still on its mark, its nose
//           along the line, is lit by itself, without a key. Each one draws the ship nearer to the line; when all stand it comes in. Too few when it is at the shoal: lost.
//           {shore:{x,z,out:[x,z] the way out to sea, a unit vector}, marks:[[along, side]…] metres from the shore point, along towards the sea, side to its right,
//            rides:[vehicles that count], n, secs: how long the ship takes to the shoal, ship:{from, off, shoal, to}: metres out; off: how far beside the line it begins}
import {gap} from './crew-job-common.js'
import {count} from './mission-foes.js'
import {row,turned} from './mind-rules.js'
import {headingOf} from './facing.js'
export const M={near:3.4,turn:.4,still:1.2,calm:700,leave:6.5,sail:15,ease:45,bow:60,round:.24,past:100} // bow: so far from `to` it begins to turn its side to the shore, round: how fast, past: how far it then sails along it
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z)
// Out to sea is v, to the right of who looks there u.
export const ofShore=(d,u,v)=>{const [a,b]=d.shore.out;return {x:d.shore.x-b*u+a*v,z:d.shore.z+a*u+b*v}}
export const aimOf=d=>headingOf(d.shore.out[0],d.shore.out[1])
export const markOf=(d,i)=>({...ofShore(d,d.marks[i][1],d.marks[i][0]),a:aimOf(d)})
export const needs=(d,players)=>Math.min(d.marks.length,count(d.n,players))
// Whether q stands as it should on mark i: 0 no, 1 on it but askew or moving, 2 right.
export function stands(d,i,q){
  if(!q.up||!d.rides.includes(q.ride)||gap(q,markOf(d,i))>M.near)return 0
  return Math.abs(q.speed||0)<M.still&&Math.abs(turned((q.a||0)-aimOf(d)))<M.turn?2:1
}
export const lights={
  faults:d=>[!(at(d.shore)&&Math.abs(Math.hypot(...d.shore.out||[])-1)<.01)&&'shore',!(d.marks?.length>=count(d.n,6)&&d.marks.every(q=>q.length===2&&q.every(Number.isFinite)))&&'marks for six',!(d.rides?.length)&&'rides',
    !(d.secs>=90&&d.secs<=600)&&'secs',!(d.ship?.from>d.ship?.shoal&&d.ship?.shoal>d.ship?.to)&&'ship'].filter(Boolean),
  // A second try: the vehicles stand where they were left, so what was lit is lit.
  begin:(d,{players,now,ease=0,kept})=>({lit:Array.from({length:needs(d,players)},(_,i)=>kept?.lit?.[i]?1:0),by:Array(needs(d,players)).fill(0),t:Array(needs(d,players)).fill(0),u:d.ship.off,v:d.ship.from,h:0,secs:d.secs+M.ease*Math.min(3,ease),half:false,w:0}),
  tick(s,d,list,now,dt,env){
    let news=false
    const n=()=>s.lit.filter(Boolean).length,was=n()
    s.lit.forEach((on,i)=>{
      if(!on){
        const q=list.find(q=>stands(d,i,q)===2)
        if(!q){s.t[i]=0;return}
        s.t[i]||=now;if(now-s.t[i]>=M.calm){s.lit[i]=1;s.by[i]=q.m;news=true}
      }else if(s.by[i]){ // still in it: driven off again, its light is gone from the line; left on foot, it stays
        const q=list.find(q=>q.m===s.by[i]);if(!q?.ride){s.by[i]=0;news=true}else if(gap(q,markOf(d,i))>M.leave){s.lit[i]=0;s.by[i]=0;s.t[i]=0;news=true}
      }else{const q=list.find(q=>d.rides.includes(q.ride)&&Math.abs(q.speed||0)<M.still&&gap(q,markOf(d,i))<M.near/2);if(q)s.by[i]=q.m} // got into it again; not who drives by
    })
    const k=n(),all=s.lit.length;if(k>was)env?.quip?.('lit'+k);if(k>was&&k===all)env?.quip?.('all',undefined,true)
    // It goes on all the time; to the side only as far as the lights draw it.
    const to=d.ship.off*(1-k/all),pull=k===all?6:2.2,side=Math.max(-pull*dt,Math.min(pull*dt,to-s.u)),fwd=(k===all?M.sail:(d.ship.from-d.ship.shoal)/s.secs)*dt
    if(k===all&&(s.w||s.v<=d.ship.to+M.bow)){ // in the light at last: it shows its whole side to those who waited, and sails on along the shore to the harbour
      const on=-Math.sign(d.ship.off)||1;s.w=Math.min(Math.PI/2,Math.max(s.w,Math.abs(s.h))+M.round*dt);s.u+=on*Math.sin(s.w)*M.sail*dt;s.v-=Math.cos(s.w)*M.sail*dt;s.h=on*s.w
      return {news:!s.past&&(s.past=true),done:s.w>=Math.PI/2&&s.u*on>=M.past}
    }
    s.w=0;s.past=false
    const told=Math.round((s.v-d.ship.shoal)/10);s.u+=side;s.v-=fwd;if(Math.round((s.v-d.ship.shoal)/10)!==told)news=true // how far it is, is counted down for all
    s.h=Math.atan2(side,fwd||1)*.7
    if(!s.half&&s.v<(d.ship.from+d.ship.shoal)/2){s.half=true;if(k<all)env?.quip?.('half',undefined,true)}
    if(k<all&&s.v<=d.ship.shoal)return {news:true,lost:d.lost||'Praam jõudis madalale enne tulesid.',keep:{lit:[...s.lit]}}
    return {news}
  },
  places:(s,d)=>s.lit.map((on,i)=>!on&&markOf(d,i)).filter(Boolean).map(({x,z})=>({x,z})),foes:()=>[],
  cast:(s,d)=>[row(0,{...ofShore(d,s.u,s.v),a:aimOf(d)+Math.PI+s.h,st:'walk'})],
  view:(s,d)=>({lit:s.lit,by:s.by,left:Math.max(0,Math.round((s.v-d.ship.shoal)/10)*10)})
}
