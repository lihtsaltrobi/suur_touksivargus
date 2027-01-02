// B2394: two kinds for an evening with guests (mission-steps.js says what a kind is). Pure, run by the server's engine.
//   mask    a party in masks, each with a tale; the lantern lifted at one of them shows what does not fit in it. Two of them were where they should not have been:
//           another two in every game. What is heard and seen is everybody's. Nobody says who it is: the players do, and three wrong words end the evening.
//           {guests:[{who, x, z, tale, fits, slips}] tale: theirs; fits, slips: what the lantern shows when it is not and when it is them, seer: who says that, n: how many,
//           most: wrong words, lost}
//   sheets  they have got under sheets among others that hang there, and go for the gate while no light is on them. Under a light they stand as if they hung. The first pull takes the
//           sheet and they run to another one; the second holds them.
//           {from:[{x,z}] where each begins, sheets:[{x,z}] the others, gate:{x,z,r}, names:[…], lost}
import {gap,onFoot} from './crew-job-common.js'
import {row,sees} from './mind-rules.js'
import {headingOf} from './facing.js'
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z),some=(...l)=>l.filter(Boolean)

// ---- mask.
export const Q={reach:2.8,lift:5200}
// Which n of l: by the moment it began, never the same two twice in a row of tries.
export function pickOf(l,n,seed){const o=[...Array(l).keys()],r=[];let s=Math.abs(Math.floor(seed))%233280;for(let i=0;i<n;i++){s=(s*9301+49297)%233280;r.push(o.splice(Math.floor(s/233280*o.length),1)[0])}return r.sort((a,b)=>a-b)}
// Whom E means: the nearest not looked at yet, and only with none of them in reach whoever was. Else, where guests stand close together, one already seen hides the next.
// near(list, r): the nearest of the places that are there, -1: none.
export function meant(s,d,near){const of=seen=>near(d.guests.map((g,i)=>s.out[i]||s.seen[i]!==seen?null:g),Q.reach),i=of(false);return i<0?of(true):i}
export const mask={
  faults:d=>some(!(d.guests?.length>=4&&d.guests.every(q=>at(q)&&q.who&&q.tale&&q.fits&&q.slips))&&'guests',!d.seer&&'seer',!(d.n>=1&&d.n<d.guests?.length)&&'n',!(d.most>=1)&&'most'),
  begin:(d,{now,ease=0})=>({two:pickOf(d.guests.length,d.n,now/61+ease*977),heard:d.guests.map(()=>false),seen:d.guests.map(()=>false),out:d.guests.map(()=>0),bad:0,most:d.most+ease,busy:0,lift:null,to:null,say:null}),
  act(s,d,q,o,now){
    if(!onFoot(q)||!q.near)return 'foot'
    const g=d.guests[o.i];if(!g||s.out[o.i])return 'none'
    if(gap(q,g)>Q.reach+1)return 'far'
    if(o.do==='blame'){if(!s.heard[o.i])return 'none';s.say={i:o.i,what:'blame',m:q.m};return 'ok'}
    if(now<s.busy||s.say)return 'taken' // one speaks at a time
    if(o.do==='talk'){s.say={i:o.i,what:'tale',m:q.m};return 'ok'}
    if(o.do==='lift'&&s.heard[o.i]){s.say={i:o.i,what:'lift',m:q.m};return 'ok'}
    return 'none'
  },
  tick(s,d,list,now,dt,env){
    const q=s.say;s.say=null
    if(!q){if(s.lift&&now>s.lift.until){s.lift=null;return {news:true}}return {}}
    const guilty=s.two.includes(q.i)
    if(q.what==='blame'){
      if(s.out[q.i])return {}
      s.out[q.i]=guilty?2:1;s.lift=null
      if(!guilty){s.bad++;if(s.bad>=s.most)return {news:true,lost:d.lost||'Kõik solvusid.'};env?.quip?.('wrong',undefined,true);return {news:true}}
      const n=s.out.filter(v=>v===2).length;env?.quip?.('right'+Math.min(n,d.n),undefined,true);return {news:true,done:n>=d.n,pick:d.id?d.guests[q.i].who:undefined}
    }
    const what=q.what==='tale'?'tale':guilty?'slips':'fits';env?.line?.('guests:'+q.i+':'+what,d.guests[q.i][what])
    s.to=[q.i,q.m];s.busy=now+Math.max(1200,(env?.rest?.()||2500)-500)
    if(what==='tale')s.heard[q.i]=true;else{s.seen[q.i]=true;s.lift={i:q.i,m:q.m,until:Math.max(now+Q.lift,s.busy+600)}}
    return {news:true}
  },
  places:(s,d)=>d.guests.filter((_,i)=>!s.out[i]),foes:()=>[],
  view:s=>({heard:s.heard,seen:s.seen,out:s.out,bad:s.bad,most:s.most,busy:s.busy,to:s.to,lift:s.lift})
}

