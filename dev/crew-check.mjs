// B1740: the players' gangs on real pages: Mari makes one, asks Jaan in, they chat, see each other on the map, buy a hideout,
// put money in, go in and bring the crate back, first alone, then together; B913: Mari alone moves the furniture while Jaan
// looks on, then the two of them put the signs up. About eight minutes.
//   node dev/crew-check.mjs --url http://127.0.0.1:8509 [--shots dir] [--solo] [--jobs kast,kolimine,sildid] [--phone]
// a server started with DEBUG=1 and a new database; --phone: Mari plays on a 390x844 touch screen
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},solo:{type:'boolean'},phone:{type:'boolean'},jobs:{type:'string',default:'kast,kolimine,sildid'},place:{type:'string',default:'0'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),tag=Date.now().toString(36).slice(-4)
const {browser}=await launch(),pages=[],errors=[],bad=[]
if(o.shots)mkdirSync(o.shots,{recursive:true})
async function join(name){
  const small=o.phone&&!pages.length,wrap={newPage:async a=>(await browser.newContext(small?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const {page}=await open(wrap,o.url,{size:small?[390,844]:[1100,700],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async name=>{
    window.__cut=await import('./cutscene.js')
    setInterval(()=>{if(window.__cut.active())window.__cut.stop('shots');test.w.p.input=test.w.net.now();test.w.p.name=name},300)
    window.g=await import('./game.js')
  },name)
  pages.push(page);return page
}
const go=async(page,x,z,look)=>{
  await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:180000,polling:300})
  // On a busy machine the ground comes late and the jump ends in a fall: up again and well before the next step.
  await sleep(400);await page.waitForFunction(()=>!g.down(),null,{timeout:20000,polling:200}).catch(()=>{});await page.evaluate(()=>{g.stats.health=g.p.health=100})
  if(look)await page.evaluate(([x,z])=>{const {p}=g;p.a=Math.atan2(p.x-x,p.z-z)},look)
}
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
const until=(page,fn,arg,what,timeout=20000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(()=>say(true,what),()=>say(false,what))
let shot=0
const picture=async(name,...who)=>{if(o.shots){shot++;for(const p of who.length?who:pages){await p.bringToFront();await sleep(250);await p.screenshot({path:`${o.shots}/${String(shot).padStart(2,'0')}-${name}-${'mj'[pages.indexOf(p)]}.jpg`,type:'jpeg',quality:90})}}}
const act=page=>page.evaluate(()=>{g.runPrompt();const t=g.G.action?.label;g.G.action?.fn();return t})
const crew=async(page,q)=>{await sleep(350);return page.evaluate(q=>test.crew.send(q),q)}
const local=(page,x,z,look)=>page.evaluate(([x,z,u,v])=>{ // in the room's own metres
  const h=test.crew.view.hideout,d=test.hideouts.doorOf(h),s=Math.sin(d.a),c=Math.cos(d.a),f={x:d.x-s*8.85,z:d.z-c*8.85}
  const at=(x,z)=>({x:f.x+x*c+z*s,z:f.z-x*s+z*c}),q=at(x,z),l=at(u,v);Object.assign(g.p,{x:q.x,z:q.z,a:Math.atan2(q.x-l.x,q.z-l.z)});return [d,q]
},[x,z,...look])
const app=(page,tab)=>page.evaluate(tab=>test.crew.show(tab),tab),shut=page=>page.evaluate(()=>{if(g.phoneApp.open)g.phoneApp.toggle?.()})
// At the table: what E says, then the job's thing.
async function table(who,name,n){
  const [a]=who
  await crew(a,{test:{job:'rest',fresh:1}});await sleep(400)
  // From the other end of the town the house is not loaded yet.
  for(const q of who)if(!await q.evaluate(()=>!!test.hideouts.doorOf(test.crew.view.hideout))){const h=await q.evaluate(()=>test.hideouts.by(test.crew.view.hideout));await go(q,h.x+6,h.z+18,[h.x,h.z]);await q.waitForFunction(()=>!!test.hideouts.doorOf(test.crew.view.hideout),null,{timeout:30000})}
  await Promise.all(who.map((q,i)=>local(q,i?1.6:0,.9,[0,-1.2])));await sleep(1200)
  const t=await a.evaluate(()=>{g.runPrompt();return g.G.action?.label});say(/Kast|Kolimine|Sildid/.test(t||''),'at the table E says: '+t);await sleep(500);await picture('laud-'+n,a)
  // B1967: the jobs lie on the table: the first click means one, the second takes it.
  const thing=a.locator('#laid button',{hasText:name}).first();await thing.dispatchEvent('click');await sleep(300);await thing.dispatchEvent('click')
}
const purses=async who=>({cash:await Promise.all(who.map(q=>q.evaluate(()=>g.stats.money))),till:await who[0].evaluate(()=>test.crew.view.till)})
async function paid(who,was,each,till){
  await sleep(700);const now=await purses(who),got=now.cash.map((v,i)=>v-was.cash[i])
  say(got.every(v=>v===each),'paid each: '+got+' (before '+was.cash+', after '+now.cash+')');say(now.till-was.till===till,'to the till: '+(now.till-was.till)+' (before '+was.till+', after '+now.till+')')
}
const stateOf=page=>page.evaluate(()=>test.crewJob.state)
// The furniture: four things on the car, a gentle pull and stop on a real street, then a hard one; what fell is picked up.
async function move(who,looker){
  const [a]=who,n=who.length
  await table(who,'Kolimine','kolimine');await until(a,()=>test.crewJob.state?.kind==='kolimine',null,'the move is on')
  let s=await stateOf(a);const spot=await a.evaluate(async i=>(await import('./crew-job-rules.js')).spots[i],s.spot);console.log('spot',spot.name,s.items.length)
  if(looker)await go(looker,spot.x+11,spot.z+4,[spot.x,spot.z])
  await go(a,spot.x+6,spot.z+7,[spot.x,spot.z]);await until(a,()=>test.crewJob.boxes().filter(Boolean).length>=4,null,'the furniture stands there');await sleep(1200);await picture('moobel',a)
  if(looker)await until(looker,()=>test.crewJob.others().some(o=>o.boxes.filter(Boolean).length>=4),null,'who is not in the gang sees it too')
  await a.evaluate(()=>{const {p,net,G}=g,id='check:'+net.id,o={type:'Estate',id,x:p.x,z:p.z,a:p.a,wear:0,tyres:0,color:0x7d3f4b,owner:net.id};net.change({['ride:'+id]:o},()=>{p.ride='Estate';G.rideId=id;Object.assign(p,{wear:0,tyres:0,speed:0,color:o.color})})})
  await until(a,()=>g.p.ride==='Estate',null,'in a car');await sleep(900)
  for(let i=0;i<4;i++){const t=await act(a);if(i<1)say(/katusele/.test(t||''),'in the car E says: '+t);await sleep(500)}
  await until(a,()=>test.crewJob.state.items.filter(t=>t[2]===g.net.id).length===4,null,'four on the roof');await sleep(900)
  await picture('katusel',a,...looker?[looker]:[])
  // The longest straight street near by.
  const road=await a.evaluate(()=>{let best=null;for(const t of test.town.tiles.values())for(const w of t.ways)if(w.width>=5.5)for(let i=1;i<w.line.length;i++){const [x,z]=w.line[i-1],[u,v]=w.line[i],l=Math.hypot(u-x,v-z);if(!best||l>best.l)best={x,z,u,v,l}};return best})
  console.log('street of',Math.round(road.l),'m')
  const put=()=>a.evaluate(q=>{const k=6/q.l;Object.assign(g.p,{x:q.x+(q.u-q.x)*k,z:q.z+(q.v-q.z)*k,a:Math.atan2(q.x-q.u,q.z-q.v),speed:0})},road)
  await put();await a.bringToFront();await sleep(1500)
  const on=()=>a.evaluate(()=>test.crewJob.state.items.filter(t=>t[2]===g.net.id).length),v=()=>a.evaluate(()=>+g.p.speed.toFixed(1))
  if(!o.phone){
    await a.keyboard.down('KeyW');await sleep(2600);await a.keyboard.up('KeyW');const top=await v();await picture('soit',a);await sleep(3500);const low=await v()
    say(await on()===4,'pulled off to '+top+' m/s and let it roll to '+low+' m/s: all four are on');await put();await sleep(1200)
    await a.keyboard.down('KeyW');await sleep(3200);await a.keyboard.up('KeyW');const fast=await v();await a.keyboard.down('KeyS');await sleep(1300);await a.keyboard.up('KeyS');await sleep(900)
    say(await on()<4,'braked hard from '+fast+' m/s to '+await v()+': '+await on()+' left on the roof');await picture('kukkus',a)
    // Back to what fell: E beside it.
    for(let k=0;k<6&&await on()<4;k++){await a.evaluate(()=>{const t=test.crewJob.state.items.find(t=>!t[2]&&!t[3]);if(t)Object.assign(g.p,{x:t[0]+90,z:t[1]+1,speed:0})});await sleep(1200);await a.evaluate(()=>{const t=test.crewJob.state.items.find(t=>!t[2]&&!t[3]);if(t)Object.assign(g.p,{x:t[0]+2,z:t[1]+1,speed:0})});await sleep(900);await act(a);await sleep(600)}
    say(await on()===4,'picked up again')
  }
  const was=await purses(who),h=await a.evaluate(()=>test.hideouts.by(test.crew.view.hideout))
  await a.evaluate(h=>Object.assign(g.p,{x:h.x+8,z:h.z+17,speed:0}),h)
  await until(a,()=>test.crewJob.said().some(t=>/Kõik mööbel/.test(t)),null,'all of it is home',30000);await picture('kolitud',a);await paid(who,was,60,40*n);await a.evaluate(async()=>(await import('./rides.js')).dismount())
  if(looker)await until(looker,()=>test.crewJob.others().length===0,null,'and it is gone for who looked on')
  await sleep(12500)
}
// The signs: the two of them divide the five places; the pair on the scooter comes by.
async function posters(who){
  const [a,b=a]=who,n=who.length
  await table(who,'Sildid','sildid');await until(a,()=>test.crewJob.state?.kind==='sildid',null,'the signs are on')
  const s=await stateOf(a),r=await a.evaluate(async i=>{const {rounds,placeOf}=await import('./crew-signs-rules.js');window.rider=()=>placeOf(test.crewJob.state,test.crewJob.state.riders[0],g.net.now());const o=rounds[i];return {d:o.d,signs:o.signs}},s.spot);console.log('district',r.d)
  const at=(page,i)=>go(page,r.signs[i].x+Math.sin(r.signs[i].a)*2.5+Math.cos(r.signs[i].a)*1.3,r.signs[i].z+Math.cos(r.signs[i].a)*2.5-Math.sin(r.signs[i].a)*1.3,[r.signs[i].x,r.signs[i].z])
  await at(a,0);await sleep(1200);await picture('silt-enne',a);const t=await act(a);say(/silt/.test(t||''),'at the sign E says: '+t);await until(a,()=>test.crewJob.state.signs[0]===1,null,'the first is up');await sleep(500);await picture('silt-parast',a)
  // The rivals ride by: into their way, and a picture of them.
  const seen=await a.evaluate(()=>{const q=rider();return q}),meet=await a.evaluate(()=>{const s=test.crewJob.state;return import('./crew-signs-rules.js').then(m=>m.on(m.rounds[s.spot],(m.along(s,s.riders[0],g.net.now())+45)%m.rounds[s.spot].length))});void seen
  await go(a,meet.x+3,meet.z+3,[meet.x,meet.z]);for(let k=0;k<30;k++){const d=await a.evaluate(()=>{const q=rider();g.p.a=Math.atan2(g.p.x-q.x,g.p.z-q.z);return Math.hypot(q.x-g.p.x,q.z-g.p.z)});if(d<9)break;await sleep(300)}
  await picture('tousil',a);const was=await purses(who)
  await a.evaluate(()=>test.crewJob.hit(0,'shot'));await sleep(500);await a.evaluate(()=>test.crewJob.hit(0,'shot'));await until(a,()=>!!test.crewJob.state.riders[0].down,null,'they sit');await sleep(1300);await picture('istuvad',a)
  const rest=[1,2,3,4];while(rest.length)for(const q of who){const i=rest.shift();if(i===undefined)break;await at(q,i);await sleep(1300);await act(q)}
  await until(a,()=>test.crewJob.said().some(t=>/Viis silti viiest/.test(t)),null,'all five are up',15000);await picture('viis',a);await paid(who,was,60,40*n);void b;await sleep(12500)
}
async function job(who,n){
  const [a]=who
  await table(who,'Kast tagasi',n)
  await until(a,()=>test.crewJob.state,null,'the job is on');const s=await a.evaluate(()=>test.crewJob.state);if(!s)return
  say(s.hp.length===n+1,s.hp.length+' guards for '+n)
  const spot=await a.evaluate(async i=>(await import('./crew-job-rules.js')).spots[i],s.spot);console.log('spot',spot.name)
  for(const [i,q] of who.entries())await go(q,spot.x+9+i*2,spot.z+7,[spot.x,spot.z])
  await until(a,()=>test.crewJob.cast().length>0,null,'the guards stand there');await sleep(2500)
  await picture('valvurid-'+n,...who)
  const hurt=await a.evaluate(()=>g.stats.health);console.log('health after some seconds',hurt)
  for(let k=0;k<14&&(await a.evaluate(()=>test.crewJob.state?.hp.some(h=>h>0)));k++)for(const [i,q] of who.entries()){await q.evaluate(i=>{const s=test.crewJob.state,l=s.hp.map((h,k)=>[h,k]).filter(o=>o[0]>0);if(l.length){g.p.health=100;g.stats.health=100;test.crewJob.hit(l[i%l.length][1],'shot')}},i);await sleep(450)}
  await until(a,()=>test.crewJob.state?.hp.every(h=>h<=0),null,'the guards are down');await sleep(1500);await picture('maas-'+n,a)
  const c=who.at(-1);await c.evaluate(()=>{const s=test.crewJob.state;Object.assign(g.p,{x:s.crate.x+1.3,z:s.crate.z+.6})});await sleep(1300)
  const l=await act(c);say(/Tõsta/.test(l||''),'E says: '+l)
  await until(c,()=>test.crewJob.state?.by===g.net.id,null,'the crate is on the back');await sleep(900);await picture('kannab-'+n,...who)
  const was=await Promise.all(who.map(q=>q.evaluate(()=>g.stats.money))),till=await a.evaluate(()=>test.crew.view.till)
  const h=await a.evaluate(()=>test.hideouts.by(test.crew.view.hideout))
  for(const q of who)await go(q,h.x+6,h.z+18,[h.x,h.z])
  await until(a,()=>test.crewJob.said().some(t=>/Kast on kodus/.test(t)),null,'home',30000);await sleep(800);await picture('kodus-'+n,a)
  const now=await Promise.all(who.map(q=>q.evaluate(()=>g.stats.money))),after=await a.evaluate(()=>test.crew.view.till)
  say(now.every((v,i)=>v-was[i]===60),'paid each: '+now.map((v,i)=>v-was[i]));say(after-till===40*n,'to the till: '+(after-till))
  await sleep(12500)
}
try{
  const a=await join('Mari'),h=await a.evaluate(i=>test.hideouts.list[i],+o.place)
  await go(a,h.x+16,h.z+22,[h.x,h.z]);await a.evaluate(()=>{g.stats.money+=1900});await sleep(1500)
  await app(a);await sleep(500);await picture('alusta',a)
  await crew(a,{make:{name:'Kilu '+tag,colour:1,sign:'kilu'}});await until(a,()=>test.crew.view,null,'Mari has a gang');if(bad.length)throw Error('stop')
  await crew(a,{put:1500});await until(a,()=>test.crew.view.till===1500,null,'€1500 in the till')
  await sleep(300);await crew(a,{buy:h.id});await until(a,i=>test.crew.view.hideout===i,h.id,'the hideout is hers')
  await sleep(400);await app(a,'crew');await sleep(500);await picture('app',a);await app(a,'area');await sleep(400);await picture('linnaosad',a);await app(a,'till');await sleep(400);await picture('kassa',a);await shut(a)
  await until(a,()=>test.hideouts.plates()>0,null,'the plate by the door',8000)
  const door=await a.evaluate(i=>{const d=test.hideouts.doorOf(i);return d&&{x:d.x,z:d.z,a:d.a}},h.id);console.log('door',JSON.stringify(door))
  if(!door)throw Error('no door')
  await a.evaluate(d=>{Object.assign(g.p,{x:d.x+Math.sin(d.a)*6+Math.cos(d.a)*2,z:d.z+Math.cos(d.a)*6-Math.sin(d.a)*2});g.p.a=Math.atan2(g.p.x-d.x,g.p.z-d.z)},door);await sleep(2500);await picture('uks',a)
  await crew(a,{test:{infl:{pohja:64,nomme:33,lasnamae:18}}});await sleep(500)
  // B913: what a held district gives: a wreck by the road, repaired with Mustamäe and without it.
  const fix=async()=>{ // the vehicle parked nearest, wrecked
    await a.evaluate(()=>{const {p,net,G}=g,v=[...G.rides].sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];Object.assign(p,{x:v.x+1.1,z:v.z});net.change({['ride:'+v.id]:{...v,wear:3}},()=>{})});await sleep(1500)
    const was=await a.evaluate(()=>g.stats.money),t=await act(a);await sleep(900);return [t,was-await a.evaluate(()=>g.stats.money)]
  }
  {
    const eye=await a.evaluate(async()=>{const {policy}=await import('./policy.js'),{labelsAt}=await import('./areas.js'),{districtBy}=await import('./crew-rules.js'),t=test.town.current(g.p.x,g.p.z);return [districtBy(labelsAt(t.areas,g.p.x,g.p.z)),policy.notice()]})
    say(eye[1]===(eye[0]==='pohja'?.5:1),'the patrol notices small things from '+eye[1]+' of the distance in '+eye[0])
    await go(a,1213,830) // a park with scooters: something always stands there
    const dear=await fix();await crew(a,{test:{infl:{mustamae:40}}});await sleep(500);const cheap=await fix()
    say(/15/.test(dear[0])&&dear[1]===15&&/5/.test(cheap[0])&&cheap[1]===5,'a repair: '+dear+', with Mustamäe: '+cheap)
    await a.evaluate(()=>{g.stats.money+=20});await sleep(700)
    await app(a,'area');await sleep(400);await a.evaluate(()=>document.querySelector('.ph-perk.on')?.scrollIntoView({block:'center'}));await sleep(400);await picture('eelised',a);await shut(a)
    await crew(a,{test:{infl:{mustamae:0}}});await go(a,h.x+16,h.z+22,[h.x,h.z])
  }
  await until(a,i=>test.interiors.list.some(r=>r.id===i),h.id,'the room is built',30000)
  await local(a,2.2,6.2,[-1,-3]);await sleep(1800);await picture('sees',a)
  await local(a,-2.5,2.5,[4.5,-4]);await sleep(1200);await picture('saak',a)
  const want=k=>o.jobs.split(',').includes(k)
  if(want('kast'))await job([a],1)
  const b=o.solo?null:await join('Jaan')
  if(want('kolimine'))await move([a],b)
  if(o.solo&&want('sildid'))await posters([a])
  if(b){
    await go(b,h.x+18,h.z+24,[h.x,h.z]);await go(a,h.x+15,h.z+21,[h.x,h.z])
    const bid=await b.evaluate(()=>g.net.id)
    await crew(a,{invite:bid});await until(b,()=>test.crew.asks.length===1,null,'Jaan is asked');await app(b);await sleep(500);await picture('kutse',b)
    await b.evaluate(()=>test.crew.send({yes:test.crew.asks[0].id}));await until(b,()=>test.crew.view?.members.length===2,null,'Jaan is in');await shut(b)
    await a.evaluate(()=>{test.chat.open();const i=document.querySelector('#chat input');i.value='/j Too viinerid kaasa';i.form.requestSubmit()})
    await until(b,()=>test.crew.lines.some(l=>/viinerid/.test(l.text)),null,'the line reaches Jaan');await b.bringToFront();await sleep(600);await picture('jutt',b)
    await app(b,'chat');await sleep(500);await picture('vestlus',b);await shut(b);await app(a,'crew');await sleep(600);await picture('liikmed',a);await shut(a)
    await a.evaluate(q=>{const o=test.w.others.find(o=>o.id===q);g.p.a=Math.atan2(g.p.x-o.x,g.p.z-o.z)},bid);await sleep(900);await picture('nimi',a)
    await a.bringToFront();await a.keyboard.press('KeyM');await sleep(2500);await picture('kaart',a);await a.keyboard.press('KeyM');await sleep(400)
    await local(a,-1.6,2.2,[0,-3]);await local(b,1.5,1.2,[0,-3]);await sleep(1500)
    say(await a.evaluate(()=>g.G.indoor?.where)==='room'&&await b.evaluate(()=>g.G.indoor?.where)==='room','both are inside');await picture('koos',a)
    if(want('sildid'))await posters([a,b])
    if(want('kast'))await job([a,b],2)
  }
  console.log('said',JSON.stringify(await Promise.all(pages.map(p=>p.evaluate(()=>[...test.crew.said(),...test.crewJob.said()])))))
}catch(e){bad.push(e.message);console.log(e.stack);await picture('viga').catch(()=>{})}finally{
  console.log('page errors:',errors.length?[...new Set(errors)].slice(0,10).join('\n'):'none');console.log(bad.length?'FAILED: '+bad.join(' | '):'all well');await browser.close();process.exitCode=bad.length?1:0
}
