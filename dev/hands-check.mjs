// B2327: things taken into the hands, thrown, piled up and kicked along, on two real pages of one server: what each shows, whether both have
// everything in the same place in the end, what one who comes later finds, and who has the thing that both take in one moment.
//   node dev/hands-check.mjs --url http://127.0.0.1:8820 [--out dir]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {find,sit} from './test-street.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]},url=opt('url','http://127.0.0.1:8820'),out=opt('out','.debug/hands')
mkdirSync(out,{recursive:true})
const {browser}=await launch({}),wrap={newPage:async a=>(await browser.newContext(a)).newPage()},o={size:[720,480],time:'13:00',season:'summer',weather:'clear',hud:false,'no-freeze':true}
const ready=async page=>{
  await page.evaluate(()=>debug.teleport(-546,4037))
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:120000})
  await page.waitForFunction(async()=>{const {p,town,floor}=await import('./game.js');return !!town.current(p.x,p.z)?.grid&&Math.abs(floor(p.x,p.z))>1},null,{timeout:120000,polling:300})
  await page.waitForFunction(()=>window.test.topple.phys,null,{timeout:40000}).catch(()=>{});await page.waitForTimeout(3000)
}
const pages=[];for(const who of ['üks','teine'])pages.push(await open(wrap,url,o,who))
const [A,B]=pages.map(o=>o.page);for(const page of [A,B])await page.evaluate(async()=>{const {p,net}=await import('./game.js');setInterval(()=>{p.input=Math.round(net.clock())},5000);const {onFrame,town}=await import('./game.js');onFrame(205,()=>{for(const t of town.tiles.values())for(const c of [...t.cars,...t.walkers])if(c.actor&&Math.hypot(c.actor.position.x-p.x,c.actor.position.z-p.z)<70){c.actor.position.y-=60;c.actor.visible=false}})}) // not away from the keys, and no traffic there
await Promise.all([A,B].map(ready))
const clean=()=>A.evaluate(async()=>{const {net}=await import('./game.js');test.things.mendAll();const c={};for(const k in net.state)if(/^(broke|moved):/.test(k))c[k]=null;if(Object.keys(c).length)await new Promise(d=>net.change(c,d,d))})
await clean();await B.evaluate(()=>test.things.mendAll());await A.waitForTimeout(800)
const q=await A.evaluate(find,false),at=(u,s=0)=>[q.x+q.ux*u-q.uz*s,q.z+q.uz*u+q.ux*s],a=Math.atan2(-q.ux,-q.uz)
await A.evaluate(sit,['',...at(20),a]);await B.evaluate(sit,['',...at(27,-6),a])
const set=[['crate',22,2],['crate',22,3],['crate',22,4],['cone',34,0],['cone',35,.2],['box',36,-.1],['chair',37,.1],['cone',21,-3],['box',48,0]]
const place=async([set,q])=>{const {town}=await import('./game.js');for(let i=0;i<60&&!town.current(q.x+q.ux*30,q.z+q.uz*30)?.things;i++)await new Promise(r=>setTimeout(r,250));for(const [k,u,s] of set)test.breakables.place(k,q.x+q.ux*u-q.uz*s,q.z+q.uz*u+q.ux*s)}
for(const page of [A,B])await page.evaluate(place,[set,q])
const lies=page=>page.evaluate(()=>Object.fromEntries(test.things.bodies.map(b=>[b.q.kind+' '+b.q.x.toFixed(1)+' '+b.q.z.toFixed(1)+' '+b.n,{at:b.g.position.toArray(),q:b.g.quaternion.toArray(),low:b.low,held:!!b.held}])))
const rest=async()=>{for(const p of [A,B])await p.waitForFunction(()=>!test.topple.jobs.length&&test.things.bodies.every(b=>b.rest||b.held),null,{timeout:20000}).catch(()=>console.log('  does not come to rest'));await A.waitForTimeout(1500)}
async function compare(name,pages=[A,B]){
  const [x,y]=await Promise.all(pages.map(lies)),keys=Object.keys(x).filter(k=>y[k]);let far=0,turn=0
  for(const k of keys){far=Math.max(far,Math.hypot(...x[k].at.map((v,i)=>v-y[k].at[i])));turn=Math.max(turn,1-Math.abs(x[k].q.reduce((s,v,i)=>s+v*y[k].q[i],0)))}
  const ok=far<.02&&turn<.001&&keys.length===Object.keys(x).length
  console.log(ok?'KORRAS':'VIGA',name.padEnd(26),JSON.stringify({bodies:Object.keys(x).length,both:keys.length,apart:+far.toFixed(3),turned:+turn.toFixed(4)}));if(!ok)for(const k in x)console.log('  ',k,x[k].at.map(v=>v.toFixed(2)).join(),y[k]?.at.map(v=>v.toFixed(2)).join())
  return x
}
const shot=(page,name)=>page.screenshot({path:join(out,name+'.png')})
const step=(page,x,z,a)=>page.evaluate(async([x,z,a])=>{const {p,floor}=await import('./game.js');Object.assign(p,{x,z,a,y:floor(x,z)+.09});await new Promise(r=>setTimeout(r,350))},[x,z,a])
// Three crates let go over one place, one after the other: a pile.
const [px,pz]=at(24,2)
for(const [i,[k,u,s]] of set.slice(0,3).entries()){
  await step(A,...at(u-.9,s),a);const took=await A.evaluate(()=>test.grab.grab());await A.waitForTimeout(500)
  await step(A,px-q.ux*.75,pz-q.uz*.75,a);await A.evaluate(async([x,z,i])=>{const {G}=await import('./game.js'),h=test.things.bodies.find(b=>b.held);if(!h)return;h.g.position.set(x,h.g.position.y+i*.35,z);test.things.hurl(0,0,0)},[px,pz,i])
  if(!took)console.log('VIGA took nothing',i)
  await step(A,px-q.ux*3,pz-q.uz*3,a);await rest()
}
const pile=await compare('kolm kasti üksteise peal');const up=Object.entries(pile).filter(([k])=>k.startsWith('crate')).map(([,o])=>o.at[1]).sort((a,b)=>a-b)
console.log(up.length===3&&up[1]-up[0]>.2&&up[2]-up[1]>.2?'KORRAS':'VIGA','virn kõrgused',up.map(v=>(v-up[0]).toFixed(2)).join(' '));await shot(A,'virn')
// One thrown into the pile.
await step(A,...at(20.1,-3),a);await A.evaluate(()=>test.grab.grab());await A.waitForTimeout(400)
await step(A,px-q.ux*4,pz-q.uz*4,a);await A.evaluate(()=>{const b=test.things.bodies.find(b=>b.held);b&&test.things.hurl(8,undefined,1.5)});await rest();await compare('koonus virna visatud');await shot(A,'visatud')
// On foot through what lies about.
await A.evaluate(async([set,q])=>{for(const o of test.things.all())if(set.some(([k,u,s])=>u>30&&u<40&&o.kind===k&&Math.hypot(o.x-(q.x+q.ux*u-q.uz*s),o.z-(q.z+q.uz*u+q.ux*s))<.3)&&!o.was)test.things.fell(o,0,2)},[set,q]);await rest();await compare('ümber löödud')
const were=await lies(A);await step(A,...at(30),a)
await A.evaluate(async()=>{const {G}=await import('./game.js');G.keys.add('KeyW')});await A.waitForTimeout(2600);await shot(B,'jalaga');await A.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear()})
await rest();const are=await compare('jalaga lükatud'),pushed=Object.keys(are).filter(k=>were[k]&&Math.hypot(...are[k].at.map((v,i)=>v-were[k].at[i]))>.3)
console.log(pushed.length?'KORRAS':'VIGA','jalg lükkas',pushed.length,pushed.join(' · '))
// A run and a jump onto a crate: one stands on it and can walk off.
const box=Object.entries(await lies(A)).filter(([k])=>k.startsWith('crate')).map(([,o])=>o.at).sort((a,b)=>a[1]-b[1])[0]
await A.evaluate(async([x,z,ux,uz,a])=>{const {p,G,floor}=await import('./game.js');test.things.bodies.filter(b=>b.q.kind==='crate').sort((a,b)=>b.g.position.y-a.g.position.y);Object.assign(p,{x:x-ux*.1,z:z-uz*.1,a,y:floor(x,z)+3})},[box[0],box[2],q.ux,q.uz,a])
await A.waitForTimeout(1600);const on=await A.evaluate(async()=>{const {p,G,floor}=await import('./game.js');return {over:+(p.y-floor(p.x,p.z)).toFixed(2),grounded:G.grounded}})
console.log(on.grounded&&on.over>.4?'KORRAS':'VIGA','seisab kastil',JSON.stringify(on));await shot(A,'kastil')
// The same thing by both at once.
await step(A,...at(47.1),a);await step(B,...at(48.9),a+Math.PI);await A.waitForTimeout(300)
await Promise.all([A,B].map(p=>p.evaluate(()=>test.grab.grab())));await A.waitForTimeout(1500)
const held=await Promise.all([A,B].map(p=>p.evaluate(()=>{const h=test.things.holding();return h&&h.kind+' '+h.x.toFixed(1)+' '+h.z.toFixed(1)})));console.log(held[0]!==held[1]?'KORRAS':'VIGA','üks asi, kaks võtjat:',held.join(' ja '))
for(const p of [A,B])await p.evaluate(()=>test.things.holding()&&test.things.hurl(1,undefined,0));await rest();await compare('maha pandud')
const C=await open(wrap,url,o,'hiline');await ready(C.page);await C.page.evaluate(place,[set,q]);await C.page.evaluate(async()=>{const {town}=await import('./game.js');for(const t of town.tiles.values())t.built=(t.built||0)+1});await C.page.evaluate(([x,z])=>debug.teleport(x,z),at(27,-6));await C.page.waitForTimeout(6000)
const late=await lies(C.page);const now=await lies(A);let n=0,far=0;for(const k in late){const o=Object.entries(now).find(([j])=>j===k)?.[1];if(o){n++;far=Math.max(far,Math.hypot(...o.at.map((v,i)=>v-late[k].at[i])))}}
console.log(n===Object.keys(now).length&&far<.03?'KORRAS':'VIGA','hiljem tulija: leidis',n,'asja',Object.keys(now).length+'-st, kaugus',far.toFixed(3))
for(const o of [...pages,C])if(o.errors.length)console.log('VIGA page errors',o.errors.slice(0,3))
await clean();await browser.close()
