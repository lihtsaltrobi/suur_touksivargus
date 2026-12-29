// B2070: the casino's chips, cashier and tables played in the page, about a minute, with a server of its own on a database file. Two players: chips at the
// counter, a hand of poker that both see the same, a request sent twice, the server killed in the middle of a hand and started again: every chip is back.
// Then the cashier and the table with a finger on a phone and with a controller alone.
//   node dev/casino-chips-check.mjs [--port 9171] [--part two,phone,pad] [--shots dir] [--renderer webgpu]
import {parseArgs} from 'node:util'
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {join as path} from 'node:path'
import {fileURLToPath} from 'node:url'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'

const {values:o}=parseArgs({options:{port:{type:'string',default:'9171'},part:{type:'string',default:'two,phone,pad'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
const root=fileURLToPath(new URL('..',import.meta.url)),url='http://127.0.0.1:'+o.port;mkdirSync(path(root,'.debug'),{recursive:true});const dir=mkdtempSync(path(root,'.debug/kasiino-'))
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],t0=Date.now()
let proc=null
async function serve(){
  proc=spawn(process.execPath,['server.mjs'],{cwd:root,stdio:'ignore',env:{...process.env,DEBUG:'1',PORT:o.port,GRAFFITI_DB:path(dir,'m.db'),APARTMENT_DB:path(dir,'a.db')}})
  for(let i=0;i<150;i++){if(await fetch(url+'/healthz').then(r=>r.ok,()=>false)||await fetch(url).then(r=>r.ok,()=>false))return;await sleep(100)}throw Error('no server')
}
const kill=signal=>new Promise(r=>{if(!proc||proc.exitCode!==null||proc.signalCode)return r();proc.once('exit',r);proc.kill(signal)})
const say=(part,yes,text,more='')=>{console.log(((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s '+(yes?'ok   ':'BAD  ')+part+': '+text+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(text)}
const until=(page,f,arg,ms=9000)=>page.waitForFunction(f,arg,{timeout:ms,polling:50}).then(()=>true,()=>false)
await serve();const {browser}=await launch()
async function join(name,size=[1080,640],init){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage()},url,{size,season:'summer',time:'20:20',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer,...init&&{init}},name)
  page.errors=errors;page.setDefaultTimeout(8000)
  await page.evaluate(async()=>{window.g=await import('./game.js');setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},200);test.enter(test.plugins.find(q=>q.id==='kasiino'))})
  page.ready=()=>until(page,()=>g.w.game?.id==='kasiino'&&test.casino?.done&&test.casino.till.known,null,40000)
  page.prompt=()=>page.evaluate(()=>document.querySelector('#prompt')?.textContent||'');page.offers=(re,ms=4000)=>until(page,s=>new RegExp(s).test(document.querySelector('#prompt')?.textContent||''),re.source,ms)
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})
  page.put=(x,z,a)=>page.evaluate(([x,z,a])=>{g.w.warp(x,z,a);g.p.y=.09},[x,z,a])
  page.sum=()=>page.evaluate(()=>({cash:g.stats.money,chips:test.casino.till.n,mine:test.casino.till.tables.get('pokker-1')?.mine??-1,p:[g.p.x,g.p.y,g.p.z,!!g.p.bench]}))
  page.table=()=>page.evaluate(()=>test.casino.till.tables.get('pokker-1')?.g)
  // What this player has altogether: the pocket, the chips, the stack and the bet in the hand.
  page.wealth=()=>page.evaluate(()=>{const {till}=test.casino,t=till.tables.get('pokker-1'),s=t?.mine>=0?t.mine:-1,h=t?.g.h;return g.stats.money+till.n+(s>=0?(t.g.seats[s]?.s||0)+(h&&h.st<4?h.p[s]?.in||0:0):0)})
  page.seated=()=>until(page,()=>test.casino.till.tables.get('pokker-1')?.mine>=0&&!!g.p.bench&&!!document.querySelector('#pk'))
  return page
}
const mine=p=>p.evaluate(()=>{const t=test.casino.till.tables.get('pokker-1'),h=t?.g.h;return !!h&&h.st<4&&h.turn===t.mine})
const parts={
  async two(a){
    const T=(y,t,m)=>say('two',y,t,m),b=await join('Bert');T((await Promise.all([a.ready(),b.ready()])).every(Boolean),'both in the casino');await sleep(400)
    // The cashier: 100 € of chips from the pocket.
    await a.put(7.1,18.47,-Math.PI/2);T(await a.offers(/Kassa/),'E at the counter',await a.prompt());const was=await a.sum();await a.shot('01-kassa-ees');await a.keyboard.press('KeyE');T(await until(a,()=>document.querySelector('#kassa')?.open),'the window');await sleep(300);await a.shot('02-kassa')
    await a.locator('#kassa .win-btn.go').click();T(await until(a,()=>test.casino.till.n===100&&!document.querySelector('#kassa').open),'100 € are chips',await a.sum());await sleep(1250);await a.shot('03-zetoonid');T((await a.sum()).cash===was.cash-100,'and out of the pocket',await a.sum());await until(a,()=>/Kassapidaja/.test(document.querySelector('#toast')?.textContent),null,2500).then(y=>T(y,'the cashier says a line'));await sleep(1800)
    // The same request twice: once.
    await a.evaluate(()=>{for(let i=0;i<2;i++)g.net.send({casino:{op:'kaks-korda',buy:10,from:'cash'}})});await sleep(500);T((await a.sum()).chips===110,'sent twice, bought once',await a.sum())
    // Poker: A from the chips, B from the pocket.
    const total=await a.wealth()+await b.wealth();await a.put(-19.2,-12.45,0);await b.put(-17.4,-12.45,0);T(await a.offers(/Istu pokkerilauda/),'E at the poker table',await a.prompt());await a.shot('04-pokkerituba');await b.offers(/Istu pokkerilauda/);await Promise.all([a.keyboard.press('KeyE'),b.keyboard.press('KeyE')])
    T((await Promise.all([a.seated(),b.seated()])).every(Boolean),'both sit',[await a.sum(),await b.sum()]);T((await a.sum()).chips===10,'A from the chips',await a.sum())
    T(await until(a,()=>test.casino.till.tables.get('pokker-1').g.h?.st===0,null,15000),'the cards are dealt');await sleep(1200);const [x,y]=[await a.table(),await b.table()];T(x.h.n===y.h.n&&x.h.turn===y.h.turn&&JSON.stringify(x.seats)===JSON.stringify(y.seats)&&x.h.deck!==y.h.deck,'the same table for both, one\'s own cards for each');await Promise.all([a.shot('05-laud'),b.shot('06-laud-teine')])
    T(await b.evaluate(()=>g.w.others.some(q=>q.bench&&q.y>.6)),'the other one sits in the chair',await b.evaluate(()=>g.w.others.map(q=>[q.x,q.y,q.z,q.bench])));T(await a.wealth()+await b.wealth()===total,'no chip lost by sitting down',[total,await a.wealth(),await b.wealth()])
    const first=await mine(a)?a:b,other=first===a?b:a;await first.keyboard.press('KeyF');T(await until(other,()=>{const t=test.casino.till.tables.get('pokker-1');return t.g.h.turn===t.mine||t.g.h.st>0}),'F calls, the other one sees it');T(await until(other,()=>document.querySelector('#pk .act .raise')),'the other one may raise');await other.keyboard.press('KeyE');await sleep(500)
    // The server dies in the middle of the hand.
    const h=(await a.table()).h;T(h.st<4,'in the middle of a hand',h.st);await kill('SIGKILL');await sleep(600);await serve();T((await Promise.all([a,b].map(p=>until(p,()=>g.net.online&&test.casino.till.known&&!g.p.bench,null,25000)))).every(Boolean),'killed and started: both are back, on their feet',[await a.sum(),await b.sum()])
    T(await until(a,n=>g.stats.money+test.casino.till.n===n,total-await b.wealth(),24000)||await a.wealth()+await b.wealth()===total,'every chip of the hand is back',[total,await a.sum(),await b.sum()]);await until(b,()=>test.casino.till.n>=100,null,4000);T(await a.wealth()+await b.wealth()===total,'and no more than that',[total,await a.sum(),await b.sum()])
    // A deploy: the server says goodbye itself; and the way out of the game.
    await a.put(-19.2,-12.45,0);await a.offers(/Istu pokkerilauda/);await a.keyboard.press('KeyE');T(await a.seated(),'sits again',await a.sum());await sleep(500);await a.keyboard.press('KeyX');T(await until(a,()=>!g.p.bench&&!document.querySelector('#pk')&&g.w.game?.id==='kasiino'),'X stands up and stays in the casino',await a.sum());T(await a.wealth()+await b.wealth()===total,'with all the chips')
    await a.put(7.1,18.47,-Math.PI/2);await a.offers(/Kassa/);await a.keyboard.press('KeyE');await a.locator('#kassa [data-tab=tagasi]').click();await sleep(250);await a.shot('07-tagasi');for(let i=0;i<9&&!/Vaheta 110 /.test(await a.locator('#kassa .win-btn.go').innerText());i++)await a.keyboard.press('ArrowRight');await a.locator('#kassa .win-btn.go').click()
    T(await until(a,()=>test.casino.till.n===0),'chips back into money',await a.sum());T(await a.wealth()+await b.wealth()===total,'the sum is the same');T(!b.errors.length,'no error at the other',b.errors.slice(0,3));await b.close()
  },
  async phone(page){
    const T=(y,t,m)=>say('phone',y,t,m);await page.touchscreen.tap(200,240);T(await page.ready(),'in the casino');await page.put(7.1,18.47,-Math.PI/2);await page.offers(/Kassa/);await page.locator('#pad .act').first().tap();T(await until(page,()=>document.querySelector('#kassa')?.open),'the window by a tap');await sleep(300);await page.shot('08-telefon-kassa')
    await page.locator('#kassa .win-btn.go').tap();T(await until(page,()=>test.casino.till.n===100),'chips',await page.sum());await sleep(1200);await page.shot('09-telefon-zetoonid');await sleep(2200)
    await page.put(-19.2,-12.45,0);await page.offers(/pokkerilauda/);await page.locator('#pad .act').first().tap();T(await page.seated(),'sits',await page.sum());T(await until(page,()=>test.casino.till.tables.get('pokker-1').g.h?.st<4&&document.querySelector('#pk .act .call'),null,30000),'against the bots, my turn',await page.table());await sleep(700);await page.shot('10-telefon-pokker')
    const small=await page.evaluate(()=>[...document.querySelectorAll('#pk button')].map(b=>b.getBoundingClientRect()).filter(r=>r.width&&(r.height<44||r.left<0||r.right>innerWidth||r.bottom>innerHeight)).length+[...document.querySelectorAll('#pk button')].filter(b=>b.scrollWidth>b.clientWidth+1).length);T(!small,'big buttons, all on the screen',small)
    await page.locator('#pk .call').tap();T(await until(page,()=>{const t=test.casino.till.tables.get('pokker-1');return t.g.h.turn!==t.mine||t.g.h.st>0}),'a tap calls');await page.locator('#pk [data-do=leave]').tap();T(await until(page,()=>!document.querySelector('#pk')&&!g.p.bench),'a tap stands up',await page.sum())
  },
  async pad(page){
    const T=(y,t,m)=>say('pad',y,t,m),q=hand(page);T(await page.ready(),'in the casino');await page.put(7.1,18.47,-Math.PI/2);await page.offers(/Kassa/);await q.press('X',90,700);T(await until(page,()=>document.querySelector('#kassa')?.open),'the window by a button',await page.prompt())
    await q.press('left',90,250);await q.press('right',90,250);await q.to('eest');await q.press('A',90,600);T(await until(page,()=>test.casino.till.n>0),'chips by the controller alone',await page.sum());await sleep(3200)
    await page.put(-8.3,-12.45,0);await page.offers(/pokkerilauda/);await q.press('X',90,900);T(await until(page,()=>!!g.p.bench&&!!document.querySelector('#pk')),'sits',await page.sum());T(await until(page,()=>document.querySelector('#pk .act .call'),null,30000),'my turn');await sleep(400);await page.shot('11-pult')
    await q.press('Y',90,600);T(await until(page,()=>!document.querySelector('#pk .act .call')||test.casino.till.tables.get('pokker-2').g.h.st>0),'Y calls');await q.press('B',90,900);T(await until(page,()=>!document.querySelector('#pk')&&g.w.game?.id==='kasiino'),'B stands up',await page.sum())
  }
}
const names=o.part.split(','),run=async(n,page)=>{try{await parts[n](page);say(n,!page.errors.length,'no error in the page',page.errors.slice(0,3))}catch(e){say(n,false,'ran to the end',e.message.slice(0,300))}}
try{
  if(names.includes('two')){const page=await join('Mari');await run('two',page);await page.close()}
  await Promise.all(names.filter(n=>n!=='two').map(async n=>{const page=n==='phone'?await join('Telefon',[390,844]):await join('Pult',[1080,640],plug);await run(n,page);await page.close()}))
}finally{await browser.close();await kill('SIGTERM');rmSync(dir,{recursive:true,force:true})}
console.log((bad.length?'VIGA '+bad.length:'KORRAS')+' '+((Date.now()-t0)/1000).toFixed(0)+' s');process.exit(bad.length?1:0)
