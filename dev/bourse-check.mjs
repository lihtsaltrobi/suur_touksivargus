// B2037: the Börs in a real browser on a phone, by gamepad on a computer, and with the page closed: buying at once, orders at a price,
// the portfolio, an alert. Starts its own server on a database file and moves the prices there, as the market would.
//   node dev/bourse-check.mjs [port] [folder for pictures]      (about two minutes: an order is looked at every half minute)
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {books} from '../server/market-model.mjs'

const [port='8297',out='.debug/bourse']=process.argv.slice(2),url='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'bourse-check-')),file=join(dir,'g.sqlite')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
let server
async function serve(){
  server=spawn(process.execPath,['server.mjs'],{env:{...process.env,DEBUG:'1',OFFLINE:'1',PORT:port,GRAFFITI_DB:file,APARTMENT_DB:':memory:'},stdio:'ignore'})
  for(let i=0;i<120;i++){if(await fetch(url).then(r=>r.ok,()=>false))return;await sleep(500)}
  throw Error('no server')
}
const stop=async()=>{if(!server||server.exitCode!=null)return;const gone=new Promise(r=>server.once('exit',r));server.kill();await gone}
const sql=(q,...a)=>{const db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=4000');try{return db.prepare(q)[/^SELECT/.test(q)?'all':'run'](...a)}finally{db.close()}}
const price=(id,cents)=>sql('UPDATE invest_firm SET x=?,cents=?,push=0 WHERE id=?',Math.log(cents/books[id].base),cents,id)
const pad=()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));globalThis.__pad={id:'DualSense (check)',connected:false,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[globalThis.__pad.connected?globalThis.__pad:null]}
await serve()
const {browser}=await launch()
async function join_(label,ctx,size){
  const {page,errors}=await open({newPage:()=>ctx.newPage()},url,{...parseArgs(['--at','0,0']),size,hud:true,'no-freeze':true,init:pad},label)
  page.setDefaultTimeout(15000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000});await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  const p={page,errors,ev:(f,a)=>page.evaluate(f,a),
    app:async()=>{await page.evaluate(async()=>{const {phoneApp}=await import('./game.js');if(!phoneApp.open)phoneApp.toggle();phoneApp.use('bourse')});await page.waitForSelector('#bourseApp .ph-list')},
    press:async(text,exact=false)=>{await page.locator('#bourseApp button:visible').filter({hasText:exact?RegExp('^'+text+'$'):text}).first().click();await sleep(450)},
    say:()=>page.evaluate(()=>document.getElementById('bourseApp').innerText.replace(/\s+/g,' ')),toast:()=>page.evaluate(()=>document.getElementById('toast')?.textContent||''),
    fill:async(key,v)=>{await page.locator('#bourseApp [data-key='+key+']').fill(String(v));await sleep(120)},back:async()=>{await page.locator('#phoneBack').click();await sleep(500)},
    shot:async(n,down)=>{if(down!==undefined)await page.evaluate(d=>{const a=document.querySelector('#bourseApp>.ph-sheet')||document.getElementById('bourseApp');a.scrollTop=d},down);await sleep(250);await page.screenshot({path:join(out,n+'.png')})},
    small:()=>page.evaluate(()=>[...document.querySelectorAll('#bourseApp *')].filter(e=>e.getClientRects().length&&([...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<12||e.matches('button,input')&&e.offsetHeight<44&&e.offsetHeight>0||e.scrollWidth>e.clientWidth+1&&e.matches('.ph-btn,.ph-card,.ph-sheet,.ph-seg button'))).map(e=>e.className+' '+e.textContent.slice(0,30)+' '+e.offsetHeight))}
  return p
}
try{
  const phone=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  let a=await join_('phone',phone,[390,844])
  const who=sql('SELECT who FROM money')[0].who,acc=JSON.parse(sql('SELECT account FROM money')[0].account);Object.assign(acc,{bank:'kalev',balance:5000,at:Date.now()})
  sql('UPDATE money SET cash=300,account=? WHERE who=?',JSON.stringify(acc),who);await a.ev(()=>test.bank.purse.hello());price('KRAAN',1200)
  const balance=()=>JSON.parse(sql('SELECT account FROM money WHERE who=?',who)[0].account).balance
  await a.app();await sleep(700);await a.shot('1-turg');ok('the first view: sizes',!(await a.small()).length,await a.small())
  await a.press('Kraanivee');await a.shot('2-firma');await a.press('Osta',true);await a.shot('3-ost-kohe');ok('buy now: sizes',!(await a.small()).length,await a.small())
  const shown=await a.ev(()=>document.querySelector('#bourseApp .ph-total b').textContent.replace(/\D/g,'')),b0=balance()
  await a.ev(()=>document.querySelector('#bourseApp [data-key=main]').click());await sleep(900);ok('bought 10 at once for the sum shown',b0-balance()===+shown,[shown,b0-balance()])
  // An order below the price.
  await a.press('Osta',true);await a.press('Kui hind langeb');await a.fill('amount',50);await a.fill('price','11,00');await a.shot('4-ost-hinnaga');await a.shot('4b-ost-hinnaga',2000);ok('order sheet: sizes',!(await a.small()).length,await a.small())
  const b1=balance();await a.press('Telli ost');await sleep(500);const o=sql('SELECT * FROM invest_order')[0];ok('the order waits and its money is aside',o?.cents===1100&&b1-balance()===o.held,[o?.held,b1-balance()])
  await a.press('Müü',true);await a.press('Kui langeb');await a.fill('amount',10);await a.fill('price','9');const text=await a.say();ok('a stop says that it may be filled lower',/ei ole garanteeritud/.test(text));await a.shot('5-stopp',2000);await sleep(8500);ok('the sheet stays where it was read when the price comes',await a.ev(()=>document.querySelector('#bourseApp>.ph-sheet').scrollTop>20));await a.press('Telli müük');await sleep(500)
  await a.shot('6-firma-ootel',0);await a.ev(()=>document.querySelector('#bourseApp [data-key=alert]').scrollIntoView({block:'center'}));await a.press('Jälgi',true);await a.press('Hinnateade');await a.fill('price','10,80');await a.shot('7-hinnateade');await a.press('Lisa teade');await sleep(400);await a.shot('7b-jalgimine')
  ok('watched and an alert',sql('SELECT * FROM invest_alert').length===1&&sql('SELECT * FROM invest_watch').length===1)
  // Two presses on the same order: one cancel.
  await a.back();await a.press('Portfell');await sleep(500);await a.shot('8-portfell');ok('portfolio: sizes',!(await a.small()).length,await a.small())
  // The page closes, the server restarts, the price falls.
  const b2=balance();await a.page.close();await stop();await serve();price('KRAAN',1050);console.log('  the page is closed, the server new, the price €10,50')
  for(let i=0;i<40&&sql("SELECT * FROM invest_order WHERE kind='buy'").length;i++)await sleep(1000)
  const t=sql("SELECT * FROM invest_trade WHERE how='limit'");ok('filled once with nobody there, not over €11',t.length===1&&t[0].cents<=1100&&t[0].qty===50,t);ok('what was over came back',balance()-b2===o.held+t[0].sum/100,[balance()-b2,o.held,t[0].sum/100])
  a=await join_('phone again',phone,[390,844]);await sleep(500);ok('told at the next visit',sql('SELECT * FROM invest_note').length===2&&await a.page.waitForFunction(()=>/Börs: 2/.test(document.getElementById('toast')?.textContent),null,{timeout:8000}).then(()=>true,()=>false),await a.toast());await a.shot('9-tagasi')
  await a.app();await sleep(900);ok('and in the app',/Ostsid 50 KRAAN/.test(await a.say())&&/langes hinnani €10,80/.test(await a.say()));await a.shot('10-teated')
  await a.press('Portfell');await sleep(600);await a.shot('11-portfell');await a.shot('11b-portfell',430);await a.press('Tehingud');await sleep(400);await a.shot('12-tehingud');ok('trades: sizes',!(await a.small()).length,await a.small());await a.back()
  const s=await a.say(),rows=sql('SELECT sum(sum) s FROM invest_trade')[0].s,k=sql("SELECT cents c FROM invest_firm WHERE id='KRAAN'")[0].c;console.log('  sum of trades',rows/100,'60 shares at',k/100,'profit',(rows+60*k)/100,s.match(/Kokku ([^ ]+)/)?.[1])
  // Cancel the stop.
  await a.ev(()=>document.querySelector('#bourseApp [data-key^=o]').scrollIntoView({block:'center'}));await a.press('Müü 10');await a.shot('13-tyhista');await a.press('Tühista korraldus');await sleep(500);ok('cancelled',!sql('SELECT * FROM invest_order').length);ok('no page errors',!a.errors.length,a.errors.slice(0,3));await phone.close()
  // The computer and a gamepad: from the firms to a limit order without a keyboard.
  const pc=await browser.newContext({viewport:{width:1280,height:800}}),g=await join_('computer',pc,[1280,800]),me=sql('SELECT who FROM money WHERE who!=?',who)[0].who
  sql('UPDATE money SET cash=9000 WHERE who=?',me);await g.ev(()=>{test.bank.purse.hello();__pad.connected=true;const e=new Event('gamepadconnected');e.gamepad=__pad;dispatchEvent(e)});await sleep(500);await g.app();await sleep(1500);await g.shot('14-arvuti')
  const push=async(i,ms=350)=>{await g.ev(i=>{__pad.buttons[i]={pressed:true,value:1}},i);await sleep(110);await g.ev(i=>{__pad.buttons[i]={pressed:false,value:0}},i);await sleep(ms)},at=()=>g.ev(()=>[document.activeElement?.dataset?.key||'',document.activeElement?.textContent||''])
  const to=async(test,dirs,most=25)=>{const seen=[];for(let i=0;i<most;i++){const x=await at();if(test(x))return true;seen.push(x.join(':'));await push(dirs[i%dirs.length],180)}console.log('  went',seen.join(' > '));return false}
  await push(13);ok('pad: down to a firm',await to(x=>x[0]==='fTUULEK',[13]));await push(0,900);ok('pad: the buy button',await to(x=>x[0]==='buy',[13]));await push(0,700)
  ok('pad: from the button up to when',await to(x=>x[1]==='Kui hind langeb',[12,15]));await push(0,500);ok('pad: a price step',await to(x=>/^price\d/.test(x[0]),[13]));await push(0,300);await g.shot('15-pult');ok('pad: the order',await to(x=>x[0]==='main',[13]));await push(0,900)
  const q=sql('SELECT * FROM invest_order');ok('pad: ordered',q.length===1&&q[0].kind==='buy'&&q[0].asset==='TUULEK',q);await g.shot('16-pult-ootel');await push(1,500);ok('pad: ○ goes back to the firms',/Firmad/.test(await g.say()));ok('no page errors on the computer',!g.errors.length,g.errors.slice(0,3))
}catch(e){ok('ran to the end',false,e.message.slice(0,400))}
finally{await browser.close();await stop();rmSync(dir,{recursive:true})}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
