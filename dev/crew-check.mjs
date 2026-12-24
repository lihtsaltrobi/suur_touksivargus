// B1740: the players' gangs on real pages: Mari makes one, asks Jaan in, they chat, see each other on the map, buy a hideout,
// put money in, go in and bring the crate back, first alone, then together. About four minutes.
//   node dev/crew-check.mjs --url http://127.0.0.1:8509 [--shots dir] [--solo]   a server started with DEBUG=1 and a new database
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string'},shots:{type:'string'},solo:{type:'boolean'},touch:{type:'boolean'},place:{type:'string',default:'0'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),tag=Date.now().toString(36).slice(-4)
const {browser}=await launch(),pages=[],errors=[],bad=[]
if(o.shots)mkdirSync(o.shots,{recursive:true})
async function join(name){
  const wrap={newPage:async a=>(await browser.newContext(a)).newPage()}
  const {page}=await open(wrap,o.url,{size:[1100,700],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},name)
  page.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+e.message))
  await page.evaluate(async name=>{
    window.__cut=await import('./cutscene.js')
    setInterval(()=>{if(window.__cut.active())window.__cut.stop('shots');test.w.p.input=test.w.net.now();test.w.p.name=name},300)
    window.g=await import('./game.js')
  },name)
  pages.push(page);return page
}
const go=async(page,x,z,look)=>{
  await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:180000,polling:300})
  if(look)await page.evaluate(([x,z])=>{const {p}=g;p.a=Math.atan2(p.x-x,p.z-z)},look)
}
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
const until=(page,fn,arg,what,timeout=20000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(()=>say(true,what),()=>say(false,what))
let shot=0
const picture=async(name,...who)=>{if(o.shots){shot++;for(const p of who.length?who:pages){await p.bringToFront();await sleep(250);await p.screenshot({path:`${o.shots}/${String(shot).padStart(2,'0')}-${name}-${'mj'[pages.indexOf(p)]}.jpg`,type:'jpeg',quality:90})}}}
const act=page=>page.evaluate(()=>{g.runPrompt();const t=g.G.action?.label;g.G.action?.fn();return t})
const crew=async(page,q)=>{await sleep(350);return page.evaluate(q=>test.crew.send(q),q)}
const local=(page,x,z,look)=>page.evaluate(([x,z,u,v])=>{ // in the room's own metres
  const h=test.crew.view.hideout,d=test.hideouts.doorOf(h),s=Math.sin(d.a),c=Math.cos(d.a),f={x:d.x-s*8.85,z:d.z-c*8.85}
  const at=(x,z)=>({x:f.x+x*c+z*s,z:f.z-x*s+z*c}),q=at(x,z),l=at(u,v);Object.assign(g.p,{x:q.x,z:q.z,a:Math.atan2(q.x-l.x,q.z-l.z)});return [d,q]
},[x,z,...look])
const app=(page,tab)=>page.evaluate(tab=>test.crew.show(tab),tab),shut=page=>page.evaluate(()=>{if(g.phoneApp.open)g.phoneApp.toggle?.()})
async function job(who,n){
  const [a]=who
  await crew(a,{test:{job:'rest',fresh:1}});await sleep(400)
  await Promise.all(who.map((q,i)=>local(q,i?1.6:0,.9,[0,-1.2])));await sleep(1200)
  await picture('laud-'+n,a)
  const t=await act(a);say(/kast/.test(t||''),'at the table E says: '+t)
  await until(a,()=>test.crewJob.state,null,'the job is on');const s=await a.evaluate(()=>test.crewJob.state);if(!s)return
  say(s.hp.length===n+1,s.hp.length+' guards for '+n)
  const spot=await a.evaluate(async i=>(await import('./crew-job-rules.js')).spots[i],s.spot);console.log('spot',spot.name)
  for(const [i,q] of who.entries())await go(q,spot.x+9+i*2,spot.z+7,[spot.x,spot.z])
  await until(a,()=>test.crewJob.cast().length>0,null,'the guards stand there');await sleep(2500)
  await picture('valvurid-'+n,...who)
  const hurt=await a.evaluate(()=>g.stats.health);console.log('health after some seconds',hurt)
  for(let k=0;k<14&&(await a.evaluate(()=>test.crewJob.state?.hp.some(h=>h>0)));k++)for(const [i,q] of who.entries()){await q.evaluate(i=>{const s=test.crewJob.state,l=s.hp.map((h,k)=>[h,k]).filter(o=>o[0]>0);if(l.length){g.p.health=100;g.stats.health=100;test.crewJob.hit(l[i%l.length][1],'shot')}},i);await sleep(450)}
  await until(a,()=>test.crewJob.state?.hp.every(h=>h<=0),null,'the guards are down');await sleep(1500);await picture('maas-'+n,a)
  const c=who.at(-1);await c.evaluate(()=>{const s=test.crewJob.state;Object.assign(g.p,{x:s.crate.x+1.3,z:s.crate.z+.6})});await sleep(1300)
  const l=await act(c);say(/Tõsta/.test(l||''),'E says: '+l)
  await until(c,()=>test.crewJob.state?.by===g.net.id,null,'the crate is on the back');await sleep(900);await picture('kannab-'+n,...who)
  const was=await Promise.all(who.map(q=>q.evaluate(()=>g.stats.money))),till=await a.evaluate(()=>test.crew.view.till)
  const h=await a.evaluate(()=>test.hideouts.by(test.crew.view.hideout))
  for(const q of who)await go(q,h.x+6,h.z+18,[h.x,h.z])
  await until(a,()=>test.crewJob.said().some(t=>/Kast on kodus/.test(t)),null,'home',30000);await sleep(800);await picture('kodus-'+n,a)
  const now=await Promise.all(who.map(q=>q.evaluate(()=>g.stats.money))),after=await a.evaluate(()=>test.crew.view.till)
  say(now.every((v,i)=>v-was[i]===60),'paid each: '+now.map((v,i)=>v-was[i]));say(after-till===40*n,'to the till: '+(after-till))
  await sleep(12500)
}
try{
  const a=await join('Mari'),h=await a.evaluate(i=>test.hideouts.list[i],+o.place)
  await go(a,h.x+16,h.z+22,[h.x,h.z]);await a.evaluate(()=>{g.stats.money+=1900});await sleep(1500)
  await app(a);await sleep(500);await picture('alusta',a)
  await crew(a,{make:{name:'Kilu '+tag,colour:1,sign:'kilu'}});await until(a,()=>test.crew.view,null,'Mari has a gang');if(bad.length)throw Error('stop')
  await crew(a,{put:1500});await until(a,()=>test.crew.view.till===1500,null,'€1500 in the till')
  await sleep(300);await crew(a,{buy:h.id});await until(a,i=>test.crew.view.hideout===i,h.id,'the hideout is hers')
  await sleep(400);await app(a,'crew');await sleep(500);await picture('app',a);await app(a,'area');await sleep(400);await picture('linnaosad',a);await app(a,'till');await sleep(400);await picture('kassa',a);await shut(a)
  await until(a,()=>test.hideouts.plates()>0,null,'the plate by the door',8000)
  const door=await a.evaluate(i=>{const d=test.hideouts.doorOf(i);return d&&{x:d.x,z:d.z,a:d.a}},h.id);console.log('door',JSON.stringify(door))
  if(!door)throw Error('no door')
  await a.evaluate(d=>{Object.assign(g.p,{x:d.x+Math.sin(d.a)*6+Math.cos(d.a)*2,z:d.z+Math.cos(d.a)*6-Math.sin(d.a)*2});g.p.a=Math.atan2(g.p.x-d.x,g.p.z-d.z)},door);await sleep(2500);await picture('uks',a)
  await crew(a,{test:{infl:{pohja:64,nomme:33,lasnamae:18}}});await sleep(500)
  await until(a,i=>test.interiors.list.some(r=>r.id===i),h.id,'the room is built',30000)
  await local(a,2.2,6.2,[-1,-3]);await sleep(1800);await picture('sees',a)
  await local(a,-2.5,2.5,[4.5,-4]);await sleep(1200);await picture('saak',a)
  await job([a],1)
  if(!o.solo){
    const b=await join('Jaan');await go(b,h.x+18,h.z+24,[h.x,h.z]);await go(a,h.x+15,h.z+21,[h.x,h.z])
    const bid=await b.evaluate(()=>g.net.id)
    await crew(a,{invite:bid});await until(b,()=>test.crew.asks.length===1,null,'Jaan is asked');await app(b);await sleep(500);await picture('kutse',b)
    await b.evaluate(()=>test.crew.send({yes:test.crew.asks[0].id}));await until(b,()=>test.crew.view?.members.length===2,null,'Jaan is in');await shut(b)
    await a.evaluate(()=>{test.chat.open();const i=document.querySelector('#chat input');i.value='/j Too viinerid kaasa';i.form.requestSubmit()})
    await until(b,()=>test.crew.lines.some(l=>/viinerid/.test(l.text)),null,'the line reaches Jaan');await b.bringToFront();await sleep(600);await picture('jutt',b)
    await app(b,'chat');await sleep(500);await picture('vestlus',b);await shut(b);await app(a,'crew');await sleep(600);await picture('liikmed',a);await shut(a)
    await a.evaluate(q=>{const o=test.w.others.find(o=>o.id===q);g.p.a=Math.atan2(g.p.x-o.x,g.p.z-o.z)},bid);await sleep(900);await picture('nimi',a)
    await a.bringToFront();await a.keyboard.press('KeyM');await sleep(2500);await picture('kaart',a);await a.keyboard.press('KeyM');await sleep(400)
    await local(a,-1.6,2.2,[0,-3]);await local(b,1.5,1.2,[0,-3]);await sleep(1500)
    say(await a.evaluate(()=>g.G.indoor?.where)==='room'&&await b.evaluate(()=>g.G.indoor?.where)==='room','both are inside');await picture('koos',a)
    await job([a,b],2)
  }
  console.log('said',JSON.stringify(await Promise.all(pages.map(p=>p.evaluate(()=>[...test.crew.said(),...test.crewJob.said()])))))
}catch(e){bad.push(e.message);console.log(e.stack);await picture('viga').catch(()=>{})}finally{
  console.log('page errors:',errors.length?[...new Set(errors)].slice(0,10).join('\n'):'none');console.log(bad.length?'FAILED: '+bad.join(' | '):'all well');await browser.close();process.exitCode=bad.length?1:0
}
