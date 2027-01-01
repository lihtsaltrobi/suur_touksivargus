// B2394: two kinds for the meadow and the spit (mission-steps.js says what a kind is). Pure, run by the server's engine.
//   flock  in a sheepskin among the sheep past the guards. On all fours one is a sheep as long as one stays with the others and does as they do; on two legs one
//          is quick and a person. The flock goes after its ram, and he goes where he likes: to a place of his own, to the hay somebody throws, or to a player.
//          {herd:{x,z}, pens:[places he likes, in order: round the camp], guards:[[[x,z],…] their round], spots:[{x,z,verb,name}] what is looked into, each once, edge:{x,z,a} where one who is
//          caught is put, n: sheep, most: times caught that lose it}
//   flood  the sea comes over a spit from behind while one runs to its end; now and then a wave goes right across it, and one waits for that.
//          {line:[[x,z],…], speed, lead: m it begins behind, washes:[{m, w, off}], to, most: times wet that lose it}
import {gap,onFoot} from './crew-job-common.js'
import {row,sees,turned} from './mind-rules.js'
import {headingOf} from './facing.js'
import {lineOf,onLine} from './mission-firm.js'
import {alongWay} from './mission-isle.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean)

// ---- flock.
export const F={walk:1.6,hay:2.1,eat:[4e3,3e3],near:4.2,range:21,half:.62,tall:3.3,still:.35,guard:1.15,look:4600,bale:9e3,more:9e3,bales:3,work:2600,reach:2.6,throw:12,
  sus:{tall:1.15,alone:.5,odd:.2,hide:.3,rest:.14}}
