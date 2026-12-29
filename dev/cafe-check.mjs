// B2088: the café played in the page: with the keyboard (bought at the counter, people, the menu, tables and a machine, two customers served by
// hand, a talk, the customers who come by the clock, out by the door), on a phone with fingers, with a controller alone, and by two: one
// buys something to eat in the other's café. A part takes about a minute.
//   node dev/cafe-check.mjs [--hour 13] [--port 9100] [--only keys,phone,pad,two] [--shots dir]
// It starts a server of its own whose clock says half past that hour, Tallinn time, whatever the hour is outside: the café goes by the clock.
// --hour 9 is the morning: the baker comes as soon as somebody is hired, so the shelf is full and nothing can be sent for; from noon on it is not.
//   --url http://127.0.0.1:9100   a server that runs already instead (DEBUG=1 MONEY_EARN_BURST=60000), with the hour it has: from seven to six in the evening
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {R,cafe,goods,goodKeys} from '../public/cafe-rules.js'
import {hall,stationAt} from '../public/plugins/kohvik/room-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string'},port:{type:'string',default:'9100'},hour:{type:'string',default:'13'},only:{type:'string',default:'keys,phone,pad,two'},shots:{type:'string'},times:{type:'boolean'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],h=3600e3
const clock=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(t).map(q=>[q.type,+q.value]));return p.hour%24+p.minute/60}
let server=null
if(!o.url){
  const by=Math.round((+o.hour+.5-clock(Date.now()))*h);o.url='http://127.0.0.1:'+o.port
  server=spawn(process.execPath,['--import','data:text/javascript,const real=Date.now;Date.now=()=>real()+('+by+')','server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'ignore',env:{...process.env,DEBUG:'1',MONEY_EARN_BURST:'60000',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
  process.on('exit',()=>server.kill());let up=false
  for(let i=0;i<100&&!up&&server.exitCode===null;i++){await sleep(200);up=await fetch(o.url).then(r=>r.ok,()=>false)}
  if(!up||server.exitCode!==null){console.log('VIGA no server of its own on port '+o.port+' (is the port taken?)');process.exit(1)}
}
const {browser}=await launch()
const ok=(part,what,yes,more='')=>{if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
async function join(name,size=[1080,640],init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,...init&&{init}},name)
  page.setDefaultTimeout(8000);page.errors=errors
  await page.evaluate(async()=>{window.g=await import('./game.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.until=async(expression,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(expression))return true;await sleep(100)}return false}
  page.go=async(x,z,a)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,60000);await sleep(900);await page.evaluate(a=>{g.p.a=a},a);await sleep(200)}
  page.firm=()=>page.evaluate(()=>test.cafe.view);page.app=()=>page.evaluate(()=>document.querySelector('#firmaApp')?.innerText||'');page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'')
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'});page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async()=>{for(let i=0;i<14;i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(110)}await page.until(`g.stats.money>9000`)}
  page.idle=()=>page.until(`!test.cafe.waiting`);page.fire=async(op,o={})=>{await page.idle();await page.evaluate(([op,o])=>test.cafe.send(op,o),[op,o]);await page.idle();await sleep(130)}
  page.hurry=async ms=>{await page.evaluate(ms=>g.net.send({cafe:{hurry:ms}}),ms);await sleep(160)}
  page.press=async t=>{await page.locator('#firmaApp button',{hasText:t}).first().click();await sleep(120);await page.idle();await sleep(200)}
  page.at=async(x,z,a,y=0,ms=500)=>{await page.evaluate(([x,z,a,y])=>{g.w.warp(x,z,a);g.p.y=y},[x,z,a,y]);await sleep(ms)}
  page.door=()=>page.go(cafe.x,cafe.z,cafe.a)
  page.enter=async()=>{await page.door();await page.keyboard.press('KeyE');return page.until(`g.w.game?.id==='kohvik'`,15000)}
  page.hire=async()=>{for(const n of await page.evaluate(async()=>(await import('./business-staff.js')).candidates(test.cafe.view,g.net.now()).map(q=>q.n).slice(0,2)))await page.fire('hire',{n})}
  page.quiet=async()=>{for(let i=0;i<12&&await page.evaluate(()=>document.body.classList.contains('asking'));i++){await page.keyboard.press('Digit1');await sleep(350)}}
  // One customer served as a player does it: a talk, the things from the shelf, back to the counter.
  page.serve=async(press,quick)=>{ // quick: hands faster than the five seconds between two customers
    await page.at(hall.own.x,hall.own.z,Math.PI);if(!/Teeninda/.test(await page.prompt()))return 'no customer: '+await page.prompt()
    await press();if(!await page.until(`!!test.kohvik.job`,3000))return 'no job';await sleep(quick?500:1300);await page.shot('ask');await page.quiet()
    const wish=await page.evaluate(()=>test.kohvik.job.wish.goods)
    for(const g of wish){const q=stationAt(goodKeys.indexOf(g));await page.at(q.x,-3.75,0,0,quick?200:500);const t=await page.prompt();if(!t.includes(goods[g].name.toLowerCase()))return 'at '+g+': '+t;await press();await sleep(quick?120:300)}
    await page.shot('tray');const n=(await page.firm()).shifts;await page.at(hall.own.x,hall.own.z,Math.PI,0,quick?200:500);const t=await page.prompt();if(!/Anna/.test(t))return 'to give: '+t
    const since=await page.evaluate(()=>g.net.now()-test.cafe.view.lastShift);if(o.times)console.log('since the last customer',Math.round(since),'ms')
    if(since<R.counter.gap+300){await press();await sleep(300);if(!await page.evaluate(()=>!!test.kohvik.job))return 'too early, and the customer was sent away';await sleep(R.counter.gap+500-since)} // hands go no faster
    await press()
    return await page.until(`test.cafe.view.shifts===${n+1}`,5000)?'':'not counted: '+await page.evaluate(()=>[...document.querySelectorAll('[id*=toast],[class*=toast]')].map(e=>e.innerText).join('|')+' '+(g.net.now()-test.cafe.view.lastShift))
  }
  return page
}
const fits=async(page,say,n)=>{const small=await page.evaluate(()=>[...document.querySelectorAll('#firmaApp button,#firmaApp input')].filter(e=>e.getClientRects().length).map(e=>[e.innerText||e.getAttribute('aria-label'),e.getBoundingClientRect()]).filter(([,r])=>r.height<40||r.width<40||r.right>innerWidth+1||r.left<0).map(([t])=>t));say(n+': nothing small or over the edge',!small.length,small)}
const parts={
  async keys(){
    const page=await join('Mari'),say=(w,y,m)=>ok('keys',w,y,m),key=c=>page.keyboard.press(c);await page.rich();await page.door();say('E at the door',/Kohvik/.test(await page.prompt()),await page.prompt());await key('KeyE');say('inside',await page.until(`g.w.game?.id==='kohvik'`,15000));await sleep(700)
    await page.at(1.6,-1,0);say('E buys the place',/Osta/.test(await page.prompt()),await page.prompt());await page.evaluate(()=>test.cafe.show());await sleep(600);await page.shot('buy');const had=await page.cash();await page.locator('#firmaApp input').first().fill('  Mari   Kohvik ');await page.press('Osta kohvik')
    say('bought',await page.until(`test.cafe.view?.name==='Mari Kohvik'`),await page.app());say('paid once',await page.cash()===had-R.price,[had,await page.cash()]);await page.fire('put',{n:600})
    await page.press('Inimesed');await page.press('Võta tööle');await page.press('Võta tööle');say('two hired',(await page.firm()).people.length===2,await page.firm())
    await page.press('Lett');await page.shot('counter');const v=await page.firm(),plan=v.plan.kohv,hour=clock(await page.evaluate(()=>g.net.now())),baker=hour>=R.morning&&hour<12,has=g=>(v.stock[g]||[]).reduce((n,[m])=>n+m,0),sold=Object.keys(v.menu)
    say(baker?'before noon the baker comes at once to a café with people':'after noon the baker comes tomorrow',baker?sold.every(g=>has(g)>=v.plan[g]*.7):sold.some(g=>has(g)<3),[hour,v.stock,v.plan]);await page.press('5 rohkem');say('the baker brings more',(await page.firm()).plan.kohv===plan+5,(await page.firm()).plan);await page.press('Kallis');say('dearer',(await page.firm()).menu.kohv==='kallis');if(baker)say('nothing to send for with a full shelf',!/Too kohe/.test(await page.app()),await page.app());else{await page.press('Too kohe');say('sent for',(await page.firm()).coming.length===1,await page.firm())}
    await page.fire('put',{n:Math.floor(900-(await page.firm()).till/100)});await page.press('Koht');await page.press('Osta kaks lauda');say('more tables',(await page.firm()).more===1);await page.fire('put',{n:600});await page.press('Osta · €700');say('a machine',(await page.firm()).kit.includes('masin'),await page.firm());await page.evaluate(()=>g.phoneApp.toggle());await page.hurry(h)
    await page.evaluate(()=>test.cafe.load(true));await sleep(500);say('what was sent for is on the shelf',(await page.firm()).coming.length===0,(await page.firm()).coming)
    // Two customers served by hand.
    for(let i=0;i<2;i++){const e=await page.serve(()=>key('KeyE'),i===1);say('customer '+(i+1)+' served',!e,e);await sleep(i?900:300);await page.quiet()}
    const c=await page.evaluate(()=>test.kohvik.cast.find(c=>c.how==='staff'));await page.at(c.x-.9,-3.6,Math.PI);say('E talks',await page.until(`/Räägi/.test(document.querySelector('#prompt')?.textContent||'')`,6000),await page.prompt())
    // They come, queue, sit; all from the clock.
    say('customers come',await page.until(`test.kohvik.customers.length>1`,40000));say('and sit down',await page.until(`test.kohvik.customers.some(c=>c.y<-.2)`,45000));await page.at(5.4,3.9,.75);await page.shot('room')
    await page.at(0,hall.Z-1.5,Math.PI);await page.keyboard.down('KeyW');say('out by the door',await page.until(`!g.w.game`,8000));await page.keyboard.up('KeyW');return page
  },
  async phone(){
    const page=await join('Telefon',[390,844]),say=(w,y,m)=>ok('phone',w,y,m);await page.rich();const tap=async t=>{await page.locator('#firmaApp button',{hasText:t}).first().tap();await sleep(150);await page.idle();await sleep(250)}
    const app=()=>page.evaluate(()=>{const f=g.phoneApp;if(!f.open)f.toggle();f.use('firma')});await app();await sleep(500);say('nothing owned: all of them to choose from',(await page.app()).split('€').length>=4,await page.app());await fits(page,say,'list');await page.shot('phone-list');await tap('Kohvik');say('far away the app shows the way',/Juhata kohvikusse/.test(await page.app()),await page.app())
    await page.evaluate(()=>g.phoneApp.toggle());await page.door();await page.evaluate(()=>test.cafe.show());await sleep(600);await fits(page,say,'buy');await page.shot('phone-buy');await tap('Osta kohvik');say('bought',await page.until(`!!test.cafe.view`));await page.fire('put',{n:300});await page.hire();await page.evaluate(()=>test.cafe.show('now'));await sleep(300)
    await fits(page,say,'today');await page.shot('phone-now');for(const t of ['Lett','Inimesed','Raha','Koht']){await page.evaluate(t=>[...document.querySelectorAll('#firmaApp button')].filter(b=>b.innerText.trim()===t)[0].click(),t);await sleep(300);await fits(page,say,t);await page.shot('phone-'+t)}
    await page.evaluate(()=>g.phoneApp.toggle());await sleep(300);await page.locator('#pad .act').first().tap().catch(()=>{});say('a tap on the hint leads in',await page.until(`g.w.game?.id==='kohvik'`,15000));await sleep(900);await page.at(hall.own.x,hall.own.z,Math.PI);await page.shot('phone-room')
    const act=async()=>{await page.locator('#pad .act').first().tap()};const e=await page.serve(act);say('served with fingers',!e,e);return page
  },
  async pad(){
    const page=await join('Pult',[1080,640],plug),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.rich();await page.door();await q.press('X',90,900);if(!await page.until(`g.w.game?.id==='kohvik'`,4000))await q.press('A',90,900);say('in by a button',await page.until(`g.w.game?.id==='kohvik'`,12000));await sleep(700)
    const some=await page.evaluate(()=>test.cafe.shops.length);await page.at(...some?[hall.list.x,hall.list.z-1,Math.PI]:[1.6,-1,0]);await q.press('X',90,900);if(!await q.top())await q.press('A',90,900);if(some){await q.to('Tahan oma');await q.press('A',90,900)}say('the app is open',/Osta kohvik/.test(await page.app()),await q.top())
    await q.to('Osta kohvik');await q.press('A',90,900);say('bought',await page.until(`!!test.cafe.view`),await q.top());await q.to('Inimesed');await q.press('A',90,600);await q.to('Võta tööle');await q.press('A',90,900);say('hired',await page.until(`test.cafe.view.people.length===1`),await q.top());await page.shot('pad-people')
    await q.press('B',90,400);await q.press('B',90,400);for(let i=0;i<30&&await q.top();i++)await sleep(100);say('B shuts it',!(await q.top()),await q.top());return page
  },
  async two(){
    const [a,b]=await Promise.all([join('Anu'),join('Bert')]),say=(w,y,m)=>ok('two',w,y,m);await Promise.all([a.rich(),b.rich()]);await a.door();const twice=(page,m)=>page.evaluate(m=>{g.net.send(m);setTimeout(()=>g.net.send(m),250)},m)
    const had=await a.cash();await twice(a,{cafe:{op:'found',key:'kaks-korda-1',name:'Anu Kohvik',colour:2,sign:'kass',price:R.price}});await sleep(1200);say('a purchase sent twice counts once',await a.cash()===had-R.price,[had,await a.cash()]);await a.evaluate(()=>test.cafe.load(true));await sleep(300);await a.fire('put',{n:300});await a.hire()
    await Promise.all([a.enter(),b.enter()]);await sleep(1500);const k=(await b.evaluate(()=>test.cafe.shops)).find(q=>q.name==='Anu Kohvik')?.k;await b.evaluate(k=>test.cafe.load(true,k),k);say('Bert sees Anu\'s café',await b.until(`test.kohvik.b?.name==='Anu Kohvik'`),await b.evaluate(()=>test.kohvik.b?.name))
    await b.at(1,-1.4,0);say('E buys',/Osta midagi/.test(await b.prompt()),await b.prompt());const cash=await b.cash(),till=(await a.firm()).till;await b.keyboard.press('KeyE');await sleep(700);await b.shot('menu');await b.keyboard.press('Digit1');say('in the hand',await b.until(`g.stats.snack?.k.startsWith('kohvik:')`),await b.evaluate(()=>g.stats.snack));await b.shot('eat')
    const paid=cash-await b.cash()||await b.evaluate(()=>0);say('the owner hears of it',await a.until(`test.cafe.view.book.some(l=>l.kind==='guest')`),(await a.firm()).book);const l=(await a.firm()).book.find(l=>l.kind==='guest');say('what one paid the other got',!paid||l.cents===paid*100,[paid,l,till])
    await a.evaluate(()=>test.cafe.show('till'));await sleep(500);say('in the book',/Teised mängijad/.test(await a.app()),await a.app());await a.shot('book')
    const w=await Promise.all([a,b].map(q=>q.evaluate(()=>test.kohvik.customers.map(c=>c.id).sort().join())));say('both see the same customers',w[0]===w[1]||w[0].split(',').filter(x=>w[1].includes(x)).length>=w[0].split(',').length-1,w)
    ok('two','no error at the other',!b.errors.length,b.errors.slice(0,3));await b.close();return a
  }
}
const t0=Date.now(),names=o.only.split(',')
for(let i=0;i<names.length;i+=2)await Promise.all(names.slice(i,i+2).map(async n=>{const t=Date.now();try{const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/cafe-check.mjs:\d+/)||''))}console.log(n+' '+((Date.now()-t)/1000).toFixed(0)+' s')}))
for(const b of bad)console.log('  '+b.slice(0,700))
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
