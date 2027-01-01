// B2418: the missions in the map's panel for real: with a mouse, keys, a made-up controller and a finger, and an invitation between two pages.
//   DEBUG=1 PORT=8900 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/stories-check.mjs http://127.0.0.1:8900 [folder for pictures] [mouse,keys,pad,again,port,land,party] [renderer]
// The list is that of an ordinary player (the page is told that its server is no test server); the server itself begins a mission from anywhere.
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8900',out='.debug/lood',parts='',renderer='webgl']=process.argv.slice(2),has=k=>!parts||parts.split(',').includes(k)
mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[],pages=[],tag=Date.now().toString(36).slice(-3)
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
const init=()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));globalThis.__pad={id:'Xbox Wireless Controller (check)',connected:false,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[globalThis.__pad.connected?globalThis.__pad:null]}
async function player(name,size,touch=false){
  const from={newPage:async o=>(await browser.newContext(touch?{...o,hasTouch:true,isMobile:true,deviceScaleFactor:2}:o)).newPage()}
  const {page,errors}=await open(from,url,{...parseArgs(['--at','0,0','--renderer',renderer]),size,hud:true,'no-freeze':true,init},name)
  page.setDefaultTimeout(20000)
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a,ms=15000)=>page.waitForFunction(f,a,{timeout:ms}).then(()=>true,()=>false),wait=ms=>page.waitForTimeout(ms)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:120000})
  await until(()=>{__cut.stop();if(test.story.mine.seen.includes('intro'))return !__cut.active();if(test.story.got)test.story.play('intro');return false})
  await ev(async n=>{window.g=await import('./game.js');window.ms=await import('./mission.js');ms.now.debug=false;g.p.name=n;for(const f of (await import('./perks.js')).mine.changed)f()},name+tag)
  const me={page,errors,ev,until,wait,shot:n=>page.screenshot({path:join(out,n+'.png')}),
    press:async(s,o)=>{const l=typeof s==='string'?page.locator(s,o).first():s;await (touch?l.tap():l.click());await wait(250)},
    map:async on=>{if(await ev(()=>document.getElementById('atlas').open)!==on)await (on?me.press('#mapButton'):me.press('#atlas>.close'));await wait(300)},
    // B2435: the map opens whole; a sign at the left opens the list of the missions.
    list:async()=>{await me.map(true);if(await ev(()=>test.mapPanel.shape)==='shut')await me.press(await ev(()=>innerWidth<=760)?'#mapSideHead':'#mapRail button');await wait(300)},
    covered:()=>ev(()=>{const s=4,n=Math.ceil(innerWidth/s),g=new Uint8Array(n*Math.ceil(innerHeight/s));for(const id of ['mapRail','mapSide','mapFind','zoom','who','ride','tripCard','trip']){const e=document.getElementById(id);if(!e?.getClientRects().length)continue;const r=e.getBoundingClientRect();for(let y=Math.max(0,r.top/s|0);y<Math.min(innerHeight,r.bottom)/s;y++)for(let x=Math.max(0,r.left/s|0);x<Math.min(innerWidth,r.right)/s;x++)g[y*n+x]=1}const c=document.querySelector('#atlas>.close').getBoundingClientRect();return +((g.reduce((a,b)=>a+b,0)*s*s+c.width*c.height)/(innerWidth*innerHeight)*100).toFixed(1)}),
    // What is free of the window, and where the player, a start and the goal stand on the screen.
    place:what=>ev(async what=>{
      const s=what==='me'?g.p:what==='goal'?test.trip.goal:(await import('./mission-starts.js')).starts().find(s=>s.mission===what),b=document.getElementById('big').getBoundingClientRect(),a=test.w.map.at(),u=b.width/2+(s.x-a.x)*a.zoom,v=b.height/2+(s.z-a.z)*a.zoom
      const under=document.elementFromPoint(Math.round(u),Math.round(v));return {u:Math.round(u),v:Math.round(v),free:under?.id==='big',over:under?.id||under?.className||''}
    },what),
    card:()=>ev(()=>{const c=document.getElementById('tripCard');return c.hidden?null:{name:c.querySelector('b').textContent,acts:[...c.querySelectorAll('button')].map(b=>b.textContent),text:c.innerText}}),
    chosen:()=>ev(()=>document.querySelector('#mapSideBody [aria-current]')?.dataset.start||''),focus:()=>ev(()=>{const a=document.activeElement;return a.dataset.start||a.id||a.textContent})}
  pages.push(me);return me
}
const shut=async m=>{ok('no errors on the page',!m.errors.length,m.errors.slice(0,3));await m.page.context().close();pages.splice(pages.indexOf(m),1)}
const named=(m,name)=>m.page.locator('#mapSideBody button.row',{hasText:name}).first()
try{
  if(['mouse','keys','pad','again'].some(has)){
    const m=await player('Mari',[1280,800])
    if(has('mouse')){
      ok('a new story puts its mark on the map’s button',await m.ev(()=>!document.querySelector('#mapButton .dot').hidden));await m.shot('1-hud')
      await m.map(true);await m.wait(1200);ok('the map opens whole',await m.ev(()=>test.mapPanel.shape)==='shut'&&await m.covered()<=6,await m.covered());await m.shot('2-whole');await m.list();ok('a sign opens the list beside the map',await m.ev(()=>test.mapPanel.shape)==='open',(await m.ev(()=>test.mapPanel.text())).split('\n').slice(0,14));await m.shot('2-panel')
      const at=await m.place('me');ok('the player is not under it',at.free,at)
      await m.press(named(m,'Hiidlase eksam'));await m.wait(1500);let c=await m.card(),q=await m.place('missiooneksam')
      ok('a row opens the card of its start',c?.name==='Hiidlase eksam'&&/1\. missioon \d+-st/.test(c.text),c);ok('the map went there, free of the window',q.free,q);ok('and the row is marked',await m.chosen()==='missiooneksam');await m.shot('3-card')
      await m.press('#tripCard button',{hasText:'Näita teed'});await m.wait(1500);ok('the way is led there',await m.ev(()=>test.trip.goal?.name)==='Hiidlase eksam'&&!await m.card());await m.wait(1500)
      const a=await m.place('me'),b=await m.place('goal');ok('the whole way is free: the player and the goal',a.free&&b.free,[a,b]);await m.shot('4-way')
      // From far off one badge; a press on it is the same card.
      await m.press('#tripAll');await m.wait(900);const l=await m.ev(()=>test.bigMap.laid.filter(q=>q.t.s?.badge).map(q=>q.t.name));ok('one badge a story from far off',l.some(n=>/^Hiiumaa · 0\/\d+$/.test(n))&&l.some(n=>/^Põhilugu/.test(n)),l);await m.shot('5-far')
      q=await m.place('missiooneksam');await m.page.mouse.click(q.u,q.v);await m.wait(900);c=await m.card();ok('a press on it: the same card, the row, and nearer',c?.name==='Hiidlase eksam'&&await m.chosen()==='missiooneksam'&&await m.ev(()=>test.w.map.at().zoom)>.012,c?.acts);q=await m.place('missiooneksam');ok('and its sign is free',q.free,q)
      await m.press('#tripCard button',{hasText:'Sulge'});ok('shut: no row is marked',!await m.card()&&!await m.chosen())
      await m.press('#mapSideHead');ok('its name folds it',await m.ev(()=>test.mapPanel.shape)==='shut');await m.press('#mapMe');await m.wait(700);await m.shot('6-folded')
      await m.map(false);ok('seen: no mark any more',await m.ev(()=>document.querySelector('#mapButton .dot').hidden));await m.map(true);ok('and it opens whole again',await m.ev(()=>test.mapPanel.shape)==='shut');for(const n of [1,2]){await m.press('#mapRail button >> nth=3');ok(n===1?'another sign: the shops':'the same sign shuts it',await m.ev(()=>test.mapPanel.shape)===(n===1?'open':'shut'))}
      // Near a start: the mission begins from its card, is on in the panel, and is left from there.
      await m.ev(()=>{ms.now.debug=false});const near=await m.ev(async()=>(await import('./mission-starts.js')).starts().find(s=>s.mission==='missioonoovahetus'))
      await m.map(false);await m.ev(q=>debug.teleport(q.x+1,q.z+1),near);await m.until(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,60000);await m.map(true);await m.press('#mapRail button');
      await m.press(named(m,'Öövahetus'));await m.wait(500);c=await m.card();ok('at the place the card begins it',c?.acts[0]==='Alusta',c?.acts);await m.shot('7-begin')
      await m.press('#tripCard button',{hasText:'Alusta'});ok('the map shuts and the mission is on',await m.until(()=>!!test.mission.view&&!document.getElementById('atlas').open));await m.wait(1500);await m.ev(()=>{__cut.stop()})
      await m.list();await m.wait(900);const t=await m.ev(()=>test.mapPanel.text());ok('what is on: the step, who is along',/Praegu\n.*Öövahetus/s.test(t)&&/Samm 1\//.test(t)&&/(Koos|üksi)/.test(t),t.split('\n').slice(0,10));await m.shot('8-on')
      await m.press('#mapSideBody button',{hasText:'Lahku missioonilt'});ok('leaving asks once more',await m.ev(()=>!!test.mission.view&&/Vajuta uuesti/.test(test.mapPanel.text())));await m.press('#mapSideBody button',{hasText:'Vajuta uuesti'})
      ok('and leaves',await m.until(()=>!test.mission.view||!test.mission.inside()));await m.wait(1200)
      await m.press('#mapSideBody button',{hasText:'Brigaad'});await m.wait(700);ok('Brigaad opens in the phone',await m.ev(()=>g.phoneApp.open&&g.phoneApp.app==='brigaad'));await m.press('#phoneBack');ok('and its arrow goes back to the map',await m.ev(()=>!g.phoneApp.open&&document.getElementById('atlas').open))
      await m.map(false);await m.ev(()=>g.phoneApp.toggle());ok('no Lugu in the phone, but Brigaad',await m.ev(()=>{const l=[...document.querySelectorAll('#phoneApps button')].filter(b=>!b.hidden).map(b=>b.dataset.app);return !l.includes('story')&&l.includes('brigaad')}));await m.ev(()=>g.phoneApp.toggle())
    }
    if(has('keys')){
      await m.map(false);const k=async(...l)=>{for(const c of l){await m.page.keyboard.press(c);await m.wait(160)}}
      await k('m','j');ok('keys: J goes to the panel',await m.ev(()=>document.getElementById('mapSide').contains(document.activeElement)),await m.focus())
      const see=()=>m.ev(()=>{const q=test.w.map.at();return [q.x,q.z].map(Math.round)}),was=await see(),on=await m.focus();await k('ArrowDown');const now=await see();ok('down: the next row, and the map goes along',await m.focus()!==on,[on,await m.focus(),was,now])
      let n=0;while(await m.focus()!=='missiooneksam'&&n++<20)await k('ArrowDown');const far=await see();ok('the map is at the row under the focus',far[0]<-90000,far)
      await k('Enter');await m.wait(300);ok('Enter: the card, and the focus is on it',(await m.card())?.name==='Hiidlase eksam'&&await m.focus()==='Näita teed',await m.focus());await m.shot('9-keys')
      await k('Escape');ok('Esc shuts the card, not the map, and the row has the focus',!await m.card()&&await m.ev(()=>document.getElementById('atlas').open)&&await m.focus()==='missiooneksam',await m.focus())
      await k('j');ok('J again: the map itself',await m.focus()==='big');const z=await see();await k('ArrowRight');ok('and the arrows move it',(await see())[0]>z[0]);await k('Escape');ok('Esc shuts the map',!await m.ev(()=>document.getElementById('atlas').open))
    }
    if(has('pad')){
      await m.map(false);await m.ev(()=>{test.trip.clear();__pad.connected=true});await m.wait(400)
      const hit=i=>m.ev(async i=>{const frames=async n=>{for(let k=0;k<n;k++)await new Promise(requestAnimationFrame)};__pad.buttons[i]={pressed:true,value:1};await frames(5);__pad.buttons[i]={pressed:false,value:0};await frames(6)},i)
      const stick=i=>m.ev(async([x,y])=>{const frames=async n=>{for(let k=0;k<n;k++)await new Promise(requestAnimationFrame)};__pad.axes=[x,y,0,0];await frames(5);__pad.axes=[0,0,0,0];await frames(6)},i)
      await hit(17);await hit(4);ok('pad: LB goes to the panel',await m.ev(()=>document.getElementById('mapSide').contains(document.activeElement)),await m.focus())
      let n=0;while(await m.focus()!=='missiooneksam'&&n++<25)await stick([0,1]);ok('the stick goes over the rows',await m.focus()==='missiooneksam',n);ok('and the map along',await m.ev(()=>test.w.map.at().x)<-90000);await m.wait(1200);await m.shot('10-pad')
      await hit(0);ok('A opens the card with the focus on it',(await m.card())?.name==='Hiidlase eksam'&&await m.focus()==='Näita teed',await m.focus());await m.shot('11-pad-card')
      await stick([1,0]);ok('the stick goes over its buttons',await m.focus()==='Sulge',await m.focus());await hit(1);ok('B shuts the card first',!await m.card()&&await m.focus()==='missiooneksam')
      await hit(0);await hit(0);ok('A again: the way',await m.ev(()=>test.trip.goal?.name)==='Hiidlase eksam');await hit(4);ok('LB: to the map or the panel and back',['big','missiooneksam'].includes(await m.focus()),await m.focus())
      await hit(1);ok('B shuts the map',!await m.ev(()=>document.getElementById('atlas').open));ok('no key slipped through',await m.ev(()=>test.gamepad.held.length)===0);await m.ev(()=>{__pad.connected=false;document.body.classList.remove('padmenu')})
    }
    // What is kept needs a step that was really done: the second trial mission, which only a test server has, begins with a walk and a wait.
    if(has('again')){
      await m.ev(()=>{ms.now.debug=true});const near={x:-2578,z:-424},card=async()=>{await m.list();await m.press(named(m,'Proovipäev kaks'));await m.wait(600);return m.card()},put=async q=>{await m.ev(q=>debug.teleport(q.x,q.z),q);await m.until(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,60000)}
      const begin=async t=>{await m.press('#tripCard button',{hasText:t});await m.until(()=>!!test.mission.view);await m.wait(1200);await m.ev(()=>__cut.stop());return m.ev(()=>test.mission.view?.step)}
      const leave=async()=>{await m.list();await m.press('#mapSideBody button',{hasText:'Lahku missioonilt'});await m.press('#mapSideBody button',{hasText:'Vajuta uuesti'});await m.until(()=>!test.mission.view);await m.map(false);await put(near)}
      await m.map(false);await put(near)
      let c=await card();if(c.acts[0]==='Jätka')await begin('Algusest');else await begin('Alusta')
      await put({x:-2518,z:-484});await m.until(()=>test.mission.view?.part===1,null,20000);await put({x:-2516,z:-490});ok('a step is really done',await m.until(()=>test.mission.view?.step===1,null,60000),await m.ev(()=>[test.mission.view?.step,test.mission.view?.part,test.mission.view?.s]));await m.wait(800);await leave()
      c=await card();ok('left half way: the card goes on or from the beginning, and says what is lost',c.acts[0]==='Jätka'&&c.acts[1]==='Algusest'&&/läheb senine koht kaduma/.test(c.text),c);await m.shot('12-again');ok('Jätka: at the step it was',await begin('Jätka')===1);await m.wait(500);await leave()
      await card();ok('Algusest: from the first step',await begin('Algusest')===0);await leave()
      await m.list();const g=m.page.locator('#mapSideBody button.row[data-start=story]').first();ok('Kuldne Tõuks has its chapters in the panel',await g.count()===1,await m.ev(()=>test.mapPanel.text().split('Kuldne Tõuks').pop().split('\n').slice(0,9)))
      if(await g.count()){await g.scrollIntoViewIfNeeded();await m.press(g);await m.wait(900);c=await m.card();ok('and its next place opens as a card',c?.acts.includes('Näita teed'),c);await m.shot('13-golden');await m.press('#tripCard button',{hasText:'Näita teed'});ok('with the way there',await m.ev(()=>!!test.trip.goal))}
    }
    await shut(m)
  }
  for(const [k,size] of [['port',[390,844]],['land',[844,390]]])if(has(k)){
    const m=await player('Jaan',size,true);await m.shot(k+'-1-hud');await m.map(true);await m.wait(1200);await m.shot(k+'-2-map')
    ok(k+': shut at first, the map is free',await m.ev(()=>test.mapPanel.shape)==='shut'&&(await m.place('me')).free&&await m.covered()<=(k==='land'?8:6),[await m.covered()],await m.ev(()=>document.getElementById('mapSideHead').innerText))
    if(k==='port'){
      const cdp=await m.page.context().newCDPSession(m.page),pull=async by=>{const r=await m.ev(()=>{const r=document.getElementById('mapSideHead').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}),send=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:r[0],y}]});await send('touchStart',r[1]);for(let i=1;i<=8;i++){await send('touchMove',r[1]-by*i/8);await m.wait(30)}await m.wait(300);await send('touchEnd');await m.wait(300);return m.ev(()=>test.mapPanel.shape)}
      ok('pulled up by a finger: half',await pull(330)==='half');const at=await m.place('me');ok('the player is over the sheet',at.free,at);await m.shot('port-3-half');ok('pulled further: whole',await pull(330)==='full');await m.shot('port-4-full');ok('and down again',await pull(-340)==='half')
    }else{await m.press('#mapRail button');const at=await m.place('me');ok('beside the map on its side',await m.ev(()=>test.mapPanel.shape)==='open'&&at.free,at);await m.shot('land-3-open')}
    const small=await m.ev(()=>[...document.querySelectorAll('#mapSide button')].filter(b=>b.getClientRects().length).map(b=>[b.textContent.slice(0,20),Math.round(b.offsetWidth),Math.round(b.offsetHeight)]).filter(b=>b[1]<44||b[2]<44));ok(k+': nothing under 44 px',!small.length,small)
    await named(m,'Hiidlase eksam').scrollIntoViewIfNeeded();await m.press(named(m,'Hiidlase eksam'));await m.wait(1200);const c=await m.card(),q=await m.place('missiooneksam');ok(k+': a tap gives the card and the sign is free',c?.name==='Hiidlase eksam'&&q.free,[c?.acts,q]);await m.shot(k+'-5-card')
    await m.press('#tripCard button',{hasText:'Näita teed'});await m.wait(2500);const a=await m.place('me'),b=await m.place('goal');ok(k+': the way is free from end to end',a.free&&b.free,[a,b]);await m.shot(k+'-6-way');await m.map(false)
    await shut(m)
  }
  if(has('party')){
    const a=await player('Mari',[1280,800]),b=await player('Jaan',[390,844],true)
    const phone=()=>b.ev(()=>[document.getElementById('unread').hidden,document.getElementById('unread').textContent].join()),before=await phone();await a.map(true);await a.press('#mapSideBody button',{hasText:'Brigaad'});await a.wait(1500);await a.press(a.page.locator('#brigaadApp .ph-row',{hasText:'Jaan'}).locator('button'));ok('invited from Brigaad, opened from the map',await b.until(()=>test.party.asks.length>0))
    await b.wait(700);ok('the map’s button says one waits',await b.ev(()=>document.querySelector('#mapButton .dot').textContent)==='1',await b.ev(()=>test.party.said()));await b.shot('party-1-asked')
    ok('and the phone’s own count is as it was',await phone()===before,[before,await phone()])
    await b.map(true);await b.wait(800);ok('the sheet is up with the invitation on top',await b.ev(()=>test.mapPanel.shape)==='half');await b.shot('party-2-sheet');await b.press('#mapSideBody button',{hasText:'Tulen'});ok('and is taken there',await b.until(()=>test.party.view?.members.length===2));await b.wait(800);await b.shot('party-3-in')
    await a.press('#phoneShut');await a.ev(()=>{ms.now.debug=true});await a.wait(1200);await a.map(true);await a.press(named(a,'Öövahetus'));await a.wait(400);await b.press(named(b,'Öövahetus'));await b.wait(500);const c=await b.card();ok('who does not lead is told who begins',/Alustab brigaadi vanem/.test(c?.text||''),c?.text);await b.press('#tripCard button',{hasText:'Sulge'});await b.map(false)
    await b.ev(()=>debug.teleport(900,900));await a.press('#tripCard button',{hasText:'Alusta'});ok('begun for both',await b.until(()=>!!test.mission.view)&&await a.until(()=>!!test.mission.view))
    await a.wait(1500);await b.map(true);await b.wait(900);await b.ev(()=>test.mapPanel.show('missions'));await b.wait(400);await b.shot('party-4-on');const on=await b.ev(()=>({inside:test.mission.inside(),text:test.mapPanel.text().split('\n').slice(0,9)}));ok('the other’s map shows it too',/Öövahetus/.test(on.text.join()),on)
    if(!on.inside){await b.press('#mapSideBody button',{hasText:'Mine brigaadi juurde'});ok('and brings them along',await b.until(()=>test.mission.inside()));await b.map(true);await b.ev(()=>test.mapPanel.show('missions'));await b.wait(400)}
    await b.press('#mapSideBody button',{hasText:'Lahku missioonilt'});await b.press('#mapSideBody button',{hasText:'Vajuta uuesti'});ok('one leaves, the other goes on',await b.until(()=>!test.mission.inside())&&await a.ev(()=>test.mission.inside()))
    await b.wait(900);const t=await b.ev(()=>test.mapPanel.text().split('\n').slice(0,9));ok('and may come back',t.includes('Mine brigaadi juurde'),t);await b.press('#mapSideBody button',{hasText:'Mine brigaadi juurde'});await b.wait(1500);ok('came back, or is told why not',await b.ev(()=>test.mission.inside()||test.mission.said().length>0),await b.ev(()=>[test.mission.inside(),test.mission.said()]))
    await shut(a);await shut(b)
  }
}catch(e){for(const [i,q] of pages.entries())await q.shot('failed-'+i).catch(()=>{});bad.push(e.message);console.log('✗ '+e.stack)}
await browser.close();console.log(bad.length?'BAD '+bad.length+': '+bad.join(' | '):'KORRAS');process.exitCode=bad.length?1:0
