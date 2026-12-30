// B2034: plays the tournament before the Viru Gate on a DEBUG server and takes pictures: node dev/turniir-check.mjs URL OUT part…
// parts: look (the ground, the poses of a show held at chosen seconds, what the people cost to draw), knight (a bout against a
// knight with real keys), two (two pages: the same show, and a bout against each other), touch, pad. Invented players only.
import {join as path} from 'node:path'
import {mkdirSync} from 'node:fs'
import {launch} from './shots.mjs'
const [url='http://127.0.0.1:8576',dir='.debug/turniir',...parts]=process.argv.slice(2),all=parts.length?parts:['look','knight','two','touch','pad']
mkdirSync(dir,{recursive:true})
const {browser}=await launch(),errors=[]
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const landed=page=>page.waitForFunction(()=>!test.loading.active&&test.w.p.y>-50&&!debug.landing,null,{timeout:90000}).then(()=>wait(700))
// The opening film comes when it comes: Escape held while one plays, as a player skips it.
async function film(page){
  for(let i=0;i<6&&await page.evaluate(()=>window.__cut.active());i++){await page.keyboard.down('Escape');await wait(2600);await page.keyboard.up('Escape');await wait(400)}
}
async function enter(name,size=[1280,720],more={},init=null){
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},...more}),page=await ctx.newPage()
  page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(name+': '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text().slice(0,300))})
  await page.addInitScript(()=>{try{localStorage.setItem('renderer','webgl')}catch{}})
  if(init)await page.addInitScript(init)
  await page.goto(url+'/?test');await page.locator('#nickname').fill(name)
  await page.locator('#join button[type=submit]').click();await page.waitForFunction(()=>window.test?.w?.net?.online&&window.test?.turniir)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:120000})
  await page.evaluate(async()=>{window.__cut=await import('./cutscene.js');window.__asks=()=>!!test.question.open;let was=100;window.__harm=[];setInterval(()=>{const h=test.stats?.health??test.w.stats?.health;if(h<was)window.__harm.push([was,h,Math.round(test.w.p.x),Math.round(test.w.p.z),test.town?.current(test.w.p.x,test.w.p.z)?.height(test.w.p.x,test.w.p.z),test.w.p.y]);was=h},100)})
  await page.waitForFunction(()=>window.__cut.active(),null,{timeout:45000}).catch(()=>{});await film(page)
  await page.evaluate(()=>{const q=test.turniir.R.world(4.4,-3.6);test.w.warp(q.x,q.z,2.4);test.w.p.y=test.w.ground(q)+.09})
  await page.waitForFunction(()=>Object.keys(test.turniir.made?.people||{}).length>=3)
  await wait(1500);await landed(page);return page
}
const shot=async(page,name)=>{if(await page.evaluate(()=>window.__cut.active()))console.log('A FILM IS ON in',name);await page.waitForFunction(()=>!test.loading.active,null,{timeout:60000}).catch(()=>{});await page.screenshot({path:path(dir,name+'.png')});console.log('picture',path(dir,name+'.png'))}
const state=page=>page.evaluate(()=>{const b=test.turniir.bout;return b&&{n:b.n,win:b.win,why:b.why,life:b.f.map(f=>f.life),last:b.last,left:b.start-test.w.net.now()}})
if(all.includes('look')){
  const page=await enter('Turnija')
  console.log('costs',JSON.stringify(await page.evaluate(async()=>(await import('./draw-cost.js')).costs((await import('./game.js')).scene,test.w.p,30).slice(0,14).map(({name,draws,loose})=>({name,draws,loose})))))
  const fly=(u,v,h,tu,tv,th)=>page.evaluate(a=>{const [u,v,h,tu,tv,th]=a,{R}=test.turniir,q=R.world(u,v),t=R.world(tu,tv),g=test.town.height(q.x,q.z),d=Math.hypot(t.x-q.x,t.z-q.z);debug.flyMode(true,{x:q.x,y:g+h,z:q.z,yaw:Math.atan2(q.x-t.x,q.z-t.z),pitch:Math.atan2(h-th,d)})},[u,v,h,tu,tv,th])
  await fly(8.5,-5.5,4.6,0,0,.6);await page.evaluate(()=>test.turniir.hold(-10,7));await page.waitForFunction(()=>document.querySelector('#loading')?.hidden);await wait(5000);await shot(page,'ground')
  const seconds=await page.evaluate(()=>{const p=test.turniir.R.plan(7),of=r=>p.beats.find(b=>b.r===r)?.t;return {bow:5.5,wind:p.beats[0].t-.12,hit:of('hit')+.03,parry:of('parry')+.03,block:of('block')+.02,end:p.over+3}})
  // How near the blade comes to the axis of the other's trunk as a stroke lands, and how high it is there.
  for(const id of [7,8,12])console.log('blade to trunk, m, show',id,JSON.stringify(await page.evaluate(async id=>{
    const {R,made}=test.turniir,two=['raudrein','plekkpeeter'].map(k=>made.people[k]),out=[],frame=()=>new Promise(r=>requestAnimationFrame(r))
    for(const b of R.plan(id).beats){
      let best=9,high=0
      test.turniir.hold(b.t+.001,id);for(let k=0;k<4;k++)await frame()
      const s=two[b.i].own.sword,o=two[1-b.i].g.position;s.updateWorldMatrix(true,false)
      for(let k=0;k<=20;k++){const q=o.clone().set(0,0,-.2-.0445*k).applyMatrix4(s.matrixWorld),d=Math.hypot(q.x-o.x,q.z-o.z);if(d<best){best=d;high=q.y-o.y}}
      out.push(b.r+(b.quick?' quick ':' ')+best.toFixed(2)+' at '+high.toFixed(2))
    }
    return out
  },id)))
  await fly(.5,4.2,2,0,0,1.15);{const t=await page.evaluate(()=>test.turniir.R.plan(7).beats.find(b=>b.r==='hit').t);await page.evaluate(t=>test.turniir.hold(t+.03,7),t);await wait(1500);await shot(page,'pose-hit-back')}
  await fly(.4,-3.4,1.8,0,0,1.15)
  for(const [k,t] of Object.entries(seconds)){if(!Number.isFinite(t))continue;await page.evaluate(t=>test.turniir.hold(t,7),t);await wait(1600);await shot(page,'pose-'+k)}
  await page.context().close()
}
// warp() puts the player at height 0, eight metres over the square: the ground's own height, or they fall and lie there.
const place=(page,u,v)=>page.evaluate(([u,v])=>{const {R}=test.turniir,q=R.world(u,v),h=R.world(R.herald.u,R.herald.v);test.w.warp(q.x,q.z,Math.atan2(q.x-h.x,q.z-h.z));test.w.p.y=test.w.ground(q)+.09},[u,v])
// The herald asked with E and answered with the digit; waits while a show is on or near.
async function ask(page,digit,pad=null){
  for(let i=0;i<40;i++){
    const free=await page.evaluate(()=>{const {R}=test.turniir,now=test.w.net.now();return !test.turniir.show()&&R.nextShow(now,test.w.net.epoch).start-now>115e3&&!test.turniir.bout})
    if(free)break;if(!i)console.log('waiting for a show to pass');await wait(6000)
  }
  await film(page);await place(page,4.6,-3.3);await wait(900);await landed(page)
  // On a controller: the square talks, the cross takes the first answer.
  if(pad){await shot(page,'pad-prompt');await pad(2);await page.waitForFunction(()=>document.querySelector('#choose'));await wait(1200);await shot(page,'pad-herald');await pad(0);return wait(400)}
  await page.waitForFunction(()=>/Räägi/.test(test.w.action?.label||document.querySelector('#prompt')?.textContent||''),null,{timeout:20000}).catch(()=>{})
  await page.keyboard.press('KeyE')
  await page.waitForFunction(()=>window.__asks(),null,{timeout:15000}).catch(async e=>{await shot(page,'no-offer');console.log(JSON.stringify(await page.evaluate(()=>({at:[test.w.p.x,test.w.p.z],room:test.w.p.room,film:window.__cut.active(),people:Object.fromEntries(Object.entries(test.turniir.made?.people||{}).map(([k,o])=>[k,Math.hypot(o.g.position.x-test.w.p.x,o.g.position.z-test.w.p.z).toFixed(1)])),prompt:document.querySelector('#prompt')?.innerText}))));console.log('errors',errors.join(' | '),'talk',await page.evaluate(()=>{try{test.turniir.talk();return 'open '+test.question.open?.title+' choose '+!!document.querySelector('#choose')}catch(e){return e.stack}}),'action',await page.evaluate(async()=>{const {G,ui}=await import('./game.js');return JSON.stringify({key:G.action?.key,modal:ui.modal,held:[...G.keys]})}));await browser.close();throw e})
  if(digit===1)await shot(page,'herald') // (a question takes no answer in its first moment)
  await wait(900);await page.keyboard.press('Digit'+digit);await wait(400)
}
// One hand on real inputs: forward until near, then strokes; the shield while the other's stroke is on its way.
async function fight(page,how,{until=95e3,shield=true,pictures=''}={}){
  const seen={},took=new Set(),t0=Date.now();let up=false,go=false
  while(Date.now()-t0<until){
    const s=await page.evaluate(()=>{const b=test.turniir.bout;if(!b)return null;const i=b.f.findIndex(f=>f.id===test.w.net.id),o=b.f[1-i],now=test.w.net.now(),q=o.knight!==undefined?o:test.w.net.players.find(p=>p.id===o.id)||o
      return {over:!!b.over,on:now>=b.start,d:Math.hypot(q.x-test.w.p.x,q.z-test.w.p.z),danger:o.act?.k==='cut'&&now-o.act.t<520,counter:now<b.f[i].counter,last:b.last,mine:b.last?.by===i,life:b.f.map(f=>f.life)}})
    if(!s||s.over)break
    if(s.last&&!seen[s.last.n]){seen[s.last.n]=(s.mine?'my ':'his ')+s.last.r;const k=seen[s.last.n].replace(' ','-');if(pictures&&!took.has(k)){took.add(k);await shot(page,pictures+'-'+k)}}
    if(s.on){
      if(go!==s.d>1.8){go=!go;await how.walk(go)}
      if(shield&&up!==s.danger&&!s.counter){up=!up;await how.guard(up)}
      if(!up&&s.d<2.05)await how.cut()
    }
    await wait(60)
  }
  if(go)await how.walk(false);if(up)await how.guard(false)
  return Object.values(seen)
}
const keys=page=>({walk:on=>page.keyboard[on?'down':'up']('KeyW'),guard:on=>page.keyboard[on?'down':'up']('KeyZ'),cut:()=>page.keyboard.press('KeyF')})
const purse=page=>page.evaluate(()=>test.bank?.purse?.cash??null)
if(all.includes('knight')){
  const page=await enter('Turnija'),cash=await purse(page);await ask(page,1);await wait(1500);await shot(page,'knight-start');console.log('costs in a bout',JSON.stringify(await page.evaluate(async()=>(await import('./draw-cost.js')).costs((await import('./game.js')).scene,test.w.p,12).slice(0,8).map(({name,draws,loose})=>({name,draws,loose})))),'the gear alone',await page.evaluate(()=>{const e=[...test.turniir.made.gears.values()][0];let n=0;for(const o of [e.sword,e.shield])o.traverse(q=>{if(q.isMesh)n++});return n}));console.log('joined',JSON.stringify(await state(page)))
  console.log('harm so far',JSON.stringify(await page.evaluate(()=>window.__harm)));const list=await fight(page,keys(page),{pictures:'knight'});await wait(2500);await shot(page,'knight-end');console.log('knight bout',list.join(', '),JSON.stringify(await state(page)),'cash',cash,'to',await purse(page))
  await page.context().close()
}
if(all.includes('two')){
  const a=await enter('Turnija'),b=await enter('Vastane');await place(b,-4.2,-3.4)
  await ask(a,2);await wait(600);await ask(b,2);await wait(4300);console.log('both',JSON.stringify([await state(a),await state(b)]))
  const [x,y]=await Promise.all([fight(a,keys(a),{pictures:'pvp'}),fight(b,keys(b),{shield:false})]);await wait(2200)
  await shot(a,'pvp-end-a');await shot(b,'pvp-end-b');console.log('harm',JSON.stringify([await a.evaluate(()=>window.__harm),await b.evaluate(()=>window.__harm)]));console.log('a saw',x.join(', '),'| b saw',y.join(', '),JSON.stringify([await state(a),await state(b)]))
  await b.context().close();await a.context().close()
}
if(all.includes('show')){
  const a=await enter('Turnija'),b=await enter('Vastane');await place(b,-3,-3.6);await place(a,3,-3.6)
  const left=await a.evaluate(()=>{const {R}=test.turniir,now=test.w.net.now();return R.showAt(now,test.w.net.epoch)?0:R.nextShow(now,test.w.net.epoch).start-now});console.log('show in',Math.round(left/1000),'s')
  if(left>1800e3)console.log('too far off');else{
    await wait(Math.max(0,left-3000));const see=q=>q.evaluate(()=>new Promise(done=>{const n=test.w.net,at=Math.ceil(n.now()/1000)*1000+1000,go=()=>{if(n.now()<at)return requestAnimationFrame(go);const s=test.turniir.show(),m=test.turniir.made.people;done({at,id:s?.id,t:s&&+s.t.toFixed(2),red:[m.raudrein.g.position.x,m.raudrein.g.position.z].map(v=>+v.toFixed(2)),blue:[m.plekkpeeter.g.position.x,m.plekkpeeter.g.position.z].map(v=>+v.toFixed(2)),line:document.querySelector('#objective')?.textContent})};go()}))
    for(let i=0;i<7;i++){const two=await Promise.all([see(a),see(b)]);console.log(JSON.stringify(two));if(i===2){await Promise.all([shot(a,'show-a'),shot(b,'show-b')])}await wait(6000)}
  }
  await b.context().close();await a.context().close()
}
if(all.includes('touch')){
  const page=await enter('Turnija',[844,390],{hasTouch:true,isMobile:true});await ask(page,1);await wait(4200);await shot(page,'touch')
  const cdp=await page.context().newCDPSession(page),spots=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.cluster button')].map(b=>{const r=b.getBoundingClientRect();return [b.textContent.trim(),{x:r.x+r.width/2,y:r.y+r.height/2}]})));console.log('buttons',Object.keys(spots).join(', '))
  const held=new Map(),send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...held.values()]}),down=async(id,q)=>{held.set(id,{...q,id});await send('touchStart')},up=async id=>{held.delete(id);await send(held.size?'touchMove':'touchEnd')}
  const stick={x:110,y:300},cut=spots['Löö'],guard=spots['Tõrju']
  const how={walk:async on=>{if(!on)return up(1);await down(1,stick);held.set(1,{x:110,y:240,id:1});await send('touchMove')},guard:on=>on?down(2,guard):up(2),cut:async()=>{await down(3,cut);await wait(40);await up(3)}}
  console.log('touch bout',(await fight(page,how,{pictures:'touch'})).join(', '),JSON.stringify(await state(page)));await page.context().close()
}
if(all.includes('pad')){
  const page=await enter('Turnija',[1280,720],{},()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));window.__pad={id:'Controller (check)',connected:true,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[{...window.__pad,timestamp:performance.now()}]})
  const press=(i,on)=>page.evaluate(([i,on])=>{window.__pad.buttons[i]={pressed:on,value:on?1:0}},[i,on])
  const tap=async i=>{await press(i,true);await wait(120);await press(i,false);await wait(120)}
  await tap(12);await ask(page,1,tap);await wait(4200);await shot(page,'pad')
  const how={walk:on=>page.evaluate(on=>{window.__pad.axes=[0,on?-1:0,0,0]},on),guard:on=>press(6,on),cut:async()=>{await press(7,true);await wait(50);await press(7,false)}}
  console.log('pad bout',(await fight(page,how,{pictures:'pad'})).join(', '),JSON.stringify(await state(page)));await page.context().close()
}
// A bout left hanging by a server that begins anew: it says RESTART NOW when it is time to do so by hand.
if(parts.includes('restart')){
  const page=await enter('Turnija');await ask(page,1);await wait(5000);console.log('RESTART NOW',JSON.stringify(await state(page)))
  await page.waitForFunction(()=>!test.w.net.online,null,{timeout:60000});await page.waitForFunction(()=>test.w.net.online,null,{timeout:90000});await wait(2500)
  console.log('after',JSON.stringify({bout:await state(page),line:await page.evaluate(()=>document.querySelector('#objective')?.textContent),gear:await page.evaluate(()=>test.turniir.made?.gears.size),fence:await page.evaluate(async()=>!!(await import('./game.js')).G.fence)}));await page.context().close()
}
if(errors.length)console.log('errors',[...new Set(errors)].slice(0,12).join('\n'))
await browser.close()