// Sheep i of a flock whose middle is at {x,z}: each has its own place in it and wanders about it a little.
export function sheepAt(c,i,now){const t=now/1000,a=i*2.4+.35*Math.sin(t*.11+i),r=1.5+((i*37)%11)/11*3.6+.5*Math.sin(t*.07+i*1.9);return {x:c.x+Math.cos(a)*r,z:c.z+Math.sin(a)*r}}
const nearestSheep=(s,d,q,now)=>{let l=gap(q,s.ram);for(let i=0;i<d.n;i++)l=Math.min(l,gap(q,sheepAt(s.mid,i,now)));return l}
export const canSee=(g,q)=>sees(g,q,F.range,F.half)
// How fast one rouses suspicion while somebody looks: 0 or less when one is a sheep like any other.
export function odd({v,far,going}){return (v>F.tall?F.sus.tall:0)+(far>F.near?F.sus.alone*Math.min(2,far/F.near-.4):0)+(far<=F.near&&v<=F.tall&&v>F.still&&!going?F.sus.odd:0)}
const step=(f,to,l)=>{const u=to.x-f.x,v=to.z-f.z,k=Math.hypot(u,v);if(k<1e-6)return 0;f.a=headingOf(u,v);const m=Math.min(l,k);f.x+=u/k*m;f.z+=v/k*m;return k-m}
const round=l=>Array.isArray(l)&&l.length>1&&l.every(q=>q.length>1&&q.every(Number.isFinite))
// Where somebody who was caught is put: towards the edge, as near to the flock as no guard would see them at once.
export const BACK=35
export function backAt(s,d){const l=gap(s.ram,d.edge);for(let k=Math.min(l,BACK);k<l;k+=6){const q={x:s.ram.x+(d.edge.x-s.ram.x)/l*k,z:s.ram.z+(d.edge.z-s.ram.z)/l*k};if(s.men.every(g=>gap(g,q)>F.range+2))return {...q,a:headingOf(s.ram.x-q.x,s.ram.z-q.z)}}return d.edge}
export const flock={
  faults:d=>some(!at(d.herd)&&'herd',!(d.pens?.length>=3&&d.pens.every(at))&&'three pens',!(d.guards?.length&&d.guards.every(round))&&'guards',!(d.spots?.length&&d.spots.every(q=>at(q)&&q.verb&&q.name))&&'spots',!at(d.edge)&&'edge',!(d.n>=4&&d.n<=16)&&'n',!(d.most>=1)&&'most',
    d.guards?.some(l=>l.some(([x,z])=>d.edge&&Math.hypot(x-d.edge.x,z-d.edge.z)<F.range+2))&&'a guard at the edge'),
  begin:(d,{now,ease=0,kept})=>({ram:{x:d.herd.x,z:d.herd.z,a:0,st:'look'},mid:{x:d.herd.x,z:d.herd.z,a:0},until:now+9e3,turn:0,pen:0,to:null,hay:F.bales,bale:null,more:0,got:d.spots.map((_,i)=>!!kept?.got[i]),work:{},sus:{},was:{},caught:0,most:d.most+ease,ease,going:false,told:0,
    men:d.guards.map((l,i)=>({x:l[0][0],z:l[0][1],a:0,k:1,st:'walk',until:now+i*1700}))}),
  act(s,d,q,o,now,env){
    if(!onFoot(q)||!q.near)return 'foot'
    if(o.do==='hay'){
      if(s.hay<1||s.bale)return 'none'
      const a=q.r?.a??0,x=Number.isFinite(o.i)?o.i:q.x,z=Number.isFinite(o.k)?o.k:q.z;if(Math.hypot(x-q.x,z-q.z)>F.throw+3)return 'far'
      s.hay--;s.bale={x,z,until:now+F.bale,a};s.more=Math.max(s.more,now+F.more);s.to=null;s.until=0;if(now>(s.cry||0)){s.cry=now+4e4;env?.quip?.('hay')}return 'ok'
    }
    if(o.do==='peek'){const t=d.spots[o.i];if(!t||s.got[o.i])return 'none';if(gap(q,t)>F.reach+1)return 'far';s.work[q.m]={i:o.i,at:now};return 'ok'}
    return 'none'
  },
  tick(s,d,list,now,dt,env){
    let news=false;const men=list.filter(q=>!q.ai&&q.up&&q.near)
    // The ram, and the flock after him.
    const ram=s.ram
    if(s.bale&&now>s.bale.until){s.bale=null;s.to=null;news=true}
    if(s.hay<F.bales&&now>s.more){s.hay++;s.more=now+F.more;news=true}
    if(s.to){const l=step(ram,s.to,(s.bale?F.hay:F.walk)*dt);ram.st='walk';if(l<1.2){s.to=null;ram.st='look';s.until=s.bale?s.bale.until:now+F.eat[0]+(s.turn*7919)%F.eat[1]}}
    else if(s.bale){if(gap(ram,s.bale)>1.6)s.to={x:s.bale.x,z:s.bale.z}}
    else if(now>s.until){
      const k=s.turn++,mine=k%4===2&&men.length?men[k%men.length]:null // now and then he remembers whose he is
      if(mine&&gap(mine,ram)<30&&gap(mine,ram)>6&&gap(mine,d.edge)>12){s.to={x:mine.x,z:mine.z};env?.quip?.('ram')}else {s.to=d.pens[s.pen%d.pens.length];s.pen++}
    }
    const lag=gap(s.mid,ram),go=lag>3.2&&!!s.to||lag>5;if(go)step(s.mid,ram,Math.min(lag-2.6,(s.bale?F.hay:F.walk)*1.08*dt));if(go!==s.going){s.going=go;news=true}
    // The guards: to the next corner, and there a slow look about.
    s.men.forEach((g,i)=>{
      const l=d.guards[i]
      if(now<g.until){if(g.st==='look')g.a=g.face+Math.sin((g.until-now)/F.look*Math.PI*2)*1.1;return}
      if(g.st==='look')g.st='walk'
      if(step(g,{x:l[g.k][0],z:l[g.k][1]},F.guard*dt)<.3){g.k=(g.k+1)%l.length;g.st='look';g.face=g.a;g.until=now+F.look}
    })
    const bring=[]
    for(const q of men){
      const w=s.was[q.m]||{x:q.x,z:q.z,v:0,sus:0},v=w.v+((dt>0?gap(q,w)/dt:0)-w.v)*Math.min(1,dt*2.5),far=nearestSheep(s,d,q,now);s.was[q.m]={x:q.x,z:q.z,v}
      const eyes=s.men.filter(g=>canSee(g,q)),was=s.sus[q.m]||0,rate=eyes.length?odd({v,far,going:s.going}):0
      const now_=Math.max(0,Math.min(1,was+(rate>0?rate/(1+.3*s.ease):eyes.length?-F.sus.hide:-F.sus.rest)*dt));s.sus[q.m]=now_
      if(Math.round(was*10)!==Math.round(now_*10))news=true
      if(was<.5&&now_>=.5&&now>s.told){s.told=now+9e3;env?.quip?.('odd')}
      if(now_>=1){
        s.sus[q.m]=0;delete s.work[q.m];s.caught++;news=true;s.was[q.m]=null;{const b=backAt(s,d);bring.push({m:q.m,to:{...b,x:b.x+(q.m%3-1)*1.3}})}
        if(s.caught>=s.most)return {news:true,bring,lost:d.lost||'Nad tundsid su ära.',keep:{got:s.got}}
        env?.quip?.('caught',undefined,true);continue
      }
      const t=s.work[q.m]
      if(t){if(s.got[t.i]||gap(q,d.spots[t.i])>F.reach+1||v>F.tall){delete s.work[q.m];news=true}else if(now-t.at>=F.work){s.got[t.i]=true;delete s.work[q.m];env?.quip?.('spot'+t.i,undefined,true);news=true}}
    }
    return {news,bring,done:s.got.every(Boolean)}
  },
  left(s,d,q){const had=!!s.work[q.m];delete s.work[q.m];return had},
  places:(s,d)=>d.spots.filter((_,i)=>!s.got[i]),foes:()=>[],
  cast:s=>[row(0,s.ram),row(1,{...s.mid,st:s.going?'walk':'look'}),...s.men.map((g,i)=>row(2+i,g))],
  view:s=>({got:s.got,work:Object.fromEntries(Object.entries(s.work).map(([m,t])=>[m,[t.i,t.at]])),sus:Object.fromEntries(Object.entries(s.sus).map(([m,v])=>[m,Math.round(v*100)/100])),hay:s.hay,bale:s.bale&&[Math.round(s.bale.x*10)/10,Math.round(s.bale.z*10)/10],caught:s.caught,most:s.most,going:s.going,men:s.men.length})
}

