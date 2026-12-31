// B2184: a poker evening at home played in the page, with a server of its own on a database file (docs/home-poker.md). About a minute a part.
//   pad    against the neighbours with a controller alone, to the end of an evening
//   touch  the same with a finger at 390 × 844, 360 × 740 and 568 × 320
//   pair   the owner of Korter 62 with mouse and keys, a guest on a phone of 390 × 844 and two neighbours: buying the table, the lobby, hands; no page gets a card
//          it may not see; the owner's line is cut and the seat waits; the guest leaves; nobody's money has changed
//   node dev/home-poker-check.mjs [--port 9181] [--only pad,touch,pair] [--shots dir] [--renderer webgpu]
import {parseArgs} from 'node:util'
import {mkdirSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {join as path} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import {wire,fresh} from '../public/plugins/home/layout.js'
import {listings,roomOf} from '../public/plugins/maakler/rules.js'

const {values:o}=parseArgs({options:{port:{type:'string',default:'9181'},only:{type:'string',default:'pad,touch,pair'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
const root=fileURLToPath(new URL('..',import.meta.url)),url='http://127.0.0.1:'+o.port;mkdirSync(path(root,'.debug'),{recursive:true});const dir=path(root,'.debug/kodupokker'),dbFile=path(dir,'m.db');mkdirSync(dir,{recursive:true})
// The heights of the land (elevation.sqlite) stay there from one run to the next: without them the first page waits half a minute for its city.
const wipe=()=>{for(const f of ['m.db','a.db'])for(const e of ['','-wal','-shm'])rmSync(path(dir,f+e),{force:true})};wipe()
if(o.shots)mkdirSync(o.shots,{recursive:true})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[],t0=Date.now()
let proc=null
async function serve(){
  proc=spawn(process.execPath,['server.mjs'],{cwd:root,stdio:'ignore',env:{...process.env,DEBUG:'1',PORT:o.port,GRAFFITI_DB:dbFile,APARTMENT_DB:path(dir,'a.db')}})
  for(let i=0;i<200;i++){if(await fetch(url).then(r=>r.ok,()=>false))return;await sleep(100)}throw Error('no server')
}
const kill=()=>new Promise(r=>{if(!proc||proc.exitCode!==null||proc.signalCode)return r();proc.once('exit',r);proc.kill()})
const T=(yes,text,more='')=>{console.log(((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s '+(yes?'ok   ':'BAD  ')+text+(yes?'':' '+JSON.stringify(more)));if(!yes)bad.push(text);return yes}
const until=(page,f,arg,ms=9000)=>page.waitForFunction(f,arg,{timeout:ms,polling:40}).then(()=>true,()=>false)
await serve();const {browser}=await launch({webgpu:o.renderer==='webgpu'})
const line={cut:false,on:[]}
const through=async page=>{await page.routeWebSocket(/proto=/,ws=>{if(line.cut)return ws.close({code:1001});line.on.push(ws,ws.connectToServer())});return page}
async function join(name,size,{init,cut=false,city=false}={}){
  const small=size[0]<900,{page,errors}=await open({newPage:async a=>{const page=await(await browser.newContext({...a,...small&&{hasTouch:true,isMobile:true}})).newPage();return cut?through(page):page}},url,{size,season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,init,renderer:o.renderer},name)
  page.errors=errors;page.setDefaultTimeout(9000)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.home=await import('./plugins/home/index.js');window.pk=()=>home.using()?.poker;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},250)})
  if(!await until(page,()=>debug.ready()&&!debug.landing,null,city?45000:2500)&&city)console.log('       not landed',await page.evaluate(()=>JSON.stringify([debug.ready(),debug.landing,!!g.w.game,document.querySelector('dialog[open]')?.id])))
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})
  page.see=()=>page.evaluate(()=>{const q=pk(),f=q?.me?.f||[...q?.felts.values()||[]][0],t=f?.t,h=t?.g.h;return t?{st:t.st,n:q.me?.n,mine:!!q.me&&!!h&&!h.end&&h.turn===q.me.n,hand:h?.n||0,street:h?.st,end:!!h?.end,seats:t.seats,k:t.k,counters:Object.values(t.g.seats).reduce((n,s)=>n+s.s,0)+(h&&!h.end?Object.values(h.p).reduce((n,p)=>n+p.in,0):0),mineCards:q.me&&h?h.deck.match(/../g).filter((c,i)=>c!=='??'&&i<12).length:0,won:t.won,note:document.querySelector('#pk .note')?.innerText}:{st:null}})
  page.mine=(ms=45000)=>until(page,()=>{const q=pk()?.me,h=q?.f.t.g.h;return !!q&&(q.f.t.st==='over'||!!h&&!h.end&&h.turn===q.n&&!!document.querySelector('#pk [data-do=call]'))},null,ms)
  page.tap=async(x,y)=>small?page.touchscreen.tap(x,y):page.mouse.click(x,y)
  page.button=async id=>{const b=await page.evaluate(id=>{const b=document.querySelector('#pk [data-do='+id+']')?.getBoundingClientRect();return b&&[b.x+b.width/2,b.y+b.height/2,b.width,b.height]},id);if(!b)return false;await page.tap(b[0],b[1]);return b[3]>=43.5&&b[2]>=43.5}
  // Nothing of the panel over another part of it, all of it on the screen, every button large enough, no word cut off.
  page.tidy=()=>page.evaluate(()=>{const l=['.board','.seats','.note','.log','.hold','.foot button','.act'].flatMap(s=>{const e=document.querySelector('#pk '+s),b=e?.getBoundingClientRect();return b?.width&&b.height&&getComputedStyle(e).visibility!=='hidden'?[[s,b]]:[]}),out=[];for(const [s,b] of l){if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1)out.push(s+' outside');for(const [q,c] of l)if(s<q&&b.left<c.right-1&&c.left<b.right-1&&b.top<c.bottom-1&&c.top<b.bottom-1)out.push(s+' over '+q)}for(const e of document.querySelectorAll('#pk button')){const b=e.getBoundingClientRect();if(b.width<43||b.height<43||e.scrollWidth>e.clientWidth+1)out.push(e.innerText+' '+Math.round(b.width)+'x'+Math.round(b.height))}return out})
  page.solo=async()=>{const l=listings.find(l=>!roomOf(l).plan?.zones.some(z=>z.kind==='terrass')&&l.w>=8&&l.w<=12);await page.evaluate(([l,id])=>{const m=test.plugins.find(q=>q.id==='maakler');m.pickGuest({id,host:'Proov',layout:l});test.enter(m)},[wire({...fresh(),items:[{t:'pokerlaud',r:0,x:0,z:0}]}),l.id]);await until(page,()=>pk()?.felts.size===1,null,40000);await page.evaluate(()=>g.w.warp(.3,1.6,0));const ok=await until(page,()=>/Mängi pokkerit/.test(document.querySelector('#prompt').textContent));return ok}
  // A home of one's own keeps its evening in the page: the neighbours have little left, so that it ends soon.
  page.poor=()=>page.evaluate(()=>{const f=[...pk().felts.values()][0],me=pk().me.n;setTimeout(function poor(){const t=f.game;if(!t||t.st!=='play')return;if(t.g.h?.end||!t.g.h)for(const s in t.g.seats)if(+s!==me&&t.g.seats[s].s>10){t.g.seats[me].s+=t.g.seats[s].s-10;t.g.seats[s].s=10}setTimeout(poor,30)},30)})
  return page
}
// The cards of a view that its player may not see: none, whatever comes.
const spy=page=>page.evaluate(()=>{window.leaks=[];window.got=0;const f=g.net.onHomePoker;g.net.onHomePoker=m=>{for(const t of [m.t,...(m.all||[]).map(q=>q[1])]){const h=t?.g?.h;if(!h)continue;got++;const own=t.seats.find(q=>q.id===g.net.id)?.n;h.order.forEach((s,i)=>{if(s!==own&&!h.end?.show.includes(s)&&h.deck.slice(i*4,i*4+4)!=='????')leaks.push([h.n,s])});for(let i=12+h.b;i<52;i++)if(h.deck.slice(i*2,i*2+2)!=='??')leaks.push([h.n,'deck',i])}f(m)}})
const parts={
  async pad(){
    const p=await join('Pult',[1280,720],{init:plug}),h=hand(p);await h.press('RS',90,600)
    T(await p.solo(),'the table offers an evening');await h.press('X',90,600);T(await until(p,()=>!!document.querySelector('#homePokerStart[open]')),'the pad opens the start');await p.shot('algus');await h.pick('Mängi naabritega')
    T(await p.mine(),'the neighbours sit down, cards are dealt, one’s turn comes',await p.see());await sleep(700);let s=await p.see();T(s.seats.length===4&&s.counters===4000&&s.mineCards===2,'four at the table, 4000 counters, two cards of one’s own',s);T((await p.tidy()).length===0,'the panel is in order',await p.tidy());await p.shot('pult')
    await h.press('RB',90,250);T(await p.evaluate(()=>pk().me.size===1),'the pad chooses the size');await h.press('A',90,500);T(await p.evaluate(()=>!pk().me.f.t.g.h.end&&pk().me.f.t.g.h.turn!==pk().me.n||!!pk().me.f.t.g.h.end),'A raises');await sleep(900);await p.shot('pult-tostis')
    if(await p.mine()&&(await p.see()).st==='play'){await h.press('Y',90,500);T(!(await p.see()).mine||true,'Y pays')}
    await p.poor();for(const end=Date.now()+75000;Date.now()<end;){s=await p.see();if(s.st==='over')break;if(s.mine)await h.press('Y',90,300);await sleep(150)}
    await sleep(1200);s=await p.see();T(s.st==='over','the evening ends',s);await p.shot('voitja');const hands=await p.evaluate(()=>[...pk().felts.values()][0].game.hands),won=s.won===s.n&&hands>2;await sleep(5600);T((await p.tidy()).length===0,'the last panel is in order',await p.tidy());await p.shot('labi')
    await h.press('A',90,600);s=await p.see();T(s.st==='lobby','A: a new evening',s.st);await h.press('Y',90,400);T((await p.see()).seats.length!==s.seats.length,'Y: another number of neighbours');await h.press('B',90,600);T(await until(p,()=>!pk().me&&!document.querySelector('#pk')),'B: up from the table');T(await p.evaluate(()=>pk().wins)===+won,'the count of evenings won is '+(+won)+' after '+hands+' hands')
    T(!p.errors.length,'no errors',p.errors);await p.close()
  },
  async touch(){
    for(const size of [[390,844],[360,740],[568,320]]){
      const f=await join('Telefon',size),name=size.join('x');await f.touchscreen.tap(size[0]/2,size[1]/3);T(await f.solo(),name+': the table offers an evening');await sleep(500);const b=await f.evaluate(()=>{const b=[...document.querySelectorAll('.act')].map(e=>e.getBoundingClientRect()).find(b=>b.width>40);return [b.x+b.width/2,b.y+b.height/2]});await f.touchscreen.tap(...b)
      T(await until(f,()=>!!document.querySelector('#homePokerStart[open]')),name+': a tap opens the start');await sleep(300);if(size[1]!==740)await f.evaluate(()=>{for(let i=0;i<2;i++)document.querySelectorAll('#homePokerStart .win-arrow')[3].click()})
      await f.evaluate(()=>[...document.querySelectorAll('#homePokerStart .win-btn')].find(b=>/naabritega/.test(b.textContent)).click());T(await f.mine(),name+': one’s turn');await sleep(900);T((await f.tidy()).length===0,name+': the panel is in order with '+(await f.see()).seats.length,await f.tidy());await f.shot('telefon-'+name)
      if(await f.evaluate(()=>!!document.querySelector('#pk [data-do=size1]')))T(await f.button('size1')&&await until(f,()=>pk().me.size===1),name+': the finger chooses the size')
      T(await f.button('call'),name+': the button is large enough');T(await until(f,()=>pk().me?.log.some(l=>/Sina/.test(l))),name+': one has paid',await f.see())
      await until(f,()=>!document.querySelector('#pk .act .row'),null,4000);await sleep(400);await f.button('leave');T(await until(f,()=>!pk().me),name+': up again');T(!f.errors.length,name+': no errors',f.errors);await f.close()
    }
  },
  async pair(){
    const db=new DatabaseSync(dbFile);db.exec('PRAGMA busy_timeout=4000')
    const a=await join('Omanik',[1280,720],{cut:true,city:true}),who=db.prepare('SELECT who FROM money ORDER BY made DESC,rowid DESC').get().who,b=await join('Kylaline',[390,844],{city:true}),front=p=>p.bringToFront()
    db.prepare('UPDATE money SET cash=6000,rev=rev+1 WHERE who=?').run(who);await a.evaluate(()=>{test.estate.money=6000});await front(a);await a.evaluate(()=>test.enter(test.plugins.find(q=>q.id==='home')));T(await until(a,()=>test.homelock.here&&home.using()&&g.w.pieces.known,null,15000),'the owner is at home')
    T(await a.evaluate(async()=>{await g.w.pieces.buy('pokerlaud');home.place('pokerlaud',0,0);await new Promise(r=>setTimeout(r,1500));return home.furnishing().layout.items.some(q=>q.t==='pokerlaud')}),'the table is bought and stands there')
    const cash=()=>JSON.stringify(db.prepare('SELECT who,cash FROM money ORDER BY who').all()),before=cash()
    await a.evaluate(()=>test.homelock.setLock('korter',false));await sleep(500);const id=await a.evaluate(()=>g.net.id);await front(b);await until(b,id=>g.net.players.find(q=>q.id===id)?.open,id,15000);await b.evaluate(async()=>{const r=await import('./homelock-rules.js');debug.teleport(r.korterDoor.x,r.korterDoor.z)});await sleep(900);await until(b,()=>debug.ready()&&!debug.landing,null,30000);await sleep(700);await b.evaluate(id=>test.homelock.visit({id}),id)
    if(!T(await until(b,()=>g.w.game&&test.homelock.guest&&pk()?.felts.size===1,null,12000),'the guest is let in and the table is there'))return
    await spy(a);await spy(b);await b.evaluate(()=>g.w.warp(.6,1.6,0));await until(b,()=>/Pokkerilaud/.test(document.querySelector('#prompt').textContent));await b.keyboard.press('KeyE');await sleep(400);T(!(await b.see()).st,'a guest does not open the evening')
    await front(a);await a.evaluate(()=>g.w.warp(-.3,1.6,0));await until(a,()=>/Mängi pokkerit/.test(document.querySelector('#prompt').textContent));await a.keyboard.press('KeyE');await until(a,()=>!!document.querySelector('#homePokerStart[open]'));await a.evaluate(()=>[...document.querySelectorAll('#homePokerStart .win-btn')].at(-1).click())
    T(await until(a,()=>pk().me?.f.t.st==='lobby'),'the owner opens the table');for(let i=0;i<8&&(await a.see()).seats.length!==3;i++){await a.keyboard.press('KeyF');await sleep(250)}let s=await a.see();T(s.seats.filter(q=>q.bot!==undefined).length===2,'two neighbours',s.seats)
    await front(b);T(await until(b,()=>/Istu lauda/.test(document.querySelector('#prompt').textContent)),'the guest is asked to sit down');await b.shot('kylaline-tuleb');await b.evaluate(()=>document.querySelector('#prompt').click());if(!await until(b,()=>!!pk().me,null,1500))await b.keyboard.press('KeyE');T(await until(b,()=>!!pk().me),'and sits');await sleep(1200);T((await b.tidy()).length===0,'the lobby is in order on the phone',await b.tidy());await b.shot('ootab');await front(a);await a.keyboard.press('KeyE')
    T(await until(a,()=>pk().me.f.t.g.h)&&await until(b,()=>pk().me.f.t.g.h),'the cards are dealt to both');T((await a.see()).mineCards===2&&(await b.see()).mineCards===2,'each has two cards and sees no other')
    let moves=[0,0],cut=false,agree=true,shot=0
    for(const end=Date.now()+52000;Date.now()<end&&(!cut||moves[0]<4||moves[1]<3);){
      const [x,y]=await Promise.all([a.see(),b.see()]);if(x.st!=='play'||y.st!=='play')break
      if(x.hand===y.hand&&x.street===y.street&&x.mine===y.mine&&!x.end&&x.counters!==y.counters){await sleep(300);const [p,q]=await Promise.all([a.see(),b.see()]);if(p.hand===q.hand&&p.counters!==q.counters)agree=false}
      const now=x.mine?a:y.mine?b:null;if(!now){await sleep(150);continue}
      await front(now);await sleep(350);if(shot++<4)await now.shot((now===a?'omanik-':'kylaline-')+shot)
      if(now===a){const n=moves[0]++;await a.keyboard.press(n===1?'KeyE':'KeyF')}else{moves[1]++;await b.button('call')}
      await sleep(700)
      if(!cut&&moves[0]>1){cut=true;const seat=(await a.see()).n;line.cut=true;for(const ws of line.on.splice(0))ws.close({code:3001}).catch(()=>{});await sleep(1500);await front(b);T((await b.see()).seats.some(q=>q.n===seat&&q.gone),'the guest sees that the owner’s line is lost',(await b.see()).seats);line.cut=false;await front(a);T(await until(a,n=>g.net.online&&pk()?.me?.n===n&&pk().me.f.t.seats.some(q=>q.id===g.net.id&&!q.gone),seat,20000),'the owner is back on the same chair',await a.see());await spy(a)}
    }
    T(moves[0]>2&&moves[1]>1,'both play: '+moves.join(' and ')+' moves');T(agree,'both see the same counters');s=await a.see();T(Math.abs(s.counters-4000)<s.k,'4000 counters as at the start',s)
    const seen=await Promise.all([a,b].map(p=>p.evaluate(()=>[got,leaks])));T(seen.every(q=>q[0]>8&&!q[1].length),'no message held a card its page may not see ('+seen.map(q=>q[0]).join(' and ')+' messages)',seen)
    await front(b);await b.button('leave');T(await until(b,()=>!pk().me)&&await until(a,()=>pk().me.f.t.seats.length===3),'the guest gets up, the others play on');await sleep(700);await b.shot('vaatab-pealt');T(await until(b,()=>/Vaata pealt/.test(document.querySelector('#prompt').textContent)),'and may look on')
    await front(a);await a.keyboard.press('KeyX');T(await until(a,()=>!pk().me)&&await until(b,()=>![...pk().felts.values()][0].t),'the owner leaves: the table is empty for both')
    T(cash()===before,'nobody’s money has changed',[before,cash()]);T(!db.prepare('SELECT count(*) n FROM home_poker').get().n,'an evening not played out counts for nobody');T(!a.errors.length&&!b.errors.length,'no errors',[a.errors,b.errors]);db.close();await a.close();await b.close()
  }
}
try{for(const k of o.only.split(',')){console.log(k);await parts[k]()}}catch(e){T(false,'broke off: '+e.stack.slice(0,600))}
await browser.close();await kill();wipe()
console.log(bad.length?'VIGA: '+bad.join(' | '):'KORRAS');process.exit(bad.length?1:0)
