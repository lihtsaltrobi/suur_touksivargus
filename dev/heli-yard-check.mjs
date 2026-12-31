// B2344: the helicopter yard played in the page (docs/salon.md): walked into by its gate, a helicopter painted at the pot, sat in, flown for a test and given
// back, bought, and flown off its pad; on phones of 390 and 360 px and lying, with a controller alone; how a test flight ends by time, distance, a crash
// and the police; two at once, who each see their own paint, and what one of them may not do to the other's test flight.
//   node dev/heli-yard-check.mjs [--port 9134] [--only keys,two,phone,small,lying,pad,ends,full] [--shots dir] [--renderer webgl|webgpu]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {stands,heliYard,flight} from '../public/salon-rules.js'
import {heli as Y,world,pots,board,byDoor,before} from '../public/sale-yard-rules.js'
import {layouts} from '../public/seats.js'
const {values:o}=parseArgs({options:{port:{type:'string',default:'9134'},only:{type:'string',default:'keys,two,phone,small,lying,pad,ends,full'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],url='http://127.0.0.1:'+o.port,S=heliYard.site,[saask,kiil]=Y.shows
const server=spawn(process.execPath,['server.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url)),stdio:'ignore',env:{...process.env,PORT:o.port,DEBUG:'1',MONEY_CREDIT_MAX:'1000000',MONEY_EARN_BURST:'9000000',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'}})
process.on('exit',()=>server.kill());let up=false
for(let i=0;i<100&&!up&&server.exitCode===null;i++){await sleep(200);up=await fetch(url).then(r=>r.ok,()=>false)}
if(!up||server.exitCode!==null){console.log('VIGA no server of its own on port '+o.port+' (is the port taken?)');process.exit(1)}
const {browser}=await launch({webgpu:o.renderer==='webgpu'})
const say=(part,what,yes,more='')=>{console.log((yes?'  korras ':'  VIGA   ')+part+': '+what+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(part+': '+what)}
async function join(name,size=[1280,720],init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,renderer:o.renderer,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,init},name)
  page.setDefaultTimeout(9000);page.errors=errors;page.small=small
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden&&test.bank.purse.ready,null,{timeout:240000})
  await page.evaluate(async()=>{window.g=await import('./game.js');window.R=await import('./sale-yard-rules.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.p.input=performance.now()},100)})
  Object.assign(page,{until:async(f,ms=9000,arg)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(f,arg))return true;await sleep(80)}return false}})
  page.label=()=>page.evaluate(()=>g.G.action?.label||'')
  page.offers=async re=>{for(let i=0;i<30;i++){if(re.test(await page.label()))return true;await sleep(120)}return false}
  page.key=async(code,ms=80)=>{await page.keyboard.down(code);await sleep(ms);await page.keyboard.up(code);await sleep(250)}
  page.go=async(q,a)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z,a);g.p.a=a},[q.x,q.z,a]);await sleep(1500);await page.until(()=>debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden,90000);await page.until(()=>test.heliYard.built,30000);await sleep(500)}
  page.at=async(q,a=0)=>{const w=world(Y,q);await page.evaluate(([x,z,a])=>{Object.assign(g.p,{x,z,a,y:g.floor(x,z)});g.G.vy=0},[w.x,w.z,S.a+a]);await sleep(600)}
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:88})
  page.rich=async()=>{await page.evaluate(()=>test.bank.purse.change(90000,'test'));await sleep(900)}
  page.cash=()=>page.evaluate(()=>test.bank.purse.cash);page.card=()=>page.evaluate(()=>g.stats.card?.left()||0)
  page.does=async()=>{if(small)await page.locator('#pad .act').first().tap();else await page.key('KeyE');await sleep(300)}
  page.press=async(sel,text)=>{const b=page.locator('#vurrWindow '+sel,text?{hasText:text}:{}).first();await (small?b.tap():b.click());await sleep(400)}
  return page
}
const fits=page=>page.evaluate(()=>{const d=document.querySelector('#vurrWindow'),r=d.getBoundingClientRect(),b=[...d.querySelectorAll('button')].filter(q=>q.getClientRects().length).map(q=>q.getBoundingClientRect());return {ok:r.left>=-1&&r.right<=innerWidth+40&&b.every(q=>q.height>=43),low:b.filter(q=>q.height<43).length}})
const flies=page=>page.until(()=>!!g.G.heli&&test.salonDrive.driving(),9000),back=page=>page.until(()=>!g.G.heli&&!test.salonDrive.on,9000)
const trials=page=>page.evaluate(()=>Object.keys(g.net.state).filter(k=>/proov-/.test(k)&&g.net.state[k]).length)
const own=page=>page.evaluate(()=>Object.entries(g.net.state).filter(([k,v])=>k.startsWith('craft:own-')&&v).map(([,v])=>v))
const nearYard=page=>page.evaluate(([x,z])=>({d:Math.hypot(g.p.x-x,g.p.z-z),air:g.p.y-g.floor(g.p.x,g.p.z),health:g.stats.health,fall:!!g.p.fall&&g.net.now()-g.p.fall<1600}),[S.x,S.z])
const whole=q=>q.d<30&&Math.abs(q.air)<.5&&q.health>=100&&!q.fall
const front={x:S.x,z:S.z-27}

