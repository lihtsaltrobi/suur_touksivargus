// B2329: a car of the traffic is hit, in two real pages on one server (docs/physics-core.md): where each page shows it at rest, how it
// lies, what one who comes later sees, and that it is on its wheels again when it drives off.
//   node dev/traffic-check.mjs --url http://127.0.0.1:8604 [--out .debug/traffic]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]},url=opt('url','http://127.0.0.1:8604'),out=opt('out','.debug/traffic')
mkdirSync(out,{recursive:true})
const {browser}=await launch({}),wrap={newPage:async a=>(await browser.newContext(a)).newPage()}
const o={size:[720,480],time:'13:00',season:'summer',weather:'clear',hud:false,'no-freeze':true},spot={x:-546,z:4037}
const ready=async page=>{
  await page.evaluate(([x,z])=>debug.teleport(x,z),[spot.x,spot.z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active&&document.getElementById('loading').hidden&&test.topple.phys,null,{timeout:120000,polling:300})
  await page.evaluate(async()=>{const {p,net}=await import('./game.js');setInterval(()=>{p.input=Math.round(net.clock())},5000);window.__cut?.stop('shots')})
  await page.waitForTimeout(3000)
}
const pages=[];for(const who of ['lööja','teine']){const g=await open(wrap,url,o,who);await ready(g.page);pages.push(g)}
const [A,B]=pages.map(g=>g.page)
let bad=0;const say=(ok,...l)=>{if(!ok)bad++;console.log(ok?'KORRAS':'VIGA',...l)}
// Cars of the traffic near here that both pages have.
const near=page=>page.evaluate(async()=>{const {p,town}=await import('./game.js');return [...town.tiles.values()].flatMap(t=>t.cars).filter(c=>c.actor.visible&&!c.crash&&!c.stolen&&!c.police&&!c.mupo&&!c.pursuit&&c.actor.position.y>-50).map(c=>({id:c.id,type:c.type,a:c.actor.rotation.y,d:Math.hypot(c.actor.position.x-p.x,c.actor.position.z-p.z)})).filter(c=>c.d<130).sort((a,b)=>a.d-b.d)})
const pose=(page,id)=>page.evaluate(id=>test.accident.pose(id),id)
const apart=(a,b)=>({m:+Math.hypot(...a.p.map((v,i)=>v-b.p[i])).toFixed(3),turned:+(2*Math.acos(Math.min(1,Math.abs(a.q.reduce((s,v,i)=>s+v*b.q[i],0))))).toFixed(3)})
const up=q=>1-2*(q[0]**2+q[2]**2)
const shot=async(page,id,name)=>{await page.evaluate(async id=>{const {onFrame,camera}=await import('./game.js');window.__at=id;if(!window.__cam)window.__cam=onFrame(703,()=>{const o=test.accident.pose(window.__at);if(o){camera.position.set(o.p[0]+7,o.p[1]+4,o.p[2]+7);camera.lookAt(o.p[0],o.p[1]+.5,o.p[2])}})||true},id);await page.waitForTimeout(400);await page.screenshot({path:join(out,name+'.jpg'),quality:85,type:'jpeg'})}
const used=new Set(),kept=[];let over=null
for(const [name,make,roll] of [['lükatud',c=>[-Math.sin(c.a)*9,-Math.cos(c.a)*9,.8]],['küljelt',c=>[Math.cos(c.a)*13,-Math.sin(c.a)*13,3]],...[3.4,2.6,4.2].map(r=>['katusele',c=>[Math.cos(c.a)*8,-Math.sin(c.a)*8,.5],r]),['uuesti',null]]){
  let id,from
  if(roll&&over)continue // one is enough
  if(make){
    const theirs=new Set((await near(B)).map(c=>c.id)),c=(await near(A)).find(c=>theirs.has(c.id)&&!used.has(c.id)&&c.type!=='BinLorry');if(!c){say(false,name,'no car of the traffic near');continue}
    id=c.id;used.add(id);kept.push(id)
    if(!(from=await A.evaluate(([id,v,r])=>test.accident.blow(id,v,r),[id,make(c),roll||0]))){say(false,name,c.type,'was not shoved');continue}
    console.log(name,c.type,id)
  }else{id=kept[0];if(!id)continue;from=await A.evaluate(([id,v])=>test.accident.blow(id,v),[id,[6,6,-2]])}
  await A.waitForTimeout(500);const mid=[await pose(A,id),await pose(B,id)]
  await A.waitForTimeout(6500)
  const [a,b]=[await pose(A,id),await pose(B,id)];if(!a||!b){say(false,name,'gone from a page');continue}
  if(roll&&up(a.q)<.5)over=id
  const d=apart(a,b);say(d.m<.03&&d.turned<.03&&a.told&&b.told,name,JSON.stringify({way:+Math.hypot(a.p[0]-from.p[0],a.p[2]-from.p[2]).toFixed(2),up:+up(a.q).toFixed(2),...d,halfway:apart(...mid).m,told:[a.told,b.told]}))
  await shot(A,id,name+'-lööja');await shot(B,id,name+'-teine')
}
const C=(await open(wrap,url,o,'hiline')).page;await ready(C)
for(const id of kept){const a=await pose(A,id),c=await pose(C,id);if(!a||!c){say(false,'hiljem tulija',id,'not there');continue}const d=apart(a,c);say(d.m<.03&&d.turned<.03,'hiljem tulija',JSON.stringify(d))}
if(over)await shot(B,over,'katusel');say(!!over,'üks jäi külili või katusele')
await A.evaluate(()=>test.accident.clear());for(let i=0;over&&i<4;i++){await B.waitForTimeout(500);await B.screenshot({path:join(out,'ratastele'+i+'.jpg'),quality:80,type:'jpeg'})}
await A.waitForTimeout(12000)
for(const id of kept)for(const [who,page] of [['lööja',A],['teine',B]]){const a=await pose(page,id);say(!a||up(a.q)>.95,'pärast koristust ratastel',who,a?JSON.stringify({phase:a.phase,up:+up(a.q).toFixed(2)}):'ära sõitnud')}
for(const g of pages)if(g.errors.length)say(false,'page errors',g.errors.slice(0,4))
console.log(bad?'KATKI '+bad:'KORRAS');await browser.close()
