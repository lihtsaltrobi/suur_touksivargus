// B2443: a city bus taken at a stop with real keys, a finger or a made-up controller, another player looking on, on a DEBUG=1 server:
//   node dev/bus-take.mjs --url http://127.0.0.1:8688 --shots .debug/bus [--hand keys|touch|pad] [--players 2] [--troll] [--renderer own|webgpu|webgl] [--time 13:00]
//   … --film out.mp4 [--cam side|front|high|game] [--long 20] [--stills 1,4,8] [--mood scared|angry|pleading|holds]: picture by picture with a held clock (needs ffmpeg)
// Every page must show the same bus, the same people, each once and none of them in the bus. Invented players only.
import {parseArgs} from 'node:util'
import {spawn} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import {clock,held} from './held-clock.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8688'},shots:{type:'string',default:'.debug/bus'},hand:{type:'string',default:'keys'},players:{type:'string',default:'1'},troll:{type:'boolean'},
  renderer:{type:'string',default:''},time:{type:'string',default:'13:00'},film:{type:'string',default:''},cam:{type:'string',default:'side'},long:{type:'string',default:'20'},stills:{type:'string',default:''},mood:{type:'string',default:''},size:{type:'string',default:'960x540'},fps:{type:'string',default:'20'},tap:{type:'boolean'}}})
mkdirSync(o.shots,{recursive:true})
const {browser}=await launch({webgpu:!!o.renderer&&o.renderer!=='webgl'}),errors=[],touch=o.hand==='touch',pad=o.hand==='pad',wait=ms=>new Promise(r=>setTimeout(r,ms))
const deaf=`(${clock})();{const read=JSON.parse;JSON.parse=(s,...a)=>{const m=read(s,...a);if(window.__pc?.on&&m&&m.pong)delete m.pong;return m}}`
const must=(ok,text)=>{console.log(ok?'ok   ':'VIGA ',text);if(!ok)errors.push(text)}
async function enter(first){
  const {page}=await open({newPage:async a=>{const c=await browser.newContext({...a,...touch&&first?{hasTouch:true,isMobile:true}:{}});if(pad&&first)await c.addInitScript(plug);return c.newPage()}},o.url,
    {size:touch&&first?[844,390]:o.size.split('x').map(Number),season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:!o.film,...o.film?{init:deaf}:{},...o.renderer?{renderer:o.renderer}:{}},first?'võtja':'vaataja')
  page.on('crash',()=>errors.push('leht kukkus'));page.on('pageerror',e=>errors.push('leht: '+e.message));page.on('dialog',d=>d.dismiss());page.on('console',m=>{if(m.type()==='error'&&/threw/.test(m.text()))errors.push(m.text().slice(0,300))})
  await page.evaluate(async()=>{window.g=await import('./game.js');window.tr=await import('./transit.js');window.ru=await import('./bus-take-rules.js')});return page
}
const calm=async page=>{for(let i=0,n=0;i<400&&n<4;i++){n=await page.evaluate(()=>{const on=window.__cut?.active?.();if(on)window.__cut.stop('play');return !on&&!test.loading.shown&&debug.ready()})?n+1:0;await wait(200)}}
const there=(page,x,z)=>page.evaluate(async([x,z])=>{debug.teleport(x,z);for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));if(i>20&&debug.ready())break}},[x,z])
// A departure that comes to a stop near the middle of Tallinn in `from` to `to` seconds: {id, x, z, at}.
const coming=(page,from,to)=>page.evaluate(([from,to,troll,mood])=>{
  const t=g.town.transit.clock(),l=[]
  for(const r of g.town.transit.network.routes)if(r.mode===(troll?2:1)&&Math.hypot(r.line?.[0]?.[0]||0,0)<1e9)r.stops.forEach((d,i)=>{
    if(!i||i>=r.stops.length-2||r.jolts?.[i])return
    const q=tr.point(r,d);if(Math.hypot(q.x-900,q.z+300)>2600)return
    for(const a of tr.arrivals(r,i,t,2)){const k=tr.parseId(a.id).k;if(a.at-t>from&&a.at-t<to&&ru.takeable(r,k)&&(!mood||ru.moodOf(a.id)===mood))l.push({id:a.id,x:q.x,z:q.z,at:a.at,i,ref:r.ref,d:Math.hypot(q.x-900,q.z+300)})}
  });return l.sort((a,b)=>a.d-b.d)[0]||null},[from,to,!!o.troll,o.mood])
