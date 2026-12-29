// B2080: roulette played in the page, about a minute, with a server of its own on a database file. Two players at one table at the same time: one with the
// mouse, the keys and a controller, one with a finger on a phone (390 × 844, 360 × 740, 568 × 320); each lays a chip on every kind of bet. All see the same
// ball and result. A late bet is refused. Then the connection is lost while the ball runs, and the server is killed while it runs: no result changes, no chip is lost.
//   node dev/casino-roulette-check.mjs [--port 9171] [--shots dir] [--renderer webgpu]
import {parseArgs} from 'node:util'
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {join as path} from 'node:path'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import {spotOf,next,pays} from '../public/roulette-rules.js'

const {values:o}=parseArgs({options:{port:{type:'string',default:'9171'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
const root=fileURLToPath(new URL('..',import.meta.url)),url='http://127.0.0.1:'+o.port;mkdirSync(path(root,'.debug'),{recursive:true});const dir=mkdtempSync(path(root,'.debug/rulett-'))
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],t0=Date.now()
let proc=null
async function serve(){
  proc=spawn(process.execPath,['server.mjs'],{cwd:root,stdio:'ignore',env:{...process.env,DEBUG:'1',PORT:o.port,GRAFFITI_DB:path(dir,'m.db'),APARTMENT_DB:path(dir,'a.db')}})
  for(let i=0;i<150;i++){if(await fetch(url).then(r=>r.ok,()=>false))return;await sleep(100)}throw Error('no server')
}
const kill=signal=>new Promise(r=>{if(!proc||proc.exitCode!==null||proc.signalCode)return r();proc.once('exit',r);proc.kill(signal)})
const T=(yes,text,more='')=>{console.log(((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s '+(yes?'ok   ':'BAD  ')+text+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(text)}
const until=(page,f,arg,ms=9000)=>page.waitForFunction(f,arg,{timeout:ms,polling:40}).then(()=>true,()=>false)
await serve();const {browser}=await launch()
// The line of the first player goes through here, so that it can be cut: both ends hear nothing but the end, and nobody gets through again until it is mended.
const line={cut:false,on:[]}
const through=async page=>{await page.routeWebSocket(/proto=/,ws=>{if(line.cut)return ws.close({code:1001});line.on.push(ws,ws.connectToServer())});return page}
async function join(name,size,init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>{const page=await(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage();return name==='Hiir'?through(page):page}},url,{size,season:'summer',time:'20:20',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer,...init&&{init}},name)
  page.errors=errors;page.who=name;page.setDefaultTimeout(8000)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.tl=await import('./plugins/kasiino/till.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200);test.enter(test.plugins.find(q=>q.id==='kasiino'))})
  page.ready=()=>until(page,()=>g.w.game?.id==='kasiino'&&test.casino?.done&&test.casino.till.known,null,40000)
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})
  page.put=(x,z,a)=>page.evaluate(([x,z,a])=>{g.w.warp(x,z,a);g.p.y=.09},[x,z,a])
  page.table=()=>page.evaluate(()=>{const t=test.casino.till.tables.get('rulett-1');return {g:t.g,mine:t.mine,seats:t.seats,chips:test.casino.till.n}})
  page.canBet=()=>until(page,()=>{const g=test.casino.till.tables.get('rulett-1')?.g;return test.rulett.seat&&g?.st==='open'&&(!g.until||g.until-window.g.net.now()>1500)&&test.rulett.seat.look<.02},null,26000)
  page.stake=id=>page.evaluate(id=>{const t=test.casino.till.tables.get('rulett-1');return t.g.bets.filter(b=>b.seat===t.mine&&b.on===id).reduce((n,b)=>n+b.n,0)+t.g.n*1000},id)
  page.sit=async(seat,press)=>{await page.evaluate(i=>{const s=test.casino.places.find(q=>q.id==='rulett-1').seats[i];g.w.warp(s.x+Math.sin(s.a)*.8,s.z+Math.cos(s.a)*.8,s.a);g.p.y=.09},seat);await until(page,()=>/Istu · Rulett/.test(document.querySelector('#prompt')?.textContent||''));await press();const ok=await until(page,()=>!!test.rulett.seat&&!!document.querySelector('#rl'));await until(page,()=>test.rulett.seat?.box);return ok}
  return page
}
// One place of every kind; lay(id) is done till the server's table has the chip.
const every=['n17','s17-20','r4','c25','l28','t012','f0','k1','d2','red']
async function onEvery(page,how,lay,list=every){
  const missed=[];for(const id of list){let ok=false;for(let k=0;k<3&&!ok;k++){if(!await page.canBet()){console.log(page.who+' cannot bet: '+await page.evaluate(()=>{const t=test.casino.till.tables.get('rulett-1'),s=test.rulett.seat;return JSON.stringify([g.net.now(),t?.g.st,t?.g.until,t?.g.n,t?.mine,!!s,s?.look,test.rulett.tables.get('rulett-1').clock,g.net.online,innerWidth,document.querySelector('#toast')?.textContent])}));break}const had=await page.stake(id);await lay(id);ok=await until(page,([id,had])=>{const t=test.casino.till.tables.get('rulett-1');return t.g.bets.filter(b=>b.seat===t.mine&&b.on===id).reduce((n,b)=>n+b.n,0)+t.g.n*1000>had},[id,had],1500)}if(!ok)missed.push(id)}
  T(!missed.length,page.who+': a chip on every kind of bet '+how,missed)
}
const xy=(page,id)=>page.evaluate(id=>test.rulett.xy(id),id)
// The arrows from where the hand is to a place, as the player sees them.
function way(from,to,upright){
  const dirs=upright?{ArrowUp:[-1,0],ArrowDown:[1,0],ArrowRight:[0,-1],ArrowLeft:[0,1]}:{ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]},came=new Map([[from,null]]),q=[from]
  while(q.length){const s=q.shift();if(s===to){const keys=[];for(let c=came.get(s);c;c=came.get(c[0]))keys.unshift(c[1]);return keys}for(const [k,d] of Object.entries(dirs)){const t=next(s,...d);if(!came.has(t)){came.set(t,[s,k]);q.push(t)}}}
}
const go=async(page,id,press)=>{let at=await page.evaluate(()=>test.rulett.seat.at?.id);if(!at){await press('ArrowRight');at=await page.evaluate(()=>test.rulett.seat.at?.id)}for(const k of way(spotOf(at),spotOf(id),false))await press(k)}
try{
  const [a,f]=await Promise.all([join('Hiir',[1080,640],plug),join('Telefon',[390,844])]),all=[a,f],q=hand(a)
  T((await Promise.all(all.map(x=>x.ready()))).every(Boolean),'all in the casino')
  // Before anybody sits: the table plays by itself, alike for all.
  await Promise.all(all.map((x,i)=>x.put(-6+i*.6,2.1,2.4)));await Promise.all(all.map(x=>until(x,()=>test.rulett.tables.get('rulett-1')?.run(),null,20000)))
  const idle=await Promise.all(all.map(x=>x.evaluate(()=>{const r=test.rulett.tables.get('rulett-1').run();return [r.start,r.n,r.real]})));T(idle.every(r=>r+''===idle[0]+''&&r[2]===false),'an empty table runs alike for all',idle);await a.shot('01-laud-vaba')
  await Promise.all(all.map(async(x,i)=>{await x.put(7.1,18.47+i*.3-.3,-Math.PI/2);await sleep(300);const r=await x.evaluate(()=>tl.request({buy:200}));T(r.ok,x.who+' has chips',r)}))
  await f.touchscreen.tap(200,300)
  const sat=await Promise.all([a.sit(1,()=>a.keyboard.press('KeyE')),f.sit(2,()=>f.locator('#pad .act').first().tap())]);T(sat.every(Boolean),'both sit down',sat);await sleep(900)
  const one=x=>x.evaluate(()=>{const b=document.querySelector('#rl [data-do=chip0]');b.click()});await Promise.all(all.map(one));await a.shot('02-istub')
  const press=k=>a.keyboard.press(k,{delay:15}),pads={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}
  await Promise.all([
    (async()=>{await onEvery(a,'with the mouse',async id=>{const [x,y]=await xy(a,id);await a.mouse.click(x,y)});await a.mouse.move(540,20);await a.shot('03-hiir')
      await onEvery(a,'with the keys',async id=>{await go(a,id,press);await press('KeyE')})
      await onEvery(a,'with the controller',async id=>{await go(a,id,k=>q.press(pads[k],45,45));await q.press('A',60,60)});await a.shot('05-pult')})(),
    (async()=>{for(const [w,h] of [[390,844],[360,740],[568,320]]){await f.setViewportSize({width:w,height:h});await sleep(900);await onEvery(f,'with a finger, '+w+' × '+h,async id=>{const [x,y]=await xy(f,id);await f.touchscreen.tap(x,y)});await f.shot('04-telefon-'+w)
      const small=await f.evaluate(()=>[...document.querySelectorAll('#rl button')].map(b=>[b.innerText,b.getBoundingClientRect(),b.scrollWidth>b.clientWidth+1]).filter(([,r,o])=>o||r.height<44||r.width<44||r.left<0||r.right>innerWidth||r.bottom>innerHeight).map(([t,r])=>[t,r.width,r.height]));T(!small.length,'big buttons on the screen, '+w+' × '+h,small)
      const over=await f.evaluate(()=>{const seen=e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible',box=e=>e.getBoundingClientRect(),mine=[...document.querySelectorAll('#rl :is(.say,.last,.who span,.dock)')].map(box);return [...document.querySelectorAll('#menuButton,#chatButton,#pad button,#pad .stick,.logo,.session,.stats,#mapButton,#cash,#chips')].filter(seen).filter(e=>{const a=box(e);return mine.some(b=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)}).map(e=>e.id||e.className)});T(!over.length,'nothing lies on the panel, '+w+' × '+h,over)}
      await f.setViewportSize({width:390,height:844})})()
  ])
  // The same for all; a late bet.
  const ready=()=>Promise.all(all.map(x=>x.evaluate(()=>tl.request({ask:{ready:true}}))));await ready()
  await until(a,()=>test.casino.till.tables.get('rulett-1').g.st==='show',null,25000);await a.shot('06-ratas');const seen=await Promise.all(all.map(async x=>{await until(x,()=>test.rulett.tables.get('rulett-1').run()?.real);return x.evaluate(()=>{const f=test.rulett.tables.get('rulett-1'),r=f.run();return [r.start,r.n,f.t.g.n,JSON.stringify(f.t.g.bets)]})}));T(seen.every(r=>r+''===seen[0]+''),'one ball, one number, the same chips for all',seen)
  const late=await a.evaluate(()=>tl.request({ask:{bet:{on:'n5',n:1}}}));T(late.why==='shut','a late bet is refused',late)
  T(await until(a,()=>{const f=test.rulett.tables.get('rulett-1');return f.landed===f.t.g.r?.n&&/Krupjee/.test(document.querySelector('#rl .say').textContent)},null,15000),'the ball lies in the server\'s number and the dealer says it');await a.shot('07-lebab');await f.shot('08-telefon-tulemus')
  await a.canBet();await a.mouse.move(540,20);const had=(await a.table()).chips;await press('KeyF');T(await until(a,()=>test.rulett.seat.t.g.bets.some(b=>b.seat===test.rulett.seat.t.mine)),'F repeats the last bet');const n1=(await a.table()).g.bets.length;await press('KeyQ');T(await until(a,n=>test.rulett.seat.t.g.bets.length<n,n1),'Q takes one back');await press('KeyC');T(await until(a,n=>test.casino.till.n===n&&!test.rulett.seat.t.g.bets.some(b=>b.seat===test.rulett.seat.t.mine),had),'C clears and every chip is back',[had,await a.table()])
  // The connection is lost while the ball runs.
  const bet=async(x,l)=>x.evaluate(async l=>(await tl.request({ask:{bets:l}})).ok,l),mine=[{on:'n8',n:2},{on:'red',n:10},{on:'d1',n:6}],due=(l,n)=>l.reduce((s,b)=>s+pays(n,b.on,b.n),0)
  await bet(a,mine);const c0=await a.evaluate(()=>test.casino.till.n);await bet(f,[{on:'black',n:4}]);await ready()
  await until(a,()=>test.casino.till.tables.get('rulett-1').g.st==='show',null,24000);line.cut=true;for(const x of line.on)await x.close({code:1001}).catch(()=>{});line.on=[]
  T(await until(a,()=>!g.net.online,null,12000),'the connection is gone');await sleep(2500);await a.shot('09-uhendus-kadunud');line.cut=false;T(await until(a,()=>g.net.online&&test.casino.till.known,null,20000),'and back')
  const w=(await f.table()).g,num=w.r?.n??w.last.at(-1);T(await until(a,n=>test.casino.till.n===n,c0+due(mine,num)),'the result is what it was, '+num,[c0,num,due(mine,num),await a.evaluate(()=>test.casino.till.n)]);T(await until(a,()=>!!test.rulett.seat),'still in the chair')
  // And the server is killed, the ball still running or just at rest.
  await kill('SIGKILL');await serve();T((await Promise.all(all.map(x=>until(x,()=>g.net.online&&test.casino.till.known,null,25000)))).every(Boolean),'killed and started: all are back')
  await sleep(1200);const c1=await a.evaluate(()=>test.casino.till.n);T(c1===c0+due(mine,num),'the number stands and is paid once',[c0,num,c1])
  T(all.every(x=>!x.errors.length),'no error in the pages',all.map(x=>x.errors.slice(0,2)))
}catch(e){T(false,'ran to the end',e.message.slice(0,400))}
finally{await browser.close();await kill('SIGTERM');rmSync(dir,{recursive:true,force:true})}
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');process.exit(bad.length?1:0)
