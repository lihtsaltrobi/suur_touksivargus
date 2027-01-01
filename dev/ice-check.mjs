// B2379: the winter road over the sea ice, in the game itself (docs/ice-road.md). Needs a server with DEBUG=1, which lets the check choose the winter.
//   node dev/ice-check.mjs <url> [folder] --only samad,murdub,kiirus,kinni,puude,pult,soit,kaal
// samad: two pages and one that comes later have the same ice, cracks and hole. murdub: a car that stands still, step by step until it is under
// water, and out again. kiirus: 32 and 60 km/h. kinni: shut, in summer, and the ferries' water. puude, pult: a piece of it by touch and by
// controller. soit: all of it there and back by keyboard (20 minutes; not in the default list). kaal: frame time and garbage at the shore.
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import * as R from '../public/ice-road-rules.js'
const args=process.argv.slice(2),at=args.indexOf('--only'),only=at<0?['samad','murdub','kiirus','kinni','puude','pult']:args[at+1].split(',')
const [url='http://localhost:9110',out='.debug/ice-check']=args.filter((a,i)=>!a.startsWith('--')&&i!==at+1||at<0),wait=ms=>new Promise(r=>setTimeout(r,ms))
mkdirSync(out,{recursive:true})
const {browser}=await launch({webgpu:true}),begun=Date.now();let bad=0
const r=(v,n=1)=>+Number(v).toFixed(n),say=(k,o)=>console.log(((Date.now()-begun)/1000).toFixed(0).padStart(4)+' s',k,typeof o==='string'?o:JSON.stringify(o)),check=(ok,name,o='')=>{if(!ok)bad++;say((ok?'korras  ':'VALE    ')+name,o)}
const join=async(name,more={})=>{
  const tab=more.touch?{newPage:async a=>(await browser.newContext({...a,hasTouch:true,isMobile:true})).newPage()}:browser
  const q=await open(tab,url,{size:[1000,600],time:'13:00',season:'winter',weather:'clear',renderer:'own',hud:true,'no-freeze':true,...more},name)
  await q.page.evaluate(async()=>{window.__cut?.stop?.('shots');const m=await import('./game.js');window.g={...m,G:m.G,p:m.p,net:m.net,w:m.w,town:m.town};window.__toasts=[];new MutationObserver(()=>{const t=document.getElementById('toast')?.textContent;if(t&&t!==window.__toasts.at(-1))window.__toasts.push(t)}).observe(document.body,{subtree:true,childList:true,characterData:true})})
  return q.page
}
const wish=(q,o)=>q.evaluate(o=>test.ice.wish(o),o)
const winter=(road={open:true,why:'',limit:3,next:0})=>{const n=Date.now();return {winter:{since:n-36e5,until:n+864e5},road,clear:true}}
// A page that is not in front may get no pictures from the browser, and then waits for ever.
const shot=async(q,path)=>{await q.bringToFront();await q.screenshot({path,timeout:30000}).catch(()=>say('pilti ei tulnud',path))}
const soon=(name,done)=>Promise.race([done,wait(30000).then(()=>{throw Error(name+': leht ei vasta 30 s')})])
const go=async(q,x,z,a=0)=>{await q.bringToFront();await soon('teleport',q.evaluate(([x,z,a])=>{debug.teleport(x,z,a)},[x,z,a]));await wait(700);await q.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:90000}).catch(()=>say('laadis kaua',''));await wait(1200);await soon('lõik',q.evaluate(()=>{window.__cut?.stop?.('shots')}))}
const on=(s,dir=1)=>{const q=R.spot(s,dir*R.off(s));return {x:q.x,z:q.z,a:dir>0?q.a:q.a+Math.PI}}
// A car under the player, as the game keeps one.
const car=(q,type,x,z,a)=>q.evaluate(([type,x,z,a])=>new Promise(res=>{const {p,net,G}=g,id='check:'+net.id+':'+Math.round(performance.now());net.change({['ride:'+id]:{type,id,x,z,a,wear:0,tyres:0,color:0x9b3a2c,owner:net.id}},()=>{p.ride=type;G.rideId=id;Object.assign(p,{x,z,a,speed:0});res(id)},()=>res(null))}),[type,x,z,a])
const out_=q=>q.evaluate(async()=>{if(g.p.ride)(await import('./rides.js')).dismount()})
const see=q=>q.evaluate(()=>({x:g.p.x,y:g.p.y,z:g.p.z,a:g.p.a,v:(g.p.speed||0)*3.6,ride:g.p.ride,hp:g.p.hp,...test.ice.me,goal:g.G.objective||'',id:g.G.goalId}))
const sheet=q=>soon('jää seis',q.evaluate(()=>{const s=test.ice.sheet;return {on:s.on,cracks:s.cracks.map(c=>[c.i,c.x,c.z,c.step]),holes:s.holes.map(h=>[h.i,h.x,h.z,h.r]),drawn:[...test.ice.marks.values()].filter(m=>m.mesh).length,road:test.ice.road.why}}))
const keys=['KeyW','KeyA','KeyS','KeyD'],held=new Map()
async function press(q,list){const was=held.get(q)||new Set();for(const k of keys){const want=list.includes(k);if(want&&!was.has(k)){await q.keyboard.down(k);was.add(k)}else if(!want&&was.has(k)){await q.keyboard.up(k);was.delete(k)}}held.set(q,was)}
// Steers along its own way of the road with the keys. kmh(s): the speed wanted; until(state): when to stop.
async function drive(q,dir,kmh,until,each=()=>{},use=press){
  await q.bringToFront()
  for(;;){
    const e=await see(q),l=R.locate(e.x,e.z,{s:0,d:0,far:0}),s=l.s;if(!e.ride||until(s,e))break
    const aim=on(Math.max(0,Math.min(R.length,s+dir*(9+Math.abs(e.v)*.28))),dir),want=Math.atan2(-(aim.x-e.x),-(aim.z-e.z)),off=Math.atan2(Math.sin(want-e.a),Math.cos(want-e.a)),v=kmh(s),list=[]
    if(e.v<v)list.push('KeyW');else if(e.v>v+7)list.push('KeyS')
    if(off>.025)list.push('KeyA');else if(off<-.025)list.push('KeyD')
    await use(q,list,off);await each(s,e,l);await wait(45)
  }
  await use(q,[],0)
}