// ---- flood.
export const W={period:9000,on:2600,warn:2300,back:5,carry:16,rest:2500,calm:26,pull:.14,top:11}
// What a wash does now: {on: it runs across, k: 0 to 1 through that; warn: ms until it comes}
export function washAt(w,now){const t=(now+w.off)%W.period;return t<W.on?{on:true,k:t/W.on,left:0}:{on:false,k:0,left:W.period-t}}
export const lineOfFlood=d=>lineOf(d.line)
export const flood={
  faults:d=>some(!round(d.line)&&'line',!at(d.to)&&'to',!(d.speed>0)&&'speed',!(d.lead>=10)&&'lead',!(d.most>=1)&&'most',!(d.washes?.every((w,i)=>w.w>=4&&w.m>(d.washes[i-1]?.m??20)+14&&Number.isFinite(w.off)))&&'washes'),
  // kept: how far the last one dry had come; the sea and the players begin from there.
  begin:(d,{now,ease=0,kept})=>({f:(kept?.l||0)-d.lead,t:0,ease,l:{},wet:0,most:d.most+ease,rest:{},from:kept?.l||0,put:!!kept?.l,born:now}),
  act:()=>'none',
  tick(s,d,list,now,dt,env){
    const men=list.filter(q=>!q.ai&&q.up&&q.room==='city'&&(q.near||s.l[q.m]!==undefined)),bring=[];let news=false
    const spot=(l,m)=>{const q=onLine(d.line,Math.max(0,l),{});return {x:q.x+(m%3-1)*1.1,z:q.z,a:q.a}}
    if(s.put){s.put=false;for(const q of men)bring.push({m:q.m,to:spot(s.from,q.m)});return {news:true,bring}}
    for(const q of men){const l=alongWay(d.line,q,s.l[q.m]??s.from);if(l!==null)s.l[q.m]=l}
    const ls=men.map(q=>s.l[q.m]).filter(Number.isFinite),best=Math.max(s.from,...ls)
    if(!s.t&&(best>s.from+4||now>s.born+9000)){s.t=now;news=true;env?.quip?.('starts')}
    // It is a little slower than a runner, but comes faster the further the last of them has got away, so that it is always there behind; each loss makes it milder.
    if(s.t){const last=ls.length?Math.min(...ls):s.from,mild=1+.12*s.ease,away=last-s.f;s.f+=Math.min(W.top,d.speed+Math.max(0,away-W.calm*mild)*W.pull)/mild*dt}
    for(const q of men){
      if(now<(s.rest[q.m]||0)||!Number.isFinite(s.l[q.m]))continue
      const l=s.l[q.m];let to=null
      const w=d.washes.find(w=>Math.abs(l-w.m)<w.w/2&&washAt(w,now).on&&washAt(w,now).k>.12)
      if(w){to=w.m-w.w/2-W.back;env?.quip?.('wash')}else if(l<s.f-1&&gap(q,d.to)>d.to.r){to=s.f+W.carry;env?.quip?.('front')}
      if(to===null)continue
      s.rest[q.m]=now+W.rest;s.l[q.m]=to;s.wet++;news=true;bring.push({m:q.m,to:spot(to,q.m)})
      if(s.wet>=s.most*Math.max(1,men.length))return {news:true,bring,lost:d.lost||'Meri võitis selle korra.',keep:{l:Math.max(0,...d.washes.filter(w=>w.m<best).map(w=>w.m+w.w/2+4),s.from)}}
    }
    const in_=men.filter(q=>gap(q,d.to)<=d.to.r)
    return {news,bring,done:men.length>0&&in_.length===men.length}
  },
  places:(s,d)=>[{...d.to}],foes:()=>[],
  cast:s=>[row(0,{x:s.f,z:0,a:0,st:s.t?'walk':'stand'})],
  view:s=>({wet:s.wet,most:s.most,on:s.t,from:s.from,rest:s.rest})
}