async function play(name,size){
  const a=await join(name,size),ok=(w,y,m)=>say(name,w,y,m);await a.rich();await a.evaluate(()=>{g.stats.health=100});await a.go(front,S.a)
  await a.shot(name+'-varav')
  // A story's scene may open just now and let go of every key: held again until one is in.
  if(!a.small)await a.keyboard.down('KeyW');await a.evaluate(z=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{if(g.p.z>z||Date.now()-t0>9000){clearInterval(t);g.w.keys.delete('KeyW');res()}else g.w.keys.add('KeyW')},50)}),S.z-18.5);if(!a.small)await a.keyboard.up('KeyW')
  ok('walks in through the gate',(await nearYard(a)).d<19.5,await nearYard(a));await a.shot(name+'-sees')
  await a.at(before(pots(saask)[1]));ok('a pot of paint is offered',await a.offers(/Värvi Sääsk S-2 punaseks/),await a.label());await a.does();ok('the helicopter is red at once',await a.evaluate(()=>test.heliYard.paintOf('saask')===0xc8102e))
  await a.at(byDoor(saask,layouts.saask.pilot),2);ok('the seat is offered',await a.offers(/Istu sisse · Sääsk/),await a.label());await a.does();ok('in the seat',await a.until(()=>test.heliYard.sat==='saask'&&g.p.bench));await sleep(700);await a.shot(name+'-istub')
  await a.does();ok('and out, on the ground',await a.until(()=>!test.heliYard.sat&&!g.p.bench)&&whole(await nearYard(a)),await nearYard(a))
  await a.at(before(board(kiil),1),0);ok('the board is offered',await a.offers(/Kiil K-5 · proovi või osta/),await a.label());await a.does();ok('the window is open',await a.until(()=>test.heliYard.win?.open));await sleep(600);let f=await fits(a);ok('it fits, nothing low for a finger',f.ok,f);await a.shot(name+'-kopter')
  await a.press('[data-tab=koik]');await a.shot(name+'-nimekiri');await a.press('.win-name','Sääsk S-2');ok('another is chosen in the list',await a.evaluate(()=>test.heliYard.type()==='saask'));await a.press('[data-tab=sinu]')
  const had0=(await own(a)).map(v=>v.id)
  await a.press('.win-btn','Proovilend');ok('a test flight begins in the seat',await flies(a));await sleep(2300)
  await a.evaluate(()=>g.w.keys.add('Space'));await sleep(3500);await a.evaluate(()=>{g.w.keys.delete('Space');g.w.keys.add('KeyW')});await sleep(2500);await a.evaluate(()=>g.w.keys.delete('KeyW'))
  const h=await a.evaluate(()=>({up:g.G.heli?.y-g.floor(g.p.x,g.p.z),line:document.querySelector('#salonLine')?.textContent,hidden:document.querySelector('#salonLine')?.hidden}));ok('it flies as any other, and a line says how long',h.up>6&&/Proovilend · 2:/.test(h.line)&&!h.hidden,h);await a.shot(name+'-lend')
  ok('it is nobody\'s: the shop has none of it',(await own(a)).every(v=>had0.includes(v.id)));ok('nothing but its end is offered',await a.offers(/Lõpeta proovilend/),await a.label())
  await a.does();ok('back in the yard',await back(a));await sleep(900);ok('whole, on the ground, out of the air',whole(await nearYard(a)),await nearYard(a));ok('the test helicopter is gone',!await trials(a));await a.shot(name+'-tagasi')
  const had=await a.cash()+await a.card();await a.evaluate(()=>test.heliYard.open('sinu'));await sleep(500);await a.press('.win-btn.go');ok('bought',await a.until(()=>!test.heliYard.win.open));await sleep(900)
  ok('for the price shown',Math.round(had-await a.cash()-await a.card())===22000,[had,await a.cash(),await a.card()])
  const v=(await own(a))[0];ok('it waits on a pad of the yard, red',!!v&&v.color===0xc8102e&&stands(S).some(q=>Math.hypot(q.x-v.x,q.z-v.z)<.1),v);if(!v)return a
  await a.evaluate(v=>{const x=v.x+Math.cos(v.a)*2.8,z=v.z-Math.sin(v.a)*2.8;Object.assign(g.p,{x,z,y:g.floor(x,z),a:v.a+Math.PI/2})},v);await a.until(()=>/kopterisse/.test(g.G.action?.label||''),4000);await a.shot(name+'-ootab');await a.does();ok('in one\'s own',await a.until(()=>!!g.G.heli),await a.label());await sleep(2300);ok('and it is seen while it stands',await a.evaluate(()=>g.G.actors.get('me').visible))
  await a.evaluate(()=>g.w.keys.add('Space'));await sleep(3000);await a.evaluate(()=>g.w.keys.delete('Space'));ok('and off',await a.evaluate(()=>g.G.heli?.y-g.floor(g.p.x,g.p.z)>4&&!g.G.heli.landed));await a.shot(name+'-minek')
  ok('no errors',!a.errors.length,a.errors.slice(0,3));return a
}
const parts={
  keys:()=>play('klahvid',[1280,720]),phone:()=>play('telefon',[390,844]),small:()=>play('vaike',[360,740]),lying:()=>play('pikali',[844,390]),
  // Every way a test flight ends, and what the police change.
  async ends(){
    const a=await join('Lopp');await a.go(front,S.a);await a.evaluate(()=>{g.stats.health=100})
    const fly=async()=>{await a.at({u:0,v:11});await a.evaluate(()=>test.heliYard.drive());const y=await flies(a);await a.evaluate(()=>{Object.assign(g.G.heli,{spin:1,landed:false,y:g.G.heli.y+60})});await sleep(400);return y}
    say('ends','a flight',await fly());await a.evaluate(([x,z,far])=>{g.G.heli.x=x+far+60;g.G.heli.z=z},[S.x,S.z,flight.far]);say('ends','too far: back',await back(a));await sleep(900);say('ends','too far: whole on the ground',whole(await nearYard(a)),await nearYard(a))
    await a.evaluate(()=>g.net.now);await sleep(600);say('ends','another flight',await fly());await a.evaluate(()=>{g.G.heli.vy=-14;g.G.heli.y=g.floor(g.p.x,g.p.z)+1.5});say('ends','a crash: back at once',await back(a));await a.shot('kukkus');await sleep(900);say('ends','a crash: whole on the ground, nothing paid',whole(await nearYard(a)),await nearYard(a));say('ends','nothing of it is left',!await trials(a))
    const said=await a.evaluate(()=>new Promise(res=>{const was=g.net.onSalon;g.net.onSalon=m=>{g.net.onSalon=was;res(m.error||'')};setTimeout(()=>test.heliYard.drive(),500);setTimeout(()=>res('none'),4000)}));say('ends','after a crash the next one waits',/sekundi/.test(said),said)
    await a.evaluate(()=>{g.w.wanted=40;test.heliYard.open('sinu')});await sleep(500);say('ends','the window says what the police change, before one pays',await a.evaluate(()=>/Politsei otsib/.test(document.querySelector('#vurrWindow').innerText)));await a.shot('politsei');return a
  },
  async two(){
    const a=await join('Anna'),b=await join('Bert');await a.go(front,S.a);await b.go(front,S.a);await a.evaluate(()=>test.heliYard.pick('kiil5',0xc8102e));await b.evaluate(()=>test.heliYard.pick('kiil5',0xf5f5f7));await a.at({u:-1,v:12});await b.at({u:2,v:12});await sleep(900)
    say('two','they see each other',await a.evaluate(()=>g.w.others.length===1)&&await b.evaluate(()=>g.w.others.length===1));say('two','each their own paint',await a.evaluate(()=>test.heliYard.paintOf('kiil5'))!==await b.evaluate(()=>test.heliYard.paintOf('kiil5')));await a.shot('kaks-anna');await b.shot('kaks-bert')
    await b.evaluate(()=>test.heliYard.getIn('saask'));await a.at({u:-13,v:7},0);await sleep(1300);say('two','one sees the other sit',await a.evaluate(()=>!!g.w.others[0]?.bench));await a.shot('kaks-istub');await b.evaluate(()=>test.heliYard.getOut())
    await a.evaluate(()=>test.heliYard.drive());say('two','Anna flies',await flies(a));await sleep(900)
    const at=await a.evaluate(()=>({x:g.p.x,z:g.p.z}));await b.evaluate(({x,z})=>Object.assign(g.p,{x:x+3,z,y:g.floor(x+3,z)}),at);await sleep(1200);say('two','nobody gets in beside a test pilot',!/kaasa|kopterisse/.test(await b.label()),await b.label());await b.shot('kaks-proov')
    const r=await b.evaluate(async()=>{const k=Object.keys(g.net.state).find(k=>k.startsWith('craft:proov-')),v=g.net.state[k],give=c=>new Promise(res=>{g.net.change(c,()=>res('took'),()=>res('no'));setTimeout(()=>res('silent'),2500)});const r=[await give({[k]:{...v,owner:g.net.id}}),await give({[k]:null})];return {r,left:!!g.net.state[k],owner:g.net.state[k]?.owner}})
    say('two','nobody else takes or removes it',r.r.every(x=>x!=='took')&&r.left&&r.owner===await a.evaluate(()=>g.net.id),r)
    await b.evaluate(()=>test.heliYard.drive());say('two','Bert flies too, from another pad',await b.until(()=>!!g.G.heli,2500)||(await b.at({u:0,v:11}),await b.evaluate(()=>test.heliYard.drive()),await flies(b)));await sleep(900);say('two','two test flights at once',await trials(a)===2,await trials(a))
    await b.evaluate(()=>test.salonDrive.stop());await back(b);await b.evaluate(()=>debug.teleport(3600,2150,0));await sleep(3500);say('two','bought from elsewhere: refused',/Kopteriõu/.test(await b.evaluate(()=>new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;res(m.error||'')};g.net.send({autod:{buy:{type:'saask',color:0xf2a900}}})}))))
    await a.context().close();await sleep(1500);say('two','it goes when its pilot does',!await trials(b));return b
  },
  // Three bought and left there: the fourth is one's own all the same.
  async full(){
    const a=await join('Rikas');await a.rich();await a.go(front,S.a);await a.at({u:0,v:11})
    for(let i=0;i<4;i++){await a.evaluate(()=>{test.heliYard.pick('saask');test.heliYard.open('sinu')});await sleep(500);if(i===3){say('full','the window says so before one pays',await a.evaluate(()=>/Platsid on praegu kinni/.test(document.querySelector('#vurrWindow').innerText)));await a.shot('tais')}await a.press('.win-btn.go');await a.until(()=>!test.heliYard.win.open);await sleep(700)}
    say('full','three stand on the pads',(await own(a)).length===3,(await own(a)).length);const q=await a.evaluate(()=>new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was(m);res(m.crafts.map(c=>c.out))};g.net.send({autod:{view:true}})}));say('full','the fourth is owned and waits for the phone',q.length===4&&q.filter(x=>!x).length===1,q);await a.shot('platsid');return a
  },
  async pad(){
    const a=await join('Pult',[1280,720],plug);await a.rich();const h=padHand(a);await a.go(front,S.a);await a.at(byDoor(saask,layouts.saask.pilot),2);await h.press('X');say('pad','□ sits in',await a.until(()=>test.heliYard.sat==='saask'));await sleep(400);await h.press('Y');say('pad','△ opens the window from the seat',await a.until(()=>test.heliYard.win?.open));await sleep(400);await a.shot('pult-aken')
    await h.press('right');await sleep(300);say('pad','the D-pad changes the colour',await a.evaluate(()=>test.heliYard.paintOf('saask')!==0xf2a900));await h.press('LB');await sleep(300);say('pad','L1 turns to the list',await a.evaluate(()=>test.heliYard.win.win.at==='koik'));await h.press('B');await sleep(400);say('pad','○ shuts it',await a.evaluate(()=>!test.heliYard.win.open));await h.press('X');say('pad','□ gets out',await a.until(()=>!test.heliYard.sat))
    await a.evaluate(()=>test.heliYard.drive());say('pad','flies',await flies(a));await sleep(1800);await h.set('RT',1);await sleep(3000);await h.set('RT',0);say('pad','R2 climbs',await a.evaluate(()=>g.G.heli&&!g.G.heli.landed));await h.press('X');say('pad','□ ends the flight',await back(a));return a
  }
}
for(const part of o.only.split(',')){console.log(part);try{const a=await parts[part]();if(a?.context&&!a.isClosed())await a.context().close()}catch(e){say(part,'ran to the end',false,e.message.slice(0,400))}}
await browser.close();server.kill();console.log(bad.length?'VIGA '+bad.length+'\n'+bad.join('\n'):'KORRAS');process.exit(bad.length?1:0)
