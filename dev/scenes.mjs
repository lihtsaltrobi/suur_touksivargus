// B2013: the shared scenes on real pages: three pages (one a phone) and socket players see the same second of a scene; it is
// skipped by the keyboard, a gamepad and a finger; one page is loaded anew in the middle; the talk; the old single scenes.
//   node dev/scenes.mjs --url http://127.0.0.1:8900 [--renderer webgpu] [--shots dir] [--bots 3] [--part sync,skip,late,talk,phone,old]
// The server: DEBUG=1 GRAFFITI_DB=:memory: APARTMENT_DB=:memory:. All pages are in one browser.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {client} from './mission-client.mjs'
import {missionOf} from '../public/missions.js'
import {cpOf} from '../public/mission-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string'},renderer:{type:'string',default:'webgl'},shots:{type:'string'},bots:{type:'string',default:'3'},pages:{type:'string',default:'3'},part:{type:'string',default:'sync,skip,late,talk,phone,old'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],errors=[],def=missionOf('proov'),step=def.steps.findIndex(s=>s.scene),tag=Date.now().toString(36).slice(-3),want=new Set(o.part.split(','))
const say=(ok,t)=>{console.log((ok?'ok   ':'BAD  ')+t);if(!ok)bad.push(t);return ok}
const until=async(t,fn,ms=20000)=>{for(const end=Date.now()+ms;Date.now()<end;){if(await fn())return say(true,t);await sleep(80)}return say(false,t)}
if(o.shots)mkdirSync(o.shots,{recursive:true})
const picture=async(name,q)=>{if(o.shots){await q.page.bringToFront();await sleep(150);await q.page.screenshot({path:o.shots+'/'+name+'-'+q.name.slice(0,-3)+'.jpg',type:'jpeg',quality:90})}}
// Two pages of one browser take the whole graphics card and leave the third a frame a second, so each draws at most 15.
const init=()=>{/* in the page */const raf=globalThis.requestAnimationFrame.bind(globalThis),off=new Set();let last=-1e9,n=0;globalThis.requestAnimationFrame=f=>{const id=++n;raf(function g(t){if(off.delete(id))return;if(t===last||t-last>=62){last=t;f(t)}else raf(g)});return id};globalThis.cancelAnimationFrame=id=>{off.add(id)}}
const {browser}=await launch({webgpu:o.renderer==='webgpu'})
async function page(name,small,x){
  const wrap={newPage:async a=>(await browser.newContext(small?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const {page}=await open(wrap,o.url,{size:small?[390,844]:[900,560],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer,init},name)
  page.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  const q={name:name+tag,page,small}
  q.setup=()=>page.evaluate(async name=>{window.g=await import('./game.js');const c=await import('./cutscene.js');window.single=false;setInterval(()=>{if(c.active()&&!g.G.filming&&!window.single)c.stop('shots');g.p.input=g.net.now();g.p.name=name},200)},q.name)
  await q.setup()
  await page.evaluate(([x,z])=>debug.teleport(x,z),[def.start.x+x,def.start.z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:180000,polling:300})
  q.film=()=>page.evaluate(()=>({view:test.mission.view,on:test.missionScene.on,m:test.party.view?.m,act:test.cutscene.active,t:test.cutscene.t,film:!!g.G.filming,note:document.querySelector('#cutscene .skip span')?.textContent||'',sub:document.querySelector('#cutscene .sub span')?.textContent||''}))
  return q
}
const pages=[],bots=[]
try{
  for(const [i,[n,s]] of [['Mari',false],['Jaan',true],['Liis',false]].slice(0,+o.pages).entries())pages.push(await page(n,s,i))
  for(const [i,n] of ['Uku','Kati','Peep'].slice(0,+o.bots).entries())bots.push(await client(o.url,n+tag,{x:def.start.x+i,z:def.start.z+2,y:await pages[0].page.evaluate(()=>g.p.y)}))
  for(const b of bots)b.bot=false
  const rate=async()=>(await Promise.all(pages.map(q=>q.page.evaluate(async()=>{let n=0,on=true;setTimeout(()=>on=false,2000);const f=()=>{n++;if(on)requestAnimationFrame(f)};requestAnimationFrame(f);await new Promise(r=>setTimeout(r,2100));return n/2})))).join(', ')
  console.log('     frames a second: '+await rate())
  const lead=pages[0],show=async(on=true)=>{ // the scene anew; false: only the step before it
    await sleep(400) // the server takes one message in 0.3 s
    await lead.page.evaluate(([s])=>test.mission.send({test:{step:s}}),[on?step:0]);await sleep(150)
    if(on)await until('the scene is on for everybody',async()=>(await Promise.all(pages.map(q=>q.film()))).every(s=>s.act&&s.film),8000)
  }
  const gone=what=>until(what,async()=>{const l=await Promise.all(pages.map(q=>q.film()));return l.every(s=>!s.act&&!s.film)&&!l[0].view.film&&!!l[0].view.s},6000)
  const ids=[];for(const q of pages.slice(1))ids.push(await q.page.evaluate(()=>g.net.id))
  if(want.has('phone')){
    await lead.page.evaluate(()=>test.party.show());await sleep(900);await picture('kaart-missioonid',lead)
    say(await lead.page.evaluate(()=>!document.querySelector('#phoneApps button[data-app=story]')&&!!document.querySelector('#phoneApps button[data-app=brigaad]')),'the phone has Brigaad and no Lugu')
    await lead.page.locator('#mapSideBody button',{hasText:'Brigaad'}).first().click();await sleep(400);await picture('telefon-brigaad',lead)
    await lead.page.locator('#phoneBack').click();say(await lead.page.evaluate(()=>document.getElementById('atlas').open&&!g.phoneApp.open),'back leads from Brigaad to the map')
  }
  for(const [i,id] of ids.entries()){
    await lead.page.evaluate(id=>test.party.send({invite:id}),id);const q=pages[i+1];await until(q.name+' is asked',()=>q.page.evaluate(()=>test.party.asks.length>0))
    if(!i&&want.has('phone')){await q.page.evaluate(()=>test.party.show());await sleep(700);await picture('kaart-kutse',q)}
    await q.page.evaluate(()=>test.party.send({yes:test.party.asks[0].id}));await sleep(1700)
  }
  for(const b of bots){await lead.page.evaluate(id=>test.party.send({invite:id}),b.id);await until(b.name+' is asked',()=>b.asks.length>0);b.send({party:{yes:b.asks[0].id}});await sleep(1700)}
  if(want.has('phone')){
    for(const q of pages)await q.page.evaluate(()=>test.party.hide())
    if(pages[1]){const q=pages[1];await q.page.evaluate(()=>test.party.show());await sleep(700);await picture('kaart-koos',q);await q.page.evaluate(()=>test.party.hide())}
  }else for(const q of pages)await q.page.evaluate(()=>test.party.hide())
  await lead.page.evaluate(()=>test.mission.start('proov'));await until('the mission is on',async()=>!!(await lead.film()).view)
  await lead.page.evaluate(()=>test.mission.send({test:{free:true}}));await sleep(600)
  if(want.has('talk')){
    await until('the first line is said, over a head and as a subtitle',()=>lead.page.evaluate(()=>!!test.missionTalk.said.talk));await lead.page.evaluate(()=>{const c=test.missionTalk.stood[0];g.p.x=c.x+3;g.p.z=c.z+3.5;g.p.a=Math.atan2(g.p.x-c.x,g.p.z-c.z)});await sleep(500);
    await until('a bubble over the one who speaks',()=>lead.page.evaluate(()=>[...document.querySelectorAll('.chatsBubble')].some(b=>!b.hidden)),6000)
    await picture('jutt',lead)
    if(pages[1])await picture('jutt',pages[1])
    const x=await lead.page.evaluate(async()=>{const x=g.p.x,z=g.p.z;g.G.keys.add('KeyW');await new Promise(r=>setTimeout(r,900));g.G.keys.delete('KeyW');return Math.hypot(g.p.x-x,g.p.z-z)});say(x>1,'one walks on meanwhile: '+x.toFixed(1)+' m')
  }
  if(want.has('sync')){
    for(const q of pages)await q.page.bringToFront();await show();const at=(await lead.film()).view.film.at
    // Every page's own second of the scene against the one clock of this computer, sampled at each frame; then the frames' own places.
    const l=await Promise.all(pages.map(q=>q.page.evaluate(async at=>{const l=[];for(const end=Date.now()+5000;Date.now()<end;){await new Promise(r=>requestAnimationFrame(r));if(test.cutscene.active&&test.cutscene.t>0)l.push(Date.now()-at-test.cutscene.t*1000)}l.sort((a,b)=>a-b);return {n:l.length,mid:Math.round(l[l.length>>1]),most:Math.round(l.at(-1)),off:Math.round(g.net.now()-Date.now())}},at)))
    for(const [i,r] of l.entries())console.log('     '+pages[i].name+': '+r.n+' frames in 5 s, off the clock by '+r.mid+' ms (at most '+r.most+'), its clock '+r.off+' ms')
    const mids=l.map(r=>r.mid),spread=Math.max(...mids)-Math.min(...mids);say(l.every(r=>r.n>5)&&spread<=150,'the pages see the same moment, '+spread+' ms apart')
    for(const q of pages)await picture('stseen',q)
    say((await lead.film()).view.film.cast.length===pages.length+bots.length,'all '+(pages.length+bots.length)+' stand in it');await sleep(4500);await picture('stseen2',lead);await picture('stseen2',pages.at(-1))
    await until('it ends by itself',async()=>!(await lead.film()).view.film,30000);await gone('and everybody plays on')
  }
  if(want.has('skip')){
    const key=async q=>{await q.page.keyboard.down('Escape');await sleep(900);await q.page.keyboard.up('Escape')}
    const pad=async q=>{
      await q.page.evaluate(()=>{const buttons=Array.from({length:17},()=>({pressed:false,value:0}));window.fake={connected:true,mapping:'standard',id:'Xbox test',axes:[0,0,0,0],buttons};navigator.getGamepads=()=>[window.fake]});await sleep(500)
      if((await q.film()).act)console.log('     with a gamepad it says: '+(await q.film()).note)
      await q.page.evaluate(()=>{fake.buttons[0]={pressed:true,value:1}});await sleep(1300);await q.page.evaluate(()=>{fake.buttons[0]={pressed:false,value:0}});await sleep(200);await q.page.evaluate(()=>{navigator.getGamepads=()=>[]})
    }
    const finger=async q=>{const c=await q.page.context().newCDPSession(q.page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:180,y:400}]});await sleep(1000);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
    const how=[['keyboard',key],['finger',finger],['gamepad',pad]].slice(0,pages.length)
    const all=pages.length+bots.length,need=(all>>1)+1;await show();await sleep(2500)
    for(const [i,[n,fn]] of how.entries()){
      await pages[i].page.bringToFront();await fn(pages[i]);await sleep(300);const s=await lead.film(),v=s.view.film
      if(i+1<need)say(v?.votes===i+1&&v.need===need,'the '+n+' asks to skip: '+v?.votes+'/'+v?.need+' · '+s.note);if(!i){await picture('vahele',pages[0]);if(pages[1])await picture('vahele',pages[1])}
    }
    for(const b of bots.slice(0,Math.max(0,need-how.length)))b.skips=true
    await gone('more than half: it is skipped for all');for(const b of bots)b.skips=false
  }
  if(want.has('late')&&pages.length>1){
    const q=pages.at(-1);await show();await sleep(1000);await q.page.bringToFront()
    await q.page.evaluate(()=>sessionStorage.setItem('resume-test','1'));await q.page.addInitScript(()=>{history.replaceState=()=>{}});await q.page.goto(o.url+'/?test',{waitUntil:'commit'})
    await until('the scene goes on without the page that is gone',async()=>{const f=(await lead.film()).view.film;return !f||f.who.length<f.cast.length})
    for(const end=Date.now()+150e3;Date.now()<end;await sleep(400))if(await q.page.evaluate(n=>{if(window.test?.w?.net?.online&&test.mission?.view)return true;const b=document.querySelector('#joinWin[data-scene=back] .go'),i=document.querySelector('#joinWin #nickname');if(b?.offsetParent)b.click();else if(i?.offsetParent&&!window.joined){window.joined=1;i.value=n;i.form.requestSubmit()}return false},q.name).catch(()=>false))break
    await until('back, it is told two sentences and sees no scene',()=>q.page.evaluate(()=>/^Lugu seni/.test(test.missionTalk.said.told)&&!test.cutscene.active&&!test.loading.active),60000);await picture('hiljem',q);await q.setup()
    await until('the scene is over for the others',async()=>!(await lead.film()).view.film,30000)
  }
  if(want.has('phone')){await lead.page.bringToFront();await lead.page.evaluate(()=>test.party.show());await sleep(700);await picture('kaart-praegu',lead);await lead.page.evaluate(()=>test.party.hide())}
  if(want.has('old')){
    const q=lead;await q.page.bringToFront();await q.page.evaluate(()=>test.mission.leave());await sleep(600)
    say(await q.page.evaluate(()=>{window.single=true;return test.story.play('intro')}),'a scene of one\'s own still starts');await sleep(3500);await picture('vana',q)
    const s=await q.film();say(s.act&&!s.film&&s.t>2&&!!s.sub,'and runs: '+s.t.toFixed(1)+' s · '+s.sub+' · '+s.note)
    await q.page.keyboard.down('Space');await sleep(1000);await q.page.keyboard.up('Space');say(!(await q.film()).act&&await q.page.evaluate(()=>test.story.last)==='intro:skip','skipped by holding the key')
  }
  for(const q of pages){const h=await q.page.evaluate(()=>[test.hooks.failed,test.hooks.disabled,test.renderer.isWebGPURenderer?'WebGPU':'WebGL']);say(!h[0]&&!h[1],q.name+' '+h[2]+': no hook failed')}
}catch(e){say(false,e.stack)}
for(const b of bots)b.close()
await browser.close()
if(errors.length)console.log('page errors:\n'+[...new Set(errors)].join('\n'))
console.log(bad.length||errors.length?'VIGU '+(bad.length+errors.length):'KORRAS');process.exit(bad.length||errors.length?1:0)
