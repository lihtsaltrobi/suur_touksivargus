// B2187: staying aboard the big yacht, two pages, on a server of its own that it starts again on the way: a reload of the page, a broken
// connection at the wheel and a new start of the server leave everybody aboard; guests nobody asked get a word and then the rubber boat once the
// owner has gone; the ship stops before a small boat; and a yacht that lies in a ferry's way moves aside, in both pages alike.
//   node dev/yacht-stay-check.mjs [port 9110] [folder for pictures]
import {boughtCraft} from './salon-buy.mjs' // B2345
import {spawn} from 'node:child_process'
import {mkdirSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {sailing,aboard,fairways} from '../public/ships-rules.js'
import {giveWay} from '../public/yacht-way.js'

const [port='9110',out='']=process.argv.slice(2),url='http://127.0.0.1:'+port,dir=mkdtempSync(tmpdir()+'/yacht-stay-')
if(out)mkdirSync(out,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name);return yes}
const until=async(f,ms=8000)=>{const t=Date.now();let v;while(!(v=await f())&&Date.now()-t<ms)await sleep(150);return v}
let server=null
// The server's clock is set forward so far that ferries are out on the bay when the last step comes.
const out0=t=>sailing(t).some(s=>s.doing==='merel'&&s.speed>10)?1:0,span=k=>{let n=0;for(let t=170;t<520;t+=10)n+=out0(Date.now()/1000+k+t);return n}
const ahead=Array.from({length:45},(_,i)=>i*60).reduce((a,k)=>span(k)>span(a)?k:a,0),clock='data:text/javascript,const real=Date.now;Date.now=()=>real()+'+ahead*1000
async function serve(){
  server=spawn('node',['--import',clock,'server.mjs'],{env:{...process.env,DEBUG:'1',PORT:port,GRAFFITI_DB:dir+'/g.sqlite',APARTMENT_DB:dir+'/a.sqlite',MONEY_CREDIT_MAX:'1000000',MONEY_EARN_BURST:'9000000'},stdio:'ignore'})
  await until(()=>fetch(url+'/').then(r=>r.ok,()=>false),20000)
}
await serve()
const {browser}=await launch(),home=[-90,-1618]
const init=()=>{const w=globalThis,W=w.WebSocket;w.__ws=[];w.WebSocket=class extends W{constructor(...a){super(...a);w.__ws.push(this)}};try{w.sessionStorage.setItem('resume-test','1')}catch{}}
const ready=page=>page.evaluate(async()=>{window.g=await import('./game.js');window.Y=await import('./yacht-rules.js');const c=await import('./cutscene.js');setInterval(()=>{if(c.active())c.stop('check');g.p.input=g.net.now()},300)})
async function join(name){
  const wrap={newPage:async a=>(await browser.newContext(a)).newPage()},side=await open(wrap,url,{...parseArgs(['--at','0,0']),size:[1280,720],hud:true,'no-freeze':true,init},name),{page}=side
  await ready(page);await page.waitForFunction(()=>test.bank.purse.ready,null,{timeout:30000})
  await page.evaluate(([x,z])=>debug.teleport(x,z),home)
  await page.waitForFunction(([x,z])=>[...test.town.tiles.values()].filter(t=>t.built&&t.grid&&Math.hypot(t.x-x,t.z-z)<330).length>=2&&!debug.landing&&!test.loading?.active,home,{timeout:60000,polling:200})
  return side
}
const [A,B]=await Promise.all([join('omanik'),join('külaline')]),a=A.page,b=B.page
const shot=(page,n)=>out&&page.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:88})
const deck=page=>page.evaluate(()=>g.p.deck&&{...g.p.deck}||null).catch(()=>null)
const toast=page=>page.evaluate(()=>document.querySelector('#toast')?.innerText||'')
const pose=(page,id)=>page.evaluate(id=>{const s=test.yacht.ships.get(id);return s?.pose&&{x:s.pose.x,z:s.pose.z,a:s.pose.a}},id).catch(()=>null)
const send=(page,o)=>page.evaluate(async o=>{await new Promise(r=>setTimeout(r,700));return new Promise(res=>{const was=g.net.onAutod;g.net.onAutod=m=>{g.net.onAutod=was;was?.(m);res(m)};g.net.send({autod:o});setTimeout(()=>res(null),3000)})},o)
const at=(page,id,q)=>page.evaluate(([id,q])=>test.yacht.put(id,q),[id,q])
const far=(p,q)=>p&&q?Math.hypot(p.x-q.x,(p.y||0)-(q.y||0),p.z-q.z):99
try{
  await a.evaluate(()=>test.bank.purse.change(900000,'test'));await sleep(700)
  const id=(await boughtCraft(a,'merineitsi',0xf5f5f7))?.bought
  const q=await a.evaluate(()=>{const q=test.own.place('merineitsi');return q&&{x:q.x,y:q.y,z:q.z,a:q.a}}),c=await send(a,{call:{id,...q}});if(c?.called!==id)throw Error('not brought '+(c?.error||JSON.stringify(q)))
  await until(async()=>await pose(a,id)&&await pose(b,id),20000);await at(a,id,{x:2.2,y:3.25,z:9,a:1});await sleep(900);await at(b,id,{x:-2,y:3.25,z:9,a:0});await sleep(1500);ok('both aboard, the guest uninvited',(await deck(a))?.id===id&&(await deck(b))?.id===id)
  // A reload.
  const d0=await deck(a);await sleep(1600);await a.evaluate(()=>history.replaceState(null,'','/?test'));await a.reload();await until(()=>a.evaluate(()=>!!window.test?.yacht).catch(()=>false),40000);await ready(a)
  const d1=await until(async()=>{const d=await deck(a);return d?.id===id&&d},30000);ok('after a reload one is where one was aboard',far(d0,d1)<.05,[d0,d1])
  await until(()=>a.evaluate(()=>!test.loading?.active&&!debug.landing),25000);await sleep(3000);const d2=await deck(a);ok('and stays there',far(d0,d2)<.05,d2);await shot(a,'uuesti')
  ok('the guest stood where they stood meanwhile',far(await deck(b),{x:-2,y:3.2,z:9})<.1,await deck(b))
  // The connection breaks at the wheel, under way.
  await at(a,id,{x:0,y:6.12,z:-6.7,a:0});await a.evaluate(id=>test.yacht.take(id),id);await until(()=>a.evaluate(()=>!!test.yacht.own))
  await a.evaluate(()=>{test.yacht.own.lever=1});await sleep(9000);const p0=await pose(a,id),b0=await deck(b)
  await a.evaluate(()=>__ws.at(-1).close(4000,'check'));await sleep(1200);const off=await a.evaluate(()=>g.net.online)
  await until(()=>a.evaluate(()=>g.net.online&&!!g.net.uid),20000);await sleep(5000)
  ok('a broken connection at the wheel: still aboard, both',(await deck(a))?.id===id&&far(b0,await deck(b))<.05,[off,await deck(b)]);ok('and still at the wheel',await a.evaluate(()=>g.G.wheel&&!!test.yacht.own))
  const [pa,pb]=[await pose(a,id),await pose(b,id)];ok('the ship is at one place for both, near where it was',far(pa,pb)<1.5&&far(pa,p0)<80,[+far(pa,pb).toFixed(2),Math.round(far(pa,p0))])
  await a.evaluate(()=>test.yacht.letGo());await until(()=>a.evaluate(()=>!test.yacht.own),9000)
  // The server starts again.
  const u=await deck(a),v=await deck(b),s0=await pose(a,id);server.kill('SIGTERM');await sleep(3500);await serve()
  await until(async()=>await a.evaluate(()=>g.net.online&&!!g.net.uid)&&await b.evaluate(()=>g.net.online&&!!g.net.uid),60000);await sleep(9000)
  ok('a new start of the server: both aboard as before',far(u,await deck(a))<.05&&far(v,await deck(b))<.05,[await deck(a),await deck(b)]);ok('the ship where it was',far(s0,await pose(b,id))<1,await a.evaluate(id=>!!g.net.state['craft:'+id],id))
  // A small boat ahead: the guest's own. The ship stops before it.
  await at(a,id,{x:0,y:6.12,z:-6.7,a:0});await a.evaluate(id=>test.yacht.take(id),id);await until(()=>a.evaluate(()=>!!test.yacht.own))
  await b.evaluate(async id=>{const s=test.yacht.ships.get(id).pose,q=Y.toWorld(s,{x:1,y:0,z:-58,a:1.2});g.p.deck=undefined;(await import('./boats.js')).embarkTender(id,q)},id);await sleep(1500);const bw=await b.evaluate(()=>[g.G.boat?.x,g.G.boat?.z])
  await a.evaluate(()=>{test.yacht.own.lever=1});await sleep(6000);await until(()=>a.evaluate(()=>!test.yacht.own||Math.abs(test.yacht.own.speed)<.02),40000);const gap=await a.evaluate(([x,z])=>{const s=test.yacht.ships.get(test.yacht.own?.id||[...test.yacht.ships.keys()].find(k=>k!=='naidisjaht')).pose,l=Y.toShip(s,x,0,z);return [Y.besideHull(l.x,l.z),test.yacht.own?.speed||0]},bw)
  ok('the ship stops before a small boat',gap[0]>0&&gap[0]<14&&Math.abs(gap[1])<.1,[gap,await toast(a)]);await shot(a,'paat-ees')
  // The guest comes back aboard; the owner goes ashore; a word, then the rubber boat.
  await a.evaluate(()=>{test.yacht.letGo();test.yacht.moor()});await b.evaluate(id=>{const s=test.yacht.ships.get(id).pose;Object.assign(g.G.boat,Y.toWorld(s,{x:-8.5,y:0,z:21,a:0}),{speed:0})},id);await sleep(400)
  await until(()=>b.evaluate(()=>/Astu jahile/.test(g.G.action?.text||g.G.action?.label||'')));await b.keyboard.press('KeyE');ok('the guest comes back aboard while the owner is there',await until(async()=>(await deck(b))?.id===id))
  await at(b,id,{x:-2,y:3.25,z:12,a:0});await a.evaluate(()=>{test.yacht.own||0;g.p.deck=undefined;debug.teleport(-90,-1618)});const said=await until(async()=>/Omanik lahkus/.test(await toast(b))&&await toast(b),14000),t1=Date.now();ok('the owner gone, the guest is told',!!said,said)
  await sleep(4000);ok('and is still aboard meanwhile',(await deck(b))?.id===id);const r=await until(()=>b.evaluate(()=>g.G.boat&&{tender:g.G.boat.tender,x:g.G.boat.x,z:g.G.boat.z,wet:g.town.water(g.G.boat.x,g.G.boat.z),toast:document.querySelector('#toast')?.innerText,health:g.w.stats?.health}),60000)
  ok('then sits in the rubber boat beside the ship',!!r&&r.tender===id&&r.wet&&!await deck(b),[r,Math.round((Date.now()-t1)/1000)+' s']);await shot(b,'kummipaadis')
  // Left in a ferry's way: the next place on the bay a ferry comes to in 40 s or more.
  const now=await a.evaluate(()=>g.net.now()/1000);let spot=null
  for(let k=45;k<900&&!spot;k+=5)for(const s of sailing(now+k))if(s.doing==='merel'&&s.speed>10&&!sailing(now+18).some(o=>Math.hypot(o.x-s.x,o.z-s.z)<450)&&Math.hypot(s.x-2960,s.z+1330)>500){spot={x:s.x+4,z:s.z,at:now+k};break}
  if(!spot||spot.at-now>200)console.log('  no ferry comes by soon ('+(spot?Math.round(spot.at-now)+' s':'none')+'): left to tests/yacht.test.mjs')
  else{
    await a.evaluate(([x,z])=>debug.teleport(x,z),[spot.x+90,spot.z]);await sleep(2500);const m=await send(a,{call:{id,x:spot.x,y:-14.5,z:spot.z,a:.4}});await b.evaluate(([x,z])=>{g.G.boat&&Object.assign(g.G.boat,{x,z})},[spot.x+130,spot.z])
    let least=99,apart=0,moved=0;while(await a.evaluate(()=>g.net.now()/1000)<spot.at+12){
      const [p,q,t]=await a.evaluate(id=>{const s=test.yacht.ships.get(id)?.pose;return [s&&{x:s.x,z:s.z,a:s.a},null,g.net.now()/1000]},id);if(p){moved=Math.max(moved,Math.hypot(p.x-spot.x,p.z-spot.z));for(const s of sailing(t))for(let z=-26;z<=26;z+=4){const x=p.x+Math.sin(p.a)*z,w=p.z+Math.cos(p.a)*z;if(aboard(s,x,w,5))least=0}}
      if(Math.abs(t-spot.at)<1.2)await shot(a,'praam');await sleep(700)}
    ok('a ferry does not go through a yacht that lies in its way',m?.called===id&&least>0&&moved>25,[m?.error,Math.round(moved)+' m aside'])
  }
}catch(e){ok('to the end',false,String(e.message).slice(0,400))}
ok('no page errors',!A.errors.length&&!B.errors.length,[...A.errors,...B.errors].slice(0,4));await browser.close();server.kill('SIGTERM')
console.log((bad.length?'FAILED: '+bad.join(', '):'all good')+' · '+Math.round((Date.now()-t0)/1000)+' s');process.exit(bad.length?1:0)
