// B2012: goes ten ways with the companions of a mission, on a real page with the keys a player has, and tells whether they came
// along: how far behind they were at most, where they are in the end, and how often they had to be brought after unseen.
//   node --import ./dev/mission-ways.mjs server.mjs     the server: DEBUG=1 GRAFFITI_DB=:memory: APARTMENT_DB=:memory:
//   node dev/mission-ways.mjs --url http://127.0.0.1:8890 [--only trepp,uks] [--shots dir] [--renderer webgpu|webgl]
// In the server this file only adds a mission that begins and ends nowhere, at the place named in .debug/way.json.
import {parseArgs} from 'node:util'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {missions} from '../public/missions.js'
const file=new URL('../.debug/way.json',import.meta.url),place=()=>{try{return JSON.parse(readFileSync(file,'utf8'))}catch{return {x:0,z:0}}}
const def=at=>({id:'tee',debug:true,title:'Tee',line:'Kaaslased tulevad kaasa.',start:{...at,label:'siin'},pay:0,with:['rasmus','liis'],steps:[{id:'a',text:'Mine',cp:at,do:[{kind:'reach',text:'Mine',at:{x:at.x+250,z:at.z+250},r:4}]}]})
Object.defineProperty(missions,'tee',{enumerable:false,configurable:true,get:()=>def(place())})
if(process.argv[1]?.endsWith('mission-ways.mjs'))await main()
async function main(){
const {values:o}=parseArgs({options:{url:{type:'string'},only:{type:'string'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}}),only=o.only?.split(',')
const {launch,open}=await import('./shots.mjs'),sleep=ms=>new Promise(r=>setTimeout(r,ms))
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch({webgpu:o.renderer==='webgpu'}),errors=[]
const {page}=await open(browser,o.url,{size:[1200,760],renderer:o.renderer,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'ways')
page.on('pageerror',e=>errors.push(e.message))
await page.evaluate(async()=>{
  window.g=await import('./game.js');window.V=await import('./venues.js');window.K=await import('./kaarsild-rules.js');window.R=await import('./rides.js')
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('ways');g.p.input=g.net.now();g.stats.health=100;g.stats.money=500},100)
  // Every tenth of a second where the companions are drawn.
  window.log=[];setInterval(()=>{if(!window.watching)return;const e=g.p.ride||g.p.bus?0:g.p.y;for(const c of test.mission.companions()){
    const q=test.mission.sample(c.id,g.net.now(),.05),in_=c.st==='seat'||c.st==='bus';log.push([c.id,q?.more?.r||'city',c.seen,Math.hypot(c.x-g.p.x,c.z-g.p.z),e?c.y-e:0,q?.more?.h||0,c.st,!in_&&c.seen&&g.p.room==='city'&&test.mission.shut(c.x,c.z,c.y),g.p.room])}},100)
})
const ev=(f,a)=>page.evaluate(f,a)
const land=async(x,z)=>{await ev(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:200});await sleep(400)}
const me=()=>ev(()=>({x:g.p.x,y:g.p.y,z:g.p.z,room:g.p.room}))
// Walks with W towards x,z like somebody with the keys.
async function walk(x,z,{near=.5,ms=15000,run,jump}={}){
  if(run)await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyW');let ok=false,hop=0
  for(const end=Date.now()+ms;Date.now()<end&&!ok;){ok=await ev(([x,z,near])=>{g.p.a=Math.atan2(g.p.x-x,g.p.z-z);return Math.hypot(g.p.x-x,g.p.z-z)<near},[x,z,near]);if(jump&&Date.now()>hop){hop=Date.now()+700;await page.keyboard.press('Space',{delay:40})}if(!ok)await sleep(30)}
  await page.keyboard.up('KeyW');if(run)await page.keyboard.up('ShiftLeft');await sleep(100);return ok
}
const press=()=>ev(()=>{g.G.promptAt=0;g.runPrompt();const t=g.G.action?.label;g.G.action?.fn();return t})
async function begin(){ // the mission, here
  await ev(()=>{if(test.mission.view)test.mission.leave()});await sleep(700)
  const at=await me();writeFileSync(file,JSON.stringify({x:at.x,z:at.z}))
  await ev(async d=>{const {missions}=await import('./missions.js');Object.defineProperty(missions,'tee',{enumerable:false,configurable:true,value:d});test.mission.send({start:'tee'})},JSON.parse(JSON.stringify(def({x:at.x,z:at.z}))))
  await page.waitForFunction(()=>test.mission.view&&test.mission.companions().length===2,null,{timeout:15000,polling:100});await sleep(1500);await ev(()=>{log.length=0;window.watching=true})
}
const local=(x,z)=>ev(([u,v])=>V.spot([u,v]),[x,z]),inside=async(u,v,o)=>{const q=await local(u,v);return walk(q.x,q.z,{near:.35,...o})}
const ways={
  trepp:['stairs, two floors down inside a house and up one',async()=>{const q=await local(-6,4);await land(q.x,q.z);await ev(()=>new Promise(r=>{const t=setInterval(()=>{if(test.core?.ready){clearInterval(t);r()}},100)}))
    await begin();await inside(-7.9,4);await inside(-7.9,8.2);await inside(-9.2,8.2);await inside(-9.2,4);await inside(-7.9,4);await inside(-7.9,8.2);await inside(-9.2,8.2);await inside(-9.2,4);const top=(await me()).y;await inside(-9.2,8.2);await inside(-7.9,8.2);await inside(-7.9,4);return 'up to '+top.toFixed(1)+' m'}],
  valja:['indoors to outdoors, by a house\'s street door',async()=>{const q=await local(2,0);await land(q.x,q.z);await sleep(1500);await begin();await inside(5.5,0);await inside(15,0);await inside(24,3);return ''}],
  uks:['the door of a shopping centre, in and out',async()=>{
    await land(1153.7,238.5);const f=await ev(()=>test.mall.doors.tammsaare);await walk(f.x,f.z,{near:1.2,ms:9000});await begin()
    const t=await press();await page.waitForFunction(()=>g.p.room!=='city',null,{timeout:8000}).catch(()=>{});const r=(await me()).room;const s=await me();await walk(s.x+5,s.z,{ms:3500});await sleep(3500);await ev(()=>{g.p.a+=Math.PI});await sleep(900);await page.waitForFunction(()=>test.mission.companions().every(c=>c.seen),null,{timeout:15000,polling:200}).catch(()=>{});if(o.shots)await page.screenshot({path:o.shots+'/uks-sees.jpg',type:'jpeg',quality:90})
    if(await ev(()=>test.mission.companions().some(c=>!c.seen)))throw Error('they are not in the room '+JSON.stringify(await ev(()=>[g.p.room,g.net.players?.length,test.mission.sample(101,g.net.now(),.05)])))
    await ev(async()=>(await import('./rooms.js')).exit());await sleep(1000);const e=await me();await walk(e.x+6,e.z+6,{ms:4000});return `${t} → ${r} → ${(await me()).room}`}],
  auto:['a car: in, 200 m along the street, out',async()=>{await land(-2602,-411);await begin()
    await ev(()=>{const {p,net,G}=g,id='way:'+net.id,o={type:'Car',id,x:p.x,z:p.z,a:-1.4,wear:0,tyres:0,color:0x7d3f4b,owner:net.id};net.change({['ride:'+id]:o},()=>{p.ride='Car';G.rideId=id;Object.assign(p,{a:o.a,wear:0,tyres:0,speed:0,color:o.color})})})
    await page.waitForFunction(()=>g.p.ride==='Car');await sleep(4000);const n=await ev(()=>test.mission.companions().filter(c=>c.st==='seat').length)
    await page.keyboard.down('KeyW');await sleep(5000);await page.keyboard.up('KeyW');await page.keyboard.down('KeyS');await page.waitForFunction(()=>Math.abs(g.p.speed)<1,null,{timeout:8000,polling:30}).catch(()=>{});await page.keyboard.up('KeyS');await sleep(400);if(o.shots)await page.screenshot({path:o.shots+'/auto-sees.jpg',type:'jpeg',quality:90})
    const t=await press();await sleep(800);const e=await me();await walk(e.x+5,e.z+5,{ms:3000});return n+' of 2 in the seats; '+t}],
  tramm:['a tram: in, one stop on, out',async()=>{await land(1900,715);let v=null
    for(let i=0;i<220&&!v;i++){v=await ev(()=>{const v=g.town.transit.live.find(v=>v.kind===4&&v.wait>6);return v&&{id:v.id,x:v.x,z:v.z,a:v.a}});if(!v)await sleep(500)}
    if(!v)throw Error('no tram');const s=[v.x+Math.cos(v.a)*4,v.z-Math.sin(v.a)*4];await ev(([x,z])=>{Object.assign(g.p,{x,z,y:g.floor(x,z)+.09})},s);await begin()
    await ev(id=>{const v=g.town.transit.ride(id);test.busride.board(v);document.querySelector('dialog[open]')?.close()},v.id);await sleep(3000);const n=await ev(()=>[g.p.bus,test.mission.companions().filter(c=>c.st==='bus').length]);if(o.shots)await page.screenshot({path:o.shots+'/tramm-sees.jpg',type:'jpeg',quality:90})
    const a=await me();for(let i=0;i<8;i++){await ev(()=>test.busride.hop());await sleep(1200)}const b=await me();await ev(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();const v=g.G.passenger;g.G.passenger=null;g.G.ticket=null;if(v){v.rider=false;const x=v.x+Math.cos(v.a)*2.6,z=v.z-Math.sin(v.a)*2.6;Object.assign(g.p,{x,z,y:g.floor(x,z)+.09})}});await sleep(1500);const e=await me();await walk(e.x+3,e.z+3,{ms:3000});return `${n[1]} of 2 in ${n[0]}, ${Math.round(Math.hypot(a.x-b.x,a.z-b.z))} m`}],
  sild:['a footbridge over the river (Kaarsild)',async()=>{const at=(s,v)=>ev(([s,v])=>K.world(s,v),[s,v]);let q=await at(-12,2);const l=await ev(()=>K.long);await land(q.x,q.z);await begin();for(const s of [0,l*.33,l*.66,l,l+10]){q=await at(s,2);await walk(q.x,q.z,{near:1.5,ms:25000,run:true})}return ''}],
  aed:['over a fence, climbing',async()=>{await land(...fence.land);const f=await ev(find,{h:[.9,1.7]});if(!f)throw Error('no fence');await ev(([x,z])=>{Object.assign(g.p,{x,z,y:g.floor(x,z)+.09})},f.from);await sleep(400);await begin();const ok=await walk(...f.to,{jump:true,ms:9000});return `${f.h.toFixed(1)} m high, over: ${ok}`}],
  pilu:['a gap one body wide, between parked cars',async()=>{await land(...gapAt);const f=await ev(gapOf);if(!f)throw Error('no gap');await ev(([x,z])=>{Object.assign(g.p,{x,z,y:g.floor(x,z)+.09})},f.from);await sleep(400);await begin();const ok=await walk(...f.to,{ms:9000,near:.7});return `${f.wide.toFixed(2)} m wide, through: ${ok}`}],
  ulekaik:['over a street, across the traffic',async()=>{await land(1880,700);const f=await ev(()=>{const t=g.town.current(g.p.x,g.p.z);let best=null;for(const w of t.ways)if(w.width>=8&&!w.bridge)for(let i=1;i<w.line.length;i++){const [a,b]=w.line[i-1],[c,d]=w.line[i],l=Math.hypot(c-a,d-b),x=(a+c)/2,z=(b+d)/2,D=Math.hypot(x-g.p.x,z-g.p.z),u=(d-b)/l,v=-(c-a)/l,r=w.width/2+4;const free=k=>!test.mission.shut(x+u*r*k,z+v*r*k,g.floor(x+u*r*k,z+v*r*k));if(l>15&&(!best||D<best.D)&&free(1)&&free(-1))best={D,w:w.width,from:[x+u*r,z+v*r],to:[x-u*r,z-v*r]}}return best});await ev(([x,z])=>{Object.assign(g.p,{x,z,y:g.floor(x,z)+.09})},f.from);await sleep(300);await begin();const ok=await walk(...f.to,{ms:12000,run:true});return `${f.w} m wide, over: ${ok}`}],
  nolv:['the steps and the slope of Patkuli',async()=>{await land(300,0);const g_=await ev(()=>{const l=[...g.town.tiles.values()].flatMap(t=>t.grades||[]).filter(q=>q.steps&&q.line?.length>1&&Math.hypot(q.line[0][0]-g.p.x,q.line[0][1]-g.p.z)<500);l.sort((a,b)=>Math.abs(b.line.at(-1)[2]-b.line[0][2])-Math.abs(a.line.at(-1)[2]-a.line[0][2]));l.sort((a,b)=>b.steps-a.steps);return l[0]?.line.map(q=>q.slice(0,3))});if(!g_)throw Error('no steps');if(g_[0][2]>g_.at(-1)[2])g_.reverse();const [a]=g_;await land(a[0],a[1]);await ev(([x,z,h])=>{Object.assign(g.p,{x,z,y:h+.09})},a);await sleep(300);await begin();const y=(await me()).y;for(const q of g_.slice(1))await walk(q[0],q[1],{near:.6,ms:20000});return 'climbed '+((await me()).y-y).toFixed(1)+' m'}]
}
const fence={land:[-40,1960]},gapAt=[-2680,-370]
// In the page: a thin wall with room on both sides; two parked cars with a body's width between them.
function find({h}){
  const y=(x,z)=>g.floor(x,z)
  let best=null
  for(const b of g.G.walls){if(b.line||!b.w)continue;const thin=b.w<b.d,t=Math.min(b.w,b.d),long=Math.max(b.w,b.d);if(t>.5||long<3)continue
    const ux=thin?b.c:b.s,uz=thin?-b.s:b.c,f=[b.x+ux*2.2,b.z+uz*2.2],e=[b.x-ux*2.2,b.z-uz*2.2],top=b.h-y(...f),d=Math.hypot(b.x-g.p.x,b.z-g.p.z)
    if(top<h[0]||top>h[1]||test.mission.shut(...f,y(...f))||test.mission.shut(...e,y(...e))||best&&best.d<d)continue
    best={d,h:top,from:f,to:e}}
  return best
}
function gapOf(){
  let best=null;const l=[...g.G.props,...g.G.walls].filter(b=>!b.line&&b.w>1.4&&b.w<2.6&&b.d>3&&b.d<6)
  for(const a of l)for(const b of l){if(a===b)continue;const dx=b.x-a.x,dz=b.z-a.z,u=dx*a.c-dz*a.s,v=dx*a.s+dz*a.c,wide=Math.abs(u)-(a.w+b.w)/2;if(Math.abs(v)>.8||wide<.95||wide>1.6)continue
    const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,k=a.d/2+2.4,f=[mx+a.s*k,mz+a.c*k],e=[mx-a.s*k,mz-a.c*k],y=g.floor(mx,mz);if([f,e,[mx,mz]].some(q=>test.mission.shut(...q,y)))continue
    const d=Math.hypot(mx-g.p.x,mz-g.p.z);if(!best||d<best.d)best={d,wide,from:f,to:e}}
  return best
}
let bad=0;const rows=[]
for(const [id,[what,go]] of Object.entries(ways)){
  if(only&&!only.includes(id))continue
  let note='';try{note=await go()}catch(e){note='NOT GONE: '+String(e.message).split('\n')[0].slice(0,200);bad++;rows.push([id,what,note]);console.log(id,note);await ev(()=>{window.watching=false});continue}
  await sleep(6000);const r=await ev(()=>{window.watching=false;return log})
  if(o.shots)await page.screenshot({path:`${o.shots}/${id}.jpg`,type:'jpeg',quality:90})
  const one=n=>{const l=r.filter(q=>q[0]===n),e=l.at(-1)||[];return {most:Math.max(...l.filter(q=>q[2]&&q[1]===q[8]).map(q=>q[3])),end:e[3],same:e[1]===e[8]&&e[2],up:e[4],hops:new Set(l.map(q=>q[5])).size-1,solid:l.filter(q=>q[7]).length,n:l.length}}
  const c=[one(101),one(102)],ok=c.every(q=>q.same&&q.end<7&&Math.abs(q.up)<1.6);if(!ok)bad++
  rows.push([id,what,note,ok,c]);console.log((ok?'ok   ':'BAD  ')+id.padEnd(8),what,'·',note,'·',c.map((q,i)=>`${['Rasmus','Liis'][i]}: at most ${q.most.toFixed(1)} m behind, in the end ${q.end?.toFixed(1)} m, brought ${q.hops}×, in something solid ${q.solid}/${q.n}`).join(' | '))
}
if(errors.length)console.log('page errors:\n'+[...new Set(errors)].join('\n'))
await browser.close();console.log(bad||errors.length?'VIGU '+(bad+errors.length):'KORRAS');process.exit(bad||errors.length?1:0)
}
