// B2308: do the characters really speak? Goes to each place where somebody got a voice, has them say something as a player would, and
// looks at what the clip player (public/voice.js) plays: a clip of that person, in their voice. About four minutes.
//   node dev/lines-check.mjs [--port 9130] [--part vargamae,gym] [--list]
// Not seen here: how a clip sounds. The site manager is stood up beside the player with his words (a real building site takes days).
import {spawn} from 'node:child_process'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'
import {folk} from '../tools/voice-lines.mjs'
import {voiceId,spokenParts} from '../public/voice-rules.js'
import {voiced as rap} from '../public/rap-lines.js'
import {voiced as standup} from '../public/standup-lines.js'

const arg=(name,or)=>{const i=process.argv.indexOf('--'+name);return i<0?or:process.argv[i+1]}
const port=arg('port','9130'),url='http://127.0.0.1:'+port,sleep=ms=>new Promise(r=>setTimeout(r,ms))
const known=new Map(),add=(place,l)=>{for(const q of l)for(const t of spokenParts(q.text)){const k=voiceId(t);if(!known.has(k))known.set(k,[]);known.get(k).push({place,who:q.who,voice:q.voice,text:t})}}
for(const [name,[l]] of Object.entries(folk))add(name,l)
add('rap',rap);add('standup',standup)
let page,ev
const bad=[],check=(ok,what,more='')=>{console.log(ok?'  korras ':'  VIGA   ',what,more);if(!ok)bad.push(what)}
const go=async(x,z,wait=1200)=>{
  await ev(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:90000,polling:200});await sleep(wait)
}
// Everything that begins to play from now on; `did` runs in the page, then up to ms are waited until `want` different lines of `place` were heard.
async function hears(what,place,did,a,{want=1,ms=5000}={}){
  await page.waitForFunction(()=>test.clips.playing().length<2,null,{timeout:15000}).catch(()=>{}) // three at most: those of the last place are let finish
  await ev(()=>{L_.heard=[]});const said=await ev(did,a).catch(e=>{check(false,what,e.message.split('\n')[0]);return false})
  let got=[]
  for(const end=Date.now()+ms;Date.now()<end;await sleep(100)){got=(await ev(()=>L_.heard)).flatMap(k=>k.split(',')).map(i=>known.get(i)?.find(q=>q.place===place)).filter(Boolean);if(got.length>=want)break}
  check(got.length>=want,what,got.map(q=>q.who+' ('+q.voice+'): '+q.text.slice(0,48)).join(' | ')||JSON.stringify(said)+' '+JSON.stringify(await ev(()=>({...test.clips.stats()}))))
}
const shut=()=>ev(()=>{document.querySelector('#askMenu .no')?.click();for(const d of document.querySelectorAll('dialog[open]'))d.close()})
const press=n=>ev(n=>{(document.querySelectorAll('#askMenu li button')[n]||document.querySelectorAll('#choose button')[n])?.click()},n)
const parts={
  async vargamae(){
    const q=await ev(async()=>{const V=await import('./vargamae-place.js');return {x:V.quarrel.andres.x+2,z:V.quarrel.andres.z+2}});await go(q.x,q.z,2500)
    await hears('Andres ja Pearu vaidlevad','vargamae',()=>0,null,{want:2,ms:25000})
    await hears('Andres pakub tööd','vargamae',()=>{test.vargamae.put({});test.vargamae.talk('andres')});await shut()
    await hears('Pearu vastab','vargamae',()=>test.vargamae.talk('pearu'));await shut()
    await hears('Kohtumees ja mõlemad','vargamae',()=>test.vargamae.trial());await sleep(400);await press(0);await sleep(1500);await hears('kohtu otsus: kaks häält järjest','vargamae',()=>document.querySelector('#choose button, #askMenu li button').click(),null,{want:2});await shut()
  },
  async vabaohu(){
    const at=id=>ev(async id=>{const P=await import('./vabaohu-people.js'),q=P.placeOf(id);return {x:q.x+1.2,z:q.z+1.2}},id),q=await at('kusti');await go(q.x,q.z,2500)
    await hears('Kolga Kusti jutt','vabaohu',()=>test.vabaohu.talk('kusti'));await shut()
    const e=await at('leena');await go(e.x,e.z,1500);await hears('Leena, keda saab kõnetada','vabaohu',()=>test.folk.word('Saunanaine Leena'))
    const k=await ev(async()=>(await import('./vabaohu-place.js')).till);await go(k.x+1,k.z+1.5,1500);await hears('kassa','vabaohu',()=>test.vabaohu.window());await shut()
    await ev(async()=>(await import('./vabaohu-school.js')).lesson(test.vabaohu.state,test.vabaohu.save));await sleep(2500)
    await hears('koolmeister: tervitus ja küsimus','vabaohu',()=>dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true})),null,{want:2,ms:8000});await shut();await ev(()=>test.exit());await sleep(1200)
  },
  async kasiino(){
    await ev(()=>test.enter(test.plugins.find(g=>g.id==='kasiino')));await page.waitForFunction(()=>test.casino?.done,null,{timeout:60000});await sleep(2500)
    await hears('uksehoidja tervitab või kassa räägib','kasiino',async()=>{const {speak}=await import('./voice-rules.js'),{welcome}=await import('./plugins/kasiino/lines.js');speak(welcome)},null,{ms:3000})
    for(const role of ['garderoob','rulett','blackjack','pokker','baar'])await hears(role,'kasiino',role=>{const f=test.casino.folk.list.find(f=>f.kind==='staff'&&f.q.role===role);if(!f)return 'keda pole';test.casino.say(role,f.o)},role).then(shut)
    await ev(()=>test.exit());await sleep(1500)
  },
  async gym(){await hears('tervitus uksel','gym',()=>test.enter(test.plugins.find(g=>g.id==='gym')),null,{ms:9000});await ev(()=>test.exit());await sleep(1500)},
  // When they speak is the server's to say (server/minds.mjs, mission-foes.js); here its message is given to the page as it comes.
  async kaaslased(){
    await go(9,1,500);const at=await ev(async()=>(await import('./missions/proovkaks.js')).mission.start);await go(at.x,at.z)
    await ev(()=>test.mission.start('proovkaks'));await page.waitForFunction(()=>test.mission.companions().filter(c=>c.seen).length>1,null,{timeout:30000});await sleep(1500)
    const P=await import('../public/mission-people.js'),F=await import('../public/mission-foes.js')
    for(const [id,who] of [[101,'rasmus'],[102,'liis']])await hears(who,'kaaslased',([id,text])=>{test.w.net.onMission({say:[id,text]})},[id,P.people[who].lines.hello[0]])
    await ev(()=>test.mission.send({test:{step:1}}));await sleep(2500)
    const g=await ev(()=>test.mission.cast()?.[0]);if(g)await go(g.x+10,g.z+10,300) // near enough to hear, too far to be seen
    await hears('valvur','valvurid',([text])=>{test.w.net.onMission({say:[0,text]});const q=test.mission.cast()[0];return {far:Math.hypot(q.x-test.w.p.x,q.z-test.w.p.z),step:test.mission.view?.i}},[F.voiced[1].text])
  },
  async hobuvaras(){
    const c=await ev(async()=>(await import('./horse-thief-rules.js')).client);await go(c.x+1.5,c.z+1.5,2000)
    await hears('Vello pakkumine: kaks lõiku järjest','hobuvaras',()=>{test.horseThief.reset();test.horseThief.talk()},null,{want:2});await sleep(300);await press(1)
    await hears('ja miks','hobuvaras',()=>0);await shut()
  },
  async turniir(){
    const r=await ev(()=>test.turniir.R.ring);await go(r.x+7,r.z+2,3500)
    await hears('heerold loeb seisu','turniir',()=>{const p=test.turniir.R.plan(1),l=p.lines.find(l=>/^\d/.test(l.text));test.turniir.hold(l.t+.1,1);return l.text},null,{ms:6000});await ev(()=>test.turniir.hold(null))
    await sleep(800);await hears('jutt heeroldiga','turniir',()=>test.turniir.talk());await shut()
    await hears('rüütel','turniir',()=>test.folk.word('Raud-Rein'))
  },
  async kilekott(){const q=await ev(()=>test.kilekott.places.leili);await go(q.x+1.4,q.z,3000);await hears('Leili','kilekott',()=>test.kilekott.talk());await shut()},
  async rap(){await ev(()=>test.rap.hold(-20));const q=await ev(()=>test.rap.R.middle);await go(q.x,q.z+6,3500);await hears('MC Killustik vastab','rap',()=>test.folk.word('MC Killustik'));await ev(()=>test.rap.hold(null))},
  async standup(){await ev(()=>test.standup.hold(5));const q=await ev(()=>test.standup.centre);await go(q.x+3,q.z+3,3500);await hears('Tabeli-Tiiu vastab','standup',()=>test.folk.word('Tabeli-Tiiu'));await ev(()=>test.standup.hold(null))},
  async ehitus(){await go(9,1,500);await hears('Ehitusjuht Valdur (püsti pandud)','ehitus',async()=>{const P=await import('./vargamae-people.js'),W=await import('./project-lines.js'),{p}=test.w,o=P.person('ehitusjuht',{x:p.x+2,z:p.z,a:0});P.say(o,W.words.pit[0],4);setTimeout(()=>P.drop(o),3500)})},
  async loodus(){
    const room=async(who,t)=>{const s=await ev(t=>test[t].step,t);await go(s.x,s.z,1500);await ev(t=>test[t].visit(),t);await page.waitForFunction(t=>!!test[t].v,t,{timeout:30000});await sleep(1500);await hears(who,'loodus',t=>test[t].talk(),t);await shut();await ev(()=>test.exit());await sleep(1200)}
    await room('Hilja Hakk','natureRoom');await room('Ankru-Anu','fishRoom')
    const q=await ev(()=>test.natureKiosk.front);await go(q.x,q.z,1500);await page.waitForFunction(()=>!!test.natureKiosk.hut,null,{timeout:30000});await hears('Mägra-Mihkel','loodus',()=>test.natureKiosk.talk());await shut()
  },
  async naaber(){await go(9,1,1500);await page.waitForFunction(()=>test.folk.people.some(q=>q.name==='Proua Leida'),null,{timeout:20000}).catch(()=>{});await hears('Proua Leida','naaber',()=>test.folk.word('Proua Leida'))},
  async lumi(){
    const s=await ev(()=>test.lumi.L.sites[0]);await go(s.x+2,s.z+2,3500)
    await hears('kojamees tänab','lumi',()=>test.lumi.receive({over:{site:'kalamaja',how:'done'}}))
    await hears('naaber','lumi',()=>{const o=test.lumi.near.get('kalamaja');o.st.wish=true;return new Promise(r=>setTimeout(()=>r(!!o.by),900)).then(()=>test.lumi.receive({did:'take',id:'kalamaja'}))})
  }
}
if(process.argv.includes('--list')){console.log(Object.keys(parts).join(' '));process.exit()}
const {browser}=await launch(),server=spawn(process.execPath,['server.mjs'],{env:{...process.env,DEBUG:'1',PORT:port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'},stdio:'ignore'})
for(let i=0;i<100&&!await fetch(url).then(r=>r.ok,()=>false);i++)await sleep(300)
try{
  const s=await open(browser,url,{...parseArgs(['--at','0,0','--time','12:10','--season','winter']),size:[1000,600],hud:true,'no-freeze':true},'kuulaja');page=s.page;ev=(f,a)=>page.evaluate(f,a)
  page.on('pageerror',e=>{console.log('VIGA',e.message);bad.push(e.message)})
  await page.waitForFunction(()=>!test.loading.active,null,{timeout:90000});await ev(()=>{setInterval(()=>__cut.active()&&__cut.stop('skip'),200)});await sleep(800);await page.mouse.click(500,300);await sleep(500)
  // What begins to play is noted in the page, so a short line is not missed.
  await ev(()=>{globalThis.L_={heard:[],on:new Set()};setInterval(()=>{const now=test.clips.playing()||[];for(const k of now)if(!L_.on.has(k))L_.heard.push(k);L_.on=new Set(now)},30);document.exitPointerLock()})
  for(const name of (arg('part')||Object.keys(parts).join()).split(',')){console.log(name);await parts[name]().catch(e=>check(false,name,e.message.split('\n').slice(0,3).join(' ')))}
  const seen=await ev(()=>({...test.clips.stats()}));console.log('mängija arvestus',JSON.stringify(seen))
}finally{await browser.close();server.kill()}
console.log(bad.length?'VIGA '+bad.length:'KORRAS');process.exit(bad.length?1:0)
