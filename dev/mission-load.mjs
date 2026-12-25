// B2011: what the missions cost the server: parties of six in one process, without sockets (a server takes 48 players,
// tests/mission-world.mjs plays them), all of them in the mission. Times each round of the engine (four a second) and
// counts what is sent.   node dev/mission-load.mjs [--parties 20] [--each 6]
import {parseArgs} from 'node:util'
import {world,party} from '../tests/mission-world.mjs'
import {missionTick} from '../server/msg/mission.mjs'
import {next} from './mission-bot.mjs'
const {values:o}=parseArgs({options:{parties:{type:'string',default:'20'},each:{type:'string',default:'6'}}})
const g=world(),all=[],took=[],kinds={};let bytes=0,messages=0,bps=0
const push=g.w.send;g.w.send=(s,m)=>{const t=JSON.stringify(m);bytes+=t.length;messages++;push(s,m)}
let made=0;const join=g.join;g.join=(name,at)=>join('p'+(made++),at)
for(let i=0;i<+o.parties;i++)all.push(...party(g,+o.each))
bytes=messages=0;const t0=g.now
while(g.now-t0<240e3&&all.some(q=>q.view&&!q.view.result)){
  g.now+=250
  const mates=new Map();for(const q of all){let l=mates.get(q.party.id);if(!l)mates.set(q.party.id,l=new Map());l.set(q.party.m,q.p)}
  for(const q of all){
    if(q.hp<=0&&!q.p.dead)q.die()
    if(!q.view||q.p.dead)continue
    const n=next(q.view,q.party.m,q.p,mates.get(q.party.id),g.now)
    if(n.to){const d=Math.hypot(n.to.x-q.p.x,n.to.z-q.p.z),k=Math.min(1,1.9/d);if(d>(n.near||.5)){q.p.x+=(n.to.x-q.p.x)*k;q.p.z+=(n.to.z-q.p.z)*k}}
    if(n.act)q.ask({mission:{act:n.act}})
  }
  const v=all[0].view,kind=v&&!v.result?v.step+'/'+v.part:'end',a=performance.now(),b0=bytes;missionTick(g.w,g.now);const ms=performance.now()-a;took.push(ms);(kinds[kind]??=[]).push(ms);bps=Math.max(bps,bytes-b0);g.read()
}
const at=(l,f)=>{const s=[...l].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(s.length*f))].toFixed(2)},secs=(g.now-t0)/1000
console.log(`${o.parties} parties of ${o.each}: ${secs} s played, ${all.filter(q=>q.ends[0]?.euros).length}/${all.length} paid`)
console.log(`a round (every 250 ms): p50 ${at(took,.5)} ms, p95 ${at(took,.95)} ms, p99 ${at(took,.99)} ms, most ${at(took,1)} ms; ${(took.reduce((a,b)=>a+b)/secs/10).toFixed(2)} % of a core`)
console.log(`sent: ${(bytes/secs/all.length/1024).toFixed(2)} KB/s and ${(messages/secs/all.length).toFixed(1)} messages/s to each player; the largest round ${(bps/1024).toFixed(0)} KB`)
console.log('by part, p95 ms: '+Object.entries(kinds).map(([k,l])=>k+' '+at(l,.95)).join(', '))
g.done()
