// B2345: the boat quay played in the page (docs/salon.md): walked onto from the shore, a boat painted at the pot, stood in, sailed for a test and given
// back, bought, and sailed off its berth; the yacht walked through from its stern to its wheel and its cabins, and bought; on phones of 390 and 360 px and
// lying, with a controller alone; how a test ride ends by time, distance, a wreck and the police; two at once; out of the water; full berths.
//   node dev/boat-quay-check.mjs [--port 9136] [--only keys,yacht,two,phone,small,lying,pad,ends,full] [--shots dir] [--renderer webgl|webgpu]
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {stands,boatQuay,cruise} from '../public/salon-rules.js'
import {quay as Y,world,pots,board,byDoor,before} from '../public/sale-yard-rules.js'
const {values:o}=parseArgs({options:{port:{type:'string',default:'9136'},only:{type:'string',default:'keys,yacht,two,phone,small,lying,pad,ends,full'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],url='http://127.0.0.1:'+o.port,S=boatQuay.site,show=t=>Y.shows.find(q=>q.type===t),kala=show('kala'),kaater=show('kaater'),jaht=show('merineitsi')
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
  page.go=async(q,a)=>{await page.evaluate(([x,z,a])=>{debug.teleport(x,z,a);g.p.a=a},[q.x,q.z,a]);await sleep(1500);await page.until(()=>debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden,90000);await page.until(()=>test.boatQuay.built,30000);await sleep(500)}
  page.at=async(q,a=0,yy)=>{const w=world(Y,q);await page.evaluate(([x,z,a,yy])=>{Object.assign(g.p,{x,z,a,y:yy??-13.75});g.G.vy=0},[w.x,w.z,S.a+a,yy]);await sleep(600)}
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:88})
  page.rich=async()=>{await page.evaluate(()=>test.bank.purse.change(900000,'test'));await sleep(900)}
  page.cash=()=>page.evaluate(()=>test.bank.purse.cash);page.card=()=>page.evaluate(()=>g.stats.card?.left()||0)
  page.does=async()=>{if(small)await page.locator('#pad .act').first().tap();else await page.key('KeyE');await sleep(300)}
  page.press=async(sel,text)=>{const b=page.locator('#varvasWindow '+sel,text?{hasText:text}:{}).first();await (small?b.tap():b.click());await sleep(400)}
  return page
}
const fits=page=>page.evaluate(()=>{const d=document.querySelector('#varvasWindow'),r=d.getBoundingClientRect(),b=[...d.querySelectorAll('button')].filter(q=>q.getClientRects().length).map(q=>q.getBoundingClientRect());return {ok:r.left>=-1&&r.right<=innerWidth+40&&b.every(q=>q.height>=43),low:b.filter(q=>q.height<43).length}})
const sails=page=>page.until(()=>!!g.G.boat&&test.salonDrive.driving(),9000),back=page=>page.until(()=>!g.G.boat&&!test.salonDrive.on,9000)
const trials=page=>page.evaluate(()=>Object.keys(g.net.state).filter(k=>/proov-/.test(k)&&g.net.state[k]).length)
const own=page=>page.evaluate(()=>Object.entries(g.net.state).filter(([k,v])=>k.startsWith('craft:own-')&&v).map(([,v])=>v))
const nearYard=page=>page.evaluate(([x,z])=>({d:Math.hypot(g.p.x-x,g.p.z-z),air:g.p.y+13.8,wet:!!g.p.swimming,health:g.stats.health,fall:!!g.p.fall&&g.net.now()-g.p.fall<1600}),[S.x,S.z])
const whole=q=>q.d<30&&Math.abs(q.air)<.3&&!q.wet&&q.health>=100&&!q.fall
const front={x:S.x,z:S.z+37}

