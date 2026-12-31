// B2079: how still a yacht's deck is under people while it goes: two pages, one at the wheel and one aboard, straight, turning, starting,
// stopping, letting go of the wheel, on a slow machine too. In every picture of both pages the place of everybody drawn on the ship is taken
// in the ship's own frame. Standing it must not move at all; walking it must follow the walker's own way without a jump.
//   (server: DEBUG=1 MONEY_CREDIT_MAX=1000000 MONEY_EARN_BURST=9000000)   node dev/yacht-deck-check.mjs http://127.0.0.1:9110 [pictures] [--slow 5]
import {boughtCraft} from './salon-buy.mjs' // B2345
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
const argv=process.argv.slice(2),k=argv.indexOf('--slow'),slow=k<0?12:+argv.splice(k,2)[1],[url='http://127.0.0.1:9110',out='']=argv
if(out)mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now()
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
const home=[-90,-1618],bay={x:-150,z:-2280,a:.6}
async function join(name){
  const side=await open({newPage:async a=>(await browser.newContext(a)).newPage()},url,{...parseArgs(['--at','0,0']),size:[1280,720],hud:true,'no-freeze':true},name),{page}=side
  await page.evaluate(async()=>{
    window.g=await import('./game.js');window.Y=await import('./yacht-rules.js');setInterval(()=>{if(window.__cut?.active())window.__cut.stop('check');g.p.input=g.net.now()},300)
    window.log=null
    g.onFrame(520.5,()=>{
      if(!window.log)return
      const s=[...test.yacht.ships.values()].find(s=>!s.show);if(!s)return
      const row={t:performance.now(),sx:s.pose.x,sz:s.pose.z,sa:s.pose.a,v:s.v,who:{}}
      for(const [id,o] of g.G.actors){const l=Y.toShip(s.pose,o.position.x,o.position.y,o.position.z,o.rotation.y);row.who[id==='me'?g.net.id:id]=[l.x,l.y,l.z,l.a]}
      const c=g.camera,q=Y.toShip(s.pose,c.position.x,c.position.y,c.position.z,c.rotation.y);row.cam=[q.x,q.y,q.z,q.a];row.p=g.p.deck&&[g.p.deck.x,g.p.deck.y,g.p.deck.z];row.up=g.G.grounded!==false
      log.push(row)
    })
  })
  await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  await page.evaluate(([x,z])=>debug.teleport(x,z),home)
  await page.waitForFunction(([x,z])=>[...test.town.tiles.values()].filter(t=>t.built&&t.grid&&Math.hypot(t.x-x,t.z-z)<330).length>=2&&!debug.landing&&!test.loading?.active,home,{timeout:100000,polling:200})
  return side
}
const [A,B]=await Promise.all([join('kapten'),join('kaaslane')]),a=A.page,b=B.page
const until=async(f,ms=8000)=>{const t=Date.now();let v;while(!(v=await f())&&Date.now()-t<ms)await sleep(150);return v}
const send=(page,o)=>page.evaluate(async o=>{await new Promise(r=>setTimeout(r,700));return new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was?.(m);res(m)};g.net.send({autod:o});setTimeout(()=>res(null),3000)})},o)
const aboard=(page,q)=>page.evaluate(q=>{test.yacht.put([...test.yacht.ships.keys()].find(k=>k!=='naidisjaht'),q)},q)
const ids=await Promise.all([a,b].map(p=>p.evaluate(()=>g.net.id)))
const record=async(ms,during)=>{
  for(const p of [a,b])await p.evaluate(()=>{window.log=[]})
  const [,]=await Promise.all([sleep(ms),during?.()]);const l=await Promise.all([a,b].map(p=>p.evaluate(()=>{const l=window.log;window.log=null;return l})));return l
}
const mm=v=>Math.round(v*10000)/10
const span=(l,id,i)=>{const v=l.map(r=>r.who[id]?.[i]).filter(Number.isFinite);return v.length?Math.max(...v)-Math.min(...v):NaN}
// How far everybody standing was drawn from their place, in millimetres, sideways and up, and the turn in thousandths of a degree.
const still=(name,logs,way=8,who=ids,most=2)=>{
  const res=logs.map((l,i)=>({page:i?'kaaslane':'kapten',frames:l.length,slowest:Math.round(Math.max(...l.slice(1).map((r,j)=>r.t-l[j].t))),way:Math.round(Math.hypot(l.at(-1).sx-l[0].sx,l.at(-1).sz-l[0].sz)),turned:+(l.at(-1).sa-l[0].sa).toFixed(2),
    who:who.map(id=>[0,1,2].map(k=>mm(span(l,id,k)))),cam:[0,1,2].map(k=>mm(Math.max(...l.map(r=>r.cam[k]))-Math.min(...l.map(r=>r.cam[k]))))}))
  ok(name,res.every(r=>r.frames>5&&r.way>=way&&r.who.every(w=>w.every(v=>v<=most))),res)
}
try{
  await a.evaluate(()=>test.bank.purse.change(900000,'test'));await sleep(700)
  const m=await a.evaluate(async()=>{const c=(await import('./autod-rules.js')).craftBy.merineitsi;return {type:c.type,color:c.paints[0],price:c.price}})
  const got=await boughtCraft(a,m.type,m.color);if(!got?.bought)throw Error('not bought '+JSON.stringify(got)?.slice(0,200))
  await a.evaluate(()=>{Object.assign(g.p,{x:-150,z:-1950});g.net.update()});await sleep(900) // near enough to have it out on the bay
  const c=await send(a,{call:{id:got.bought,...bay,y:-14.5}});if(!c?.called)throw Error('not called '+JSON.stringify(c)?.slice(0,300))
  for(const p of [a,b])if(!await until(()=>p.evaluate(()=>[...test.yacht.ships.values()].find(s=>!s.show)?.pose)))throw Error('no ship · '+JSON.stringify([A.errors,B.errors]).slice(0,300))
  await aboard(a,{x:0,y:6.2,z:-5,a:0});await aboard(b,{x:2,y:3.3,z:15,a:1});await sleep(1500)
  ok('both are aboard',(await Promise.all([a,b].map(p=>p.evaluate(()=>g.p.deck?.y)))).every(y=>y>3),await Promise.all([a,b].map(p=>p.evaluate(()=>g.p.deck||null))))
  if(out){await a.screenshot({path:out+'/kapten-lebab.jpg',type:'jpeg'});await b.screenshot({path:out+'/kaaslane-lebab.jpg',type:'jpeg'})}
  await a.evaluate(()=>test.yacht.take([...test.yacht.ships.keys()].find(k=>k!=='naidisjaht')));ok('the captain has the wheel',await until(()=>a.evaluate(()=>!!test.yacht.own)));await sleep(3000)
  await a.keyboard.down('KeyW');still('it starts',await record(4000),1);await sleep(9000);await a.keyboard.up('KeyW')
  still('straight ahead',await record(3500))
  await a.keyboard.down('KeyD');await sleep(1500);still('turning',await record(4500));if(out)await b.screenshot({path:out+'/kaaslane-poordel.jpg',type:'jpeg'})
  // The friend walks about: a square on the pad, a leap; in both pages the way on the deck is the same one.
  const walk=async()=>{for(const [k,ms] of [['KeyW',900],['KeyD',700],['KeyS',900],['KeyA',700]]){await b.keyboard.down(k);await sleep(ms);await b.keyboard.up(k)}await b.keyboard.press('Space')}
  const paths=await record(4600,walk),own=paths[1].map(r=>r.who[ids[1]]),seen=paths[0].map(r=>r.who[ids[1]]).filter(Boolean)
  const off=Math.max(...seen.map(q=>Math.min(...own.map(o=>Math.hypot(o[0]-q[0],o[2]-q[2])))))
  const step=l=>Math.max(...l.slice(1).map((r,i)=>r.who[ids[1]]&&l[i].who[ids[1]]?Math.hypot(r.who[ids[1]][0]-l[i].who[ids[1]][0],r.who[ids[1]][2]-l[i].who[ids[1]][2])/Math.max(.004,(r.t-l[i].t)/1000):0))
  ok('walking while it turns: the captain sees the same way on the deck',off<.25&&step(paths[0])<14,{off:+off.toFixed(3),walked:+Math.max(...own.map(o=>Math.hypot(o[0]-own[0][0],o[2]-own[0][2]))).toFixed(1),fastest:[+step(paths[1]).toFixed(1),+step(paths[0]).toFixed(1)]})
  await a.keyboard.up('KeyD')
  // The captain lets go and stands: the ship goes on; then takes it again and stops it.
  await a.evaluate(()=>test.yacht.letGo());await sleep(900);still('nobody at the wheel, it goes on',await record(3000))
  const cdp=await b.context().newCDPSession(b);await cdp.send('Emulation.setCPUThrottlingRate',{rate:slow});await sleep(800)
  still('on a machine '+slow+' times as slow',await record(4000));await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})
  await a.evaluate(()=>test.yacht.stand([...test.yacht.ships.keys()].find(k=>k!=='naidisjaht')));await a.evaluate(()=>{test.yacht.own.lever=0});still('it stops',await record(4000));await sleep(9000)
  still('it lies again',await record(5000,()=>a.evaluate(()=>test.yacht.letGo())),0)
  const at=await Promise.all([a,b].map(p=>p.evaluate(()=>{const s=[...test.yacht.ships.values()].find(s=>!s.show);return [s.pose.x,s.pose.z,s.from,!!test.yacht.own]})))
  ok('at rest it lies at one place for both',Math.hypot(at[0][0]-at[1][0],at[0][1]-at[1][1])<.05&&at.every(q=>q[2]==='lies'),at)
  ok('no page errors',!A.errors.length&&!B.errors.length,[...A.errors,...B.errors].slice(0,4))
}catch(e){ok('to the end',false,String(e.message).slice(0,400))}finally{await browser.close()}
console.log((bad.length?'FAILED: '+bad.join(', '):'all good')+' · '+Math.round((Date.now()-t0)/1000)+' s');process.exit(bad.length?1:0)
