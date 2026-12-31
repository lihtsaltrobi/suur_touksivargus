// B2184: billiards at home played in the page, with a server of its own on a database file (docs/billiards.md). About a minute a part.
//   same   many shots worked out in Chrome and in Firefox: the balls end in the same places as in Node, to the last 0.01 mm
//   npc    against the computer with a controller alone; then practice with a finger at 360 × 740 and 568 × 320
//   pair   the owner of Korter 62 with mouse and keys, a guest on a phone of 390 × 844: buying the table, a game of friends, both see the same; the owner's line
//          is cut while the balls roll and they play on; the guest leaves and the game ends
//   node dev/billiards-check.mjs [--port 9181] [--only same,npc,pair] [--shots dir] [--renderer webgpu]
// Firefox is looked for in $FIREFOX_PATH (PLAYWRIGHT_BROWSERS_PATH=somewhere node playwright/cli.js install firefox); without it that half is left out.
import {parseArgs} from 'node:util'
import {mkdirSync,rmSync,existsSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {join as path} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import {proof,PROOF,SHOTS} from './billiards-proof.mjs'
import {wire,fresh} from '../public/plugins/home/layout.js'
import {listings,roomOf} from '../public/plugins/maakler/rules.js'

const {values:o}=parseArgs({options:{port:{type:'string',default:'9181'},only:{type:'string',default:'same,npc,pair'},shots:{type:'string'},renderer:{type:'string',default:'webgl'}}})
const root=fileURLToPath(new URL('..',import.meta.url)),url='http://127.0.0.1:'+o.port;mkdirSync(path(root,'.debug'),{recursive:true});const dir=path(root,'.debug/piljard'),dbFile=path(dir,'m.db');mkdirSync(dir,{recursive:true})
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
  await page.evaluate(async()=>{window.g=await import('./game.js');window.home=await import('./plugins/home/index.js');window.pool=()=>home.using()?.pool;setInterval(()=>{if(window.__cut?.active())__cut.stop('s');g.stats.health=100;g.p.input=g.net.now()},250)})
  if(!await until(page,()=>debug.ready()&&!debug.landing,null,city?45000:2500)&&city)console.log('       not landed',await page.evaluate(()=>JSON.stringify([debug.ready(),debug.landing,!!g.w.game,document.querySelector('dialog[open]')?.id])))
  page.shot=n=>o.shots&&page.screenshot({path:o.shots+'/'+n+'.jpg',type:'jpeg',quality:90})
  page.see=()=>page.evaluate(()=>{const q=pool(),f=q?.me?.f||[...q?.felts.values()||[]][0];return f?{st:f.t?.st,turn:f.t?.turn,mine:!!f.mine,laying:!!f.laying,shots:f.t?.shots,b:f.t?.b,off:f.off||0,done:!f.run||!!f.run.done,at:Array.from(f.sim.u).flatMap((u,i)=>f.sim.on[i]?[Math.round(u*1e5),Math.round(f.sim.v[i]*1e5)]:[null,null]),aim:{...f.aim},seats:f.t?.seats,say:document.querySelector('#bl .say')?.innerText,in:!!q.me,won:f.t?.won,groups:f.t?.groups}:null})
  page.mine=(ms=26000)=>until(page,()=>pool()?.me?.f.mine&&pool().me.f.run?.done!==false,null,ms)
  page.click=id=>page.evaluate(id=>document.querySelector('#bl [data-do='+id+']')?.click(),id)
  page.tap=async(x,y)=>small?page.touchscreen.tap(x,y):page.mouse.click(x,y)
  page.at=(u,v)=>page.evaluate(([u,v])=>pool().xy(u,v),[u,v])
  page.button=async id=>{const b=await page.evaluate(id=>{const b=document.querySelector('#bl [data-do='+id+']')?.getBoundingClientRect();return b&&[b.x+b.width/2,b.y+b.height/2,b.width,b.height]},id);if(!b)return false;await page.tap(b[0],b[1]);return b[3]>=43.5&&b[2]>=43.5}
  page.force=async p=>{const b=await page.evaluate(()=>{const b=document.querySelector('#bl .force').getBoundingClientRect();return [b.x,b.y+b.height/2,b.width]});await page.tap(b[0]+b[2]*p/100,b[1])}
  // Nothing of the panel over another part of it, all of it on the screen, every button large enough.
  page.tidy=()=>page.evaluate(()=>{const l=['#bl .top','#bl .dock'].map(s=>document.querySelector(s).getBoundingClientRect()),out=[];for(const b of l)if(b.left<0||b.top<0||b.right>innerWidth+1||b.bottom>innerHeight+1)out.push('outside');if(l[0].bottom>l[1].top)out.push('over');for(const e of document.querySelectorAll('#bl button')){const b=e.getBoundingClientRect();if(b.width<40||b.height<43||e.scrollWidth>e.clientWidth+1)out.push(e.innerText+' '+Math.round(b.width)+'x'+Math.round(b.height))}return out})
  page.solo=async()=>{const l=listings.find(l=>!roomOf(l).plan?.zones.some(z=>z.kind==='terrass')&&l.w>=8&&l.w<=12);await page.evaluate(([l,id])=>{const m=test.plugins.find(q=>q.id==='maakler');m.pickGuest({id,host:'Proov',layout:l});test.enter(m)},[wire({...fresh(),items:[{t:'billiard',r:0,x:0,z:0}]}),l.id]);await until(page,()=>pool()?.felts.size===1);await page.evaluate(()=>g.w.warp(.3,1.35,0));return until(page,()=>/Mängi piljardit/.test(document.querySelector('#prompt').textContent))}
  return page
}
// Aim at the ball best() chose, a little strength: any shot will do, it is the place of the balls that counts.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const parts={
  async same(){
    const run=async(b,name)=>{const p=await b.newPage();await p.goto(url+'/billiards/sim.js');const r=await p.evaluate(proof,[url+'/billiards/',SHOTS]);T(r.sum===PROOF,name+': '+SHOTS+' shots, '+r.seconds+' s of play, '+r.ms+' ms a shot, end as in Node',r);await p.close()}
    await run(browser,'Chrome')
    const at=process.env.FIREFOX_PATH;if(!at||!existsSync(at))return console.log('       Firefox is not there: left out')
    const {firefox}=(await import(pathToFileURL(process.env.PLAYWRIGHT+'/index.mjs').href)),ff=await firefox.launch({executablePath:at});await run(ff,'Firefox '+ff.version());await ff.close()
  },
  async npc(){
    const p=await join('Pult',[1000,640],{init:plug}),h=hand(p);await h.press('RS',90,600)
    T(await p.solo(),'the table offers a game');await h.press('X',90,600);T(await until(p,()=>!!document.querySelector('#billiardStart[open]')),'the pad opens the start');await h.pick('Klubimees')
    T(await p.mine(),'one breaks first');T((await p.tidy()).length===0,'the panel is in order',await p.tidy())
    let s=await p.see();const a0=s.aim;await h.look(.8,0,400);await h.stick(0,-1,500);await h.press('up',90,120);await h.press('left',90,120);s=await p.see();T(s.aim.a!==a0.a&&s.aim.y===10&&s.aim.x===-10&&s.aim.p>=a0.p,'the pad aims, sets the strength and the spin',[a0,s.aim])
    await h.press('down');await h.press('right');await h.press('Y',90,900);await p.shot('pad-ylalt');await h.press('Y',90,900)
    await p.evaluate(()=>{pool().me.f.aim.a=0;pool().me.f.aim.p=90});await h.press('A',90,250);T((await p.see()).st==='roll','A shoots');await sleep(700);await p.shot('pad-avaloeoek')
    let turns=0,npc=0,own=1
    for(const end=Date.now()+40000;Date.now()<end&&(npc<1||own<3);){
      s=await p.see();if(s.st==='over')break
      if(s.st==='aim'&&s.turn.side===1&&turns!==s.shots){turns=s.shots;npc++;await sleep(1500);if(npc===1)await p.shot('npc-sihib')}
      else if(s.mine&&s.done){if(s.laying){await h.stick(.5,0,150);await h.press('A',90,450);if((await p.see()).laying)await h.press('A',90,450)}await h.press('A',90,300);own++}
      await sleep(150)
    }
    s=await p.see();T(npc>0&&own>1,'both play: '+own+' and '+npc+' turns',s);T(s.off===0,'every shot ended where the rules had it');await h.press('B',90,500);T(await until(p,()=>!pool().me),'B leaves');T(!p.errors.length,'no errors',p.errors);await p.close()
    for(const size of [[360,740],[568,320]]){
      const f=await join('Telefon',size),name=size.join('x');T(await f.solo(),name+': the table offers a game');await f.evaluate(()=>{const p=document.querySelector('#prompt');p.click()});if(!await until(f,()=>!!document.querySelector('#billiardStart[open]'),null,1500))await f.keyboard.press('KeyE')
      await until(f,()=>!!document.querySelector('#billiardStart[open]'));await f.evaluate(()=>document.querySelector('#billiardStart .win-btn').click());await f.mine();await sleep(900);T((await f.tidy()).length===0,name+': the panel is in order',await f.tidy());await f.shot('telefon-'+name)
      const [x,y]=await f.at(.2,.2);await f.touchscreen.tap(x,y);let q=await f.see();T(Math.abs(q.aim.a-Math.atan2(.2,.77)/2/Math.PI*360000)<9000,name+': a tap aims there',q.aim);await f.force(80);q=await f.see();T(Math.abs(q.aim.p-80)<6,name+': the finger sets the strength',q.aim);const big=await f.button('shoot');await sleep(250);q=await f.see();T(big&&q.st==='roll',name+': the button shoots',q.st);T(await f.mine(),name+': and the balls lie still again');T((await f.see()).off===0,name+': as the rules had it');await until(f,()=>!document.querySelector('#bl .dock.wait'));await sleep(150);await f.button('leave');T(await until(f,()=>!pool().me),name+': up again');T(!f.errors.length,name+': no errors',f.errors);await f.close()
    }
  },
  async pair(){
    const db=new DatabaseSync(dbFile);db.exec('PRAGMA busy_timeout=4000')
    const a=await join('Omanik',[1000,640],{cut:true,city:true}),who=db.prepare('SELECT who FROM money ORDER BY made DESC,rowid DESC').get().who,b=await join('Kylaline',[390,844],{city:true}),front=p=>p.bringToFront()
    db.prepare('UPDATE money SET cash=6000,rev=rev+1 WHERE who=?').run(who);await a.evaluate(()=>{test.estate.money=6000});await front(a);await a.evaluate(()=>test.enter(test.plugins.find(q=>q.id==='home')));T(await until(a,()=>test.homelock.here&&home.using()&&g.w.pieces.known,null,15000),'the owner is at home')
    T(await a.evaluate(async()=>{await g.w.pieces.buy('billiard');home.place('billiard',0,0);await new Promise(r=>setTimeout(r,1500));return home.furnishing().layout.items.some(q=>q.t==='billiard')}),'the table is bought and stands there')
    await a.evaluate(()=>test.homelock.setLock('korter',false));await sleep(500);const id=await a.evaluate(()=>g.net.id);await front(b);await until(b,id=>g.net.players.find(q=>q.id===id)?.open,id,15000);await b.evaluate(async()=>{const r=await import('./homelock-rules.js');debug.teleport(r.korterDoor.x,r.korterDoor.z)});await sleep(900);await until(b,()=>debug.ready()&&!debug.landing,null,30000);await sleep(700);await b.evaluate(id=>test.homelock.visit({id}),id)
    T(await until(b,()=>g.w.game&&test.homelock.guest&&pool()?.felts.size===1,null,12000),'the guest is let in and the table is there',await b.evaluate(id=>({toast:document.querySelector('#toast')?.textContent,open:g.net.players.find(q=>q.id===id)?.open,at:[g.p.x,g.p.z],w:!!g.w.game,guest:!!test.homelock.guest,felts:pool()?.felts.size,items:home.furnishing?.()?.layout?.items?.map(q=>q.t)}),id))||process.exit(1)
    await front(a);await a.evaluate(()=>g.w.warp(-.3,1.35,0));await until(a,()=>/Mängi piljardit/.test(document.querySelector('#prompt').textContent));await a.keyboard.press('KeyE');await until(a,()=>!!document.querySelector('#billiardStart[open]'));await a.shot('algus');await a.evaluate(()=>[...document.querySelectorAll('#billiardStart .win-btn')].at(-1).click())
    T(await until(a,()=>pool().me?.f.t.st==='lobby'),'the owner opens a table for friends');await front(b);await b.evaluate(()=>g.w.warp(.6,1.35,0));T(await until(b,()=>/Liitu/.test(document.querySelector('#prompt').textContent)),'the guest is asked to join');await b.evaluate(()=>document.querySelector('#prompt').click());if(!await until(b,()=>!!pool().me,null,1500))await b.keyboard.press('KeyE')
    T(await until(b,()=>!!pool().me),'the guest is in');await front(a);await a.keyboard.press('KeyE');T(await until(a,()=>pool().me.f.t.st==='aim'),'and the game begins');T(await until(b,()=>pool().me.f.t.st==='aim'),'for both')
    let turned=false,shots=0,cut=false,agree=true
    const both=async()=>{const [x,y]=await Promise.all([a.see(),b.see()]);const ok=same(x.at,y.at)&&same(x.b,y.b)&&!x.off&&!y.off;if(!ok)console.log('       differ',JSON.stringify([x.at,y.at,x.off,y.off]));return ok}
    for(const end=Date.now()+48000;Date.now()<end&&shots<7;){
      const [x,y]=await Promise.all([a.see(),b.see()]);if(x.st==='over')break
      const now=x.mine&&x.done?a:y.mine&&y.done?b:null;if(!now){await sleep(120);continue}
      if(shots&&!(now===a?x:y).laying){await sleep(350);agree&&=await both()}
      await front(now);const s=now===a?x:y
      if(s.laying){const [px,py]=await now.at(-.4,.1);await now.tap(px,py);await sleep(250);await now.button('shoot');await until(now,()=>!pool().me.f.laying,null,1500);await sleep(300)}
      if(now===a){
        // A pull of the mouse turns the aim, the wheel and the keys set the strength.
        const before=(await a.see()).aim.a;await a.mouse.move(500,300);await a.mouse.down();await a.mouse.move(520,300,{steps:4});await a.mouse.up();const after=(await a.see()).aim.a;if(!turned)T(before!==after,'the mouse turns the aim',[before,after]);turned=true;await a.keyboard.press('KeyA')
        if(!shots)await a.evaluate(()=>{pool().me.f.aim.a=0;pool().me.f.aim.p=94})
        await front(b);await sleep(300);if(shots<2)await b.shot('kylaline-vaatab');await front(a);await a.keyboard.press('Space')
      }else{if(!shots){await b.evaluate(()=>{pool().me.f.aim.a=0});await b.force(94)}else await b.force(60);await front(a);await sleep(350);if(shots<3)await a.shot('omanik-vaatab');await front(b);await b.button('shoot')}
      shots++;await sleep(900);if(shots===2)await now.shot('veereb')
      // The owner's line breaks while the balls roll.
      if(shots===3&&!cut){cut=true;line.cut=true;for(const ws of line.on.splice(0))ws.close({code:1001}).catch(()=>{});await sleep(1500);line.cut=false;await front(a);T(await until(a,()=>g.net.online&&pool()?.me&&pool().me.f.t.seats.some(q=>q.id===g.net.id),null,20000),'the owner is back at the table after a lost connection',await a.see())}
    }
    await sleep(300);T(shots>=4,'a game of '+shots+' shots');T(agree,'both see every ball in the same place')
    await front(b);await b.button('leave');T(await until(a,()=>pool().me?.f.t.st==='over'&&/Võitsid/.test(document.querySelector('#bl .say').innerText),null,6000),'the guest leaves: the game is over for the owner too',await a.see());await front(a);await a.shot('labi')
    const wins=db.prepare('SELECT wins,npc FROM billiards WHERE who=?').get(who);T(wins?.wins===1&&wins.npc===0,'one win is counted',wins);await a.keyboard.press('KeyX');T(await until(a,()=>!pool().me&&!document.querySelector('#bl')),'up from the table')
    T(!a.errors.length&&!b.errors.length,'no errors',[a.errors,b.errors]);db.close();await a.close();await b.close()
  }
}
try{for(const k of o.only.split(',')){console.log(k);await parts[k]()}}catch(e){T(false,'broke off: '+e.stack.slice(0,600))}
await browser.close();await kill();wipe()
console.log(bad.length?'VIGA: '+bad.join(' | '):'KORRAS');process.exit(bad.length?1:0)
