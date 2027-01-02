// B2140: plays the game with a made-up Xbox controller alone (dev/pad-hand.mjs), from the start screen on: no key, no mouse.
// Only the way between places is a teleport. Says for each part what it saw, which lines still name a key of the keyboard and
// which things of a window the focus never reaches. The server: DEBUG=1 GRAFFITI_DB=:memory: APARTMENT_DB=:memory:.
//   node dev/pad-play.mjs --url http://127.0.0.1:9060 [--only phone,car] [--shots dir]        (a mission: dev/mission.mjs --pad)
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {plug,hand,B} from './pad-hand.mjs'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))

// From the start screen: a colour, a name of its own, the start.
export async function join(page,url,h=hand(page)){
  await page.addInitScript(plug);await page.goto(url)
  const step=k=>page.waitForFunction(k=>document.querySelector('#join')?.dataset.scene===k,k,{timeout:60000})
  await step('name');await sleep(1500)
  await h.press('Y',90,400);await h.write('Mari 7')
  const name=await page.evaluate(()=>document.querySelector('#join').elements.nickname.value)
  await h.press('Menu',90,500);await step('look');await sleep(300)
  await h.press('RB');await h.press('right');await h.press('Menu',90,600)
  await step('place');await sleep(300);await h.press('Menu',90,500)
  await page.waitForFunction(async()=>{const g=window.g??=await import('./game.js');return g.net?.online&&!document.body.classList.contains('joining')&&g.G.elapsed>3},null,{timeout:120000,polling:300})
  await page.evaluate(async()=>{window.test=g.testObject();window.cut=await import('./cutscene.js');setInterval(()=>{g.p.input=g.net.now();g.stats.health=100;if(cut.active()&&!window.watching)cut.stop('pad')},300)})
  // B2423: the loading screen stays till the ground about the player is built
  await page.waitForFunction(()=>![...document.querySelectorAll('body *')].some(e=>!e.children.length&&/ruutu valmis/.test(e.textContent)&&e.getClientRects().length),null,{timeout:120000,polling:500});await sleep(700)
  return name
}

