// B2014: the kinds of work that act I „Vale tõuks“ brought (public/missions/oovahetus.js and on), usable in any mission.
// What a kind is: mission-steps.js. Pure, run by the server's engine. Besides the usual answers a tick here may say
// {lost: 'words'}: the step begins again. s.ease (how often the step was lost before) makes it a little milder each time.
//   swap    the scooter with the right number among those that look like it gets a new battery
//   blink   scooters that begin to blink one after another are hushed before the neighbour has had enough
//   stray   a scooter that rides off by itself along a loop of streets, cornered or run flat
//   haul    the van driven gently to a place
//   hide    a scooter taken past neighbours from one bad hiding place to the next
//   answer  questions at the door, one wrong answer too many and they look inside
// `quips` of a part {key: [{who, text}]}: what the characters say when that happens (env.quip(key) of server/mission.mjs).
import {gap,onFoot} from './crew-job-common.js'
import {headingTo,headingOf} from './facing.js'
import {go,apart,sees,row,free,turned,HALVES} from './mind-rules.js'
import {count} from './mission-foes.js'
import {lineMs} from './scene-rules.js' // B2109
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean),slack=2.5
const enough=(list,n)=>!Array.isArray(list)||!list.every(at)?'places':list.length<count(n,6)?'places for six: '+list.length+' of '+count(n,6):''
const r1=n=>Math.round(n*10)/10
const nearest=(list,q)=>{let best=-1,l=Infinity;list.forEach((o,i)=>{if(o&&gap(o,q)<l){l=gap(o,q);best=i}});return best}
export const LED=.66 // of one's pace while a scooter is pushed past neighbours
export const SCOOTER=90 // its row among the opponents' (cast), where it goes by itself

// ---- swap: {items:[{x,z,a,no}], want:[no,…], n, from:{x,z}, secs, most, name}
export const swap={
  faults:d=>some(enough(d.items,d.n),!at(d.from)&&'from',!(d.want?.length>=count(d.n,6)&&d.want.every(no=>d.items?.filter(o=>o.no===no).length===1))&&'want for six, each there once',!(d.most>=2)&&'most'),
  begin:(d,{players,ease=0})=>({done:Array(count(d.n,players)).fill(false),held:[],by:{},al:{},bad:0,most:d.most+ease*2}),
  act(s,d,q,o,now,env){
    if(!onFoot(q))return 'foot'
    if(o.do==='take'){
      if(s.held.includes(q.m))return 'none'
      if(gap(q,d.from)>3+slack)return 'far'
      s.held.push(q.m);return 'ok'
    }
    const t=Number.isInteger(o.i)?d.items[o.i]:null
    if(o.do!=='swap'||!t||s.by[q.m]||s.al[o.i]>now)return 'none'
    if(gap(q,t)>2.4+slack)return 'far'
    if(!s.held.includes(q.m))return 'empty'
    const k=d.want.indexOf(t.no)
    if(k>=0&&k<s.done.length){
      if(s.done[k]||Object.values(s.by).some(b=>b.i===o.i))return 'taken'
      s.by[q.m]={i:o.i,at:now}
    }else{s.bad++;s.al[o.i]=now+4500;env?.quip?.('wrong')}
    return 'ok'
  },
  tick(s,d,list,now,dt,env){
    if(s.bad>=s.most)return {news:true,lost:d.lost||'Terve tänav on ärkvel.'}
    let news=false
    for(const m in s.by){
      const b=s.by[m],q=list.find(q=>q.m===+m)
      if(!q?.up||!onFoot(q)||gap(q,d.items[b.i])>2.4+slack){delete s.by[m];news=true}
      else if(now-b.at>=d.secs*1000){
        delete s.by[m];s.held=s.held.filter(h=>h!==+m);s.done[d.want.indexOf(d.items[b.i].no)]=true;news=true
        if(!s.done.every(Boolean))env?.quip?.('right')
      }
    }
    for(const i in s.al)if(s.al[i]<=now){delete s.al[i];news=true}
    return {news,done:s.done.every(Boolean)}
  },
  left(s,d,q){const had=s.held.includes(q.m)||!!s.by[q.m];s.held=s.held.filter(m=>m!==q.m);delete s.by[q.m];return had},
  places:(s,d)=>[{x:d.from.x,z:d.from.z}],
  view:s=>({done:s.done,held:s.held,by:s.by,al:s.al,bad:s.bad,most:s.most})
}

