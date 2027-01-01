// B2394: the kinds of work of the island's story „Valetuli“ (mission-steps.js says what a kind is). Pure, run by the server's engine.
//   doubt   somebody in the back of the truck says something about what comes along the road: does one believe it? The answer counts when the
//           place is passed. Whoever lies cannot keep their hand from their nose.
//   beam    the great lamp of a lighthouse turned by hand: a ship steers by its light round the shoals, while a false light on the shore draws it in
import {gap,onFoot} from './crew-job-common.js'
import {lineOf,onLine} from './mission-firm.js'
import {row,turned} from './mind-rules.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean)

// ---- doubt: {way:[[x,z],…], to:{x,z,r}, ride, riders:[three of the folk], claims:[{m: metres along the way, side?, pool:[{who,text,ok,end,thing?,board?}]}], most, id?}
// ok: whether it is true; end: what they say when it is passed. id: what one believed last is chosen under it: 'usun' or 'ei'.
export const U={ahead:230,secs:15,aside:140,back:60,look:900}
// How far along the way q is, looked for from `from` on, and how far aside of it; null when they are nowhere near.
export function alongWay(way,q,from=0){
  const {s}=lineOf(way);let best=U.aside,l=null
  for(let i=1;i<way.length;i++){
    if(s[i]<from-U.back||s[i-1]>from+U.look)continue
    const [a,b]=way[i-1],[c,d]=way[i],u=c-a,v=d-b,f=Math.max(0,Math.min(1,((q.x-a)*u+(q.z-b)*v)/(u*u+v*v||1))),k=Math.hypot(q.x-a-u*f,q.z-b-v*f)
    if(k<best){best=k;l=s[i-1]+(s[i]-s[i-1])*f}
  }
  return l
}
export const claimOf=(d,s,k=s.k)=>d.claims[k]?.pool[s.n[k]]||null
export const placeOf=(d,k)=>onLine(d.way,d.claims[k].m,{})
const wrong=c=>!(c.pool?.length&&c.pool.every(q=>q.who&&q.text&&q.end&&typeof q.ok==='boolean'))
export const doubt={
  faults:d=>some(!(d.way?.length>=2&&d.way.every(q=>q.length===2&&q.every(Number.isFinite)))&&'way',!(at(d.to)&&d.to.r>=4)&&'to',!d.ride&&'ride',!(d.riders?.length<=3&&d.riders.length)&&'riders',!(d.most>=1)&&'most',
    !(d.claims?.length)&&'claims',d.claims?.some(wrong)&&'a claim',d.claims?.some(c=>c.pool.some(q=>!d.riders.includes(q.who)))&&'a claim of who is not there',
    d.way?.length>=2&&d.claims?.some((c,i)=>!(c.m>(d.claims[i-1]?.m??0)&&c.m<=lineOf(d.way).l))&&'claims along the way'),
  // kept: how far they had come when it was lost; the claims passed do not come back, and another set is asked from there on.
  begin:(d,{now,ease=0,kept})=>({l:kept?.l||0,k:kept?.k||0,n:d.claims.map((c,i)=>(Math.floor(now/997)+i*i+ease)%c.pool.length),open:false,votes:{},first:0,good:0,bad:0,most:d.most+ease,in:0,told:0,was:null,pick:'',start:kept?.l||0}),
  act(s,d,q,o){
    if(o.do!=='say'||o.k!==s.k||!s.open||o.i!==0&&o.i!==1||!q.near)return 'none'
    if(s.votes[q.m]===o.i)return 'none'
    s.votes[q.m]=o.i;s.first||=q.m;return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const q=list.find(q=>q.up&&q.near&&!q.ai&&q.ride===d.ride&&!q.seat),was=s.in;let news=false
    s.in=q?.m||0;news=was!==s.in
    if(q){const l=alongWay(d.way,q,s.l);if(l!==null)s.l=Math.max(s.l,l)}
    const c=d.claims[s.k]
    if(c&&q&&!s.open&&s.l>=c.m-Math.max(U.ahead,Math.abs(q.speed||0)*U.secs)&&(d.id||!(env?.rest?.()>0))){
      if(s.l>c.m-70){s.k++;return {news:true}} // they came by it in the middle of other words
      s.open=true;s.votes={};s.first=0;env?.line?.('claims:'+s.k+':'+s.n[s.k],claimOf(d,s));return {news:true}
    }
    if(s.open&&s.l>=c.m){
      const one=claimOf(d,s),all=Object.values(s.votes),yes=all.filter(v=>v===0).length,no=all.length-yes
      const say=!all.length?null:yes===no?s.votes[s.votes[q?.m]!==undefined?q.m:s.first]===0:yes>no,right=say===one.ok
      s.open=false;s.was={k:s.k,right,mute:say===null};s.pick=say?'usun':'ei'
      if(right)s.good++;else s.bad++
      env?.line?.('claims:'+s.k+':'+s.n[s.k]+':end',{who:one.who,text:one.end})
      s.k++;news=true
      if(s.bad>=s.most)return {news:true,lost:d.lost||'Sa jäid vahele.',keep:{l:s.l,k:s.k}}
    }
    return {news,done:s.k>=d.claims.length&&!!q&&gap(q,d.to)<=d.to.r,pick:d.id?s.pick||'ei':undefined}
  },
  places:(s,d)=>[{...d.to}],foes:()=>[],
  view:s=>({k:s.k,n:s.n,open:s.open,votes:s.votes,good:s.good,bad:s.bad,most:s.most,in:s.in,was:s.was,l:Math.round(s.start)})
}

