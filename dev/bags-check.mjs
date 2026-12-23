// B1917: the bag of a dead player on real pages. Mari floors Jaan; both see his bag in the same place (so does Liis, who comes
// late), Mari opens it, both are told. Then Mari falls and takes her own bag back. About a minute.
//   node dev/bags-check.mjs --url http://127.0.0.1:8420 [--at 462,1274] [--shots dir] [--touch] [--before]
// Needs a server just started (no bags from before). --touch: Mari plays on a phone. --before: a server from before B1917: only pictures of what is left behind (nothing).
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},at:{type:'string',default:'462,1274'},shots:{type:'string'},touch:{type:'boolean'},before:{type:'boolean'}}})
const [X,Z]=o.at.split(',').map(Number),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const {browser}=await launch(),pages=[],errors=[],bad=[]
if(o.shots)mkdirSync(o.shots,{recursive:true})
async function join(name,touch){
  const wrap={newPage:async a=>(await browser.newContext(touch?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const {page}=await open(wrap,o.url,{size:touch?[844,390]:[1000,640],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async name=>{
    setInterval(()=>{if(window.__cut?.active())window.__cut.stop('bags');test.w.p.input=test.w.net.now();test.w.p.name=name},300)
    window.g=await import('./game.js');window.W=await import('./wounds.js')
    window.told=[];const see=new MutationObserver(()=>{const t=document.body.innerText;for(const x of t.split('\n'))if(/kott|kotis|kotist/i.test(x)&&!told.includes(x))told.push(x)});see.observe(document.body,{childList:true,subtree:true,characterData:true})
  },name)
  pages.push(page);return page
}
const go=async(page,x,z,look)=>{
  await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:300})
  if(look)await page.evaluate(([x,z])=>{const {p}=g;p.a=Math.atan2(p.x-x,p.z-z)},look)
}
const step=(page,x,z,look)=>page.evaluate(([x,z,u,v])=>{const {p}=g;Object.assign(p,{x,z,a:Math.atan2(x-u,z-v)})},[x,z,...look])
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
const until=(page,fn,arg,what,timeout=15000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(()=>say(true,what),()=>say(false,what))
let shot=0
const picture=async(name,...who)=>{if(o.shots){shot++;for(const p of who.length?who:pages){await p.bringToFront();await p.screenshot({path:`${o.shots}/${String(shot).padStart(2,'0')}-${name}-${'mjl'[pages.indexOf(p)]}.jpg`,type:'jpeg',quality:88})}}}
const cash=page=>page.evaluate(()=>g.stats.money),kit=page=>page.evaluate(()=>({ammo:g.stats.ammo,grenades:g.stats.grenades}))
const prompt=page=>page.evaluate(()=>{g.runPrompt();return document.getElementById('prompt')?.innerText||''})
const act=page=>page.evaluate(()=>{g.runPrompt();g.G.action.fn()})
try{
  const a=await join('Mari',o.touch),b=await join('Jaan')
  await go(a,X+2.6,Z+2.6,[X,Z]);await go(b,X,Z,[X+2.6,Z+2.6])
  await b.evaluate(()=>{g.stats.money+=750;g.stats.ammo=150;g.stats.grenades=4});await a.evaluate(()=>{g.stats.money+=350})
  await sleep(2500)
  const was=[await cash(a),await cash(b)],kits=[await kit(a),await kit(b)];console.log('cash before',was.join(' '),JSON.stringify(kits))
  const floor=(page,by)=>page.evaluate(by=>{g.cover.stop?.();g.p.safe=0;W.damage(500,by,'Environment')},by)
  await floor(b,await a.evaluate(()=>g.net.id))
  say(await b.evaluate(()=>g.p.dead>0),'Jaan is down')
  if(o.before){await sleep(1500);await picture('down');await b.waitForFunction(()=>!(g.p.dead>0),null,{timeout:30000});await sleep(2000);await picture('gone');console.log('cash after',await cash(a),await cash(b))}
  else{
    await until(a,()=>test.bags.list[0]?.shown,null,'Mari sees the bag');await until(b,()=>test.bags.list[0]?.mine,null,'Jaan knows it is his')
    const [q,r]=await Promise.all([a,b].map(p=>p.evaluate(()=>test.bags.list[0])));say(q.id===r.id&&q.x===r.x&&q.z===r.z,'the same bag in the same place')
    say(await cash(b)===was[1]-250,'a quarter of the cash has left Jaan: '+await cash(b))
    await sleep(1200);await picture('down')
    await step(a,q.x+1.9,q.z+1.1,[q.x,q.z]);await sleep(1200)
    const text=await prompt(a);say(/Võta kott · Jaan/.test(text),'E says: '+text.replace(/\s+/g,' '));await picture('prompt',a)
    const c=await join('Liis');await go(c,q.x-3,q.z+2,[q.x,q.z]);await until(c,()=>test.bags.list[0]?.shown,null,'Liis, who came late, sees it');await sleep(800);await picture('late',c)
    if(o.touch){await a.bringToFront();const at=await a.locator('.act[data-key="KeyE"]').boundingBox();await a.touchscreen.tap(at.x+at.width/2,at.y+at.height/2)}else await a.bringToFront(),await a.keyboard.press('KeyE')
    await until(a,()=>told.some(t=>/Kotis oli/.test(t)),null,'Mari is told');await picture('taken',a)
    await until(b,()=>told.some(t=>/võttis su kotist/.test(t)),null,'Jaan is told',25000);await picture('lost',b)
    const now=[await cash(a),await cash(b)];console.log('cash after',now.join(' '),JSON.stringify([await kit(a),await kit(b)]))
    say(now[0]===was[0]+250&&now[1]<=was[1]-250,'what Mari got is what Jaan lost')
    say((await kit(a)).ammo===kits[0].ammo+30&&(await kit(b)).ammo===kits[1].ammo-30&&(await kit(a)).grenades===2&&(await kit(b)).grenades===2,'and the rounds and grenades')
    await until(c,()=>!test.bags.list.length,null,'it is gone for Liis too')
    // Mari falls by herself and comes back for her own.
    const had=await cash(a);await sleep(800);await floor(a,null);await until(a,()=>test.bags.list[0]?.mine,null,'a fall leaves one as well')
    const m=await a.evaluate(()=>test.bags.list[0]);await a.waitForFunction(()=>!(g.p.dead>0),null,{timeout:30000});await sleep(1500)
    await go(a,m.x+1,m.z+1,[m.x,m.z]);await sleep(1500);say(/oma kott/.test(await prompt(a)),'E offers her own');await picture('own',a,c)
    await act(a);await until(a,()=>told.some(t=>/Kott käes/.test(t)),null,'she has it back');await sleep(300);say(await cash(a)===had-15,'whole, less the hospital fee: '+await cash(a)+' of '+had)
  }
  console.log('told:',JSON.stringify(await Promise.all(pages.map(p=>p.evaluate(()=>told))),null,1))
}catch(e){bad.push(e.message);console.log(e.stack)}finally{
  console.log('page errors:',errors.length?[...new Set(errors)].slice(0,10).join('\n'):'none');console.log(bad.length?'FAILED: '+bad.join(' | '):'all well');await browser.close();process.exitCode=bad.length?1:0
}
