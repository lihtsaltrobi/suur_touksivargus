// B2090: a big shared project played by two players from the first euro to the pay: money put in through the phone's app, votes, the look round the
// site, every step in the city, the ribbon, the opening, the pay, a walk against the walls and out on the pier. The second one plays at 844x390 with a
// finger; `pad` does it with a controller alone.
//   node dev/project-check.mjs --url http://127.0.0.1:8590 [--only tower,harbour,pad] [--shots dir] [--bold]
// --bold: every vote goes to the second choice, for the other looks.
// The server: DEBUG=1 MONEY_EARN_BURST=60000 and a database of its own; the check moves the projects' clock.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {kinds,at,spotOf,R} from '../public/project-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8590'},only:{type:'string',default:'tower,harbour,pad'},shots:{type:'string'},bold:{type:'boolean'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],good=[],{browser}=await launch(),h=3600e3
const ok=(part,what,yes,more='')=>{(yes?good:bad).push(part+': '+what+(yes?'':' '+(typeof more==='string'?more:JSON.stringify(more))));console.log((yes?'  jah ':'  EI  ')+part+': '+what+(yes?'':' '+JSON.stringify(more).slice(0,900)))}
async function join(name,size,init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},o.url,{size,season:'summer',time:'15:00',weather:'clear','no-freeze':true,hud:true,renderer:'webgl',init},name)
  page.setDefaultTimeout(15000);page.errors=errors
  await page.evaluate(async name=>{window.g=await import('./game.js');window.__g=g;window.earning=(await import('./earn.js')).earn;g.p.name=name;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)},name)
  page.until=async(expression,ms=10000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(expression))return true;await sleep(120)}return false}
  page.go=async(x,z,a)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z);g.p.a=a},[x,z,a]);await sleep(300);await page.until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await sleep(900);await page.evaluate(a=>{g.p.a=a},a);await sleep(300)}
  page.app=()=>page.evaluate(()=>document.querySelector('#firmaApp')?.innerText||'');page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'')
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.png'});page.cash=()=>page.evaluate(()=>Math.floor(g.stats.money))
  page.rich=async()=>{for(let i=0;i<16;i++){await page.evaluate(()=>earning(g.stats,900,'game'));await sleep(120)}return page.until(`g.stats.money>9000`)}
  page.site=k=>page.evaluate(k=>test.project.sites.find(s=>s.kind===k),k);page.mine=()=>page.evaluate(()=>test.project.mine);page.idle=()=>page.until(`!test.project.waiting`)
  page.show=async k=>{await page.evaluate(k=>test.project.show(k),k);await sleep(500)};page.away=async()=>{await page.evaluate(()=>{if(g.phoneApp.open)g.phoneApp.toggle()});await sleep(300)}
  page.press=async t=>{const b=page.locator('#firmaApp button',{hasText:new RegExp(t.replace(/[.*+?()]/g,'\\$&').replace(/ /g,'\\s?'))}).first();await b.scrollIntoViewIfNeeded().catch(()=>sleep(400).then(()=>b.scrollIntoViewIfNeeded()));await(small?b.tap():b.click());await sleep(200);await page.idle();await sleep(250)}
  page.hurry=async ms=>{await page.evaluate(ms=>test.project.hurry(ms),ms);await sleep(700)}
  // What a player sees from the street: the camera of the pictures, over the ground, away from the plot's middle by du, dv.
  page.view=async(k,n,[u,v,up],[tu,tv,tup],clock)=>{
    if(!o.shots)return
    const c=at(k,u,v),t=at(k,tu,tv);await page.evaluate(([c,t,up,tup])=>{const y=test.town.height(c.x,c.z)+up,ty=test.town.height(t.x,t.z)+tup,d=Math.hypot(t.x-c.x,t.z-c.z);debug.flyMode(true,{x:c.x,y,z:c.z,yaw:Math.atan2(c.x-t.x,c.z-t.z),pitch:-Math.atan2(ty-y,d)})},[c,t,up,tup]);void clock
    await sleep(700);await page.until(`debug.ready()`,60000);await sleep(1200);await page.evaluate(()=>{document.body.classList.add('b2090');const s=document.querySelector('#b2090')||Object.assign(document.head.appendChild(document.createElement('style')),{id:'b2090'});s.textContent='body.b2090 *{visibility:hidden!important}body.b2090 canvas{visibility:visible!important}'})
    await page.shot(n);await page.evaluate(()=>{document.body.classList.remove('b2090');debug.flyMode(false)});await sleep(200)
  }
  return page
}
const fits=async(page,say,n)=>{const l=await page.evaluate(()=>{const r=document.querySelector('#firmaApp').getBoundingClientRect();return [...document.querySelectorAll('#firmaApp button,#firmaApp input')].filter(e=>e.getClientRects().length).map(e=>[e.innerText||e.getAttribute('aria-label'),e.getBoundingClientRect()]).filter(([,b])=>b.height<39||b.left<r.left-1||b.right>r.right+1).map(([t,b])=>[t,Math.round(b.width),Math.round(b.height)])});say('every button fits a finger: '+n,!l.length,l)}
const views={tower:[[24,78,1.8],[0,0,21]],harbour:[[26,-42,3.2],[-4,4,3]]}
async function play(id,a,b){
  const k=kinds[id],say=(w,y,m)=>ok(id,w,y,m),gate=spotOf(k,'pit'),door=spotOf(k,'earn'),V=views[id],turn=k.at.a+(id==='tower'?0:Math.PI)
  await a.go(gate.x,gate.z,turn);say('no project: the plot is empty',await a.evaluate(k=>!test.projectSite.near.has(k)&&!test.project.sites.find(s=>s.kind===k).phase,id))
  const there=await a.evaluate(([k,F])=>{ // what the built town has on the plot
    const c=Math.cos(k.a),s=Math.sin(k.a),on=(x,z)=>{const dx=x-k.x,dz=z-k.z,u=dx*c-dz*s,v=dx*s+dz*c;return Math.abs(u)<F&&v>-F&&v<F},out=[]
    for(const t of test.town.tiles.values())for(const n of ['solids','props','rides','railings','things'])for(const q of t[n]||[])if(q.x!=null&&on(q.x,q.z))out.push(n+' '+q.x.toFixed(0)+','+q.z.toFixed(0))
    for(const f of g.G.walls)if(f.x!=null&&on(f.x,f.z))out.push('wall '+f.x.toFixed(0)+','+f.z.toFixed(0));return out},[k.at,k.ground])
  say('nothing of the town stands on it',!there.length,there.slice(0,20))
  await a.view(k,id+'-0-enne',...V);say('E begins one',/Vaba krunt/.test(await a.prompt()),await a.prompt())
  await a.keyboard.press('KeyE');await sleep(900);const page0=await a.app();say('the risk is written before the money',/Mis võib valesti minna/.test(page0)&&/Kõige halvem lõpp/.test(page0)&&/Sajast projektist lõpeb miinusega/.test(page0),page0.slice(0,900));await a.shot(id+'-app-arvuti')
  const cash=await a.cash();await a.press('Alusta ·');let s=await a.site(id);say('begun with the smallest part',s.phase==='raise'&&s.raised===k.least,s);say('paid once',await a.until(`Math.floor(g.stats.money)===${cash-k.least}`),[cash,await a.cash()])
  await a.press('€5 000');await a.press('Pane €5 000');s=await a.site(id);say('more put in',s.raised===k.least+5000,s)
  say('the other hears of it',await b.until(`test.project.sites.find(s=>s.kind==='${id}').raised===${k.least+5000}`));await b.show(id);await fits(b,say,'raise');await b.shot(id+'-app-telefon')
  await b.press('€5 000');await b.press('Pane €5 000');s=await b.site(id);say('the other is in with a finger',s.raised===k.least+10000&&s.holders===2,s)
  await a.show(id);await a.press(k.stages[0].options[1].name);await b.press(k.stages[0].options[0].name);s=await a.site(id);say('votes weigh as much as the money',s.count[1]>s.count[0]&&Math.abs(s.count[0]+s.count[1]-100)<.2,s.count);await a.away();await b.away()
  await a.view(k,id+'-1-kogumine',...V)
  await a.hurry(R.raise);s=await a.site(id);say('the work begins',s.phase==='permit'&&s.picks.permit===1,s)
  await a.go(gate.x,gate.z,turn);say('the manager is at the gate',await a.until(`test.projectSite.state().find(q=>q.kind==='${id}')?.man`));say('E looks it over',/Vaata ehitus üle/.test(await a.prompt()),await a.prompt())
  await a.keyboard.press('KeyE');await a.until(`test.project.sites.find(s=>s.kind==='${id}').visits===1`);s=await a.site(id);say('the risk is less',s.visits===1,s);await sleep(300);await a.shot(id+'-juht')
  await a.view(k,id+'-2-luba',...V)
  // Through the hoarding nobody comes: against it with W for two seconds.
  const o0=at(k,-9,k.gate.v);await a.go(o0.x,o0.z,turn);await a.keyboard.down('KeyW');await sleep(2200);await a.keyboard.up('KeyW');const w0=await a.evaluate(([k])=>{const c=Math.cos(k.a),s=Math.sin(k.a),dx=g.p.x-k.x,dz=g.p.z-k.z;return dx*s+dz*c},[k.at]);say('the hoarding holds',Math.abs(w0)>=k.ground-.6,w0)
  // What is drawn at body height stops a body (docs/solids.md), at every step.
  const solid=async n=>{const l=await a.evaluate(async([id,x,z])=>{const {throughs}=await import('./walk-through.js'),b=test.projectSite.near.get(id);return throughs({x,z},{far:34,also:{roots:[b.g,b.moving],solids:[...b.props,...b.walls]}})},[id,k.at.x,k.at.z]);say('nothing to walk through: '+n,!l.length,l.slice(0,8));console.log('       '+n+': '+await a.evaluate(id=>{const b=test.projectSite.near.get(id);let n=0,m=0;for(const g of [b.g,b.moving])g.traverse(o=>{if(o.isMesh){n++;m+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});return n+' meshes, '+Math.round(m)+' triangles, '+b.props.length+' props, '+b.walls.length+' walls'},id))}
  const to=async(phase,part)=>{for(let i=0;i<12;i++){const s=await a.site(id),n=await a.evaluate(()=>g.net.now());if(o.bold&&s.vote&&s.count[1]<50)await a.evaluate(([k,v])=>test.project.send('vote',{kind:k,vote:v,i:1}),[id,s.vote]).then(()=>a.idle());if(s.phase===phase){const left=s.until-n,long=s.until-s.at,go=part*long-(long-left);if(go>0)await a.hurry(go);return}await a.hurry(s.until-n+1000)}}
  for(const [phase,part,n] of [['pit',.7,'3-vundament'],['frame',.3,'4-karkass'],['frame',.8,'5-korrused'],['facade',.55,'6-fassaad']]){
    await to(phase,part);await b.until(`test.project.sites.find(s=>s.kind==='${id}').phase==='${phase}'`)
    if(n==='3-vundament'){await a.show(id);await a.shot(id+'-app-ehitus');await b.show(id);await fits(b,say,'building');await b.shot(id+'-app-telefon-ehitus');await a.away();await b.away()}
    await a.view(k,id+'-'+n,...V);await solid(n)
  }
  await to('wait',0);s=await a.site(id);await a.hurry(s.openAt-(await a.evaluate(()=>g.net.now()))-60e3);await a.go(door.x,door.z,turn);await b.go(door.x+3,door.z+1.5,turn);say('the ribbon hangs',await a.until(`!!test.projectSite.near.get('${id}')?.ribbon`));say('not before its time',!/Lõika/.test(await a.prompt()),await a.prompt())
  await a.shot(id+'-7-lint');await a.hurry(90e3);say('E cuts it',await a.until(`/Lõika lint läbi/.test(document.querySelector('#prompt')?.textContent)`),await a.prompt());await a.keyboard.press('KeyE')
  say('open for both',await b.until(`test.project.sites.find(s=>s.kind==='${id}').phase==='earn'`)&&await b.until(`test.projectSite.state().find(q=>q.kind==='${id}')?.show`,20000));s=await a.site(id);say('who cut it is told',s.ribbon.length>0,s)
  await sleep(13000);const [pa,pb]=await Promise.all([a,b].map(q=>q.evaluate(id=>{const b=test.projectSite.near.get(id);return {n:b.people.length,at:b.people.slice(0,6).map(c=>[c.q.x.toFixed(2),c.q.z.toFixed(2)].join()),key:b.key}},id)));say('people have come, the same for both',pa.n>8&&pa.key===pb.key&&pa.at.join()===pb.at.join(),[pa,pb]);await a.shot(id+'-8-avamine')
  await a.view(k,id+'-9-avatud',...V)
  await a.evaluate(()=>{const e=document.querySelector('#dbgClock');e.value='22:30';e.onchange({target:e})});await sleep(400);await a.view(k,id+'-9-avatud-ohtu',...V);await a.evaluate(()=>{const e=document.querySelector('#dbgClock');e.value='15:00';e.onchange({target:e})})
  await solid('open');say('it goes by itself',await a.until(`!test.projectSite.state().find(q=>q.kind==='${id}')?.show`,90000)&&await a.evaluate(id=>test.projectSite.near.get(id).people.length===0,id))
  // Against the wall beside the door.
  const wall=id==='tower'?[8,11]:[-10,-18.5],q=at(k,...wall);await a.go(q.x,q.z,turn);await a.keyboard.down('KeyW');await sleep(2500);await a.keyboard.up('KeyW');const v1=await a.evaluate(([k])=>{const c=Math.cos(k.a),s=Math.sin(k.a),dx=g.p.x-k.x,dz=g.p.z-k.z;return dx*s+dz*c},[k.at]);say('the wall holds',id==='tower'?v1>8:v1<-15.6,v1)
  if(id==='harbour'){
    const q=at(k,0,-7);await a.go(q.x,q.z,k.at.a+Math.PI);await a.keyboard.down('KeyW');await a.until(`Math.hypot(g.p.x-(${at(k,0,30).x}),g.p.z-(${at(k,0,30).z}))<3`,16000);await a.keyboard.up('KeyW')
    const r=await a.evaluate(()=>({y:g.p.y,ground:test.town.height(g.p.x,g.p.z),swims:!!g.p.swimming,x:g.p.x,z:g.p.z}));say('one walks out on the pier',r.y>r.ground+.8&&!r.swims,r);await a.shot('harbour-kail')
    const wet=await a.evaluate(async q=>{const {water}=await import('./boats.js');return [water(q[0].x,q[0].z),water(q[1].x,q[1].z),water(q[2].x,q[2].z)]},[at(k,0,20),at(k,10,30),at(k,9,55)]);say('no boat goes through it, beside it they do',!wet[0]&&wet[1]&&wet[2],wet)
  }
  await to('earn',.5);const was=(await b.mine()).parts[id].got;for(let i=0;i<k.days+2&&(await a.site(id)).phase==='earn';i++){const s=await a.site(id);await a.hurry(s.until-(await a.evaluate(()=>g.net.now()))+1000)}
  s=await a.site(id);say('sold',s.phase==='down',s);await a.evaluate(()=>test.project.load(true));await b.evaluate(()=>test.project.load(true));await sleep(500);const [ma,mb]=[await a.mine(),await b.mine()],whole=s.reserve+s.income+s.sold;for(const [m,n] of [[ma,k.least+5000],[mb,5000]])say('paid exactly by the part: '+m.parts[id].got,Math.abs(m.parts[id].got-whole*n/k.goal)<1.5,[m.parts[id],whole]);void was
  await a.view(k,id+'-x-lammutus',...V)
  await b.evaluate(()=>test.project.show('money'));await sleep(400);await fits(b,say,'money');await b.shot(id+'-app-telefon-raha');const had=await b.cash(),c=await b.mine();await b.press('Võta välja').catch(()=>{});await b.evaluate(n=>test.project.send('take',{n}),Math.min(5000,Math.floor(c.own/100)));await b.idle();say('the money is in the pocket',await b.until(`Math.floor(g.stats.money)===${had+Math.min(5000,Math.floor(c.own/100))}`),[had,await b.cash(),c])
  await a.hurry(R.down);say('the plot is as it was',await a.until(`!test.projectSite.near.has('${id}')`));await b.away();await a.show('money');await a.shot(id+'-app-raha');await a.away()
}
const parts={
  async pad(){
    const page=await join('Pult',[1080,640],plug),q=padHand(page),say=(w,y,m)=>ok('pad',w,y,m),k=kinds.tower,g=spotOf(k,'');await page.rich();await page.go(g.x,g.z,0)
    await q.press('X',90,900);let t=await q.top();if(!t?.text?.includes('Tornmaja')){await q.press('A',90,900);t=await q.top()}say('the plot opens the app',!!t?.text?.includes('Tornmaja'),t)
    await q.to('€1000');await q.press('A',90,400);await q.to('Alusta ·');await page.shot('pad');await q.press('A',90,900);say('a part bought',await page.until(`test.project.sites.find(s=>s.kind==='tower').raised===1000`),await q.top())
    await q.to('Kõrgem torn');await q.press('A',90,900);say('a vote given',await page.until(`test.project.mine.parts.tower?.vote===1`),await q.top());await q.press('B',90,400);await q.press('B',90,400);await q.press('B',90,400);say('B shuts it',!(await q.top()),await q.top())
    ok('pad','no error in the page',!page.errors.length,page.errors.slice(0,3));await page.close()
  }
}
const t0=Date.now(),names=o.only.split(',')
try{
  const played=names.filter(n=>kinds[n])
  if(played.length){
    const a=await join('Anu',[1280,720]),b=await join('Peeter',[844,390]);ok('all','rich',await a.rich()&&await b.rich())
    if(played.length===1||played[0]==='tower'){await a.evaluate(()=>{g.phoneApp.toggle();g.phoneApp.use('firma')});await sleep(600);ok('all','a line in the app',/Suured projektid/.test(await a.app()),await a.app());await a.shot('app-nimekiri');await a.away()}
    for(const n of played)try{await play(n,a,b)}catch(e){ok(n,'ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/project-check[^\n]*/g)||[]).slice(0,2).join())}
    for(const p of [a,b]){ok('all','no error in the page',!p.errors.length,p.errors.slice(0,3));await p.close()}
  }
  if(names.includes('pad'))await parts.pad()
}catch(e){ok('all','ran to the end',false,e.message.split('\n')[0]+' '+(e.stack.match(/project-check[^\n]*/g)||[]).slice(0,2).join())}
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' · '+good.length+' '+((Date.now()-t0)/1000).toFixed(0)+' s');await browser.close();process.exit(bad.length?1:0)
