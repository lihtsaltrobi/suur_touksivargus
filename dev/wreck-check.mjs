// B2212: looking for a wreck with a submarine in the running game, by the real keys, by touch and by a made-up controller. Two pages: the
// captain and one who rides along. The sonar finds it (the script listens as a player would: turns the beam, takes the bearing of the
// hard echo and tells the captain), the one at the window holds the lamp on the find, the grab brings it up, both get it once; the
// companion's page is loaded anew under water; a ferry comes over a boat just under the surface; then the captain alone.
//   MONEY_CREDIT_MAX=1000000 MONEY_EARN_BURST=9000000 (and the rest as in sub-check.mjs)
//   node dev/wreck-check.mjs http://127.0.0.1:8690 [folder for pictures] [--input keys|touch|pad] [--wreck jonnakas] [--alone] [--renderer own]
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {hand,plug} from './pad-hand.mjs'

const argv=process.argv.slice(2),take=(n,d)=>{const k=argv.indexOf('--'+n);return k<0?d:argv.splice(k,2)[1]}
const k0=argv.indexOf('--alone'),alone=k0>=0;if(alone)argv.splice(k0,1)
const input=take('input','keys'),renderer=take('renderer',''),which=take('wreck','jonnakas'),[url='http://127.0.0.1:8690',out='']=argv
if(out)mkdirSync(out,{recursive:true})
const socket=()=>{try{globalThis.sessionStorage.setItem('resume-test','1')}catch{}}
const {browser}=await launch(renderer&&renderer!=='webgl'?{webgpu:true}:{}),bad=[],sleep=ms=>new Promise(r=>setTimeout(r,ms))
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+input+' · '+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
const home=[-90,-1618]
const eyes=async page=>{await page.evaluate(async()=>{window.g=await import('./game.js');window.R=await import('./wreck-rules.js');window.__said=[];const el=document.querySelector('#toast');if(el)new MutationObserver(()=>{const t=el.textContent;if(t&&window.__said.at(-1)!==t)window.__said.push(t)}).observe(el,{childList:true,characterData:true,subtree:true});setInterval(()=>{if(globalThis.__cut?.active())globalThis.__cut.stop('check');g.p.input=g.net.now()},300)});await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})}
async function join(name,{touch=false,pad=false}={}){
  const wrap={newPage:async a=>(await browser.newContext(touch?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const side=await open(wrap,url,{...parseArgs(['--at','0,0','--time','13:00']),size:touch?[844,390]:[960,540],hud:true,'no-freeze':true,...renderer&&{renderer},init:pad?plug:socket},name),{page}=side
  if(pad)await page.addInitScript(socket)
  await eyes(page);await page.evaluate(([x,z])=>debug.teleport(x,z),home)
  await page.waitForFunction(([x,z])=>[...test.town.tiles.values()].filter(t=>t.built&&t.grid&&Math.hypot(t.x-x,t.z-z)<330).length>=2&&!debug.landing&&!test.loading?.active,home,{timeout:100000,polling:200})
  return side
}
const own=(page,type)=>page.evaluate(async type=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),say=async o=>{await wait(450);return new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was(m);res(m)};g.net.send({autod:o});setTimeout(()=>res({timeout:true}),4000)})}
  const {craftBy}=await import('./autod-rules.js'),c=craftBy[type];test.bank.purse.change(300000,'test');await wait(900)
  const b=await say({buy:{type,color:c.paints[0],price:c.price}});if(!b.bought)return b
  const q=test.own.place(type);if(!q)return {error:'no place'}
  const r=await say({call:{id:b.bought,x:q.x,y:q.y,z:q.z,a:q.a}});if(!r.called)return r
  await wait(500);Object.assign(g.p,{x:q.step.x,z:q.step.z,y:q.step.y});g.G.vy=0;g.net.update();await wait(1300);return {id:b.bought,step:q.step}
},type)
// The three ways to press: the key, the same key on the screen's button, the controller's button for it.
const padFor={KeyE:'X',KeyB:'Y',KeyR:'RB',Space:'A'}
const player=side=>{
  const {page}=side,mode=side.mode||'keys',h=mode==='pad'?hand(page):null
  const touch=(code,ms)=>page.evaluate(async([code,ms])=>{const el=document.querySelector('#pad [data-key="'+code+'"]')||(code==='KeyE'?document.querySelector('#pad .act'):null);if(!el)throw Error('no button '+code);const r=el.getBoundingClientRect();if(Math.min(r.width,r.height)<40)throw Error('too small '+code);const o={pointerId:9,pointerType:'touch',bubbles:true,cancelable:true,clientX:r.x+9,clientY:r.y+9};globalThis.Element.prototype.setPointerCapture=()=>{};el.dispatchEvent(new PointerEvent('pointerdown',o));await new Promise(q=>setTimeout(q,ms));(el.isConnected?el:document.body).dispatchEvent(new PointerEvent('pointerup',o));if(code==='KeyE')el.click()},[code,ms])
  const P={page,mode,
    async press(code){if(h)await h.press(padFor[code],120,250);else if(mode==='touch')await touch(code,90);else await page.keyboard.press(code,{delay:60});await sleep(350)},
    async hold(code,ms){if(h){const b={Space:'RT',ShiftLeft:'LT'}[code];if(b){await h.set(b,1);await sleep(ms);await h.set(b,0)}else await h.stick(code==='KeyD'?1:code==='KeyA'?-1:0,code==='KeyW'?-1:code==='KeyS'?1:0,ms)}
      else if(mode==='touch'&&/Space|Shift/.test(code))await touch(code,ms)
      else if(mode==='touch')await page.evaluate(async([u,v,ms])=>{const el=document.querySelector('#pad .stick'),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,f=(t,X,Y)=>el.dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:'touch',bubbles:true,cancelable:true,clientX:X,clientY:Y}));globalThis.Element.prototype.setPointerCapture=()=>{};f('pointerdown',x,y);f('pointermove',x+u*52,y+v*52);await new Promise(q=>setTimeout(q,ms));f('pointerup',x,y)},[code==='KeyD'?1:code==='KeyA'?-1:0,code==='KeyW'?-1:code==='KeyS'?1:0,ms])
      else{await page.keyboard.down(code);await sleep(ms);await page.keyboard.up(code)}},
    st:()=>page.evaluate(()=>{const m=test.subCrew.aboard(),b=g.G.boat;return m&&{...m,boat:b&&{x:b.x,z:b.z,a:b.a,d:b.dive.depth,air:b.dive.air},post:test.subCrew.crew.post,lit:test.subCrew.crew.lit,claw:{...test.subCrew.crew.claw},line:g.G.objective,programs:g.renderer.info?.programs?.length,calls:g.renderer.info?.render?.calls,deep:!!g.G.deep,wreck:g.net.state&&test.nature?.book?.('wreck')}}),
    said:()=>page.evaluate(()=>window.__said.splice(0)),
    shot:n=>out&&page.screenshot({path:`${out}/${input}-${n}.jpg`,type:'jpeg',quality:88})}
  return P
}
const put=(page,x,z,a,d)=>page.evaluate(([x,z,a,d])=>{const b=g.G.boat;Object.assign(b,{x,z,a,speed:0});b.dive.depth=d;b.dive.sink=0;b.dive.air=b.dive.power=1;g.net.update()},[x,z,a,d])
const until=async(f,ms,step=150)=>{const t=Date.now();for(;;){const v=await f();if(v||Date.now()-t>ms)return v;await sleep(step)}}
const W=async(page,id=which)=>page.evaluate(id=>JSON.parse(JSON.stringify(R.wrecks[id])),id)
// Listens as a player does: turns the beam in steps, keeps the strongest hard echo, turns back to it. {b: bearing, d}
async function search(P){
  await P.page.evaluate(()=>{test.subCrew.ear.marks.length=0})
  for(let k=0;k<26;k++){
    await P.hold('KeyD',300);await sleep(1300)
    const best=await P.page.evaluate(()=>{const m=test.subCrew.ear.marks.filter(q=>q.kind==='hard').sort((a,b)=>b.level-a.level)[0];return m&&{way:m.way,d:m.d,level:m.level}})
    if(best&&k%2){const m=await P.st();return {...best,b:Math.atan2(Math.sin(m.a-best.way),Math.cos(m.a-best.way))}}
  }
  return null
}