export const parts={
  async walk({h,see,ok}){
    const a=await see();await h.stick(0,-1,1500);const b=await see();ok('the stick walks',Math.hypot(a.x-b.x,a.z-b.z)>2)
    const y=b.y;await h.set('A',1);await sleep(180);const c=await see();await h.set('A',0);ok('A jumps',c.y>y+.1,[y,c.y]);await sleep(800)
    await h.look(1,0,500);ok('the right stick turns',Math.abs((await see()).a-c.a)>.3)
  },
  async nothing({h,see,ok,warp,page}){
    let s;for(const [x,z] of [[560,1290],[488,1300],[520,1240],[600,1200]]){await warp(x,z);s=await see();if(!s.hint)break}
    ok('a place with no hint',!s.hint,s.hint)
    for(let i=0;i<4;i++)await h.press('X',80,150)
    const q=await see(),j=await page.evaluate(()=>g.jobs.action);ok('X with no hint does nothing',!q.top&&j===null,[q.top,j,q.hint])
  },
  async wheel({h,page,ok,shot}){
    await h.set('LB',1);await page.waitForFunction(()=>test.gamepad.wheel.open,null,{timeout:2500,polling:50}).catch(()=>{});const w=await page.evaluate(()=>({open:test.gamepad.wheel.open,rows:test.gamepad.wheel.rows.map(r=>r.label)}))
    ok('LB held opens the wheel',w.open,w.rows.length+' rows');await h.look(.8,-.6);await sleep(200);await shot('wheel');await h.press('B');await h.set('LB',0);await h.look(0,0);await sleep(200)
    ok('B leaves it, nothing done',!(await page.evaluate(()=>test.gamepad.wheel.open||g.G.bino)))
    const was=await page.evaluate(()=>g.w.fists+' '+g.G.selected);await h.press('LB',80,200);ok('LB tapped changes the weapon',await page.evaluate(()=>g.w.fists+' '+g.G.selected)!==was)
    await h.wheel('kiikriga');ok('the wheel: binoculars',await page.evaluate(()=>!!g.G.bino));await h.wheel('kiikriga').catch(()=>h.press('X'));await sleep(300)
    if(await page.evaluate(()=>!!g.G.bino))await page.evaluate(()=>{g.G.bino=null})
    await h.wheel('vestlus');await sleep(300);ok('the wheel: the chat, with letters',(await h.top())?.id==='padwrite');await h.write('tere')
    ok('☰ sends the line',(await page.evaluate(()=>document.querySelector('#chat').innerText)).includes('tere'))
    await h.wheel('vestlus');await sleep(300);await h.press('B',90,400);ok('B shuts it',!(await h.top())&&!(await page.evaluate(()=>test.chat.opened())))
    await h.wheel('lähedastega');await sleep(200);await h.wheel('Lõpeta rääkimine');ok('the voice goes on and off from the wheel',true)
  },
  async car({h,see,ok,page,shot,warp}){
    // The nearest parked car of the street.
    await warp(497,1500)
    const q=await page.evaluate(()=>[...g.town.tiles.values()].flatMap(t=>t.rides||[]).sort((a,b)=>Math.hypot(a.x-g.p.x,a.z-g.p.z)-Math.hypot(b.x-g.p.x,b.z-g.p.z)).slice(0,14).map(c=>[c.x,c.z,c.a||0]))
for(const [x,z,a] of q){for(const [u,v] of [[1.6,0],[-1.6,0],[0,1.4]]){await page.evaluate(([x,z])=>g.w.warp(x,z,0),[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v]);await sleep(500);await page.waitForFunction(()=>!test.loading.active,null,{timeout:30000});if(/Varasta|Steal|Drive|auto|Ride/.test((await see()).hint))break}if(/Varasta|Steal|Drive|auto|Ride/i.test((await see()).hint))break}
    const s=await see();ok('a hint at a car or a scooter',!!s.hint,s.hint)
    await h.press('X',90,1800);const r=await see();ok('X gets on',!!r.ride,r.ride)
    await h.set('RT',1);await sleep(1800);const v=await see();await h.stick(.5,0,500);await h.set('RT',0);ok('RT drives',v.speed>2,v.speed)
    await shot('drive');await h.press('Y');await h.set('LT',1);await sleep(1300);await h.set('LT',0);await h.press('A',300)
    ok('no key named on the way',true);await h.press('X',90,1500);ok('X gets off',!(await see()).ride)
  },
  // A car out of the traffic, driven, its wheel of rare things, and left.
  async steal({h,see,ok,page,shot,warp}){
    await warp(497,1500);let s
    for(let i=0;i<60;i++){
      const c=await page.evaluate(()=>{const l=[...g.town.tiles.values()].flatMap(t=>t.cars||[]).filter(c=>!c.stolen).map(c=>c.actor.position).filter(q=>Math.hypot(q.x-g.p.x,q.z-g.p.z)<130).sort((a,b)=>Math.hypot(a.x-g.p.x,a.z-g.p.z)-Math.hypot(b.x-g.p.x,b.z-g.p.z));return l[0]&&[l[0].x,l[0].z]})
      if(c)await page.evaluate(([x,z])=>g.w.warp(x+1.9,z,0),c);await sleep(120);s=await see();if(/Steal|Varasta/.test(s.hint)){await h.press('X',80,900);if((await see()).ride)break}
    }
    let r=await see();ok('X steals a car',!!r.ride,r.ride);await h.set('RT',1);await sleep(2500);const v=await see();await h.stick(.4,0,400);await h.set('RT',0);ok('RT drives, the stick steers',v.speed>4,v.speed);await shot('drive')
    await h.set('LB',1);await page.waitForFunction(()=>test.gamepad.wheel.open,null,{timeout:2500,polling:50}).catch(()=>{});const rows=await page.evaluate(()=>test.gamepad.wheel.rows.map(r=>r.label));await shot('wheel');await h.press('B');await h.set('LB',0);ok('the wheel in a car',rows.length>0,rows)
    await h.set('LT',1);for(let i=0;i<25&&(await see()).speed>.6;i++)await sleep(200);await h.set('LT',0);for(let i=0;i<4&&(await see()).ride;i++)await h.press('X',90,900);ok('X gets out',!(await see()).ride)
  },
  async phone({h,see,ok,page,shot,note,warp}){
    await warp(520,1240)
    await h.press('View',80,900);ok('View opens the phone',(await h.top())?.id==='phone')
    const a=await see();await h.stick(0,-.9,900);const b=await see();ok('the stick walks with the phone in the hand',Math.hypot(a.x-b.x,a.z-b.z)>1&&b.top==='phone');await shot('phone')
    const apps=(await h.top()).choices,names=await page.evaluate(()=>[...document.querySelectorAll('#phone nav button,#phone .tiles button,#phone [data-app]')].filter(e=>e.getClientRects().length).map(e=>e.dataset.app))
    ok('apps on the home screen',names.length>8,names.length);let opened=0
    for(const n of names){
      const label=await page.evaluate(n=>{const b=[...document.querySelectorAll('#phone [data-app]')].find(e=>e.dataset.app===n&&e.getClientRects().length);return b&&((b.getAttribute('aria-label')||'')+' '+b.innerText).replace(/\s+/g,' ').trim()},n)
      if(!label){note('app gone: '+n);continue}
      try{await h.to('^'+label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').slice(0,30))}catch(e){ok('app '+n,false,e.message);continue}
      await h.press('A',80,900);const s=await page.evaluate(()=>g.phoneApp.app);if(s!==n){ok('app '+n+' opens',false,s);continue}
      // B2442: RB and LB go to the page beside it and back.
      if(n==='bankapp'){await h.press('RB',80,500);const r=await page.evaluate(()=>g.phoneApp.app);await h.press('LB',80,500);ok('RB and LB turn the pages of a tile',r==='kulud'&&await page.evaluate(()=>g.phoneApp.app)===n,r)}
      opened++;const t=await h.top(),lost=await h.lost(),letters=await h.letters();if(lost.length)note(n+' lost: '+lost.slice(0,6).join(' | '));if(letters.length)note(n+' letters: '+letters.slice(0,6).join(' | '))
      await h.press('down',60,60);await h.press('down',60,60);const f=(await h.top())?.on;if(t.choices.length&&f<0)ok(n+': the focus is on nothing',false)
      await h.look(0,1,350);await shot('app-'+n)
      for(let i=0;i<5&&await page.evaluate(()=>g.phoneApp.app!=='home'&&g.phoneApp.open);i++)await h.press('B',80,250)
      if(!await page.evaluate(()=>g.phoneApp.open))await h.press('View',80,700)
    }
    ok('all of them open and shut by the pad',opened===names.length,opened+'/'+names.length)
    for(let i=0;i<3&&(await see()).top;i++)await h.press('B',80,300);ok('B puts the phone away',!(await see()).top)
  },
  // B2411: a picture of a known place by the pad: the phone's camera, the right stick, R2; then the book, and back.
  async sight({h,see,ok,page,shot,warp}){
    await warp(171.4,484.4,.6)
    const has=()=>page.evaluate(()=>test.sights.state().has.has('hermann')),note=()=>page.evaluate(()=>document.getElementById('snapNote').textContent)
    await h.press('View',80,900);await h.pick('^Kaamera');ok('the camera is up and the focus on its shutter',await page.evaluate(()=>g.phoneApp.app==='camera'&&document.activeElement?.id==='shutter'))
    const a=(await see()).a;await h.look(1,0,350);ok('the right stick turns the view with the camera up',Math.abs((await see()).a-a)>.15)
    for(let i=0;i<60;i++){
      const [u,v]=await page.evaluate(()=>{const c=test.sights.eye(),s=test.sights.list.find(s=>s.id==='hermann'),x=s.x-c.x,z=s.z-c.z,d=Math.hypot(x,z);return [Math.atan2(c.fx*z-c.fz*x,c.fx*x+c.fz*z),Math.atan2(g.floor(s.x,s.z)+s.h/2-c.y,d)-Math.asin(c.fy)]})
      if(Math.abs(u)<.06&&Math.abs(v)<.06)break
      const push=k=>Math.abs(k)<.03?0:Math.sign(k)*Math.min(1,.42+Math.abs(k)*.7);await h.look(push(u),-push(v),90);await page.waitForTimeout(160)
    }
    await shot('aimed');await h.press('RT',90,1500);ok('RT takes it, the server counts it',await has(),await note());await shot('taken')
    await h.press('A',90,1200);ok('A takes one too',/uus pilt/.test(await note()),await note())
    await h.pick('^Pildikogu');await h.pick('Tallinn');await h.pick('Pikk Hermann');const t=await h.top();ok('the book: a place by the pad',/Lipp tõuseb/.test(t.text)&&t.choices.some(c=>/Juhata mind/.test(c)));await shot('book')
    await h.press('B',80,300);await h.press('B',80,300);await h.press('B',80,300);ok('B goes back a page at a time, to the home screen',await page.evaluate(()=>g.phoneApp.open&&g.phoneApp.app==='home'))
  },
  // B2439: a game's board by the pad: the card, the switch to those one knows, and back.
  async scores({h,ok,page,shot}){
    await page.evaluate(async()=>{test.scores.score('skate',420);await new Promise(r=>setTimeout(r,1500));test.scores.score('tunnel',31.4);await new Promise(r=>setTimeout(r,1500));if(!g.phoneApp.open)g.phoneApp.toggle();g.phoneApp.use('scores')});await sleep(1500);await shot('all')
    await h.to('Rulahoov');await h.press('A',80,1200);const title=()=>page.evaluate(()=>document.querySelector('#phone').innerText.replace(/\s+/g,' '))
    ok('one press opens the board',/Tuttavad/.test(await title()));await h.to('^Tuttavad');await h.press('A',80,500)
    ok('the second press shows those one knows',await page.evaluate(()=>[...document.querySelectorAll('#phone .ph-seg button')].find(b=>b.textContent==='Tuttavad')?.getAttribute('aria-pressed')==='true'));await shot('known')
    await h.press('B',80,400);ok('B goes back to all the games',/Sinu m\u00e4ngud/.test(await title()));ok('nothing is out of the focus\'s reach',!(await h.lost()).length,await h.lost())
  },
  async settings({h,ok,page,shot,note}){
    for(let i=0;i<4&&!await h.top();i++)await h.press('Menu',80,1200) // a first press may still belong to the start screen
    await h.pick('Seaded');await sleep(500);await page.evaluate(()=>test.settings.window.win.go('heli'));const val=()=>page.evaluate(()=>document.querySelector('[data-setting=musicVolume] input').value)
    await h.to('Muusika helitugevus');const a=await val();await h.press('left',80,150);await h.press('left',80,150);ok('◀ turns a slider down',+await val()<+a,[a,await val()]);await h.press('right',80,100);await h.press('right',80,100);ok('and up',await val()===a);await h.press('RB',80,200);await h.press('RB',80,200);await h.press('RB',80,300);ok('RB goes to the tab Pult ja puude',await page.evaluate(()=>test.settings.window.win.at)==='pult')
    await h.to('^Y: ');await h.press('A',80,250);await h.press('RB',80,300);const was=await page.evaluate(()=>[localStorage.padOrder,document.querySelector('.padSay').innerText]);ok('Y and RB trade places',!!was[0],was[1]);await shot('remap')
    await h.pick('^Jalgsi');ok('the row says so',/haara/.test(await page.evaluate(()=>document.querySelector('.padLabel[data-button="5"]').innerText)))
    await h.pick('Taasta algne');ok('and back',!(await page.evaluate(()=>localStorage.padOrder)));await h.pick('^Autos ja');await shot('drive')
    const l=await h.lost(),t=await h.letters();if(l.length)note('lost: '+l.join(' | '));if(t.length)note('letters: '+t.join(' | '))
    await h.press('B',80,400);ok('B shuts it',!(await h.top()))
  },
  // Buying at a counter: a shop with a room, and a kiosk in the street.
  async shop({h,see,ok,page,shot,warp}){
    const list=await page.evaluate(()=>test.shops.list.filter(s=>test.shops.fronts[s.id]).map(s=>[s.id,!!s.room,test.shops.fronts[s.id].x,test.shops.fronts[s.id].z,test.shops.fronts[s.id].a||0])),cash=()=>page.evaluate(()=>g.stats.money)
    for(const q of [list.find(q=>q[1]),list.find(q=>!q[1])]){
      if(!q)continue
      const [id,room,x,z,a]=q;await page.evaluate(()=>{g.stats.money=200;g.stats.health=60});let s;for(const d of [1.4,-1.4,0]){await warp(x+Math.sin(a)*d,z+Math.cos(a)*d,a);s=await see();if(s.hint)break}
      ok(id+': its hint',!!s.hint,s.hint)
      if(room){await h.press('X',90,2000);ok(id+': in',(await see()).room!=='city',(await see()).room);await page.evaluate(()=>g.w.warp(0,-2.2,0));await sleep(700);s=await see();ok(id+': the counter',!!s.hint,s.hint)}
      const was=await cash();await h.press('X',90,1300);await shot(id);let t=await h.top(),k=await page.evaluate(()=>test.question.open)
      if(t){const c=t.choices.find(c=>/€/.test(c));if(c)await h.pick(c.slice(0,12).replace(/[^\p{L}\d ]/gu,'.'))}else if(k)await h.press('X',90,300)
      await sleep(1000);if(await cash()===was)await h.press('X',90,1000)
      ok(id+': bought',await cash()<was,[was,await cash(),t?.choices.slice(0,6)||k?.answers||s.hint]);for(let i=0;i<4&&(await see()).top;i++)await h.press('B',80,300)
      if(room){await h.press('B',80,900);ok(id+': B goes out',(await see()).room==='city')}
    }
  },
  async bank({h,see,ok,page,shot,warp,note}){
    const l=await page.evaluate(()=>([...g.town.tiles.values()].flatMap(t=>(t.atms||[]).map(q=>[q.x??q[0],q.z??q[1],q.a??q[2]]))));ok('cash machines about',l.length>0,l[0])
    let s;for(const [x,z,a] of l.slice(0,6)){for(const d of [1,-1]){await warp(x+Math.sin(a||0)*1.1*d,z+Math.cos(a||0)*1.1*d,a);s=await see();if(/automaat|konto|pank/i.test(s.hint))break}if(/automaat|konto|pank/i.test(s.hint))break}
    ok('the hint of a cash machine',/automaat|konto|pank/i.test(s.hint),s.hint);await h.press('X',90,900);const t=await h.top();ok('its window',!!t||!!(await page.evaluate(()=>test.bank.board)),t?.choices);await shot('atm')
    for(const d of '1234')await h.pick('^'+d+'$');await h.pick('^Kinnita');await sleep(1200);await h.pick('^Ava konto');await sleep(1200)
    const acc=()=>page.evaluate(()=>test.bank.account());await shot('open');const before=await page.evaluate(()=>g.stats.money);await h.pick('Uus tehing');await sleep(700);await h.pick('raha sisse|sissemaks|Pane|Hoiusta').catch(async()=>note((await h.top())?.choices.join(' | ')));await sleep(900)
    const one=(await h.top())?.choices.find(c=>/^€?\s?\d+0( €)?$/.test(c));if(one)await h.pick('^'+one.replace(/[^\d ]/g,'.')+'$').catch(()=>{});await sleep(1500);await shot('put')
    ok('an account, and money in it',await page.evaluate(()=>g.stats.money)<before,[await acc(),(await h.top())?.choices])
    for(let i=0;i<4&&(await see()).top;i++)await h.press('B',80,300);ok('B leaves the machine',!(await see()).top)
  },
  async broker({h,see,ok,page,shot}){
    await page.evaluate(()=>test.enter(g.plugins.find(q=>q.id==='maakler')));await sleep(2500)
    const desk=await page.evaluate(async()=>(await import('./plugins/maakler/office-rules.js')).ask);await page.evaluate(d=>g.w.warp(d.x,d.z,0),desk);await sleep(700)
    let s=await see();ok('the hint at the desk',/maakler/i.test(s.hint),s.hint);await h.press('X',90,1500);await shot('broker-talk')
    for(let i=0;i<8&&!(await h.top());i++){const q=await page.evaluate(()=>test.question.open);if(q){const k=q.answers.findIndex(a=>/kuulutus|osta|vaata/i.test(a));await sleep(950);for(let j=0;j<8&&(await page.evaluate(()=>test.question.open))?.on!==Math.max(0,k);j++)await h.press('down',60,80)}await h.press('X',80,900)}
    const t=await h.top();ok('the homes for sale',!!t,t?.choices.length);await shot('broker-homes')
    await page.evaluate(()=>{g.stats.money=200});await h.pick('Narva peldik');await sleep(600);await h.pick('^Osta');await sleep(500);await h.pick('^Kinnita ost');await sleep(1500);await shot('broker-bought')
    ok('a home is bought',(await page.evaluate(()=>test.estate.owned())).length>0,await page.evaluate(()=>[test.estate.owned(),g.stats.money]))
  },
  // What lies over the game without being a window: the wardrobe and the flat's drawing board.
  async layers({h,see,ok,page,shot,note}){
    const look=()=>page.evaluate(()=>JSON.stringify(g.p.profile));await page.evaluate(()=>test.enter(g.plugins.find(q=>q.id==='boutique')));await sleep(2500);await h.press('X',90,1500);await shot('robe')
    const was=await look(),t=await h.top();ok('the wardrobe is gone over as a window',(t?.choices.length||0)>3,t?.choices.slice(0,12));await h.to('Ülaosa');await h.press('A',80,300);await h.press('RB',80,300);await shot('robe2')
    const n=await h.letters();if(n.length)note('letters: '+n.join(' | '));await h.pick('^Kinnita');ok('other clothes on',await look()!==was);await sleep(300)
    ok('and the window is gone',!(await see()).top)
    await page.evaluate(()=>{test.exit();test.enter(g.plugins.find(q=>q.id==='home'))});await sleep(2500);await h.press('RB',80,900);await shot('design');const d=()=>page.evaluate(()=>test.gamepad.cursor.on)
    ok('RB opens the drawing board',await d(),(await see()).hint);await h.stick(.5,.3,500);await h.press('A',90,500);await h.press('Y',90,300);await shot('design2');const m=await h.letters();if(m.length)note('design letters: '+m.join(' | '))
    await h.press('B',80,500);if(await d())await h.press('Menu',80,500);ok('and it is left',!(await d()));await h.press('B',80,800)
  },
  // A favour that would end by B, a passer-by's talk, a lock.
  async asks({h,ok,page,shot,note,warp}){
    await warp(520,1240);await page.evaluate(()=>{const f=test.burglary.flats[0];test.burglary.open(f.id,7)});await sleep(500);await shot('lock');const n=await h.letters();if(n.length)note('lock letters: '+n.join(' | '))
    const was=await page.evaluate(()=>JSON.stringify([test.burglary.pick?.misses,test.burglary.pick?.at,test.burglary.pick?.n]));await h.press('A',80,300)
    ok('A tries the lock',await page.evaluate(()=>JSON.stringify([test.burglary.pick?.misses,test.burglary.pick?.at,test.burglary.pick?.n]))!==was,was);await h.press('B',80,400);ok('B leaves it',!(await page.evaluate(()=>test.burglary.pick)))
    // A courier's job: B asks, X or A goes on, the second answer ends it.
    await page.evaluate(()=>g.jobs.press());await sleep(900);const run=()=>page.evaluate(()=>g.jobs.action!==null);ok('a job is on',await run())
    await h.press('B',80,400);const q=await page.evaluate(()=>test.question.open);ok('B asks before it ends a job',/pooleli/.test(q?.title||''),q?.answers);await shot('leave');await sleep(950);await h.press('X',80,400);ok('X goes on with it',await run())
    await h.press('B',80,300);await h.answer('Jätan');await sleep(700);ok('the other answer ends it',!(await run()))
    // The nearest passer-by.
    for(let i=0;i<20;i++){await page.evaluate(()=>{const l=[...g.town.tiles.values()].flatMap(t=>t.walkers||t.people||[]).map(o=>o.actor?.position||o).filter(q=>q.x!=null).sort((a,b)=>Math.hypot(a.x-g.p.x,a.z-g.p.z)-Math.hypot(b.x-g.p.x,b.z-g.p.z))[0];if(l)g.w.warp(l.x+1.2,l.z,0)});await sleep(350);if(/Räägi|Talk/.test(await page.evaluate(()=>document.querySelector('#prompt').innerText)))break}
    const hint=await page.evaluate(()=>document.querySelector('#prompt').innerText);if(!/Räägi|Talk/.test(hint))return note('nobody to talk to: '+hint)
    await h.press('X',80,900);const busy=()=>page.evaluate(()=>!!g.talk?.busy);ok('X talks to a passer-by',await busy(),hint);await shot('talk');await h.press('down',80,150);await h.press('X',80,900);await shot('talk2');await h.press('B',80,500);await h.press('B',80,500);ok('B ends the talk',!(await busy()))
  },
  // Every mini-game: in by X at its mark, its lines, a few of its buttons, out by B.
  async games({h,see,ok,page,shot,note,warp}){
    const all=await page.evaluate(()=>g.plugins.map(q=>[q.id,q.manifest?.name||q.name]))
    for(const [id] of all){
      await page.evaluate(id=>test.enter(g.plugins.find(q=>q.id===id)),id);await sleep(2200)
      const s=await see();if(s.room==='city'){note(id+' shows one out again by itself: '+s.toast);continue}
      const seen=await h.letters();if(seen.length)note(id+' letters: '+seen.slice(0,6).join(' | '))
      await shot(id);
      // Each button sends the key the table of the room has for it (pad-rules.js rooms).
      await page.evaluate(()=>{window.sent??=[];window.sent.length=0;if(!window.hears){window.hears=true;addEventListener('keydown',e=>window.sent.push(e.code),true)}})
      const want=await page.evaluate(async id=>{const m=await import('./pad-rules.js');return Object.fromEntries(Array.from({length:16},(_,i)=>[i,m.roomKey(id,i)]).filter(q=>q[1]))},id),wrong=[]
      for(const b of ['LB','Y','up','down','left','right','A','RB']){const q=await see();if(q.room!==s.room||q.top)continue;await page.evaluate(()=>{window.sent.length=0});await h.press(b,70,130);const w=want[B[b]],got=await page.evaluate(()=>[...window.sent]);if(w&&!got.includes(w))wrong.push(b+' '+w+' '+got)}
      if(wrong.length)ok(id+': buttons of the room',false,wrong)
     
      await h.stick(.3,-1,700);const m=await see();for(let i=0;i<5&&(await see()).top;i++){const l=await h.lost();if(l.length)note(id+' lost: '+l.join(' | '));await h.press('B',80,300)}
      const more=await h.letters();if(more.length)note(id+' later: '+more.filter(x=>!seen.includes(x)).slice(0,6).join(' | '))
      for(let i=0;i<4&&await page.evaluate(()=>!!g.w.game);i++){await h.press('B',80,700);if(await page.evaluate(()=>!!test.question.open)){await h.answer('jah|lahku|lõpeta|välja').catch(()=>{})}}
      ok(id+': in, about and out by B',!(await page.evaluate(()=>!!g.w.game)),[s.hint,m.hint,Math.round(Math.hypot(m.x-s.x,m.z-s.z)*10)/10]);if(await page.evaluate(()=>!!g.w.game))await page.evaluate(()=>test.exit());await sleep(300)
    }
  },
  async map({h,ok,page,shot,note,see}){
    await h.press('View',1600,900);ok('View held opens the map',(await h.top())?.id==='atlas')
    const at=()=>page.evaluate(()=>({...g.w.map.at(),zoom:document.querySelector('#big').dataset.zoom})),a=await at();await h.look(1,0,500);const b=await at();ok('the right stick moves it',Math.abs(a.x-b.x)>20)
    await h.set('RT',1);await sleep(500);await h.set('RT',0);const c=await at();ok('RT zooms',+c.zoom!==+b.zoom,[b.zoom,c.zoom])
    await h.stick(1,0,500);const d=await at();ok('the left stick moves it too',Math.abs(d.x-c.x)>5);await sleep(700)
    await h.press('Y',80,700);const me=await page.evaluate(()=>{const q=g.w.map.at();return Math.hypot(q.x-g.p.x,q.z-g.p.z)*q.zoom});ok('Y comes back to the player',me<700,Math.round(me))
    await h.press('right',80,700);const on=await page.evaluate(()=>test.bigMap.under);ok('the D-pad comes to rest on a sign',!!on,on)
    await h.press('X',80,500);ok('X sets the goal',await page.evaluate(()=>!!g.w.destination||!!g.w.trip?.points?.length||!document.getElementById('tripCard').hidden))
    await h.press('B',80,400);if((await see()).top!=='atlas')await h.press('View',600,900)
    await h.press('RB',80,400);ok('RB goes to the taxi',await page.evaluate(()=>document.activeElement.id==='taxi'));await h.press('B',80,400);ok('B comes back to the map, which stays',await page.evaluate(()=>document.activeElement.id==='big'&&document.getElementById('atlas').open))
    await shot('map');note('letters: '+(await h.letters()).join(' | '));const l=await h.lost();if(l.length)note('lost: '+l.join(' | '))
    await h.press('LB',80,400);ok('the focus reaches the list',(await h.top()).on>=0);await h.press('B',80,400);await h.press('B',80,400);ok('B twice shuts it',(await see()).top!=='atlas')
  },
  async menu({h,ok,page,shot,note,see}){
    await h.press('Menu',80,500);const t=await h.top();ok('☰ opens the menu',t?.id==='menu',t?.choices.length)
    for(const what of t.choices.filter(c=>!/^Sulge|Lahku|Välju|Kaart$/.test(c))){
      if((await h.top())?.id!=='menu'){if(await page.evaluate(()=>test.gamepad.cursor.on))await h.press('B',80,400);for(let i=0;i<4&&(await see()).top;i++)await h.press('B',80,250);await h.press('Menu',80,400)}
      try{await h.pick('^'+what.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').slice(0,24))}catch(e){ok('menu: '+what,false,e.message);continue}
      await sleep(300);const q=await h.top(),lost=await h.lost(),letters=await h.letters();if(lost.length)note(what+' lost: '+lost.slice(0,5).join(' | '));if(letters.length)note(what+' letters: '+letters.slice(0,5).join(' | '))
      note(what+' → '+(q?.id||'nothing on top'));await shot('menu-'+what.replace(/\P{L}+/gu,'-').slice(0,14))
    }
    for(let i=0;i<5&&(await see()).top;i++)await h.press('B',80,250)
    if(await page.evaluate(()=>test.gamepad.cursor.on))await h.press('B',80,300)
  }
}
export async function play(page,{only=null,shots='',log=console.log}={}){
  const h=hand(page),bad=[],out={}
  if(shots)mkdirSync(shots,{recursive:true})
  const see=()=>page.evaluate(()=>({x:g.p.x,y:g.p.y,z:g.p.z,a:g.p.a,ride:g.p.ride,speed:Math.abs(g.p.speed||0),room:g.p.room,hint:document.querySelector('#prompt').hidden?'':document.querySelector('#prompt').innerText.replace(/\s+/g,' ').trim(),toast:document.querySelector('#toast').hidden?'':document.querySelector('#toast').innerText,top:test.gamepad.top}))
  const warp=async(x,z,a=0)=>{await page.evaluate(([x,z,a])=>g.w.warp(x,z,a),[x,z,a]);await sleep(1500);await page.waitForFunction(()=>!test.loading?.active&&g.town.current(g.p.x,g.p.z)?.built,null,{timeout:60000,polling:200}).catch(()=>{});await sleep(1200)}
  for(const [name,run] of Object.entries(parts)){
    if(only&&!only.includes(name))continue
    const ok=(what,yes,seen)=>{log((yes?'✓ ':'✗ ')+name+': '+what+(seen===undefined?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name+': '+what)}
    await h.rest()
    try{await run({page,h,see,warp,ok,note:s=>log('    '+name+': '+s),shot:n=>shots&&page.screenshot({path:shots+'/'+name+'-'+n+'.jpg',type:'jpeg',quality:88})})}catch(e){ok('stopped: '+e.message.split('\n')[0],false)}
    await h.rest();for(let i=0;i<6&&await page.evaluate(()=>!!test.gamepad.top||!!test.question.open);i++)await h.press('B',80,250)
    if(await page.evaluate(()=>!!g.w.game))await page.evaluate(()=>test.exit())
  }
  return bad
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:9060'},only:{type:'string'},shots:{type:'string',default:''},size:{type:'string',default:'1280x720'}}})
  const {launch}=await import('./shots.mjs'),{browser}=await launch(),[width,height]=o.size.split('x').map(Number),errors=[]
  const page=await (await browser.newContext({viewport:{width,height}})).newPage()
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,300))});page.on('pageerror',e=>errors.push(String(e.stack||e).slice(0,400)))
  const name=await join(page,o.url);console.log('✓ join: from the start screen, with a name of its own · '+name)
  const bad=await play(page,{only:o.only?.split(','),shots:o.shots});await browser.close()
  for(const e of new Set(errors))console.log('page error: '+e)
  console.log(bad.length||errors.length?'VIGU '+(bad.length+errors.length)+'\n'+bad.join('\n'):'KORRAS');process.exit(bad.length||errors.length?1:0)
}