const bus=(page,id)=>page.evaluate(id=>{const v=g.town.transit.live.find(v=>v.id===id);return v&&{x:v.x,y:v.y,z:v.z,a:v.a,speed:v.speed,state:v.state,wait:v.wait,left:tr.point&&v.wait}},id)
const at=(q,x,z)=>[q.x+Math.cos(q.a)*x+Math.sin(q.a)*z,q.z-Math.sin(q.a)*x+Math.cos(q.a)*z]
const read=(page,id)=>page.evaluate(id=>{
  const s=test.busTake.scenes.get(id),base=s?.o||g.net.state['ride:bus:'+id],m=[...test.carjack.crowd].filter(m=>m.id===id),c=Math.cos(base?.a||0),n=Math.sin(base?.a||0),l=f=>{const x=f.position.x-base.x,z=f.position.z-base.z;return [+(x*c-z*n).toFixed(2),+(x*n+z*c).toFixed(2)]}
  const figs=[...m.map(m=>m.f),...s?[s.driver,...s.people].filter(q=>q.fig&&!q.free).map(q=>q.fig):[]];let close=9;for(let i=0;i<figs.length;i++)for(let j=0;j<i;j++)close=Math.min(close,Math.hypot(figs[i].position.x-figs[j].position.x,figs[i].position.z-figs[j].position.z))
  return {ride:g.p.ride,own:!!test.busTake.own,live:g.town.transit.live.some(v=>v.id===id),rec:g.net.state['bus:'+id]?.taken?'võetud':g.net.state['bus:'+id]?'käib':'',rides:g.G.rides.filter(v=>v.id==='bus:'+id).length+g.w.others.filter(q=>q.ride==='Bus'||q.ride==='Troll').length+(g.p.ride==='Bus'||g.p.ride==='Troll'?1:0),
    people:base?m.map(m=>[m.q.role||m.q.mood,...l(m.f),m.did?.do]):[],inDoor:s?[s.driver,...s.people].filter(q=>q.fig&&!q.free).length:0,close:+close.toFixed(2),wanted:g.w.wanted,doors:g.p.doors,toast:document.querySelector('#toast')?.textContent}},id)
const shot=(page,n)=>page.screenshot({path:o.shots+'/'+o.hand+(o.troll?'-troll':'')+(o.renderer?'-'+o.renderer:'')+'-'+n+'.jpg',type:'jpeg',quality:86})
let c=null,q=null
// Everybody at the stop before it comes; then it stands there.
async function meet(both){
  for(const page of both)await page.evaluate(()=>new Promise(r=>{const f=()=>g.town.transit.clock&&g.town.transit.network.routes.length?r():setTimeout(f,300);f()}))
  for(let n=0;n<6&&!q;n++){
    for(let i=0;i<60&&!c;i++){c=await coming(both[0],45,110);if(!c)await wait(2000)}
    if(!c)throw Error('no such bus')
    console.log('buss',c.ref,c.id,'peatuses',c.i,c.x.toFixed(0),c.z.toFixed(0))
    for(const page of both){await there(page,c.x+6,c.z+6);await calm(page)}
    for(let i=0;i<800;i++){const v=await bus(both[0],c.id);if(v&&v.state==='wait'&&v.speed<.05&&v.wait>3){q=v;break}if(v&&v.state==='wait'&&v.wait<=3&&i>5)break;await wait(150)}
    if(!q){console.log('jäi maha');c=null}
  }
  if(!q)throw Error('no bus stood')
}
try{
  const a=await enter(true),b=!o.film&&+o.players>1?await enter(false):null,both=[a,b].filter(Boolean),h=pad?hand(a):null
  for(const page of both)await calm(page)
  // The opening film begins at the first sign of a player, and takes every key until it is over.
  if(pad)await h.stick(0,-1,300);else await a.keyboard.press('KeyW')
  for(const page of both)for(let i=0;i<40&&!await page.evaluate(()=>{const on=window.__cut?.active?.();if(on)window.__cut.stop('play');return on});i++)await wait(400)
  for(const page of both)await calm(page)
  await meet(both)
  if(o.film)await filmed(a);else await played(a,b,both,h)
}catch(e){errors.push(e.stack?.split('\n').slice(0,2).join(' ')||e.message)}
console.log(errors.length?'VEAD: '+errors.join(' | '):'KORRAS');await browser.close();process.exit(errors.length?1:0)

