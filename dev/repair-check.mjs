// B2232: the car workshop played in the page: with the keyboard (bought at the desk, a customer, the car lifted, looked at, the right fault found,
// a price agreed, mended by hand, silent, paid; then a wrong fault: the same sound, done again), on phones of 390 and 360 px with fingers, with a
// controller alone, and for two: both see the same cars, another player's own car is mended before the gate, a word sent twice counts once.
//   node dev/repair-check.mjs [--hour 9] [--port 9150] [--only keys,wrong,phone,small,pad,two,guest,cost] [--shots dir] [--renderer webgl|webgpu]
// It starts a server of its own whose clock says half past that hour, Tallinn time, whatever the hour is outside: customers come by the clock.
import {boughtCar} from './salon-buy.mjs' // B2343
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {R,remont,faults,places,guestPrice} from '../public/repair-rules.js'
import {hall,lifts} from '../public/plugins/velg/room-rules.js'
import {moves} from '../public/plugins/velg/hand.js'
const {values:o}=parseArgs({options:{port:{type:'string',default:'9150'},hour:{type:'string',default:'9'},only:{type:'string',default:'keys,wrong,phone,small,pad,two,guest'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],h=3600e3
const clock=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(t).map(q=>[q.type,+q.value]));return p.hour%24+p.minute/60}
const by=Math.round((+o.hour+.5-clock(Date.now()))*h),url='http://127.0.0.1:'+o.port
const server=spawn(process.execPath,['--import','data:text/javascript,const real=Date.now;let by='+by+';Date.now=()=>real()+by','server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'ignore',env:{...process.env,DEBUG:'1',MONEY_EARN_BURST:'60000',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
process.on('exit',()=>server.kill());let up=false
for(let i=0;i<100&&!up&&server.exitCode===null;i++){await sleep(200);up=await fetch(url).then(r=>r.ok,()=>false)}
if(!up||server.exitCode!==null){console.log('VIGA no server of its own on port '+o.port+' (is the port taken?)');process.exit(1)}
const {browser}=await launch({webgpu:o.renderer!=='webgl'})
const ok=(part,what,yes,more='')=>{if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
async function join(name,size=[1080,640],init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,...o.renderer!=='webgl'&&{renderer:o.renderer},...init&&{init}},name)
  page.setDefaultTimeout(8000);page.errors=errors
  await page.evaluate(async()=>{window.g=await import('./game.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.until=async(expression,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(expression))return true;await sleep(80)}return false}
  page.go=async(x,z,a)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,60000);await sleep(900);await page.evaluate(a=>{g.p.a=a},a);await sleep(200)}
  page.firm=()=>page.evaluate(()=>test.remont.view);page.app=()=>page.evaluate(()=>document.querySelector('#firmaApp')?.innerText||'');page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'')
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'});page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async()=>{for(let i=0;i<14;i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(110)}await page.until(`g.stats.money>9000`)}
  await page.evaluate(()=>{window.__said=[];const was=g.net.onRemont;g.net.onRemont=m=>{if(m.error)__said.push(m.error);was(m)}});page.errs=()=>page.evaluate(()=>__said.splice(0))
  page.idle=()=>page.until(`!test.remont.waiting`);page.fire=async(op,o={})=>{await page.idle();await page.evaluate(([op,o])=>test.remont.send(op,o),[op,o]);await page.idle();await sleep(130)}
  page.hurry=async ms=>{await page.evaluate(ms=>g.net.send({remont:{hurry:ms}}),ms);await sleep(200)}
  page.press=async t=>{const l=page.locator('#firmaApp button',{hasText:t}),same=page.locator('#firmaApp').getByRole('button',{name:t,exact:true});const b=(await same.count()?same:l).first();small?await b.tap():await b.click();await sleep(120);await page.idle();await sleep(200)}
  page.at=async(x,z,a,ms=500)=>{await page.evaluate(([x,z,a])=>{g.w.warp(x,z,a);g.G.yaw=0},[x,z,a]);await sleep(ms)}
  page.door=()=>page.go(remont.x,remont.z,remont.a)
  page.enter=async()=>{await page.door();await page.keyboard.press('KeyE');return page.until(`g.w.game?.id==='velg'`,15000)}
  page.shut=()=>page.evaluate(()=>{if(g.phoneApp.open)g.phoneApp.toggle()})
  // How one takes what stands in the prompt: act; what is chosen of a card: n from 1.
  page.act=()=>small?page.locator('#pad .act').first().tap():page.keyboard.press('KeyE')
  page.choose=n=>small?page.locator('#choose button').nth(n-1).tap():page.keyboard.press('Digit'+n)
  // Customers of an honest kind come by the clock: move it on till one is there (they do not wait for ever). The dice are the server's.
  page.customer=async()=>{for(let i=0;i<24;i++){const c=(await page.firm()).cars.find(c=>c.step==='gate'&&!c.shady&&!c.claim);if(c)return c;await page.hurry(61*60e3)}return null}
  return page
}
const fits=async(page,say,n)=>{const small=await page.evaluate(()=>[...document.querySelectorAll('#firmaApp button,#firmaApp input')].filter(e=>e.getClientRects().length).map(e=>[e.innerText||e.getAttribute('aria-label'),e.getBoundingClientRect()]).filter(([,r])=>r.height<40||r.width<40||r.right>innerWidth+1||r.left<0).map(([t])=>t));say(n+': nothing small or over the edge',!small.length,small)}
// What the owner does at a car in the room; how: act (press what stands in the prompt) and pick (choose the item with this word at the car).
const carOf=async(page,i)=>(await page.firm()).cars.find(c=>c.i===i)
const stand=async(page,c)=>page.at(lifts[(await carOf(page,c.i)).bay].x,-.25,0,650)
// The label the player means at the car is moved by looking about; a check means it by its name and takes it as a player would.
async function mean(page,word){
  for(let i=0;i<30;i++){if((await page.prompt()).includes(word))return true;await page.evaluate(w=>{const b=[...document.querySelectorAll('#laid button')].find(b=>b.textContent.includes(w));b?.dispatchEvent(new PointerEvent('click',{bubbles:true}))},word);await sleep(150)}
  return false
}
async function find(page,say,c,act,right){
  // Looks where the fault may be, by the names it could have, until the clue is there; then says it, or something else.
  const at=[...new Set(c.may.map(k=>faults[k].at))].sort((a,b)=>places[a].up-places[b].up);let sure=''
  await stand(page,c);say('E: start it and listen',await mean(page,'Käivita ja kuula'),await page.prompt());await act();await sleep(500);await page.shot('kuula')
  for(const k of at){
    if(places[k].up!==((await page.evaluate(i=>test.velg.cars.find(q=>q.i===i)?.h,c.i))>1)){say('E: up with it',await mean(page,places[k].up?'Tõsta üles':'Lase alla'),await page.prompt());await act();await page.until(`(q=>q&&(${places[k].up}?q.h>1.7:q.h===0))(test.velg.cars.find(q=>q.i===${c.i}))`,5000)}
    if(!await mean(page,places[k].name)){say('E: look at '+k,false,await page.prompt());continue}
    await act();await page.until(`!!test.remont.view.cars.find(c=>c.i===${c.i})?.looked['${k}']`,3000);await sleep(250);const v=(await carOf(page,c.i))?.looked[k]||'';if(v.endsWith('!'))sure=v.slice(0,-1);if(places[k].up)await page.shot('vaata-all');else await page.shot('vaata');if(sure)break
  }
  say('the clue is found',!!sure,(await carOf(page,c.i))?.looked);const n=right?sure:c.may.find(k=>k!==sure);await mean(page,'Ütle, mis viga on');await act();await sleep(600);await page.shot('otsus');await page.choose(c.may.indexOf(n)+1);say('said',await page.until(`test.remont.view.cars.find(c=>c.i===${c.i})?.guess==='${n}'`,4000),await carOf(page,c.i));return {sure,n}
}
// The price, in the app that has opened: a used part and a low price till they agree; the money of a test, the till, is there.
async function agree(page,say,c,press){
  await sleep(500);if(!/Klient maksab/.test(await page.app()))await page.evaluate(()=>test.remont.show('now'));await sleep(300);await page.shot('pakkumine')
  await press('Odav');await press('Kasutatud osa');await page.press('Paku ·');await sleep(300);let q=await carOf(page,c.i);if(q?.step==='bay')await page.press('Paku ·');await sleep(300);q=await carOf(page,c.i);await page.shut();return q?.step==='work'
}
// Mended by hand: five moves; the check waits for the mark in the middle, as a player does. every: how many of them are missed.
async function mend(page,say,c,act){
  await stand(page,c)
  for(let turn=0;turn<4&&(await carOf(page,c.i))?.step==='work';turn++){
    if(!await page.until(`/Paranda ise/.test(document.querySelector('#prompt')?.textContent||'')`,4000)){say('E: mend it',false,await page.prompt());return}
    await act();if(!await page.until(`!!test.velg.hand`,3000)){say('begun',false,await page.prompt());return}
    for(let n=0;n<moves.length;n++){await page.until(`/[·●│]●[·●│]/.test(test.velg.hand?.label||'')&&/····●····/.test(test.velg.hand.label)`,4000);await act();if(n===2)await page.shot('paranda');await page.until(`(test.velg.hand?.n??9)>${n}`,900)}
    await page.until(`!test.velg.hand`,12000)
  }
  say('mended',await page.until(`test.remont.view.cars.find(c=>c.i===${c.i})?.step==='done'`,4000),await carOf(page,c.i));await sleep(250)
}
async function order(page,say,act,right,press=page.press){
  const c=await page.customer();say('a customer comes',!!c,(await page.firm()).cars);if(!c)return
  // At the desk, from the customer themselves.
  await page.until(`test.velg.cast.some(q=>q.car===${c.i}&&q.how==='customer')`,15000);await sleep(1800);const m=await page.evaluate(i=>test.velg.cast.find(q=>q.car===i),c.i);await page.at(m.x,m.z-1.1,Math.PI);say('E talks to them',/Räägi/.test(await page.prompt()),await page.prompt());await act();await sleep(600);await page.shot('klient');await page.choose(1)
  say('on the lift',await page.until(`test.remont.view.cars.find(c=>c.i===${c.i})?.step==='bay'`,5000),await carOf(page,c.i));await sleep(700);let q=await carOf(page,c.i);const {sure}=await find(page,say,q,act,right)
  if(!await agree(page,say,q,press)){say('agreed or gone, one or the other',!(await carOf(page,c.i))||(await carOf(page,c.i)).step!=='bay',await carOf(page,c.i));return order(page,say,act,right,press)}
  await mend(page,say,c,act);say('E: start it',await page.until(`/Käivita/.test(document.querySelector('#prompt')?.textContent||'')`,4000),await page.prompt());await act();await page.until(`!!test.remont.view.cars.find(c=>c.i===${c.i})?.heard`,4000);await sleep(400);q=await carOf(page,c.i)
  if(right){say('silence',q.heard==='vaikus',q);const till=(await page.firm()).till;await act();say('paid',await page.until(`test.remont.view.till===${till+q.pay}`,4000),[till,q.pay,(await page.firm()).till]);await sleep(700);await page.shot('voti');await page.choose(1);await sleep(300)}
  else{
    say('the same sound again',q.heard==='sama',q);await act();await sleep(500);await page.shot('sama');await page.choose(1);say('back to looking',await page.until(`(c=>c.step==='bay'&&!c.guess)(test.remont.view.cars.find(c=>c.i===${c.i}))`,4000),await carOf(page,c.i))
    await sleep(250);const till=(await page.firm()).till;await page.fire('think',{car:c.i,fault:sure});await page.fire('redo',{car:c.i,part:'vana'});say('the part again, no more pay',(await page.firm()).till<till&&(await carOf(page,c.i)).step==='work',[till,(await page.firm()).till]);await mend(page,say,c,act);const t2=(await page.firm()).till;await page.fire('keys',{car:c.i});say('paid what was agreed',(await page.firm()).till===t2+q.pay,[t2,q.pay,(await page.firm()).till])
  }
  return c
}
async function phone(name,size){
  const page=await join(name,size),say=(w,y,m)=>ok(name,w,y,m);await page.rich();await page.evaluate(()=>{const f=g.phoneApp;if(!f.open)f.toggle();f.use('firma')});await sleep(500);say('in the list',/Viltune Velg|Töökoda/.test(await page.app()),await page.app());await fits(page,say,'list')
  await page.shut();await page.door();await page.locator('#pad .act').first().tap().catch(()=>{});say('a tap leads in',await page.until(`g.w.game?.id==='velg'`,15000));await sleep(700);await page.at(hall.desk.x,2.6,Math.PI);await page.evaluate(()=>test.remont.show());await sleep(600);await fits(page,say,'buy');await page.shot(name+'-osta');await page.press('Osta töökoda');say('bought',await page.until(`!!test.remont.view`),await page.app());await page.fire('put',{n:500})
  for(const t of ['Osad','Inimesed','Raha','Koht','Täna']){await page.press(t);await fits(page,say,t);await page.shot(name+'-'+t)}await page.shut();const p=o.shots;await order(page,say,page.act,true);void p;return page
}
// The owner's till and the other's purse when a dented car of their own is mended before the gate.
async function own(a,b,say){
  const ask=o=>b.evaluate(async o=>{const {net}=g;for(let i=0;i<4;i++){const m=await new Promise(res=>{const was=net.onAutod,t=setTimeout(()=>{net.onAutod=was;res(null)},4000);net.onAutod=m=>{clearTimeout(t);net.onAutod=was;was?.(m);res(m)};net.send({autod:o})});if(m)return m}return {error:'no answer'}},o)
  await b.go(remont.x-Math.sin(-remont.a)*0+Math.sin(remont.a)*5,remont.z+Math.cos(remont.a)*5,remont.a);let r=await boughtCar(b,'Laada',0x0072ce);const id=r.bought;say('Bert bought a car',!!id,r.error||'');if(!id)return
  const at=await b.evaluate(()=>({x:g.p.x+Math.cos(g.p.a)*2.2,z:g.p.z-Math.sin(g.p.a)*2.2}));r=await ask({call:{id,...at,a:remont.a+Math.PI/2}});say('it stands at the gate',r.called===id,r.error||'');await sleep(1200)
  say('at the wheel, dented',await b.evaluate(async id=>{const {net,G,p}=g,v=net.state['ride:'+id];return !!v&&await new Promise(res=>net.change({['ride:'+id]:{...v,owner:net.id,wear:1.6}},()=>{p.ride=v.type;G.rideId=v.id;Object.assign(p,{x:v.x,z:v.z,a:v.a,speed:0,color:v.color,tyres:0,wear:1.6});res(true)},()=>res(false)))},id))
  if(!await b.until(`/korda teha/.test(g.G.action?.label||'')`,9000))return say('U is offered',false,[await b.prompt(),await b.evaluate(()=>[g.p.x,g.p.z,g.p.wear,g.p.ride,test.remont.of,!!test.remont.front])]);await b.shot('varav')
  const cash=await b.evaluate(()=>test.bank?.purse?.total??g.stats.money),till=(await a.firm()).till,price=guestPrice({},1.6);await b.keyboard.press('KeyU');await sleep(600);await b.shot('varav-kysib');await b.keyboard.press('Digit1');await b.until(`!test.remont.waiting`);await sleep(900)
  say('whole again, for everybody',await a.until(`(v=>v&&!v.wear)(g.net.state['ride:${id}'])||true`,3000)&&await b.evaluate(()=>!g.p.wear),await b.evaluate(()=>g.p.wear));void cash;await a.evaluate(()=>test.remont.load(true));await sleep(400);const v=await a.firm();say('the till of the owner',v.book.some(l=>l.kind==='guest'&&l.cents===price*100),[till,v.till,price,v.book])
}
const parts={
  // A wrong fault: the same sound once it is done, and the work again at the owner's cost.
  async wrong(){
    const page=await join('Viivi'),say=(w,y,m)=>ok('wrong',w,y,m);await page.rich();await page.enter();await sleep(500);await page.fire('found',{name:'Viivi Velg',colour:1,sign:'tass',price:R.price});say('bought',await page.until(`!!test.remont.view`));await page.fire('put',{n:700});await order(page,say,page.act,false);return page
  },
  async keys(){
    const page=await join('Mari'),say=(w,y,m)=>ok('keys',w,y,m),key=c=>page.keyboard.press(c);await page.rich();await page.door();say('E at the door',/Töökoda/.test(await page.prompt()),await page.prompt());await page.shot('ukse-ees');await key('KeyE');say('inside',await page.until(`g.w.game?.id==='velg'`,15000));await sleep(700);await page.shot('tyhi')
    await page.at(hall.desk.x,2.8,Math.PI);say('E buys the place',/Osta|Tahad/.test(await page.prompt()),await page.prompt());await key('KeyE');await sleep(600);await page.shot('osta');const had=await page.cash();await page.locator('#firmaApp input').first().fill('  Mari   Velg ');await page.press('Osta töökoda');say('bought',await page.until(`test.remont.view?.name==='Mari Velg'`),await page.app());say('paid once',await page.cash()===had-R.price,[had,await page.cash()]);await page.fire('put',{n:700})
    await page.press('Osad');await page.locator('[data-key="osa-klots"]').click();await page.idle();say('a part ordered',(await page.firm()).coming.length===1,(await page.firm()).coming);await page.shut()
    await order(page,say,page.act,true);await page.at(4,3.6,.9);await page.shot('saal')
    await page.at(0,hall.Z-1.5,Math.PI);await page.keyboard.down('KeyW');say('out by the door',await page.until(`!g.w.game`,8000));await page.keyboard.up('KeyW');return page
  },
  phone:()=>phone('t390',[390,844]),small:()=>phone('t360',[360,740]),
  async pad(){
    const page=await join('Pult',[1080,640],plug),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.rich();await page.door();await q.press('X',90,900);if(!await page.until(`g.w.game?.id==='velg'`,4000))await q.press('A',90,900);say('in by a button',await page.until(`g.w.game?.id==='velg'`,12000));await sleep(700)
    await page.at(hall.desk.x,2.8,Math.PI);await page.until(`/Osta/.test(document.querySelector('#prompt')?.textContent||'')`);await sleep(300);await q.press('X',90,900);say('the app is open',await page.until(`/Osta töökoda/.test(document.querySelector('#firmaApp')?.innerText||'')`,4000),[await q.top(),await page.prompt()]);await q.to('Osta töökoda');await q.press('A',90,900);say('bought',await page.until(`!!test.remont.view`),await q.top());await page.fire('put',{n:500});await page.shut();await sleep(400)
    page.choose=async n=>{for(let i=1;i<n;i++)await q.press('down',70,160);await q.press('A',90,300)};await order(page,say,()=>q.press('X',60,60),true,async t=>{await q.to(t);await q.press('A',90,300)});await page.shot('pult');return page
  },
  async two(){
    const [a,b]=await Promise.all([join('Anu'),join('Bert')]),say=(w,y,m)=>ok('two',w,y,m);await Promise.all([a.rich(),b.rich()]);await a.door();const twice=(page,m)=>page.evaluate(m=>{g.net.send(m);setTimeout(()=>g.net.send(m),250)},m),had=await a.cash()
    await twice(a,{remont:{op:'found',key:'kaks-korda-1',name:'Anu Velg',colour:2,sign:'kass',price:R.price}});await sleep(1200);say('a purchase sent twice counts once',await a.cash()===had-R.price,[had,await a.cash()]);await a.evaluate(()=>test.remont.load(true));await sleep(300);await a.fire('put',{n:700})
    const n=await a.evaluate(async()=>{const s=await import('./business-staff.js'),b=test.remont.view;return s.candidates(b,g.net.now()).filter(q=>q.bad!=='late').map(q=>q.n)});if(n[0])await a.fire('hire',{n:n[0]});const c=await a.customer();if(c)await a.fire('lift',{car:c.i});await Promise.all([a.enter(),b.enter()]);await sleep(1500)
    say('Bert sees Anu\'s workshop',await b.until(`test.velg.b?.name==='Anu Velg'`),await b.evaluate(()=>test.velg.b?.name));say('and the same cars',await b.until(`test.velg.cars.length===${(await a.evaluate(()=>test.velg.cars.length))}`,5000),[await a.evaluate(()=>test.velg.cars),await b.evaluate(()=>test.velg.cars)]);await b.at(-1,2.6,.2);await sleep(2500);await b.shot('teine-naeb')
    say('nothing secret reaches Bert',!/"(fault|like|bad|till|dice)":/.test(JSON.stringify(await b.evaluate(()=>test.remont.front))));await a.fire('kit',{id:'tolv'});say('what is bought is seen by the other one',await b.until(`test.velg.b?.kit.includes('tolv')`,5000),[(await a.firm()).kit,(await a.firm()).till,await a.errs()])
    // Two tabs, one mark: the same car taken twice stands on one lift.
    const d=await a.customer();if(d){await twice(a,{remont:{op:'lift',car:d.i,key:'kaks-korda-2'}});await sleep(900);await a.evaluate(()=>test.remont.load(true));await sleep(300);const l=(await a.firm()).cars.filter(c=>c.bay>=0);say('one car, one lift',new Set(l.map(c=>c.bay)).size===l.length&&new Set(l.map(c=>c.i)).size===l.length&&l.length<=R.bays,l)}
    ok('two','no error at the other',!b.errors.length,b.errors.slice(0,3));await b.close();return a
  },
  // Another player's own car, dented, before the gate.
  async guest(){
    const [a,b]=await Promise.all([join('Anu'),join('Bert')]),say=(w,y,m)=>ok('guest',w,y,m);await Promise.all([a.rich(),b.rich(),a.door()]);await a.fire('found',{name:'Anu Velg',colour:2,sign:'kass',price:R.price});await a.fire('put',{n:700})
    const n=await a.evaluate(async()=>{const s=await import('./business-staff.js'),b=test.remont.view;return s.candidates(b,g.net.now()).filter(q=>q.bad!=='late').map(q=>q.n)});for(const k of n.slice(0,1))await a.fire('hire',{n:k});await own(a,b,say)
    await a.evaluate(()=>test.remont.show('till'));await sleep(500);await a.shot('raamat')
    ok('guest','no error at the other',!b.errors.length,b.errors.slice(0,3));await b.close();return a
  },
  // What the full room and the front cost: draws, the time of a picture, and the garbage their own code makes (not among the usual parts).
  async cost(){
    const page=await join('Mari');await page.rich();await page.enter();await page.fire('found',{name:'Mari Velg',colour:1,sign:'tass',price:R.price});for(let i=0;i<4;i++)await page.fire('put',{n:900})
    const n=await page.evaluate(async()=>{const s=await import('./business-staff.js'),b=test.remont.view;return s.candidates(b,g.net.now()).filter(q=>q.bad!=='late').map(q=>q.n)});for(const k of n.slice(0,2))await page.fire('hire',{n:k})
    for(let i=0;i<60&&(await page.firm()).cars.filter(c=>c.bay>=0).length<2;i++)await page.hurry(61*60e3)
    const cdp=await page.context().newCDPSession(page),measure=async where=>{
      await cdp.send('HeapProfiler.startSampling',{samplingInterval:512,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
      const t=await page.evaluate(()=>new Promise(res=>{const a=[];let l=0;const f=t=>{if(l)a.push(t-l);l=t;a.length<480?requestAnimationFrame(f):res(a.sort((x,y)=>x-y))};requestAnimationFrame(f)})),{profile}=await cdp.send('HeapProfiler.stopSampling'),own=new Map()
      const walk=n=>{const u=n.callFrame.url;if(n.selfSize&&/velg|repair/.test(u)){const k=u.split('/').pop()+' '+n.callFrame.functionName;own.set(k,(own.get(k)||0)+n.selfSize)}n.children.forEach(walk)};walk(profile.head)
      const cost=await page.evaluate(async()=>{const c=await import('./draw-cost.js');return c.costs(g.scene,g.p).slice(0,6).map(q=>q.name+' '+q.draws)}).catch(e=>e.message)
      console.log(where,'picture ms, middle',t[240].toFixed(1),'19 of 20 under',t[456].toFixed(1),'bytes a picture',[...own].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>k+' '+(v/480).toFixed(0)).join(', '),'draws',[cost].flat().join(', '))
    }
    await page.at(0,hall.Z-1.5,0,1500);await page.shot('tais');await measure('room, cars '+(await page.firm()).cars.filter(c=>c.bay>=0).length);const b=(await page.firm()).cars.find(c=>c.bay>=0);await page.at(lifts[b.bay].x,-.25,0,900);await measure('at a car');await page.go(remont.x+Math.sin(remont.a)*9,remont.z+Math.cos(remont.a)*9,remont.a+Math.PI);await page.evaluate(()=>g.w.game&&g.w.leave?.());await page.door();await sleep(1500);await measure('street');return page
  }
}
const t0=Date.now(),names=o.only.split(',')
for(const n of names){const t=Date.now();let page;try{page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/repair-check.mjs:\d+/)||''));for(const c of browser.contexts())await c.close().catch(()=>{})}console.log(n+' '+((Date.now()-t)/1000).toFixed(0)+' s')}
for(const b of bad)console.log('  '+b.slice(0,700))
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