// ---- beam: {lamp:{x,z,r,up: the height one must be at}, bay:{x,z}, coast:[[u,v],…], shoals:[[u,v,r],…], ships, first?: number of the first one, fire?: [[u,v],…] where the
// false light may be, gate: u, foot:{x,z,a}, shore:{x,z,a}, wind?: how hard it blows to the shore, 1 unless said}. The bay has its own measure: u metres east of `bay`, v metres out to sea (north).
// Who has the lamp says where its light falls, four or five times a second; the rest is worked out here. Two of them can part: one goes down to the shore and
// puts the fire out by hand; alone it is the keeper who runs there with her torch. way: [[u,v],…] the safe way, for its leading marks and for who tries it out.
export const L={speed:12.5,turn:.2,lag:1.3,see:330,near:26,spot:44,drift:1.15,pull:.42,fast:190,find:60,hold:1.1,out:10e3,doused:26e3,helper:17e3,run:4.2,reach:3.2,gap:7000,age:240,width:620,depth:780,start:[[-560,390],[-560,300],[-560,520],[-560,330]],keel:58}
export const toBay=(d,x,z)=>[x-d.bay.x,d.bay.z-z],fromBay=(d,u,v)=>({x:d.bay.x+u,z:d.bay.z-v})
export function coastAt(d,u){const l=d.coast;if(u<=l[0][0])return l[0][1];for(let i=1;i<l.length;i++)if(u<=l[i][0]){const [a,b]=l[i-1],[c,e]=l[i];return b+(e-b)*(u-a)/(c-a)}return l.at(-1)[1]}
// What a ship at o {u,v,h: 0 is out to sea, a quarter turn is east} steers by: 1 the light, 2 the false one, 0 neither.
export function steersBy(o,aim,fire){
  if(aim){const u=aim.u-o.u,v=aim.v-o.v,l=Math.hypot(u,v);if(l<L.see&&(l<L.near||Math.abs(turned(Math.atan2(u,v)-o.h))<1.75))return 1}
  return fire?2:0
}
// One step of dt seconds; pure, so that the page draws the way ahead by the same rule.
export function sail(o,aim,fire,dt,ease=0,wind=1){
  const by=steersBy(o,aim,fire),pull=Math.max(.1,L.pull-.09*ease);let want=o.h
  if(by===1){const u=aim.u-o.u,v=aim.v-o.v;if(Math.hypot(u,v)>L.near)want=Math.atan2(u,v)}
  if(!by)want=Math.PI/2 // nobody shows it anything: on by the compass, east
  if(fire){const f=turned(Math.atan2(fire[0]-o.u,fire[1]-o.v)-want);if(Math.abs(f)<2.6)want+=by===1?Math.max(-1,Math.min(1,f))*pull:f*.8}
  const go=Math.max(-L.turn,Math.min(L.turn,turned(want-o.h)*.9))
  o.w=(o.w||0)+(go-(o.w||0))*Math.min(1,dt/L.lag);o.h=turned(o.h+o.w*dt)
  o.u+=Math.sin(o.h)*L.speed*dt;o.v+=(Math.cos(o.h)*L.speed-L.drift*wind)*dt;o.v=Math.min(L.depth,o.v);return by
}
export const shoalsOf=(d,ease=0)=>d.shoals.map(([u,v,r])=>[u,v,r*(1-.08*Math.min(3,ease))])
export function aground(d,o,ease=0){for(const [u,v,r] of d.shoals)if(Math.hypot(o.u-u,o.v-v)<r*(1-.08*Math.min(3,ease)))return true;return o.v<coastAt(d,o.u)+L.keel}
const high=(d,q)=>gap(q,d.lamp)<=d.lamp.r+2.5&&(q.y||0)>=d.lamp.up
const fireNow=(s,d,now)=>d.fire&&now>=s.out?d.fire[s.at]:null
const pairsOk=l=>Array.isArray(l)&&l.length>0&&l.every(q=>q.length>=2&&q.every(Number.isFinite))
export const beam={
  faults:d=>some(!(at(d.lamp)&&d.lamp.r>=1&&d.lamp.up)&&'lamp',!at(d.bay)&&'bay',!at(d.foot)&&'foot',!at(d.shore)&&'shore',!pairsOk(d.coast)&&'coast',!pairsOk(d.shoals)&&'shoals',!(d.ships>=1)&&'ships',!(d.gate>0)&&'gate',!pairsOk(d.way)&&'way',d.fire&&!(pairsOk(d.fire)&&d.fire.length>=3)&&'three places for the fire',
    pairsOk(d.coast)&&pairsOk(d.shoals)&&L.start.some(([u,v])=>aground(d,{u,v}))&&'a ship begins aground'),
  // kept: how many ships are through, and who held the lamp when one was lost: it stays in their hands.
  begin:(d,{now,ease=0,kept:{n=0,by=0}={}})=>({by,aim:{u:-420,v:430},n,ship:null,t:by?now+2500:0,ease,at:d.fire?n%d.fire.length:0,out:0,found:0,why:'',help:{u:d.shore.x-d.bay.x,v:d.bay.z-d.shore.z},told:0,src:0,go:[],shown:0,lit:now}),
  act(s,d,q,o,now,env){
    if(o.do==='aim'){ // not an answer to anybody: the others see it with the ships
      if(s.by!==q.m||!Number.isFinite(o.i)||!Number.isFinite(o.k))return 'none'
      const u=Math.max(-L.width,Math.min(L.width,o.i)),v=Math.max(-60,Math.min(L.depth,o.k)),dt=Math.min(1,Math.max(.05,(now-s.lit)/1000)),l=Math.hypot(u-s.aim.u,v-s.aim.v),f=Math.min(1,L.fast*dt/(l||1))
      s.lit=now;s.aim={u:s.aim.u+(u-s.aim.u)*f,v:s.aim.v+(v-s.aim.v)*f};return 'none'
    }
    if(o.do==='let'){if(s.by!==q.m)return 'none';s.by=0;return 'ok'}
    if(o.do==='douse'){
      const f=fireNow(s,d,now);if(!f)return 'none'
      if(gap(q,fromBay(d,f[0],f[1]))>L.reach+2.5)return 'far'
      move(s,d,now,L.doused);env?.quip?.('doused',undefined,true);return 'ok'
    }
    if(s.by===q.m)return 'none'
    if(!onFoot(q))return 'foot'
    if(o.do==='take'){if(s.by)return 'taken';if(!high(d,q))return 'far';s.by=q.m;s.lit=now;if(!s.t)s.t=now+2500;return 'ok'}
    if(o.do==='down'||o.do==='up'){ // from the tower to the shore and back: only when there are two of them to part
      if(o.do==='down'&&(!s.two||!d.fire))return 'none'
      if(o.do==='down'?gap(q,d.foot)>30:gap(q,d.shore)>700)return 'far'
      if(!s.go.some(b=>b.m===q.m))s.go.push({m:q.m,to:o.do==='down'?d.shore:d.foot});return 'ok'
    }
    return 'none'
  },
  tick(s,d,list,now,dt,env){
    const men=list.filter(q=>!q.ai&&(q.near||gap(q,d.shore)<700)),holder=list.find(q=>q.m===s.by);let news=false
    const two=men.length>1;if(two!==!!s.two){s.two=two;news=true}
    if(s.by&&(!holder?.up||!onFoot(holder)||!high(d,holder))){s.by=0;news=true}
    const bring=s.go.splice(0),aim=s.by?s.aim:null,all=d.ships
    let fire=fireNow(s,d,now)
    // The light on the false one: whoever carries it is seen and runs.
    if(fire&&aim&&Math.hypot(aim.u-fire[0],aim.v-fire[1])<L.find){s.found+=dt;if(s.found>=L.hold){move(s,d,now,L.out+2500*s.ease);env?.quip?.('seen');fire=null;news=true}}else s.found=Math.max(0,s.found-dt*2)
    // The keeper on the shore, when nobody else is there.
    const ashore=men.some(q=>gap(q,d.shore)<700)
    s.away=ashore
    if(d.fire&&!ashore){
      const [u,v]=d.fire[s.at],l=Math.hypot(u-s.help.u,v-s.help.v),k=Math.min(l,L.run*dt)
      if(l>2){s.help.u+=(u-s.help.u)/l*k;s.help.v+=(v-s.help.v)/l*k}
      else if(fire){move(s,d,now,L.helper);env?.quip?.('helper');fire=null;news=true}
    }
    if(!s.ship){
      if(s.n>=all)return {news,bring,done:now>=s.t}
      if(s.t&&now>=s.t){const [u,v]=L.start[((d.first||0)+s.n)%L.start.length];s.ship={u,v,h:Math.PI/2,w:0};env?.quip?.('comes');news=true}
      return {news,bring}
    }
    const o=s.ship,was=s.src;o.t=(o.t||0)+dt
    if(o.t>L.age)return {news:true,bring,lost:'Laev tiirutas kaua ja sõitis tagasi. Näita talle üks tee.',keep:{n:s.n,by:s.by}}
    s.src=sail(o,aim,fire,dt,s.ease,d.wind)
    if(s.src!==was){
      news=true
      if(s.src===1&&!s.shown){s.shown=1;env?.quip?.('takes')}
      if(s.src===2&&now>s.told){s.told=now+11e3;env?.quip?.(fire[0]<o.u-60?'left':fire[0]>o.u+60?'right':'pulls',undefined,true)}
    }
    if(aground(d,o,s.ease))return {news:true,bring,lost:d.lost||'Laev jooksis madalale.',keep:{n:s.n,by:s.by}}
    if(o.u>=d.gate){s.n++;s.ship=null;s.src=0;s.t=now+(s.n>=all?3500:L.gap);env?.quip?.('through');return {news:true,bring}}
    return {news,bring}
  },
  left(s,d,q){if(s.by!==q.m)return false;s.by=0;return true},
  // The lamp until somebody has it; for who is on the shore, the fire.
  places:(s,d)=>[...s.by?[]:[{x:d.lamp.x,z:d.lamp.z}],...s.by||s.away?[d.fire&&s.away?fromBay(d,...d.fire[s.at]):{x:d.lamp.x,z:d.lamp.z}]:[]],
  foes:()=>[],
  cast(s,d){
    const of=(u,v,st,a=0)=>({...fromBay(d,u,v),a,st}),out=[]
    if(s.ship)out.push(row(0,of(s.ship.u,s.ship.v,'walk',-s.ship.h),s.src))
    if(s.by)out.push(row(1,of(s.aim.u,s.aim.v,'walk')))
    if(d.fire&&!s.away)out.push(row(2,of(s.help.u,s.help.v,'run')))
    return out
  },
  view:s=>({by:s.by,n:s.n,ship:!!s.ship,src:s.src,at:s.at,out:s.out,two:!!s.two,away:!!s.away,ease:s.ease,wait:s.t})
}
// The fire goes out for ms and is lit again somewhere else.
function move(s,d,now,ms){s.found=0;s.was=s.at;s.at=(s.at+1+(s.n+Math.floor(now/1000))%(d.fire.length-1))%d.fire.length;s.out=now+ms}
// Where a good hand would put the light: the heading whose course, by the rule above, keeps nearest to the safe way for a quarter of a minute.
export function lead(d,ship,fire,ease=0){
  let best=null,least=Infinity
  for(let a=-1.4;a<1.45;a+=.2){
    const h=ship.h+a,x=Math.sin(h)*120,y=Math.cos(h)*120,o={...ship},aim={};let cost=Math.abs(a)*3
    for(let t=0;t<14;t+=.5){aim.u=o.u+x;aim.v=o.v+y;sail(o,aim,fire,.5,ease,d.wind);cost+=Math.abs(o.v-coastAt({coast:d.way},o.u))/14;if(aground(d,o,ease)){cost+=500-t*20;break}}
    if(cost<least){least=cost;best={u:ship.u+x,v:ship.v+y}}
  }
  return best
}
