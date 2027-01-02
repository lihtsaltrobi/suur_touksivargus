// B2426: somebody's car taken with real keys, a finger or a made-up controller, another player looking on, on a DEBUG=1 server:
//   node dev/carjack-play.mjs --url http://127.0.0.1:8692 --out .debug/carjack [--mode keys|touch|pad] [--mood scared|fights] [--alone] [--race] [--renderer own|webgpu|webgl]
// Two pages of one world. Both must show the same car, the same people, each of them once. --race: both press at the same moment and one gets it.
// Invented players only. The films are dev/carjack-film.mjs.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8692'},out:{type:'string',default:'.debug/carjack'},mode:{type:'string',default:'keys'},mood:{type:'string',default:'scared'},alone:{type:'boolean'},race:{type:'boolean'},renderer:{type:'string'}}})
mkdirSync(o.out,{recursive:true})
const {browser}=await launch({webgpu:!!o.renderer&&o.renderer!=='webgl'}),errors=[],touch=o.mode==='touch',pad=o.mode==='pad',wait=ms=>new Promise(r=>setTimeout(r,ms))
const must=(ok,text)=>{console.log(ok?'ok   ':'VIGA ',text);if(!ok)errors.push(text)}
async function enter(first){
  const {page}=await open({newPage:async a=>{const c=await browser.newContext({...a,...touch&&first?{hasTouch:true,isMobile:true}:{}});if(pad&&first)await c.addInitScript(plug);return c.newPage()}},o.url,
    {size:touch&&first?[844,390]:[960,540],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,...o.renderer?{renderer:o.renderer}:{}},first?'võtja':'vaataja')
  page.on('pageerror',e=>errors.push('leht: '+e.message));page.on('dialog',d=>d.dismiss());page.on('console',m=>{if(m.type()==='error'&&/threw/.test(m.text()))errors.push(m.text().slice(0,300))})
  await page.evaluate(async()=>{window.g=await import('./game.js');window.rules=await import('./car-people-rules.js')});return page
}
const film=page=>page.evaluate(()=>{const on=window.__cut?.active?.();if(on)window.__cut.stop('play');return on})
const there=(page,x,z)=>page.evaluate(async([x,z])=>{debug.teleport(x,z);for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));if(i>20&&debug.ready())break}},[x,z])
// Keys wait behind the loading screen and under the opening film, which may begin late: no hand presses anything before both are over.
const clear=async page=>{for(let i=0,calm=0;i<160&&calm<4;i++){calm=await page.evaluate(()=>{const on=window.__cut?.active?.();if(on)window.__cut.stop('play');return !on&&!test.loading.shown&&debug.ready()})?calm+1:0;await wait(250)}}
const shot=(page,n)=>page.screenshot({path:o.out+'/'+o.mode+(o.race?'-korraga':'')+'-'+n+'.jpg',type:'jpeg',quality:86})
try{
  const a=await enter(true),b=o.alone?null:await enter(false),both=[a,b].filter(Boolean),h=pad?hand(a):null
  for(const page of both)for(let i=0;i<40&&!await film(page);i++)await wait(400)
  const tried=[],look=()=>a.evaluate(([mood,tried])=>{const l=[];for(const t of g.town.tiles.values())for(const c of t.cars)if(!tried.includes(c.id)&&!c.stolen&&!c.crash&&c.actor.parent&&c.actor.visible&&c.type==='Car'&&!c.police&&!c.mupo&&c.actor.position.y>-50&&rules.peopleOf(c).length===1&&rules.temper(c.id,rules.peopleOf(c)[0])===mood)l.push({id:c.id,d:Math.hypot(c.actor.position.x-g.p.x,c.actor.position.z-g.p.z)});return l.sort((a,b)=>a.d-b.d)[0]},[o.mood,tried])
  const hold=page=>page.evaluate(id=>{const c=test.carjack.find(id);if(!c)return null;c.hold=g.net.now()/1000+900;const q=c.actor.position;return q.y<-50?null:{x:q.x,z:q.z,a:c.actor.rotation.y}},c.id)
  const at=(r,f)=>[q.x+Math.cos(q.a)*r-Math.sin(q.a)*f,q.z-Math.sin(q.a)*r-Math.cos(q.a)*f]
  // The first of these places beside the car that sees the driver's door, with its camera four metres behind.
  const seeing=list=>a.evaluate(async([list,door])=>{const {inside}=await import('./city.js');return list.find(([x,z])=>{for(let u=0;u<=1.7;u+=.04){const X=door[0]+(x-door[0])*u,Z=door[1]+(z-door[1])*u;if(g.G.walls.some(b=>b.h>g.p.y+1&&inside(b,X,Z,.5)))return false}return true})||list[0]},[list.map(w=>at(...w)),at(-2,0)])
  // It is made to stand, and they come to it: the one who looks on from behind (a fight: from the front on the driver's side, where it is), the other from the driver's side. One that drove off the map meanwhile: another.
  let c=null,q=null
  for(let n=0;n<5&&!q;n++){
    c=null;for(let i=0;i<60&&!c;i++){c=await look();if(!c){if(i%15===14)await there(a,...[[700,-500],[-900,300],[1500,500]][(i-14)/15%3]);await wait(700)}}
    if(!c)throw Error('no such car near')
    tried.push(c.id)
    await hold(a);await wait(2500);q=await hold(a);if(!q)continue
    await there(a,...at(-5.2,-1.4));await clear(a);await hold(a);await wait(1500);q=await hold(a);if(!q)continue
    if(b){await there(b,...await seeing(o.mood==='fights'?[[-4,6],[-5.5,4.5],[-3,7],[-6,1.5],[-4,-7],[-1.5,8]]:o.race?[[3.2,0]]:[[5,-5]]));await clear(b);await hold(b);await wait(1500);q=await hold(b)&&await hold(a)}
  }
  if(!q)throw Error('no car stays')
  const face=(page)=>page.evaluate(q=>{g.p.a=Math.atan2(-(q.x-g.p.x),-(q.z-g.p.z));g.G.pitch=.14},q);for(const page of both)await face(page)
  for(const page of both)await clear(page)
  await wait(600);const before=await a.evaluate(()=>({x:g.p.x,z:g.p.z}))
  // Two or three steps on one's own feet.
  if(touch){const s=await a.locator('#pad .stick, #stick, .stick').first().boundingBox().catch(()=>null);if(s){const x=s.x+s.width/2,y=s.y+s.height/2,cdp=await a.context().newCDPSession(a),t=(type,yy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:yy}]});await t('touchStart',y);await t('touchMove',y-50);await wait(600);await t('touchEnd')}}
  else if(pad)await h.stick(0,-1,600);else{await a.keyboard.down('KeyW');await wait(600);await a.keyboard.up('KeyW')}
  await wait(700);const moved=await a.evaluate(b=>Math.hypot(g.p.x-b.x,g.p.z-b.z),before);console.log('kõndis',moved.toFixed(1),'m')
  // How far the steps took them goes by the pictures a second: the rest is made up here, to well within reach, and the offer has to stand.
  const near=()=>a.evaluate(id=>{const q=test.carjack.find(id).actor.position;return Math.hypot(q.x-g.p.x,q.z-g.p.z)},c.id)
  if(await near()>2.7){const [x,z]=at(-2.3,-.6);await a.evaluate(([x,z])=>{g.p.x=x;g.p.z=z},[x,z]);await wait(700)}
  let label='';for(let i=0,calm=0;i<40&&calm<3;i++){label=await a.evaluate(()=>g.G.action?.label);calm=/Varasta/.test(label||'')?calm+1:0;await wait(150)}
  must(/Varasta auto/.test(label||''),'nupp: '+label);await shot(a,'enne');if(b)await shot(b,'enne-teine')
  const act=page=>page!==a?page.keyboard.press('KeyE'):touch?a.locator('#pad .act').first().tap():pad?h.press('X'):a.keyboard.press('KeyE')
  const read=page=>page.evaluate(id=>{const s=test.carjack.scenes.get(id),m=[...test.carjack.crowd].filter(m=>m.id===id),c=test.carjack.find(id);return {own:!!test.carjack.own,...s?.fight?.q.fig&&{fighter:[+s.fight.q.fig.position.x.toFixed(2),+s.fight.q.fig.position.z.toFixed(2)],health:Math.round(g.w.stats?.health??0)},ride:g.p.ride,rec:g.net.state['jack:'+id]?.by,rides:Object.keys(g.net.state).filter(k=>k==='ride:traffic:'+id).length,glass:c?(c.actor.userData.people||0)>>8:0,people:s?.people.map(q=>q.state+(q.fig?' '+q.fig.position.x.toFixed(1)+','+q.fig.position.z.toFixed(1):'')),crowd:m.map(m=>[+m.x.toFixed(2),+m.z.toFixed(2),m.did?.do]),me:g.net.id}},c.id)
  await a.evaluate(()=>{window.heard=[];window.addEventListener('keydown',e=>heard.push(e.code+' · '+(g.G.action?.label||'ei midagi')),true)})
  const began=Date.now();if(o.race)await Promise.all(both.map(act));else await act(a)
  const seen=[];for(const t of [500,1000,1500,2200,3200,5000]){
    await wait(Math.max(0,began+t-Date.now()));const r=await Promise.all(both.map(read));seen.push(r);console.log(t,JSON.stringify(r));
    if(t===1000&&r.every(r=>!r.own&&!r.ride&&!r.rec))console.log('ei alanud:',JSON.stringify(await a.evaluate(()=>({heard,offer:g.G.action?.label,loading:test.loading.shown,film:!!window.__cut?.active?.(),toast:document.querySelector('#toast')?.innerText}))));
    await shot(a,String(t));if(b)await shot(b,t+'-teine')
  }
  // He stood up to them: the one who looks on sees the same man at the same place; three kicks with the real key, and the car is there to be taken.
  if(o.mood==='fights'){
    const f=seen.at(-1);must(f.every(r=>r.fighter&&!r.ride&&!r.glass),'igal lehel üks juht väljas ja vastu, auto tühi')
    if(b&&f.every(r=>r.fighter))must(Math.hypot(f[0].fighter[0]-f[1].fighter[0],f[0].fighter[1]-f[1].fighter[1])<1.5,'vastane mõlemal lehel samas kohas, vahe '+Math.hypot(f[0].fighter[0]-f[1].fighter[0],f[0].fighter[1]-f[1].fighter[1]).toFixed(2)+' m')
    await a.evaluate(()=>{g.w.fists=true});let kicks=0
    for(;kicks<16&&await a.evaluate(id=>{const f=test.carjack.scenes.get(id)?.fight?.q.fig;if(!f)return false;g.p.a=Math.atan2(-(f.position.x-g.p.x),-(f.position.z-g.p.z));return true},c.id);kicks++){await wait(60);await a.keyboard.press('KeyK');await wait(750);if(kicks===1){await shot(a,'vastu');if(b)await shot(b,'vastu-teine')}}
    await wait(900);const r=await Promise.all(both.map(read));console.log('pärast',kicks,'lööki',JSON.stringify(r));must(r.every(r=>!r.fighter&&r.crowd.length===1),'maha löödud, igal lehel üks juht')
    await shot(a,'maas');if(b)await shot(b,'maas-teine')
    const [x,z]=at(-2.3,-.6);await a.evaluate(([x,z])=>{g.p.x=x;g.p.z=z},[x,z]);await wait(900);await act(a);await wait(3500);seen.push(await Promise.all(both.map(read)))
  }
  const end=seen.at(-1),rides=end.filter(r=>r.ride==='Car').length
  must(rides===1,'autos istub üks: '+end.map(r=>r.ride||'jalgsi'));must(end.every(r=>r.rides===1),'auto on ühe võtja oma')
  must(end.every(r=>r.crowd.length===1),'igal lehel üks juht väljas: '+end.map(r=>r.crowd.length))
  if(b){const [u,v]=end.map(r=>r.crowd[0]);must(u&&v&&Math.hypot(u[0]-v[0],u[1]-v[1])<1.5,'mõlemal lehel samas kohas, vahe '+(u&&v?Math.hypot(u[0]-v[0],u[1]-v[1]).toFixed(2):'?')+' m')}
  // And off it goes.
  const d=end[0].ride?a:b,p0=await d.evaluate(()=>({x:g.p.x,z:g.p.z}))
  if(d===a&&pad){await h.set('RT',1);await wait(3000);await h.set('RT',0)}
  else if(d===a&&touch)await d.evaluate(()=>{g.w.keys?.add?.('KeyW')}),await wait(3000)
  else{await d.keyboard.down('KeyW');await wait(3000);await d.keyboard.up('KeyW')}
  const far=await d.evaluate(b=>Math.hypot(g.p.x-b.x,g.p.z-b.z),p0);must(far>2,'sõidab: '+far.toFixed(1)+' m');await shot(a,'soidab');if(b)await shot(b,'soidab-teine')
  console.log(JSON.stringify(await Promise.all(both.map(read))))
}catch(e){errors.push(e.message)}
console.log(errors.length?'VEAD: '+errors.join(' | '):'KORRAS');await browser.close();process.exit(errors.length?1:0)
