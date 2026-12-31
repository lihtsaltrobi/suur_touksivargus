// B2115: a long-haul driver's career on real pages: the app's pages by keys, a finger and a made-up controller, a lorry of one's own bought,
// fuelled, painted and seen, the new loads behind it, the cab with a bear in it, and a haulage firm with its garage.
//   node dev/haul-career-check.mjs [--port 8663] [--only career,loads,cab,firm,phone,pad] [--shots dir]
// It starts a server of its own whose clock stands at ten in the morning.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import * as H from '../public/haul-rules.js'
import * as C from '../public/haul-career-rules.js'
import {places,byId} from '../public/haul-places.js'
const {values:o}=parseArgs({options:{port:{type:'string',default:'8663'},only:{type:'string',default:'career,loads,cab,firm,phone,pad'},shots:{type:'string'}}});if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],ok=(part,what,yes,more='')=>{console.log(((yes?'  ok   ':'  VIGA ')+part+': '+what+(yes?'':' '+(typeof more==='string'?more:JSON.stringify(more)))).slice(0,420));if(!yes)bad.push(part+': '+what)}
const HOUR=3600e3,hourOf=t=>+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'2-digit',hourCycle:'h23'}).format(t);let by=0;while(hourOf(Date.now()+by)!==10)by+=HOUR
const url='http://127.0.0.1:'+o.port,server=spawn(process.execPath,['--import','data:text/javascript,const real=Date.now;const by='+by+';Date.now=()=>real()+by','server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:['ignore','ignore','pipe'],
  env:{...process.env,DEBUG:'1',MONEY_EARN_BURST:'60000',PORT:o.port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',ELEVATION_DB:process.env.ELEVATION_DB||fileURLToPath(new URL('../elevation.sqlite',import.meta.url))}})
let said='';server.stderr.on('data',d=>{said=(said+d).slice(-3000)});process.on('exit',()=>server.kill())
let up=false;for(let i=0;i<300&&!up&&server.exitCode===null;i++){await sleep(200);up=await fetch(url).then(r=>r.ok,()=>false)}
if(!up){console.log('VIGA no server on port '+o.port+'\n'+said);process.exit(1)}
const {browser}=await launch()
export async function join(name,size=[1180,700],init){
  const small=size[1]<500,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,season:'summer',time:'12:00',weather:'clear','no-freeze':true,hud:true,...init&&{init}},name)
  page.setDefaultTimeout(8000);page.errors=errors
  await page.evaluate(async()=>{window.g=await import('./game.js');window.C=await import('./haul-career-rules.js');window.F=await import('./haul-firm-rules.js');const earn=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)
    window.told=[];new MutationObserver(()=>{const t=document.querySelector('#toast,.toast,#notice')?.textContent;if(t&&told.at(-1)!==t)told.push(t)}).observe(document.body,{childList:true,subtree:true,characterData:true})
    for(let i=0;i<16;i++){earn(g.stats,900,'game');await new Promise(r=>setTimeout(r,110))}})
  page.until=async(e,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e).catch(()=>false))return true;await sleep(80)}return false}
  page.go=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await sleep(2200);await page.evaluate(a=>{g.p.a=a},a)}
  page.at=async(x,z,a,ms=1200)=>{await page.evaluate(([x,z,a])=>g.w.warp(x,z,a),[x,z,a]);await sleep(ms)}
  page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||g.G.action?.label||'');page.shot=async n=>{if(o.shots)await page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})}
  page.test=async t=>{await page.evaluate(t=>g.net.send({vedu:{test:t}}),t);await sleep(400)};page.me=()=>page.evaluate(()=>test.haul.me)
  page.app=async(t,n,down=0)=>{await page.evaluate(t=>{if(!g.phoneApp.open)g.phoneApp.toggle();g.phoneApp.use('veod');test.haulApp.show(t)},t);await sleep(700);if(down)await page.evaluate(d=>{const e=[...document.querySelectorAll('#phone *')].find(e=>e.scrollHeight>e.clientHeight+40&&getComputedStyle(e).overflowY!=='visible'&&e.clientHeight>200);if(e)e.scrollTop=d},down);await sleep(250);if(n)await page.shot(n)}
  page.close_=async()=>{await page.evaluate(()=>g.phoneApp.close?.(false));await sleep(300)}
  return page
}
const face=(from,to)=>Math.atan2(from.x-to.x,from.z-to.z),q0=places[0]
// A yard, its lorry, the player before it.
async function yard(page,q=q0){const c=H.toWorld(q,-6,16);await page.go(c.x,c.z,H.headIn(q));return page.until(`test.haulYards.built('${q.id}')`,60000)}
const press=async(page,label)=>{const b=page.locator('#phone button',{hasText:label}).first();await b.click();await sleep(250)}
// Before a lorry with its trailer, some way off, at an angle.
async function beside(page,t,back=11,side=9,ms=1600){const at={x:t.x+Math.cos(t.a)*side-Math.sin(t.a)*-back,z:t.z-Math.sin(t.a)*side-Math.cos(t.a)*-back};await page.at(at.x,at.z,face(at,H?{x:t.x+Math.sin(t.a)*5,z:t.z+Math.cos(t.a)*5}:t),ms)}
const parts={
  async career(){
    const page=await join('Rekka Riina'),say=(w,y,m)=>ok('career',w,y,m);await yard(page);await page.until(`!!test.haul.me`)
    await page.app('veod','01-veod');await page.app('karjaar','02-karjaar-algaja');await page.app('rekka','03-rekka-pood');say('a used lorry is offered',await page.evaluate(()=>/Kasutatud/.test(document.querySelector('#phone').innerText)))
    const cash=await page.evaluate(()=>g.stats.money);await press(page,'Järelmaksuga');await press(page,'Jah, võtan');say('bought on a loan',await page.until(`!!test.haul.me.own`),await page.evaluate(()=>told.slice(-3)));say('the first part is paid',Math.abs(cash-await page.evaluate(()=>g.stats.money)-C.trucks.vana.down)<2)
    await page.app('rekka','04-rekka-oma');await press(page,C.kits.tuled.name).catch(()=>{});for(const k of C.kitKeys){await page.evaluate(k=>test.haul.send({deal:'kit',id:k}),k);await sleep(350)}say('all extras are on it',(await page.me()).own.kit.length===4,(await page.me()).own)
    await page.evaluate(c=>test.haul.send({deal:'paint',color:c}),C.paints[2]);await sleep(500);say('painted',(await page.me()).own.color===C.paints[2]);await page.app('rekka','05-rekka-lisad',700);await page.close_()
    const l=await page.evaluate(()=>({...test.haul.me.lorry}));await beside(page,l,-10,6);await page.until(`g.G.parked.get('haul-'+test.haul.me.k)`,9000);await sleep(1500);await page.shot('06-oma-rekka');say('the bar of lamps hangs on it',await page.evaluate(()=>{let n=0;g.scene.traverse(o=>{if(o.name==='tulelatt')n++});return n===1}))
    await page.test({exp:260,n:30});await page.app('karjaar','07-karjaar');await page.app('veod','08-veod-uued');say('more kinds are open',await page.evaluate(()=>test.haul.me.offers.length)>=3);await page.close_();return page
  },
  async loads(){
    const page=await join('Koorma Kalle'),say=(w,y,m)=>ok('loads',w,y,m);await yard(page);await page.until(`!!test.haul.me`);await page.test({exp:900})
    for(const load of ['jaatis','siirup','bensiin','raketid','katel','purjekas']){
      const q=q0,w=H.toWorld(q,-4,20),t=H.along({x:w.x,z:w.z,a:H.headIn(q)},H.T.pin??0),r=await page.evaluate(async([load,w])=>{const A=await import('./haul-art.js');window.__art?.g.removeFromParent();const B=await import('./art.js');const o=B.group(g.outside,w.x,g.floor(w.x,w.z),w.z,w.a);window.__art={g:o,t:A.trailer(o,load)};let n=0;o.traverse(m=>{if(m.isMesh&&m.visible)n++});return n},[(H.loads[load].body),{x:w.x,z:w.z,a:H.headIn(q)}]);void t
      say(load+' is drawn in few pieces',r<=16,r);const c=H.toWorld(q,-13,8);await page.at(c.x,c.z,face(c,H.toWorld(q,-3,16)),900);await page.shot('10-koorem-'+load)
    }
    return page
  },
  async cab(){
    const page=await join('Kabiini Kati'),say=(w,y,m)=>ok('cab',w,y,m);await yard(page);await page.until(`!!test.haul.me`);await page.evaluate(c=>test.haul.send({deal:'buy',type:'vana',color:c,price:C.trucks.vana.price}),C.paints[1]);await sleep(500);say('a lorry of one\'s own',await page.until(`!!test.haul.me.own`),await page.evaluate(()=>told.slice(-3)));for(const k of C.kitKeys){await page.evaluate(k=>test.haul.send({deal:'kit',id:k}),k);await sleep(350)}
    const l=await page.evaluate(()=>({...test.haul.me.lorry})),d={x:l.x-Math.cos(l.a)*2.2,z:l.z+Math.sin(l.a)*2.2};await page.at(d.x,d.z,l.a,3000);await page.keyboard.press('KeyE');say('at the wheel',await page.until(`test.haul.atWheel()`),await page.prompt());await page.until(`test.cab.ready`,20000)
    for(let i=0;i<4&&!await page.evaluate(()=>test.cab.on);i++){await page.keyboard.press('KeyV');await sleep(900)}say('in the cab',await page.evaluate(()=>test.cab.on));await sleep(800);await page.shot('20-kabiin');await page.evaluate(()=>{g.G.vehicleLook=-.45;g.G.pitch=0});await sleep(500);await page.shot('21-kabiin-karu');return page
  },
  async firm(){
    const page=await join('Firma Fanni'),say=(w,y,m)=>ok('firm',w,y,m),fire=async(op,q={})=>{await page.until(`!test.haulFirm.firm.waiting`);await page.evaluate(([op,q])=>test.haulFirm.send(op,q),[op,q]);await page.until(`!test.haulFirm.firm.waiting`);await sleep(200)},view=()=>page.evaluate(()=>test.haulFirm.live()),tab=async(t,n,d=0)=>{await page.evaluate(t=>test.haulFirm.show(t),t);await sleep(800);if(d)await page.evaluate(d=>{const e=[...document.querySelectorAll('#phone *')].find(e=>e.scrollHeight>e.clientHeight+40&&getComputedStyle(e).overflowY!=='visible'&&e.clientHeight>200);if(e)e.scrollTop=d},d);await sleep(250);await page.shot(n)}
    await yard(page);await page.evaluate(()=>test.haulFirm.load(true));await page.until(`!!test.haulFirm.skill`);await tab('now','30-firma-enne');await page.test({exp:150});await page.evaluate(()=>test.haulFirm.load(true));await sleep(700);await tab('now','31-firma-asuta')
    await fire('found',{name:'Kiire Kolmas',colour:3,sign:'kummik',price:1400});say('founded',!!await view(),await page.evaluate(()=>told.slice(-3)));for(let i=0;i<3;i++)await fire('put',{n:900});await fire('buy',{type:'vana',home:'muuga',price:180000});say('two lorries',(await view())?.lorries.length===2,await page.evaluate(()=>told.slice(-3)))
    await fire('put',{n:900});await tab('lines','32-liinid');for(let i=0;i<4;i++){const p=await page.evaluate(()=>{const b=test.haulFirm.live(),n=F.dayNumber(b.day);return F.offers(b,n).find(p=>F.agrees(b,p,'tava',n))||null});if(p)await fire('sign',{p,price:'tava'})}say('lines signed',(await view()).deals.length>=2,(await view()).deals)
    const sp=await page.evaluate(()=>{const s=test.haulGarage.sets[0];return {x:s.S.set?.g.position.x,z:s.S.set?.g.position.z,n:[...test.haulGarage.stood.keys()]}});say('lorries stand at the garage',sp.n.length===2,sp)
    const c=H.toWorld(q0,4,7),to=H.toWorld(q0,15.5,14);await page.at(c.x,c.z,face(c,to),2500);await page.shot('33-garaaz');const f=H.toWorld(q0,13.6,-4);await page.at(f.x,f.z,H.headIn(q0),1500);await page.shot('34-garaaz-silt')
    const s=H.toWorld(q0,13.6,0);await page.at(s.x,s.z,H.headIn(q0),900);say('E at the board opens the firm',/Firma paberid/.test(await page.prompt()),await page.prompt())
    const ns=await page.evaluate(async()=>(await import('./business-staff.js')).candidates(test.haulFirm.live(),g.net.now()).map(q=>q.n));for(const n of ns.slice(0,2))await fire('hire',{n});say('two drivers',(await view()).people.length===2,await page.evaluate(()=>told.slice(-3)));await sleep(1200)
    await page.evaluate(()=>g.net.send({veod:{hurry:3600e3*1.2}}));await sleep(700);say('a lorry is on its way',(await view()).trips.length>=1,await view());await tab('now','35-firma-tana');await tab('trucks','36-firma-rekkad');await tab('people','37-firma-inimesed');await page.close_()
    await page.at(c.x,c.z,face(c,to),2500);await page.shot('38-garaaz-tyhjem')
    for(let i=0;i<4;i++){await page.evaluate(()=>g.net.send({veod:{hurry:3600e3*20}}));await sleep(500);if((await view()).rest)await fire('wake');else await fire('care',{to:'varakult'})}say('days have passed and loads were brought',(await view()).total>=1,await view());await tab('till','39-firma-raha');await page.close_();return page
  },
  async phone(){
    const page=await join('Napu Nele',[844,390]),say=(w,y,m)=>ok('phone',w,y,m);await yard(page);await page.until(`!!test.haul.me`);await page.app('rekka','40-telefon-pood');await page.locator('#phone button',{hasText:'Uus'}).first().tap();await sleep(300);await page.locator('#phone button',{hasText:'Karjäär'}).first().tap();await sleep(400);say('a finger changes the page',await page.evaluate(()=>test.haulApp.tab==='karjaar'));await page.shot('41-telefon-karjaar');return page
  },
  async pad(){
    const page=await join('Puldi Paul',[1180,700],plug),say=(w,y,m)=>ok('pad',w,y,m),h=padHand(page);await yard(page);await page.until(`!!test.haul.me`);await page.app('veod');await h.press('X',90,200).catch(()=>{});await page.evaluate(()=>[...document.querySelectorAll('#phone button')].find(b=>/^Rekka$/.test(b.innerText.trim()))?.focus());await sleep(300);await h.press('A',90,500)
    say('A on the controller opens the lorry page',await page.evaluate(()=>test.haulApp.tab==='rekka'),await page.evaluate(()=>document.activeElement?.innerText));for(let i=0;i<4;i++)await h.press('down',90,200);say('the pad walks through the page',await page.evaluate(()=>!!document.activeElement?.closest('#phone')),await page.evaluate(()=>document.activeElement?.outerHTML.slice(0,100)));await page.shot('50-pult-rekka');return page
  }
}
void byId
for(const n of o.only.split(','))try{console.log('== '+n);const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.context().close()}catch(e){ok(n,'ran to the end',false,e.stack?.slice(0,380))}
console.log(said.split('\n').filter(l=>/Error/.test(l)).slice(-5).join('\n'));console.log(bad.length?'VIGA '+bad.length:'KORRAS');await browser.close();server.kill();process.exit(bad.length?1:0)