// ---- sheets.
export const L={walk:2,run:6.5,range:25,half:.62,near:3.2,reach:3,calm:900,dash:15}
export const lit=(q,f)=>gap(q,f)<L.near||sees({x:q.x,z:q.z,a:q.a||0},f,L.range,L.half)
export const sheets={
  faults:d=>some(!(d.from?.length&&d.from.every(at))&&'from',!(d.sheets?.length>=4&&d.sheets.every(at))&&'sheets',!(at(d.gate)&&d.gate.r>0)&&'gate',d.from?.some(q=>gap(q,d.gate)<35)&&'from: 35 m to the gate',!(d.names?.length>=d.from?.length)&&'names'),
  begin:(d,{now,ease=0})=>({ease,r:d.from.map(q=>({x:q.x,z:q.z,a:0,st:'stand',bare:false,held:false,to:null,seen:now+2500})),down:d.sheets.map(()=>false)}),
  act(s,d,q,o,now,env){
    if(!onFoot(q)||!q.near)return 'foot'
    if(o.do==='bare'){if(!(o.i in s.down)||s.down[o.i])return 'none';if(gap(q,d.sheets[o.i])>L.reach+1)return 'far';s.down[o.i]=true;env?.quip?.('empty');return 'ok'}
    const r=s.r[o.i];if(o.do!=='pull'||!r||r.held)return 'none'
    if(gap(q,r)>L.reach+1.2)return 'far'
    if(!r.bare){
      r.bare=true;r.st='run';env?.quip?.('slip'+o.i,undefined,true)
      // Away from who pulled, towards the gate at most a little: to a sheet that still hangs, or just off.
      const ux=r.x-q.x,uz=r.z-q.z,l=Math.hypot(ux,uz)||1,list=d.sheets.map((t,i)=>({...t,i})).filter(t=>!s.down[t.i]&&gap(t,r)>7&&gap(t,r)<30&&gap(t,d.gate)>18&&(t.x-r.x)*ux+(t.z-r.z)*uz>0).sort((a,b)=>Math.abs(gap(a,r)-L.dash)-Math.abs(gap(b,r)-L.dash))
      r.to=list[0]?{x:list[0].x+1.1,z:list[0].z}:{x:r.x+ux/l*L.dash,z:r.z+uz/l*L.dash};return 'ok'
    }
    if(r.to)return 'none' // running: they have to stand first
    r.held=true;r.st='lift';env?.quip?.('held'+o.i,undefined,true);return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const men=list.filter(q=>!q.ai&&q.up&&q.near);let news=false
    for(const r of s.r){
      if(r.held)continue
      const eyes=men.some(q=>lit(q,r)),to=r.to||d.gate
      if(r.to){const l=gap(r,r.to);if(l<.4){r.to=null;r.st='stand';r.seen=now;r.cover=true;news=true;continue}}
      else if(eyes){r.seen=now;if(r.st!=='stand'){r.st='stand';news=true}continue}
      else if(now-r.seen<L.calm)continue
      const sp=(r.to?L.run:L.walk/(1+.25*s.ease))*dt,x=to.x-r.x,z=to.z-r.z,l=Math.hypot(x,z)||1,k=Math.min(1,sp/l);r.x+=x*k;r.z+=z*k;r.a=headingOf(x,z);const st=r.to?'run':'walk';if(r.st!==st){r.st=st;news=true}
      if(!r.to&&gap(r,d.gate)<d.gate.r)return {news:true,lost:d.lost||'Üks lina jõudis väravani.'}
    }
    return {news,done:s.r.every(r=>r.held)}
  },
  places:s=>s.r.filter(r=>!r.held),foes:()=>[],
  cast:s=>s.r.map((r,i)=>row(i,r)),
  view:s=>({down:s.down,r:s.r.map(r=>[+r.bare,+r.held,+!!r.to])})
}