async function played(a,b,both,h){
  const id=c.id,place=(page,x,z,look)=>page.evaluate(([x,z,a])=>{g.p.x=x;g.p.z=z;g.p.a=a;g.G.pitch=.14},[...at(q,x,z),q.a+look])
  await place(a,2.35,-4.4,Math.PI/2);if(b)await place(b,6.5,2.5,Math.PI/2+.5)
  let label='';for(let i=0,n=0;i<30&&n<2;i++){label=await a.evaluate(()=>g.G.action?.label);n=/hoia/i.test(label||'')?n+1:0;await wait(70)}
  must(/hoia: võta/i.test(label||''),'nupp: '+label);await shot(a,'enne')
  const finger=async(at,ms)=>{const s=await at.first().boundingBox(),cdp=await a.context().newCDPSession(a),t=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:s.x+s.width/2,y:s.y+s.height/2}]:[]});await t('touchStart',1);await wait(ms);await t('touchEnd')}
  // E at the door: a tap gets on, held it takes the bus.
  const e=async ms=>{
    if(touch)await finger(a.locator('#pad .act'),ms)
    else if(pad){await h.set('X',1);await wait(ms);await h.set('X',0)}else{await a.keyboard.down('KeyE');await wait(ms);await a.keyboard.up('KeyE')}}
  if(o.tap){await e(90);await wait(900);const on=await a.evaluate(()=>g.G.passenger?.id);must(on===id,'vajutus viib peale, mitte rooli: '+on);await shot(a,'peal');return}
  await a.evaluate(()=>{window.heard=[];for(const t of ['keydown','keyup'])window.addEventListener(t,e=>heard.push(t+' '+e.code+' · '+(g.G.action?.label||'ei midagi')),true)})
  await e(1300);const began=Date.now(),seen=[]
  if(!await a.evaluate(()=>!!test.busTake.own||!!g.p.ride))console.log('ei alanud:',JSON.stringify(await a.evaluate(()=>({heard,pad:test.gamepad.using,held:test.gamepad.held,modal:!!g.ui.modal,on:g.G.passenger?.id,label:g.G.action?.label,buttons:window.__pad?.buttons.map(b=>+b.pressed).join('')}))))
  for(const t of [300,1500,2500,3500,4500,6000,8500]){
    await wait(Math.max(0,began+t-Date.now()));const r=await Promise.all(both.map(p=>read(p,id)));seen.push(r);console.log(t,JSON.stringify(r))
    await shot(a,t);if(b)await shot(b,t+'-teine')
  }
  const end=seen.at(-1),kind=o.troll?'Troll':'Bus',size=await a.evaluate(id=>ru.riders(id).length,id)
  must(end[0].ride===kind,'roolis: '+end[0].ride);must(end.every(r=>!r.live&&r.rec==='võetud'),'liini buss on kõigil läinud');must(end.every(r=>r.rides===1),'buss on igal lehel üks: '+end.map(r=>r.rides))
  must(end.every(r=>r.inDoor===0),'keegi ei jäänud uksele');must(seen.some(r=>r[0].wanted>=19),'politsei: '+seen.map(r=>Math.round(r[0].wanted)))
  for(const r of seen)for(const [i,l] of r.entries()){for(const [who,x,z] of l.people)if(Math.abs(x)<1.27&&Math.abs(z)<6)errors.push('leht '+i+': '+who+' on bussi sees '+x+' '+z);if(l.close<.3)errors.push('leht '+i+': kaks inimest koos '+l.close)}
  must(end[0].people.length>=Math.min(5,size),'väljas '+end.map(r=>r.people.length)+' inimest, sees oli '+size+' ja juht')
  if(b){const near=end[0].people.filter(u=>end[1].people.some(v=>Math.hypot(u[1]-v[1],u[2]-v[2])<2)).length;must(near>=end[0].people.length-2,'mõlemal lehel samas kohas '+near+' / '+end[0].people.length)}
  // What it costs to draw: every mesh that shows, its people left out (docs/draws.md: 16 at most).
  const draws=await a.evaluate(()=>{const o=g.G.actors.get('me'),list=[];const go=(q,name)=>{if(!q.visible||q.userData.joints)return;if(q.isMesh||q.isPoints||q.isLine)list.push(q.userData.kind||q.name||q.geometry.type);for(const c of q.children)go(c)};go(o);return list})
  must(draws.length<=16,'joonistusi bussil: '+draws.length)
  // The doors by their own key, then off it goes, and it halts: who stayed gets out.
  const ends=async()=>a.evaluate(()=>!!g.p.doors)
  if(pad)await h.wheel('Uksed');else if(touch){await a.locator('.util .rest').first().tap({timeout:8000});await wait(600);await shot(a,'veel');await a.getByText('Uksed kinni').last().tap({timeout:8000,force:true});await wait(300)}else await a.keyboard.press('KeyL')
  await wait(500);must(!await ends(),'uksed kinni');const p0=await a.evaluate(()=>({x:g.p.x,z:g.p.z}))
  const drive=async ms=>{if(pad){await h.set('RT',1);await wait(ms);await h.set('RT',0)}else if(touch)await finger(a.locator('#pad button',{hasText:'Gaas'}),ms);else{await a.keyboard.down('KeyW');await wait(ms);await a.keyboard.up('KeyW')}}
  const stop=async ms=>{if(pad){await h.set('LT',1);for(let i=0;i<ms/100&&await a.evaluate(()=>g.p.speed>.3);i++)await wait(100);await h.set('LT',0)}else if(touch){for(let i=0;i<ms/300&&await a.evaluate(()=>g.p.speed>.5);i++)await finger(a.locator('#pad button',{hasText:'Käsi'}),250)}else{await a.evaluate(()=>g.w.keys.add('Space'));await wait(ms);await a.evaluate(()=>g.w.keys.delete('Space'))}}
  await drive(6500);await shot(a,'soidab');if(b)await shot(b,'soidab-teine');await stop(4500);for(let i=0;i<25&&await a.evaluate(()=>!!test.busTake.stay);i++)await wait(300);await wait(1500)
  const far=await a.evaluate(b=>Math.hypot(g.p.x-b.x,g.p.z-b.z),p0),s=await a.evaluate(()=>({stay:test.busTake.stay,doors:!!g.p.doors,speed:g.p.speed,x:g.p.x,z:g.p.z,wear:g.p.wear}))
  console.log('sõitis',far.toFixed(0),'m',JSON.stringify(s));must(far>10,'sõidab');if(far>30)must(!s.stay,'viimane väljus järgmises peatuses');await shot(a,'peatub')
  const word=await a.evaluate(([x,z])=>{const r=g.town.transit.network.routes.find(r=>r&&r.index===x),t=g.town.transit.clock();for(const d of r.stops.slice(z+2,z+5)){const q=tr.point(r,d),l=tr.board(g.town.transit.network.routes,q.x,q.z,t).filter(r=>r.lost?.length);if(l.length)return l.map(r=>({ref:r.ref,lost:r.lost,etas:r.etas}))}return []},[+id.split(':')[0],c.i]);must(word.length>0,'järgmiste peatuste tabloo: '+JSON.stringify(word))
}

