// B2011: what the missions cost the server: parties of six in one process, without sockets (a server takes 48 players,
// tests/mission-world.mjs plays them), all of them in the mission. Times each round of the engine (four a second) and
// counts what is sent.   node dev/mission-load.mjs [--parties 20] [--each 6]
// B2012: --foes 12 [--kind fight|sneak|chase]: a minute of that many opponents and two companions for each party instead, over
// the real map between the houses of Pelguranna, the players on the run round them and not striking.   OFFLINE=1
import {parseArgs} from 'node:util'
import {world,party} from '../tests/mission-world.mjs'
import {missionTick} from '../server/msg/mission.mjs'
import {next} from './mission-bot.mjs'
import {missionOf} from '../public/missions.js'
const {values:o}=parseArgs({options:{foes:{type:'string'},kind:{type:'string',default:'fight'},parties:{type:'string',default:'20'},each:{type:'string',default:'6'}}})
let base={}
if(o.foes){
  const {gunzipSync}=await import('node:zlib'),{archiveBlocks,archiveWays,bundledWater,data}=await import('../server/geo.mjs'),{groundKeeper,refill}=await import('../server/mind-ground.mjs')
  const json=async(k,i,j)=>JSON.parse(gunzipSync(await data(k,i,j))),ground=groundKeeper({blocks:archiveBlocks,ways:archiveWays,water:bundledWater,old:(i,j)=>json('oldtown',i,j),roads:(i,j)=>json('roads',i,j)})
  const from=missionOf('proovkaks'),at=(x,z)=>({x:-2590+x,z:-470+z}),n=+o.foes,kind=o.kind
  const part={fight:{at:at(2,-10),n},sneak:{to:{...at(900,900),r:4},n,guards:Array.from({length:n},(_,i)=>({way:[at(-40+i*6,-30),at(-40+i*6,5)]}))},chase:{from:Array.from({length:n},(_,i)=>at(48+i*5,20)),n}}[kind]
  const def={...from,steps:[{id:'a',text:'t',cp:at(12,46),do:[{kind,text:'t',...part}]}]}
  // Round the long house, each a little apart, for ever.
  const round=[at(70,20),at(78,-50),at(30,-30),at(-20,-20),at(20,30)]
  base={ground,missionOf:()=>def,go:q=>{let k=q.lap??=q.s.id%5;if(Math.hypot(round[k].x-q.p.x,round[k].z-q.p.z)<3)k=q.lap=(k+1)%5;q.hurt=false;return {to:round[k],near:2}}}
  const g=ground(),l=[];for(let x=-150;x<=300;x+=150)for(let z=-300;z<=300;z+=150)l.push(at(x,z))
  while(!g.ready(l))await new Promise(r=>setTimeout(r,20))
  g.drive(l[0],l[5]);await new Promise(r=>setTimeout(r,600));refill()
}
const secsMost=o.foes?60e3:240e3
const g=world(base),all=[],took=[],kinds={};let bytes=0,messages=0,bps=0
const push=g.w.send;g.w.send=(s,m)=>{const t=JSON.stringify(m);bytes+=t.length;messages++;push(s,m)}
let made=0;const join=g.join;g.join=(name,at)=>join('p'+(made++),at)
for(let i=0;i<+o.parties;i++)all.push(...party(g,+o.each,o.foes?'proovkaks':'proov'))
bytes=messages=0;const t0=g.now
while(g.now-t0<secsMost&&all.some(q=>q.view&&!q.view.result)){
  g.now+=250
  const mates=new Map();for(const q of all){let l=mates.get(q.party.id);if(!l)mates.set(q.party.id,l=new Map());l.set(q.party.m,q.p)}
  for(const q of all){
    if(q.hp<=0&&!q.p.dead)q.die()
    if(!q.view||q.p.dead)continue
    const n=base.go?.(q)||next(q.view,q.party.m,q.p,mates.get(q.party.id),g.now)
    if(n.to){const d=Math.hypot(n.to.x-q.p.x,n.to.z-q.p.z),k=Math.min(1,1.9/d);if(d>(n.near||.5)){q.p.x+=(n.to.x-q.p.x)*k;q.p.z+=(n.to.z-q.p.z)*k}}
    if(n.act)q.ask({mission:{act:n.act}})
  }
  for(const q of all)g.engine.stepped(q.p)
  const v=all[0].view,kind=v&&!v.result?v.step+'/'+v.part:'end',a=performance.now(),b0=bytes;missionTick(g.w,g.now);const ms=performance.now()-a;took.push(ms);(kinds[kind]??=[]).push(ms);bps=Math.max(bps,bytes-b0);g.read()
}
const at=(l,f)=>{const s=[...l].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(s.length*f))].toFixed(2)},secs=(g.now-t0)/1000
console.log(`${o.parties} parties of ${o.each}: ${secs} s played, ${all.filter(q=>q.ends[0]?.euros).length}/${all.length} paid`)
console.log(`a round (every 250 ms): p50 ${at(took,.5)} ms, p95 ${at(took,.95)} ms, p99 ${at(took,.99)} ms, most ${at(took,1)} ms; ${(took.reduce((a,b)=>a+b)/secs/10).toFixed(2)} % of a core`)
console.log(`sent: ${(bytes/secs/all.length/1024).toFixed(2)} KB/s and ${(messages/secs/all.length).toFixed(1)} messages/s to each player; the largest round ${(bps/1024).toFixed(0)} KB`)
console.log('by part, p95 ms: '+Object.entries(kinds).map(([k,l])=>k+' '+at(l,.95)).join(', '))
g.done()