const door=q=>byDoor(q,[0,0])
const refused=(page,ride)=>page.evaluate(ride=>new Promise(res=>{const was=g.net.onSalon;g.net.onSalon=m=>{g.net.onSalon=was;was?.(m);res(m.error||'')};setTimeout(()=>ride?g.net.send({salong:{drive:ride}}):test.boatQuay.drive(),500);setTimeout(()=>res('none'),4000)}),ride)
async function play(name,size){
  const a=await join(name,size),ok=(w,y,m)=>say(name,w,y,m);await a.rich();await a.go(front,S.a);await a.evaluate(()=>{g.stats.health=100}) // the jump here may end in a fall
  await a.shot(name+'-kallas')
  // A story's scene may open just now and let go of every key: held again until one is on the pontoon.
  await a.evaluate(z=>new Promise(res=>{window.wet=0;const t0=Date.now(),t=setInterval(()=>{if(g.p.swimming)window.wet++;if(g.p.z<z||Date.now()-t0>14000){clearInterval(t);g.w.keys.delete('KeyW');res()}else g.w.keys.add('KeyW')},50)}),S.z+9.5);await sleep(400)
  ok('walks over the bridge onto the pontoon',(await nearYard(a)).d<12&&whole(await nearYard(a)),await nearYard(a));ok('and nobody swims on it',await a.evaluate(()=>window.wet===0),await a.evaluate(()=>window.wet));await a.shot(name+'-kai')
  await a.at(before(pots(kala)[1]));ok('a pot of paint is offered',await a.offers(/Värvi Kalapaat Räim siniseks/),await a.label());await a.does();ok('the boat is blue at once',await a.evaluate(()=>test.boatQuay.paintOf('kala')===0x0072ce));await a.shot(name+'-varv')
  await a.at(door(kala),Math.PI/2);ok('one is offered to step aboard',await a.offers(/Astu pardale · Kalapaat/),await a.label());await a.does();ok('aboard',await a.until(()=>test.boatQuay.sat==='kala'));await sleep(700);await a.shot(name+'-pardal')
  await a.does();ok('and back on the finger, dry',await a.until(()=>!test.boatQuay.sat)&&whole(await nearYard(a)),await nearYard(a))
  await a.at(before(board(kaater),1),0);ok('the board is offered',await a.offers(/Kaater Nool · proovi või osta/),await a.label());await a.does();ok('the window is open',await a.until(()=>test.boatQuay.win?.open));await sleep(600);let f=await fits(a);ok('it fits, nothing low for a finger',f.ok,f);await a.shot(name+'-paat')
  await a.press('[data-tab=koik]');await a.shot(name+'-nimekiri');await a.press('.win-name','Kalapaat Räim');ok('another is chosen in the list',await a.evaluate(()=>test.boatQuay.type()==='kala'));await a.press('[data-tab=sinu]')
  const had0=(await own(a)).map(v=>v.id)
  await a.press('.win-btn','Proovisõit');ok('a test ride begins at the wheel',await sails(a));await sleep(500)
  const z0=await a.evaluate(()=>[g.G.boat.x,g.G.boat.z]);await a.evaluate(()=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{if(Date.now()-t0>4500){clearInterval(t);g.w.keys.clear();res()}else g.w.keys.add('KeyW')},50)}))
  const h=await a.evaluate(([x,z])=>({way:Math.hypot(x-(g.G.boat?.x??x),z-(g.G.boat?.z??z)),line:document.querySelector('#salonLine')?.textContent,hidden:document.querySelector('#salonLine')?.hidden,color:g.G.actors.get('me').boat?.tint}),z0);ok('it sails as any other, in its paint, and a line says how long',h.way>8&&h.color===0x0072ce&&/Proovisõit · 2:/.test(h.line)&&!h.hidden,h);await a.shot(name+'-soit')
  ok('it is nobody\'s: the shop has none of it',(await own(a)).every(v=>had0.includes(v.id)));ok('nothing but its end is offered',await a.offers(/Lõpeta proovisõit/),await a.label())
  await a.does();ok('back on the quay',await back(a));await sleep(900);ok('whole and dry',whole(await nearYard(a)),await nearYard(a));ok('the test boat is gone',!await trials(a));await a.shot(name+'-tagasi')
  const had=await a.cash()+await a.card();await a.evaluate(()=>test.boatQuay.open('sinu'));await sleep(500);await a.press('.win-btn.go');ok('bought',await a.until(()=>!test.boatQuay.win.open));await sleep(900)
  ok('for the price shown',Math.round(had-await a.cash()-await a.card())===4800,[had,await a.cash(),await a.card()])
  const v=(await own(a)).find(v=>!had0.includes(v.id));ok('it waits at a berth, blue',!!v&&v.color===0x0072ce&&stands(S).some(q=>Math.hypot(q.x-v.x,q.z-v.z)<.1),v);if(!v)return a
  await a.at({u:22.75,v:v.z-S.z},Math.PI/2);ok('it is offered from the long finger',await a.offers(/Astu paati · Kalapaat/),await a.label());await a.shot(name+'-ootab');await a.does();ok('in one\'s own',await a.until(()=>!!g.G.boat?.own&&!test.salonDrive.driving()),await a.label())
  await a.evaluate(()=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{if(Date.now()-t0>3500){clearInterval(t);g.w.keys.clear();res()}else g.w.keys.add('KeyW')},50)}));ok('and off',await a.evaluate(v=>Math.hypot(v.x-g.G.boat?.x,v.z-g.G.boat?.z)>5,v),await a.evaluate(()=>g.G.boat));await a.shot(name+'-minek')
  ok('no errors',!a.errors.length,a.errors.slice(0,3));return a
}
const parts={
  keys:()=>play('klahvid',[1280,720]),phone:()=>play('telefon',[390,844]),small:()=>play('vaike',[360,740]),lying:()=>play('pikali',[844,390]),
  // Through the yacht on foot, and what is not to be had there; then bought and stepped onto.
  async yacht(){
    const a=await join('Reeder'),ok=(w,y,m)=>say('yacht',w,y,m);await a.rich();await a.go(front,S.a);await a.at({u:jaht.u,v:8});await sleep(1500);await a.shot('jaht-ahter')
    const walk=async(to,ms=9000)=>{const w=world(Y,{u:jaht.u+to[0],v:jaht.v+to[1]});return a.evaluate(([x,z,ms])=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{const d=Math.hypot(x-g.p.x,z-g.p.z);if(d<.45||Date.now()-t0>ms){clearInterval(t);g.w.keys.clear();res(+d.toFixed(2))}else{g.p.a=Math.atan2(g.p.x-x,g.p.z-z);g.w.keys.add('KeyW')}},30)}),[w.x,w.z,ms])}
    const where=()=>a.evaluate(()=>test.boatQuay.inside())
    const way=[];for(const q of [[0,25.4],[3.9,24.9],[3.9,19.8],[3.9,9],[0,9.4],[0,6],[-.4,4.2]])way.push(await walk(q));let l=await where();ok('from the pontoon up the stairs into the saloon',way.every(d=>d<.6)&&l&&Math.abs(l.y-3.2)<.3,[way,l]);await a.shot('jaht-salong')
    ok('nothing in it is used: no seat, no bar, no wheel',!/Istu|jook|rool/i.test(await a.label()),await a.label());ok('one is not aboard as on one\'s own',!await a.evaluate(()=>!!g.p.deck))
    const down=[];for(const q of [[1.2,-.2],[2.7,-.4],[2.7,-6.4]])down.push(await walk(q,4000));l=await where();await a.shot('jaht-trepp')
    const put=async(x,y,z,t=0)=>{const w=world(Y,{u:jaht.u+x,v:jaht.v+z});await a.evaluate(([x,y,z,a])=>{Object.assign(g.p,{x,y,z,a});g.G.vy=0},[w.x,-14.57+y,w.z,t]);await sleep(900);return where()}
    l=await put(-2.6,.6,-9.4);ok('the cabins are there to stand in',l&&Math.abs(l.y-.5)<.3,l);await a.shot('jaht-kajut');l=await put(0,6.2,-6.6);ok('at the wheel one may ask the price, not take it',await a.offers(/Merineitsi · hind/)&&!await a.evaluate(()=>!!g.G.wheel),await a.label());await a.shot('jaht-sild')
    await put(2.4,6.2,6.5,Math.PI);await a.shot('jaht-tekk')
    await a.evaluate(()=>{test.boatQuay.pick('merineitsi',0x1d2b44);test.boatQuay.open('sinu')});await sleep(2500);ok('no test ride for it, and it says so',await a.evaluate(()=>{const t=document.querySelector('#varvasWindow').innerText;return /proovisõitu ei tehta/.test(t)&&![...document.querySelectorAll('#varvasWindow .win-btn')].some(b=>/Proovisõit/.test(b.textContent))}));ok('it is painted at once',await a.evaluate(()=>test.yacht.ships.get('naidisjaht').color===0x1d2b44&&!!test.yacht.ships.get('naidisjaht').g));await a.shot('jaht-aken')
    ok('the server refuses a ride too',/Jahiga/.test(await refused(a,{type:'merineitsi',color:0x1d2b44})))
    const had=await a.cash()+await a.card();await a.press('.win-btn.go');ok('bought',await a.until(()=>!test.boatQuay.win.open));await sleep(1500);ok('for the price shown',Math.round(had-await a.cash()-await a.card())===450000);const [v]=await own(a);ok('it lies at its berth',!!v&&stands(S,'yacht').some(q=>Math.hypot(q.x-v.x,q.z-v.z)<.1),v)
    await a.at({u:-46.5,v:7});await a.until(()=>[...test.yacht.ships.values()].some(s=>!s.show&&s.g),15000);await sleep(800);await a.shot('jaht-ootab');await a.evaluate(()=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{if(g.p.deck||Date.now()-t0>6000){clearInterval(t);g.w.keys.clear();res()}else{g.p.a=0;g.w.keys.add('KeyW')}},30)}));ok('and one walks aboard one\'s own',await a.evaluate(id=>g.p.deck?.id===id,v?.id),await a.evaluate(()=>g.p.deck))
    await a.evaluate(id=>{test.yacht.put(id,{x:0,y:6.12,z:-6.7,a:0})},v.id);await a.offers(/Võta rool/);await a.does();await a.until(()=>!!g.G.wheel);await a.evaluate(()=>new Promise(res=>{const t0=Date.now(),t=setInterval(()=>{if(Date.now()-t0>9000){clearInterval(t);g.w.keys.clear();res()}else g.w.keys.add('KeyW')},50)}));ok('and sails out',await a.evaluate(z=>z-test.yacht.own?.z>8,v.z),await a.evaluate(()=>test.yacht.own));await a.shot('jaht-minek')
    ok('no errors',!a.errors.length,a.errors.slice(0,3));return a
  },
  // Every way a test ride ends, what the police change, and out of the water.
  async ends(){
    const a=await join('Lopp'),ok=(w,y,m)=>say('ends',w,y,m);await a.go(front,S.a);await a.evaluate(()=>{g.stats.health=100})
    const go=async(t='kaater')=>{await a.at({u:0,v:8.4});await a.evaluate(t=>{test.boatQuay.pick(t);test.boatQuay.drive()},t);return sails(a)}
    ok('a ride',await go());await a.evaluate(([x,z,far])=>{g.G.boat.x=x;g.G.boat.z=z-far+120},[S.x,S.z,cruise.far]);ok('the line says to turn round',await a.until(()=>/Pööra ringi/.test(document.querySelector('#salonLine').textContent),6000),await a.evaluate(()=>document.querySelector('#salonLine').textContent));await a.evaluate(([z,far])=>{g.G.boat.z=z-far-60},[S.z,cruise.far]);ok('too far: back',await back(a));await a.until(()=>!debug.landing&&!test.loading.active,60000);await sleep(1200);ok('too far: whole and dry on the quay',whole(await nearYard(a)),await nearYard(a))
    await sleep(600);ok('another ride',await go('kaater'));await a.evaluate(()=>test.boats.sink());ok('sunk: back at once',await back(a));await sleep(900);ok('sunk: whole and dry',whole(await nearYard(a)),await nearYard(a));await a.shot('uppus');ok('nothing of it is left',!await trials(a)&&!(await own(a)).length)
    const said=await refused(a);ok('after that the next one waits',/sekundi/.test(said),said)
    await a.evaluate(()=>{g.w.wanted=40;test.boatQuay.open('sinu')});await sleep(500);ok('the window says what the police change, before one pays',await a.evaluate(()=>/Politsei otsib/.test(document.querySelector('#varvasWindow').innerText)));await a.evaluate(()=>{g.w.wanted=0;test.boatQuay.win.win.shut()})
    await a.at({u:-10.7,v:.5},0,-15.6);ok('in the water beside a finger one is offered to climb out',await a.offers(/Roni kaile/),[await a.label(),await nearYard(a)]);await a.shot('vees');await a.does();await sleep(700);ok('and stands on it',whole(await nearYard(a)),await nearYard(a))
    await a.at({u:jaht.u,v:jaht.v},0,-15.6);await sleep(900);ok('nobody stays in the water inside the yacht\'s hull',whole({...await nearYard(a),d:0}),await nearYard(a));return a
  },
  async two(){
    const a=await join('Anna'),b=await join('Bert'),ok=(w,y,m)=>say('two',w,y,m);await a.go(front,S.a);await b.go(front,S.a);await a.evaluate(()=>test.boatQuay.pick('kaater',0xc8102e));await b.evaluate(()=>test.boatQuay.pick('kaater',0x1d1d1f));await a.at({u:13,v:8});await b.at({u:16,v:8});await sleep(1200)
    ok('they see each other',await a.evaluate(()=>g.w.others.length===1)&&await b.evaluate(()=>g.w.others.length===1));ok('each their own paint',await a.evaluate(()=>test.boatQuay.paintOf('kaater'))!==await b.evaluate(()=>test.boatQuay.paintOf('kaater')));await a.shot('kaks-anna');await b.shot('kaks-bert')
    await b.at({u:jaht.u+1.5,v:jaht.v+13},0,-11.3);await a.at({u:jaht.u-1,v:jaht.v+16},-.4,-11.3);await sleep(1800);ok('both on the yacht on show, on one deck',await a.evaluate(()=>{const o=g.w.others[0],q=g.G.actors.get(o.id).position;return Math.abs(q.y-g.p.y)<.15&&Math.abs(g.p.y+11.37)<.2}),await a.evaluate(()=>[g.p.y,g.w.others[0]?.y]));await a.shot('kaks-jahil')
    await a.at({u:14,v:8.4});await a.evaluate(()=>test.boatQuay.drive());ok('Anna sails',await sails(a));await sleep(1200)
    await b.at({u:22.75,v:await a.evaluate(z=>g.p.z-z,S.z)},Math.PI/2);await sleep(1500);ok('Bert sees her boat in its paint',await b.evaluate(()=>[...g.G.actors.values()].some(o=>o.boat?.type==='kaater'&&o.boat.tint===0xc8102e)));ok('nobody gets in beside her',!/kaasa|paati/.test(await b.label()),await b.label());await b.shot('kaks-proov')
    const r=await b.evaluate(async()=>{const k=Object.keys(g.net.state).find(k=>k.startsWith('craft:proov-')),v=g.net.state[k],give=c=>new Promise(res=>{g.net.change(c,()=>res('took'),()=>res('no'));setTimeout(()=>res('silent'),2500)});const r=[await give({[k]:{...v,owner:g.net.id}}),await give({[k]:null})];return {r,left:!!g.net.state[k],owner:g.net.state[k]?.owner}})
    ok('nobody else takes or removes it',r.r.every(x=>x!=='took')&&r.left&&r.owner===await a.evaluate(()=>g.net.id),r)
    await b.at({u:14,v:8.4});await b.evaluate(()=>test.boatQuay.drive());ok('Bert sails too',await sails(b));await sleep(900);ok('two test rides at once',await trials(a)===2,await trials(a))
    await b.evaluate(()=>test.salonDrive.stop());await back(b);await b.evaluate(()=>debug.teleport(700,-600,0));await sleep(3500);ok('bought from elsewhere: refused',/Märg Varvas/.test(await b.evaluate(()=>new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;res(m.error||'')};g.net.send({autod:{buy:{type:'rib',color:0xf2a900}}})}))))
    await a.context().close();await sleep(1500);ok('it goes when its sailor does',!await trials(b));return b
  },
  // Three bought and left there: the fourth is one's own all the same.
  async full(){
    const a=await join('Rikas'),ok=(w,y,m)=>say('full',w,y,m);await a.rich();await a.go(front,S.a);await a.at({u:0,v:8.4})
    for(let i=0;i<4;i++){await a.evaluate(()=>{test.boatQuay.pick('rib');test.boatQuay.open('sinu')});await sleep(500);if(i===3){ok('the window says so before one pays',await a.evaluate(()=>/Paadikohad on praegu kinni/.test(document.querySelector('#varvasWindow').innerText)));await a.shot('tais')}await a.press('.win-btn.go');await a.until(()=>!test.boatQuay.win.open);await sleep(700)}
    ok('three lie at the berths',(await own(a)).length===3,(await own(a)).length);const q=await a.evaluate(()=>new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was(m);res(m.crafts.map(c=>c.out))};g.net.send({autod:{view:true}})}));ok('the fourth is owned and waits for the phone',q.length===4&&q.filter(x=>!x).length===1,q);await a.at({u:22.75,v:-2},.6);await a.shot('kohad');return a
  },
  async pad(){
    const a=await join('Pult',[1280,720],plug),ok=(w,y,m)=>say('pad',w,y,m);await a.rich();const h=padHand(a);await a.go(front,S.a);await a.at(door(kala),Math.PI/2);await h.press('X');ok('□ steps aboard',await a.until(()=>test.boatQuay.sat==='kala'));await sleep(400);await h.press('Y');ok('△ opens the window from there',await a.until(()=>test.boatQuay.win?.open));await sleep(400);await a.shot('pult-aken')
    await h.press('right');await sleep(300);ok('the D-pad changes the colour',await a.evaluate(()=>test.boatQuay.paintOf('kala')!==0xc0452f));await h.press('LB');await sleep(300);ok('L1 turns to the list',await a.evaluate(()=>test.boatQuay.win.win.at==='koik'));await h.press('B');await sleep(400);ok('○ shuts it',await a.evaluate(()=>!test.boatQuay.win.open));await h.press('X');ok('□ steps back onto the finger',await a.until(()=>!test.boatQuay.sat))
    await a.evaluate(()=>test.boatQuay.drive());ok('sails',await sails(a));const x0=await a.evaluate(()=>g.G.boat.x);await h.set('RT',1);await sleep(3000);await h.set('RT',0);ok('R2 gives gas',await a.evaluate(x=>x-g.G.boat?.x>3,x0),await a.evaluate(()=>g.G.boat?.speed));await h.press('X');ok('□ ends the ride',await back(a));return a
  }
}
for(const part of o.only.split(',')){console.log(part);try{const a=await parts[part]();if(a?.context&&!a.isClosed())await a.context().close()}catch(e){say(part,'ran to the end',false,e.message.slice(0,400))}}
await browser.close();server.kill();console.log(bad.length?'VIGA '+bad.length+'\n'+bad.join('\n'):'KORRAS');process.exit(bad.length?1:0)
