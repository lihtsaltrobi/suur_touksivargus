// B2115: a long-haul driver's career on real pages: the app's pages by keys, a finger and a made-up controller, a lorry of one's own bought,
// fuelled, painted and seen, the new loads behind it, the cab with a bear in it, and a haulage firm with its garage.
//   node dev/haul-career-check.mjs [--port 8663] [--only career,loads,cab,firm,phone,pad,life,stops,eri,column,roadphone,roadpad] [--shots dir]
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
  page.app=async(t,n,down=0)=>{await page.evaluate(t=>{if(!g.phoneApp.open)g.phoneApp.toggle();g.phoneApp.use('veod');test.haulApp.show(t)},t);await sleep(700);if(down)await page.evaluate(d=>{const e=[...document.querySelectorAll('#phone *')].find(e=>e.scrollHeight>e.clientHeight+40&&getComputedStyle(e).overflowY!=='visible'&&e.clientHeight>200);if(typeof d==='string')[...e?.querySelectorAll('*')||[]].find(q=>!q.children.length&&q.textContent.startsWith(d))?.scrollIntoView({block:'start'});else if(e)e.scrollTop=d},down);await sleep(250);if(n)await page.shot(n)}
  page.close_=async()=>{await page.evaluate(()=>g.phoneApp.close?.(false));await sleep(300)}
  return page
}
const face=(from,to)=>Math.atan2(from.x-to.x,from.z-to.z),q0=places[0]
// A yard, its lorry, the player before it.
async function yard(page,q=q0){const c=H.toWorld(q,-6,16);await page.go(c.x,c.z,H.headIn(q));return page.until(`test.haulYards.built('${q.id}')`,60000)}
const press=async(page,label)=>{const b=page.locator('#phone button',{hasText:label}).first();await b.click();await sleep(250)}
// Before a lorry with its trailer, some way off, at an angle.
async function beside(page,t,back=11,side=9,ms=1600){const at={x:t.x+Math.cos(t.a)*side-Math.sin(t.a)*-back,z:t.z-Math.sin(t.a)*side-Math.cos(t.a)*-back};await page.at(at.x,at.z,face(at,H?{x:t.x+Math.sin(t.a)*5,z:t.z+Math.cos(t.a)*5}:t),ms)}
// B2116: at the wheel on the open road, as after a skip. hands: how this one presses E.
async function wheel(page,say,{n=5,exp=0,use=()=>page.keyboard.press('KeyE',{delay:60}),take=0}={}){
  page.put=async h=>{await page.test({hop:h});await page.evaluate(h=>test.haul.land(h),h);await sleep(500);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await sleep(2500)}
  await yard(page);await page.until(`!!test.haul.me`);await page.test({n,exp});await page.evaluate(()=>test.haul.send({look:true}));await sleep(400);const l0=await page.me();const i=typeof take==='function'?Math.max(0,l0.offers.findIndex(take)):take;await page.evaluate(i=>test.haul.send({take:i}),i);say('a haul taken',await page.until(`test.haul.me?.job?.step==='hook'`),await page.evaluate(()=>told.slice(-3)))
  const l=await page.evaluate(()=>({...test.haul.me.lorry}));await page.at(l.x-Math.cos(l.a)*2.2,l.z+Math.sin(l.a)*2.2,l.a,3000);await page.until(`/rekka/i.test(g.G.action?.label||'')`,12000);await use();say('at the wheel',await page.until(`test.haul.atWheel()`),await page.prompt());await page.test({step:'road',on:true,ev:[]});await sleep(700)
}
// The event `id` comes on the road by the last town; the lorry is put before it.
async function meets(page,id,more={}){
  const S=(await import('../public/haul-places.js')).spotOf,j=(await page.me()).job,at=more.spot||S(j.from,j.to,false);delete more.spot;await page.put(at)
  await page.test({skipped:true,since:900,rolled:page.far=(page.far||3000)+1000,fast:0,...more,ev:[{id,at:400,st:0,who:'tuba'}]});if(id==='varas')await page.evaluate(()=>test.haulLife.rest('uinak'))
  if(!await page.until(`test.haulLife.ev?.id==='${id}'`,9000))return null
  await page.until(`!!test.haulLife.ev?.at`,16000);const e=await page.evaluate(()=>{const e=test.haulLife.ev;return e&&{at:e.at,here:!!e.at?.here,set:e.set.length}});if(e?.at&&!e.here){const back=id==='puu'||id==='poder'?17:9;await page.put({x:e.at.x+Math.sin(e.at.a)*back+Math.cos(e.at.a)*1.6,z:e.at.z+Math.cos(e.at.a)*back-Math.sin(e.at.a)*1.6,a:e.at.a})}
  await sleep(1200);return e
}
const pickWay=async(page,i)=>{await page.keyboard.press('Digit'+(i+1),{delay:50});await sleep(500)}
const parts={
  async career(){
    const page=await join('Rekka Riina'),say=(w,y,m)=>ok('career',w,y,m);await yard(page);await page.until(`!!test.haul.me`)
    await page.app('veod','01-veod');await page.app('karjaar','02-karjaar-algaja');await page.app('rekka','03-rekka-pood');say('a used lorry is offered',await page.evaluate(()=>/Kasutatud/.test(document.querySelector('#phone').innerText)))
    const cash=await page.evaluate(()=>g.stats.money);await press(page,'Järelmaksuga');await press(page,'Jah, võtan');say('bought on a loan',await page.until(`!!test.haul.me.own`),await page.evaluate(()=>told.slice(-3)));say('the first part is paid',Math.abs(cash-await page.evaluate(()=>g.stats.money)-C.trucks.vana.down)<2)
    await page.app('rekka','04-rekka-oma');await press(page,C.kits.tuled.name).catch(()=>{});for(const k of C.kitKeys){await page.evaluate(k=>test.haul.send({deal:'kit',id:k}),k);await sleep(450)}await sleep(500);say('all extras are on it',(await page.me()).own.kit.length===4,(await page.me()).own)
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
    for(let i=0;i<4&&!await page.evaluate(()=>test.cab.on);i++){await page.evaluate(()=>test.firstPerson.toggle());await sleep(900)}say('in the cab',await page.evaluate(()=>test.cab.on));await sleep(800);await page.shot('20-kabiin');await page.evaluate(()=>{g.G.vehicleLook=-.45;g.G.pitch=0});await sleep(500);await page.shot('21-kabiin-karu');return page
  },
  async firm(){
    const page=await join('Firma Fanni'),say=(w,y,m)=>ok('firm',w,y,m),fire=async(op,q={})=>{await page.until(`!test.haulFirm.firm.waiting`);await page.evaluate(([op,q])=>test.haulFirm.send(op,q),[op,q]);await page.until(`!test.haulFirm.firm.waiting`);await sleep(200)},view=()=>page.evaluate(()=>test.haulFirm.live()),tab=async(t,n,d=0)=>{await page.evaluate(t=>test.haulFirm.show(t),t);await sleep(800);if(d)await page.evaluate(d=>{const e=[...document.querySelectorAll('#phone *')].find(e=>e.scrollHeight>e.clientHeight+40&&getComputedStyle(e).overflowY!=='visible'&&e.clientHeight>200);if(e)e.scrollTop=d},d);await sleep(250);await page.shot(n)}
    await yard(page);await page.evaluate(()=>test.haulFirm.load(true));await page.until(`!!test.haulFirm.skill`);await tab('now','30-firma-enne');await page.test({exp:150});await page.evaluate(()=>test.haulFirm.load(true));await sleep(700);await tab('now','31-firma-asuta')
    await fire('found',{name:'Kiire Kolmas',colour:3,sign:'kummik',price:1400});say('founded',!!await view(),await page.evaluate(()=>told.slice(-3)));await fire('put',{n:700});say('the till is full',(await view())?.till===100000,await page.evaluate(()=>told.slice(-3)))
    await tab('lines','32-liinid');for(let i=0;i<4;i++){const p=await page.evaluate(()=>{const b=test.haulFirm.live(),n=F.dayNumber(b.day);return F.offers(b,n).find(p=>F.agrees(b,p,'tava',n))||null});if(p)await fire('sign',{p,price:'tava'})}say('lines signed',(await view()).deals.length>=2,(await view()).deals);await page.close_();await sleep(500)
    const sp=await page.evaluate(()=>{const s=test.haulGarage.sets[0];return {x:s.S.set?.g.position.x,z:s.S.set?.g.position.z,n:[...test.haulGarage.stood.keys()]}});say('the lorry stands at the garage',sp.n.length===1,sp)
    const c=H.toWorld(q0,4,7),to=H.toWorld(q0,15.5,14);await page.at(c.x,c.z,face(c,to),2500);await page.shot('33-garaaz');    const s=H.toWorld(q0,13.6,0);await page.at(s.x,s.z,H.headIn(q0),2500);{const seen=await page.until(`/Firma paberid/.test(document.querySelector('#prompt')?.textContent||'')`,6000);say('E at the board opens the firm',seen,await page.evaluate(()=>[document.querySelector('#prompt').outerHTML.slice(0,200),g.p.x,g.p.z,test.haulGarage.sets[0].S.metres(),!!g.p.ride,!!g.p.seat,!!g.p.carry,!!g.G.pushing,!!g.w.game,g.down(),g.p.room]))}const f=H.toWorld(q0,13.6,-4);await page.at(f.x,f.z,H.headIn(q0),1500);await page.shot('34-garaaz-silt')
    const ns=await page.evaluate(async()=>(await import('./business-staff.js')).candidates(test.haulFirm.live(),g.net.now()).map(q=>q.n));for(const n of ns.slice(0,2))await fire('hire',{n});say('two drivers',(await view()).people.length===2,await page.evaluate(()=>told.slice(-3)));await sleep(1200)
    await page.evaluate(()=>g.net.send({veod:{hurry:3600e3*1.2}}));await sleep(700);say('a lorry is on its way',(await view()).trips.length>=1,await view());await tab('now','35-firma-tana');await tab('trucks','36-firma-rekkad');await tab('people','37-firma-inimesed');await page.close_()
    await fire('care',{to:'varakult'});for(let i=0;i<30&&(await view()).lorries.length<2;i++){await page.evaluate(()=>g.net.send({veod:{hurry:3600e3*16}}));await sleep(500);if((await view()).rest)await fire('wake');if((await view()).till>210000)await fire('buy',{type:'vana',home:'muuga',price:180000})}say('a second lorry out of the profit',(await view()).lorries.length===2,(await view()).till)
    say('days have passed and loads were brought',(await view()).total>=1,await view());await tab('till','39-firma-raha');await page.close_()
    for(let i=0;i<30;i++){if(await page.evaluate(()=>test.haulGarage.stood.size>0))break;await page.evaluate(()=>g.net.send({veod:{hurry:3600e3}}));await sleep(1000)}say('a lorry has come home to the garage',await page.evaluate(()=>test.haulGarage.stood.size>0));await page.at(c.x,c.z,face(c,to),2500);await page.shot('38-garaaz-koju');return page
  },
  async phone(){
    const page=await join('Napu Nele',[844,390]),say=(w,y,m)=>ok('phone',w,y,m);await yard(page);await page.until(`!!test.haul.me`);await page.app('rekka','40-telefon-pood');await page.locator('#phone button',{hasText:'Uus'}).first().tap();await sleep(300);await page.locator('#phone button',{hasText:'Karjäär'}).first().tap();await sleep(400);say('a finger changes the page',await page.evaluate(()=>test.haulApp.tab==='karjaar'));await page.shot('41-telefon-karjaar');return page
  },
  async pad(){
    const page=await join('Puldi Paul',[1180,700],plug),say=(w,y,m)=>ok('pad',w,y,m),h=padHand(page);await yard(page);await page.until(`!!test.haul.me`);await page.app('veod');await h.press('X',90,200).catch(()=>{});await page.evaluate(()=>[...document.querySelectorAll('#phone button')].find(b=>/^Rekka$/.test(b.innerText.trim()))?.focus());await sleep(300);await h.press('A',90,500)
    say('A on the controller opens the lorry page',await page.evaluate(()=>test.haulApp.tab==='rekka'),await page.evaluate(()=>document.activeElement?.innerText));for(let i=0;i<4;i++)await h.press('down',90,200);say('the pad walks through the page',await page.evaluate(()=>!!document.activeElement?.closest('#phone')),await page.evaluate(()=>document.activeElement?.outerHTML.slice(0,100)));await page.shot('50-pult-rekka');return page
  },
  async life(){
    const page=await join('Tee Tiiu'),say=(w,y,m)=>ok('life',w,y,m);await wheel(page,say)
    for(const id of ['kaal','politsei','puu','poder','rehv','varas','haal']){
      const e=await meets(page,id,id==='politsei'?{fast:20}:{});say(id+' comes',!!e,await page.evaluate(()=>[test.haul.me.job,test.haul.me.life]));if(!e)continue
      say(id+' stands somewhere',!!e.at,e);await page.shot('60-'+id);const asked=await page.prompt();await page.keyboard.press('KeyE',{delay:60});const open=await page.until(`!!test.question.open`,4000);say(id+': E asks',open,asked);await sleep(500);await page.shot('61-'+id+'-kysib');if(!open)continue
      if(id==='rehv'||id==='puu'){
        await pickWay(page,0);await page.keyboard.press('KeyE',{delay:60});await page.until(`!g.p.ride`,6000);await sleep(400);const at=await page.evaluate(()=>test.haulLife.ev?.at);if(at){const d=id==='puu'?2.4:1.4,a=at.a??0;await page.at(at.x+Math.sin(a)*d,at.z+Math.cos(a)*d,a,1200)}say(id+': hands to work',/\d\/\d/.test(await page.prompt()),await page.prompt());await page.shot('62-'+id+'-tegu')
        for(let i=0;i<8&&await page.evaluate(()=>!!test.haulLife.ev);i++){await page.keyboard.press('KeyE',{delay:50});await sleep(330)}
      }else await pickWay(page,0)
      say(id+': over',await page.until(`!test.haul.me.life&&!test.haulLife.ev`,6000),await page.evaluate(()=>[test.haul.me.life,test.haulLife.ev?.id,told.slice(-3)]));if(id==='poder'||id==='haal'){await sleep(1500);await page.shot('63-'+id+'-lopp')}
      if(!await page.evaluate(()=>test.haul.atWheel())){
        const l=await page.evaluate(()=>{test.haul.send({look:true});return {...test.haul.me.lorry}});if(await page.evaluate(()=>!!g.p.ride)){await page.keyboard.press('KeyE',{delay:60});await sleep(900)}
        for(const [side,on] of [[2.2,0],[2.4,1.2],[-2.2,0],[-2.4,1.2],[2,-1]]){await page.at(l.x-Math.cos(l.a)*side-Math.sin(l.a)*on,l.z+Math.sin(l.a)*side-Math.cos(l.a)*on,l.a,1500);if(/rekka/i.test(await page.prompt())){await page.keyboard.press('KeyE',{delay:60});if(await page.until(`test.haul.atWheel()`,5000))break}}
        say(id+': back at the wheel',await page.evaluate(()=>test.haul.atWheel()),await page.prompt())
      }
    }
    say('the tuba player sits beside',await page.evaluate(()=>!!g.p.hitch&&!!test.haul.me.hitch),await page.evaluate(()=>[g.p.hitch,test.haul.me.hitch]))
    await page.test({tired:92});await page.evaluate(()=>test.haul.send({look:true}));await sleep(3000);await page.shot('64-vasinud');await page.app('teel','65-teel-vasinud');await press(page,'Uinak kabiinis');await sleep(900);await page.shot('66-uinak');await sleep(2600);say('a nap helps',(await page.me()).tired<40,(await page.me()).tired);await page.app('teel','67-teel-puhanud');await page.close_();return page
  },
  async stops(){
    const page=await join('Kohvi Kalev'),say=(w,y,m)=>ok('stops',w,y,m),{stops}=await import('../public/haul-stops.js');await yard(page);await page.until(`!!test.haul.me`)
    for(const s of process.env.STOP?stops.filter(s=>process.env.STOP.split(',').includes(s.id)):stops){
      await page.go(s.at[0]+9,s.at[1]+9,0);const here=await page.until(`!!test.haulLife.cafe`,30000);say(s.id+': somebody stands there',here,s.town);if(!here){await page.shot('70-'+s.id);continue}
      const c=await page.evaluate(()=>{const c=test.haulLife.cafe;return {...c.at,a:c.a}});const q={x:c.x-Math.sin(c.a)*7+Math.cos(c.a)*2,z:c.z-Math.cos(c.a)*7-Math.sin(c.a)*2};await page.at(q.x,q.z,face(q,c),1500);await page.shot('70-'+s.id);say(s.id+': on the ground, not in a wall',await page.evaluate(()=>{const o=test.haulLife.cafe?.man;return !!o&&!g.G.walls.some(b=>b.w&&Math.abs(b.x-o.position.x)<b.w/2-.1&&Math.abs(b.z-o.position.z)<b.d/2-.1&&!b.a)}))
    }
    const c=await page.evaluate(()=>{const c=test.haulLife.cafe;return c&&{x:c.at.x-Math.sin(c.a)*1.5,z:c.at.z-Math.cos(c.a)*1.5}});if(c){await page.test({tired:60});await page.at(c.x,c.z,0,1500);const asked=await page.prompt();await page.keyboard.press('KeyE',{delay:60});say('E talks',await page.until(`!!test.question.open`,4000),asked);await sleep(500);await page.shot('71-lugu');await pickWay(page,0);await sleep(700);await page.shot('72-nou');await page.keyboard.press('Escape');await sleep(300);const cash=await page.evaluate(()=>g.stats.money);await page.evaluate(()=>test.haulLife.rest('supp'));await sleep(700);say('soup is paid and helps',(await page.me()).tired<=11&&cash-await page.evaluate(()=>g.stats.money)===6,[(await page.me()).tired,await page.evaluate(()=>told.slice(-3))])}
    return page
  },
  async eri(){
    const page=await join('Eri Eevi'),say=(w,y,m)=>ok('eri',w,y,m);await yard(page);await page.until(`!!test.haul.me`)
    for(const load of ['tiivik','lava']){
      const w=H.toWorld(q0,-4,20),r=await page.evaluate(async([load,w])=>{const A=await import('./haul-art.js'),B=await import('./art.js');window.__art?.g.removeFromParent();const o=B.group(g.outside,w.x,g.floor(w.x,w.z),w.z,w.a),t=A.trailer(o,load);window.__art={g:o,t};let n=0;o.traverse(m=>{if(m.isMesh&&m.visible)n++});return n},[load,{x:w.x,z:w.z,a:H.headIn(q0)}])
      say(load+' is drawn in few pieces',r<=16,r);for(const [k,u,v] of [[1,-13,8],[2,7,27]]){const c=H.toWorld(q0,u,v);await page.at(c.x,c.z,face(c,H.toWorld(q0,-3,15)),1100);await page.shot('80-koorem-'+load+k)}
    }
    await page.evaluate(()=>window.__art.g.removeFromParent());let found=false
    for(let n=4;n<60&&!found;n++){await page.test({n,exp:900});await page.evaluate(()=>test.haul.send({look:true}));await sleep(250);found=(await page.me()).offers.find(o=>o.load==='elevant')}
    say('the elephant is offered',!!found);if(found){
      await page.app('veod','81-elevant-pakkumine','Elevant');await page.close_();await page.evaluate(o=>test.haul.send({take:o}),found.i??(await page.me()).offers.findIndex(o=>o.load==='elevant'));await page.until(`!!test.haul.me.job`);await sleep(3500)
      const tr=await page.evaluate(()=>{const q=test.haul.others.get(test.haul.me.k);return q?.s&&{...q.s}}),n=await page.evaluate(()=>{let n=0;test.haul.others.get(test.haul.me.k).art.o.traverse(m=>{if(m.isMesh&&m.visible)n++});return n});say('elevant is drawn in few pieces',n<=16,n)
      if(tr)for(const [k,u,v] of [[1,-8,4],[2,6,-8]]){const x=tr.x+u*Math.cos(tr.a)+v*Math.sin(tr.a),z=tr.z-u*Math.sin(tr.a)+v*Math.cos(tr.a);await page.at(x,z,face({x,z},{x:tr.x+5*Math.sin(tr.a),z:tr.z+5*Math.cos(tr.a)}),1500);await page.shot('80-koorem-elevant'+k)}
      await page.evaluate(()=>test.haul.send({quit:true}));await sleep(800)
    }
    found=false
    for(let n=4;n<40&&!found;n++){await page.test({n,exp:900});await page.evaluate(()=>test.haul.send({look:true}));await sleep(250);found=(await page.me()).offers.some(o=>o.load==='tiivik'&&!o.ferry)&&n}
    say('the blade is offered',!!found);await page.app('veod','81-eritellimus','Tuuliku laba');await page.close_();if(found){await wheel(page,say,{n:found,exp:900,take:o=>o.load==='tiivik'});const S=(await import('../public/haul-places.js')).spotOf,j=(await page.me()).job;await page.put(S(j.from,j.to,false));await page.keyboard.down('KeyW');await sleep(4500);say('the escort car drives ahead',await page.evaluate(()=>!!test.haulLife.car),await page.evaluate(()=>test.haul.me.job));await page.shot('82-saateauto');await page.keyboard.up('KeyW')}
    return page
  },
  // One page and five made-up clients (dev/haul-mates.mjs) that drive the same order before and behind it.
  async column(){
    const page=await join('Kolonni Kaie'),say=(w,y,m)=>ok('column',w,y,m),{mates}=await import('./haul-mates.mjs');await wheel(page,say);await page.test({ev:[]});const k=(await page.me()).k
    const S=(await import('../public/haul-places.js')).spotOf,j=(await page.me()).job,at=S(j.from,j.to,false);await page.put(at);const way=await page.evaluate(([x,z,a])=>{const l=[];for(let d=0;d<900;d+=4){const q=test.haulLife.ahead(test.haulLife.roadsNear(),x,z,a,d+.01);if(!q)break;l.push([q.x,q.z,q.a,g.floor(q.x,q.z)])}return l},[at.x,at.z,at.a])
    const crew=await mates(url,5,{k,load:j.load,from:j.from,to:j.to,way});say('five others joined',crew.joined===5,crew.told);say('the page has six on its list',await page.until(`test.haulLife.state.column.length===6`,9000),await page.evaluate(()=>test.haulLife.state.column))
    await page.app('teel','90-kolonn',420);await page.close_();const most=[];crew.drive();for(let i=0;i<24;i++){most.push(await page.evaluate(()=>[...test.haul.others.values()].filter(q=>q.art&&q.s&&q.rec.by&&q.rec.by!==g.net.id).map(q=>[q.rec.k,q.s.x,q.s.z,q.s.a,performance.now()])));if(i===6)await page.shot('91-kolonn-teel');if(i===15)await page.shot('92-kolonn-teel');await sleep(250)}
    // Smooth: from look to look a trailer goes about as far as its lorry's speed says, and never turns by a jerk.
    let jerk=0,turn=0,seen=0;const was=new Map();for(const l of most)for(const [k,x,z,a,t] of l){const o=was.get(k);if(o){const dt=(t-o.t)/1000,v=Math.hypot(x-o.x,z-o.z)/dt;seen++;if(o.v!=null)jerk=Math.max(jerk,Math.abs(v-o.v));turn=Math.max(turn,Math.abs(H.wrap(a-o.a)));o.v=v;Object.assign(o,{x,z,a,t})}else was.set(k,{x,z,a,t})}
    console.log('   trailers of others seen',was.size,'looks',seen,'speed changed at most',jerk.toFixed(1),'m/s between looks, turned at most',turn.toFixed(3),'rad');say('trailers of the others are there',was.size>=3,was.size);say('and go smoothly',jerk<9&&turn<.35,[jerk,turn])
    crew.say(6);say('the radio is heard',await page.until(`told.some(t=>/Raadio/.test(t))`,5000),await page.evaluate(()=>told.slice(-4)));await page.shot('93-raadio');say('their rows say which column',await page.evaluate(()=>g.w.others.filter(q=>q.col).length)>=5,await page.evaluate(()=>g.w.others.map(q=>q.col)));crew.close();return page
  },
  // The late ferry: the lorry in Virtsu, before the queue lanes.
  async quay(){
    const page=await join('Praami Priit'),say=(w,y,m)=>ok('quay',w,y,m);await yard(page);await page.until(`!!test.haul.me`);let n=4;for(;n<40;n++){await page.test({n,exp:300});await page.evaluate(()=>test.haul.send({look:true}));await sleep(300);if((await page.me()).offers.some(o=>o.to==='muhu'))break}await wheel(page,say,{n,exp:300,take:o=>o.to==='muhu'});const e=await meets(page,'praam',{spot:{x:-70168,z:96386,a:1.05}});say('the quay man comes',!!e?.at,[e,await page.evaluate(()=>[test.haul.me.job,test.haulLife.ev,g.p.x,g.p.z])]);await page.shot('99-praam')
    if(e?.at){await page.keyboard.press('KeyE',{delay:60});say('E asks',await page.until(`!!test.question.open`,4000),await page.prompt());await sleep(500);await page.shot('99-praam-kysib');await pickWay(page,0);say('over',await page.until(`!test.haulLife.ev`,60000),await page.evaluate(()=>told.slice(-3)));await sleep(600);await page.shot('99-praam-lopp')}
    return page
  },
  async roadphone(){
    const page=await join('Napu Nils',[844,390]),say=(w,y,m)=>ok('roadphone',w,y,m),use=async()=>{const b=page.locator('#prompt');await b.tap({timeout:3000}).catch(()=>page.evaluate(()=>g.G.action?.fn()))};await wheel(page,say,{use});const e=await meets(page,'kaal');say('the check point comes',!!e?.at,e);await page.shot('95-telefon-kaal');await use();say('a finger asks',await page.until(`!!test.question.open`,4000),await page.prompt());await sleep(400);await page.shot('96-telefon-kysib');await page.locator('#askMenu button:not(.no)').first().tap();say('a finger answers',await page.until(`!test.haul.me.life`,5000));await page.test({tired:80});await page.app('teel','97-telefon-teel');await page.close_();return page
  },
  async roadpad(){
    const page=await join('Puldi Pille',[1180,700],plug),say=(w,y,m)=>ok('roadpad',w,y,m),h=padHand(page),use=()=>h.press('X',90,300);await wheel(page,say,{use});const e=await meets(page,'puu');say('the tree comes',!!e?.at,e);await use();say('the pad asks',await page.until(`!!test.question.open`,4000),await page.prompt());await sleep(400);await page.shot('98-pult-puu');await h.press('down',90,250);await h.press('A',90,500);say('the pad answers',await page.until(`!test.haul.me.life`,5000),await page.evaluate(()=>test.question.open));return page
  }
}
void byId
for(const n of o.only.split(','))try{console.log('== '+n);const page=await parts[n]();ok(n,'no error in the page',!page.errors.length,page.errors.slice(0,3));await page.context().close()}catch(e){ok(n,'ran to the end',false,e.stack?.slice(0,380))}
console.log(said.split('\n').filter(l=>/Error/.test(l)).slice(-5).join('\n'));console.log(bad.length?'VIGA '+bad.length:'KORRAS');await browser.close();server.kill();process.exit(bad.length?1:0)
