// B2109: two kinds of work of a mission (mission-steps.js says what a kind is), made for the waste firm's story:
//   ambush  one of them comes through the dark to a heap of cardboard: out of his sight until he is there, then out one jumps
//   tail    a car that knows where it is going, and a slow lorry behind it: near enough for long enough, and it gives up
// Pure, run by the server's engine.
import {gap,onFoot} from './crew-job-common.js'
import {headingTo} from './facing.js'
import {go,row,sees,free,turned,HALVES} from './mind-rules.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean),slack=2.5

// ---- ambush: {way:[{x,z},…] the last is at the heap, hides:[{x,z,name}], who, range?}
export const B={range:15,half:.75,walk:1.45,look:1700,digs:9000,jump:9,hide:1.9,back:5000}
export const hiding=(d,q)=>d.hides.some(o=>gap(o,q)<=B.hide)
export const ambush={
  faults:d=>some(!(d.way?.length>=2&&d.way.every(at))&&'way',!(d.hides?.length>=2&&d.hides.every(at))&&'hides',!d.who&&'who'),
  begin:(d,{now,ease=0})=>({x:d.way[0].x,z:d.way[0].z,a:headingTo(d.way[0],d.way[1]),st:'stand',k:1,dir:1,t:now+4000,sure:0,open:false,fell:0,by:0,ease}),
  act(s,d,q,o,now,env){
    if(o.do!=='jump'||s.fell||!s.open)return 'none'
    if(!onFoot(q))return 'foot'
    if(gap(q,s)>B.jump+slack)return 'far'
    s.fell=now;s.by=q.m;s.st='down';s.open=false;env?.quip?.('fall');return 'ok'
  },
  tick(s,d,list,now,dt,env){
    if(s.fell)return now-s.fell>4200?{news:true,done:true}:{}
    const e={...env,now,dt},g=e.ground||free,range=(d.range||B.range)*(1-.12*Math.min(3,s.ease)),was=s.sure,open=s.open
    if(!g.ready([d.way[0],d.way.at(-1)]))return {}
    const seen=list.filter(q=>q.up&&!q.ai&&q.near&&!hiding(d,q)&&sees(s,q,range,B.half,g)).sort((a,b)=>gap(a,s)-gap(b,s))[0]
    s.sure=seen?Math.min(1,s.sure+dt*(1.2-.8*gap(seen,s)/range)/(1+.3*s.ease)):Math.max(0,s.sure-dt*.25)
    if(s.sure>=1)return {news:true,lost:d.lost||'Ta nägi sind ja läks minema.'}
    if(was<.4&&s.sure>=.4){s.t=now+B.look;env?.quip?.('odd')}
    for(let h=0;h<HALVES;h++){
      const t=dt/HALVES;if(h===1){s.px=s.x;s.pz=s.z}
      e.now=now-(HALVES-1-h)*t*1000
      if(seen&&s.sure>.3){s.a=turned(s.a+Math.max(-t*3,Math.min(t*3,turned(headingTo(s,seen)-s.a))));s.st='look';continue}
      if(e.now<s.t){s.st=s.open?'work':'look';if(!s.open)s.a=turned(s.a+Math.sin(e.now/420)*t*1.3);continue}
      if(s.open){s.open=false;s.dir=-1;s.k=d.way.length-2;env?.quip?.('gone')} // found nothing: off, and back again
      if(go(s,d.way[s.k],B.walk,t,e,.3)<=.35){
        if(s.dir>0&&s.k===d.way.length-1){s.open=true;s.t=e.now+B.digs+2000*s.ease;s.st='work';env?.quip?.('digs')}
        else if(s.dir<0&&s.k===0){s.dir=1;s.k=1;s.t=e.now+B.back}
        else{s.k+=s.dir;s.t=e.now+B.look}
      }else s.st='walk'
    }
    return {news:open!==s.open||Math.floor(was*5)!==Math.floor(s.sure*5)}
  },
  // They hide with one, in the place nobody has taken.
  help(s,d,q,now,people){const o=[...d.hides].sort((a,b)=>Math.min(...people.map(p=>gap(p,b)))-Math.min(...people.map(p=>gap(p,a))))[0];return {to:o,near:.7}},
  places:(s,d)=>s.open||s.fell?[{x:s.x,z:s.z}]:d.hides.map(({x,z})=>({x,z,r:B.hide})),
  foes:()=>[],
  cast:s=>[row(0,s,Math.round(s.sure*10)/10)],
  view:s=>({open:s.open,sure:Math.floor(s.sure*5)/5,fell:s.fell})
}

