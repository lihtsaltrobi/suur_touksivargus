// B2426: somebody's car taken with real keys, a finger or a made-up controller, another player looking on, on a DEBUG=1 server:
//   node dev/carjack-play.mjs --url http://127.0.0.1:8692 --out .debug/carjack [--mode keys|touch|pad] [--mood scared] [--alone] [--race] [--renderer own|webgpu|webgl]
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
const shot=(page,n)=>page.screenshot({path:o.out+'/'+o.mode+(o.race?'-korraga':'')+'-'+n+'.jpg',type:'jpeg',quality:86})
try{
  const a=await enter(true),b=o.alone?null:await enter(false),both=[a,b].filter(Boolean),h=pad?hand(a):null
  for(const page of both)for(let i=0;i<40&&!await film(page);i++)await wait(400)
  const look=()=>a.evaluate(mood=>{const l=[];for(const t of g.town.tiles.values())for(const c of t.cars)if(!c.stolen&&!c.crash&&c.actor.parent&&c.actor.visible&&c.type==='Car'&&!c.police&&!c.mupo&&c.actor.position.y>-50&&rules.peopleOf(c).length===1&&rules.temper(c.id,rules.peopleOf(c)[0])===mood)l.push({id:c.id,d:Math.hypot(c.actor.position.x-g.p.x,c.actor.position.z-g.p.z)});return l.sort((a,b)=>a.d-b.d)[0]},o.mood)
  let c=null;for(let i=0;i<60&&!c;i++){c=await look();if(!c)await wait(700)}
  const hold=page=>page.evaluate(id=>{const c=test.carjack.find(id);if(!c)return null;c.hold=g.net.now()/1000+900;const q=c.actor.position;return {x:q.x,z:q.z,a:c.actor.rotation.y}},c.id)
  await hold(a);await wait(2500);let q=await hold(a);const at=(r,f)=>[q.x+Math.cos(q.a)*r-Math.sin(q.a)*f,q.z-Math.sin(q.a)*r-Math.cos(q.a)*f]
  // The one looks on from the pavement side behind, the other comes from the driver's side.
  if(b){await there(b,...at(o.race?3.2:5,o.race?0:-5));await film(b)}
  await there(a,...at(-5.2,-1.4));await film(a);for(const page of both)await hold(page);await wait(2500);q=await hold(a)
  const face=(page)=>page.evaluate(q=>{g.p.a=Math.atan2(-(q.x-g.p.x),-(q.z-g.p.z));g.G.pitch=.14},q);for(const page of both)await face(page)
  await wait(600);const before=await a.evaluate(()=>({x:g.p.x,z:g.p.z}))
  // Two or three steps on one's own feet.
  if(touch){const s=await a.locator('#pad .stick, #stick, .stick').first().boundingBox().catch(()=>null);if(s){const x=s.x+s.width/2,y=s.y+s.height/2,cdp=await a.context().newCDPSession(a),t=(type,yy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:yy}]});await t('touchStart',y);await t('touchMove',y-50);await wait(600);await t('touchEnd')}}
  else if(pad)await h.stick(0,-1,600);else{await a.keyboard.down('KeyW');await wait(600);await a.keyboard.up('KeyW')}
  await wait(700);const moved=await a.evaluate(b=>Math.hypot(g.p.x-b.x,g.p.z-b.z),before);console.log('kõndis',moved.toFixed(1),'m')
  let label=await a.evaluate(()=>g.G.action?.label)
  if(!/Varasta/.test(label||'')){const [x,z]=at(-3,-1);await a.evaluate(([x,z])=>{g.p.x=x;g.p.z=z},[x,z]);await wait(700);label=await a.evaluate(()=>g.G.action?.label)}
  must(/Varasta auto/.test(label||''),'nupp: '+label);await shot(a,'enne');if(b)await shot(b,'enne-teine')
  const act=page=>page!==a?page.keyboard.press('KeyE'):touch?a.locator('#pad .act').first().tap():pad?h.press('X'):a.keyboard.press('KeyE')
  const read=page=>page.evaluate(id=>{const s=test.carjack.scenes.get(id),m=[...test.carjack.crowd].filter(m=>m.id===id),c=test.carjack.find(id);return {own:!!test.carjack.own,ride:g.p.ride,rec:g.net.state['jack:'+id]?.by,rides:Object.keys(g.net.state).filter(k=>k==='ride:traffic:'+id).length,glass:c?(c.actor.userData.people||0)>>8:0,people:s?.people.map(q=>q.state+(q.fig?' '+q.fig.position.x.toFixed(1)+','+q.fig.position.z.toFixed(1):'')),crowd:m.map(m=>[+m.x.toFixed(2),+m.z.toFixed(2),m.did?.do]),me:g.net.id}},c.id)
  const began=Date.now();if(o.race)await Promise.all(both.map(act));else await act(a)
  const seen=[];for(const t of [500,1000,1500,2200,3200,5000]){
    await wait(Math.max(0,began+t-Date.now()));const r=await Promise.all(both.map(read));seen.push(r);console.log(t,JSON.stringify(r));await shot(a,String(t));if(b)await shot(b,t+'-teine')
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
