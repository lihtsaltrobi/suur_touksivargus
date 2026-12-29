// B2089: letting a home out, played in the page: with the keyboard (two homes bought at the agency, the one lived in refused, a room repaired by
// hand, the rent set, somebody chosen in the room, rent that comes with the clock moved on, a visit and what is settled there, the lease
// ended, the home sold), on a phone with fingers, and with a controller alone. About a minute.
//   node dev/rent-check.mjs [--port 9150] [--only keys,phone,pad] [--shots dir] [--url http://127.0.0.1:9150: a DEBUG=1 MONEY_EARN_BURST=60000 server that runs already]
// It starts a server of its own; the clock of the homes is moved by {rent:{hurry}}, which only a test server hears.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {agency,byId} from '../public/plugins/maakler/rules.js'
import {events} from '../public/rent-lines.js'
const {values:o}=parseArgs({options:{url:{type:'string'},port:{type:'string',default:'9150'},only:{type:'string',default:'keys,phone,pad'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],H=3600e3,live='paide',home='koorti',l=byId[home]
if(!o.url){
  o.url='http://127.0.0.1:'+o.port
  const server=spawn(process.execPath,['server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'ignore',env:{...process.env,DEBUG:'1',MONEY_EARN_BURST:'60000',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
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
  page.until=async(expression,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(expression))return true;await sleep(80)}return false}
  page.go=async(x,z)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,60000);await sleep(700)}
  page.of=id=>page.evaluate(id=>test.rent.of(id),id);page.view=()=>page.evaluate(()=>test.rent.view);page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'')
  page.app=()=>page.evaluate(()=>(document.querySelector('#portal[open]')||document.querySelector('#uksemattApp'))?.innerText||'');page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'});page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async n=>{for(let i=0;i<20&&await page.cash()<n;i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(110)}}
  page.idle=()=>page.until(`!test.rent.waiting`);page.fire=async(op,o={})=>{await page.idle();await page.evaluate(([op,o])=>test.rent.send(op,o),[op,o]);await page.idle();await sleep(120)}
  page.hurry=async ms=>{await page.evaluate(ms=>g.net.send({rent:{hurry:ms}}),ms);await sleep(140)}
  // A button of the page by its words; twice: it asks once more.
  page.press=async(t,twice)=>{for(let i=0;i<(twice?2:1);i++){const b=page.locator('#uksemattApp button',{hasText:twice&&i?/kinnita|Kolib sisse/:t}).first();await(small?b.tap():b.click());await sleep(120)}await page.idle();await sleep(150)}
  page.at=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>g.w.warp(x,z,a),[x,z,a]);await sleep(350)}
  page.phone=async id=>{await page.evaluate(id=>{const f=g.phoneApp;if(!f.open)f.toggle();f.use('uksematt');g.w.rentPage(id)},id);await sleep(350)};page.shut=()=>page.evaluate(()=>{if(g.phoneApp.open)g.phoneApp.toggle()})
  // Both homes, bought in the agency's room.
  page.own=async()=>{
    await page.rich(1500);await page.go(agency.x,agency.z);await page.evaluate(async()=>{(await import('./rooms.js')).enter(g.plugins.find(q=>q.id==='maakler'))});await page.until(`g.p.room==='maakler'`);await sleep(400)
    for(const id of [live,home]){await sleep(500);await page.evaluate(id=>test.estate.purchase(id),id);if(!await page.until(`test.estate.owned().includes('${id}')`))return false}
    const r=await page.until(`test.rent.view?.homes.length===2`);await page.evaluate(async()=>(await import('./rooms.js')).exit());return r
  }
  page.door=async()=>{await page.go(l.x,l.z);await page.until(`!!test.estate.door('${home}')`,20000);const d=await page.evaluate(id=>test.estate.door(id),home);await page.evaluate(d=>{debug.teleport(d.x,d.z);g.p.a=d.a},d);return page.until(`/Kodu|Koputa/.test(document.querySelector('#prompt')?.textContent||'')`,15000)}
  // Somebody comes who would live here, within a few lots.
  page.people=async()=>{for(let i=0;i<30;i++){if((await page.of(home)).people?.length)return true;await page.evaluate(()=>{const v=test.rent.view.homes.find(h=>h.mode==='list');test.rent.send('rent',{home:v.id,rent:Math.max(100,Math.round(v.fair.rent*.07)*10)})});await sleep(200);if((await page.of(home)).people?.length)return true}return false}
  return page
}
const fits=async(page,say,n)=>{const small=await page.evaluate(()=>[...document.querySelectorAll('#uksemattApp button,#uksemattApp input')].filter(e=>e.getClientRects().length).map(e=>[e.innerText||e.getAttribute('aria-label'),e.getBoundingClientRect()]).filter(([,r])=>r.height<40||r.width<40||r.right>innerWidth+1||r.left<0).map(([t])=>t));say('all of it can be tapped: '+n,!small.length,small)}
const parts={
  async keys(){
    const page=await join('Mari'),say=(w,y,m)=>ok('keys',w,y,m),key=c=>page.keyboard.press(c)
    say('two homes',await page.own(),await page.view())
    await page.phone();await page.shot('list');say('both in the list, one lived in',/Siin elad sina/.test(await page.app()),await page.app())
    await page.phone(live);await page.shot('lived');const t=await page.app();say('the one lived in cannot be let or sold',!/Pane Uksematti|Müü kohe/.test(t)&&/Koli välja/.test(t),t)
    await page.fire('list',{home:live,rent:300,sure:true});await page.fire('sale',{home:live,sure:true});say('nor by a message of one\'s own making',(await page.of(live)).mode==='',await page.of(live));await page.shut()
    // In the home: the bucket.
    say('at its door',await page.door(),await page.prompt());await key('KeyE');say('in',await page.until(`!!test.rentRoom.now?.bucket`,12000),await page.evaluate(()=>test.rentRoom.now));await sleep(900);await page.shot('room-worn')
    const b=await page.evaluate(()=>test.rentRoom.now.bucket),was=await page.of(home),price=was.rooms[0].hea,had=await page.cash();await page.at(b.x+.6,b.z+.7,.6);say('E by the bucket',/Remondi/.test(await page.prompt()),await page.prompt());await key('KeyE');await sleep(900);await page.shot('repair-ask');await key('Digit1')
    say('the room is done and paid for',await page.until(`test.rent.of('${home}').rooms[0].c===100`),await page.of(home));say('at the price that stood there',await page.until(`Math.floor(g.stats.money)===${had-price}`),[had,price,await page.cash()]);await page.at(0,l.d/2-1.5,0);await sleep(300);await page.shot('room-done')
    // Offered, asked twice; the rent set by the steps.
    await page.phone(home);await page.shot('home');const v0=await page.app();await page.press('−');say('the rent steps',await page.app()!==v0);await page.press('Pane Uksematti',true);say('offered',(await page.of(home)).mode==='list',await page.app())
    say('somebody comes',await page.people(),await page.of(home));await sleep(500);await page.shot('applicants');await page.shut()
    say('and stands in the room',await page.until(`test.rentRoom.now?.people.some(q=>q.there)`),await page.evaluate(()=>test.rentRoom.now));const q=await page.evaluate(()=>test.rentRoom.now.people.find(q=>q.there));await page.at(q.x-.5,q.z+1.2,-.3);say('E talks',await page.until(`/Räägi/.test(document.querySelector('#prompt')?.textContent||'')`,4000),await page.prompt())
    await key('KeyE');await sleep(900);await page.shot('talk');await key('Digit1');say('an answer to a question',await page.until(`test.rent.of('${home}').people.some(q=>Object.keys(q.said).length>1)`),await page.of(home));await sleep(900);await page.evaluate(()=>document.activeElement?.blur())
    await page.evaluate(()=>[...document.querySelectorAll('#askMenu button')].find(b=>/Anna võtmed/.test(b.innerText))?.click());await sleep(900);await page.evaluate(()=>[...document.querySelectorAll('#askMenu button')].find(b=>/võtmed on sinu/.test(b.innerText))?.click())
    say('moved in',await page.until(`!!test.rent.of('${home}').tenant`),await page.of(home));say('and the owner is out',await page.until(`!g.w.game`,8000))
    // The clock moves on: rent comes; then something happens that is settled there.
    await page.hurry(26*H);const till=(await page.view()).till;say('rent has come',till>0,till);let ev=null
    for(let i=0;i<120&&!ev;i++){const h=await page.of(home);if(!h.tenant){if(!await page.people())break;await page.fire('let',{home,n:(await page.of(home)).people[0].n});continue}if(h.tenant.ev&&events[h.tenant.ev.id].kohal){ev=h.tenant.ev;break}await page.hurry(6*H)}
    say('something happened',!!ev);await page.phone(home);await page.shot('event');await page.shut()
    say('the door says who lives there',await page.door()&&/Koputa/.test(await page.prompt()),await page.prompt());await page.shot('door');await key('KeyE');say('let in',await page.until(`test.rentRoom.now?.visit&&test.rentRoom.now.people[0]?.there`,12000),await page.evaluate(()=>[g.p.room,test.rentRoom.now]));await sleep(900);await page.shot('visit')
    const f=await page.evaluate(()=>test.rentRoom.now.people[0]);await page.at(f.x-.5,f.z+1.2,-.3);await sleep(200);await key('KeyE');await sleep(900);await page.shot('visit-talk');await key('Digit1');say('settled on the spot',await page.until(`!test.rent.of('${home}').tenant.ev`),await page.of(home));await sleep(1200);await key('Digit1');await sleep(400)
    await page.evaluate(async()=>(await import('./rooms.js')).exit())
    // The till, the end of the lease, the sale.
    await page.phone();const cash=await page.cash(),n=Math.floor((await page.view()).till/100);await page.locator('#uksemattApp input').first().fill(String(n));await page.press('Võta välja');say('the till paid out',await page.until(`Math.floor(g.stats.money)===${cash+n}`),[cash,n,await page.cash()])
    await page.phone(home);say('no sale while somebody lives there',!/Müü kohe/.test(await page.app()));await page.press('Ütle leping üles',true);await page.hurry(73*H);await page.phone(home);say('moved out',!(await page.of(home)).tenant,await page.of(home));await page.shot('left')
    await page.press('Võta kuulutus maha');await page.shot('sale');const money=await page.cash(),sum=(await page.of(home)).sale.now;await page.press('Müü kohe maaklerile',true);say('sold for what stood there',await page.until(`!test.estate.owned().includes('${home}')&&Math.floor(g.stats.money)>=${money+Math.min(sum,1)}`),[money,sum,await page.cash()]);say('for less than it cost',sum<l.price+price,[sum,l.price]);await page.shot('sold');return page
  },
  async phone(){
    const page=await join('Telefon',[390,844]),say=(w,y,m)=>ok('phone',w,y,m);say('two homes',await page.own())
    await page.evaluate(()=>{const f=g.phoneApp;if(!f.open)f.toggle();f.use('firma')});await sleep(600);const line=page.locator('#firmaApp button',{hasText:'Üürikodud'}).first();await line.tap();await sleep(400);say('from "Äri" straight to the homes',await page.evaluate(()=>g.phoneApp.app)==='uksematt',await page.app());await page.shot('phone-list');await fits(page,say,'list')
    await page.locator('#uksemattApp [data-mine='+home+']').tap();await sleep(300);await fits(page,say,'home');await page.shot('phone-home');await page.press('Pane Uksematti',true);say('offered',(await page.of(home)).mode==='list');say('somebody comes',await page.people());await sleep(700);await fits(page,say,'applicants');await page.shot('phone-applicants')
    await page.press('Millal sa üüri maksad?').catch(()=>page.press('Kuidas sa asju hoiad?'));say('asked on the phone',(await page.of(home)).people.some(q=>Object.keys(q.said).length>1));await page.press('Anna võtmed',true);say('moved in',await page.until(`!!test.rent.of('${home}').tenant`),await page.of(home))
    for(let i=0;i<60&&!(await page.of(home)).tenant?.ev;i++){await page.hurry(12*H);if(!(await page.of(home)).tenant){if(!await page.people())break;await page.fire('let',{home,n:(await page.of(home)).people[0].n})}}
    const e=(await page.of(home)).tenant?.ev;say('something happened',!!e);await sleep(300);await fits(page,say,'event');await page.shot('phone-event');await page.press(Object.values(events[e.id].ways)[0]);say('answered',!(await page.of(home)).tenant?.ev,await page.of(home));return page
  },
  async pad(){
    const page=await join('Pult',[1080,640],plug),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);say('two homes',await page.own());await page.phone();await sleep(300)
    await q.to(l.title);await q.press('A',90,500);say('the home\'s page',/Pane üürile/.test(await page.app()),await page.app());await q.to('Pane Uksematti');await q.press('A',90,300);await q.press('A',90,700);say('offered with two presses',await page.until(`test.rent.of('${home}').mode==='list'`,3000),await q.top())
    await q.press('B',90,400);say('B goes back to the list',/Korraga saab/.test(await page.app()),await page.app());return page
  }
}
const t0=Date.now(),names=o.only.split(',')
await Promise.all(names.map(async n=>{const t=Date.now();try{const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/rent-check.mjs:\d+/)||''))}console.log(n,((Date.now()-t)/1000).toFixed(0)+' s')}))
for(const b of bad)console.log('  '+b.slice(0,700))
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
