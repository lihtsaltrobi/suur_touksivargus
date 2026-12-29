// B2213: the bar played in the page: with the keyboard (bought at the counter, people, the evening chosen, sound, the evening opened from the stage,
// out by the door), on a phone with fingers, with a controller alone, and an evening for two: the same guests and the same performer for both, a
// drink bought in the other's bar, the owner turns the sound up and the other one hears it, something goes wrong and is settled on the spot.
//   node dev/bar-check.mjs [--hour 18] [--port 9140] [--only keys,phone,pad,show] [--shots dir]
// It starts a server of its own whose clock says half past that hour, Tallinn time, whatever the hour is outside: the bar goes by the clock. The
// evening for two comes last and moves that clock on by whole hours (SIGUSR2), so it needs the server of its own and an hour from 17 to 19.
//   --url http://127.0.0.1:9140   a server that runs already instead (DEBUG=1 MONEY_EARN_BURST=60000), for the other parts
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {R,baar,offers,artists,feeOf,dayNumber,guestPrice,drinks} from '../public/bar-rules.js'
import {dayOf} from '../public/business-rules.js'
import {hall} from '../public/plugins/nurk/room-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string'},port:{type:'string',default:'9140'},hour:{type:'string',default:'18'},only:{type:'string',default:'keys,phone,pad,show'},shots:{type:'string'},times:{type:'boolean'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],h=3600e3
const clock=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(t).map(q=>[q.type,+q.value]));return p.hour%24+p.minute/60}
let server=null
if(!o.url){
  const by=Math.round((+o.hour+.5-clock(Date.now()))*h);o.url='http://127.0.0.1:'+o.port
  server=spawn(process.execPath,['--import','data:text/javascript,const real=Date.now;let by='+by+';Date.now=()=>real()+by;process.on("SIGUSR2",()=>{by+=36e5})','server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'ignore',env:{...process.env,DEBUG:'1',MONEY_EARN_BURST:'60000',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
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
  page.firm=()=>page.evaluate(()=>test.baar.view);page.app=()=>page.evaluate(()=>document.querySelector('#firmaApp')?.innerText||'');page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'')
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'});page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async()=>{for(let i=0;i<14;i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(110)}await page.until(`g.stats.money>9000`)}
  page.idle=()=>page.until(`!test.baar.waiting`);page.fire=async(op,o={})=>{await page.idle();await page.evaluate(([op,o])=>test.baar.send(op,o),[op,o]);await page.idle();await sleep(130)}
  page.hurry=async ms=>{await page.evaluate(ms=>g.net.send({baar:{hurry:ms}}),ms);await sleep(160)}
  page.press=async t=>{const l=page.locator('#firmaApp button',{hasText:t}),same=page.locator('#firmaApp').getByRole('button',{name:t,exact:true});await (await same.count()?same:l).first().click();await sleep(120);await page.idle();await sleep(200)}
  page.at=async(x,z,a,y=0,ms=500)=>{await page.evaluate(([x,z,a,y])=>{g.w.warp(x,z,a);g.p.y=y},[x,z,a,y]);await sleep(ms)}
  page.door=()=>page.go(baar.x,baar.z,baar.a)
  page.enter=async()=>{await page.door();await page.keyboard.press('KeyE');return page.until(`g.w.game?.id==='nurk'`,15000)}
  page.hire=async()=>{for(const n of await page.evaluate(async()=>(await import('./business-staff.js')).candidates(test.baar.view,g.net.now()).map(q=>q.n).slice(0,2)))await page.fire('hire',{n})}
  page.quiet=async()=>{for(let i=0;i<12&&await page.evaluate(()=>document.body.classList.contains('asking'));i++){await page.keyboard.press('Digit1');await sleep(350)}}
  return page
}
const fits=async(page,say,n)=>{const small=await page.evaluate(()=>[...document.querySelectorAll('#firmaApp button,#firmaApp input')].filter(e=>e.getClientRects().length).map(e=>[e.innerText||e.getAttribute('aria-label'),e.getBoundingClientRect()]).filter(([,r])=>r.height<40||r.width<40||r.right>innerWidth+1||r.left<0).map(([t])=>t));say(n+': nothing small or over the edge',!small.length,small)}
const parts={
  async keys(){
    const page=await join('Mari'),say=(w,y,m)=>ok('keys',w,y,m),key=c=>page.keyboard.press(c);await page.rich();await page.door();say('E at the door',/Baar/.test(await page.prompt()),await page.prompt());await key('KeyE');say('inside',await page.until(`g.w.game?.id==='nurk'`,15000));await sleep(700)
    await page.at(-4.8,1.3,Math.PI/2);say('E buys the place',/Osta/.test(await page.prompt()),await page.prompt());await page.evaluate(()=>test.baar.show());await sleep(600);await page.shot('buy');const had=await page.cash();await page.locator('#firmaApp input').first().fill('  Mari   Baar ');await page.press('Osta baar')
    say('bought',await page.until(`test.baar.view?.name==='Mari Baar'`),await page.app());say('paid once',await page.cash()===had-R.price,[had,await page.cash()]);await page.fire('put',{n:600})
    await page.press('Inimesed');await page.press('Võta tööle');await page.press('Võta tööle');say('two hired',(await page.firm()).people.length===2,(await page.firm()).people)
    // The evening: its kind, who performs, a drink, how loud, how full, who gets in.
    const n=dayNumber(dayOf(await page.evaluate(()=>g.net.now()))),[a]=offers(n);await page.press('Õhtu');await page.press('Mälumäng');await page.press(artists[a].name);let v=await page.firm();say('the evening is set',v.eve[n]?.night==='mang'&&v.eve[n].act===a,v.eve);const was=v.taps[0];await page.locator('[data-key="kraan-0"]').click();await page.idle();await sleep(200)
    await page.press('Vali');await page.press('Puupüsti');await page.press('Uksehoidja');v=await page.firm();say('drink, sound, how full, the door',v.taps[0]!==was&&v.loud===2&&v.full==='puupusti'&&v.door==='viis',[v.taps,v.loud,v.full,v.door]);await page.shot('evening');await page.press('Homme');await page.press('Tants');say('tomorrow too',(await page.firm()).eve[n+1]?.night==='tants',(await page.firm()).eve)
    await page.fire('put',{n:Math.max(1,Math.floor(900-(await page.firm()).till/100))});await page.press('Koht');await page.press('kõrvalruum');say('a side room',(await page.firm()).more===1);await page.fire('put',{n:700});await page.press('Osta · €600');say('more taps',(await page.firm()).kit.includes('kraanid'));await page.evaluate(()=>g.phoneApp.toggle())
    // Whoever comes late is waited for: from seven at the latest.
    if(!await page.until(`test.nurk.open`,3000)){while((await page.firm()).people.length)await page.fire('fire',{n:(await page.firm()).people[0].n});const l=await page.evaluate(async()=>{const s=await import('./business-staff.js'),b=test.baar.view;return s.candidates(b,g.net.now()).filter(q=>q.bad!=='late').map(q=>q.n)});if(l[0])await page.fire('hire',{n:l[0]})}
    const open=await page.until(`test.nurk.open`,4000)
    await page.at(hall.desk.x,hall.desk.z+1.05,0);say('E at the sound desk',/Heli/.test(await page.prompt()),await page.prompt());await key('KeyE');await sleep(500);await page.shot('desk');await key('Digit1');await page.idle();say('quiet',await page.until(`test.baar.view.loud===0`),(await page.firm()).loud)
    if(open){await page.at(hall.mic.x,hall.mic.z+1.1,0);say('E opens the evening',/Ava õhtu/.test(await page.prompt()),await page.prompt());await key('KeyE');await sleep(500);await page.shot('intro');await key('Digit2');say('opened, with the right words',await page.until(`!!test.baar.view.opened`)&&(await page.firm()).fame>50.5,[(await page.firm()).opened,(await page.firm()).fame]);say('guests come',await page.until(`test.nurk.guests.length>3`,45000))}else say('open',false,await page.firm())
    const c=await page.evaluate(()=>test.nurk.cast.find(c=>c.how==='staff'));await page.at(c.x<-6?-5.4:c.x,c.x<-6?c.z:c.z+1.1,c.x<-6?Math.PI/2:0);say('E talks',c&&await page.until(`/Räägi/.test(document.querySelector('#prompt')?.textContent||'')`,6000),await page.prompt());await page.at(5.4,3.1,.75);await page.shot('room')
    await page.at(0,hall.Z-1.5,Math.PI);await page.keyboard.down('KeyW');say('out by the door',await page.until(`!g.w.game`,8000));await page.keyboard.up('KeyW');say('no music left behind',await page.evaluate(()=>test.nurk.gain)===0);return page
  },
  async phone(){
    const page=await join('Telefon',[390,844]),say=(w,y,m)=>ok('phone',w,y,m);await page.rich();const tap=async t=>{await page.locator('#firmaApp button',{hasText:t}).first().tap();await sleep(150);await page.idle();await sleep(250)}
    await page.evaluate(()=>{const f=g.phoneApp;if(!f.open)f.toggle();f.use('firma')});await sleep(500);say('nothing owned: all of them to choose from',(await page.app()).split('€').length>=5,await page.app());await fits(page,say,'list');await page.shot('phone-list');await tap('Baar');say('far away the app shows the way',/Juhata baari/.test(await page.app()),await page.app())
    await page.evaluate(()=>g.phoneApp.toggle());await page.door();await page.evaluate(()=>test.baar.show());await sleep(600);await fits(page,say,'buy');await page.shot('phone-buy');await tap('Osta baar');say('bought',await page.until(`!!test.baar.view`));await page.fire('put',{n:300});await page.hire();await page.evaluate(()=>test.baar.show('now'));await sleep(300)
    await fits(page,say,'today');await page.shot('phone-now');for(const t of ['Õhtu','Inimesed','Raha','Koht']){await page.evaluate(t=>[...document.querySelectorAll('#firmaApp button')].filter(b=>b.innerText.trim()===t)[0].click(),t);await sleep(300);await fits(page,say,t);await page.shot('phone-'+t)}
    await tap('Õhtu');await tap('Homme');await tap('Tants');say('chosen with a finger',await page.evaluate(()=>Object.values(test.baar.view.eve).some(e=>e.night==='tants')))
    await page.evaluate(()=>g.phoneApp.toggle());await sleep(300);await page.locator('#pad .act').first().tap().catch(()=>{});say('a tap on the hint leads in',await page.until(`g.w.game?.id==='nurk'`,15000));await sleep(900);await page.at(hall.desk.x,hall.desk.z+1.05,0);await page.shot('phone-room')
    await page.locator('#pad .act').first().tap();await sleep(500);await page.locator('#dialogue button,#ask button,.choices button,button',{hasText:'Vali ·'}).first().tap();say('the sound with a finger',await page.until(`test.baar.view.loud===2`,5000),(await page.firm()).loud);return page
  },
  async pad(){
    const page=await join('Pult',[1080,640],plug),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.rich();await page.door();await q.press('X',90,900);if(!await page.until(`g.w.game?.id==='nurk'`,4000))await q.press('A',90,900);say('in by a button',await page.until(`g.w.game?.id==='nurk'`,12000));await sleep(700)
    await page.at(-4.8,1.3,Math.PI/2);if(!/Osta baar/.test(await page.prompt())){await page.at(hall.list.x,hall.list.z-1,Math.PI);await q.press('X',90,900);await q.to('Tahan oma');await q.press('A',90,900)}else await q.press('X',90,900);say('the app is open',/Osta baar/.test(await page.app()),await q.top())
    await q.to('Osta baar');await q.press('A',90,900);say('bought',await page.until(`!!test.baar.view`),await q.top());await q.to('Õhtu');await q.press('A',90,600);await q.to('Tants');await q.press('A',90,900);say('a dance chosen',await page.until(`Object.values(test.baar.view.eve).some(e=>e.night==='tants')`),await q.top());await page.shot('pad-evening')
    await q.press('B',90,400);await q.press('B',90,400);for(let i=0;i<30&&await q.top();i++)await sleep(100);say('B shuts it',!(await q.top()),await q.top());return page
  },
  // From half past six to after ten, for two.
  async show(){
    const [a,b]=await Promise.all([join('Anu'),join('Bert')]),say=(w,y,m)=>ok('show',w,y,m),hourNow=p=>p.evaluate(()=>g.net.now()).then(clock);await Promise.all([a.rich(),b.rich()]);await a.door();const twice=(page,m)=>page.evaluate(m=>{g.net.send(m);setTimeout(()=>g.net.send(m),250)},m)
    const had=await a.cash();await twice(a,{baar:{op:'found',key:'kaks-korda-1',name:'Anu Baar',colour:2,sign:'kass',price:R.price}});await sleep(1200);say('a purchase sent twice counts once',await a.cash()===had-R.price,[had,await a.cash()]);await a.evaluate(()=>test.baar.load(true));await sleep(300);await a.fire('put',{n:900});await a.hire()
    const n=dayNumber(dayOf(await a.evaluate(()=>g.net.now()))),act=offers(n).find(k=>artists[k].song)||offers(n)[0];await a.fire('eve',{n,night:'tants',act});const book=(await a.firm()).book.find(l=>l.kind==='act');say('nobody is paid before the show',!book,book)
    // The server's clock goes on by an hour; the pages, joined again, must know it before anything is asked of them.
    const later=async()=>{const from=await hourNow(a);server.kill('SIGUSR2');await sleep(300);await Promise.all([a,b].map(p=>p.evaluate(()=>g.net.reconnect?.())));for(const t=Date.now();Date.now()-t<30e3;await sleep(200))if((await Promise.all([a,b].map(hourNow))).every(h=>(h-from+24)%24>.9))return}
    const want=20;for(let i=0;i<4&&await hourNow(a)<want;i++)await later();say('it is after eight',await hourNow(a)>=want&&await hourNow(b)>=want,[await hourNow(a),await hourNow(b)])
    await Promise.all([a.enter(),b.enter()]);await sleep(1500);const k=(await b.evaluate(()=>test.baar.shops)).find(q=>q.name==='Anu Baar')?.k;await b.evaluate(k=>test.baar.load(true,k),k);say('Bert sees Anu\'s bar',await b.until(`test.nurk.b?.name==='Anu Baar'`),await b.evaluate(()=>test.nurk.b?.name))
    await a.evaluate(()=>test.baar.load(true));await sleep(700);const odd=await a.evaluate(()=>test.nurk.odd);if(odd){await a.fire('meet',{id:odd,way:0});await sleep(800);await b.evaluate(()=>test.baar.load(true));await sleep(700)}
    say('the performer is paid',await a.until(`test.baar.live().book.some(l=>l.kind==='act')`),(await a.firm()).book);for(const p of [a,b])say(p===a?'on the stage':'on the stage for the other one',await p.until(`test.nurk.act==='${act}'&&test.nurk.cast.some(c=>c.how==='act')`,15000),await p.evaluate(()=>[test.nurk.act,test.nurk.cast.map(c=>c.how),test.nurk.odd]))
    say('they dance',await b.until(`test.nurk.guests.some(c=>c.how==='dance')`,45000),await b.evaluate(()=>test.nurk.guests.map(c=>c.how)));await b.at(-1.2,3.4,-.5);await b.shot('stage');await b.mouse.click(400,300);await a.fire('loud',{to:2});say('the other one hears it: the sound is the bar\'s',await b.until(`test.nurk.b.loud===2`,4000))
    const w=await Promise.all([a,b].map(q=>q.evaluate(()=>test.nurk.guests.map(c=>c.id).sort())));say('both see the same guests',w[0].filter(x=>w[1].includes(x)).length>=Math.max(w[0].length,w[1].length)-2,w)
    // A drink in the other's bar.
    const v=await a.firm(),g=v.taps[0];await b.at(-4.9,1.3,Math.PI/2);await b.until(`/Osta juua/.test(document.querySelector('#prompt')?.textContent||'')`,3000);say('E buys',/Osta juua/.test(await b.prompt()),await b.prompt());const cash=await b.cash();await b.keyboard.press('KeyE');await sleep(700);await b.shot('menu');await b.keyboard.press('Digit1');say('in the hand',await b.until(`g.stats.snack?.k==='nurk:${g}'`),await b.evaluate(()=>g.stats.snack))
    say('the price on the board',cash-await b.cash()===guestPrice(v,g),[cash,await b.cash(),guestPrice(v,g)]);say('the owner hears of it',await a.until(`test.baar.view.book.some(l=>l.kind==='guest')`),(await a.firm()).book);await a.evaluate(()=>test.baar.show('till'));await sleep(500);say('in the book',/Teised mängijad/.test(await a.app()),await a.app());await a.shot('book');await a.evaluate(()=>g.phoneApp.toggle())
    // After ten, loud: something goes wrong sooner or later; the owner settles it.
    while(await hourNow(a)<23)await later();await a.fire('wake').catch(()=>{});await a.evaluate(()=>test.baar.load(true));await sleep(900);const m=await a.firm();say('two more hours are in the book',m.tonight.came>5&&m.total>10,[m.tonight,m.total]);const bad=await a.evaluate(()=>test.nurk.odd);if(bad){await a.until(`test.nurk.cast.some(c=>c.how==='guest')`,12000);const c=await a.evaluate(()=>test.nurk.cast.find(c=>c.how==='guest'));if(c){await a.at(c.x,c.z+1.1,0);say('E: who it is about',/Räägi/.test(await a.prompt()),await a.prompt());await a.keyboard.press('KeyE');await sleep(600);await a.shot('odd');await a.keyboard.press('Digit1');say('settled',await a.until(`!test.baar.view.chance`,5000),(await a.firm()).chance)}}
    ok('show','no error at the other',!b.errors.length,b.errors.slice(0,3));await b.close();return a
  }
}
const t0=Date.now(),names=o.only.split(',')
for(const l of [names.filter(n=>n!=='show').slice(0,2),names.filter(n=>n!=='show').slice(2),names.filter(n=>n==='show')])await Promise.all(l.map(async n=>{const t=Date.now();try{const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/bar-check.mjs:\d+/)||''))}console.log(n+' '+((Date.now()-t)/1000).toFixed(0)+' s')}))
for(const b of bad)console.log('  '+b.slice(0,700))
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
