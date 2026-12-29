// B2038: the Börs's fund, bonds, new firm, meeting and board in a real browser: a phone with touch, and a computer with keys and a gamepad.
// Starts its own server on a database file and lets the days pass there.   node dev/bourse-more-check.mjs [port] [folder for pictures]   (about a minute)
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {moneyStore} from '../server/money.mjs'
import {investStore} from '../server/invest.mjs'

const [port='8297',out='.debug/bourse-more']=process.argv.slice(2),url='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'bourse-more-')),file=join(dir,'g.sqlite')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],began=Date.now()
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
{const m=moneyStore(file),b=investStore(m);b.more.tick(Date.now());m.db.prepare("INSERT INTO invest_meeting(firm,open,close) VALUES ('KRAAN',?,?)").run(Date.now(),Date.now()+2*864e5);m.close()}
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,DEBUG:'1',OFFLINE:'1',PORT:port,GRAFFITI_DB:file,APARTMENT_DB:':memory:'},stdio:'ignore'})
const sql=(q,...a)=>{const db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=4000');try{return db.prepare(q)[/^SELECT/.test(q)?'all':'run'](...a)}finally{db.close()}}
const pad=()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));globalThis.__pad={id:'DualSense (check)',connected:false,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[globalThis.__pad.connected?globalThis.__pad:null]}
let browser
try{
  for(let i=0;i<120&&!await fetch(url).then(r=>r.ok,()=>false);i++)await sleep(500)
  browser=(await launch()).browser
  const enter=async(label,ctx,size,money)=>{
    const known=sql('SELECT who FROM money').map(r=>r.who),{page,errors}=await open({newPage:()=>ctx.newPage()},url,{...parseArgs(['--at','0,0']),size,hud:true,'no-freeze':true,init:pad},label);page.setDefaultTimeout(12000)
    await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000});await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
    const who=sql('SELECT who FROM money').map(r=>r.who).find(w=>!known.includes(w)),acc=JSON.parse(sql('SELECT account FROM money WHERE who=?',who)[0].account)
    if(money)Object.assign(acc,{bank:'kalev',balance:money,at:Date.now()});sql('UPDATE money SET cash=9000,account=? WHERE who=?',JSON.stringify(acc),who)
    sql("INSERT INTO invest_hold(who,asset,qty,at) VALUES (?,'KRAAN',500,?)",who,Date.now())
    const ev=(f,a)=>page.evaluate(f,a),p={page,errors,who,ev,press:async(text,exact)=>{await page.locator('#bourseApp button:visible').filter({hasText:exact?RegExp('^'+text+'$'):text}).first().click();await sleep(400)},
      key:async k=>{await page.locator('#bourseApp [data-key="'+k+'"]').click();await sleep(400)},fill:(k,v)=>page.locator('#bourseApp [data-key='+k+']').fill(String(v)),back:async()=>{await page.locator('#phoneBack').click();await sleep(400)},
      say:()=>ev(()=>document.getElementById('bourseApp').innerText.replace(/\s+/g,' ')),shot:async(n,down)=>{if(down!==undefined)await ev(d=>{const a=document.querySelector('#bourseApp>.ph-sheet')||document.getElementById('bourseApp');a.scrollTop=d},down);await sleep(200);await page.screenshot({path:join(out,n+'.png')})},
      small:()=>ev(()=>[...document.querySelectorAll('#bourseApp *')].filter(e=>e.getClientRects().length&&([...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<12||e.matches('button,input')&&e.offsetHeight<44||e.scrollWidth>e.clientWidth+1&&e.matches('.ph-btn,.ph-card,.ph-sheet,.ph-facts dd,.ph-facts dt,.ph-row b,.ph-row small'))).map(e=>e.className+' '+e.textContent.slice(0,40)+' '+e.offsetHeight)),
      fits:async name=>{const l=await p.small();ok(name+': sizes',!l.length,l.length?l:'')}}
    await ev(async()=>{test.bank.purse.hello();const {phoneApp}=await import('./game.js');if(!phoneApp.open)phoneApp.toggle();phoneApp.use('bourse')});await page.waitForSelector('#bourseApp [data-key=fund]');await sleep(500);return p
  }
  const mobile=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}),a=await enter('phone',mobile,[390,844],20000)
  const bank=()=>JSON.parse(sql('SELECT account FROM money WHERE who=?',a.who)[0].account).balance,total=()=>a.ev(()=>+document.querySelector('#bourseApp .ph-total b').textContent.replace(/\D/g,''))
  await a.shot('1-turg');await a.fits('the first view')
  // The fund.
  await a.key('fund');await a.shot('2-fond');ok('fund: risk and fee stand before the purchase',/langeda/.test(await a.say())&&/0,02% päevas/.test(await a.say())&&/0,5%, vähemalt €1/.test(await a.say()));await a.fits('fund')
  await a.key('buy');await a.fill('amount',200);await a.shot('3-fond-ost',2000);await a.fits('fund sheet');let was=bank(),sum=await total();await a.key('main');await sleep(500);ok('200 units for the sum shown',was-bank()===sum&&sql('SELECT qty q FROM invest_fund_hold')[0]?.q===200,[was-bank(),sum]);await a.shot('4-fond-osakud',400);await a.back()
  // A bond.
  await a.key('bonds');await a.shot('5-volakirjad');await a.shot('5b-volakirjad',700);ok('bonds: the risk stands by each',(await a.say()).match(/Umbes 1 kord \d+-st/g)?.length===3);await a.fits('bonds')
  await a.press('Laena',true);await a.shot('6-laena',2000);await a.fits('bond sheet');was=bank();sum=await total();await a.key('main');await sleep(500);ok('5 bonds for the sum shown',was-bank()===sum&&sum===500,[was-bank(),sum]);await a.back()
  // The new firm.
  await a.key('ipo');await a.shot('7-uus-firma');ok('new firm: risk and fee stand there',/Risk:/.test(await a.say())&&/1% saadud aktsiatelt/.test(await a.say()));await a.fits('new firm')
  await a.key('ask');await a.fill('amount',300);await a.shot('8-soov',2000);await a.fits('ask sheet');was=bank();sum=await total();await a.key('main');await sleep(500);ok('asked, the money is aside',was-bank()===sum&&sql('SELECT held h FROM invest_ipo_ask')[0]?.h===sum,[was-bank(),sum]);await a.back()
  // The meeting and the board.
  await a.key('vote');await a.press('Vali laienemine');await a.shot('9-koosolek');await a.fits('meeting');ok('voted',sql('SELECT choice c FROM invest_vote')[0]?.c==='grow');await a.back()
  await a.key('board');await a.key('join');await a.shot('10-edetabel');await a.fits('board');ok('on the board, no sums',/1\. koht/.test(await a.say())&&!/€(?!500)/.test(await a.say()));await a.back()
  // The computer: keys, then a gamepad.
  const pc=await browser.newContext({viewport:{width:1280,height:800}}),g=await enter('computer',pc,[1280,800],0),at=()=>g.ev(()=>document.activeElement?.dataset?.key||'')
  // Meanwhile the days pass: the bond is due, the subscription and the meeting close.
  sql('UPDATE invest_bond SET close=1,due=2 WHERE n IN (SELECT n FROM invest_bond_hold)');sql('UPDATE invest_ipo SET close=1');sql('UPDATE invest_meeting SET close=1')
  await g.shot('11-arvuti');await g.ev(()=>document.querySelector('#bourseApp [data-key=fund]').focus());await g.page.keyboard.press('Enter');await sleep(500);ok('keys: the fund opens',/Osaku hind/.test(await g.say()))
  await g.ev(()=>document.querySelector('#bourseApp [data-key=buy]').focus());await g.page.keyboard.press('Enter');await sleep(400);await g.page.keyboard.press('Enter');await sleep(600);ok('keys: bought 10',sql('SELECT qty q FROM invest_fund_hold WHERE who=?',g.who)[0]?.q===10)
  await g.ev(()=>{document.activeElement.blur();__pad.connected=true;const e=new Event('gamepadconnected');e.gamepad=__pad;dispatchEvent(e)});await sleep(400)
  const push=async(i,ms=300)=>{for(const v of [true,false]){await g.ev(([i,v])=>{__pad.buttons[i]={pressed:v,value:+v}},[i,v]);await sleep(v?100:ms)}},to=async(key,dirs,most=30)=>{const seen=[];for(let i=0;i<most;i++){const k=await at();if(RegExp('^'+key).test(k))return true;seen.push(k);await push(dirs[i%dirs.length],140)}console.log('  went',seen.join(' > '));return false}
  await push(1,500);ok('pad: ○ goes back',/Võlakirjad/.test(await g.say()));ok('pad: down to the bonds',await to('bonds',[13]));await push(0,600);ok('pad: a bond',await to('b\\d',[13]));await push(0,600);ok('pad: the button that pays',await to('main',[13]));await g.shot('12-pult');await push(0,700)
  ok('pad: bought',sql('SELECT qty q FROM invest_bond_hold WHERE who=?',g.who)[0]?.q===5);ok('no page errors on the computer',!g.errors.length,g.errors.slice(0,3));await g.page.close()
  for(let i=0;i<45&&!sql('SELECT done d FROM invest_ipo WHERE done=1').length;i++)await sleep(1000)
  await sleep(1500);const got=sql("SELECT qty q FROM invest_hold WHERE who=? AND asset='KILUKARP'",a.who)[0]?.q;ok('the new firm is on the Börs and the shares are here',got>0,got)
  await a.ev(()=>{document.getElementById('bourseApp').scrollTop=0});await sleep(500);await a.press('Portfell');await sleep(700);await a.shot('13-portfell',330);await a.shot('13b-portfell',900);await a.fits('portfolio');await a.key('trades');await a.shot('14-tehingud',0);ok('trades: all have a name',/Turufond/.test(await a.say())&&/uue firma soov/.test(await a.say())&&/Tagasi saadud/.test(await a.say()));await a.fits('trades');await a.back();await a.back()
  await a.shot('15-teated',0);ok('told',/Kilukarbi Kala on börsil/.test(await a.say())&&/võitis/.test(await a.say()));await a.key('fKILUKARP');await sleep(900);await a.shot('16-uus-firma');await a.fits('its page');ok('no page errors',!a.errors.length,a.errors.slice(0,3))
}catch(e){ok('ran to the end',false,e.message.slice(0,400))}
finally{await browser?.close();server.kill();rmSync(dir,{recursive:true})}
console.log((bad.length?'FAILED: '+bad.join(', '):'all good')+' · '+Math.round((Date.now()-began)/1000)+' s')
process.exit(bad.length?1:0)
