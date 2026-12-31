// B2254: the phone's page Kulud in a real browser: by the finger on a phone before the costs begin and after, a day's bill, a server that stops in the
// middle of a day, then on a computer by the mouse, the keys and a made-up controller; and the cost beside the prices of a home, a craft and a car.
// Starts its own server on a database file and puts invented things there.
//   node dev/costs-check.mjs [port] [folder for pictures] [street]      street: only the notices and a wreck repaired in the street
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {plug,hand} from './pad-hand.mjs'
import {dayMs,mendCost,dayCost} from '../public/costs-rules.js'
import {goods,colors} from '../public/autod-rules.js'
import {sites,out as before} from '../public/salon-rules.js'

const [port='8672',out='.debug/kulud',only='']=process.argv.slice(2),url='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'costs-check-')),file=join(dir,'g.sqlite')
mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
let server
async function serve(){
  server=spawn(process.execPath,['server.mjs'],{env:{...process.env,DEBUG:'1',MIDDLE_FETCH:'1',PORT:port,GRAFFITI_DB:file,APARTMENT_DB:':memory:',ELEVATION_DB:'elevation.sqlite'},stdio:'ignore'})
  for(let i=0;i<400;i++){if(await fetch(url).then(r=>r.ok,()=>false))return;await sleep(500)}
  throw Error('no server')
}
const stop=async()=>{if(!server||server.exitCode!=null||server.signalCode)return;const gone=new Promise(r=>server.once('exit',r));server.kill();await gone}
const sql=(q,...a)=>{const db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=4000');try{return db.prepare(q)[/^SELECT/.test(q)?'all':'run'](...a)}finally{db.close()}}
const wear=(id,who,n)=>sql('INSERT INTO cost_thing(id,who,wear) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET wear=excluded.wear',id,who,n),wornNow=id=>sql('SELECT wear FROM cost_thing WHERE id=?',id)[0]?.wear||0
const {browser}=await launch()
async function enter(label,ctx,size,init){
  const {page,errors}=await open({newPage:()=>ctx.newPage()},url,{...parseArgs(['--at','0,0']),size,hud:true,'no-freeze':true,init},label)
  page.setDefaultTimeout(20000)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden&&test.bank.purse.ready,null,{timeout:200000})
  await page.evaluate(async()=>{window.g=await import('./game.js');window.__said=[];new MutationObserver(()=>{const t=document.getElementById('toast')?.textContent;if(t&&t!==__said.at(-1))__said.push(t)}).observe(document.getElementById('toast'),{childList:true,subtree:true,characterData:true})
    setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=performance.now()},200)})
  return Object.assign(page,{errors,until:async(f,ms=9000,arg)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(f,arg))return true;await sleep(100)}return false},
    app:n=>page.evaluate(n=>{if(!g.phoneApp.open)g.phoneApp.toggle();g.phoneApp.use(n)},n),text:()=>page.evaluate(()=>document.getElementById('kuludApp').innerText.replace(/\s+/g,' ')),
    shot:async(n,down=0,box='kuludApp')=>{await page.evaluate(([b,d])=>{const e=document.getElementById(b);if(e)e.scrollTop=d},[box,down]);await sleep(350);await page.screenshot({path:join(out,n+'.jpg'),type:'jpeg',quality:88,timeout:60000})},
    small:()=>page.evaluate(()=>[...document.querySelectorAll('#kuludApp *')].filter(e=>e.getClientRects().length&&([...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<12||e.matches('button')&&e.getBoundingClientRect().height<36||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX!=='visible')).map(e=>e.className+' '+e.innerText?.slice(0,30)))})
}
try{
  await serve()
  const phone=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  let a=await enter('phone',phone,[390,844])
  const who=sql('SELECT who FROM money')[0].who,acc=JSON.parse(sql('SELECT account FROM money')[0].account);Object.assign(acc,{bank:'kalev',balance:4000,at:Date.now()})
  sql('UPDATE money SET cash=3000,account=? WHERE who=?',JSON.stringify(acc),who)
  const ids={Fantoom:'own-check-1',Saloon:'own-check-2',Coupe:'own-check-3',kotkas:'own-check-4'}
  Object.entries(ids).forEach(([type,id],i)=>sql('INSERT INTO '+(type==='kotkas'?'autod_craft':'autod')+'(id,who,type,color,price,made) VALUES (?,?,?,?,?,?)',id,who,type,colors[i],goods(type).price,Date.now()+i))
  sql('INSERT INTO estate(who,home,layout,price,bought) VALUES (?,?,NULL,?,?)',who,'penthouse',9800,Date.now())
  await a.evaluate(()=>test.bank.purse.hello());const all=dayCost('home',9800)+['Fantoom','Saloon','Coupe'].reduce((n,t)=>n+dayCost('car',goods(t).price),0)+dayCost('craft',goods('kotkas').price)
  const has=(q,text)=>q.until(s=>__said.some(t=>t.includes(s)),20000,text)
  // ---- Before: the finger on the tile of the phone.
  await a.evaluate(()=>{if(!g.phoneApp.open)g.phoneApp.toggle()});await a.locator('#phone [data-app=kulud]').first().tap();ok('the tile opens the page',await a.until(()=>/Kulud algavad/.test(document.getElementById('kuludApp').innerText)))
  ok('told once that it is coming',await has(a,'on kodudel ja sõidukitel püsikulud'),await a.evaluate(()=>__said))
  let t=await a.text(),had=0;ok('the sum of a day and the things',t.includes((all/100).toFixed(2).replace('.',','))&&/Luksuslik katusekorter/.test(t),t.slice(0,300));ok('nothing small or cut off',!(await a.small()).length,await a.small())
  await a.shot('1-enne-algust-telefon')
  // ---- The day has come: the server starts again with it.
  await stop();sql("UPDATE money_notice SET start=? WHERE id='costs'",Date.now()-1000);wear(ids.Saloon,who,1.2);wear(ids.Coupe,who,.6);wear(ids.kotkas,who,1);await serve();await a.close()
  a=await enter('phone-after',phone,[390,844]);ok('told once that it has begun',await has(a,'on nüüd püsikulud'),await a.evaluate(()=>__said))
  const money=()=>{const r=sql('SELECT cash,account FROM money WHERE who=?',who)[0];return r.cash+JSON.parse(r.account).balance}
  if(!only){await a.app('kulud');ok('begun',await a.until(()=>/Remont €/.test(document.getElementById('kuludApp').innerText)));t=await a.text();ok('conditions and repairs',/seisukord 60 %/.test(t)&&/ootab remonti/.test(t)&&!/Kulud algavad/.test(t),t.slice(0,500))
  await a.shot('2-kehtib-telefon');await a.shot('3-muud-kulud-telefon',5000);ok('nothing small or cut off',!(await a.small()).length,await a.small())
  had=money();await a.locator('#kuludApp [data-key="mend-'+ids.Saloon+'"]').tap();await sleep(500);await a.shot('4-remont-telefon');await a.locator('#kuludApp [data-key=mend-yes]').tap();await sleep(1500)
  ok('repaired by the finger for the price shown',wornNow(ids.Saloon)===0&&had-money()===mendCost(goods('Saloon').price,1.2),[had,money(),wornNow(ids.Saloon)])
  // ---- A day but a quarter of a minute has been played; the server stops and comes back; the bill comes once.
  await a.evaluate(ms=>g.net.send({kulud:{hurry:ms}}),dayMs-90e3);await sleep(1500);const ms0=sql('SELECT ms FROM cost_who WHERE who=?',who)[0].ms;await stop();await serve();const ms1=sql('SELECT ms FROM cost_who WHERE who=?',who)[0].ms
  ok('the server came back with the time played',ms1>=ms0,[ms0,ms1]);ok('the page is in the game again',await a.until(()=>g.net.online&&test.bank.purse.ready,60000));had=money();await a.app('kulud')
  const billed=await a.until(()=>/Viimased arved/.test(document.getElementById('kuludApp').innerText),150000);await sleep(800);ok('the bill of the day',billed&&had-money()===Math.floor(dayCost('home',9800)/100)+Math.floor((all-dayCost('home',9800))/100),[had,money(),all]);await a.shot('5-arve-telefon',430)
  ok('once',sql('SELECT days FROM cost_who WHERE who=?',who)[0].days===1);console.log('  said: '+JSON.stringify(await a.evaluate(()=>__said)));ok('no page errors on the phone',!a.errors.length,a.errors.slice(0,3))
  }
  const kept=await phone.storageState();await phone.close()
  // ---- On a computer: the mouse, the keys, the controller.
  const desk=await browser.newContext({viewport:{width:1280,height:720},storageState:kept}),b=await enter('desk',desk,[1280,720],plug)
  if(!only){await b.app('kulud');await b.until(()=>/Remont €/.test(document.getElementById('kuludApp').innerText));await b.shot('6-arvuti')
  await b.locator('#kuludApp [data-key="mend-'+ids.Coupe+'"]').click();await b.locator('#kuludApp [data-key=mend-yes]').click();await sleep(1200);ok('by the mouse',wornNow(ids.Coupe)===0,wornNow(ids.Coupe))
  wear(ids.Coupe,who,.9);await b.app('home');await b.app('kulud');await b.until(id=>!!document.querySelector('#kuludApp [data-key="mend-'+id+'"]'),9000,ids.Coupe)
  const tabTo=async key=>{for(let i=0;i<60;i++){if(await b.evaluate(k=>document.activeElement?.dataset?.key===k,key))return true;await b.keyboard.press('Tab');await sleep(40)}return false}
  ok('Tab gets to the repair',await tabTo('mend-'+ids.Coupe));await b.keyboard.press('Enter');await sleep(500);ok('and into the sheet',await tabTo('mend-yes'));await b.keyboard.press('Enter');await sleep(1200);ok('by the keys',wornNow(ids.Coupe)===0,wornNow(ids.Coupe))
  await b.evaluate(()=>g.phoneApp.close?.(false));await sleep(600);const h=hand(b);await h.press('View',80,900);await h.to(/Kulud/);await h.press('A',130,900);ok('the controller opens the page',await b.until(()=>g.phoneApp.app==='kulud'))
  await h.pick(/Remont €/);await b.shot('7-pult');await h.pick(/^Paranda/);await sleep(1200);ok('by the controller',wornNow(ids.kotkas)===0,wornNow(ids.kotkas))
  // ---- Beside the prices.
  await b.app('uksematt');await sleep(900);await b.evaluate(()=>document.querySelector('#uksemattApp [data-key^=home-]')?.click());await sleep(1500);ok('a home says it',await b.evaluate(()=>/Kommunaalkulud €/.test(document.getElementById('uksemattApp').innerText)));await b.shot('8-kodu-hind',330,'uksemattApp')
  await b.app('autod');await sleep(700);for(const text of ['Kopter','Kotkas'])await b.locator('#autodApp button:visible').filter({hasText:text}).first().click().catch(()=>{});await sleep(500);ok('a helicopter says it',await b.evaluate(()=>/Hooldus €/.test(document.getElementById('autodApp').innerText)),await b.evaluate(()=>document.getElementById('autodApp').innerText.slice(0,300)));await b.shot('9-kopteri-hind',0,'autodApp')
  await b.evaluate(()=>g.phoneApp.close?.(false));const at=before(sites[0],.2,4);await b.evaluate(([x,z,a])=>{debug.teleport(x,z,a);g.p.a=a},[at.x,at.z,sites[0].a]);await sleep(2500);await b.until(()=>debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden,90000)
  await b.evaluate(([x,z,a])=>{Object.assign(g.p,{x,z,a});window.__walk=setInterval(()=>{if(g.p.room!=='salong')g.w.keys.add('KeyW')},50)},[at.x,at.z,sites[0].a]);const inside=await b.until(()=>g.p.room==='salong',20000);await b.evaluate(()=>{clearInterval(__walk);g.w.keys.delete('KeyW')})
  if(inside){await sleep(1500);await b.evaluate(()=>test.salon.open('sinu'));await sleep(900);ok('the salon says it',await b.evaluate(()=>/Hooldus/.test(document.querySelector('#salonWindow').innerText)));await b.shot('10-salong')}else ok('into the salon',false)
  }else{
    // ---- A wreck of one's own beside one: the key repairs it for its own price.
    const id=ids.Coupe,key='ride:'+id;await b.evaluate(id=>{const a=g.p.a;g.net.send({autod:{call:{id,x:g.p.x+3,z:g.p.z+1,a}}})},id);ok('the car is here',await b.until(k=>!!g.net.state[k],9000,key));const wore=wornNow(id)
    ok('it came as worn as it is',await b.evaluate(k=>g.net.state[k].wear,key)===wore&&wore===.6,wore)
    const say=more=>b.evaluate(([k,m])=>new Promise(res=>g.net.change({[k]:{...g.net.state[k],owner:m.owner?g.net.id:undefined,...m.wear&&{wear:m.wear}}},()=>res(true),()=>res(false))),[key,more])
    await say({owner:true});await say({wear:3});await sleep(700);ok('its owner wrecked it',wornNow(id)===3,wornNow(id))
    await b.evaluate(k=>{const v=g.net.state[k];Object.assign(g.p,{x:v.x+Math.cos(v.a)*1.7,z:v.z-Math.sin(v.a)*1.7})},key);await sleep(500)
    const cost=mendCost(goods('Coupe').price,3);ok('the key says the price',await b.until(c=>(g.G.action?.label||'').includes('Paranda · €'+c),15000,cost),await b.evaluate(()=>g.G.action?.label));await b.shot('11-romu-tanaval');had=money()
    await b.keyboard.press('KeyE');await sleep(1500);ok('repaired in the street',wornNow(id)===0&&had-money()===cost&&await b.evaluate(k=>!g.net.state[k].wear,key),[had,money(),wornNow(id)])
  }
  ok('no page errors on the computer',!b.errors.length,b.errors.slice(0,3))
}catch(e){ok('played to the end',false,String(e.message).slice(0,400))}
finally{await browser.close();await stop();rmSync(dir,{recursive:true,force:true})}
console.log(bad.length?'FAILED: '+bad.join(', '):'all good')
process.exit(bad.length?1:0)
