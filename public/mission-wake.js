// B2394: a kind of work for the missions (docs/missions.md, "The kinds of work"): rules alone, no drawing.
//   wake    a boat that flees is caught up with at sea and kept company: who stays close beside it long enough wins one of `holds`; then it throws its load over the side and shoots off.
//           What floats there and the stones stop a boat for a moment. After the last its engine gives up. Far ahead it slows down, so that nobody loses it.
//           As `salvage` (mission-sea.js), whose sea, stones and lent boats it has: shore, coast, boats, foot, home, stones; and course:[[u,v],…] the round it goes, things:[name of
//           what it throws after the first hold, after the second …], holds, secs, name, lost
import {row} from './mind-rules.js'
import {toSea,ofSea,edgeAt,roundStones} from './mission-sea.js'
export const K={run:14,far:11,calm:7.5,fast:20,near:9,stay:4800,burst:4600,turn:1.25,drop:620,junk:5,hit:2.7,bump:2400,keep:45e3}
const pairs=(l,n)=>Array.isArray(l)&&l.length>=n&&l.every(q=>q.length>=2&&q.every(Number.isFinite)),turned=a=>Math.atan2(Math.sin(a),Math.cos(a))
// How far a boat `o` (4.6 m long) has to give way so that it does not lie in the hull of `q` (7.4 m): both are long and narrow, with round ends.
const HIS=2.5,OWN=1.25,GAP=2.4
export function apart(o,q){
  const s=Math.sin(q.a),c=Math.cos(q.a),x=o.x-q.x,z=o.z-q.z,off=(u,w)=>{const t=Math.max(-HIS,Math.min(HIS,u*s+w*c));return [u-s*t,w-c*t]}
  const clear=(u,w)=>[-OWN,0,OWN].every(k=>Math.hypot(...off(u-Math.sin(o.a)*k,w-Math.cos(o.a)*k))>=GAP)
  if(clear(x,z))return [0,0]
  let [u,w]=off(x,z);const l=Math.hypot(u,w);[u,w]=l>.01?[u/l,w/l]:[c,-s] // straight away from his keel, as far as it takes
  let n=.1;while(n<5&&!clear(x+u*n,z+w*n))n+=.1
  return [u*n,w*n]
}
export const wake={
  faults(d){
    const o=d.shore?.out;if(!(Math.abs(Math.hypot(...o||[0])-1)<.02&&pairs(d.coast,2)&&pairs(d.stones,1)))return ['shore']
    return [!pairs(d.course,4)&&'course',d.course?.some(([u,v])=>v<edgeAt(d,u)+25||d.stones.some(([x,y,r])=>Math.hypot(u-x,v-y)<r+8))&&'course on a stone or the shore',!(d.holds>=1&&d.holds<=5)&&'holds',!(d.things?.length>=d.holds-1)&&'things',!(d.secs>=90&&d.secs<=600)&&'secs',!(d.boats?.length>=6)&&'six boats',!Number.isFinite(d.foot?.x)&&'foot',!Number.isFinite(d.home?.x)&&'home'].filter(Boolean)
  },
  begin:(d,{now,ease=0,kept})=>({ease,f:{u:d.course[0][0],v:d.course[0][1],h:0,i:1,sp:0},n:Math.min(kept?.n||0,d.holds-1),grip:0,burst:0,throw:0,left:0,junk:[],id:0,hit:{},until:now+(d.secs+40*Math.min(3,ease))*1000,out:false}),
  tick(s,d,list,now,dt,env){
    const f=s.f,men=list.filter(q=>!q.ai&&q.up&&q.boat).map(q=>{const [u,v]=toSea(d,q.x,q.z);return {q,u,v}});let news=false,near=1e9
    for(const m of men){
      near=Math.min(near,Math.hypot(m.u-f.u,m.v-f.v))
      if(now<(s.hit[m.q.m]||0))continue
      const i=s.junk.findIndex(j=>Math.hypot(j[1]-m.u,j[2]-m.v)<K.hit),on=i>=0||d.stones.some(([x,y,r])=>Math.hypot(m.u-x,m.v-y)<r+2)
      if(on){if(i>=0)s.junk.splice(i,1);s.hit[m.q.m]=now+K.bump;env?.quip?.(i>=0?'bump':'stone');news=true}
    }
    // Round its course; the stones are left on one side.
    const to=d.course[s.f.i%d.course.length];if(Math.hypot(to[0]-f.u,to[1]-f.v)<14)f.i=(f.i+1)%d.course.length
    const [a,b]=roundStones([f.u,f.v],to,d.stones,5),want=Math.atan2(a-f.u,b-f.v),e=turned(want-f.h),free=now<s.burst
    if(!f.sp&&!men.length){ // it waits with its engine on until somebody is at sea
      f.h=want;s.until+=dt*1000;return {news}
    }
    f.h+=Math.max(-K.turn*dt,Math.min(K.turn*dt,e))
    const top=free?K.fast:(near>90?K.calm:near>40?K.far:K.run)/(1+.07*s.ease);f.sp+=Math.max(-7*dt,Math.min(6*dt,top*(Math.abs(e)>.9?.75:1)-f.sp))
    f.u+=Math.sin(f.h)*f.sp*dt;f.v+=Math.cos(f.h)*f.sp*dt
    if(s.left>0&&now>=s.throw){s.throw=now+K.drop;s.left--;s.junk.push([++s.id,f.u-Math.sin(f.h)*4,f.v-Math.cos(f.h)*4,Math.min(s.n,d.things.length)-1,now]);news=true}
    if(s.junk.length&&now-s.junk[0][4]>K.keep){s.junk.shift();news=true}
    const was=s.grip;s.grip=free?0:Math.max(0,Math.min(1,s.grip+(near<K.near?dt*1000/(K.stay*(1-.1*Math.min(3,s.ease))):-dt*.18)))
    if(was===0&&s.grip>0)news=true
    if(s.grip>=1){
      s.grip=0;s.n++;news=true;env?.quip?.('hold'+s.n,undefined,true)
      if(s.n>=d.holds){s.out=true;return {news:true,done:true,bring:list.filter(q=>!q.ai&&q.boat).map(q=>({m:q.m,to:{...d.foot,x:d.foot.x+((q.m-1)%3-1)*1.4,z:d.foot.z+(q.m>3?1.6:0)}}))}}
      s.burst=now+K.burst;s.left=K.junk;s.throw=now+300
    }
    if(now>=s.until)return {news:true,lost:d.lost||'Paat kadus silmist.',keep:{n:s.n}} // what was won stays won
    return {news}
  },
  places:(s,d)=>[ofSea(d,s.f.u,s.f.v)],foes:()=>[],
  cast(s,d){const q=ofSea(d,s.f.u,s.f.v),n=ofSea(d,s.f.u+Math.sin(s.f.h),s.f.v+Math.cos(s.f.h));return [row(0,{...q,a:Math.atan2(q.x-n.x,q.z-n.z),st:s.out?'look':s.f.sp>1?'run':'stand'})]},
  view:s=>({n:s.n,grip:Math.round(s.grip*20)/20,junk:s.junk.map(j=>[j[0],Math.round(j[1]*10)/10,Math.round(j[2]*10)/10,j[3]]),until:s.until,hit:s.hit})
}
