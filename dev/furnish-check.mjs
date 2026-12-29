// B2068: furnishing a home from inside, played in the page: with the keyboard and mouse look, with a controller alone (pad-hand.mjs),
// with fingers on a phone, with a guest who sees the changes, and how fast a full big home is.
//   node dev/furnish-check.mjs --url http://127.0.0.1:8700 [--only keys,money,pad,phone,guest,speed] [--shots dir]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {catalog,limitOf,canPlace,snap,snapFine,facesOf,hang,fresh,lift,wire} from '../public/plugins/home/layout.js'
import {listings,roomOf} from '../public/plugins/maakler/rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8700'},only:{type:'string',default:'keys,money,pad,phone,guest,speed'},shots:{type:'string'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],{browser}=await launch()
const ok=(part,what,yes,more='')=>{if(!yes)bad.push(part+': '+what+' '+(typeof more==='string'?more:JSON.stringify(more)))}
const join=async(name,size=[1100,700],init)=>{
  const {page,errors}=await open(size[0]<900?{newPage:async a=>(await browser.newContext({...a,hasTouch:true,isMobile:true})).newPage()}:browser,o.url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,init,renderer:'webgl'},name)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.home=await import('./plugins/home/index.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:60000})
  page.see=()=>page.evaluate(()=>{const f=home.furnishing(),d=document.querySelector('dialog[open]');return {...f,layout:JSON.parse(JSON.stringify(f.layout)),win:d?.id||'',prompt:document.querySelector('#prompt')?.textContent||'',toast:document.querySelector('#toast')?.textContent||'',game:document.querySelector('#gameHud,#mode')?.textContent||''}})
  page.stand=async(x,z,a,q=.1)=>{await page.evaluate(([x,z,a,q])=>{g.w.warp(x,z,a);g.G.pitch=q},[x,z,a,q]);await sleep(450)}
  // Turns till this point of the room is in the middle of the picture.
  page.aim=async(x,y,z)=>{for(let i=0;i<9;i++){await page.evaluate(([x,y,z])=>{const c=g.camera,v=c.position.clone().set(x,y,z).project(c),t=Math.tan(c.fov*Math.PI/360);g.p.a-=Math.atan(v.x*t*c.aspect)*.8;g.G.pitch-=Math.atan(v.y*t)*.8},[x,y,z]);await sleep(90)}await sleep(200);return page.see()}
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'})
  page.mine=async(w=12,d=10,layout)=>{
    await page.evaluate(([w,d,layout])=>{
      const m=test.plugins.find(q=>q.id==='maakler'),k=Object.keys(localStorage).find(k=>/oma$/.test(k));void k
      window.start=layout;m.pickHome({id:'oma',title:'Oma maja',street:'Ehitusplats',w,d,floor:1,sky:0xa8d8a0});test.enter(m)
    },[w,d,layout]);await sleep(700)
    if(layout)await page.evaluate(l=>home.furnished({id:'korter62',layout:l}),layout)
  }
  page.setDefaultTimeout(6000);page.errors=errors;return page
}
const kinds=l=>l.items.map(q=>q.t).sort().join(',')
const parts={
  async keys(){
    const page=await join('Klahvid'),key=async(k,ms=220)=>{await page.keyboard.press(k);await sleep(ms)},say=(w,y,m)=>ok('keys',w,y,m)
    await page.mine();await page.stand(0,2.5,0)
    await key('KeyB',500);let s=await page.see();say('B opens the catalogue in an empty home',s.inside&&s.win==='aptList',s)
    say('the key itself is not typed',await page.evaluate(()=>document.querySelector('.win-search').value)==='');await page.shot('keys-1')
    const take=async(name,x,z,a,q,aim)=>{
      if(!(await page.see()).win){await key('KeyF',350)}
      await page.locator('.win-search').fill(name);await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await sleep(200)
      await page.stand(x,z,a,q);if(aim)await page.aim(...aim);s=await page.see();return s
    }
    s=await take('söögilaud',0,2.5,0,.45);say('the table is in the hand',s.hand&&catalog[s.hand.t].top,s);say('it fits where one looks',s.offered&&!s.why,s.why);await page.shot('keys-2')
    const t0=Date.now();await page.keyboard.press('KeyE');await page.waitForFunction(()=>home.furnishing().layout.items.length===1,null,{timeout:3000,polling:20}).catch(()=>{});say('put down at once',Date.now()-t0<400,(Date.now()-t0)+' ms')
    s=await page.see();const table=s.layout.items[0];say('the table stands',!!table,s);if(!table)return page
    s=await take('kruus',table.x,Math.min(table.z+2,4.2),0,.5,[table.x,.76,table.z]);say('the mug goes on the table',s.offered&&!s.why&&s.offered.y>.5,[s.offered,s.why]);await page.shot('keys-3');await key('KeyE')
    s=await take('maal',0,.4,0,-.05);say('the picture goes on the wall',s.offered&&!s.why,[s.offered,s.why]);await page.shot('keys-4');await key('KeyE')
    s=await take('rippvalgusti',2.5,2,0,-.3);say('the lamp goes on the ceiling',s.offered&&!s.why,[s.offered,s.why]);await page.shot('keys-5');await key('KeyE')
    s=await page.see();say('four things stand',s.layout.items.length===4,kinds(s.layout))
    s=await take('ruloo',-3,1,0,-.02);say('curtains find their window',s.offered&&!s.why&&Math.abs(s.offered.x+3)<.02,[s.offered,s.why]);await page.shot('keys-5b');s=await take('grill',0,3,0,.4);say('a grill wants a terrace',/terrassile/.test(s.why),s.why);await key('Escape')
    // With the mouse held by the page: a click takes and puts, the wheel turns, the right button lets go.
    await page.stand(table.x,Math.min(table.z+2.4,4.2),0,.42);await page.aim(table.x+.6,.7,table.z)
    await page.mouse.move(700,420);await page.mouse.down();await page.mouse.up();await sleep(300)
    if(await page.evaluate(()=>!!document.pointerLockElement)){
      await page.aim(table.x+.6,.7,table.z);await page.mouse.down();await page.mouse.up();await sleep(150);s=await page.see();say('a click takes',s.hand?.t===table.t,s.hand);const r=s.hand?.r
      await page.mouse.wheel(0,100);await sleep(150);say('the wheel turns',(await page.see()).hand?.r!==r);await page.mouse.down({button:'right'});await page.mouse.up({button:'right'});await sleep(150);s=await page.see();say('the right button lets go, all as it was',!s.hand&&s.layout.items.length===4)
      await key('KeyF',300);await page.keyboard.press('Escape');await sleep(600);say('the mouse looks again after the catalogue',await page.evaluate(()=>!!document.pointerLockElement));await page.evaluate(()=>document.exitPointerLock());await sleep(200)
    }else console.log('keys: no pointer lock here, the mouse not tried')
    // The table with its mug: taken, turned, put elsewhere.
    await page.stand(table.x,Math.min(table.z+2.4,4.2),0,.42);s=await page.aim(table.x+.6,.7,table.z);const at=s.layout.items[s.at];say('one points at the table',at?.t===table.t,at)
    await key('KeyE');s=await page.see();say('the table is in the hand again',s.hand&&s.layout.items[s.hand.from],s.hand)
    await key('KeyR');await page.stand(-3,3,0,.45);s=await page.see();say('turned and movable',!s.why&&s.hand?.r%2===1,[s.hand,s.why]);await page.shot('keys-6');await key('KeyE')
    s=await page.see();const mug=s.layout.items.find(q=>q.t==='mug'),there=s.layout.items.find(q=>catalog[q.t].top&&q.t!=='mug');say('the mug went along',mug&&there&&Math.hypot(mug.x-there.x,mug.z-there.z)<1.2&&there.x<-1.5,[mug,there]);say('still four',s.layout.items.length===4)
    // Finer: Shift gives places between the half metres, Shift+R 15°.
    await take('tugitool',2,3,0,.5);await page.keyboard.down('Shift');await key('KeyR');s=await page.see();say('Shift+R turns by 15°',s.hand?.a===1,s.hand);await key('KeyE');await page.keyboard.up('Shift')
    s=await page.see();say('and it stands so',s.layout.items.some(q=>q.a===1),s.toast)
    // Away with the table: the mug is set aside, and comes back; undo.
    const n=s.layout.items.length;await page.stand(-3,3,0,.45);await page.aim(there.x,.7,there.z+.7)
    await key('Delete');s=await page.see();say('the table is gone, the mug set aside',s.layout.items.length===n-2&&s.layout.aside?.[0].t==='mug',s.layout)
    await key('KeyZ');s=await page.see();say('Z brings both back',s.layout.items.length===n&&!s.layout.aside,s.layout)
    await key('KeyF',350);await page.locator('.win-tabs button').nth(2).click();await sleep(200);await page.shot('keys-7');await page.keyboard.press('Escape');await sleep(250)
    // From above, the same things; drag one.
    await key('KeyT',1300);s=await page.see();say('T: from above',s.design&&!s.inside);await page.shot('keys-8')
    const px=await page.evaluate(()=>{const o=home.furnishing().layout.items.find(q=>q.a===1),v=g.camera.position.clone().set(o.x,.4,o.z).project(g.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,o.x,o.z]})
    await page.mouse.move(px[0],px[1]);await page.mouse.down();await page.mouse.move(px[0]+30,px[1]+20,{steps:3});await page.mouse.move(px[0]+90,px[1]+60,{steps:5});await sleep(150);await page.shot('keys-9');await page.mouse.up();await sleep(300)
    s=await page.see();const moved=s.layout.items.find(q=>q.a===1);say('dragged from above',moved&&Math.hypot(moved.x-px[2],moved.z-px[3])>.4,[px,moved,s.toast])
    await key('KeyT',900);await key('KeyB',400);s=await page.see();say('B ends it',!s.inside&&!s.design)
    // Everything is there when one comes back.
    const was=kinds(s.layout);await page.evaluate(()=>test.exit());await sleep(300);await page.mine();s=await page.see();say('kept',kinds(s.layout)===was&&s.layout.items.length===n,[was,kinds(s.layout)])
    return page
  },
  // B2075: bought furniture: the price is said before, one press buys once, Z gives the money back, Del brings it to the store room.
  async money(){
    const page=await join('Ostja'),key=async(k,ms=250)=>{await page.keyboard.press(k);await sleep(ms)},say=(w,y,m)=>ok('money',w,y,m),purse=()=>page.evaluate(()=>g.stats.money),stock=()=>page.evaluate(()=>g.w.pieces.free().map(q=>q.item))
    const until=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:4000,polling:30}).then(()=>true,()=>false)
    for(const where of ['oma','korter']){
      if(where==='oma')await page.mine();else{await page.evaluate(()=>{test.exit();test.enter(test.plugins.find(q=>q.id==='home'))});await until(()=>test.homelock.here)}
      say(where+': the store room is known',await until(()=>g.w.pieces.known))
      const start=await purse(),pick=async(name,tab=0)=>{let s=await page.see();if(!s.inside&&!s.design)await key('KeyB',400);if(!(await page.see()).win)await key('KeyF',350);await page.locator('.win-search').fill(name);await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await sleep(250);return page.see()}
      await page.stand(0,2.5,0,.45);let s=await pick('kott-tool');say(where+': the price is said before',/Osta ja pane siia · Kott-tool · 30/.test(s.prompt),s.prompt);if(where==='oma')await page.shot('money-1')
      for(let i=0;i<3;i++)await page.keyboard.press('KeyE');say(where+': bought and put down',await until(()=>home.furnishing().layout.items.length===1));await sleep(400);say(where+': three presses, one purchase',await purse()===start-30,[start,await purse()])
      await key('KeyZ',900);s=await page.see();say(where+': Z takes it back with the money',s.layout.items.length===0&&await purse()===start&&!(await stock()).length,[await purse(),await stock(),s.toast])
      await pick('kott-tool');await key('KeyE',900);await page.stand(0,2.5,0,.45);s=await page.see();await page.evaluate(()=>0);const o=s.layout.items[0];await page.aim(o.x,.3,o.z);await key('Delete',900);say(where+': taken away it is in the store room',(await stock()).join()==='beanbag'&&await purse()===start-30,[await stock(),await purse()])
      if(where==='oma'){
        await key('KeyF',400);await page.shot('money-2');await page.locator('.win-words').nth(1).getByText('Luksus').click();await sleep(400);await page.shot('money-3')
        await page.locator('.win-words').nth(1).getByText('Iga hind').click();await page.locator('.win-tabs button').nth(3).click();await sleep(250);await page.shot('money-4');await page.locator('.win-tile').first().click();await sleep(250);await page.shot('money-5');await page.keyboard.press('Escape');await sleep(250)
      }
      s=await pick('kott-tool');say(where+': from the store room without paying',/Pane siia/.test(s.prompt)&&!/30/.test(s.prompt),s.prompt);await key('KeyE',900);say(where+': it stands, nothing paid',(await page.see()).layout.items.length===1&&await purse()===start-30&&!(await stock()).length)
      if(where==='oma'){await page.evaluate(()=>test.exit());await sleep(500);await page.mine();await sleep(700);s=await page.see();say('kept, and still the player’s',s.layout.items.length===1&&!s.layout.aside,s.layout);await key('KeyB',400);await page.stand(0,2.5,0,.45)}
      s=await pick('kuldne');await page.stand(-2,2.5,0,.4);await until(()=>document.querySelector('#prompt')?.textContent);s=await page.see();say(where+': too dear',/Raha ei jätku/.test(s.prompt),[s.prompt,s.why,s.offered,s.win,s.toast]);await key('KeyE',400);s=await page.see();say(where+': nothing bought',s.layout.items.length===1&&await purse()===start-30&&!!s.hand);await key('Escape')
      // From above.
      await key('KeyT',1200);await pick('nagi');await page.mouse.move(700,372);await page.mouse.move(706,378);await sleep(250);if(where==='oma')await page.shot('money-6');await page.mouse.down();await page.mouse.up();await sleep(900);s=await page.see();say(where+': bought from above',s.layout.items.length===2&&await purse()===start-55,[s.why,s.hand,await purse()])
      await key('Escape');await key('KeyZ',900);say(where+': and back',(await page.see()).layout.items.length===1&&await purse()===start-30,await purse());await key('KeyB',300)
      // Sold from the store room, in the window.
      await key('KeyB',400);await page.stand(o.x,Math.min(o.z+2,4.2),0,.45);await page.aim(o.x,.3,o.z);await key('Delete',900);await key('KeyF',350);await page.locator('.win-tabs button').nth(3).click();await sleep(200);await page.locator('.win-tile').first().click();await sleep(200);await page.locator('.win-btn.bad').click();await sleep(700)
      say(where+': sold again within ten minutes for all of it',await purse()===start&&!(await stock()).length,[await purse(),await stock()]);await page.keyboard.press('Escape');await sleep(200);await key('KeyB',300)
    }
    return page
  },
  async pad(){
    const page=await join('Pult',[1100,700],plug),h=padHand(page),say=(w,y,m)=>ok('pad',w,y,m)
    await page.mine();await page.stand(0,2.5,0,.4);await h.press('up',90,200);await h.press('Menu',90,500)
    await page.evaluate(()=>{if(document.querySelector('dialog[open]'))document.querySelector('dialog[open]').close()});await sleep(150)
    await page.evaluate(()=>home.key('KeyB'));await sleep(500);let s=await page.see();say('open',s.win==='aptList',s.win)
    await h.press('down');await h.press('down');await h.press('down');await page.shot('pad-1');await h.press('A',90,400);s=await page.see();say('A takes from the catalogue',!!s.hand,s.win)
    if(!s.hand){await page.evaluate(()=>document.querySelector('dialog[open]')?.close());await h.press('RB',90,500);await page.locator('.win-tile').first().click();await sleep(300)}
    await page.stand(0,2.5,0,.4);const a=(await page.see()).offered;await h.look(.8,0,400);await sleep(200);const b=(await page.see()).offered;say('the right stick aims',a&&b&&Math.hypot(a.x-b.x,a.z-b.z)>.3,[a,b])
    const x=await page.evaluate(()=>[g.p.x,g.p.z]);await h.stick(0,-1,500);const y=await page.evaluate(()=>[g.p.x,g.p.z]);say('the left stick walks',Math.hypot(x[0]-y[0],x[1]-y[1])>.3,[x,y])
    await page.stand(0,2.5,0,.4);const r=(await page.see()).hand?.r;await h.press('Y');s=await page.see();say('Y turns',s.hand&&s.hand.r!==r,s.hand)
    await h.set('LB',1);await sleep(100);await h.press('Y');await h.set('LB',0);s=await page.see();say('LB is the finer step',s.hand?.a===1,s.hand);await page.shot('pad-2')
    await h.press('A',90,300);s=await page.see();say('A puts down',s.layout.items.length===1&&!s.hand,[s.why,s.layout.items])
    await h.press('X',90,300);s=await page.see();say('X removes',s.layout.items.length===0,[s.at,s.layout.items]);await h.press('left',90,300);s=await page.see();say('◀ undoes',s.layout.items.length===1)
    await h.press('down',90,900);s=await page.see();say('▼ from above',s.design);await h.press('down',90,700);await h.press('RB',90,400);s=await page.see();say('RB the catalogue',s.win==='aptList',s.win);await h.press('B',90,300);await h.press('Menu',90,300);s=await page.see();say('☰ ends it',!s.inside&&!s.design,s.win)
    return page
  },
  async phone(){
    const page=await join('Telefon',[390,844]),say=(w,y,m)=>ok('phone',w,y,m);await page.mine();await page.stand(0,2.5,0,.4);await page.shot('phone-0')
    await page.locator('#apt .open').click();await sleep(500);await page.shot('phone-1')
    const small=await page.evaluate(()=>[...document.querySelectorAll('.win-tile,.win-words button,.win-search,.win-tabs button')].filter(e=>e.getBoundingClientRect().height<43.5||!e.closest('.win-words')&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.textContent||e.className));say('everything is large enough and on the screen',!small.length,small)
    // The kinds stand in one line that scrolls sideways: the last word can be reached and chosen.
    await page.locator('.win-words button',{hasText:'Muusika ja mängud'}).tap();await sleep(300);say('the last kind can be reached',await page.evaluate(()=>{const b=[...document.querySelectorAll('.win-words button')].find(b=>b.textContent==='Muusika ja mängud'),r=b.getBoundingClientRect();return b.getAttribute('aria-pressed')==='true'&&r.left>=0&&r.right<=innerWidth}));await page.shot('phone-1b');await page.locator('.win-words button',{hasText:'Kõik'}).tap();await sleep(300)
    await page.locator('.win-tile').nth(1).click();await sleep(500);let s=await page.see();say('taken',!!s.hand,s);await page.shot('phone-2')
    const over=await page.evaluate(()=>{const b=[...document.querySelectorAll('#apt .bar button')].filter(e=>e.getClientRects().length).map(e=>[e.textContent,e.getBoundingClientRect()]);return b.filter(([,r])=>{const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.height<43.5||r.x<0||r.right>innerWidth||!e?.closest('#apt')}).map(q=>q[0])});say('the buttons can be pressed',!over.length,over)
    const r=s.hand?.r;await page.locator('#apt [data-do=rotate]').click();await sleep(200);say('Pööra',(await page.see()).hand?.r!==r)
    await page.getByText('Pane siia').filter({visible:true}).last().tap();await sleep(250);s=await page.see();say('put',s.layout.items.length===1,[s.why,s.hand]);await page.shot('phone-3')
    await page.locator('#apt [data-do=swap]:visible').click();await sleep(1200);await page.shot('phone-4');s=await page.see();say('from above',s.design);await page.locator('#apt [data-do=done]').click();await sleep(400);s=await page.see();say('Valmis',!s.design&&!s.inside)
    await page.setViewportSize({width:844,height:390});await page.evaluate(()=>home.key('KeyB'));await sleep(700);await page.shot('phone-5');await page.locator('#apt [data-do=list]').click();await sleep(400);await page.shot('phone-6')
    return page
  },
  async guest(){
    const say=(w,y,m)=>ok('guest',w,y,m),a=await join('Omanik'),b=await join('Külaline')
    await a.bringToFront();await a.evaluate(()=>test.enter(test.plugins.find(q=>q.id==='home')));await a.waitForFunction(()=>test.homelock.here,null,{timeout:15000}).catch(()=>{});await a.evaluate(()=>test.homelock.setLock('korter',false));await sleep(600)
    const id=await a.evaluate(()=>g.net.id);await b.bringToFront();await b.waitForFunction(id=>g.net.players.find(q=>q.id===id)?.open,id,{timeout:15000}).catch(()=>{});const at=await b.evaluate(async()=>{const r=await import('./homelock-rules.js');debug.teleport(r.korterDoor.x,r.korterDoor.z);return r.korterDoor});await sleep(900);await b.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:30000});await b.evaluate(id=>test.homelock.visit({id}),id)
    say('let in',await b.waitForFunction(()=>g.w.game&&test.homelock.guest,null,{timeout:8000}).then(()=>true,()=>false));await sleep(500)
    await b.evaluate(()=>home.key('KeyB'));say('a guest cannot furnish',!(await b.see()).inside)
    await a.bringToFront();await a.stand(0,2.5,0,.4);await a.evaluate(()=>home.key('KeyB'));await sleep(400);await a.locator('.win-tile').first().click();await sleep(400);await a.keyboard.press('KeyE');await sleep(100);const t=Date.now(),mine=(await a.see()).layout
    say('the owner put it down',mine.items.length===1,mine);await b.bringToFront();const got=await b.waitForFunction(()=>home.furnishing().layout.items.length===1,null,{timeout:5000,polling:30}).then(()=>true,()=>false);say('the guest sees it',got);console.log('guest after '+(Date.now()-t)+' ms')
    say('the same',JSON.stringify((await b.see()).layout.items)===JSON.stringify(mine.items));await b.stand(1,3,0,.2);await b.shot('guest');if(b.errors.length)say('no errors',false,b.errors);await b.close();return a
  },
  async speed(){
    const l=listings.reduce((a,b)=>a.w*a.d>b.w*b.d?a:b),rm=roomOf(l),page=await join('Kiirus',[1920,1080]);let seed=7;const roll=()=>(seed=(seed*16807)%2147483647)/2147483647
    const fill=(most,old)=>{const items=[],all=Object.keys(catalog).slice(0,old?21:300);for(let n=0;n<30000&&items.length<most;n++){const t=all[Math.floor(roll()*all.length)],c=catalog[t],f=facesOf(rm)[Math.floor(roll()*facesOf(rm).length)],h=items.filter(q=>catalog[q.t].top)
      if(c.at==='top'&&!h.length)continue
      const on=h[Math.floor(roll()*h.length)],q=c.at==='wall'?hang(t,f,f.lo+roll()*(f.hi-f.lo),.5+roll()*1.8,.1):c.at==='top'?{t,r:0,x:on.x,z:on.z,y:Math.round((lift(on)+catalog[on.t].top)*1e3)/1e3}:old?snap(t,Math.floor(roll()*4),(roll()-.5)*rm.width,(roll()-.5)*rm.depth,rm):snapFine(t,Math.floor(roll()*4),0,(roll()-.5)*rm.width,(roll()-.5)*rm.depth,.1,rm);if(canPlace(q,items,rm))items.push(q)}return {...fresh(),items}}
    const measure=async(name,layout)=>{
      await page.evaluate(([id,layout])=>{const m=test.plugins.find(q=>q.id==='maakler');m.pickGuest({id,host:'Kiirus',layout});test.enter(m)},[l.id,wire(layout)]);await sleep(900);await page.stand(rm.width/2-1,rm.depth/2-1,.8,.1)
      const r=await page.evaluate(async()=>{const R=test.renderer,gl=R.getContext(),px=new Uint8Array(4),old=R.render.bind(R),list=[];let calls=0,tris=0
        R.render=(s,c)=>{const t=performance.now();old(s,c);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);list.push(performance.now()-t);calls=Math.max(calls,R.info.render.calls);tris=Math.max(tris,R.info.render.triangles)}
        const gaps=[];let last=performance.now();for(let i=0;i<90;i++){await new Promise(requestAnimationFrame);const n=performance.now();gaps.push(n-last);last=n}
        R.render=old;gaps.sort((a,b)=>a-b);return {frame:gaps[45],late:gaps[85],draw:list.reduce((a,b)=>a+b,0)/90,calls,tris}})
      const n=layout.items.length;console.log(name.padEnd(22)+n+' items · frame '+r.frame.toFixed(1)+' ms, slow '+r.late.toFixed(1)+' · drawing '+r.draw.toFixed(1)+' ms a frame · '+r.calls+' calls, '+(r.tris/1e3).toFixed(0)+'k triangles');await page.shot('speed-'+n);await page.evaluate(()=>test.exit());await sleep(200);return r
    }
    const none=await measure('empty',fresh());const a=await measure('60, as before',fill(60,true)),b=await measure('full',fill(limitOf(rm)))
    // Beside an empty one at the same moment: the machine may be busy with other work.
    ok('speed','a full home is about as fast as an empty one',b.draw<Math.max(none.draw,a.draw)*1.4+3&&b.calls<40,[none,a,b])
    // The same on a phone's size.
    await page.setViewportSize({width:390,height:844});await sleep(500);const none2=await measure('phone size, empty',fresh()),b2=await measure('phone size, full',fill(limitOf(rm)));ok('speed','the same on a phone’s size',b2.draw<none2.draw*1.4+3,[none2,b2]);console.log(new Set(fill(limitOf(rm)).items.map(q=>q.t)).size+' kinds in a full one')
    // How long the player waits when something is put down in a full home: the room is made anew.
    const L=wire(fill(limitOf(rm)));await page.evaluate(([w,d])=>{const m=test.plugins.find(q=>q.id==='maakler');m.pickHome({id:'oma',title:'Oma maja',street:'x',w,d,floor:1,sky:0xa8d8a0});test.enter(m)},[rm.width,rm.depth]);await sleep(500)
    const ms=await page.evaluate(async L=>{home.preset?.(L);const out=[];for(let i=0;i<8;i++){const t=performance.now();home.furnishing().layout.items.length&&home.rebuild();out.push(performance.now()-t);await new Promise(requestAnimationFrame)}out.sort((a,b)=>a-b);out.n=home.furnishing().layout.items.length;return [...out,out.n]},L)
    console.log(ms.at(-1)+' items made anew in '+ms[4].toFixed(1)+' ms, at most '+ms[7].toFixed(1));ok('speed','the room is made anew quickly',ms[4]<60,ms)
    return page
  },
}
for(const k of o.only.split(',')){const t=Date.now();try{const page=await parts[k]();if(page){if(page.errors.length)ok(k,'no errors',false,page.errors);await page.close()}}catch(e){bad.push(k+': '+e.stack.slice(0,400));for(const c of browser.contexts())for(const q of c.pages())await q.close()}console.log(k+' '+((Date.now()-t)/1000).toFixed(0)+' s')}
await browser.close()
console.log(bad.length?bad.join('\n')+'\nVIGA · '+bad.length:'KORRAS');process.exit(bad.length?1:0)