// ---- blink: {spots:[{x,z,a}], n, secs, wait?: seconds before the first}
export const K={first:2500,last:1250,calm:3500,up:.05,down:.05,reach:2.2}
export const blink={
  faults:d=>some(enough(d.spots,d.n),!(d.secs>=10&&d.secs<=120)&&'secs'),
  begin:(d,{players,now,ease=0})=>({on:Array(count(d.n,players)).fill(0),rest:Array(count(d.n,players)).fill(0),mood:0,t0:now+(d.wait||0)*1000,next:now+((d.wait||0)+2)*1000,k:0,players,ease,hushed:0,told:0}),
  act(s,d,q,o,now){
    if(o.do!=='hush'||!Number.isInteger(o.i)||!s.on[o.i])return 'none'
    if(!onFoot(q))return 'foot'
    if(gap(q,d.spots[o.i])>K.reach+slack)return 'far'
    s.on[o.i]=0;s.rest[o.i]=now+K.calm;s.hushed++;return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const part=Math.max(0,Math.min(1,(now-s.t0)/(d.secs*1000))),n=s.on.length;let news=false
    if(part>=1)return {news:true,done:true}
    if(now>=s.next){
      s.next=now+(K.first+(K.last-K.first)*part)*(1+.25*s.ease)/(1+.35*(s.players-1))
      for(let t=0;t<n;t++){const i=(s.k++*3+(s.k>>2))%n;if(!s.on[i]&&s.rest[i]<=now){s.on[i]=now;news=true;break}}
    }
    const c=s.on.filter(Boolean).length,was=s.mood
    s.mood=Math.max(0,Math.min(1,s.mood+dt*(c>2?K.up*(c-2)/(1+.4*s.ease):-K.down)))
    if(s.mood>=1)return {news:true,lost:d.lost||'Naabri kannatus katkes.'}
    if(was<.45&&s.mood>=.45&&s.told<1){s.told=1;env?.quip?.('bad')}
    if(was<.75&&s.mood>=.75&&s.told<2){s.told=2;env?.quip?.('worse')}
    if(s.hushed&&s.hushed%9===0&&s.praise!==s.hushed){s.praise=s.hushed;env?.quip?.('good')}
    return {news:news||Math.floor(was*10)!==Math.floor(s.mood*10)}
  },
  help(s,d,q,now,people){ // the one furthest from the players, and not at once
    let best=-1,l=-1;s.on.forEach((t,i)=>{if(t&&now-t>1500){const m=Math.min(...people.map(o=>gap(o,d.spots[i])));if(m>l){l=m;best=i}}})
    return best<0?null:{to:d.spots[best],near:1.3,every:2600,act:{do:'hush',i:best}}
  },
  places:(s,d)=>s.on.map((t,i)=>t&&{x:d.spots[i].x,z:d.spots[i].z}).filter(Boolean),
  view:(s,d)=>({on:s.on,mood:Math.floor(s.mood*10)/10,end:s.t0+d.secs*1000})
}

