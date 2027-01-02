// B2394: a kind of work for the missions (docs/missions.md, "The kinds of work"): rules alone, no drawing.
//   cellar  a chase through a cellar of small vaulted rooms with a door in every opening. Whoever runs there knows the way round and keeps out of reach for as long as a ring of
//           rooms is open to him. A door that was shut on him he has to kick open, and that takes its time: shut the right ones and stay close, and he stands in a dead end. Out of the
//           first grips he tears himself, and every door flies open; the last one holds. He gets tired, so that nobody needs to be clever.
//           {at:{x,z,a} the middle and the way the long side lies, n: how many run (as `count`), secs, from: [room, …] where each begins, names:[…] of them, rooms: a word for each
//            room ("õunte juures"), lost}
import {gap,onFoot} from './crew-job-common.js'
import {count} from './mission-foes.js'
import {row} from './mind-rules.js'
import {headingOf} from './facing.js'
// The cellar: 5 by 3 rooms, metres. u runs along it, v across; room c+5r. door: the openings, as pairs of rooms.
export const C={cols:5,rows:3,w:7,h:5.1,high:2.75,wall:.36,gate:1.7,reach:2.3,grip:2.2,fast:7.5,slow:5.3,tire:.016,burst:10.5,slip:2600,grips:3,kick:2300,fear:11,sight:9.5,look:3500,led:4000,in:10,breath:9,puff:3000,leaf:.5,most:3}
export const doors=[[0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[8,9],[10,11],[11,12],[12,13],[13,14],[0,5],[2,7],[4,9],[1,6],[5,10],[7,12],[8,13],[9,14]]
const N=C.cols*C.rows,beside=Array.from({length:N},(_,i)=>doors.map((q,k)=>q[0]===i?{to:q[1],k}:q[1]===i?{to:q[0],k}:null).filter(Boolean))
export const roomAt=(i)=>[(i%C.cols-(C.cols-1)/2)*C.w,(Math.floor(i/C.cols)-(C.rows-1)/2)*C.h]
export const doorAt=k=>{const [a,b]=doors[k].map(roomAt);return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
export const across=k=>doors[k][1]-doors[k][0]===1 // its leaf stands across the long way
export const place=(d,u,v)=>{const c=Math.cos(d.at.a),s=Math.sin(d.at.a);return {x:d.at.x+u*c+v*s,z:d.at.z-u*s+v*c}}
export const inCellar=(d,q)=>{const c=Math.cos(d.at.a),s=Math.sin(d.at.a),x=q.x-d.at.x,z=q.z-d.at.z;return [x*c-z*s,x*s+z*c]}
export function roomOf(d,q){const [u,v]=inCellar(d,q),c=Math.floor(u/C.w+C.cols/2),r=Math.floor(v/C.h+C.rows/2);return c<0||r<0||c>=C.cols||r>=C.rows?-1:c+r*C.cols}
// Rooms from any of `from` (a list of rooms) to each: shut doors cost `more`, Infinity: no way.
export function steps(from,shut,more=Infinity){
  const l=Array(N).fill(Infinity),q=[...from];for(const i of q)l[i]=0
  while(q.length){q.sort((a,b)=>l[a]-l[b]);const i=q.shift();for(const {to,k} of beside[i]){const n=l[i]+1+(shut[k]?more:0);if(n<l[to]){l[to]=n;q.push(to)}}}
  return l
}
// Where he goes from room i: to the room that is furthest from them, by rooms he is in before any of them; a dead end only when nothing else is left. -1: nowhere to go.
export function flee(i,men,shut){
  const far=steps(men,shut,2),best={i:-1,v:-1e9},from=Array(N).fill(-1),way=Array(N).fill(Infinity),q=[i];way[i]=0
  while(q.length){const a=q.shift();for(const {to,k} of beside[a])if(!shut[k]&&way[to]===Infinity&&way[a]+1<far[to]){way[to]=way[a]+1;from[to]=a;q.push(to)}}
  for(let r=0;r<N;r++){if(way[r]===Infinity)continue;const out=beside[r].filter(q=>!shut[q.k]).length,v=Math.min(far[r],6)*3-way[r]*.5+Math.min(2,out)*2;if(v>best.v+1e-6){best.i=r;best.v=v}}
  let r=best.i;if(r===i||r<0)return -1
  while(from[r]!==i)r=from[r]
  return r
}
// Where one who stands in door k as it shuts is moved: beside it, on the side one is on; null: one is not in its way.
export function clear(d,k,q){
  const [u,v]=inCellar(d,q),[a,b]=doorAt(k),long=across(k),off=long?u-a:v-b,along=long?v-b:u-a;if(Math.abs(off)>=C.leaf-.01||Math.abs(along)>C.gate/2+.1)return null
  const o=off<0?-C.leaf:C.leaf;return long?place(d,a+o,v):place(d,u,b+o)
}
const many=(d,players)=>Math.min(C.most,count(d.n,players))
// How fast he still is in the nth try. From the third on he also stops for breath every so often: then slow feet, or a thumb on a glass, catch up with him too.
const tired=ease=>ease>1?.8:ease?.9:1
const goal=(f,to,k)=>{f.to=to;f.k=k;f.by=false}
export const cellar={
  faults:d=>[!(Number.isFinite(d.at?.x)&&Number.isFinite(d.at?.z)&&Number.isFinite(d.at?.a))&&'at',!(d.secs>=90&&d.secs<=600)&&'secs',!(d.from?.length>=many(d,6)&&d.from.every(i=>Number.isInteger(i)&&i>=0&&i<N))&&'from',!(d.names?.length>=many(d,6))&&'names',d.rooms?.length!==N&&'a word for each room'].filter(Boolean),
  begin:(d,{players,now,ease=0,kept})=>({ease,t:now,until:now+d.secs*(1+.25*Math.min(4,ease))*1000,shut:doors.map(()=>false),told:0,out:{},r:d.from.slice(0,many(d,players)).map((i,n)=>{const [u,v]=roomAt(i);return {u,v,a:0,st:'stand',room:i,to:-1,k:-1,by:false,got:Math.min(kept?.got?.[n]||0,C.grips-1),slip:0,ran:0,puff:0,hit:0,door:-1,seen:-1}})}),
  act(s,d,q,o,now,env){
    if(!onFoot(q)||!q.near)return 'foot'
    if(o.do==='door'){
      if(!(o.i in s.shut))return 'none'
      const at=doorAt(o.i),p=place(d,...at);if(gap(q,p)>C.reach+1.2)return 'far'
      if(!s.shut[o.i]&&s.r.some(r=>r.got<C.grips&&Math.hypot(r.u-at[0],r.v-at[1])<1))return 'taken' // he is in it
      s.shut[o.i]=!s.shut[o.i];return 'ok'
    }
    const r=s.r[o.i];if(o.do!=='grab'||!r||r.got>=C.grips||now<r.slip)return 'none'
    if(gap(q,place(d,r.u,r.v))>C.grip+1)return 'far'
    r.got++;r.hit=0;if(r.got>=C.grips){r.st='lift';env?.quip?.('held'+o.i,undefined,true);return 'ok'}
    r.slip=now+C.slip;r.free=true;s.shut.fill(false);env?.quip?.('slip'+r.got,undefined,true);return 'ok'
  },
  tick(s,d,list,now,dt,env){
    const men=list.filter(q=>!q.ai&&q.up&&q.near).map(q=>({q,room:roomOf(d,q),at:inCellar(d,q)})).filter(q=>q.room>=0),where=[...new Set(men.map(q=>q.room))],bring=[];let news=false
    // Whoever is above it, in the court (come back after a fall, or late), is led down: from outside there is no cellar to be seen.
    for(const q of list){if(q.ai||!q.up||!q.near||roomOf(d,q)>=0){delete s.out[q.m];continue}if(now-(s.out[q.m]??=now)>C.led){delete s.out[q.m];const [u,v]=roomAt(C.in);bring.push({m:q.m,to:{...place(d,u+(q.m%3-1)*.9,v),a:d.at.a}})}}
    for(const r of s.r){
      if(r.got>=C.grips)continue
      if(r.free){ // torn loose: past them, through any door, to the room furthest off
        r.free=false;const far=steps(where,s.shut,0),to=far.reduce((b,v,i)=>v<Infinity&&v>far[b]?i:b,r.room),l=steps([to],s.shut,0);r.way=[];let i=r.room
        while(i!==to){const n=beside[i].reduce((a,b)=>l[b.to]<l[a.to]?b:a);r.way.push(n);i=n.to;if(r.way.length>N)break}
        r.to=-1;news=true
      }
      const wild=!!r.way?.length,near=men.reduce((n,q)=>Math.min(n,Math.hypot(q.at[0]-r.u,q.at[1]-r.v)),1e9),path=where.length?steps(where,s.shut,2)[r.room]:9
      if(r.to<0){
        if(wild){const n=r.way.shift();if(s.shut[n.k]){s.shut[n.k]=false;env?.quip?.('kick')}goal(r,n.to,n.k)}
        else if(s.ease>1&&(now<r.puff||r.ran>=C.breath)){if(r.ran>=C.breath){r.ran=0;r.puff=now+C.puff;env?.quip?.('puff')}}
        else if(path<=1||near<C.sight){const n=flee(r.room,where,s.shut);if(n>=0){r.hit=0;goal(r,n,beside[r.room].find(q=>q.to===n).k)}
          else if(!r.hit){ // no way left: at the shut door behind which they are furthest
            const far=steps(where,s.shut,2),k=beside[r.room].filter(q=>s.shut[q.k]&&!where.includes(q.to)).sort((a,b)=>far[b.to]-far[a.to])[0];if(k){r.hit=now+C.kick*(1+.15*s.ease);r.door=k.k}
            if(near<7&&!r.stuck){r.stuck=true;env?.quip?.('corner')}
          }else if(now>=r.hit){r.hit=0;if(s.shut[r.door]){s.shut[r.door]=false;news=true;env?.quip?.('kick')}}}
      }else if(!r.by&&!wild&&now>r.slip&&(s.shut[r.k]||where.includes(r.to)))r.to=r.room // shut in his face, or somebody is there: back
      if(r.to<0){{const st=r.hit?'work':'stand';if(r.st!==st){r.st=st;news=true}}const e=men.find(q=>Math.hypot(q.at[0]-r.u,q.at[1]-r.v)===near);if(r.hit){const t=doorAt(r.door),p=place(d,...t),w=place(d,r.u,r.v),x=t[0]-r.u,z=t[1]-r.v,l=Math.hypot(x,z);if(l>.9){const k=Math.min(1,C.slow*dt/l);r.u+=x*k;r.v+=z*k}r.a=headingOf(p.x-w.x,p.z-w.z)}else if(e&&near<12){const p=place(d,r.u,r.v);r.a=headingOf(e.q.x-p.x,e.q.z-p.z)}continue}
      r.stuck=false;r.ran+=dt
      const door=r.k>=0&&!r.by&&r.to!==r.room?doorAt(r.k):null,to=door||roomAt(r.to),x=to[0]-r.u,z=to[1]-r.v,l=Math.hypot(x,z),secs=(now-s.t)/1000
      const sp=(now<r.slip||wild?C.burst:Math.max(C.slow,C.fast-C.tire*secs)*tired(s.ease))*dt,k=Math.min(1,sp/(l||1));r.u+=x*k;r.v+=z*k
      const a=place(d,r.u,r.v),b=place(d,to[0],to[1]);if(l>.05)r.a=headingOf(b.x-a.x,b.z-a.z)
      if(r.st!=='run'){r.st='run';news=true}
      if(l<=sp+.05){if(door){r.by=true;r.room=r.to}else{r.to=-1;r.k=-1}}
    }
    // The baron tells where he sees them: every few seconds, as he goes through the walls.
    if(now>s.told){s.told=now+C.look;for(const r of s.r)if(r.seen!==r.room){r.seen=r.room;news=true}}
    if(s.r.every(r=>r.got>=C.grips))return {news:true,done:true}
    if(now>=s.until)return {news:true,lost:d.lost||'Ta pääses luugist välja.',keep:{got:s.r.map(r=>r.got)}}
    return {news,bring}
  },
  places:(s,d)=>s.r.filter(r=>r.got<C.grips&&r.seen>=0).map(r=>place(d,...roomAt(r.seen))),foes:()=>[],
  cast:(s,d)=>s.r.map((r,i)=>row(i,{...place(d,r.u,r.v),a:r.a,st:r.st})),
  view:s=>({shut:s.shut.map(Number),until:s.until,r:s.r.map(r=>[r.got,r.seen,r.slip,r.hit?r.door:-1])})
}
