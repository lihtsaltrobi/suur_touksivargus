// B2091: the submarine yard played in the page: with the keyboard (walked in from the quay, up to the captain's desk, bought, an order, steel
// and an engine, people, a seam, a talk, out by the door), on a phone with fingers, with a controller alone, and a ship launched and
// tried with somebody else on the quay. A part takes about a minute; 'launch' two, for the events themselves are that long.
//   node dev/yard-check.mjs --url http://127.0.0.1:9100 [--only keys,phone,pad,launch] [--shots dir]
// The server: DEBUG=1 MONEY_EARN_BURST=60000 (the yard costs more than a new player may earn at once). Between ten at night and eleven in the
// morning, Tallinn time, some of the staff are at home.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {R,yard,at,offers} from '../public/yard-rules.js'
import {hall} from '../public/plugins/laevatehas/hall-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:9100'},only:{type:'string',default:'keys,phone,pad,launch'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],{browser}=await launch(),h=3600e3
const ok=(part,what,yes,more='')=>{if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
async function join(name,size=[1080,640],init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,...init&&{init}},name)
  page.setDefaultTimeout(8000);page.errors=errors
  await page.evaluate(async()=>{window.g=await import('./game.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.until=async(expression,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(expression))return true;await sleep(100)}return false}
  page.go=async(x,z,a)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,60000);await sleep(900);await page.evaluate(a=>{g.p.a=a},a);await sleep(200)}
  page.firm=()=>page.evaluate(()=>test.yard.view);page.app=()=>page.evaluate(()=>document.querySelector('#firmaApp')?.innerText||'');page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'')
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'});page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async()=>{for(let i=0;i<14;i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(110)}await page.until(`g.stats.money>9000`)}
  page.idle=()=>page.until(`!test.yard.waiting`);page.fire=async(op,o={})=>{await page.idle();await page.evaluate(([op,o])=>test.yard.send(op,o),[op,o]);await page.idle();await sleep(130)}
  page.hurry=async ms=>{await page.evaluate(ms=>g.net.send({yard:{hurry:ms}}),ms);await sleep(160)}
  page.press=async t=>{await page.locator('#firmaApp button',{hasText:t}).first().click();await sleep(120);await page.idle();await sleep(200)}
  page.price=(what,from)=>page.evaluate(async([a,b])=>(await import('./yard-rules.js')).priceOf(test.yard.view,a,b,g.net.now()),[what,from])
  page.at=async(x,z,a,y=0)=>{await page.evaluate(([x,z,a,y])=>{g.w.warp(x,z,a);g.p.y=y},[x,z,a,y]);await sleep(500)}
  page.door=()=>page.go(yard.door.x,yard.door.z,yard.a+Math.PI)
  // Looks in every three hours, as a careful owner, until the stage is over; a yard that shut is opened.
  page.build=async stage=>{for(let i=0;i<60&&(await page.firm()).ship.stage!==stage;i++){const v=await page.firm();if(v.rest)await page.fire('wake');else if(v.ship.ready)await page.fire('next');else{await page.hurry(4*h);await page.fire('pace',{pace:i%2?'tava':'hoolas'})}}return (await page.firm()).ship.stage===stage}
  return page
}
const fits=async(page,say,n)=>{const small=await page.evaluate(()=>[...document.querySelectorAll('#firmaApp button,#firmaApp input')].filter(e=>e.getClientRects().length).map(e=>[e.innerText||e.getAttribute('aria-label'),e.getBoundingClientRect()]).filter(([,r])=>r.height<40||r.width<40||r.right>innerWidth+1||r.left<0).map(([t])=>t));say(n+': nothing small or over the edge',!small.length,small)}
const parts={
  async keys(){
    const page=await join('Mari'),say=(w,y,m)=>ok('keys',w,y,m);await page.rich();await page.door();say('E at the door',/Allveelaevahall/.test(await page.prompt()),await page.prompt())
    await page.keyboard.press('KeyE');say('inside',await page.until(`g.w.game?.id==='laevatehas'`,15000));await sleep(800);await page.shot('empty')
    // On foot up the stairs to the desk.
    await page.at(hall.stairs.x,hall.stairs.z1+.7,0);await page.keyboard.down('KeyW');const up=await page.until(`g.p.y>${hall.office.floor-.05}&&g.p.z<1.5`,9000);await page.keyboard.up('KeyW');say('up the stairs on foot',up,await page.evaluate(()=>[g.p.x,g.p.y,g.p.z]))
    await page.at(-14.6,hall.desk.z,-Math.PI/2,hall.office.floor);say('E at the desk',/Kapteni laud/.test(await page.prompt()),await page.prompt());await page.keyboard.press('KeyE');await sleep(700);await page.shot('buy')
    const had=await page.cash();await page.locator('#firmaApp input').first().fill('  Mari   Laevad ');await page.press('Osta tehas');say('bought',await page.until(`test.yard.view?.name==='Mari Laevad'`),await page.app());say('paid once',await page.cash()===had-R.price,[had,await page.cash()])
    say('three orders to choose from',(await page.app()).split('Võta tellimus').length===4);await page.shot('orders');await page.press('Võta tellimus');say('an order in hand, the first payment in the till',await page.until(`!!test.yard.view.ship&&test.yard.view.till>${R.cash}`),await page.firm())
    await page.press('Terasetalu ladu');await page.press('Trammimootor');let v=await page.firm();say('steel and an engine',!!v.ship.steel&&!!v.ship.motor,v.ship)
    await page.press('Inimesed');await page.shot('people');await page.press('Võta tööle');await page.press('Võta tööle');say('two hired',(await page.firm()).people.length===2,await page.firm())
    await page.evaluate(()=>g.phoneApp.toggle());await page.at(-3,6,-.9);say('they come to the ship',await page.until(`test.yardHall.cast.length>0`),v);await page.hurry(5*h);await page.fire('pace',{pace:'tava'});say('the hull grows',await page.until(`test.yard.live().ship.done>1&&!!test.yardHall.ship`));await sleep(700);await page.shot('hull')
    const c=await page.evaluate(()=>test.yardHall.cast[0]);if(c){await page.at(c.x-1.3,c.z+.4,-1.2);say('E talks',/Räägi/.test(await page.prompt()),await page.prompt());await page.keyboard.press('KeyE');await sleep(500);await page.shot('talk');const mood=(await page.firm()).people.find(q=>q.n===+c.k.slice(1)).mood;await page.keyboard.press('Digit1');await sleep(900);say('a good word lifts the mood',(await page.firm()).people.find(q=>q.n===+c.k.slice(1)).mood>mood+3);await page.keyboard.press('Digit1');await sleep(400)}
    // A seam of one's own.
    await page.at(hall.ship.x+2.9,-3.4,Math.PI/2);say('E at the hull',/Keevita/.test(await page.prompt()),await page.prompt());const was=(await page.firm()).ship.done;await page.keyboard.press('KeyE');await sleep(1200);await page.shot('weld');say('a seam counted',await page.until(`test.yard.view.welds===1&&test.yard.view.ship.done>${was}`),await page.firm())
    await page.at(hall.door.x,hall.Z-1.6,Math.PI);await page.keyboard.down('KeyW');say('out by the door',await page.until(`!g.w.game`,8000));await page.keyboard.up('KeyW');return page
  },
  async phone(){
    const page=await join('Telefon',[390,844]),say=(w,y,m)=>ok('phone',w,y,m);await page.rich();const tap=async t=>{await page.locator('#firmaApp button',{hasText:t}).first().tap();await sleep(150);await page.idle();await sleep(250)}
    await page.evaluate(()=>test.yard.show());await sleep(500);say('far away the app shows the way',/Juhata laevatehasesse/.test(await page.app()));await page.evaluate(()=>g.phoneApp.toggle());await page.door();await page.evaluate(()=>test.yard.show());await sleep(600);await fits(page,say,'buy');await page.shot('phone-buy')
    await tap('Osta tehas');say('bought',await page.until(`!!test.yard.view`));await fits(page,say,'orders');await page.shot('phone-orders');await tap('Võta tellimus');say('ordered',await page.until(`!!test.yard.view.ship`));await fits(page,say,'ship');await page.shot('phone-ship')
    for(const t of ['Inimesed','Raha','Tehas']){await page.evaluate(t=>[...document.querySelectorAll('#firmaApp button')].filter(b=>b.innerText.trim()===t)[0].click(),t);await sleep(300);await fits(page,say,t);await page.shot('phone-'+t)}
    await page.evaluate(()=>{const f=g.phoneApp;f.use('home');f.use('firma')});await sleep(300);await page.locator('#phoneBack').first().tap();await sleep(300);say('the list of all',/Veel võimalusi/.test(await page.app()),await page.app());await tap('Tõuksirent');say('the rental beside it',/tõuks/i.test(await page.app())&&!/Laevu ehitatud/.test(await page.app()));await page.locator('#phoneBack').first().tap();await sleep(300);await tap('Laevatehas')
    await page.evaluate(()=>g.phoneApp.toggle());await sleep(300);await page.locator('#pad .act').first().tap().catch(()=>{});say('a tap on the hint leads in',await page.until(`g.w.game?.id==='laevatehas'`,15000));await sleep(900);await page.shot('phone-hall');return page
  },
  async pad(){
    const page=await join('Pult',[1080,640],plug),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.rich();await page.door();await q.press('X',90,900);if(!await page.until(`g.w.game?.id==='laevatehas'`,4000))await q.press('A',90,900);say('in by a button',await page.until(`g.w.game?.id==='laevatehas'`,12000));await sleep(700)
    await page.at(-14.6,hall.desk.z,-Math.PI/2,hall.office.floor);await q.press('X',90,900);let t=await q.top();if(!t?.text?.includes('Laevatehas')){await q.press('A',90,900);t=await q.top()}say('the desk opens the app',!!t?.text?.includes('Laevatehas'),t)
    await q.to('Osta tehas');await q.press('A',90,900);say('bought',await page.until(`!!test.yard.view`),await q.top());await page.shot('pad-orders');await q.to('Võta tellimus');await q.press('A',90,900);say('ordered',await page.until(`!!test.yard.view.ship`),await q.top())
    await q.to('Vanaraua');await q.press('A',90,900);say('steel',await page.until(`!!test.yard.view.ship.steel`),await q.top());await q.press('B',90,400);await q.press('B',90,400);say('B shuts it',!(await q.top()),await q.top());return page
  },
  async launch(){
    const a=await join('Omanik'),say=(w,y,m)=>ok('launch',w,y,m);await a.rich();await a.door();await a.fire('found',{name:'Suur Vesi',colour:5,sign:'kroon',price:R.price});await a.fire('put',{n:600})
    await a.fire('order',{n:offers(await a.firm(),await a.evaluate(()=>g.net.now()))[1].n});await a.fire('buy',{what:'steel',from:'ladu',price:await a.price('steel','ladu')});await a.fire('buy',{what:'motor',from:'tramm',price:await a.price('motor','tramm')})
    for(const n of await a.evaluate(async()=>(await import('./business-staff.js')).candidates(test.yard.view,g.net.now()).map(q=>q.n).slice(0,2)))await a.fire('hire',{n})
    say('built',await a.build('ready'),await a.firm());const e=at(-11,7),f=at(12,8);await a.go(e.x,e.z,yard.a+Math.PI+1)
    const b=await join('Vaataja');await b.go(f.x,f.z,yard.a+Math.PI-1);await a.evaluate(()=>test.yard.show('ship'));await sleep(500);const party=(await a.firm()).till>=R.party;await a.press(party?'Pidu ja':'Lase vaikselt')
    for(const q of [a,b])say('both see the launch',await q.until(`test.yardQuay.set?.show==='launch'`));say('both see the same ship',await a.evaluate(()=>test.yardQuay.set.ship)===await b.evaluate(()=>test.yardQuay.set.ship))
    await b.until(`test.yardQuay.set?.t>21`,30000);await Promise.all([a.shot('slip'),b.shot('slip-other')]);say('people on the quay',await b.evaluate(()=>test.yardQuay.set.people)>=5);say('the gate is open',await b.evaluate(()=>test.yardQuay.set.open)>1.5)
    await b.until(`test.yardQuay.set?.t>${party?43:31}`,30000);await b.shot('splash');say('over in time',await b.until(`!test.yardQuay.set?.show`,45000));say('at its moorings for both',await b.evaluate(()=>!!test.yardQuay.set.ship)&&await a.evaluate(()=>!!test.yardQuay.set.ship))
    await a.fire('trial');say('both see the trial',await b.until(`test.yardQuay.set?.show==='trial'`));await b.until(`test.yardQuay.set?.t>46`,60000);await b.shot('trial');await a.until(`!test.yardQuay.set?.show`,30000)
    const v=await a.firm();say('the leaks are told now',v.ship.stage==='back'&&Number.isFinite(v.ship.trial.leaks),v.ship);await a.evaluate(()=>test.yard.show('ship'));await sleep(500);await a.shot('hand');await a.press('Anna laev üle');const w=await a.firm();say('handed over, paid into the till, in the log',!w.ship&&w.till>v.till&&w.log.length===1,w)
    // B2088: the moored ship stops boats and swimmers.
    const wet=await b.evaluate(async()=>{const {water}=await import('./boats.js'),[x,,z]=test.yardQuay.set.at,out=[];g.G.subSolids(out);return {on:water(x,z),bodies:out.length}});say('the moored ship is solid',!wet.on&&wet.bodies===7,wet)
    say('nobody left behind',await b.evaluate(()=>test.yardQuay.set.people)===0);ok('launch','no error at the other',!b.errors.length,b.errors.slice(0,3));await b.close();return a
  }
}
const t0=Date.now(),names=o.only.split(',')
for(let i=0;i<names.length;i+=2)await Promise.all(names.slice(i,i+2).map(async n=>{const t=Date.now();try{const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/yard-check.mjs:\d+/)||''))}console.log(n+' '+((Date.now()-t)/1000).toFixed(0)+' s')}))
for(const b of bad)console.log('  '+b.slice(0,700))
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
