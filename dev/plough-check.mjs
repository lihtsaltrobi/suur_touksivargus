// B2106: the clearing firm played in the page: from the shovel (the last path is really cleared) to the firm, a contract, a rented tractor, the
// yard cleared with it, the machine bought and the first worker, who is then seen at work; the same beginning on a phone with fingers and with
// a controller alone; and a street brushed in summer.
//   node dev/plough-check.mjs [--port 8603] [--only keys,phone,pad,summer,shovel,grow,walls] [--season winter] [--shots dir]
// It starts a server of its own whose clock stands at ten in the morning of a day of that season on which something has fallen.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {seasonAt} from '../public/calendar-rules.js'
import {R,yard,fallOf,stuffOf,dayNumber,inYard,offers} from '../public/plough-rules.js'
import {dayOf} from '../public/firm-rules.js'
import {byId,world,places} from '../public/plough-ground-rules.js'
const {values:o}=parseArgs({options:{port:{type:'string',default:'8603'},season:{type:'string',default:'winter'},only:{type:'string',default:'keys,phone,pad'},shots:{type:'string'},shovel:{type:'boolean',default:true}},allowNegative:true})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],H=3600e3,ok=(part,what,yes,more='')=>{console.log((yes?'  ok   ':'  VIGA ')+part+': '+what);if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
const hourOf=t=>+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'2-digit',hourCycle:'h23'}).format(t)
let by=0;for(;by<400*24*H;by+=H){const t=Date.now()+by,f=fallOf(dayNumber(dayOf(t)),stuffOf(o.season));if(hourOf(t)===10&&seasonAt(t)===o.season&&seasonAt(t+20*H)===o.season&&f.amount>=1&&f.amount<3&&f.hour<=9)break}
const url='http://127.0.0.1:'+o.port,server=spawn(process.execPath,['--import','data:text/javascript,const real=Date.now;const by='+by+';Date.now=()=>real()+by','server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:['ignore','ignore','pipe'],
  env:{...process.env,DEBUG:'1',MONEY_EARN_BURST:'60000',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',ELEVATION_DB:process.env.ELEVATION_DB||fileURLToPath(new URL('../elevation.sqlite',import.meta.url))}})
let said='';server.stderr.on('data',d=>{said=(said+d).slice(-3000)});process.on('exit',()=>server.kill())
let up=false;for(let i=0;i<300&&!up&&server.exitCode===null;i++){await sleep(200);up=await fetch(url).then(r=>r.ok,()=>false)}
if(!up){console.log('VIGA no server on port '+o.port+'\n'+said);process.exit(1)}
const {browser}=await launch()
async function join(name,size=[1080,640],init){
  const small=size[1]<500||size[0]<500,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,season:o.season,time:'12:00',weather:'clear','no-freeze':true,hud:true,...init&&{init}},name)
  page.setDefaultTimeout(8000);page.errors=errors
  await page.evaluate(async()=>{window.g=await import('./game.js');window.R=await import('./plough-rules.js');window.Gr=await import('./plough-ground-rules.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.until=async(e,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e))return true;await sleep(100)}return false}
  page.go=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await sleep(1600);await page.evaluate(a=>{g.p.a=a},a);await sleep(200)}
  page.at=async(x,z,a,ms=1600)=>{await page.evaluate(([x,z,a])=>{g.w.warp(x,z,a)},[x,z,a]);await sleep(ms)} // the server needs a moment after a leap
  // With the machine: a teleport would put one out of it.
  page.ride=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>{Object.assign(g.p,{x,z,a,speed:0})},[x,z,a]);await sleep(500);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await page.evaluate(([x,z,a])=>{Object.assign(g.p,{x,z,a,speed:0})},[x,z,a]);await sleep(2200)}
  page.app=()=>page.evaluate(()=>document.querySelector('#firmaApp')?.innerText||'');page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'')
  page.shot=async n=>{if(o.shots)await page.screenshot({path:o.shots+'/'+n+'.png'})};page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async()=>{for(let i=0;i<14;i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(110)}}
  page.idle=()=>page.until(`!test.plough.waiting`);page.view=()=>page.evaluate(()=>test.plough.view)
  page.fire=async(op,q={})=>{await page.idle();await page.evaluate(([op,q])=>test.plough.send(op,q),[op,q]);await page.idle();await sleep(150)}
  page.hurry=async ms=>{await page.evaluate(ms=>g.net.send({sahk:{hurry:ms}}),ms);await sleep(300)}
  page.skill=l=>page.evaluate(l=>g.net.send({lumi:{test:{skill:l}}}),l)
  page.press=async t=>{const l=page.locator('#firmaApp button',{hasText:t});await l.first()[small?'tap':'click']();await sleep(150);await page.idle();await sleep(250)}
  page.shutApp=async()=>{if(await page.evaluate(()=>g.phoneApp.open))await page.evaluate(()=>g.phoneApp.toggle());await sleep(300)}
  // Along the laps of a place with the blade down, as fast as the machine goes: every step a small one, as in driving.
  page.laps=(id,to=1)=>page.evaluate(([id,to])=>new Promise(done=>{const s=Gr.byId[id],{len}=Gr.laps(s);let d=0;const t=setInterval(()=>{d+=.24;const l=Gr.along(s,Math.min(1,d/len)),q=Gr.placed(s,l.pose);g.p.x=q.x;g.p.z=q.z;g.p.a=q.a;g.p.speed=3;if((g.p.blade===2)!==!!l.down)test.ploughing.lower(l.down?2:1);if(d/len>=to){clearInterval(t);g.p.speed=0;setTimeout(done,400)}},55)}),[id,to])
  page.whole=async id=>{for(let i=0;i<2;i++){await page.laps(id,1);await page.evaluate(()=>test.ploughing.lower(1));await sleep(500);if(await page.evaluate(id=>Gr.result(Gr.byId[id],test.ploughing.near.get(id).g).ready,id))return}}
  return page
}
// The last path with the shovel, by the keys a player has: walk, throw aside, chop, spread.
async function shovel(page,say){
  const ids=await page.evaluate(()=>test.lumi.L.sites.map(s=>s.id)),id=ids.at(-1),others=ids.filter(q=>q!==id)
  await page.skill([others[0],others[0],others[1],others[1]]);const s=await page.evaluate(id=>{const s=test.lumi.L.byId[id],q=test.lumi.L.askAt(s);return {x:q.x,z:q.z}},id)
  await page.evaluate(id=>g.net.send({lumi:{test:{winter:true,snow:0,seed:{site:id,n:3}}}}),id);await page.go(s.x+1,s.z+1);await page.until(`test.lumi.near.get('${id}')?.known`,20000)
  await page.evaluate(id=>test.lumi.take(id),id);say('a shovel in the hand',await page.until(`test.lumi.mine?.id==='${id}'`),await page.evaluate(()=>test.lumi.last))
  await page.evaluate(id=>{const s=test.lumi.L.byId[id],[x,z]=test.lumi.L.world(s,0,0);g.p.x=x;g.p.z=z},id);await sleep(1500);await page.keyboard.down('KeyW')
  const how=await page.evaluate(id=>new Promise(done=>{
    const L=test.lumi.L,q=test.lumi.near.get(id),s=q.s,st=q.st,key=c=>{for(const t of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true}))};let lane=0,dir=1,n=0
    const t=setInterval(()=>{
      if(++n%90===0)(window.trace??=[]).push([L.phase(st),...L.local(s,g.p.x,g.p.z).map(v=>+v.toFixed(1)),lane,dir,Math.round(test.lumi.load),g.p.moving,g.p.speed,document.querySelector('dialog[open]')?.id||'',g.G.action?.label])
      if(!test.lumi.mine||n>(window.most||5200)){clearInterval(t);return done(L.phase(st)+' '+n)}
      const f=L.phase(st);if(f==='valmis'){clearInterval(t);return done('valmis '+n)}
      const lanes=[-.8,0,.8].map(k=>k*(s.wide/2-.3)),put=(u,v,a)=>{const [x,z]=L.world(s,u,v);g.p.x=x;g.p.z=z;if(a!==undefined)g.p.a=a}
      const lie=L.local(s,g.p.x,g.p.z)
      // Walked by the W that is held: only the way one looks is given, towards the next point of the lane.
      if(f!=='lumi'&&!window.still){window.still=true;dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}))}
      if(f==='lumi'){
        if(dir>0?lie[0]>s.len+.3:lie[0]<-.3){dir=-dir;lane=(lane+1)%3}
        const [x1,z1]=L.world(s,Math.max(-.6,Math.min(s.len+.6,lie[0]+dir*1.2)),lanes[lane]);g.p.a=Math.atan2(g.p.x-x1,g.p.z-z1);if(test.lumi.load>L.blade.load*.7)test.lumi.toss()
      }
      else{const at=f==='jaa'?[...st.ice].findIndex(v=>v>0):[...st.sand].findLastIndex(v=>!v);if(test.lumi.load>0){if(n%8===0)test.lumi.toss()}else if(at>=0&&n%14===0){const [a,b]=L.middleOf(s,at);// Whoever gave the shovel stands at one end: near them E talks, so one works towards that end.
          const k=f==='jaa'?.55:.75,[x0,z0]=L.world(s,a+k,b),[x1,z1]=L.world(s,a,b);put(a+k,b,Math.atan2(x0-x1,z0-z1));setTimeout(()=>{if(/Raiu|Puista/.test(g.G.action?.label||''))key('KeyE')},150)}}
    },45)
  }),id)
  await page.keyboard.up('KeyW');if(!how.startsWith('valmis'))console.log(JSON.stringify(await page.evaluate(()=>window.trace.slice(0,12))));say('the last path is clear',how.startsWith('valmis'),how+' '+await page.evaluate(()=>test.lumi.status()))
  const home=await page.evaluate(id=>{const s=test.lumi.L.askAt(test.lumi.L.byId[id]);return s},id);await page.at(home.x+1,home.z+1,0);await page.evaluate(()=>g.net.send({lumi:{back:true}}));say('told that one may found a firm',await page.until(`/lumefirma/i.test(document.body.innerText)`,6000),await page.evaluate(()=>test.lumi.last));await page.shot('01-labidast-firmani')
  say('the server says how far one is',await page.evaluate(()=>R.mayFound(test.plough.skill)),await page.evaluate(()=>test.plough.skill))
}
const enough=async page=>{const l=await page.evaluate(()=>test.lumi.L.sites.map(s=>s.id));await page.skill([l[0],l[0],l[1],l[1],l[2]]);await sleep(400);await page.evaluate(()=>test.plough.load(true));await page.until(`!!test.plough.skill&&R.mayFound(test.plough.skill)`)}
const choose=async page=>{await page.evaluate(()=>{const n=R.dayNumber(R.rates&&new Intl.DateTimeFormat('sv',{timeZone:'Europe/Tallinn'}).format(g.net.now()));window.off=R.offers(test.plough.view,n)});return page.evaluate(()=>off.find(p=>Gr.byId[p].kind==='hoov')||off[0])}
const heading=(s,u0,v0,u1,v1)=>{const [a,b]=world(s,u0,v0),[c,d]=world(s,u1,v1);return Math.atan2(a-c,b-d)}
const heading2=(a,b)=>Math.atan2(a[0]-b[0],a[1]-b[1])
// Days go by with one of the staff at yards and streets, the owner looks in once a day and fills the till from the own purse, so
// this proves the buying, not that the firm earns the price: that is dev/plough-year.mjs (put: 0 there).
async function grow(page,say){
  const easy=async()=>{const l=await page.evaluate(()=>R.offers(test.plough.view,R.dayNumber(test.plough.view.day)));return l.find(p=>byId[p].kind==='hoov')||l.find(p=>byId[p].kind==='tanav')},price=v=>R.machines.traktor.price-(v.machines[0]?.paid||0)
  let days=0,purse=0,v=await page.view();const put=async n=>{const was=(await page.view()).till;await page.fire('put',{n});purse+=Math.max(0,(await page.view()).till-was)/100};for(const d of v.deals.filter(d=>byId[d.p].kind==='parkla'))await page.fire('drop',{p:d.p})
  for(;days<110;days++){
    v=await page.view();if(v.rest){await put(50);await page.fire('wake')}
    if(v.till<9e4)await put(Math.floor(999-Math.max(0,v.till)/100))
    v=await page.view();if(v.till>=price(v)&&v.machines.length)break
    if(!v.machines.length)await page.fire('rent',{type:'traktor'})
    if(v.chance)await page.fire('meet',{id:v.chance.id,way:'far'})
    const n=v.deals.length<4&&await easy();if(n)await page.fire('sign',{p:n,terms:'paev'})
    const q=v.people[0];if(!q){const c=await page.evaluate(async()=>(await import('./business-staff.js')).candidates(test.plough.view,g.net.now()).map(q=>({n:q.n,bad:q.bad})));const o=c.find(q=>!['late','clumsy'].includes(q.bad))||c[0];if(o)await page.fire('hire',{n:o.n})}else if(q.warn||q.mood<50)await page.fire('bonus',{n:q.n})
    await page.hurry(24*H)
  }
  console.log('  days of the firm until it could be bought: about '+days+', till €'+v.till/100+', of it from the purse in all €'+Math.round(purse)+', '+JSON.stringify(v.today)+' '+v.total+' places cleared')
  await page.go(...inYard(1,9.5),heading2(inYard(1,9.5),inYard(-1,-2)));await page.evaluate(()=>test.plough.show('yard'));await sleep(500);await page.press('Osta välja');say('bought out',await page.until(`test.plough.view.machines.some(m=>m.own===1)`),[(await page.view()).till,(await page.view()).machines]);await page.shot('14-osta-valja');await page.shutApp();await sleep(1200);await page.shot('15-ou-parast')
}
const parts={
  // What one can walk through in the yard and at one place of each kind (docs/solids.md).
  async walls(){
    const page=await join('Sein'),say=(w,y,m)=>ok('walls',w,y,m)
    for(const [what,x,z] of [['ou',...inYard(0,4)],...['hoov','parkla','tanav'].map(k=>{const s=places.find(s=>s.kind===k);return [k+' '+s.id,s.x,s.z]})]){
      await page.go(x,z,0);await sleep(2500);const l=await page.evaluate(async([x,z])=>(await import('./walk-through.js')).throughs({x,z}),[x,z]);console.log('  '+what+': '+l.length+' '+JSON.stringify(l.slice(0,8)))
    }
    say('looked at',true);return page
  },
  async grow(){const page=await join('Kasvataja'),say=(w,y,m)=>ok('grow',w,y,m);await page.rich();await enough(page);await page.fire('found',{name:'Kasva Lükkaja',colour:5,sign:'kruvi',price:R.price});await page.fire('rent',{type:'traktor'});await grow(page,say);return page},
  async shovel(){const page=await join('Labidas'),say=(w,y,m)=>ok('shovel',w,y,m);await shovel(page,say);return page},
  async keys(){
    const page=await join('Lumi Mari'),say=(w,y,m)=>ok('keys',w,y,m),key=c=>page.keyboard.press(c);await page.rich()
    if(o.shovel)await shovel(page,say);else await enough(page)
    await page.keyboard.press('Digit1');await sleep(300)
    await page.go(...inYard(1,9),heading2(inYard(1,9),inYard(-1,-3)));await page.shot('02-ou-enne');await page.evaluate(()=>test.plough.show());await sleep(700);say('the app lets one found it',/Asuta firma/.test(await page.app()),await page.app());await page.shot('03-asutamine');const had=await page.cash()
    await page.locator('#firmaApp input').first().fill('Mari Lükkaja');await page.press('Asuta firma');say('founded',await page.until(`test.plough.view?.name==='Mari Lükkaja'`),await page.app());say('paid once',had-await page.cash()===R.price,[had,await page.cash()])
    await page.press('Lepingud');await page.shot('04-lepingud');const id=await choose(page),name=await page.evaluate(id=>R.customers[id].name,id),s=byId[id];await page.locator('[data-key="klient-'+id+'"] button').first().click();await page.idle();say('a contract signed: '+name,await page.until(`test.plough.view.deals.length===1&&test.plough.view.jobs.length===1`),await page.app())
    await page.press('Õu');await page.press('Rendi · €48');say('a tractor rented',await page.until(`test.plough.view.machines.length===1`),await page.app());await page.shot('05-masinad');await page.shutApp()
    const spot=await page.evaluate(()=>R.machineSpot(0));await page.at(spot.x+1.9,spot.z+.4,0);await sleep(1000);say('E takes it out',/Sõida välja/.test(await page.prompt()),await page.prompt());await page.shot('06-ou');await key('KeyE');say('at the wheel',await page.until(`g.p.ride==='Tractor'&&!!test.ploughing.own`,8000),await page.evaluate(()=>[g.p.ride,g.G.rideId]))
    // To the place in one leap; the blade by its key, the first pass by the real keys.
    const [x,z]=world(s,-6,1.05);await page.ride(x,z,heading(s,-6,1.05,0,1.05));await page.until(`test.ploughing.near.get('${id}')?.art?.ready`,30000);await sleep(1500);await page.shot('07-hoov-enne');say('snow lies there',await page.evaluate(id=>test.ploughing.near.get(id).g.cells.some(v=>v>1),id),'')
    await key('KeyG');say('G lowers the blade',await page.evaluate(()=>g.p.blade===2),await page.evaluate(()=>g.p.blade));await page.keyboard.down('KeyW');await sleep(3800);await page.shot('08-lykkab-valjast');await page.keyboard.up('KeyW');await page.keyboard.down('Space');await sleep(700);await page.keyboard.up('Space');say('the keys plough: the server says so',await page.until(`test.ploughing.near.get('${id}').rec?.mine&&Gr.result(Gr.byId['${id}'],test.ploughing.near.get('${id}').g).share>.05`),await page.evaluate(id=>[g.p.speed,test.ploughing.near.get(id).rec,test.ploughing.line],id))
    await page.laps(id,.45);await key('Comma');await sleep(900);await page.laps(id,.5);await page.shot('09-juhikohalt');await key('Comma');await sleep(300);await page.whole(id);const res=await page.evaluate(id=>Gr.result(Gr.byId[id],test.ploughing.near.get(id).g),id);say('clear enough',res.ready,res)
    const [x1,z1]=world(s,-5,0);await page.ride(x1,z1,heading(s,-5,0,0,0));await page.shot('10-hoov-parast');say('E hands it over',/Anna üle/.test(await page.prompt()),await page.prompt()+' '+await page.evaluate(()=>test.ploughing.line));const till=(await page.view()).till;await key('KeyE');say('paid into the till',await page.until(`test.plough.view.till>${till}`),[till,(await page.view()).till]);say('the page and the server had the same',await page.evaluate(id=>test.ploughing.near.get(id).rec.done,id))
    // Back to the yard, bought out, somebody hired who does the next one.
    await page.ride(...inYard(0,5),0);await sleep(600);say('E leaves it in the yard',/Jäta masin/.test(await page.prompt()),await page.prompt());await key('KeyE');say('it stands in the yard',await page.until(`!g.p.ride&&!test.plough.view.mine`),await page.evaluate(()=>[g.p.ride,test.plough.view.mine]))
    for(let i=0;i<3;i++){await page.fire('put',{n:250})}
    await page.evaluate(()=>test.plough.show('people'));await sleep(400);await page.press('Võta tööle');for(let i=0;i<3&&!(await page.view()).people.length;i++)await page.press('Võta tööle');say('the first worker',(await page.view()).people.length===1,await page.app());await page.shot('11-inimesed')
    await page.press('Lepingud');for(let i=0;i<4;i++){const l=page.locator('[data-key^="klient-"] button');if(!await l.count())break;await l.first().click();await page.idle();await sleep(250)}
    await page.press('Täna');await page.shot('12-tana');await page.shutApp();let at=null;for(let i=0;i<14&&!at;i++){await page.hurry(20*60e3);at=await page.evaluate(()=>test.plough.view.jobs.find(j=>j.who>0)?.p)}say('they are at work',!!at,await page.evaluate(()=>test.plough.view.jobs))
    if(at){const q=byId[at],[a,b]=world(q,q.len/2-3,-q.wide/2-3.4);await page.go(a,b,heading(q,q.len/2-3,-q.wide/2-3.4,q.len/2,0));say('their machine is seen',await page.until(`[...test.ploughing.cars.keys()].some(k=>k[0]==='c')`,20000),await page.evaluate(()=>[[...test.ploughing.crews.keys()],[...test.ploughing.cars.keys()]]));await page.until(`test.ploughing.near.get('${at}')?.art?.ready`,20000);await sleep(1500);const m=await page.evaluate(id=>{const o=test.ploughing.cars.get('c'+id).g;return {x:o.position.x,z:o.position.z,a:o.rotation.y}},at),mx=m.x-Math.sin(m.a+.7)*9,mz=m.z-Math.cos(m.a+.7)*9;await page.at(mx,mz,Math.atan2(mx-m.x,mz-m.z),1300);await page.shot('13-tootaja-masin')
      const costs=await page.evaluate(async()=>{const l=(await import('./draw-cost.js')).costs(g.scene,g.p);return l.filter(q=>/Lumefirma|Lükat|kebab/i.test(q.name||'')).map(q=>[q.name,q.n??q.draws])});console.log('  draws',JSON.stringify(costs))}
    await grow(page,say);return page
  },
  async phone(){
    const page=await join('Telefon',[844,390]),say=(w,y,m)=>ok('phone',w,y,m);await page.rich();await enough(page);await page.go(...inYard(1,6),0);await page.evaluate(()=>test.plough.show());await sleep(700);await page.shot('20-telefon-asuta');await page.press('Asuta firma');say('founded with a finger',await page.until(`!!test.plough.view`),await page.app())
    await page.press('Lepingud');await sleep(200);await page.shot('21-telefon-lepingud');const id=await choose(page),s=byId[id];await page.locator('[data-key="klient-'+id+'"] button').first().tap();await page.idle();await page.press('Õu');await page.press('Rendi · €29');say('contract and pickup',await page.until(`test.plough.view.machines.length===1&&test.plough.view.jobs.length===1`),await page.app())
    const small=await page.evaluate(()=>[...document.querySelectorAll('#firmaApp button')].filter(e=>e.getClientRects().length).map(e=>[e.innerText,e.getBoundingClientRect()]).filter(([,r])=>r.height<40||r.right>innerWidth+1||r.left<0).map(([t])=>t));say('the buttons fit a thumb',!small.length,small);await page.shutApp()
    const spot=await page.evaluate(()=>R.machineSpot(0));await page.at(spot.x+1.9,spot.z+.4,0);await sleep(1000);await page.locator('#pad .act').first().tap();say('a tap takes it out',await page.until(`g.p.ride==='Hiiluks'&&!!test.ploughing.own`),await page.prompt())
    const [x,z]=world(s,-6,1.05);await page.ride(x,z,heading(s,-6,1.05,0,1.05));await page.until(`test.ploughing.near.get('${id}')?.art?.ready`,30000);await page.locator('#pad button',{hasText:'Sahk alla'}).first().tap();say('the button lowers the blade',await page.until(`g.p.blade===2`,3000),await page.evaluate(()=>g.G.tool))
    const gas=await page.locator('#pad button',{hasText:'Gaas'}).first().boundingBox(),cdp=await page.context().newCDPSession(page),pt=[{x:gas.x+gas.width/2,y:gas.y+gas.height/2}];await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pt});await sleep(3600);await page.shot('22-telefon-lykkab');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});say('a thumb ploughs',await page.until(`test.ploughing.near.get('${id}').rec?.mine&&Gr.result(Gr.byId['${id}'],test.ploughing.near.get('${id}').g).share>.05`),await page.evaluate(()=>test.ploughing.line))
    await page.whole(id);const [x1,z1]=world(s,-4,0);await page.ride(x1,z1,heading(s,-4,0,0,0));await page.locator('#pad .act').first().tap();say('handed over with a tap',await page.until(`test.plough.view.today.done===1`),await page.evaluate(()=>[test.ploughing.line,test.ploughing.state]));return page
  },
  async pad(){
    const page=await join('Pult',[1080,640],plug),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m);await page.rich();await enough(page);await page.go(...inYard(1.6,-1.6),Math.PI);await sleep(800);say('at the door of the shed',/Asuta lumefirma/.test(await page.prompt()),await page.prompt());await q.press('X',90,900);say('the app is open',/Asuta firma/.test(await page.app()),await q.top())
    await q.to('Asuta firma');await q.press('A',90,900);say('founded',await page.until(`!!test.plough.view`),await q.top());await q.to('Lepingud');await q.press('A',90,600);await q.to('Iga kord');await q.press('A',90,900);say('a contract',await page.until(`test.plough.view.deals.length===1`),await q.top());await q.to('Õu');await q.press('A',90,600);await q.to('Rendi · €48');await q.press('A',90,900);say('a tractor',await page.until(`test.plough.view.machines.length===1`),await q.top())
    await q.press('B',90,400);await q.press('B',90,400);await page.shutApp();const id=(await page.view()).deals[0].p,s=byId[id],spot=await page.evaluate(()=>R.machineSpot(0));await page.at(spot.x+1.9,spot.z+.4,0);await sleep(900);await q.press('X',90,900);say('X takes it out',await page.until(`g.p.ride==='Tractor'&&!!test.ploughing.own`),await page.prompt())
    const v=s.kind==='tanav'?s.wide/2-1.05:1.05,[x,z]=s.kind==='tanav'?world(s,s.len+6,v):world(s,-6,v);await page.ride(x,z,s.kind==='tanav'?heading(s,1,v,0,v):heading(s,0,v,1,v));await page.until(`test.ploughing.near.get('${id}')?.art?.ready`,30000);await q.press('left',90,300);say('left on the cross lowers the blade',await page.evaluate(()=>g.p.blade===2),await page.evaluate(()=>g.G.tool))
    await q.set('RT',1);await sleep(3600);await page.shot('30-puldiga');await q.set('RT',0);say('the trigger ploughs',await page.until(`test.ploughing.near.get('${id}').rec?.mine&&Gr.result(Gr.byId['${id}'],test.ploughing.near.get('${id}').g).share>.03`),await page.evaluate(()=>test.ploughing.line))
    await page.whole(id);await page.ride(...world(s,s.len/2,0),0);say('X hands it over',/Anna üle/.test(await page.prompt()),await page.prompt());await q.press('X',90,900);say('done',await page.until(`test.plough.view.today.done===1`),await page.evaluate(()=>test.ploughing.line));return page
  },
  async summer(){
    const page=await join('Suvi'),say=(w,y,m)=>ok('summer',w,y,m);await page.rich();await enough(page);await page.fire('found',{name:'Suve Lükkaja',colour:4,sign:'kummik',price:R.price});say('founded',!!await page.view(),await page.evaluate(()=>test.plough.skill));const l=await page.evaluate(()=>R.offers(test.plough.view,R.dayNumber(new Intl.DateTimeFormat('sv',{timeZone:'Europe/Tallinn'}).format(g.net.now())))),id=l.find(p=>byId[p].kind==='tanav')||l[0],s=byId[id]
    await page.fire('sign',{p:id,terms:'kord'});await page.fire('rent',{type:'traktor'});say('sand, not snow',(await page.view()).jobs[0]?.k===stuffOf(o.season),(await page.view()).jobs);await page.go(...inYard(1,6),0);await page.evaluate(()=>test.ploughing.takeOut(1));say('at the wheel',await page.until(`!!test.ploughing.own`),await page.evaluate(()=>g.p.ride))
    const v=s.wide/2-1.05,back=s.kind==='tanav',[x,z]=back?world(s,s.len+5,v):world(s,-6,1.05);await page.ride(x,z,back?heading(s,1,v,0,v):heading(s,0,0,1,0));await page.until(`test.ploughing.near.get('${id}')?.art?.ready`,30000);await sleep(1000);await page.shot('40-suvi-enne');await page.keyboard.press('KeyG');await page.laps(id,.4);await page.shot('41-suvi-pyhib');await page.whole(id)
    const r=await page.evaluate(id=>Gr.result(Gr.byId[id],test.ploughing.near.get(id).g),id);say('swept',r.ready,r);await page.ride(...world(s,s.len/2,0),heading(s,0,0,1,0));await page.shot('42-suvi-parast');await page.evaluate(id=>test.ploughing.hand(id),id);say('paid',await page.until(`test.plough.view.today.done===1`),(await page.view()).today);return page
  }
}
const t0=Date.now()
for(const n of o.only.split(','))try{const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.context().close()}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/plough-check.mjs:\d+/)||''))}
for(const b of bad)console.log('  '+b.slice(0,900))
console.log(said.split('\n').filter(l=>/Error/.test(l)).slice(-5).join('\n'));console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();server.kill();process.exit(bad.length?1:0)
