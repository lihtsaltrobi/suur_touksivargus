// B2234: the casino's VIP floor played in the page: to the lift as nobody, as a VIP, the ride, every table, the bar, the friend one brings, back up; the same with a
// finger on a phone and with a controller alone. Who the players are the server is told in its own file, for 25 000 chips are weeks of play:
//   node dev/casino-vip-check.mjs --url http://127.0.0.1:8671 --db .debug/g.sqlite [--part look,play,voices,two,phone,pad,stall,pocket] [--shots dir] [--renderer own|webgpu|webgl]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import {route} from '../public/plugins/kasiino/folk-rules.js'
import {L,M,V,sea,vipCar} from '../public/plugins/kasiino/plan.js'
import {places} from '../public/plugins/kasiino/places.js'
import {spot,entrance} from '../public/plugins/kasiino/front-rules.js'
import {limits} from '../public/casino-rules.js'
import {voiced} from '../public/plugins/kasiino/lines.js'
import {voiceId} from '../public/voice-rules.js'

const {values:o}=parseArgs({options:{url:{type:'string'},db:{type:'string'},part:{type:'string',default:'play,two,phone,pad'},shots:{type:'string'},renderer:{type:'string',default:'own'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch({webgpu:o.renderer!=='webgl'}),bad=[],t0=Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),db=new DatabaseSync(o.db);db.exec('PRAGMA busy_timeout=4000')
const say=(part,yes,text,more='')=>{console.log(((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s '+(yes?'ok   ':'BAD  ')+part+': '+text+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(text)}
const until=(page,f,arg,ms=9000)=>page.waitForFunction(f,arg,{timeout:ms,polling:50}).then(()=>true,()=>false)
const known=new Set(db.prepare('SELECT who FROM casino_accounts').all().map(r=>r.who))
async function join(name,size=[1280,720],init){
  const small=size[0]<900||size[1]<500,{page,errors,logs}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},o.url,{size,season:'summer',time:'20:20',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer,...init&&{init}},name)
  page.errors=errors;page.logs=logs;page.setDefaultTimeout(12000)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.earning=(await import('./earn.js')).earn;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'');page.offers=(re,ms=2500)=>until(page,s=>new RegExp(s).test(document.querySelector('#prompt')?.textContent||''),re.source,ms)
  page.text=()=>page.evaluate(()=>document.body.innerText);page.at=()=>page.evaluate(()=>({x:g.p.x,y:g.p.y,z:g.p.z}));page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})
  page.inside=async()=>{const q=spot(entrance,0,3);await page.evaluate(q=>{debug.teleport(q.x,q.z)},q);await until(page,()=>debug.ready()&&!debug.landing&&!test.loading.active,null,120000);await page.evaluate(q=>{debug.teleport(q.x,q.z)},q);await sleep(300);await until(page,()=>!debug.landing&&!test.loading.active,null,60000);await until(page,()=>/Kuldne Tamm/.test(document.querySelector('#prompt')?.textContent||''),null,9000)
    await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press('KeyE');return until(page,()=>g.w.game?.id==='kasiino'&&test.casino.done,null,60000)}
  page.walk=async(line,near=.35,ms=26000)=>{
    await page.evaluate(([line,near])=>{let i=0;clearInterval(window.walker);window.walked=false;window.walker=setInterval(()=>{const q=line[i];if(!q||!g.w.game)return;if(Math.hypot(g.p.x-q.x,g.p.z-q.z)<(i<line.length-1?.14:near)){i++;if(i>=line.length){window.walked=true;return}}const t=line[i];g.p.a=Math.atan2(g.p.x-t.x,g.p.z-t.z)},30)},[line,near])
    await page.keyboard.down('KeyW');const ok=await until(page,()=>window.walked,null,ms);await page.keyboard.up('KeyW');await page.evaluate(()=>clearInterval(window.walker));return ok
  }
  page.to=async(x,z,up=false,near)=>{const m=await page.at(),line=route({x:m.x,z:m.z,up:m.y>3.8},{x,z,up},.36);return !!line&&page.walk(line.slice(1).map(q=>({x:q.x,z:q.z})),near)}
  page.look=(x,z,pitch)=>page.evaluate(([x,z,k])=>{g.p.a=Math.atan2(g.p.x-x,g.p.z-z);if(k!==null)g.G.pitch=k},[x,z,pitch??null])
  page.put=(x,z,y=.09)=>page.evaluate(([x,z,y])=>{g.w.warp(x,z,0);g.p.y=y},[x,z,y])
  page.shut=async()=>{await page.keyboard.press('Escape');await until(page,()=>!document.body.classList.contains('asking'),null,3000)}
  page.dive=()=>until(page,()=>test.vipLift.car.at===0&&test.vipLift.car.open===1&&test.casino.rooms.deep,null,60000)
  return page
}
// The newest player's account is the one that has just come in; staked: as if in finished rounds.
async function rich(page,staked){
  await until(page,()=>test.casino.till.known,null,9000);let who;for(let i=0;i<20&&!who;i++){who=db.prepare('SELECT who FROM casino_accounts').all().map(r=>r.who).find(w=>!known.has(w));if(!who)await sleep(200)}
  known.add(who);if(staked)db.prepare('UPDATE casino_accounts SET staked=? WHERE who=?').run(staked,who);return who
}
const money=page=>page.evaluate(()=>{for(let i=0;i<8;i++)setTimeout(()=>earning(g.stats,300,'game'),i*150)}).then(()=>sleep(1500))
const buy=(page,n)=>page.evaluate(async n=>{const {request}=await import('./plugins/kasiino/till.js');return request({buy:n,from:'cash'})},n)
const door={x:L.vip.x,z:-L.Z+.9}
// Into the car on foot and down. Upstairs before the doors already.
async function ride(page,T,shot){
  await page.look(L.vip.x,-L.Z-2);if(!/Astu/.test(await page.prompt()))await page.keyboard.press('KeyE');T(await until(page,()=>test.vipLift.car.at===1&&test.vipLift.car.open===1,null,16000),'the lift comes',await page.evaluate(()=>test.vipLift.car));if(shot)await page.shot(shot+'-uks-lahti')
  T(await page.walk([{x:vipCar[1].x,z:vipCar[1].z}],.35,6000),'in',await page.at());await page.look(vipCar[1].x,vipCar[1].z-4,.05);await sleep(500);if(shot)await page.shot(shot+'-liftis')
  T(await page.offers(/Alla Süvamerre/),'E goes down',await page.prompt());await page.keyboard.press('KeyE');if(shot)for(const [i,ms] of [1700,1000,1100,1200].entries()){await sleep(ms);await page.shot(shot+'-soit-'+(i+1))}
  T(await page.dive(),'the doors open at the bottom of the sea',await page.evaluate(()=>({...test.vipLift.car,deep:test.casino.rooms.deep})));T((await page.at()).z<-60&&(await page.at()).y<.3,'below',await page.at())
}
const parts={
  // Pictures only: the lift and the floor from many places.
  async look(page){
    const T=(y,t,m)=>say('look',y,t,m);T(await page.inside(),'inside');await rich(page,limits.vip.from);await money(page);T((await buy(page,500)).ok,'chips');T(await until(page,()=>test.casino.till.vip==='vip',null,5000),'a VIP')
    await page.put(L.vip.x-1,-L.Z+4.4,L.deck+.09);await page.look(L.vip.x,-L.Z,.12);await sleep(1500);await page.shot('01-saali-lift');await page.put(door.x,door.z+.5,L.deck+.09);await sleep(300);await ride(page,T,'02')
    await page.look(M.x,M.z,.02);await sleep(900);await page.shot('03-liftist-saali')
    const eyes=[['04-saal',0,-109,0,-98,.04],['05-baar',-3.5,-105.6,1,-98,.02],['06-lava',2.5,-95.4,0,-90,.02],['07-nurk',10.6,-109.6,-2,-97,.06],['08-teine-nurk',-10.4,-90.2,3,-102,.06],['09-lagi',0,-107,0,-100,-.5]]
    for(const [n,x,z,tx,tz,k] of eyes){await page.put(x,z);await page.look(tx,tz,k);await sleep(700);await page.shot(n)}
    for(const [i,q] of places.filter(q=>q.vip).entries()){const s=q.seats[1]||q.seats[0];await page.put(s.x+Math.sin(s.a)*1.7+.5,s.z+Math.cos(s.a)*1.7);await page.look(q.x,q.z,.1);await sleep(600);await page.shot('1'+i+'-laud-'+q.id)}
    console.log(JSON.stringify(await page.evaluate(()=>({draws:window.__shot.info,stats:test.casino.rooms.stats}))));for(const [t,n] of page.logs)console.log('  log ×'+n,t.slice(0,300))
  },
  // A ride on a page that stands still for seconds, and on one whose shared clock is put right by seconds: one stays in the car and comes out where it is.
  async stall(page){
    const T=(y,t,m)=>say('stall',y,t,m);T(await page.inside(),'inside');await rich(page,limits.vip.from+4e3);await money(page);await buy(page,10);T(await until(page,()=>test.casino.till.vip==='vip',null,5000),'a VIP')
    const car=i=>page.evaluate(([x,z])=>Math.hypot(g.p.x-x,g.p.z-z)<1.1&&{at:test.vipLift.car.at,x:g.p.x,z:g.p.z},[vipCar[i].x,vipCar[i].z])
    for(const how of ['stands still','clock back']){
      await page.put(door.x-.6,door.z+.8,L.deck+.09);await sleep(900);await page.look(L.vip.x,-L.Z-2);if(!/Astu/.test(await page.prompt()))await page.keyboard.press('KeyE')
      T(await until(page,()=>test.vipLift.car.at===1&&test.vipLift.car.open===1,null,16000),'the lift comes');T(await page.walk([{x:vipCar[1].x,z:vipCar[1].z}],.35,6000),'in');await page.offers(/Alla Süvamerre/);await page.keyboard.press('KeyE');await until(page,()=>test.vipLift.car.moving,null,5000)
      if(how==='stands still')await page.evaluate(()=>{const t=Date.now();while(Date.now()-t<8500);})
      else{await until(page,()=>g.p.z<-60,null,9000);await page.evaluate(async()=>{const l=(await import('./lift.js')).lift('kasiino-vip'),s=l.state;l.set({...s,start:g.net.now()-300});await new Promise(r=>setTimeout(r,250));l.set(s)})}
      T(await page.dive(),how+': the doors open below',await page.evaluate(()=>test.vipLift.car));const c=await car(0);T(c?.at===0,how+': in the car still',await page.at())
      await sleep(6500);T(await page.evaluate(()=>test.vipLift.car.at===0&&test.vipLift.car.open===1),how+': the doors wait for who is inside',[await page.at(),await page.evaluate(()=>({...test.vipLift.car,now:g.net.now(),online:g.net.online}))])
    }
  },
  // The pocket between a table and its first chair, where one lands by walking on at a slant: every way out of it but the two solid ones is open.
  // And the mark in the list of the rich.
  async pocket(page){
    const T=(y,t,m)=>say('pocket',y,t,m);T(await page.inside(),'inside');await rich(page,limits.vip.from+4e3);await money(page);await buy(page,10);T(await until(page,()=>test.casino.till.vip==='vip',null,5000),'a VIP');await page.put(door.x-.6,door.z+.8,L.deck+.09);await sleep(900);await ride(page,T)
    const p=[-5.991834,-103.78418],out=[]
    for(let i=0;i<8;i++){const a=i*Math.PI/4;await page.put(...p);await page.evaluate(a=>{g.p.a=a},a);await sleep(150);await page.keyboard.down('KeyW');await sleep(900);await page.keyboard.up('KeyW');const m=await page.at();out.push(+Math.hypot(m.x-p[0],m.z-p[1]).toFixed(2))}
    T((await page.at()).z<-90&&out.filter(d=>d>.8&&d<8).length>=3,'one walks out of it',out)
    await page.put(...p);T(await page.to(-6.22,-95.53,false,.6),'and on to the other table',await page.at())
    await page.evaluate(async()=>{(await import('./rich-list.js')).openRich()});await sleep(2500);T(/kasiino VIP/i.test(await page.text()),'the mark in the list of the rich',(await page.text()).slice(0,300));await page.shot('60-rikaste-tabel')
  },
  async play(page){
    const T=(y,t,m)=>say('play',y,t,m);T(await page.inside(),'inside');const who=await rich(page,limits.vip.from-3000);await money(page);T((await buy(page,600)).ok,'chips')
    T(await page.to(door.x-.2,door.z+.6,true,.5),'up to the golden lift',await page.at());T(await page.offers(/Süvameri · puudu 3000 €/),'it says how much is missing',await page.prompt());await page.keyboard.press('KeyE');await sleep(700);T(/puudu veel 3 000 €/.test(await page.text()),'the porter counts');await page.shot('20-portjee-puudu');await page.shut()
    const v=await page.at();await page.look(L.vip.x,-L.Z-3);await page.keyboard.down('KeyW');await sleep(900);await page.keyboard.up('KeyW');T((await page.at()).z>-L.Z,'the shut doors hold',[v,await page.at()])
    // A page that lies: it says it stands below, sits down there, calls the lift, brings a friend.
    const lie=await page.evaluate(async([x,z])=>{const {request}=await import('./plugins/kasiino/till.js');g.w.warp(x,z,0);g.net.update();const sit=await request({sit:'rulett-3'}),friend=await request({friend:g.net.id});return {sit:[sit.ok,sit.why],friend:[friend.ok,friend.why]}},[0,-109]);await sleep(1200)
    T(!lie.sit[0]&&!lie.friend[0]&&(await page.at()).z>-20,'a page that lies stands before the lift again',[lie,await page.at()]);T(!(await page.evaluate(()=>test.casino.rooms.dived)),'and has not even made the floor')
    db.prepare('UPDATE casino_accounts SET staked=? WHERE who=?').run(limits.vip.from,who);await buy(page,10);T(await until(page,()=>test.casino.till.vip==='vip',null,5000)&&await until(page,()=>/Süvameri on sulle avatud/.test(document.body.innerText),null,5000),'the last chip: it is open now');await page.put(door.x-.6,door.z+.8,L.deck+.09);await sleep(400);await ride(page,T)
    T(await page.to(0,-108,false,.5),'out of the car',await page.at());T(await until(page,()=>/Tere tulemast Süvamerre/.test(document.body.innerText),null,6000),'greeted');await page.shot('21-all')
    // Every table: to a chair on foot, down, a bet, up again.
    for(const q of places.filter(q=>q.vip)){
      const free=await page.evaluate(async id=>{const q=test.casino.places.find(q=>q.id===id),l=test.casino.below.list;return q.seats.findIndex(s=>!l.some(f=>Math.hypot(f.x-s.x,f.z-s.z)<.9))},q.id),s=q.seats[free]
      T(await page.to(s.x+Math.sin(s.a)*.75,s.z+Math.cos(s.a)*.75,false,.6),'to '+q.id,[free,await page.at()]);await page.look(s.x,s.z);T(await page.offers(/Istu/),'a chair at '+q.id,await page.prompt());await page.keyboard.press('KeyE');T(await until(page,id=>test.casino.till.tables.get(id)?.mine>=0,q.id,5000),'sits at '+q.id)
      await sleep(1300);const n=await page.evaluate(()=>test.casino.till.n)
      if(q.kind==='automaat'){await page.keyboard.press('KeyE');T(await until(page,n=>test.casino.till.n!==n,n,6000),'a spin')}
      else if(q.kind!=='pokker'){await page.keyboard.press('Digit1');await sleep(300);if(q.kind==='rulett'){await page.keyboard.press('ArrowUp');await sleep(200);await page.keyboard.press('KeyE')}T(await until(page,n=>test.casino.till.n===n-25,n,5000),'25 € lie at '+q.id,[n,await page.evaluate(()=>test.casino.till.n)])}
      await sleep(900);await page.shot('22-istub-'+q.id);if(q.kind==='rulett'||q.kind==='blackjack')await page.keyboard.press('KeyQ');await sleep(500);if(q.kind==='automaat')await sleep(6000)
      await page.keyboard.press('KeyX');T(await until(page,id=>!(test.casino.till.tables.get(id)?.mine>=0),q.id,9000),'up from '+q.id);await sleep(400)
    }
    const b=sea.stools[7];T(await page.to(M.x+(b.x-M.x)*1.12,M.z+(b.z-M.z)*1.12,false,.6),'to the bar',await page.at());await page.look(M.x,M.z);T(await page.offers(/Osta juua/),'the bar sells',await page.prompt());await page.keyboard.press('KeyE');await sleep(600);await page.shot('23-baar');await page.shut()
    T(await page.to(0,-109.6,false,.4),'back to the lift',await page.at());if(!/Astu/.test(await page.prompt()))await page.keyboard.press('KeyE');T(await page.dive(),'it stands open');T(await page.walk([{x:vipCar[0].x,z:vipCar[0].z}],.35,6000),'in');T(await page.offers(/Üles saali/),'E goes up',await page.prompt());await page.keyboard.press('KeyE');T(await until(page,()=>test.vipLift.car.at===1&&test.vipLift.car.open===1&&g.p.y>4,null,20000),'up in the hall',await page.at());await page.look(vipCar[1].x,0);await sleep(400);await page.shot('24-ules')
  },
  // B2365: the porter and the hostess are heard, from where they stand, and never both at once. Each clip that begins: whose voice, when, from how far.
  async voices(page){
    const T=(y,t,m)=>say('voices',y,t,m),mine=new Map(voiced.filter(q=>q.who==='portjee'||q.who==='teener').map(q=>[voiceId(q.text),q]))
    await page.evaluate(()=>{window.L_={heard:[],both:0,on:new Set()};setInterval(()=>{const now=(test.clips.playing()||[]);for(const k of now)if(!L_.on.has(k))L_.heard.push(k);L_.on=new Set(now);L_.most=Math.max(L_.most||0,now.length)},30)})
    const hears=async(who,n,what,ms=7000)=>{let got=[];for(const end=Date.now()+ms;Date.now()<end;await sleep(100)){got=(await page.evaluate(()=>L_.heard)).flatMap(k=>k.split(',')).map(k=>mine.get(k)).filter(q=>q?.who===who);if(got.length>=n)break}
      T(got.length>=n,what+': '+got.map(q=>q.text).join(' | '),await page.evaluate(()=>[L_.heard,test.clips.stats()]));await page.evaluate(()=>{L_.heard=[]});return got}
    const quiet=()=>until(page,()=>!test.clips.playing().length,null,16000),spoken=()=>page.evaluate(()=>[...document.querySelectorAll('#askSays p,#askMenu p')].map(e=>e.textContent).join(' '))
    T(await page.inside(),'inside');const who=await rich(page,1200);await page.put(door.x-.6,door.z+1,L.deck+.09);await page.look(L.vip.x-1.75,-L.Z+.7,.02);await sleep(1800)
    for(const n of [1,2]){await page.keyboard.press('KeyE');const got=await hears('portjee',1,'who may not go down yet, '+n);const t=await spoken();T(got.every(q=>t.includes(q.text))&&/puudu veel/.test(t),'text and voice are the same',t);await page.shot('70-portjee-'+n);await page.shut();await sleep(600)}
    await quiet();await page.put(0,12,.09);db.prepare('UPDATE casino_accounts SET staked=? WHERE who=?').run(limits.vip.from,who);await money(page);await buy(page,10);T(await until(page,()=>test.casino.till.vip==='vip',null,5000),'a VIP')
    await page.put(door.x+.3,door.z+2,L.deck+.09);await page.look(L.vip.x-1.75,-L.Z+.7,.02);await hears('portjee',1,'greeted at the lift');await page.shot('71-tere');await quiet()
    await page.put(door.x-.9,door.z+.7,L.deck+.09);await page.look(L.vip.x-1.75,-L.Z+.7,.02);await sleep(500);await page.keyboard.press('KeyE');await hears('portjee',2,'about the lift and the friend',16000);await quiet();await page.shot('72-jutt')
    await page.evaluate(()=>{[...document.querySelectorAll('#choose button')].find(b=>/Kutsu/.test(b.textContent))?.click()});await hears('portjee',1,'nobody else is here');await page.shut();await quiet()
    // Off at once: whatever the porter still says is cut by the hostess. The lift is as quick as it goes.
    await page.put(door.x-.6,door.z+.8,L.deck+.09);await sleep(900);await ride(page,T);await page.walk([{x:0,z:-108}],.5,6000);await hears('teener',1,'greeted below');await page.shot('73-perenaine')
    await quiet();const at=await page.evaluate(()=>{const f=test.casino.below.list.find(f=>f.q.role==='teener');return {x:f.x,z:f.z}}),b=await page.evaluate(()=>({x:g.p.x,z:g.p.z})),d=Math.hypot(b.x-at.x,b.z-at.z)||1;await page.put(at.x+(b.x-at.x)/d*1.4,at.z+(b.z-at.z)/d*1.4);await page.look(at.x,at.z,.02);await sleep(700)
    for(const n of [1,2,3]){T(await page.offers(/perenaine/),'she may be spoken to',await page.prompt());await page.keyboard.press('KeyE');const got=await hears('teener',1,'talk '+n),t=await spoken();T(got.every(q=>t.includes(q.text)),'text and voice are the same',t);if(n===1)await page.shot('74-perenaine-jutt');await quiet();await page.shut();await sleep(300)}
    // Both asked in one moment: one is heard, the later.
    const both=await page.evaluate(async()=>{const {speak}=await import('./voice-rules.js'),{vip}=await import('./plugins/kasiino/lines.js');const a=test.casino.folk.list.find(f=>f.q.role==='portjee').o,b=test.casino.below.list.find(f=>f.q.role==='teener').o,at=b.getWorldPosition(b.position.clone());const near={isObject3D:true,userData:a.userData,parent:null,getWorldPosition:v=>v.copy(at)};speak(vip.bring,near);await new Promise(r=>setTimeout(r,900));const one=test.clips.playing();speak(vip.sea,b);let most=0;for(let i=0;i<15;i++){await new Promise(r=>setTimeout(r,80));most=Math.max(most,test.clips.playing().length)}return {one,most,last:test.clips.playing()}})
    T(both.one.length===1&&both.most===1&&both.last[0]!==both.one[0],'the one cuts the other',both)
    // The sound switched off: words, no clip.
    await quiet();await page.evaluate(()=>{L_.heard=[]});await page.evaluate(async()=>{const s=await import('./sound.js');window.was_=s.audio();s.toggle()});const off=await page.evaluate(async()=>(await import('./sound.js')).audio());await page.evaluate(()=>test.casino.say('teener',test.casino.below.list.find(f=>f.q.role==='teener').o));await sleep(1500);T(!off&&!(await page.evaluate(()=>L_.heard.length)),'silent when the sound is off',[!!off])
  },
  // The friend: two pages, one lift, one table.
  async two(a){
    const T=(y,t,m)=>say('two',y,t,m),b=await join('Bert');T((await Promise.all([a.inside(),b.inside()])).every(Boolean),'both inside')
    // Which account is whose: the names of the two pages are the same for the file, so by what the first one buys.
    await sleep(500);const fresh=db.prepare('SELECT who,chips FROM casino_accounts').all().filter(r=>!known.has(r.who)).map(r=>r.who);let host=null;await money(a);await buy(a,200);for(const r of db.prepare('SELECT who,chips FROM casino_accounts').all())if(r.chips===200&&(fresh.includes(r.who)))host=r.who
    if(host)db.prepare('UPDATE casino_accounts SET staked=? WHERE who=?').run(limits.vip.from,host);await buy(a,10);T(await until(a,()=>test.casino.till.vip==='vip',null,5000),'one is a VIP');for(const [p,x] of [[a,-.5],[b,.5]])await p.put(door.x+x,door.z+.6,L.deck+.09);await sleep(500);T(/puudu/.test(await b.prompt()),'the other is not',await b.prompt())
    await a.evaluate(async id=>{const {request}=await import('./plugins/kasiino/till.js');return request({friend:id})},await b.evaluate(()=>g.net.id));for(const r of fresh)known.add(r);T(await until(b,()=>test.casino.till.vip==='friend',null,5000),'invited');T(await b.offers(/oota kutsujat/),'waits for the VIP',await b.prompt());await b.shot('30-kaaslane')
    await a.keyboard.press('KeyE');T(await until(a,()=>test.vipLift.car.at===1&&test.vipLift.car.open===1,null,16000),'the lift comes');T(await a.walk([{x:vipCar[1].x-.4,z:vipCar[1].z}],.3,6000),'the VIP in');await sleep(500);T(await b.walk([{x:vipCar[1].x+.3,z:vipCar[1].z}],.3,6000),'the friend in',await b.at());await b.look(vipCar[1].x-.4,vipCar[1].z-1)
    await a.keyboard.press('KeyE');await sleep(3300);await b.shot('31-kahekesi-liftis');T(await b.evaluate(()=>{const o=g.w.others[0],a=o&&g.G.actors.get(o.id);return !!a&&Math.hypot(a.position.x-g.p.x,a.position.z-g.p.z)<2.2}),'seen beside in the car')
    T((await Promise.all([a.dive(),b.dive()])).every(Boolean),'both below',[await a.at(),await b.at()]);const q=places.find(q=>q.id==='rulett-3');await a.put(q.seats[1].x+1,q.seats[1].z);await b.put(q.seats[3].x+.9,q.seats[3].z+.3);await b.look(q.x,q.z);await sleep(900)
    const sit=(p,seat)=>p.evaluate(async seat=>{const {request}=await import('./plugins/kasiino/till.js');const r=await request({sit:'rulett-3',seat});return [r.ok,r.why]},seat);T((await sit(b,3)).join()==='false,watch','the friend may not sit',await sit(b,3));T((await sit(a,1))[0],'the VIP sits');await sleep(1400);await a.keyboard.press('Digit1');await a.keyboard.press('ArrowUp');await sleep(200);await a.keyboard.press('KeyE')
    T(await until(b,()=>test.casino.till.tables.get('rulett-3')?.g.bets.some(b=>b.n===25),null,6000),'the friend sees the bet');await sleep(500);await b.shot('32-kaaslane-vaatab');T(!b.errors.length,'no error at the friend',b.errors.slice(0,3))
    await a.keyboard.press('KeyX');await sleep(900);await a.put(door.x-3,door.z+3,L.deck+.09);console.log('      the VIP has gone up, the friend has '+limits.vip.stay/1000+' s');T(await until(b,()=>g.p.z>-20,null,limits.vip.stay+9000),'the friend is brought up after them',await b.at());await b.close()
  },
  async phone(page){
    const T=(y,t,m)=>say('phone',y,t,m),tap=()=>page.locator('#pad .act').first().tap();T(await page.inside(),'inside');await rich(page,limits.vip.from);await money(page);await buy(page,300);T(await until(page,()=>test.casino.till.vip==='vip',null,5000),'a VIP');await page.put(door.x,door.z+.9,L.deck+.09);await page.look(L.vip.x,-L.Z-2,.1);await sleep(700);await page.shot('40-telefon-lift')
    if(!/Astu/.test(await page.prompt()))await tap();T(await until(page,()=>test.vipLift.car.at===1&&test.vipLift.car.open===1,null,16000),'called with a finger');const cdp=await page.context().newCDPSession(page),thumb=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints}),{height}=page.viewportSize(),q={x:80,y:height-85}
    const forward=async(f,ms)=>{await thumb('touchStart',q);for(let i=1;i<6;i++)await thumb('touchMove',{x:q.x,y:q.y-i*10});const ok=await until(page,f,null,ms);await thumb('touchEnd');return ok};T(await forward(()=>test.vipLift.riding&&g.p.z<-15.2,6000),'in with the thumb',await page.at());await sleep(500);await page.shot('41-telefon-liftis');await tap();await sleep(3400);await page.shot('42-telefon-soit')
    T(await page.dive(),'below',await page.evaluate(()=>test.vipLift.car));await page.look(M.x,M.z,.03);await sleep(700);await page.shot('43-telefon-meri');const s=await page.evaluate(()=>({...test.casino.rooms.stats.parts,people:test.casino.below.list.length}));T(s.people<=11,'fewer people',s);console.log('      '+JSON.stringify(s))
    await page.put(2.5,-107);await page.look(-2,-97,.05);await sleep(700);await page.shot('44-telefon-saal');const p=places.find(q=>q.id==='rulett-3'),c=p.seats[1];await page.put(c.x+Math.sin(c.a)*.8,c.z+Math.cos(c.a)*.8);T(await page.offers(/Istu/),'a chair',await page.prompt());await tap();T(await until(page,()=>test.casino.till.tables.get('rulett-3')?.mine>=0,null,5000),'sits by a tap');await sleep(1500);await page.shot('45-telefon-rulett')
    await page.locator('[data-do=leave]').tap();T(await until(page,()=>!(test.casino.till.tables.get('rulett-3')?.mine>=0),null,6000),'stands up by a tap')
  },
  async pad(page){
    const T=(y,t,m)=>say('pad',y,t,m),q=hand(page);T(await page.inside(),'inside');await rich(page,limits.vip.from);await money(page);await buy(page,300);T(await until(page,()=>test.casino.till.vip==='vip',null,5000),'a VIP');await page.put(door.x,door.z+.9,L.deck+.09);await page.look(L.vip.x,-L.Z-2,.1);await sleep(700)
    if(!/Astu/.test(await page.prompt()))await q.press('X',90,300);T(await until(page,()=>test.vipLift.car.at===1&&test.vipLift.car.open===1,null,16000),'called with X',await page.prompt());await page.walk([{x:vipCar[1].x,z:vipCar[1].z}],.35,6000);await sleep(300);await q.press('X',90,300);T(await page.dive(),'below by a button',await page.evaluate(()=>test.vipLift.car))
    const p=places.find(q=>q.id==='blackjack-5'),c=p.seats[2];await page.put(c.x+Math.sin(c.a)*.8,c.z+Math.cos(c.a)*.8);T(await page.offers(/Istu/),'a chair',await page.prompt());await q.press('X',90,300);T(await until(page,()=>test.casino.till.tables.get('blackjack-5')?.mine>=0,null,5000),'sits by a button');await sleep(1500);await page.shot('50-pult-blackjack')
  }
}
const names=o.part.split(',')
for(const n of names){
  const page=n==='phone'?await join('Telefon',[390,844]):n==='pad'?await join('Pult',[1280,720],plug):await join('Mari')
  try{await parts[n](page);say(n,!page.errors.length,'no error in the page',page.errors.slice(0,3))}catch(e){say(n,false,'ran to the end',e.message.slice(0,300));await page.shot('viga-'+n).catch(()=>{})}
  await page.close()
}
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();db.close();process.exit(bad.length?1:0)
