// B1922: whether players near each other see the same people of the street. Two pages in one browser (a third joins late):
// both stand by the same residents and the same shady type; one takes the task and the other sees it taken; one hits and
// both see the fall; the helper leaves and the resident is free again; the late one has it all.
//   node dev/people-sync.mjs --url http://127.0.0.1:8252 [--at 488,1300] [--shots dir] [--lag 40,10] [--levels best,fast] [--only care,shady,gang,motorcade,kapajev]
// --shots: pictures of both screens at each step. Prints what differed and the bytes a second of the people's messages.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},at:{type:'string',default:'488,1300'},shots:{type:'string'},lag:{type:'string'},levels:{type:'string'},only:{type:'string',default:'care,shady,gang,motorcade,kapajev'},time:{type:'string',default:'13:00'}}})
const [X,Z]=o.at.split(',').map(Number),only=o.only.split(','),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const {browser}=await launch(),pages=[],bytes=[],errors=[],bad=[]
if(o.shots)mkdirSync(o.shots,{recursive:true})
async function join(name){
  const count={out:0,in:0,n:0};bytes.push(count)
  const wrap={newPage:async a=>{
    const page=await (await browser.newContext(a)).newPage()
    page.on('websocket',ws=>{
      ws.on('framesent',f=>{if(String(f.payload).startsWith('{"people":')){count.out+=f.payload.length;count.n++}})
      ws.on('framereceived',f=>{if(String(f.payload).startsWith('{"people":'))count.in+=f.payload.length})
    })
    return page
  }}
  const side=await open(wrap,o.url,{size:[800,520],season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:true},name),{page}=side
  page.on('console',m=>{if(m.type()==='error')errors.push(name+': '+m.text().slice(0,300))})
  // No story scene takes the camera, and the player is not taken for one who has gone away.
  await page.evaluate(name=>{setInterval(()=>{if(window.__cut?.active())window.__cut.stop('people');test.w.p.input=test.w.net.now();test.w.p.name=name;for(const e of document.querySelectorAll('body *'))if(e.children.length<4&&/^Esimene tööots/.test(e.textContent))e.parentElement.style.visibility='hidden'},300)},name)
  await page.evaluate(async([lag,L])=>{window.g=await import('./game.js');window.S=await import('./shared-people.js');if(lag)g.net.lag={ms:lag[0],jitter:lag[1]||0};const level=g.net.players.length>1?L[1]:L[0];if(level&&test.quality.choose)test.quality.choose(level)},[o.lag?.split(',').map(Number),o.levels?.split(',')||[]])
  pages.push(page);return page
}
const go=async(page,x,z,look)=>{
  await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:150000,polling:300})
  if(look)await page.evaluate(([x,z])=>{const {p}=g;p.a=Math.atan2(p.x-x,p.z-z)},look)
}
const until=(page,fn,arg,what,timeout=30000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(()=>true,()=>{bad.push('never: '+what);console.log('NEVER',what);return false})
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
let shot=0
const picture=async name=>{if(o.shots){shot++;for(const [i,p] of pages.entries())await p.screenshot({path:`${o.shots}/${String(shot).padStart(2,'0')}-${name}-${'abc'[i]}.jpg`,type:'jpeg',quality:88})}}
const care=p=>p.evaluate(()=>test.care.list),shady=p=>p.evaluate(()=>test.shady.list)
const off=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function compare(a,b,what,most=.05){
  const both=a.filter(q=>b.some(r=>r.k===q.k)),worst=Math.max(0,...both.map(q=>off(q,b.find(r=>r.k===q.k))))
  say(both.length>0&&worst<=most&&both.every(q=>{const r=b.find(r=>r.k===q.k);return (q.who||q.name)===(r.who||r.name)&&q.by===r.by&&q.down===r.down}),`${what}: ${both.length} the same on both, at most ${worst.toFixed(2)} m apart (${both.map(q=>q.who||q.name).join(', ')})`)
  if(bad.at(-1)?.startsWith(what))console.log(JSON.stringify(a),'\n',JSON.stringify(b))
  return both
}
try{
  const a=await join('Mari'),b=await join('Jaan')
  const ids=[];for(const p of pages)ids.push(await p.evaluate(()=>g.net.id))
  if(only.includes('care')||only.includes('shady')){for(const p of pages)await go(p,X,Z);await sleep(6000)}
  if(only.includes('care')){
    // B2258: at the nearest places where one of care.js is now, preferably one who wants to be taken home and can be carried too.
    const near=await a.evaluate(async([X,Z])=>{
      const S=await import('./shared-people-rules.js'),H=await import('./helper-rules.js'),own=['home','cross','bags','cat']
      return S.keysNear('c',X,Z,12000,g.net.now()).map(k=>{const {cx,cz,n}=S.parse(k),q=H.placeAt(cx,cz);return {x:q.x,z:q.z,left:S.endOf('c',cx,cz,n)-g.net.now(),kind:own.indexOf(H.troublesAt(q,n).find(t=>H.personAt(q,n,t)))}}).filter(q=>q.left>240e3&&q.kind>=0).sort((a,b)=>a.kind-b.kind||Math.hypot(a.x-X,a.z-Z)-Math.hypot(b.x-X,b.z-Z)).slice(0,5)
    },[X,Z])
    for(const q of near){for(const page of pages)await go(page,q.x,q.z);await sleep(5000);if((await care(a)).length)break}
    const both=compare(await care(a),await care(b),'residents').filter(q=>!q.end&&!q.by)
    const c=both.find(q=>q.kind==='home')||both.find(q=>q.kind==='cross')||both[0]
    await go(a,c.x+1.6,c.z,[c.x,c.z]);await go(b,c.x+.4,c.z+2.1,[c.x,c.z]);await sleep(1500);await picture('care-waiting')
    // One takes the task, the other is told.
    await a.evaluate(k=>test.care.talk(k),c.k);await sleep(400);await picture('care-asked')
    await a.locator('dialog button, .choice button, button',{hasText:/Aitan|Saadan jala/}).first().click()
    await until(b,([k,id])=>S.busy(k)===id,[c.k,ids[0]],'B sees that A helps')
    await sleep(300);await b.evaluate(()=>{g.runPrompt();g.G.action.fn()});await sleep(300);await picture('care-taken')
    {const told=await b.evaluate(()=>/ametis/.test(document.body.innerText));say(told,'E tells B that '+c.who+' is taken');if(!told)console.log('     E was: '+await b.evaluate(()=>g.G.action?.text||g.G.action?.label||JSON.stringify(g.G.action)))}
    if(c.kind==='home'){
      const still=()=>a.evaluate(()=>[g.p.x,g.p.z]);await a.evaluate(()=>test.care.lift());const [x0,z0]=await still();await sleep(600);const [x1,z1]=await still();say(Math.hypot(x1-x0,z1-z0)<.3,'whoever carries them is not pushed by them')
      await a.evaluate(async k=>{const {p}=g;for(let i=0;i<60;i++){p.x+=.12;await new Promise(requestAnimationFrame)}},c.k)
      await sleep(500);await picture('care-carried')
      const u=(await care(b)).find(q=>q.k===c.k);say(u?.carried&&off(u,await a.evaluate(()=>({x:g.p.x,z:g.p.z})))<1.5,'B sees '+c.who+' on A\'s back'+(u?.carried?'':' '+JSON.stringify(u)))
      await a.evaluate(()=>test.care.drop());await sleep(500)
    }
    // The helper walks, both see the resident follow.
    await a.evaluate(async()=>{const {p}=g;for(let i=0;i<200;i++){p.z-=.02;await new Promise(requestAnimationFrame)}});await sleep(800)
    compare((await care(a)).filter(q=>q.k===c.k),(await care(b)).filter(q=>q.k===c.k),'the one who is helped',1.2)
    // A third comes late.
    const late=await join('Liis'),at=(await care(a)).find(q=>q.k===c.k);await go(late,at.x+3,at.z+3,[at.x,at.z]);await sleep(4000)
    compare((await care(a)).filter(q=>q.k===c.k),(await care(late)).filter(q=>q.k===c.k),'the late one',1.2);await picture('care-late')
    // The one who helps goes: the connection is cut.
    const t0=Date.now();await a.context().close();pages.shift()
    await until(b,k=>!S.busy(k),c.k,'free again after the helper has gone',20000);console.log('free after',((Date.now()-t0)/1000).toFixed(1),'s');await sleep(500);await picture('care-free')
    compare((await care(b)).filter(q=>q.k===c.k),(await care(late)).filter(q=>q.k===c.k),'free again',1.2)
    // One hits, both see the fall.
    await b.evaluate(async k=>{const {standing}=await import('./local-npcs.js'),q=test.care.list.find(q=>q.k===k),o=standing().find(o=>Math.hypot(o.actor.position.x-q.x,o.actor.position.z-q.z)<.5);o.hit('shot',g.p)},c.k)
    await until(late,k=>test.care.list.find(q=>q.k===k)?.down,c.k,'the late one sees the fall');await sleep(1300);await picture('care-down')
    compare((await care(b)).filter(q=>q.k===c.k),(await care(late)).filter(q=>q.k===c.k),'fallen',1)
  }
  while(pages.length<2)await join('Mari')
  const [p,q]=pages
  if(only.includes('shady')){
    let guy
    for(const [x,z] of [[X,Z],[X+150,Z],[X,Z+150],[X-150,Z],[X,Z-150],[X+300,Z]]){
      for(const page of [p,q])await go(page,x,z);await sleep(5000)
      const both=(await shady(p)).filter(s=>!s.by&&!s.gone);guy=both[0];if(guy)break
    }
    if(!guy)bad.push('no shady type round here')
    else{
      compare(await shady(p),await shady(q),'shady types')
      for(const page of [p,q])await page.evaluate(()=>test.shady.rest(1e6))
      await go(p,guy.x+6,guy.z,[guy.x,guy.z]);await go(q,guy.x+3,guy.z+6,[guy.x,guy.z]);await sleep(1500);await picture('shady-waiting')
      await p.evaluate(()=>test.shady.rest(0))
      await until(q,k=>test.shady.list.find(s=>s.k===k)?.said,guy.k,'Q reads what he calls to P');await picture('shady-calls')
      compare((await shady(p)).filter(s=>s.k===guy.k),(await shady(q)).filter(s=>s.k===guy.k),'on his way',1)
      await sleep(3000)
      await q.evaluate(async k=>{const {standing}=await import('./local-npcs.js'),s=test.shady.list.find(s=>s.k===k),o=standing().find(o=>Math.hypot(o.actor.position.x-s.x,o.actor.position.z-s.z)<.7);o.hit('shot',g.p)},guy.k)
      await until(p,k=>test.shady.list.find(s=>s.k===k)?.down,guy.k,'P sees him fall');await sleep(1300);await picture('shady-down')
    }
  }
  if(only.includes('gang')){
    // Round Põlva until there is one.
    const [gx,gz]=await p.evaluate(async()=>(await import('./projection.js')).project([26.998,57.845]))
    let c
    for(let i=0;i<14&&!c;i++){for(const page of [p,q])await go(page,gx+i*220,gz+i%2*200);await sleep(4500);c=await p.evaluate(()=>{const c=test.gangs.clash;return c&&c.mood==='fight'&&!c.winner&&c.t<130?c:null})}
    if(!c)bad.push('no gang fight found')
    else{
      await go(p,c.x+8,c.z+3,[c.x,c.z]);await sleep(1500);await go(q,c.x+5,c.z+8,[c.x,c.z]);await sleep(5000);await picture('gang')
      const both=await Promise.all([p,q].map(page=>page.evaluate(()=>{const c=test.gangs.clash;return c&&{k:c.k,mood:c.mood,winner:c.winner,t:c.t,lads:c.lads}})))
      const worst=both[0]&&both[1]?Math.max(...both[0].lads.map((l,i)=>off(l,both[1].lads[i]))):NaN
      say(both[0]?.k===both[1]?.k&&both[0]?.winner===both[1]?.winner&&worst<.8,`gang fight (${both[0]?.mood}): lads at most ${worst.toFixed(2)} m apart ${both.map(c=>c?.t.toFixed(2))}`)
      await p.evaluate(()=>test.gangs.talk());await sleep(700)
      await q.evaluate(()=>{g.runPrompt();g.G.action?.fn()});await p.locator('dialog button, .choice button, button',{hasText:/Aita võrukaid/}).first().click()
      await sleep(4000);await picture('gang-backed')
      await until(q,()=>test.gangs.clash?.winner==='voru','','the side P backs wins on Q\'s page too',60000);console.log('gang on both:',JSON.stringify(await Promise.all([p,q].map(page=>page.evaluate(()=>{const c=test.gangs.clash;return c&&{t:c.t,winner:c.winner,ev:test.people.note(c.k)?.ev}})))))
    }
  }
  if(only.includes('motorcade')){
    for(const page of [p,q])await go(page,488,1300);await sleep(3000)
    await p.evaluate(()=>test.motorcade.host('Soome'));await q.evaluate(()=>test.motorcade.host('Soome'))
    say(await p.evaluate(()=>test.motorcade.spawn()||!!test.motorcade.line||test.people.notes.some(n=>n.k[0]==='m')),'the motorcade sets off')
    await until(q,()=>test.motorcade.line,'','Q sees it');await sleep(5000)
    const at=()=>Promise.all([p,q].map(page=>page.evaluate(()=>{const c=test.motorcade.line;return {...c,...c?.cars[1],now:g.net.now()}})))
    let [l,m]=await at();say(off(l,m)<11*Math.abs(l.now-m.now)/1000+.6,`motorcade: SUV ${off(l,m).toFixed(2)} m apart, asked ${Math.abs(l.now-m.now).toFixed(0)} ms apart`)
    // Beside its way, 14 m ahead of the SUV and 4.5 m to the side, so that it does not run the player over.
    await p.evaluate(async()=>{const at=()=>({...test.motorcade.line.cars[1]}),c=at();await new Promise(r=>setTimeout(r,300));const d=at(),l=Math.hypot(d.x-c.x,d.z-c.z)||1,u=(d.x-c.x)/l,v=(d.z-c.z)/l;Object.assign(g.p,{x:d.x+u*14-v*4.5,z:d.z+v*14+u*4.5})})
    await until(q,()=>test.motorcade.line?.stopped&&test.motorcade.line.guards.length===2,'','Q sees it stop and the guards get out')
    l=(await at())[0];await go(q,l.x+7,l.z+7,[l.x,l.z]);await p.evaluate(([x,z])=>{const {p}=g;p.a=Math.atan2(p.x-x,p.z-z)},[l.x,l.z]);await sleep(1500);await picture('motorcade');console.log('motorcade on both:',JSON.stringify(await Promise.all([p,q].map(page=>page.evaluate(()=>{const c=test.motorcade.line;return c&&{stopped:c.stopped,guards:c.guards.length,away:Math.hypot(c.cars[1].x-g.p.x,c.cars[1].z-g.p.z)}})))));[l,m]=await at();say(off(l,m)<.05,'standing in the same place')
    await q.evaluate(async()=>{const {standing}=await import('./local-npcs.js');for(const o of standing())if(o.name==='Turvamees'){o.hit('shot',g.p);break}})
    await until(p,()=>test.motorcade.line?.guards.some(o=>o.down),'','P sees the guard Q shot fall');await sleep(1500);await picture('motorcade-shot')
  }
  if(only.includes('kapajev')){
    const {x,z,a}=await p.evaluate(()=>{const m=test.kapajev.middle;return {...m,a:test.kapajev.frame.a}})
    for(const page of [p,q])await go(page,x+6,z+5);await sleep(3000)
    await p.evaluate(([x,z,a])=>g.net.change({'ride:kapa1':{type:'Estate',id:'kapa1',x,z,a:a-Math.PI/2,wear:0,tyres:0,color:0x9a3030}}),[x,z,a]);await sleep(1500)
    for(const page of [p,q])await page.evaluate(([x,z,i])=>Object.assign(g.p,{x:x+(i?1.9:-.5),z:z+(i?-1.4:2.2)}),[x,z,page===q])
    await sleep(1200);await p.evaluate(()=>test.kapajev.work());await sleep(1000)
    say(await p.evaluate(()=>!!test.kapajev.job?.since),'P works');await q.evaluate(()=>test.kapajev.work());await sleep(400);await picture('kapajev')
    say(await q.evaluate(()=>!test.kapajev.job)&&await until(q,()=>/ametis/.test(document.body.innerText),'','the words come',8000),'Q is told that he is busy')
    await p.evaluate(()=>test.kapajev.hurry());await until(q,()=>test.kapajev.shelf.step===1,'','Q sees the first part on the shelf')
    await p.evaluate(()=>{test.kapajev.work()});await sleep(500);await p.evaluate(()=>test.kapajev.work());await sleep(700)
    await q.evaluate(()=>test.kapajev.work());await sleep(700);say(await q.evaluate(()=>test.kapajev.job?.step===1),'Q goes on from the second part')
  }
  // Standing there for a while: what it costs.
  const from=bytes.map(c=>({...c}));await sleep(15000)
  console.log('idle, bytes/s out and in per page:',bytes.map((c,i)=>[((c.out-from[i].out)/15).toFixed(1),((c.in-from[i].in)/15).toFixed(1)].join('/')).join('  '))
  console.log('whole run, bytes out/in per page:',bytes.map(c=>c.out+'/'+c.in+' in '+c.n+' messages').join('  '))
}catch(e){bad.push(e.message);console.log(e.stack)}finally{
  console.log('page errors:',errors.length?[...new Set(errors)].slice(0,12).join('\n'):'none');console.log(bad.length?'FAILED: '+bad.join(' | '):'all the same');await browser.close();process.exitCode=bad.length?1:0
}