// ---- stray: {way:[{x,z},…] a loop, from: metres along it where it stands, tire: metres it can run, to?: {x,z,r} where it is brought then}
export const Y={shy:12,easy:20,run:7.6,slow:4.6,block:7,back:9,turn:1500,reach:2.4,far:80,lose:14e3}
const loops=new WeakMap()
export function loopOf(way){
  let q=loops.get(way)
  if(!q){let l=0;const s=way.map((o,i)=>{const was=l;l+=gap(o,way[(i+1)%way.length]);return was});loops.set(way,q={s,l})}
  return q
}
export function onLoop(way,l,out={}){
  const q=loopOf(way);l=((l%q.l)+q.l)%q.l
  let i=q.s.length-1;while(q.s[i]>l)i--
  const a=way[i],b=way[(i+1)%way.length],f=(l-q.s[i])/(gap(a,b)||1)
  out.x=a.x+(b.x-a.x)*f;out.z=a.z+(b.z-a.z)*f;out.a=headingTo(a,b);return out
}
// Where on the loop q is nearest to it: {l, off}.
export function toLoop(way,q){
  const o=loopOf(way);let best={l:0,off:Infinity}
  way.forEach((a,i)=>{
    const b=way[(i+1)%way.length],u=b.x-a.x,v=b.z-a.z,m=Math.hypot(u,v)||1,f=Math.max(0,Math.min(1,((q.x-a.x)*u+(q.z-a.z)*v)/(m*m))),off=Math.hypot(q.x-a.x-f*u,q.z-a.z-f*v)
    if(off<best.off)best={l:o.s[i]+f*m,off}
  })
  return best
}
export const stray={
  faults:d=>some(!(d.way?.length>=3&&d.way.every(at)&&loopOf(d.way).l>=120)&&'way of 120 m',!(d.tire>=60&&d.tire<=800)&&'tire',d.to&&!(at(d.to)&&d.to.r>=2)&&'to'),
  begin(d,{now,ease=0}){const o=onLoop(d.way,d.from||0);return {l:d.from||0,dir:1,v:0,left:d.tire*Math.max(.5,1-.2*ease),mode:'rest',x:o.x,z:o.z,a:o.a,turned:0,seen:now,by:0,say:0}},
  act(s,d,q,o,now){
    if(o.do!=='grab')return 'none'
    if(!onFoot(q))return 'foot'
    if(gap(q,s)>Y.reach+slack)return 'far'
    if(s.mode==='go'&&s.v>1)return 'slip'
    if(s.by)return 'taken'
    s.by=q.m;s.v=0;return 'ok'
  },
  tick(s,d,list,now,dt,env){
    if(s.by){ // led by the handlebar
      const q=list.find(q=>q.m===s.by),away=!q?.up||!onFoot(q)||!q.near
      if(!d.to)return {news:true,done:true}
      if(away){s.by=0;s.left=0;s.mode='flat';return {news:true}}
      s.px=s.x;s.pz=s.z;s.x=q.x;s.z=q.z;s.seen=now
      if(!s.say)s.say=now+1500;else if(now>=s.say&&(s.led||0)<(d.quips?.led?.length||0)){s.say=now+7000;s.led=(s.led||0)+1;env?.quip?.('led')}
      return {done:gap(s,d.to)<=d.to.r}
    }
    const all=list.filter(q=>q.up&&q.near),L=loopOf(d.way).l,was=s.mode
    const on=all.map(q=>({...toLoop(d.way,q),d:gap(q,s)})).filter(q=>q.off<9)
    for(let h=0;h<HALVES;h++){
      const t=dt/HALVES;if(h===0){}
      const nigh=Math.min(...all.map(q=>gap(q,s)),1e9),ahead=dir=>Math.min(...on.map(q=>(((q.l-s.l)*dir)%L+L)%L),1e9)
      if(s.left<=0)s.mode='flat'
      else if(s.mode==='rest'&&nigh<Y.shy){s.mode='go';s.dir=ahead(1)<ahead(-1)?-1:1;env?.quip?.('off')}
      else if(s.mode!=='rest'&&nigh>Y.easy)s.mode='rest'
      if(s.mode==='go'||s.mode==='stuck'){
        const a=ahead(s.dir),b=ahead(-s.dir)
        if(a<Y.block){if(b>Y.back){if(now-s.turned>Y.turn){s.dir=-s.dir;s.turned=now;s.mode='go'}else s.mode='stuck'}else s.mode='stuck'}else s.mode='go'
      }
      const want=s.mode==='go'?s.left<d.tire*.3?Y.slow:Y.run:0
      s.v+=Math.max(-14*t,Math.min(6*t,want-s.v));s.l+=s.dir*s.v*t;s.left-=s.v*t
      const o=onLoop(d.way,s.l);s.x=o.x;s.z=o.z;if(s.v>.3)s.a=turned(o.a+(s.dir<0?Math.PI:0))
      if(h===0){s.px=s.x;s.pz=s.z}
    }
    if(was!==s.mode&&s.mode==='stuck')env?.quip?.('stuck')
    if(was!==s.mode&&s.mode==='flat')env?.quip?.('flat')
    if(all.some(q=>!q.ai&&gap(q,s)<Y.far)||!list.some(q=>!q.ai))s.seen=now
    if(now-s.seen>Y.lose)return {news:true,lost:d.lost||'Kadus nurga taha.'}
    return {news:was!==s.mode||Math.ceil(s.left/d.tire*10)!==s.told&&(s.told=Math.ceil(s.left/d.tire*10),true)}
  },
  // A companion runs round to meet it.
  help(s,d,q){if(s.by)return null;const o=gap(q,s)<9?s:onLoop(d.way,s.l+s.dir*(s.mode==='go'?26:14));return {to:{x:o.x,z:o.z},near:gap(q,s)<9?2:1}},
  left(s,d,q){if(s.by!==q.m)return false;s.by=0;s.left=0;s.mode='flat';return true},
  places:(s,d)=>s.by?[{...d.to}]:[{x:s.x,z:s.z}],
  cast:s=>s.by?[]:[row(SCOOTER,{...s,st:s.mode==='go'?'run':'stand'})],
  view:(s,d)=>({by:s.by,mode:s.mode,left:Math.max(0,Math.ceil(s.left/d.tire*10)*10)})
}

