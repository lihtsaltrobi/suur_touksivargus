// B2291: a tyre change and the song after it, for real: two players in one browser. One buys a car, stands in Jasper's bay, takes
// winter tyres with U; the other stands by and hears the song at the same bar, less further off; both can turn it off.
//   node dev/tyres-check.mjs [--port 9020] [--shots folder]
import {boughtCar} from './salon-buy.mjs' // B2343
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {bay,world,into,apron} from '../public/jasper-rules.js'

const arg=(n,or)=>{const i=process.argv.indexOf('--'+n);return i<0?or:process.argv[i+1]}
const port=arg('port','9020'),dir=arg('shots',''),url='http://127.0.0.1:'+port,sleep=ms=>new Promise(r=>setTimeout(r,ms))
if(dir)mkdirSync(dir,{recursive:true})
const {browser}=await launch(),bad=[]
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,DEBUG:'1',PORT:port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'},stdio:'ignore'})
for(let i=0;i<100&&!await fetch(url).then(r=>r.ok,()=>false);i++)await sleep(300)
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
const until=async(f,ms=20000)=>{for(const end=Date.now()+ms;;){const v=await f();if(v||Date.now()>end)return v;await sleep(250)}}
const at=world(bay.u,(bay.v0+bay.v1)/2)
try{
  const enter=async(name,x,z,size)=>{
    const o=await open({newPage:async o=>(await browser.newContext(o)).newPage()},url,{...parseArgs(['--at',x+','+z]),size,hud:true,'no-freeze':true},name),page=o.page;page.setDefaultTimeout(60000)
    await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:150000})
    await page.waitForFunction(()=>test.w.net.online&&test.w.net.id>0)
    await page.keyboard.press('Shift')
    await page.evaluate(async()=>{const c=await import('./cutscene.js');setInterval(()=>{if(c.active())c.stop('tyres-check')},200)}) // the story's scenes
    return {...o,ev:(f,a)=>page.evaluate(f,a),shot:n=>dir&&page.screenshot({path:dir+'/'+n+'.png',timeout:60000}).catch(e=>console.log('no picture',e.message.split('\n')[0]))}
  }
  const a=await enter('omanik',apron.x,apron.z,[1280,800]),stand=world(-1.2,12.5),b=await enter('kuulaja',stand.x,stand.z,[1000,700])
  for(let i=0;i<4;i++){await a.ev(()=>test.bank.purse.change(2000,'test'));await sleep(700)}
  const say=o=>a.ev(async o=>{const {net}=test.w;for(let i=0;i<4;i++){const m=await new Promise(res=>{const was=net.onAutod,t=setTimeout(()=>{net.onAutod=was;res(null)},4000);net.onAutod=m=>{clearTimeout(t);net.onAutod=was;was?.(m);res(m)};net.send({autod:o})});if(m)return m}return {error:'no answer'}},o)
  // The start may put the player back while the street loads: there again until they stay.
  const door=world(bay.u,bay.v0-4),go=()=>a.ev(([x,z])=>{test.w.p.x=x;test.w.p.z=z},[door.x,door.z])
  for(let n=0;n<3;){await go();await sleep(900);n=await a.ev(([x,z])=>Math.hypot(test.w.p.x-x,test.w.p.z-z)<1.5,[door.x,door.z])?n+1:0}
  const near=m=>{const q=world(-1.2-m,12.5);return b.ev(([x,z])=>{test.w.p.x=x;test.w.p.z=z},[q.x,q.z])}
  for(let n=0;n<4;){await near(0);await sleep(900);n=await b.ev(([x,z])=>test.w.p.room==='city'&&Math.hypot(test.w.p.x-x,test.w.p.z-z)<1.5,[stand.x,stand.z])?n+1:0}
  // B's picture from a place of its own.
  const eye=(from,to,y)=>b.ev(([x,z,X,Z,y])=>debug.flyMode(true,{x,y:test.w.p.y+y,z,yaw:Math.atan2(x-X,z-Z),pitch:.16*y}),[from.x,from.z,to.x,to.z,y]),walk=()=>b.ev(()=>debug.flyMode(false))
  let r=await boughtCar(a.page||a,'Laada',0x0072ce);const id=r.bought;ok('bought a car',!!id,r.error||'')
  r=await say({call:{id,x:at.x,z:at.z,a:into}});ok('it stands in the bay',r.called===id,r.error||'',await a.ev(()=>[test.w.p.x,test.w.p.z,test.w.p.room]))
  await sleep(1500)
  ok('driving it',await a.ev(async id=>{const {net,G,p}=await import('./game.js'),v=net.state['ride:'+id];return !!v&&await new Promise(res=>net.change({['ride:'+id]:{...v,owner:net.id}},()=>{p.ride=v.type;G.rideId=v.id;Object.assign(p,{x:v.x,z:v.z,a:v.a,speed:0,color:v.color,tyres:0,wear:0});res(true)},()=>res(false)))},id))
  ok('no song before the change',await a.ev(()=>test.tyreSong.mine===undefined&&!test.tyreSong.playing.length&&test.tyreSong.track.state==='idle'))
  const hint=await until(()=>a.ev(async()=>{const {G}=await import('./game.js');return /rehvid/.test(G.action?.label||'')&&G.action.label}));ok('the bay asks U',!!hint,hint)
  await sleep(2500);await a.shot('01-boks')
  // A key held over some frames of a slow computer.
  const key=async k=>{await a.page.keyboard.down(k);await sleep(200);await a.page.keyboard.up(k)}
  for(let i=0;i<4&&!await a.ev(()=>!!test.tyres.window?.open);i++){await key('u');await sleep(700)}
  await until(()=>a.ev(()=>!!test.tyres.has));await sleep(500);await a.shot('02-valik-arvuti')
  const money=()=>a.ev(()=>test.w.stats.money),before=await money()
  ok('winter tyres are offered at their price',/Talverehv[\s\S]*€90/.test(await a.ev(()=>test.tyres.window.innerText)))
  await a.ev(()=>[...test.tyres.window.querySelectorAll('.win-btn.go')][0].click())
  await eye(world(3.3,19.6),at,1.3);
  const fitted=await until(()=>a.ev(()=>test.w.net.state['ride:'+Object.keys(test.w.net.state).find(k=>k.startsWith('ride:own'))?.slice(5)]?.fitted));ok('the server has put them on',!!fitted)
  await sleep(Math.max(0,fitted+2000-Date.now()));await Promise.all([a.shot('03-vahetus'),b.shot('04-vahetus-korvalt')])
  await sleep(2500);await b.shot('04b-uued-all');await walk();await near(0)
  ok('€90 paid',await until(async()=>before-await money()===90,5000),[before,await money()])
  const both=()=>Promise.all([a,b].map(q=>q.ev(()=>{const s=test.tyreSong.playing[0];return s&&{...s,wall:Date.now()/1000}})))
  if(!await until(async()=>(await both()).every(Boolean),30000))console.log('  not both yet',await Promise.all([a,b].map(q=>q.ev(()=>({state:test.tyreSong.track.state,mine:test.tyreSong.mine,now:test.w.net.now(),playing:test.tyreSong.playing,ride:test.w.p.ride,wear:test.w.p.wear,others:test.w.others.map(o=>[o.id,o.ride,o.x,o.z])})))));await sleep(3000)
  const long=55.3846,gaps=[]
  for(let i=0;i<6;i++){const [x,y]=await both();if(x&&y){const d=(((x.at-x.wall)-(y.at-y.wall))%long+long)%long;gaps.push(+Math.min(d,long-d).toFixed(3))}await sleep(700)}
  ok('both at the same bar, within 0.3 s',gaps.length===6&&Math.max(...gaps)<.3,gaps)
  await a.shot('05-lugu-arvuti')
  const gain=async m=>{await near(m);await sleep(2500);return b.ev(()=>{const s=test.tyreSong.playing[0];return s?+s.gain.toFixed(3):0})}
  const levels=[];for(const m of [0,15,30,75])levels.push(await gain(m))
  ok('it fades with the distance and is gone far off',levels[0]>levels[1]&&levels[1]>levels[2]&&levels[2]>0&&levels[3]===0,levels)
  ok('back near it is heard again, dull through the closed car',await gain(0)>0&&(await b.ev(()=>test.tyreSong.playing[0].highs))<1000)
  // Another's song off, by the listener alone.
  const others=on=>b.ev(async on=>{const {settingsOf}=await import('./settings-list.js');settingsOf('heli').find(s=>s.id==='carSongs').pick(on)},on)
  await others(false);await sleep(1000);ok('the listener turns others’ songs off',(await b.ev(()=>test.tyreSong.playing.length))===0&&(await a.ev(()=>test.tyreSong.playing.length))===1)
  await others(true);ok('and on',!!await until(()=>b.ev(()=>test.tyreSong.playing.length===1),8000))
  await key('y');ok('Y turns it off for both',!!await until(async()=>(await both()).every(x=>!x),8000));await sleep(600)
  await key('y');ok('Y turns it on again for both',!!await until(async()=>(await both()).every(Boolean),8000))
  // Riding along: from inside.
  const beside=world(bay.u+1.7,(bay.v0+bay.v1)/2);await b.ev(([x,z])=>{test.w.p.x=x;test.w.p.z=z},[beside.x,beside.z]);await sleep(1500)
  const lift=await until(()=>b.ev(async()=>{const {G}=await import('./game.js');return /kaasa/.test(G.action?.label||'')&&G.action.label}),8000)
  for(let i=0;i<4&&!await b.ev(()=>!!test.w.p.seat);i++){await b.page.keyboard.down('e');await sleep(200);await b.page.keyboard.up('e');await sleep(1500)}
  ok('rides along',!!lift&&await b.ev(()=>!!test.w.p.seat),lift);await sleep(2000)
  const inside=await b.ev(()=>test.tyreSong.playing[0]);ok('a passenger hears it from inside',inside?.inside===true&&inside.highs>15000,inside)
  await b.ev(()=>{test.w.p.seat=undefined});await sleep(500)
  // Wheels of others: seen by the other page, out in the open.
  const free=apron;await a.ev(([x,z,a])=>{Object.assign(test.w.p,{x,z,a,speed:0})},[free.x,free.z,into+1.2]);await b.ev(([x,z])=>{test.w.p.x=x;test.w.p.z=z},[free.x+3,free.z+3]);await sleep(3000)
  ok('both see the winter tyres',(await Promise.all([a,b].map(q=>q.ev(()=>[...test.tyres.dressed.values()].map(d=>d.rubber).join())))).every(x=>x==='winter'))
  await a.shot('06-rattad');const c=await a.ev(()=>({x:test.w.p.x,z:test.w.p.z,a:test.w.p.a}))
  const side=(m,k=0)=>({x:c.x+Math.cos(c.a)*m-Math.sin(c.a)*k,z:c.z-Math.sin(c.a)*m-Math.cos(c.a)*k})
  for(const k of ['winter','summer','gravel']){await b.ev(k=>{for(const d of test.tyres.dressed.values())d.rubber=k},k);await eye(side(2.6,2.4),side(.6,1.1),.75);await sleep(1200);await b.shot('07-'+k)}
  await walk()
  // The phone: the choice and the button of the song.
  await a.page.setViewportSize({width:390,height:844});await a.ev(([x,z,a])=>{Object.assign(test.w.p,{x,z,a,speed:0});dispatchEvent(new Event('touchstart'))},[at.x,at.z,into]);await sleep(3000)
  ok('a touch button for the song',await a.ev(()=>!!document.querySelector('#pad [data-key=KeyY]')),await a.ev(()=>[...document.querySelectorAll('#pad .chips button')].map(x=>x.innerText)))
  await a.shot('08-telefon-nupp');await a.ev(()=>test.tyres.open());await sleep(1500);await a.shot('09-valik-telefon')
  ok('no page errors',!a.errors.length&&!b.errors.length,[...a.errors,...b.errors].slice(0,4))
}finally{await browser.close();server.kill()}
console.log(bad.length?'VIGA: '+bad.join(', '):'KORRAS')
process.exit(bad.length?1:0)
