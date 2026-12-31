// B2108: a player's own waste firm played on real pages. The founding, the first contract and a whole round go by keys, fingers and a
// made-up controller through dev/waste-check.mjs --firm; here come the days after it: customers, somebody hired and seen at work, the
// traffic round their lorry, an underbid answered on the spot, the wages, the yard full of what the firm has bought, a friend's round.
//   node dev/waste-firm-check.mjs [--port 8643] [--only solo,touch,pad,days,growth,traffic,friend,walls] [--season summer] [--shots dir]
// It starts a server of its own whose clock stands at ten in the morning, for the staff work by day.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import * as R from '../public/waste-firm-rules.js'
import {inYard,yard,bayAt} from '../public/waste-firm-places.js'
const {values:o}=parseArgs({options:{port:{type:'string',default:'8643'},season:{type:'string',default:'summer'},only:{type:'string',default:'solo,touch,pad,days,growth,traffic,friend,walls'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const root=fileURLToPath(new URL('..',import.meta.url)),sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],H=3600e3,ok=(part,what,yes,more='')=>{console.log((yes?'  ok   ':'  VIGA ')+part+': '+what);if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
const hourOf=t=>+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'2-digit',hourCycle:'h23'}).format(t)
let by=0;while(hourOf(Date.now()+by)!==10)by+=H
const url='http://127.0.0.1:'+o.port,server=spawn(process.execPath,['--import','data:text/javascript,const real=Date.now;const by='+by+';Date.now=()=>real()+by','server.mjs'],{cwd:root,stdio:['ignore','ignore','pipe'],
  env:{...process.env,DEBUG:'1',MONEY_EARN_BURST:'60000',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',ELEVATION_DB:process.env.ELEVATION_DB||fileURLToPath(new URL('../elevation.sqlite',import.meta.url))}})
let said='';server.stderr.on('data',d=>{said=(said+d).slice(-3000)});process.on('exit',()=>server.kill())
let up=false;for(let i=0;i<300&&!up&&server.exitCode===null;i++){await sleep(200);up=await fetch(url).then(r=>r.ok,()=>false)}
if(!up){console.log('VIGA no server on port '+o.port+'\n'+said);process.exit(1)}
const only=o.only.split(',')
for(const part of only.filter(q=>['solo','touch','pad'].includes(q))){
  console.log('== '+part);const c=spawn(process.execPath,[fileURLToPath(new URL('./waste-check.mjs',import.meta.url)),'--url',url,'--firm','--part',part,'--season',o.season,'--time','10:00',...o.shots?['--shots',o.shots]:[]],{cwd:root,stdio:['ignore','inherit','inherit']})
  ok(part,'the first round of the firm',await new Promise(r=>c.on('exit',r))===0)
}
const rest=only.filter(q=>['days','growth','traffic','friend','walls'].includes(q)),{browser}=rest.length?await launch():{browser:null}
async function join(name,size=[1280,720]){
  const {page,errors}=await open({newPage:async a=>(await browser.newContext(a)).newPage()},url,{size,season:o.season,time:'10:00',weather:'clear','no-freeze':true,hud:true},name)
  page.setDefaultTimeout(8000);page.errors=errors;page.on('pageerror',e=>errors.push(e.message))
  await page.evaluate(async name=>{window.g=await import('./game.js');g.p.name=name;window.R=await import('./waste-firm-rules.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)
    window.told=[];const see=new MutationObserver(()=>{const t=document.querySelector('#toast,.toast,#notice')?.textContent;if(t&&told.at(-1)!==t)told.push(t)});see.observe(document.body,{childList:true,subtree:true,characterData:true})},name)
  page.until=async(e,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e))return true;await sleep(100)}return false}
  page.go=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await sleep(1600);await page.evaluate(a=>{g.p.a=a},a);await sleep(300)}
  page.at=async(x,z,a,ms=1600)=>{await page.evaluate(([x,z,a])=>{g.w.warp(x,z,a)},[x,z,a]);await sleep(ms)}
  page.view=()=>page.evaluate(()=>test.wasteFirm.live());page.prompt=()=>page.evaluate(()=>g.runPrompt()&&0||g.G.action?.label||'')
  page.fire=async(op,q={})=>{await page.until(`!test.wasteFirm.waiting`);await page.evaluate(([op,q])=>test.wasteFirm.send(op,q),[op,q]);await page.until(`!test.wasteFirm.waiting`);await sleep(150)}
  page.hurry=async (ms,bid)=>{await page.evaluate(o=>g.net.send({jaatmed:o}),{hurry:ms,bid});await sleep(350)}
  page.shot=async n=>{if(o.shots)await page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:88})}
  page.tab=async(t,n)=>{await page.evaluate(t=>test.wasteFirm.show(t),t);await sleep(900);if(n)await page.shot(n);await page.evaluate(()=>g.phoneApp.close?.(false));await sleep(300)}
  page.say=()=>page.evaluate(()=>told.slice(-4))
  await page.evaluate(async()=>{for(let i=0;i<14;i++){earning(g.stats,900,'game');await new Promise(r=>setTimeout(r,110))}g.net.send({prygi:{test:{rounds:2}}})});await sleep(300)
  return page
}
const facing=(from,to)=>Math.atan2(from.x-to.x,from.z-to.z),beside=(s,u,v)=>({x:s.x+u*Math.cos(s.a)+v*Math.sin(s.a),z:s.z-u*Math.sin(s.a)+v*Math.cos(s.a)})
const look=(page,from,to,ms)=>page.at(from.x,from.z,facing(from,to),ms)
const sign=async(page,n,kinds)=>{for(let i=0;i<14&&(await page.view()).deals.length<n;i++){const p=await page.evaluate(kinds=>{const b=test.wasteFirm.live(),d=R.dayNumber(b.day);return R.offers(b,d).find(p=>R.agrees(b,p,'tava',d)&&(!kinds||kinds.includes(R.byId[p].kind)))},kinds);if(p)await page.fire('sign',{p,price:'tava'});else await page.hurry(24*H)}}
const hire=async page=>{for(let i=0;i<4&&!(await page.view()).people.length;i++){const l=await page.evaluate(async()=>(await import('./business-staff.js')).candidates(test.wasteFirm.live(),g.net.now()).filter(q=>q.bad!=='late').map(q=>q.n));for(const n of l)if(!(await page.view()).people.length)await page.fire('hire',{n});if(!(await page.view()).people.length)await page.hurry(24*H)}}
// Days of the firm, one look every twenty hours.
const runs=async(page,n,till=()=>false)=>{for(let i=0;i<n;i++){const b=await page.view();if(till(b))break;if(b.rest)await page.fire('wake');else await page.fire('sort',{on:b.sort});if(b.till<40000)await page.fire('put',{n:600});if(b.chance)await page.fire('meet',{id:b.chance.id,way:'far'});if(b.deals.length<5)await sign(page,b.deals.length+1);await page.hurry(20*H)}}
const parts={
  async days(){
    const page=await join('Mari Prügi'),say=(w,y,m)=>ok('days',w,y,m),m=inYard(3,14)
    await page.go(m.x,m.z,yard.a);await page.evaluate(()=>test.wasteFirm.load(true));await page.until(`!!test.wasteFirm.skill`);await page.fire('found',{name:'Puhas Hoov',colour:3,sign:'kass',price:R.R.price});say('founded',!!await page.view(),await page.say())
    await page.fire('put',{n:900});await page.fire('put',{n:900});await sign(page,5);await sleep(800);say('five customers',(await page.view()).deals.length===5)
    await page.until(`test.wasteStreet.stood.length===1`);await look(page,inYard(1.5,14.5),inYard(-7,-8));await page.shot('d01-ou-firma')
    // The page with the route, and the same route on the big map.
    await page.tab('round','d02-ring');await page.evaluate(()=>test.wasteFirm.onMap(test.wasteFirm.chosen().ids));await sleep(2500);await page.keyboard.press('KeyM');await sleep(3500);await page.shot('d03-kaart');say('the round lies on the map',await page.evaluate(()=>g.w.trip.points.length>2),await page.evaluate(()=>g.w.trip.points));await page.keyboard.press('Escape');await sleep(600);await page.evaluate(()=>g.w.trip.points.length&&g.w.trip.letGo&&[...g.w.trip.points].forEach(q=>g.w.trip.letGo(q)))
    // Bins at a customer's wall and who stands there.
    const id=(await page.view()).deals.sort((x,y)=>R.byId[y.p].bins-R.byId[x.p].bins)[0].p,s=R.byId[id],eye=beside(s,-s.side*1.2,7);await page.go(eye.x,eye.z,facing(eye,s));say('the bins stand at the wall in the colour of the firm',await page.until(`test.wasteStreet.rows.has('${id}')`,20000));await page.until(`test.wasteStreet.cast.size>0`);await sleep(1500);await page.shot('d04-kastid')
    const c=await page.evaluate(id=>{const {x,z}=test.wasteStreet.beside(R.byId[id]);return {x,z}},id);await look(page,beside(s,-s.side*1.9,2.9),c);say('E speaks to the customer',/Räägi/.test(await page.prompt()),await page.prompt());await page.keyboard.press('KeyE');await sleep(1200);await page.shot('d05-klient');await page.keyboard.press('Escape');await sleep(400)
    // Somebody hired: their lorry goes its round by the clock.
    await hire(page);say('somebody hired',(await page.view()).people.length===1);await page.tab('people','d06-inimesed');let r=null;for(let i=0;i<60&&!r;i++){await page.hurry(10*60e3);r=await page.evaluate(()=>{const b=test.wasteFirm.live(),r=b.rounds.find(r=>r.who>0),w=r&&R.whereRound(r,g.net.now());return w?.at&&w.at!=='tip'&&r.ts[r.ts.findIndex(e=>g.net.now()<e)]-g.net.now()>8*60e3?{at:w.at,ids:r.ids}:null})}
    say('they are at a customer',!!r);if(r){const q=R.byId[r.at],v={x:q.lorry.x,z:q.lorry.z,a:q.lorry.a},e=beside(v,-5.5,8.5);await page.go(e.x,e.z,facing(e,v));say('their lorry stands there',await page.until(`test.wasteStreet.trucks.size>0`,20000));await sleep(2500);await page.shot('d07-auto-kliendi-juures');const e2=beside(v,6.5,-1);await look(page,e2,v,2500);await page.shot('d08-auto-kylg')
      const n=await page.evaluate(()=>{const count=o=>{let k=0;o?.traverseVisible(m=>{if(m.isMesh||m.isSprite)k+=Array.isArray(m.material)?m.material.length:1});return k};return {auto:count([...test.wasteStreet.trucks.values()][0]?.g),kastid:count([...test.wasteStreet.rows.values()][0]?.g)}});console.log('  draws '+JSON.stringify(n));say('a lorry in at most 16 draws',n.auto>0&&n.auto<=16,n)
      // It drives on by the clock: looked at from the side of its way.
      let go=null;for(let i=0;i<30&&!go;i++){const left=await page.evaluate(()=>{const r=test.wasteFirm.live().rounds.find(r=>r.who>0),t=g.net.now(),e=r?.ts.find(e=>t<e);return e?e-t:0});if(!left)break;await page.hurry(left+15e3);go=await page.evaluate(()=>{const b=test.wasteFirm.live(),r=b.rounds.find(r=>r.who>0),w=r&&R.whereRound(r,g.net.now());return w?.to?1:null})}
      const was=await page.evaluate(()=>{const c=[...test.wasteStreet.trucks.values()][0];return c&&[c.x,c.z]});await sleep(4000);const is=await page.evaluate(()=>{const c=[...test.wasteStreet.trucks.values()][0];return c&&[c.x,c.z,c.lag,c.stop,c.v]});await page.shot('d09-teel');say('it drives on',!!go,[was,is]);console.log('  on its way: '+JSON.stringify([was,is]))}
    // Days: the wage falls due, an underbid comes, everything is bought.
await runs(page,8);let bid=null;for(let i=0;i<5&&!bid;i++){const v=await page.view(),q=v.deals.sort((x,y)=>R.byId[y.p].bins-R.byId[x.p].bins)[0];if(!q){await sign(page,3);continue}await page.hurry(1000,q.p);bid=(await page.view()).deals.find(d=>d.bid);if(!bid)console.log('  no bid: '+JSON.stringify([q,(await page.view()).lost,(await page.view()).rest]))}
    const book=(await page.view()).book||[];say('wages were paid and customers paid',book.some(l=>l.kind==='wage'&&l.cents<0)&&book.some(l=>l.kind==='sales'&&l.cents>0),book.slice(0,8));await page.tab('till','d10-raha');say('Kolm Kotti has bid under one',!!bid)
    if(bid){await page.tab('now','d11-pakkumine');const q=R.byId[bid.p],e=beside(q,q.side*1,6.5);await page.go(e.x,e.z,facing(e,q));await page.until(`test.wasteStreet.cast.size>1`,15000);await sleep(1500);await page.shot('d12-kolk');const c=await page.evaluate(id=>{const {x,z}=test.wasteStreet.beside(R.byId[id]);return {x,z}},bid.p),had=(await page.view()).deals.find(d=>d.p===bid.p).price;await look(page,beside(q,-q.side*1.9,2.9),c);await page.keyboard.press('KeyE');await sleep(1300);await page.shot('d13-raagib');await page.locator('button:visible',{hasText:'Meie käime'}).first().click();await sleep(900);const d=(await page.view()).deals.find(d=>d.p===bid.p);say('a word on the spot keeps the customer at the same price',d&&!d.bid&&d.price===had,d)}
    return page
  },
  // What the firm buys, and the yard with all of it.
  async growth(){
    const page=await join('Rikas Prügi'),say=(w,y,m)=>ok('growth',w,y,m),m=inYard(2,14);await page.go(m.x,m.z,yard.a);await page.evaluate(()=>test.wasteFirm.load(true));await page.until(`!!test.wasteFirm.skill`);await page.fire('found',{name:'Kuldne Kott',colour:5,sign:'kroon',price:R.R.price})
    await sign(page,6,['maja','pood']);await hire(page);await page.fire('sort',{on:true})
    for(const [op,q] of [['kit',{id:'press'}],['kit',{id:'tookoda'}],['buy',{type:'uus',price:R.R.lorries.uus.price}],['buy',{type:'vana',price:R.R.lorries.vana.price}]]){await runs(page,110,b=>b.till>=(q.price||80000)+20000&&!b.rest);await page.fire(op,q);console.log('  '+op+' '+JSON.stringify(q)+' '+JSON.stringify((await page.say()).slice(-1)))}
    say('three lorries and two things',(await page.view()).lorries.length===3&&(await page.view()).kit.length===2,await page.say());await runs(page,30,b=>b.store.paber>R.heapOf(b)*.6)
    await page.until(`test.wasteStreet.stood.length>1`,5000);console.log('  stand in the yard: '+await page.evaluate(()=>test.wasteStreet.stood.length))
    const v=await page.view();say('heaps lie in the yard',v.store.paber>20,v.store);await look(page,inYard(2.5,15),inYard(-1,-8),2500);await page.shot('d14-ou-taies');await look(page,inYard(8,-5),inYard(8,-14),1200);await page.shot('d15-hunnikud');await look(page,inYard(-13,9),inYard(-3,1),1200);await page.shot('d16-autod');await page.tab('yard','d17-ou-leht')
    const had=v.till,k='paber',c2=await page.evaluate(k=>R.sellOf(k,R.dayNumber(test.wasteFirm.live().day)),k);await page.fire('trade',{k,price:c2});say('a heap sold',(await page.view()).till>had,await page.say());return page
  },
  // The city's cars round a lorry of the staff: one that stands where most of them pass, then one that drives. How long the longest stood still.
  async traffic(){
    const page=await join('Vaatleja'),say=(w,y,m)=>ok('traffic',w,y,m),cars=(ms,near,own)=>page.evaluate(([ms,near,own])=>new Promise(done=>{const held=new Map(),seen=new Set(),was=new Map();let most=0,n=0,who=null;const t=setInterval(()=>{const c=own&&[...test.wasteStreet.trucks.values()][0],at=c||g.p;for(const o of g.town.about.cars){const q=o.actor.position,b=was.get(o);was.set(o,[q.x,q.z]);if(o.off||Math.hypot(q.x-at.x,q.z-at.z)>near){held.delete(o);continue}seen.add(o);const h=b&&Math.hypot(q.x-b[0],q.z-b[1])<.1?(held.get(o)||0)+.5:0;held.set(o,h);if(h>most){most=h;who=[o.actor.name||o.type,+(q.x-at.x).toFixed(1),+(q.z-at.z).toFixed(1),+(o.actor.rotation.y-(c?.a||0)).toFixed(2),o.speed]}}if(++n>=ms/500){clearInterval(t);done({cars:seen.size,longest:most,who,lag:c?.lag})}},500)}),[ms,near,own])
    await page.evaluate(()=>test.wasteFirm.load(true));await page.until(`!!test.wasteFirm.skill`);await page.fire('found',{name:'Ei Sega',colour:7,sign:'kruvi',price:R.R.price});const best={s:R.byId.saun} // of the eighteen places the one in a street that cars use
    // A lorry of somebody else's staff set there, as the server would tell of it.
    await page.go(best.s.lorry.x+7,best.s.lorry.z+4,0);await page.evaluate(p=>{const t=g.net.now();test.wasteStreet.receive({me:test.wasteStreet.me,firms:[{k:99,name:'Võõras Vedu',colour:1,sign:'kruvi',seed:5,open:0,ids:[p],full:[p],bids:[],rounds:[{i:1,m:1,type:'vana',n:1,ids:[p],at:t-1e6,ts:[t-5e5,t+3e6,t+4e6,t+5e6,t+6e6]}]}]})},best.s.id);say('a strange lorry stands there',await page.until(`test.wasteStreet.trucks.size>0`,15000));const busy=await cars(100000,40,true);console.log('  standing where cars pass '+JSON.stringify(busy));await page.shot('t00-seisab');say('nobody stands long behind it',busy.longest<45,busy);await page.evaluate(()=>test.wasteStreet.receive({me:test.wasteStreet.me,firms:[]}))
    for(let i=0;i<30&&!(await page.view()).deals.length;i++){const p=best.s.id,may=await page.evaluate(p=>{const b=test.wasteFirm.live(),d=R.dayNumber(b.day);return R.offers(b,d).includes(p)&&['tava','odav'].find(k=>R.agrees(b,p,k,d))},p);if(may)await page.fire('sign',{p,price:may});else break}
    if(!(await page.view()).deals.length)await sign(page,2);await hire(page);await page.go(best.s.lorry.x+7,best.s.lorry.z+4,0);const id=(await page.view()).deals[0].p;if(id!==best.s.id){const l=R.byId[id].lorry;await page.go(l.x+7,l.z+4,0)}
    const step=async to=>{for(let i=0;i<40;i++){const o=await page.evaluate(()=>{const r=test.wasteFirm.live().rounds.find(r=>r.who>0),t=g.net.now(),w=r&&R.whereRound(r,t),e=r?.ts.find(e=>t<e);return w&&{at:w.at,to:w.to,left:e-t}});if(!o)await page.hurry(20*60e3);else if(to(o))return true;else await page.hurry(o.left+3000)}return false}
    say('it stands at the customer',await step(o=>o.at===id));await page.until(`test.wasteStreet.trucks.size>0`,15000);const before=await cars(1000,40),st=await cars(75000,40,true);console.log('  standing '+JSON.stringify(st));await page.shot('t01-seisab');say('nobody stands long behind one that stands',st.longest<45,st)
    say('it drives to the tip',await step(o=>o.to==='tip'));const legAt=()=>page.evaluate(id=>{const r=test.wasteFirm.live().rounds.find(r=>r.who>0),i=r.ts.findIndex(e=>g.net.now()<e),from=r.ts[i-1]||r.at,all=r.ts[i]-from;return {from,all,f:(g.net.now()-from)/all,last:r.ids.at(-1),to:R.whereRound(r,g.net.now())}},id)
    let l=await legAt();if(l.f<.3)await page.hurry((.3-l.f)*l.all);l=await legAt();const mid=await page.evaluate(([id,f])=>test.wasteStreet.along(test.wasteStreet.leg(id,'tip',0),f),[l.last,l.f+60e3/l.all]);console.log('  '+JSON.stringify([l,mid]));await page.go(mid.x+9,mid.z+4,0);say('it comes along',await page.until(`[...test.wasteStreet.trucks.values()].some(c=>Math.hypot(c.x-g.p.x,c.z-g.p.z)<70)`,150000));console.log('  '+JSON.stringify([await legAt(),await page.evaluate(()=>[...test.wasteStreet.trucks.values()].map(c=>[c.x,c.z,c.lag,c.stop,c.v]))]));await page.evaluate(()=>{const c=[...test.wasteStreet.trucks.values()][0]||g.p;g.p.a=Math.atan2(g.p.x-c.x,g.p.z-c.z)})
    await page.until(`[...test.wasteStreet.trucks.values()].some(c=>Math.hypot(c.x-g.p.x,c.z-g.p.z)<24)`,30000);await page.evaluate(()=>{const c=[...test.wasteStreet.trucks.values()][0]||g.p;g.p.a=Math.atan2(g.p.x-c.x,g.p.z-c.z)});await sleep(120);await page.shot('t02-soidab');const mv=await cars(40000,45,true);console.log('  driving '+JSON.stringify(mv));await page.shot('t03-soidab');say('nobody stands long behind one that drives',mv.longest<45,mv);return page
  },
  // Another player drives a round of the firm and gets a share; the owner's till gets the rest.
  async friend(){
    const a=await join('Omanik'),b=await join('Sõber'),say=(w,y,m)=>ok('friend',w,y,m),q=inYard(9.4,13.2);await a.go(inYard(3,12).x,inYard(3,12).z,0);await a.evaluate(()=>test.wasteFirm.load(true));await a.until(`!!test.wasteFirm.skill`);await a.fire('found',{name:'Kahekesi',colour:6,sign:'kroon',price:R.R.price});await sign(a,2);await a.fire('open',{on:true});await sleep(600)
    await b.go(q.x,q.z,yard.a+Math.PI);say('the other sees who looks for a driver',await b.until(`test.wasteStreet.list.some(f=>f.open&&f.full.length)`,15000));await b.bringToFront();say('E at the board',/otsib sõitjat/.test(await b.prompt()),await b.prompt());await b.keyboard.press('KeyE');await sleep(900);await b.shot('f01-tahvel');await b.locator('button:visible',{hasText:'Kahekesi'}).first().click();say('the round is theirs',await b.until(`!!test.waste.mine()?.v.own`),await b.say());await sleep(1500);await look(b,inYard(-4,11),bayAt(0));await b.shot('f02-sobra-auto')
    say('the owner sees it',await a.until(`test.wasteFirm.live().rounds.some(r=>r.who===-2)`));await a.bringToFront();await a.tab('round','f03-omaniku-ring');await b.bringToFront();await b.evaluate(()=>g.net.send({prygi:{quit:true}}));say('given up: nothing is lost',await a.until(`!test.wasteFirm.live().rounds.length`)&&(await a.view()).deals.length===2);await b.context().close();return a
  },
  async walls(){
    const page=await join('Sein'),q=inYard(0,-3);await page.go(q.x,q.z,0);await sleep(2500);await page.evaluate(()=>test.wasteFirm.load(true));await page.until(`!!test.wasteFirm.skill`);await page.fire('found',{name:'Seinad',colour:1,sign:'kruvi',price:R.R.price});for(const id of ['press','tookoda']){await page.fire('put',{n:900});await page.fire('kit',{id})}await sleep(1500)
    const l=await page.evaluate(async([x,z])=>(await import('./walk-through.js')).throughs({x,z}),[q.x,q.z]);console.log('  yard: '+l.length+' '+JSON.stringify(l.slice(0,12)));ok('walls','nothing in the yard is walked through',!l.filter(o=>/firma|Prügi|waste/i.test(JSON.stringify(o))).length,l.slice(0,8));return page
  }
}
const t0=Date.now()
for(const n of rest)try{console.log('== '+n);const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.context().close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/waste-firm-check.mjs:\d+:\d+/)||''))}
for(const b of bad)console.log('  '+b.slice(0,900))
console.log(said.split('\n').filter(l=>/Error/.test(l)).slice(-5).join('\n'));console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser?.close();server.kill();process.exit(bad.length?1:0)