// ---- haul: {to:{x,z,r}, ride, most}: driven there; hard braking and bumps count.
export const H={drop:5.5,calm:2600}
export const haul={
  faults:d=>some(!(at(d.to)&&d.to.r>=4)&&'to',!d.ride&&'ride',!(d.most>=2)&&'most'),
  begin:(d,{ease=0})=>({bad:0,most:d.most+2*ease,v:[0,0],cool:0,in:0}),
  tick(s,d,list,now,dt,env){
    const q=list.find(q=>q.up&&q.near&&!q.ai&&q.ride===d.ride),v=Math.abs(q?.speed||0),was=s.in;let news=false
    s.in=q?.m||0
    if(!q||was!==s.in)s.v=[v,v]
    else{
      if(s.v[0]-v>H.drop&&now>s.cool){s.cool=now+H.calm;s.bad++;news=true;if(s.bad<s.most)env?.quip?.('bump')}
      s.v=[s.v[1],v]
    }
    if(s.bad>=s.most)return {news:true,lost:d.lost||'Koorem kukkus maha.'}
    return {news:news||was!==s.in,done:!!q&&gap(q,d.to)<=d.to.r&&v<9}
  },
  places:(s,d)=>[{...d.to}],view:s=>({bad:s.bad,most:s.most,in:s.in})
}