try{
const one=await join('Kapten',{touch:input==='touch',pad:input==='pad'});one.mode=input
const A=player(one);let B=null,two=null
if(!alone){two=await join('Kaaslane',{touch:input==='touch',pad:input==='pad'});two.mode=input;B=player(two)}
const mine=await own(one.page,'aknalaev');await A.press('KeyE');await sleep(900)
ok('the captain is aboard',!!(await A.st())?.captain,mine);const w=await W(one.page)
if(B){
  const at=await one.page.evaluate(()=>[g.p.x,g.p.y,g.p.z]);void at
  await two.page.evaluate(q=>{Object.assign(g.p,{x:q.x,z:q.z,y:q.y});g.G.vy=0;g.net.update()},mine.step);await sleep(1800)
  const hint=await two.page.evaluate(()=>g.G.action?.label||'');await B.press('KeyE');await sleep(1200);const s=await B.st();ok('the companion is aboard by the hint',s&&!s.captain,hint)
  console.log('  line: '+s?.line)
}
await one.page.evaluate(()=>test.deep.prepare());if(B)await two.page.evaluate(()=>test.deep.prepare())
await put(one.page,w.x+230,w.z+170,.4,0);await sleep(2500)
for(const P of [A,B])if(P)await P.page.waitForFunction(()=>test.deep.warm>=2,null,{timeout:60000}).catch(()=>ok('the deep is warm',false))
await sleep(3000)
// Minimap: far out nothing but sea.
const land=await one.page.evaluate(()=>{const c=document.querySelector('#map canvas,canvas#map,#minimap canvas,canvas#minimap');if(!c)return 'no map';const o=c.getContext('2d'),d=o.getImageData(c.width*.3,c.height*.2,c.width*.4,c.height*.2).data;let n=0,sea=0;for(let i=0;i<d.length;i+=4){n++;if(d[i+2]>d[i]+40)sea++}return Math.round(sea/n*100)});console.log('  sea on the minimap: '+land+' %')
await A.shot('surface')
const before=await A.st(),beforeB=B&&await B.st()
await A.said()
// Counted with the key held: the game's own seconds and pictures, as a starved page takes a step of at most a tenth of a second a picture.
const watch=()=>one.page.evaluate(()=>{const m=globalThis.__dive={n:0,held:0,from:g.G.elapsed,wall:performance.now(),far:0,posts:new Set()};const go=()=>{m.n++;if(g.G.keys.has('ShiftLeft')||g.G.keys.has('KeyF'))m.held++;m.far=Math.max(m.far,g.G.boat?.dive?.depth||0);m.posts.add(test.subCrew.crew.post+(g.G.bino?' bino':'')+(g.ui.still?' still':''));if(globalThis.__dive===m)requestAnimationFrame(go)};go()})
const seen=()=>one.page.evaluate(()=>{const m=globalThis.__dive;globalThis.__dive=null;return {pictures:m.n,held:m.held,game:+(g.G.elapsed-m.from).toFixed(1),wall:Math.round(performance.now()-m.wall)/1000,deepest:+m.far.toFixed(2),posts:[...m.posts]}})
let s;for(let i=0;i<3&&!s?.deep;i++){await watch();await A.hold('ShiftLeft',6200);await sleep(1500);s=await A.st();console.log('  dive '+(i+1)+': '+JSON.stringify(await seen()))}
ok('the first dive makes no new shader program',s.d!==0&&s.deep&&s.programs===before.programs,[before.programs,s.programs,s.depth]);if(B){const t=await B.st();ok('nor for the companion',t.deep&&t.programs===beforeB.programs,[beforeB.programs,t.programs])}
console.log('  draws below: '+s.calls)
const heard0=await one.page.evaluate(async()=>{const q=await import('./sound.js');return {ctx:!!q.audio(),at:Math.round(q.drownedAt())}});ok('the world sounds muffled below',heard0.at<700,heard0)

// The sonar: found by ear, told to the captain.
const S=B||A;await S.press('KeyR');s=await S.st();ok('R: at the sonar',s.post==='sonar',s.line);const heard=await search(S)
s=await S.st();const real=Math.atan2(-(w.x-s.x),-(w.z-s.z)),wreckAt=Math.hypot(w.x-s.x,w.z-s.z),off=heard&&Math.abs(Math.atan2(Math.sin(real-heard.way),Math.cos(real-heard.way)))
ok('the hard echo is the wreck',!!heard&&Math.abs(heard.d-wreckAt)<12&&off<.25,{heard,wreckAt,off});await S.shot('sonar')
if(B){
  await A.said();await sleep(1700)
  // Back onto the echo, so that the last thing heard is the wreck.
  await until(async()=>{const m=await S.st(),a=await S.page.evaluate(()=>test.subCrew.crew.sonar.a),d=Math.atan2(Math.sin(heard.b-a),Math.cos(heard.b-a));if(Math.abs(d)<.12)return true;await S.hold(d>0?'KeyD':'KeyA',Math.min(900,Math.abs(d)*1000));void m;return false},25000)
  await sleep(2600);await S.press('Space');const told=await until(async()=>(await A.said()).find(t=>/kaja/.test(t)),4000);ok('the captain hears where',/ees|vasak|parem|taga/.test(told||''),told)
}
// The captain goes there (put down beside it: the way there is only driving).
await put(one.page,w.find.x+Math.sin(.4)*12.5,w.find.z+Math.cos(.4)*12.5,.4,Math.min(w.floor-6.8,w.floor-w.find.up-4.5));await sleep(2500)
await until(()=>S.page.evaluate(id=>!!test.subCrew.lying.get(id)?.wreck?.visible,which),20000);await A.shot('above')
// The window: the lamp on the find.
const L=B||A;await L.press('KeyB');ok('B: at the window',(await L.st())?.post==='lamp',(await L.st())?.line)
await L.said();const aim=()=>L.page.evaluate(id=>{const m=test.subCrew.aboard(),f=R.wrecks[id].find,b=test.subCrew.C.bow(m.type),x=m.x-Math.sin(m.a)*b,z=m.z-Math.cos(m.a)*b,y=m.y+test.subCrew.C.lampUp,dx=f.x-x,dz=f.z-z,ty=test.sub.level(m.x,m.z)-R.wrecks[id].floor+f.up+.4,yaw=Math.atan2(-dx,-dz)-m.a;g.G.vehicleLook=Math.atan2(Math.sin(yaw),Math.cos(yaw));g.G.pitch=.12-Math.atan2(ty-y,Math.hypot(dx,dz))},which)
await sleep(600);await L.shot('window');ok('nothing is lit yet',(await L.st()).lit==='')
await aim();const lit=await until(async()=>{await aim();return (await L.st()).lit===which},9000);await L.shot('lit');ok('the lamp finds what lies there, both hear',lit&&(!B||await until(async()=>(await A.st()).lit===which,2000)),await L.said());if(B)await A.shot('lamp-from-outside')
// The boat over it, then the grab.
if(!B)await L.press('KeyB')
const over=async()=>{const m=await A.st(),bow=await A.page.evaluate(()=>test.subCrew.C.bow('aknalaev'));await put(one.page,w.find.x+Math.sin(m.a)*(bow+2.2)-Math.cos(m.a)*.9,w.find.z+Math.cos(m.a)*(bow+2.2)+Math.sin(m.a)*.9,m.a,m.boat.d)}
await over();await sleep(1500)
const H=A;await H.press('KeyR');if((await H.st()).post==='sonar')await H.press('KeyR');s=await H.st();ok('R again: the grab',s.post==='grab',s.line)
// Steered by the keys until it hangs over the thing.
await until(async()=>{const q=await H.page.evaluate(id=>{const m=test.subCrew.aboard(),f=R.wrecks[id].find,c=Math.cos(m.a),n=Math.sin(m.a),dx=f.x-m.x,dz=f.z-m.z;return {u:dx*c-dz*n-test.subCrew.crew.claw.u,v:-(dx*n+dz*c)-test.subCrew.C.bow(m.type)-test.subCrew.crew.claw.v}},which);if(Math.hypot(q.u,q.v)<.5)return true;const side=Math.abs(q.u)>Math.abs(q.v);await H.hold(side?q.u>0?'KeyD':'KeyA':q.v>0?'KeyW':'KeyS',Math.min(1500,Math.max(60,Math.max(Math.abs(q.u),Math.abs(q.v))/1.7*1000)));return false},25000)
await H.shot('grab-over');await H.said();if(B)await B.said();const purse=await H.page.evaluate(()=>test.bank.purse.value??test.bank.purse.money)
await H.press('Space');await until(async()=>(await H.st()).claw.state==='up',12000,60);await sleep(700);await H.shot('grab-find');if(B){await L.shot('grab-from-window');await sleep(500)}
const got=await until(async()=>(await H.page.evaluate(()=>window.__said.join('|'))).match(/Käes: .*?€\d+/)?.[0],6000);ok('it is brought up, with its euros',!!got,got||await H.said())
if(B)ok('the companion has it as well',!!await until(async()=>(await B.page.evaluate(()=>window.__said.join('|'))).match(/Käes: /),4000))
void purse;await sleep(5000);await H.said();await H.press('Space');await sleep(9000);ok('a second time there is nothing',!/Käes/.test((await H.said()).join('|')))
if(!alone){
  // The companion's page is loaded anew under water.
  await B.press('KeyB');await B.press('KeyB').catch(()=>{});await sleep(400);const was=await B.st();await sleep(1700)
  await two.page.evaluate(()=>history.replaceState(null,'','/?test'));await two.page.reload();await two.page.waitForFunction(()=>globalThis.test?.subCrew&&globalThis.test.bank,null,{timeout:60000});await eyes(two.page)
  const back=await until(async()=>{const q=await B.st();return q&&!q.captain&&q},30000);ok('the companion is aboard again after a reload under water',!!back&&back.id===was.id&&back.depth>4,back&&[back.depth,back.post,was.post])
  await until(()=>two.page.evaluate(()=>test.deep.warm>=2),30000);await sleep(1500);s=await B.st();ok('and sees the deep',!!s?.deep,s&&[s.deep,s.depth]);await B.shot('reloaded')
}
// A ferry over a boat that has only just gone under.
if((await A.st()).post)await A.press('KeyR')
s=await A.st();await put(one.page,s.x,s.z,s.a,3.2);await sleep(300)
await one.page.evaluate(async()=>{const l=(await import('./ships.js')).afloat();window.__ship={x:g.p.x,z:g.p.z,a:0,beam:26,length:180};l.push(l[0]?[window.__ship]:[window.__ship])})
await sleep(400);const roof=await one.page.evaluate(()=>test.sub.roof());await sleep(4500);s=await A.st();console.log('  under a ferry: roof '+roof+', depth '+s.boat.d.toFixed(1))
if(!alone){
  // Sunk at the shore: whoever was aboard is in the water at the surface, or on the land beside it.
  await put(one.page,-288,-1545,2.59,0);await sleep(1500);for(const P of [A,B])await P.page.waitForFunction(()=>!test.loading?.active&&!debug.landing,null,{timeout:60000});await sleep(3500)
  await one.page.evaluate(()=>{g.G.boat.wear=2.95;g.G.boat.speed=9});void A.hold('KeyW',2500);await until(async()=>!await one.page.evaluate(()=>!!g.G.boat),9000);await sleep(5000)
  for(const [n,P] of [['the captain',A],['the companion',B]]){const q=await P.page.evaluate(()=>({seat:!!g.p.seat,boat:!!g.G.boat,y:g.p.y,sea:test.sub.level(g.p.x,g.p.z),x:g.p.x,z:g.p.z,room:g.p.room,dead:!!g.p.dead,swims:!!g.p.swimming}));ok(n+' is out of the sunk boat',!q.seat&&!q.boat&&!q.dead&&q.room==='city'&&Math.abs(q.y-q.sea)<4,q)}
}
ok('no page errors',!one.errors?.length&&!two?.errors?.length,[one.errors,two?.errors])
}catch(e){ok('ran to the end',false,(e.stack||e.message).slice(0,600))}
finally{await browser.close()}
console.log(bad.length?'VIGA: '+bad.join('; '):'KORRAS');process.exit(bad.length?1:0)
