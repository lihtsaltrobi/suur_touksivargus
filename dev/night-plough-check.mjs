// B2280: the snow plough's night round played in the page: taken from the foreman, driven up and back with the real keys, a car scraped, one dug
// out, the tractor brought back and paid; the same beginning with a finger and with a controller alone; what a second player sees of it, at
// once, coming later and after the server was started again; the end when the snow melts and why there is no work in summer.
//   node dev/night-plough-check.mjs [--port 8680] [--only keys,phone,pad,walls,dig,restart] [--shots dir]
// It starts a server of its own whose clock stands a little after ten in the evening of a city day in winter.
import {parseArgs} from 'node:util'
import {mkdirSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {seasonAt} from '../public/calendar-rules.js'
import {cityMinutes} from '../public/clock.js'
import * as R from '../public/night-plough-rules.js'
import * as L from '../public/lumi-rules.js'
import {world,angleAt} from '../public/plough-ground-rules.js'
import {headingOf} from '../public/facing.js'
const {values:o}=parseArgs({options:{port:{type:'string',default:'8680'},only:{type:'string',default:'keys,phone,pad,walls'},shots:{type:'string'},street:{type:'string',default:'vasara'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],ok=(part,what,yes,more='')=>{console.log((yes?'  ok   ':'  VIGA ')+part+': '+what);if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
const root=fileURLToPath(new URL('..',import.meta.url)),db=root+'.debug/night-check.sqlite',url='http://127.0.0.1:'+o.port
// by: how far the server's clock is on: to a winter's evening, `at` city minutes.
function shift(at){let by=0;while(seasonAt(Date.now()+by)!=='winter'||seasonAt(Date.now()+by+6*3600e3)!=='winter')by+=3600e3;const m=cityMinutes(Date.now()+by);return by+((at-m+1440)%1440)/1440*45*60e3}
let server=null,said='',by=0
async function start(fresh,at){
  if(fresh){for(const x of ['','-wal','-shm'])rmSync(db+x,{force:true});by=shift(at)}
  server=spawn(process.execPath,['--import','data:text/javascript,const real=Date.now;const by='+Math.round(by)+';Date.now=()=>real()+by','server.mjs'],{cwd:root,stdio:['pipe','ignore','pipe'],env:{...process.env,DEBUG:'1',PORT:o.port,MIDDLE_FETCH:'1',GRAFFITI_DB:db,APARTMENT_DB:':memory:',ELEVATION_DB:root+'elevation.sqlite'}})
  server.stderr.on('data',d=>{said=(said+d).slice(-3000)})
  for(let i=0;i<300&&server.exitCode===null;i++){await sleep(200);if(await fetch(url).then(r=>r.ok,()=>false))return}
  throw Error('no server on port '+o.port+'\n'+said)
}
const stop=()=>new Promise(r=>{if(!server||server.exitCode!==null)return r();server.once('exit',r);server.kill()})
process.on('exit',()=>server?.kill())
const {browser}=await launch()
async function join(name,size=[1280,720],init){
  const small=size[1]<500||size[0]<500,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,season:'winter',time:'23:00',weather:'clear','no-freeze':true,hud:true,...init&&{init}},name)
  page.setDefaultTimeout(8000);page.errors=errors
  await page.evaluate(async()=>{window.g=await import('./game.js');window.Gr=await import('./plough-ground-rules.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');const st=g.stats.wanted||0;if(st>(window.stars||0)){console.log('STARS '+st+' '+JSON.stringify(Object.keys(g.stats).filter(k=>/crime|wanted/i.test(k)).map(k=>[k,g.stats[k]])));(window.why??=[]).push([st,Math.round(g.p.x),Math.round(g.p.z),document.querySelector('#toast')?.textContent])}window.stars=st;g.stats.health=100;g.p.input=g.net.now()},200)})
  page.until=async(e,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e))return true;await sleep(100)}return false}
  page.ready=()=>page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000)
  page.go=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.ready();await sleep(1600);await page.evaluate(a=>{g.p.a=a},a);await sleep(300)}
  page.at=async(x,z,a,ms=1600)=>{await page.evaluate(([x,z,a])=>{g.w.warp(x,z,a)},[x,z,a]);await sleep(ms)}
  page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'');page.goal=()=>page.evaluate(()=>g.G.objective||'')
  page.shot=async n=>{if(o.shots)await page.screenshot({path:o.shots+'/'+n+'.png'})};page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.pieces=id=>page.until(`(()=>{const q=test.night.near.get('${id}');return q?.known&&q.pieces.size>1&&[...q.pieces.values()].every(a=>a.ready&&!a.waiting)})()`,60000)
  // Steered as a hand does, by the real W that is held: only the heading is given, towards a point of the good way some metres on.
  page.steer=(id,dir,to,off=0)=>page.evaluate(([id,dir,to,off])=>new Promise(done=>{const R=test.night.R,s=R.byId[id];let n=0,stuck=0;const t=setInterval(()=>{const p=g.p,[u]=Gr.local(s,p.x,p.z);if((u-to)*dir>=0||++n>4500||p.ride!=='Tractor'){clearInterval(t);return done({u,n,ride:p.ride})}
    const [x,z]=Gr.world(s,u+dir*6,R.lane(s,u+dir*2.5,dir)+off),want=Math.atan2(p.x-x,p.z-z);let d=Math.atan2(Math.sin(want-p.a),Math.cos(want-p.a));p.a+=Math.max(-.035,Math.min(.035,d));stuck=Math.abs(p.speed)<.3?stuck+1:0;if(stuck>80){clearInterval(t);done({u,stuck:true,v:Gr.local(s,p.x,p.z)[1]})}},40)}),[id,dir,to,off])
  // Turned round at the end of the street, as a teleport of the machine: the three-point turn is no part of this check.
  page.put=async(id,u,dir)=>{const s=R.byId[id],[x,z]=world(s,u,R.lane(s,u,dir)),a=angleAt(s,u),h=headingOf(Math.cos(a)*dir,Math.sin(a)*dir);await page.evaluate(([x,z,a])=>Object.assign(g.p,{x,z,a,speed:0}),[x,z,h]);await sleep(700)}
  return page
}
const near=s=>{const b=R.bossAt(s),t=R.tractorAt(s),d=Math.hypot(t.x-b.x,t.z-b.z),x=b.x+(t.x-b.x)/d*1.7,z=b.z+(t.z-b.z)/d*1.7;return [x,z,Math.atan2(x-b.x,z-b.z)]}
const beside=s=>{const t=R.tractorAt(s);return [t.x-Math.cos(t.a)*1.9,t.z+Math.sin(t.a)*1.9,t.a]}
// What the foreman's window says, and its choices.
const windowText=async page=>{await page.until(`document.querySelector('#choose')`,4000);return page.evaluate(()=>[...document.querySelectorAll('.question-says,#choose')].map(d=>d.innerText).join(' ')+' '+(document.querySelector('#choose')?.parentElement?.innerText||'')+' '+document.body.innerText.slice(0,6000))}
const inside=page=>page.until(`g.p.ride==='Tractor'&&test.night.atWheel`,9000)
const share=(page,id)=>page.evaluate(id=>{const q=test.night.near.get(id);return test.night.R.done(q.s,q.g).share},id)
// What is drawn and not only reckoned: the height of the drawn snow over the ground at (u, v); the road's own surface lies at .074 (road-layers.js), so under that the road shows, from the corners of the pieces.
const drawn=(page,id,u,v)=>page.evaluate(([id,u,v])=>{const q=test.night.near.get(id),[x,z]=Gr.world(q.s,u,v);let best=null,d=.5;for(const a of q.pieces.values()){const m=a.mesh;if(!m)continue;const l=m.geometry.attributes.position.array;for(let i=0;i<l.length;i+=3){const e=Math.hypot(m.position.x+l[i]-x,m.position.z+l[i+2]-z);if(e<d){d=e;best=m.position.y+l[i+1]-g.floor(x,z)}}}return best},[id,u,v])
const same=(a,b,id)=>Promise.all([a,b].map(q=>q.evaluate(id=>Gr.sumOf({cells:test.night.near.get(id).g.cells,hit:0}),id))).then(l=>l[0]===l[1])