// ---- One held picture after another.
async function filmed(a){
  const fps=+o.fps,id=c.id,cams={side:[8.5,-7.5,2.6],front:[3.4,-12.5,2],high:[10,0,7],door:[5.3,-2.9,2],night:[8.5,-9,2.4]},cam=cams[o.cam],[sx,sz]=at(q,2.5,-3.9)
  await a.evaluate(([p,cam,mid])=>{g.p.x=p[0];g.p.z=p[1];g.p.a=p[2];if(!cam)return
    const y=g.floor(cam[0],cam[1])+cam[2],ty=g.floor(mid[0],mid[1])+1.1,yaw=Math.atan2(-(mid[0]-cam[0]),-(mid[1]-cam[1])),pitch=Math.atan2(y-ty,Math.hypot(mid[0]-cam[0],mid[1]-cam[1]))
    window.__aim=()=>{g.camera.position.set(cam[0],y,cam[1]);g.camera.rotation.set(-pitch,yaw,0,'YXZ')};g.onFrame(502.1,()=>__aim?.());g.onFrame(505.9,()=>__aim?.())},
    [[sx,sz,q.a+Math.PI/2],cam&&[...at(q,cam[0],cam[1]),cam[2]],o.cam==='door'?at(q,.7,-4.85):at(q,1.4,-2)])
  await a.evaluate(id=>test.busTake.begin(id),id);await wait(350);await held(a)
  const still=o.stills?o.stills.split(',').map(Number):[];let k=0
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','23','-movflags','+faststart',o.film])
  for(let t=0;t<+o.long;t+=1/fps){
    await a.evaluate(ms=>{if(window.__cut?.active?.())window.__cut.stop('film');window.__pc.step(ms)},1000/fps);if(Math.round(t*fps)%5===0)await wait(20)
    if(t>+o.long-6&&!c.off){c.off=true;await a.evaluate(()=>{g.w.keys.add('KeyW')})}
    const s=await a.screenshot({type:'jpeg',quality:88});if(!ff.stdin.write(s))await new Promise(r=>ff.stdin.once('drain',r))
    if(k<still.length&&t>=still[k]){writeFileSync(o.film.replace(/\.mp4$/,'-'+String(still[k]).replace('.','_')+'.jpg'),s);console.log(still[k],JSON.stringify(await read(a,id)));k++}
  }
  ff.stdin.end();await new Promise(r=>ff.on('close',r));const end=await read(a,id);must(/Bus|Troll/.test(end.ride),'roolis: '+end.ride)
}