// ---- hide: {from:{x,z}, spots:[{x,z,name,thing}], to:{x,z,r}, guards:[{way, who: of the folk}], n, range?}
export const Q={range:13,half:.8,walk:1.35,after:4.4,give:2200,search:5000,look:2200,rest:1700,chat:8500,shy:20e3,reach:2.4,spot:2.6,bored:13,blinkSeen:11,grab:1.8}
export const hide={
  faults:d=>some(!at(d.from)&&'from',!(at(d.to)&&d.to.r>=3)&&'to',!(d.spots?.length>=2&&d.spots.every(at))&&'spots',!(d.guards?.length>=count(d.n,6)&&d.guards.every(g=>g.way?.length&&g.way.every(at)))&&'guards for six'),
  danger:()=>[],
  // home: indoors still, nobody sees it. kept: the hiding place it had come to when the step was lost.
  begin:(d,{players,ease=0,kept=-1})=>({by:0,x:(d.spots[kept]||d.from).x,z:(d.spots[kept]||d.from).z,in:d.spots[kept]?kept:-1,best:kept,home:!d.spots[kept],bored:0,ease,foes:d.guards.slice(0,count(d.n,players)).map(({way:[q,w]},i)=>
    ({n:i,x:q.x,z:q.z,a:w?headingTo(q,w):q.a||0,st:'stand',mode:'round',k:0,t:0,sure:0,chat:0,shy:0,with:0}))}),
  act(s,d,q,o,now,env){
    if(!onFoot(q))return 'foot'
    if(o.do==='chat'){
      const f=Number.isInteger(o.i)?s.foes[o.i]:null
      if(!f||f.mode==='after'||s.by===q.m)return 'none'
      if(gap(q,f)>3+slack)return 'far'
      if(f.shy>now||f.chat>now)return 'shy'
      f.chat=now+Q.chat;f.shy=now+Q.shy;f.with=q.m;f.sure=0;env?.quip?.('chat',d.guards[f.n].who);return 'ok'
    }
    if(o.do==='take'){
      if(s.by)return 'taken'
      if(gap(q,s)>Q.reach+slack)return 'far'
      s.by=q.m;s.in=-1;s.bored=0;s.home=false;return 'ok'
    }
    if(o.do==='calm'){if(s.by||!(s.bored>.4))return 'none';if(gap(q,s)>Q.reach+slack)return 'far';s.bored=0;env?.quip?.('calm');return 'ok'}
    if(o.do==='lay'){
      if(s.by!==q.m)return 'none'
      lay(s,d,q);return 'ok'
    }
    return 'none'
  },
  tick(s,d,list,now,dt,env){
    const e={...env,now,dt},g=e.ground||free;let news=false
    if(!g.ready([d.to,d.from,...s.foes]))return {}
    if(s.by){
      const q=list.find(q=>q.m===s.by)
      if(!q?.up||!onFoot(q)||!q.near){lay(s,d,q&&q.near?q:s);news=true}else{s.x=q.x;s.z=q.z}
    }
    const hot=s.foes.some(f=>f.mode==='after') // not with one of them behind
    if(gap(s,d.to)<=d.to.r&&!hot)return {news:true,done:true}
    const was=s.bored
    s.bored=s.by||s.home?0:Math.min(1,s.bored+dt/(Q.bored+3*s.ease)*(s.in<0?.5:1))
    if((was<1)!==(s.bored<1)||(was>.4)!==(s.bored>.4))news=true
    if(was<1&&s.bored>=1)e.quip?.('bored')
    const blinks=s.bored>=1,open=!!s.by||s.in<0,range=(d.range||Q.range)*(1-.12*Math.min(3,s.ease))
    for(const f of s.foes){
      const l=gap(f,s),sight=!s.home&&l<(open?range:blinks?Q.blinkSeen:0)&&(open?sees(f,s,range,Q.half,g):g.clear(f.x,f.z,s.x,s.z))
      if(f.chat>now){
        const q=list.find(q=>q.m===f.with)
        if(!q||gap(q,f)>5)f.chat=Math.min(f.chat,now+600)
        if(sight&&open&&l<1.5)f.sure=Math.min(1,f.sure+dt*.5) // under the nose
        else{f.sure=Math.max(0,f.sure-dt*.3);if(q)f.a=headingTo(f,q);f.st='stand';continue}
      }
      f.sure=sight?Math.min(1.2,f.sure+dt*(1.35-.9*l/range)*(open?1:.55)/(1+.3*s.ease)):Math.max(0,f.sure-dt*.2)
      if(sight){f.last={x:s.x,z:s.z};f.saw=now}
      if(f.mode!=='after'&&f.sure>=1){f.mode='after';f.since=now;news=true;e.quip?.('found',d.guards[f.n].who)}
      else if(f.mode==='round'&&f.sure>.35){f.mode='look';f.t=now+Q.look;e.quip?.('odd',d.guards[f.n].who)}
      else if(f.mode==='after'&&now-f.saw>Q.give){f.mode='search';f.t=now+Q.search;f.sure=.4;news=true}
      else if((f.mode==='look'||f.mode==='search')&&now>=f.t){if(f.mode==='search')e.quip?.('gone',d.guards[f.n].who);f.mode='round';f.t=now;f.sure=Math.min(f.sure,.2)}
      if(f.mode==='after'&&l<Q.grab&&now-f.since>900)return {news:true,lost:d.lost||'Naaber sai tõuksi kätte.',keep:s.best}
    }
    for(let h=0;h<HALVES;h++){
      const t=dt/HALVES;if(h)for(const f of s.foes){f.px=f.x;f.pz=f.z}
      e.now=now-(HALVES-1-h)*t*1000
      for(const f of s.foes){
        if(f.chat>now)continue
        const way=d.guards[f.n].way
        if(f.mode==='round'){
          if(e.now<f.t){f.st='stand';continue}
          if(go(f,way[f.k],Q.walk,t,e,.3)<=.35){f.a=way[f.k].a??f.a;f.k=(f.k+1)%way.length;f.t=e.now+Q.rest;f.st='stand'}else f.st='walk'
        }else if(f.mode==='look'){const to=headingTo(f,f.last);f.a=turned(f.a+Math.max(-t*3,Math.min(t*3,turned(to-f.a))));f.st='look'}
        else if(f.mode==='after'){go(f,f.last,Q.after,t,e,1);f.st='chase'}
        else{f.st='search';if(go(f,f.last,1.8,t,e,2)<=2.1||f.lost)f.a=turned(f.a+t*1.8)}
      }
      apart(s.foes,.95,e)
    }
    return {news}
  },
  left(s,d,q){if(s.by!==q.m)return false;lay(s,d,q);return true},
  // They talk the neighbour nearest to the scooter silly.
  help(s,d,q,now){
    const own=s.foes.find(f=>f.with===q.m&&f.chat>now);if(own)return {to:own,near:1.8}
    let best=null;for(const f of s.foes)if(f.shy<=now&&f.mode!=='after'&&gap(f,s)<26&&(!best||gap(f,s)<gap(best,s)))best=f
    return best&&(s.by||s.bored>.5)?{to:best,near:1.9,every:2500,act:{do:'chat',i:best.n}}:null
  },
  places:(s,d)=>s.by?[{...d.to}]:[{x:s.x,z:s.z}],
  foes:()=>[],
  cast:s=>s.foes.map(f=>row(f.n,f,Math.round(Math.min(1,f.sure)*10)/10)),
  view:s=>({home:s.home,by:s.by,x:r1(s.x),z:r1(s.z),in:s.in,bored:s.bored>=1?2:s.bored>.4?1:0,hot:s.foes.some(f=>f.mode==='after'),shy:s.foes.map(f=>f.shy),chat:s.foes.map(f=>f.chat)})
}
function lay(s,d,q){
  s.by=0;s.x=q.x;s.z=q.z;s.bored=0;s.in=nearest(d.spots,q)
  if(gap(d.spots[s.in],q)>Q.spot)s.in=-1;else{s.x=d.spots[s.in].x;s.z=d.spots[s.in].z;if(gap(s,d.to)<gap(d.spots[s.best]||d.from,d.to))s.best=s.in}
}

