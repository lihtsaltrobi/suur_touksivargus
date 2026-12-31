// B2079: a friend rides along in a helicopter and in a boat, two pages: one flies and sails, the other boards by the hint (E, a
// finger or a made-up controller), is carried without a jerk, cannot get out in the air, gets out on the ground, the shore or in the water, and is set
// down safely when the pilot crashes, sinks or is gone. Before that he walks at a parked helicopter and onto a boat's deck.
//   (server: DEBUG=1 MONEY_CREDIT_MAX=1000000 MONEY_EARN_BURST=9000000, both databases :memory:)
//   node dev/craft-mates-check.mjs http://127.0.0.1:9110 [folder for pictures] [--input keys|touch|pad]
import {boughtHeli} from './salon-buy.mjs'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {hand,plug} from './pad-hand.mjs'

const argv=process.argv.slice(2),k=argv.indexOf('--input'),input=k<0?'keys':argv.splice(k,2)[1],[url='http://127.0.0.1:9110',out='']=argv
if(out)mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now()
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
const home=[-90,-1618]
async function join(name,kind){
  const touch=kind==='touch',wrap={newPage:async a=>(await browser.newContext(touch?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const side=await open(wrap,url,{...parseArgs(['--at','0,0']),size:touch?[844,390]:[1280,720],hud:true,'no-freeze':true,init:kind==='pad'?plug:undefined},name),{page}=side
  await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())window.__cut.stop('check');g.p.input=g.net.now()},300)})
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  await page.evaluate(([x,z])=>debug.teleport(x,z),home)
  await page.waitForFunction(([x,z])=>[...test.town.tiles.values()].filter(t=>t.built&&t.grid&&Math.hypot(t.x-x,t.z-z)<330).length>=2&&!debug.landing&&!test.loading?.active,home,{timeout:100000,polling:200})
  return side
}
const [A,B]=await Promise.all([join('piloot'),join('kaaslane',input)]),a=A.page,b=B.page,h=input==='pad'?hand(b):null
const shot=(page,n)=>out&&page.screenshot({path:`${out}/${input}-${n}.jpg`,type:'jpeg',quality:88})
const press=()=>h?h.press('X',120,250):input==='touch'?b.locator('#pad .act').tap():b.keyboard.press('KeyE')
const send=(page,o)=>page.evaluate(async o=>{await new Promise(r=>setTimeout(r,700));return new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was?.(m);res(m)};g.net.send({autod:o});setTimeout(()=>res(null),3000)})},o)
const me=page=>page.evaluate(()=>({x:g.p.x,y:g.p.y,z:g.p.z,seat:g.p.seat||null,swim:!!g.p.swimming,floor:g.floor(g.p.x,g.p.z),water:!!g.town.water(g.p.x,g.p.z),wall:g.G.walls.some(w=>Math.hypot(w.x-g.p.x,w.z-g.p.z)<.1),fall:g.p.fall?g.net.now()-g.p.fall:null,hint:g.G.action?.text||g.G.action?.label||'',room:g.p.room}))
const until=async(f,ms=6000)=>{const t=Date.now();let v;while(!(v=await f())&&Date.now()-t<ms)await sleep(150);return v}
const put=(page,q)=>page.evaluate(q=>{Object.assign(g.p,q);g.G.vy=0;g.net.update()},q)
// Far away: as the game itself moves one, waiting for the ground there. Put down where nothing is loaded yet one falls when it comes, and may
// die of it: so a friend was once found at the hospital in the middle of the check.
const far=(page,[x,z])=>page.evaluate(async([x,z])=>{debug.teleport(x,z);const t=performance.now();while(performance.now()-t<20000&&(debug.landing||!test.town.current(x,z)?.grid))await new Promise(r=>setTimeout(r,150))},[x,z])
const pilotId=await a.evaluate(()=>g.net.id),mateId=await b.evaluate(()=>g.net.id)
// How the ride looks in a page over a while: the friend's place in the craft (must not change), and the craft's steps from frame to frame.
const ride=(page,pid,mid,ms=2500)=>page.evaluate(([pid,mid,ms])=>new Promise(res=>{
  const at=id=>g.G.actors.get(id===g.net.id?'me':id),t0=performance.now(),l=[]
  const f=()=>{const c=at(pid),m=at(mid),t=performance.now();if(c&&m){const s=Math.sin(c.rotation.y),k=Math.cos(c.rotation.y),dx=m.position.x-c.position.x,dz=m.position.z-c.position.z,cam=g.camera.position;l.push({t,x:c.position.x,y:c.position.y,z:c.position.z,u:dx*k-dz*s,v:dx*s+dz*k,h:m.position.y-c.position.y-(c.boat?.position.y||0),c:Math.hypot(cam.x-c.position.x,cam.y-c.position.y,cam.z-c.position.z)})}
    if(t-t0<ms)requestAnimationFrame(f);else{
      const span=k=>+(Math.max(...l.map(q=>q[k]))-Math.min(...l.map(q=>q[k]))).toFixed(3)
      // The speed over each half of a fifth of a second against the whole: a jerk shows as a jump, a stop or a step back.
      const v=[];for(let i=1;i<l.length;i++){const d=l[i].t-l[i-1].t;if(d>4)v.push(Math.hypot(l[i].x-l[i-1].x,l[i].y-l[i-1].y,l[i].z-l[i-1].z)/d*1000)}
      const mean=v.reduce((a,b)=>a+b,0)/v.length;let jump=0,at=1;for(let i=1;i<l.length;i++){const j=Math.hypot(l[i].x-l[i-1].x,l[i].y-l[i-1].y,l[i].z-l[i-1].z)-mean*(l[i].t-l[i-1].t)/1000;if(j>jump){jump=j;at=i}}
      const around=l.slice(Math.max(1,at-4),at+4).map((q,i,a)=>i?[Math.round(q.t-a[i-1].t),+Math.hypot(q.x-a[i-1].x,q.z-a[i-1].z).toFixed(2)]:null).slice(1)
      res({frames:l.length,side:span('u'),along:span('v'),high:span('h'),camera:span('c'),mean:+mean.toFixed(1),jump:+jump.toFixed(2),around,gone:Math.round(Math.hypot(l.at(-1).x-l[0].x,l.at(-1).z-l[0].z))})}}
  requestAnimationFrame(f)
}),[pid,mid,ms])
const calm=r=>r.frames>15&&r.side<.03&&r.along<.05&&r.high<.05
try{
  await a.evaluate(()=>test.bank.purse.change(60000,'test'));await sleep(700)
  const buy=async type=>{if(type==='kiil5'){const m=await boughtHeli(a,type);if(!m.bought)console.log('buy',JSON.stringify(m).slice(0,300));return m.bought} // B2344
    const [price,color]=await a.evaluate(async t=>{const c=(await import('./autod-rules.js')).craftBy[t];return [c.price,c.paints[0]]},type);const m=await send(a,{buy:{type,color,price,key:'k'+Math.random().toString(36).slice(2,12)}});if(!m?.bought)console.log('buy',JSON.stringify(m)?.slice(0,300));return m?.bought}
  const bring=async(id,type)=>{const q=await a.evaluate(([t,id])=>{const q=test.own.place(t,g.p,id);return q&&{x:q.x,y:q.y,z:q.z,a:q.a}},[type,id]);if(q&&type==='kiil5')q.a=Math.PI;await send(a,{call:{id,...q}});await sleep(500);return until(()=>b.evaluate(id=>{const v=g.net.state['craft:'+id];return v&&!(v.wear>=3)&&!v.owner?v:null},id))}
  const heli=await buy('kiil5');if(!heli)throw Error('not bought '+await a.evaluate(()=>test.bank.purse.cash))
  const v=await bring(heli,'kiil5');if(!v)throw Error('no helicopter')
  // At the cabin on foot: from the side, straight at it.
  const side=(v,d)=>({x:v.x+Math.cos(v.a)*d,z:v.z-Math.sin(v.a)*d,y:v.y+.1,a:v.a+Math.PI/2})
  await put(b,side(v,4));await sleep(1200);await shot(b,'heli-standing')
  await b.evaluate(()=>dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true})));await sleep(2600);await b.evaluate(()=>dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true})))
  let q=await me(b);const near=Math.hypot(q.x-v.x,q.z-v.z);ok('one does not walk through a parked helicopter',near>1&&near<3&&Math.abs(q.y-v.y)<.6,+near.toFixed(2))
  const enter=async()=>{await until(async()=>{await put(a,side(v,-2.8));await sleep(600);return /lenda/.test((await me(a)).hint)},12000);for(let i=0;i<3;i++){await a.keyboard.press('KeyE');if(await until(()=>a.evaluate(()=>!!g.G.heli),2500))return true}return false}
  ok('the pilot is in',await enter())
  await put(b,side(v,3));q=await until(async()=>{const q=await me(b);return /kaasa/.test(q.hint)&&q},9000)||await me(b)
  ok('the hint offers to come along',/kaasa/.test(q.hint),q.hint);await shot(b,'heli-hint');await press()
  const aboard=()=>until(async()=>(await me(b)).seat);ok('the friend is in',await aboard())
  const fly=async(f,ms)=>{await a.keyboard.down(f);await sleep(ms);await a.keyboard.up(f)}
  await fly('Space',8500);await a.keyboard.down('KeyW');await sleep(900);await a.keyboard.down('KeyA')
  const [ra,rb]=await Promise.all([ride(a,pilotId,mateId),ride(b,pilotId,mateId)]);await shot(b,'heli-ride');await shot(a,'heli-pilot');await a.keyboard.up('KeyA');await a.keyboard.up('KeyW')
  ok('in the air, for the pilot: the friend keeps the seat',calm(ra),ra);ok('for the friend: the seat holds, the flight is even',calm(rb)&&rb.jump<rb.mean*.1+.3,rb)
  await press();await sleep(700);q=await me(b);ok('no way out in the air',!!q.seat&&/Maandu/.test(q.hint),[q.hint,Math.round(q.y-q.floor)])
  const down=async()=>{for(let i=0;i<16&&!await a.evaluate(()=>!!g.G.heli?.landed);i++)await fly('ShiftLeft',900);await sleep(900)}
  const safe=q=>!q.seat&&q.room==='city'&&Math.abs(q.y-q.floor)<(q.water?1.2:.6)||!q.seat&&q.y>q.floor&&q.y-q.floor<30&&!q.water // on a roof
  await a.evaluate(v=>Object.assign(test.heli.at,{x:v.x,z:v.z,vx:0,vz:0}),v);await sleep(600) // back over where it stood
  await down();await press();await sleep(1200);q=await me(b);ok('out on the ground',safe(q)&&!q.water,q)
  // Crash: both fall, on the ground.
  const again=async()=>{const w=await a.evaluate(()=>({x:g.p.x,y:g.p.y,z:g.p.z,a:g.p.a}));await put(b,{...side(w,3),y:w.y+.1});await until(async()=>/kaasa/.test((await me(b)).hint),9000);await press();return aboard()}
  ok('in again',await again());await b.evaluate(()=>{window.__toasts=[];new MutationObserver(()=>{const t=document.querySelector('#toast')?.innerText;if(t&&__toasts.at(-1)!==t)__toasts.push(t)}).observe(document.body,{subtree:true,childList:true,characterData:true})});await fly('Space',4000);await a.evaluate(()=>test.heli.leave(true));q=await until(async()=>{const q=await me(b);return !q.seat&&q},4000)||await me(b);await sleep(1500);const r=await me(b)
  ok('a crash throws the friend out, on the ground',!!q&&!q.seat&&q.fall!=null&&safe(r),[Math.round(q.y-q.floor),q.fall,await b.evaluate(()=>window.__toasts)])
  // The boat: a deck to stand on, over its side aboard.
  const boat=await buy('kaater');await until(()=>a.evaluate(()=>!g.p.dead&&!g.p.fall),20000);await far(a,home);await sleep(1500);const u=await bring(boat,'kaater');if(!u)throw Error('no boat')
  await put(b,{x:u.x,z:u.z,y:u.y+1.2});await sleep(1800);q=await me(b);ok('one stands on a boat\'s deck, dry',!q.swim&&Math.abs(q.y-u.y)<.35,[+(q.y-u.y).toFixed(2),q.swim]);await shot(b,'boat-deck')
  const step=await a.evaluate(async v=>{const {stepFrom}=await import('./own-place-rules.js');const q=stepFrom(v,v.y,test.own.ground());return q&&{x:q.x,y:q.y,z:q.z}},u)
  await put(b,step);await until(async()=>{await put(a,step);await sleep(600);return /Astu paati/.test((await me(a)).hint)},15000);await a.keyboard.press('KeyE');ok('the sailor is in',await until(()=>a.evaluate(()=>!!g.G.boat)))
  await until(async()=>/kaasa/.test((await me(b)).hint),9000);await shot(b,'boat-hint');await press();ok('the friend is in the boat',await aboard())
  await a.evaluate(()=>Object.assign(test.boats.at,{x:-150,z:-2300,a:0}));await sleep(3000) // out on the open bay
  await a.keyboard.down('KeyW');await sleep(2500);await a.keyboard.down('KeyA');const [sa,sb]=await Promise.all([ride(a,pilotId,mateId),ride(b,pilotId,mateId)]);await shot(b,'boat-ride');await shot(a,'boat-sailor');await a.keyboard.up('KeyA');await sleep(1500);await a.keyboard.up('KeyW')
  ok('sailing, for the sailor',calm(sa),sa);ok('sailing, for the friend',calm(sb)&&sb.jump<sb.mean*.1+.3&&sb.mean>4,sb)
  await sleep(6500);await press();await sleep(1200);q=await me(b);ok('over the side at sea: in the water beside it',!q.seat&&q.water&&q.swim,q)
  await until(async()=>/kaasa/.test((await me(b)).hint),6000);await press();ok('and out of the water into it',await aboard())
  await a.keyboard.press('KeyE');q=await until(async()=>{const q=await me(b);return !q.seat&&q},5000)||await me(b);ok('the sailor leaves it: the friend is in the water too, not on the bottom',!q.seat&&q.water&&Math.abs(q.y-q.floor)<1.5,q)
  // It sinks under both.
  await until(async()=>{await a.evaluate(id=>{const v=g.net.state['craft:'+id];Object.assign(g.p,{x:v.x+Math.cos(v.a)*2,z:v.z-Math.sin(v.a)*2});g.net.update()},boat);await sleep(500);return /Astu paati/.test((await me(a)).hint)},9000);await a.keyboard.press('KeyE');await until(()=>a.evaluate(()=>!!g.G.boat))
  await until(async()=>/kaasa/.test((await me(b)).hint),6000);await press();const both=await aboard();await a.evaluate(()=>test.boats.sink());q=await until(async()=>{const q=await me(b);return !q.seat&&q},5000)||await me(b);await sleep(1200);const wet=await me(b)
  ok('it sinks: the friend swims, unhurt',!!both&&!q.seat&&wet.swim&&Math.abs(wet.y-wet.floor)<1.5&&await b.evaluate(()=>g.w.stats?.health)===100,[!!both,wet,await b.evaluate(()=>g.w.stats?.health)])
  // Gone: the pilot's page closes in the air.
  await until(()=>a.evaluate(()=>!g.p.dead&&!g.p.fall),20000);await Promise.all([far(a,home),far(b,home)]);await sleep(1500);const w=await bring(heli,'kiil5');Object.assign(v,w)
  if(w&&await enter()&&await again()){
    await fly('Space',4200);const hi=await me(b);await a.close();const t=Date.now();q=await until(async()=>{const q=await me(b);return !q.seat&&q},14000)||await me(b);await sleep(1000);const e=await me(b)
    ok('the pilot is gone in the air: the friend is set down safely',!q.seat&&safe(e)&&e.fall==null||e.fall>9000&&safe(e),[Math.round(hi.y-hi.floor),Math.round((Date.now()-t)/100)/10,e])
  }else ok('a third flight',false,[await me(a),await me(b),await b.evaluate(()=>[window.__toasts,g.w.stats?.health])])
  ok('no page errors',!A.errors.length&&!B.errors.length,[...A.errors,...B.errors].slice(0,4))
}catch(e){ok('to the end',false,String(e.message).slice(0,300))}finally{await browser.close()}
console.log((bad.length?'FAILED: '+bad.join(', '):'all good')+' · '+input+' · '+Math.round((Date.now()-t0)/1000)+' s');process.exit(bad.length?1:0)