const parts={
  async keys(){
    await start(true,22*60+6);const id=o.street,s=R.byId[id],page=await join('Saha Mari'),say=(w,y,m)=>ok('keys',w,y,m),key=c=>page.keyboard.press(c)
    await page.go(...near(s));await page.pieces(id);await page.keyboard.press('Digit1');await sleep(1200);await page.shot('01-teemeister');say('the foreman is there',/Räägi · Teemeister/.test(await page.prompt()),await page.prompt())
    await key('KeyE');await page.until(`document.querySelector('#choose')`);await sleep(500);await page.shot('02-pakkumine');say('offers the work',/Võtan traktori/.test(await windowText(page)),await windowText(page));await page.locator('#choose button',{hasText:'Võtan traktori'}).click();say('the round is on',await page.until(`test.night.mine?.id==='${id}'`),await page.evaluate(()=>test.night.last));const had=await page.cash()
    await sleep(700);say('the line says what next',/^Istu linna traktorisse/.test(await page.goal()),await page.goal());await page.at(...beside(s),900);await key('KeyE');say('at the wheel',await inside(page),[await page.prompt(),await page.evaluate(()=>[g.p.ride,g.G.rideId])]);await sleep(1800);await page.shot('03-tanav-enne')
    await key('KeyG');say('G lowers the blade',await page.evaluate(()=>g.p.blade===2));const w=await page.keyboard.down('KeyW');void w
    await page.steer(id,1,16);await page.shot('04-lykkab');const one=await page.steer(id,1,s.digs[0].u-9);await page.shot('05-auto-lume-all');say('the keys plough',await share(page,id)>.02,one);{const l=await Promise.all([[20,1.2],[20,-1.6]].map(([u,v])=>drawn(page,id,u,v)));say('behind the blade the street is drawn bare, beside it white',l[0]!==null&&l[0]<.074&&l[1]>.074+.08,l)}say('the line goes with it',/^Lükka lumi paremale/.test(await page.goal()),await page.goal())
    // A car at the kerb on the way back is scraped on purpose; before it the rest of this side.
    await key('Comma');await sleep(600);await page.steer(id,1,s.len*.3);await page.shot('06-kabiinist');await key('Comma');const up=await page.steer(id,1,s.len+3);await page.keyboard.up('KeyW');say('up to the end',up.u>s.len,up);const d1=await page.evaluate(()=>test.night.share);say('one side is clear',d1.up>.85,d1)
    const late=await join('Hiline Juss',[960,540]);{const [x,z]=world(s,s.len*.5,-s.wide/2-3);await late.go(x,z,0)}await late.pieces(id);say('who comes later sees the same street',await same(page,late,id));await late.shot('07-teine-mangija')
    await page.put(id,s.len+4,-1);await page.keyboard.down('KeyW');await page.steer(id,-1,s.len*.5);say('the other sees the strokes',await late.until(`test.night.near.get('${id}').rec?.by`)&&await late.evaluate(()=>test.night.near.size>0));await late.shot('08-teine-naeb-sahka');await late.context().close()
    const car=s.things.filter(t=>t.kind==='auto'&&t.v<0&&t.u<s.len*.5).sort((a,b)=>b.u-a.u)[0];await page.steer(id,-1,car.u+car.w/2+7);await page.steer(id,-1,car.u+car.w/2+1,-1.15);await page.shot('09-riivab');const hit=await page.evaluate(()=>test.night.near.get(test.night.mine.id).g.hit.filter(Boolean).length);say('a car is scraped',hit>=1,hit)
    say('the server counts it',await page.until(`test.night.mine?.cars>=1`),await page.evaluate(()=>test.night.mine));/* nearer to the foreman E hands the tractor back */await page.steer(id,-1,32);await page.keyboard.up('KeyW');const d2=await page.evaluate(()=>{test.night.look();return test.night.status()&&test.night.share});await sleep(1200);console.log('  stars '+JSON.stringify(await page.evaluate(()=>window.why)));say('both sides clear',(await share(page,id))>.85,d2);await page.shot('10-tanav-parast')
    // The round is not over yet: the tractor is left and the car under the bank is dug out.
    await dig(page,say,s)
    {const sum=()=>page.evaluate(id=>Gr.sumOf({cells:test.night.near.get(id).g.cells,hit:0}),id);await sleep(11000);const was=await sum();await stop();await page.until(`!g.net.online`,20000);await start(false);await page.until(`g.net.online`,40000);await sleep(4000);say('after the server was started again the street is as it was',await sum()===was,[was,await sum()])}const back=await page.evaluate(()=>test.night.mine);say('and the round goes on',back?.id===id&&back.best>.85,[back,await page.evaluate(()=>test.night.last)])
    await page.at(...near(s),2500);if(await page.evaluate(()=>!test.night.mine))return page
    await page.evaluate(()=>test.night.send({look:test.night.mine.id}));const t=await page.evaluate(()=>{const v=g.net.state['ride:'+test.night.mine.ride];return v&&{x:v.x,z:v.z,a:v.a}});say('the tractor is there again',!!t,t)
    if(t&&!await page.evaluate(()=>g.p.ride)){await page.at(t.x-Math.cos(t.a)*1.9,t.z+Math.sin(t.a)*1.9,t.a,2600);const ask=await page.prompt();await key('KeyE');say('E gets into it again',await inside(page),[ask,await page.prompt(),await page.evaluate(()=>{const v=g.net.state['ride:'+test.night.mine?.ride];return {me:[g.p.x,g.p.z],v,id:g.net.id,mine:test.night.mine}})])}
    await page.put(id,-5,-1);say('E gives the tractor back',/Anna traktor tagasi/.test(await page.prompt()),[await page.prompt(),await page.goal()]);await page.shot('11-tagasi');await key('KeyE');say('paid',await page.until(`!test.night.mine&&g.stats.money>${had}`),[had,await page.cash(),await page.evaluate(()=>test.night.last)]);await sleep(500);await page.shot('12-makstud');say('on foot again',await page.until(`!g.p.ride`));console.log('  cash +'+(await page.cash()-had))
    await page.at(...near(s),900);await key('KeyE');await sleep(900);say('the same street is not given twice',/juba lükatud/.test(await windowText(page)),await windowText(page));await page.shot('13-juba-puhas');return page
  },
  async phone(){
    await start(true,22*60+6);const s=R.byId.kungla,id=s.id,page=await join('Sõrm',[844,390]),say=(w,y,m)=>ok('phone',w,y,m);await page.go(...near(s));await page.pieces(id);await sleep(800)
    await page.locator('#pad .act').first().tap();await page.until(`document.querySelector('#choose')`);await sleep(400);await page.shot('20-telefon');await page.locator('#choose button',{hasText:'Võtan traktori'}).tap();say('taken with a tap',await page.until(`test.night.mine?.id==='${id}'`),await page.evaluate(()=>test.night.last))
    await page.at(...beside(s),900);await page.locator('#pad .act').first().tap();say('a tap gets in',await inside(page),await page.prompt());await sleep(900);await page.locator('#pad button',{hasText:'Sahk alla'}).first().tap();say('the button lowers the blade',await page.until(`g.p.blade===2`,3000),await page.evaluate(()=>g.G.tool))
    const gas=await page.locator('#pad button',{hasText:'Gaas'}).first().boundingBox(),cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gas.x+gas.width/2,y:gas.y+gas.height/2}]});await page.steer(id,1,30);await page.shot('21-telefon-lykkab');await page.steer(id,1,60);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});say('a thumb ploughs',await share(page,id)>.03,await page.goal())
    await sleep(1500);await page.evaluate(()=>{g.p.speed=0});say('the line fits its place',await page.evaluate(()=>{const r=document.querySelector('#goal')?.getBoundingClientRect();return !r||r.left>=0&&r.right<=innerWidth}))
    // The snow melts under the blade.
    await page.evaluate(()=>test.night.send({test:{winter:false}}));say('the round ends politely when the snow melts',await page.until(`!test.night.mine`)&&await page.evaluate(()=>test.night.last)==='sulas',await page.evaluate(()=>test.night.last));await sleep(600);await page.shot('22-sulas');say('nothing lies there any more',await page.evaluate(id=>!test.night.near.get(id).g.cells.some(Boolean),id));say('on foot',await page.until(`!g.p.ride`))
    await page.at(...near(s),900);await page.locator('#pad .act').first().tap();await sleep(900);say('no work without snow, and why',/Lumi on puhkusel/.test(await windowText(page)),await windowText(page));await page.shot('23-suvel');return page
  },
  async pad(){
    await start(true,22*60+6);const s=R.byId.videviku,id=s.id,page=await join('Pult',[1080,640],plug),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.go(...near(s));await page.pieces(id);await sleep(600);await q.press('X',90,900);say('X talks',/Võtan traktori/.test(await windowText(page)),await q.top())
    await q.press('A',90,900);say('taken',await page.until(`test.night.mine?.id==='${id}'`),await q.top());await page.at(...beside(s),900);await q.press('X',90,900);say('X gets in',await inside(page),await page.prompt());await q.press('left',90,400);say('left on the cross lowers the blade',await page.evaluate(()=>g.p.blade===2),await page.evaluate(()=>g.G.tool))
    await q.set('RT',1);await page.steer(id,1,40);await page.shot('30-puldiga');await q.stick(-.5,0,350);await page.steer(id,1,s.len+3);await q.set('RT',0);await page.put(id,s.len+4,-1);await q.set('RT',1);const r=await page.steer(id,-1,2);await q.set('RT',0);say('the trigger ploughs the whole street',await share(page,id)>.85,[r,await share(page,id)]);await sleep(900)
    const had=await page.cash();await page.put(id,-5,-1);say('X gives it back',/Anna traktor tagasi/.test(await page.prompt()),await page.prompt());await q.press('X',90,900);say('paid',await page.until(`!test.night.mine&&g.stats.money>${had}`),[had,await page.cash()]);console.log('  cash +'+(await page.cash()-had)+' '+JSON.stringify(await page.evaluate(()=>test.night.last)));await dig(page,say,s,q);return page
  },
  async dig(){await start(true,22*60+6);const page=await join('Labida Mari'),say=(w,y,m)=>ok('dig',w,y,m),s=R.byId[o.street];await page.go(...near(s));await dig(page,say,s);return page},
  // The server is started again in the middle of a round: the street and the round must be what they were, and the tractor there.
  async restart(){
    await start(true,22*60+6);const s=R.byId[o.street],id=s.id,page=await join('Taas Mari'),say=(w,y,m)=>ok('restart',w,y,m),state=()=>page.evaluate(id=>({sum:Gr.sumOf({cells:test.night.near.get(id).g.cells,hit:0}),mine:test.night.mine,conn:g.net.id,last:test.night.last,ride:g.p.ride,key:g.G.rideId,there:Object.keys(g.net.state).filter(k=>k.startsWith('ride:oosahk'))}),id)
    await page.go(...near(s));await page.pieces(id);await page.evaluate(id=>test.night.send({take:id}),id);await page.until(`test.night.mine`);await page.at(...beside(s),900);await page.keyboard.press('KeyE');await inside(page);await sleep(1500);await page.keyboard.press('KeyG');await page.keyboard.down('KeyW');await page.steer(id,1,70);await page.keyboard.up('KeyW')
    if(await page.evaluate(()=>g.p.blade===2))await page.keyboard.press('KeyG');await page.evaluate(()=>{g.p.speed=0});await sleep(12000);const was=await state();await stop();say('the page notices',await page.until(`!g.net.online`,20000));await start(false);say('connected again',await page.until(`g.net.online`,40000),was);await sleep(4000);const is=await state()
    console.log('  was '+JSON.stringify(was));console.log('  is  '+JSON.stringify(is));say('the street is as it was',is.sum===was.sum,[was.sum,is.sum]);say('the round goes on',is.mine?.ride===was.mine?.ride&&is.mine?.best>=was.mine?.best-.001,is.mine);say('the tractor is there once',is.there.length===1,is.there);say('it was driven',was.ride==='Tractor'&&was.mine.best>.03,was)
    // Once more with the tractor left standing: it must be there, and E must get into it and nothing else.
    await page.keyboard.press('KeyE');say('left standing',await page.until(`!g.p.ride`),await page.prompt());await sleep(12000);await stop();await page.until(`!g.net.online`,20000);await start(false);await page.until(`g.net.online`,40000);await sleep(5000)
    const how=()=>page.evaluate(()=>({mine:test.night.mine?.ride,ride:g.p.ride,key:g.G.rideId,there:!!g.net.state['ride:'+test.night.mine?.ride]})),a=await how();say('it stands there',a.there,a);say('E is for the tractor',/Istu traktorisse/.test(await page.prompt()),await page.prompt());await page.keyboard.press('KeyE');say('E gets into it again',await inside(page),[await how(),await page.prompt()]);return page
  },
  // What one can walk through on a street (docs/solids.md), and what its snow costs to draw.
  async walls(){
    await start(true,22*60+6);const s=R.byId.kungla,page=await join('Sein'),say=(w,y,m)=>ok('walls',w,y,m),[x,z]=world(s,100,0);await page.go(x,z,0);await page.pieces('kungla');await sleep(1500)
    const l=await page.evaluate(async([x,z])=>(await import('./walk-through.js')).throughs({x,z}),[x,z]);console.log('  through: '+l.length+' '+JSON.stringify(l.slice(0,8)));say('none of them is ours',!l.some(q=>/post|Lükat|Lumi auto/i.test(JSON.stringify(q))),l.slice(0,5))
    const costs=await page.evaluate(async()=>{const l=(await import('./draw-cost.js')).costs(g.scene,g.p);return l.filter(q=>/Lükat|Tänavapost|Lumi auto|joon/i.test(q.name||'')).map(q=>[q.name,q.n??q.draws])});console.log('  draws '+JSON.stringify(costs));return page
  }
}
// The car under the bank: the shovel from its owner, the strip cleared by walking, the snow thrown to the pavement, the shovel back.
async function dig(page,say,s,q=null){
  const d=s.digs[0],k=L.askAt(d),id=d.id,hit=async()=>{if(q)await q.press('X',90,500);else{await page.keyboard.press('KeyE');await sleep(500)}}
  if(await page.evaluate(()=>!!g.p.ride)){await page.evaluate(()=>{g.p.speed=0});await sleep(300);if(q)await q.press('Y',90,900);else await page.keyboard.press('KeyE');say('out of the tractor',await page.until(`!g.p.ride`),await page.prompt())}
  const [cx,cz]=L.world(d,d.len/2,0),l=Math.hypot(cx-k.x,cz-k.z);await page.at(k.x+(cx-k.x)/l*1.6,k.z+(cz-k.z)/l*1.6,Math.atan2(cx-k.x,cz-k.z),1500);await page.until(`test.lumi.near.get('${id}')?.art?.ready&&test.lumi.near.get('${id}').who`,20000);await sleep(900);await page.shot((q?'31':'14')+'-auto-hanges');say('the owner is there',/Räägi · Autoomanik/.test(await page.prompt()),await page.prompt())
  await hit();await page.until(`document.querySelector('#choose')`);if(q)await q.press('A',90,700);else await page.locator('#choose button',{hasText:'Anna labidas'}).click();say('a shovel in the hand',await page.until(`test.lumi.mine?.id==='${id}'`),await page.evaluate(()=>test.lumi.last))
  if(q)await q.axes([0,-1]);else await page.keyboard.down('KeyW')
  const how=await page.evaluate(([id,pad])=>new Promise(done=>{const L=test.lumi.L,q=test.lumi.near.get(id),s=q.s;let lane=0,dir=1,n=0;const t=setInterval(()=>{
    if(++n>2600||L.phase(q.st)==='valmis'){clearInterval(t);return done(L.phase(q.st)+' '+n+' '+L.progress(q.st))}
    const lanes=[-.45,0,.45],[u,v]=L.local(s,g.p.x,g.p.z);const still=window.was&&Math.hypot(u-was[0],v-was[1])<.02?(window.stuck=(window.stuck||0)+1):(window.stuck=0);window.was=[u,v];if((dir>0?u>s.len+.4:u<-.4)||still>12){window.stuck=0;dir=-dir;lane=(lane+1)%3}
    const [x,z]=L.world(s,Math.max(-.7,Math.min(s.len+.7,u+dir*1.2)),lanes[lane]),a=Math.atan2(g.p.x-x,g.p.z-z);g.p.a=a;if(pad&&g.camera)g.G.yaw=a
    if(test.lumi.load>L.blade.load*.6){const [x,z]=L.world(s,u,s.house?-3:3);g.p.a=Math.atan2(g.p.x-x,g.p.z-z);test.lumi.toss();g.p.a=a}
    if(n%200===0)(window.trace??=[]).push([u.toFixed(1),v.toFixed(1),dir,lane,Math.round(test.lumi.load),L.progress(q.st).toFixed(2)])
  },45)}),[id,!!q]);if(q)await q.axes([0,0]);else await page.keyboard.up('KeyW')
  say('the car is dug out',how.startsWith('valmis'),[how,await page.evaluate(()=>window.trace)]);const had=await page.cash();await page.at(k.x+(cx-k.x)/l*1.6,k.z+(cz-k.z)/l*1.6,Math.atan2(cx-k.x,cz-k.z),2600);await page.shot((q?'32':'15')+'-auto-valjas');await page.evaluate(()=>test.lumi.toss());await sleep(400);await hit();say('the owner pays',await page.until(`g.stats.money>${had}`),[await page.prompt(),had,await page.cash(),await page.evaluate(()=>test.lumi.last)]);console.log('  cash +'+(await page.cash()-had))
}
const t0=Date.now()
for(const n of o.only.split(',')){try{const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.context().close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/night-plough-check.mjs:\d+/)||''))}await stop()}
for(const b of bad)console.log('  '+b.slice(0,900))
for(const x of ['','-wal','-shm'])rmSync(db+x,{force:true})
console.log(said.split('\n').filter(l=>/Error/.test(l)).slice(-5).join('\n'));console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