// ---- answer: {asks:[{who, text, options:[{text, ok, who, say}]}], most, secs?}: the first answer starts a short clock, most voices win.
// B2109: secs: so long after the question who says nothing has answered too: the option with `wait`, else the first that is not right
export const answer={
  faults:d=>some(!(d.asks?.length&&d.asks.every(a=>a.who&&a.text&&a.options?.length>=2&&a.options.length<=4&&a.options.some(o=>o.ok)&&a.options.every(o=>o.text&&(!o.say||o.who))))&&'asks',!(d.most>=1)&&'most'),
  begin:(d,{ease=0})=>({n:0,votes:{},until:0,bad:0,most:d.most+ease,said:-1,wait:0,order:[]}),
  act(s,d,q,o,now){
    if(o.do!=='say'||!q.near||s.wait||o.k!==s.n||!Number.isInteger(o.i)||!d.asks[s.n]?.options[o.i]||s.votes[q.m]===o.i)return 'none'
    s.votes[q.m]=o.i;if(!s.order.includes(o.i))s.order.push(o.i);s.until||=now+7000;return 'ok'
  },
  tick(s,d,list,now,dt,env){
    if(s.wait){
      if(now<s.wait)return {}
      s.wait=0;s.n++;s.votes={};s.until=0;s.order=[]
      if(s.bad>=s.most)return {news:true,lost:d.lost||'Nad tulid sisse vaatama.'}
      if(s.n>=d.asks.length)return {news:true,done:true}
    }
    // B2109: listen: the first question waits until what the part has to say has been said, B2352: and what was in the air before it.
    if(s.said<0&&d.listen){s.first??=now+1200+(d.talk||[]).reduce((n,l)=>n+lineMs(l.text)+(l.wait||0)*1000+350,0);if(now<s.first||env?.rest?.()>0)return {}}
    if(s.said<s.n){s.said=s.n;s.open=now;env?.line?.('asks:'+s.n,d.asks[s.n]);return {news:true}}
    const here=list.filter(q=>q.near&&!q.ai).map(q=>String(q.m)),said=Object.keys(s.votes)
    const mute=!said.length&&d.secs&&now-s.open>d.secs*1000+lineMs(d.asks[s.n].text)
    if(!mute&&(!said.length||!(now>=s.until||here.every(m=>said.includes(m)))))return {}
    const l=d.asks[s.n].options,n=i=>Object.values(s.votes).filter(v=>v===i).length,i=mute?Math.max(0,l.findIndex(o=>o.wait)>=0?l.findIndex(o=>o.wait):l.findIndex(o=>!o.ok)):[...s.order].sort((a,b)=>n(b)-n(a)||s.order.indexOf(a)-s.order.indexOf(b))[0],o=d.asks[s.n].options[i]
    if(!o.ok)s.bad++
    s.wait=now+(o.say?env?.line?.('asks:'+s.n+':'+i,{who:o.who,text:o.say})||2500:800)
    return {news:true}
  },
  left(s,d,q){if(!(q.m in s.votes))return false;delete s.votes[q.m];return true},
  places:()=>[],view:(s,d)=>({n:s.n,votes:s.votes,until:s.until,bad:s.bad,most:s.most,wait:s.wait||(d.listen&&s.said<0?1:0),...s.open&&{open:s.open,...d.secs&&{till:s.open+d.secs*1000+lineMs(d.asks[Math.min(s.n,d.asks.length-1)].text)}}})
}