const A=await join('Jäätester')
await wish(A,winter())
if(only.includes('samad')){
  const q=on(1200);await go(A,q.x,q.z,q.a);const B=await join('Teine');await go(B,q.x+6,q.z+3,q.a)
  await wish(A,{crack:[q.x-14,q.z,3,.7]});await wish(A,{hole:[q.x-26,q.z+4,1.6]});await wait(1600)
  const C=await join('Hiline');await go(C,q.x+3,q.z-5,q.a);await wait(1500)
  const [a,b,c]=[await sheet(A),await sheet(B),await sheet(C)];check(a.on&&a.cracks.length===1&&a.holes.length===1&&a.drawn===2,'pragu ja auk on',a);check(JSON.stringify(a)===JSON.stringify(b),'teine leht näeb sama');check(JSON.stringify(a)===JSON.stringify(c),'hiljem tulnu näeb sama')
  const same=await Promise.all([A,B,C].map(p=>p.evaluate(([x,z])=>[[0,0],[-14,0],[-26,4],[-26,7],[-40,40]].map(([u,v])=>+g.town.height(x+u,z+v).toFixed(2)),[q.x,q.z])));check(new Set(same.map(String)).size===1,'maapind sama kõigil',same[0])
  await shot(A,`${out}/samad-a.png`);await shot(C,`${out}/samad-c.png`);await C.context().close();await B.context().close()
}
if(only.includes('murdub')){
  await wish(A,winter());const q=on(1700);await go(A,q.x,q.z,q.a);const id=await car(A,'Estate',q.x,q.z,q.a);check(!!id,'autos',id||'');const t0=Date.now(),steps={};let e,low=0
  for(let i=0;i<400&&!steps.vees;i++){e=await see(A);const t=r((Date.now()-t0)/1000);if(e.stage&&!steps[e.stage]){steps[e.stage]=t;await shot(A,`${out}/murdub-${e.stage}.png`);say('samm '+e.stage,{t,rida:e.goal})}if(!e.ride||e.y< -15)steps.vees=t;low=Math.min(low,e.y);await wait(120)}
  check(steps[1]<steps[2]&&steps[2]<steps[3]&&steps.vees-steps[3]>2,'ragin, praod, murdumine, vesi',steps);await wait(700);await shot(A,`${out}/murdub-vees.png`);await wait(2500)
  e=await see(A);check(!e.ride,'inimene sai autost välja',{y:r(e.y,2),hp:e.hp});const sunk=await A.evaluate(id=>{const v=g.net.state['ride:'+id];return v?{sank:!!v.sank,x:v.x,z:v.z}:null},id);check(sunk?.sank||sunk===null,'auto on põhjas',sunk)
  // Out of the hole: swim straight on until the ice carries.
  await A.keyboard.down('KeyW');let up=0;for(let i=0;i<120&&!up;i++){await wait(150);const e=await see(A);if(e.y> -14.5)up=i*.15+.15}await A.keyboard.up('KeyW');check(up>0,'ronis august jääle',{s:r(up)});await shot(A,`${out}/murdub-valjas.png`)
}
if(only.includes('kiirus')){
  for(const [v,type,dir] of [[62,'Estate',1],[32,'Estate',1],[20,'Estate',1],[32,'Quad',1]]){
    await out_(A);await wish(A,winter());const q=on(1350,dir);await go(A,q.x,q.z,q.a);await car(A,type,q.x,q.z,q.a);const t0=Date.now();let top=0,why='',crack=0,goal=''
    await drive(A,dir,()=>v,s=>Date.now()-t0>17000||s>2700,(s,e)=>{if(e.strain>top){top=e.strain;why=e.why;goal=e.goal}if(e.stage>1&&!crack)crack=r((Date.now()-t0)/1000)});await shot(A,`${out}/kiirus-${type}-${v}.png`);say(type+' '+v+' km/h',{koormus:top,miks:why,praguS:crack,rida:goal})
    check(v===32&&type==='Estate'?top>.55&&why==='laine':top<.45,'jää '+(v===32&&type==='Estate'?'lainetab':'peab'))
  }
  await out_(A)
}
if(only.includes('kinni')){
  const gate=R.gates[0],p0=R.gatePoint(gate,-9,0);await wish(A,winter({open:false,why:'pime',limit:3,next:Date.now()+6e5}));await go(A,p0.x,p0.z,gate.a);await car(A,'Estate',p0.x,p0.z,gate.a);await wait(1500)
  await A.keyboard.down('KeyW');await wait(3500);await A.keyboard.up('KeyW');const e=await see(A),u=R.atGate(gate,e.x,e.z).u;check(u<0,'tõke peab kinni',{u:r(u)});await shot(A,`${out}/kinni.png`);await out_(A)
  const s=R.spot(700);await go(A,s.x,s.z);check((await see(A)).y> -14.5,'suletud tee jää kannab jalakäijat')
  await wish(A,{winter:null,road:null});await wish(A,{gone:true});await wait(1500);const w=await A.evaluate(async([x,z])=>{const S=await import('./sea.js');return {on:test.ice.sheet.on,why:test.ice.road.why,parts:test.iceRoad.parts.size,chunks:test.ice.chunks.size,y:g.town.height(x,z),vesi:S.inBay(g.town.current(x,z),x,z)}},[s.x,s.z]);check(!w.on&&w.why==='suvi'&&!w.parts&&!w.chunks&&w.vesi&&w.y< -14.7,'ilma jääta on vesi nagu enne',w);await wait(1500);await shot(A,`${out}/suvi.png`);await wish(A,winter())
}
if(only.includes('puude')){
  const T=await join('Puutuja',{touch:true,size:[844,390]}),q=on(1350);await go(T,q.x,q.z,q.a);await car(T,'Estate',q.x,q.z,q.a);await wait(1200)
  const stick=await T.evaluate(()=>{const e=document.querySelector('#pad .stick'),b=e?.getBoundingClientRect();return b&&[b.x+b.width/2,b.y+b.height/2,b.width]});check(!!stick,'pulk on näha',stick||'')
  // One thumb steers, the other is on the pedal (Gaas) or off it.
  const cdp=await T.context().newCDPSession(T),[x,y]=stick||[0,0],gas=await T.evaluate(()=>{const b=[...document.querySelectorAll('#pad button')].find(b=>/Gaas/.test(b.textContent))?.getBoundingClientRect();return b?[b.x+b.width/2,b.y+b.height/2]:[0,0]})
  let down=false;const hands=(type,to,pedal)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:to,y,id:1},...pedal?[{x:gas[0],y:gas[1],id:2}]:[]]});await hands('touchStart',x,false)
  const t0=Date.now();let v=0;await drive(T,1,()=>60,s=>Date.now()-t0>14000,(s,e)=>{v=Math.max(v,e.v)},async(_,list,off)=>{const to=x-Math.max(-1,Math.min(1,off*5))*50,want=list.includes('KeyW');if(want!==down){await hands(want?'touchStart':'touchEnd',to,want);down=want}await hands('touchMove',to,down)})
  await shot(T,`${out}/puude.png`);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const e=await see(T),l=R.locate(e.x,e.z,{s:0,d:0,far:0});check(l.s>1440&&R.aside(l)<5,'puutega mööda teed',{s:r(l.s),kõrval:r(R.aside(l)),kmh:r(v)});await T.context().close()
}
if(only.includes('pult')){
  const P=await join('Puldiga',{init:plug}),h=hand(P),q=on(1350);await go(P,q.x,q.z,q.a);await car(P,'Estate',q.x,q.z,q.a);await h.press('A');await wait(800);const t0=Date.now();let v=0
  await drive(P,1,()=>60,s=>Date.now()-t0>14000,(s,e)=>{v=Math.max(v,e.v)},async(_,list,off)=>{await h.axes([-Math.max(-1,Math.min(1,off*4)),0]);await h.set('RT',list.includes('KeyW')?1:0);await h.set('LT',list.includes('KeyS')?.6:0)})
  await shot(P,`${out}/pult.png`);const e=await see(P),l=R.locate(e.x,e.z,{s:0,d:0,far:0});check(l.s>1440&&R.aside(l)<5,'puldiga mööda teed',{s:r(l.s),kõrval:r(R.aside(l)),kmh:r(v)});await P.context().close()
}
if(only.includes('soit')){
  await wish(A,winter());await out_(A);const fast=+(process.env.KMH||0)||68,near=(s,dir)=>R.seams.some(m=>(m.s-s)*dir> -14&&(m.s-s)*dir<(fast>100?200:110))
  for(const dir of [1,-1]){
    const from=dir>0?60:R.length-60,q=on(from,dir);await go(A,q.x,q.z,q.a);await car(A,'Coupe',q.x,q.z,q.a);const t0=Date.now();let top=0,side=0,said=0,last=0
    await drive(A,dir,s=>near(s,dir)?21:s<330||s>R.length-330?45:fast,s=>dir>0?s>R.length-45:s<45,async(s,e,l)=>{top=Math.max(top,e.strain);if(s>400&&s<R.length-400)side=Math.max(side,R.aside(l));if(Date.now()-said>30000){said=Date.now();say('tee peal',{s:Math.round(s),kmh:r(e.v,0),strain:e.strain,rida:e.goal})}if(Math.abs(s-last)>5500){last=s;await shot(A,`${out}/soit-${dir>0?'sinna':'tagasi'}-${Math.round(s/1000)}.png`)}})
    const e=await see(A),l=R.locate(e.x,e.z,{s:0,d:0,far:0}),toasts=await A.evaluate(()=>window.__toasts.slice(-3));check(!!e.ride&&(dir>0?l.s>R.length-60:l.s<60),(dir>0?'Rohukülast Heltermaale':'tagasi'),{min:r((Date.now()-t0)/60000),koormus:top,kõrvalM:r(side),teated:toasts});await out_(A)
  }
}
if(only.includes('kaal')){
  const q=on(700);await go(A,q.x,q.z,q.a);await wait(4000)
  say('pilt',await A.evaluate(async()=>{const t=[];let l=performance.now();await new Promise(r=>{const f=n=>{t.push(n-l);l=n;t.length<600?requestAnimationFrame(f):r()};requestAnimationFrame(f)});t.sort((a,b)=>a-b);const i=g.renderer?.info?.render;return {mediaan:+t[300].toFixed(2),p95:+t[570].toFixed(2),p99:+t[594].toFixed(2),joonistusi:i?.calls,kolmnurki:i?.triangles}}))
}
console.log(bad?'VIGU '+bad:'KORRAS');await browser.close();process.exit(bad?1:0)