// ---- tail: {way:[[x,z],…], from?: metres along it, who, car, color, ride, speed?, near?, secs?, boxes?:[metres along it], least?, name}
// Each box that falls off holds the one ahead up for a moment; before `least` of them have, he is quicker the nearer one comes.
export const D={speed:13,near:16,secs:6,lose:150,gone:9000,up:3.5,down:9,box:3200}
const lines=new WeakMap()
export function lineOf(way){
  let q=lines.get(way)
  if(!q){const s=[0];for(let i=1;i<way.length;i++)s.push(s[i-1]+Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]));lines.set(way,q={s,l:s.at(-1)})}
  return q
}
export function onLine(way,l,out={}){
  const {s}=lineOf(way);let i=1;while(i<s.length-1&&s[i]<l)i++
  const a=way[i-1],b=way[i],f=Math.max(0,Math.min(1,(l-s[i-1])/(s[i]-s[i-1]||1)))
  out.x=a[0]+(b[0]-a[0])*f;out.z=a[1]+(b[1]-a[1])*f;out.a=Math.atan2(a[0]-b[0],a[1]-b[1]);out.i=i;return out
}
export const tail={
  faults:d=>some(!(d.way?.length>=2&&d.way.every(q=>q.length===2&&q.every(Number.isFinite))&&lineOf(d.way).l>=300)&&'way of 300 m',!d.ride&&'ride',!d.who&&'who',!((d.speed??D.speed)<=20)&&'speed',(d.boxes||[]).some(m=>!(m>0&&m<lineOf(d.way).l))&&'boxes',(d.least||0)>(d.boxes?.length||0)&&'least'),
  begin(d,{now,ease=0,kept}){const l=Number.isFinite(kept)?Math.max(d.from||0,kept-60):d.from||0,o=onLine(d.way,l);return {l,v:0,x:o.x,z:o.z,a:o.a,st:'stand',held:0,seen:now,t0:now,off:false,till:0,hit:(d.boxes||[]).filter(m=>m<l).length,ease}},
  tick(s,d,list,now,dt,env){
    const far=(d.lose??D.lose)*(1+.2*s.ease),reach=(d.near??D.near)+2*s.ease,secs=(d.secs??D.secs),all=lineOf(d.way).l
    const men=list.filter(q=>q.up&&!q.ai&&q.near&&q.ride===d.ride),l=Math.min(...men.map(q=>gap(q,s)),1e9),was=[s.held,s.hit,s.off,s.tell]
    if(!s.off){
      s.seen=now
      if(l<60&&(men.some(q=>Math.abs(q.speed||0)>1)||l<20)||men.length&&now-s.t0>25e3){s.off=true;env?.quip?.('off')}
    }
    if(l<far||!men.length&&list.some(q=>!q.ai&&q.up&&gap(q,s)<60))s.seen=now
    if(now-s.seen>D.gone)return {news:true,lost:d.lost||'Ta kadus nurga taha.',keep:s.l}
    for(let h=0;h<HALVES;h++){
      const t=dt/HALVES,T=now-(HALVES-1-h)*t*1000;if(h===1){s.px=s.x;s.pz=s.z}
      const o=onLine(d.way,s.l),next=d.way[Math.min(d.way.length-1,o.i+1)],here=d.way[o.i],left=Math.hypot(here[0]-s.x,here[1]-s.z)
      const turn=o.i<d.way.length-1?Math.abs(turned(Math.atan2(here[0]-next[0],here[1]-next[1])-o.a)):0
      let want=s.off&&T>=s.till?(d.speed??D.speed)*(1-.08*s.ease)*(l>80?.6:l>45?.85:s.hit<(d.least||0)&&l<reach+6?1.35:1):0
      want=Math.min(want,Math.sqrt(Math.max(3.5,(turn>.35?12-6*turn:30))**2+2*D.down*.5*left),Math.sqrt(2*4*Math.max(0,all-s.l)))
      s.v=want>s.v?Math.min(want,s.v+D.up*t):Math.max(want,s.v-D.down*t);s.l=Math.min(all,s.l+s.v*t)
      onLine(d.way,s.l,s);if(s.st!=='stand'||s.v>.3)s.st=s.v>.3?'run':'stand'
      const b=d.boxes?.[s.hit];if(b!==undefined&&s.l>=b){s.hit++;s.till=T+D.box;env?.quip?.('box')}
    }
    s.held=l<=reach&&s.hit>=(d.least||0)?Math.min(secs,s.held+dt):Math.max(0,s.held-dt*.35)
    s.tell=l<1e8?Math.round(l/10):0
    return {news:Math.floor(was[0])!==Math.floor(s.held)||was[1]!==s.hit||was[2]!==s.off||was[3]!==s.tell,done:s.held>=secs}
  },
  places:s=>[{x:s.x,z:s.z}],foes:()=>[],
  cast:s=>[row(0,s)],
  view:(s,d)=>({held:Math.floor(s.held),secs:d.secs??D.secs,gap:s.tell*10,hit:s.hit,off:s.off})
}
