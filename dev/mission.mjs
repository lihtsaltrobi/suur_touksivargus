// B2011: plays a mission: some of the party on real pages, the rest as connections (mission-client.mjs). The pages walk
// there, press E and answer with the game's own buttons; the place to go comes from the mission's own words (mission-bot.mjs).
//   node dev/mission.mjs --url http://127.0.0.1:8890 [--mission proov] [--players 1] [--pages 1] [--phone] [--shots dir]
//        [--story]    also: join midway, helped up, everybody down, a reload in the middle (two players or more)
//        [--step 2]   begins at a later step, to look at that one only
//        [--skip]     everybody skips the shared scenes (B2013); else they are watched to the end, and it is said how far apart the pages are
//        [--every 6]  a picture every so many seconds, of each page in turn (B2014)
//        [--renderer webgpu|webgl|own]
//        [--hands]    walks, presses and answers with real keys (with --phone: real fingers); the heading, the driving and any way over 25 m are the bot's (B2109)
//        [--look]     every picture looks at who or what the part is about (B2109)
//        [--pick kapp=peida,raamat=loe]  what is chosen where it is asked (B2109), else the first answer
//        [--tale json]  the state of the waste firm's story the first page begins with: {done, chose, pere, worker: {name, look, profile}} (B2110)
//        [--voices]   listens (B2352): every line on the first page whose clip there is: whether it began with the words, was heard to its end, and nobody
//                     of the talk spoke at once
//        [--pad]      the first page plays with a made-up Xbox controller (B2140): the stick walks, X does what the hint says, the
//                     D-pad and X answer; only the head is turned for it, and rides are moved as before
//        [--film out.mp4]  the first page from the first part to the last, 15 pictures a second (B2394). Needs ffmpeg; without sound
// PACE=4.7: how fast they go on foot, m/s (7 unless said).
// B2012: it also says how far apart the pages draw the same characters, how often one of them stood inside something solid that
// only the pages know (G.walls), and where: such a thing belongs in the mission's `solid`.
// The server: DEBUG=1 GRAFFITI_DB=:memory: APARTMENT_DB=:memory:. --phone: the first page is a 390x844 touch screen.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {launch,open} from './shots.mjs'
import {gunzipSync} from 'node:zlib'
import {next,router,pick} from './mission-bot.mjs'
import {groundKeeper,refill} from '../server/mind-ground.mjs'
import {archiveBlocks,roadWays,bundledWater,data} from '../server/geo.mjs'
import {client} from './mission-client.mjs'
import {missionOf} from '../public/missions.js'
import {cpOf,bandOf} from '../public/mission-rules.js'
import {plug,hand} from './pad-hand.mjs'
import {park} from './mission-drive.mjs'
import {existsSync,readFileSync} from 'node:fs'
import {voiceId} from '../public/voice-rules.js'
import {linesOf} from '../public/scene-rules.js'
import {oggMs} from '../tools/voice-times.mjs'
const {values:o}=parseArgs({options:{url:{type:'string'},mission:{type:'string',default:'proov'},players:{type:'string',default:'1'},pages:{type:'string',default:'1'},pad:{type:'boolean'},tale:{type:'string'},voices:{type:'boolean'},phone:{type:'boolean'},shots:{type:'string'},story:{type:'boolean'},step:{type:'string'},every:{type:'string'},skip:{type:'boolean'},renderer:{type:'string',default:'webgl'},pick:{type:'string',default:''},look:{type:'boolean'},hands:{type:'boolean'},film:{type:'string'}}})
for(const q of o.pick.split(',').filter(Boolean)){const [k,v]=q.split('=');pick[k]=v} // B2109: kapp=peida,raamat=loe
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),tag=Date.now().toString(36).slice(-3),def=missionOf(o.mission),n=+o.players,real=Math.min(n,3,+o.pages)
if(!def)throw Error('no mission '+o.mission)
// The same ground the server has, for the way of the ones who play.
const json=async(k,i,j)=>JSON.parse(gunzipSync(await data(k,i,j))),free=groundKeeper({blocks:archiveBlocks,ways:roadWays,water:bundledWater,old:(i,j)=>json('oldtown',i,j),roads:(i,j)=>json('roads',i,j)})(def.solid,def.bare)
for(const t=Date.now();Date.now()-t<15e3&&!free.ready([def.start,...def.steps.map((s,i)=>cpOf(def,i))]);)await sleep(50)
free.drive(def.start,{x:def.start.x+100,z:def.start.z});await sleep(600)
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=real?await launch({webgpu:o.renderer!=='webgl'}):{},errors=[],bad=[],names=['Mari','Jaan','Liis','Peeter','Kati','Uku']
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text);return ok}
let shot=0
// Which of the answers on the screen it is: what is not offered is not there. Without --pick the first one.
const place=(act,v)=>pick[def.steps[v.step].do[v.part].id]===undefined?0:def.steps[v.step].do[v.part].options.map((_,i)=>i).filter(i=>!v.s.no?.includes(i)).indexOf(act.i),paid=i=>def.owner&&i?def.friend:def.pay
// B2109: turns to the one the part is about: who moves, who stands there, else what there is to do.
const look=async q=>{
  const v=(await q.state()).view,s=v&&!v.result&&def.steps[v.step],d=s&&s.do[v.part];if(!d)return
  const on=l=>(l||[]).find(e=>!e.when||e.when(v.chose||{})),stands=on(s.stand)?.at,to=d.items?.[0]||d.spots?.[0]||d.to||d.at
  await q.page.evaluate(([a,b])=>{const c=test.mission.cast()[0]||a||b;if(c&&Math.hypot(c.x-g.p.x,c.z-g.p.z)>.4)g.p.a=Math.atan2(g.p.x-c.x,g.p.z-c.z)},[stands&&{x:stands.x,z:stands.z},to&&{x:to.x,z:to.z}]);await sleep(700)
}
const picture=async(name,...who)=>{if(o.look&&o.shots)for(const q of who)await look(q);if(o.shots)for(const q of who){await q.page.bringToFront();await sleep(300);await q.page.screenshot({path:`${o.shots}/${String(++shot).padStart(2,'0')}-${name}-${q.small?'telefon':'arvuti'}.jpg`,type:'jpeg',quality:90}).catch(e=>console.log('     no picture: '+String(e.message).split('\n')[0]))}}

async function page(i){
  const name=names[i]+tag,small=!!o.phone&&!i,wrap={newPage:async a=>(await browser.newContext(small?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const {page}=await open(wrap,o.url,{size:small?[390,844]:[1200,760],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,renderer:o.renderer},name)
  const me={name,page,small,bot:false},pad=me.pad=o.pad&&!i?hand(page):null
  if(pad){await page.evaluate(plug);await pad.press('LB',200,300)} // the browser tells of a controller at its first press, which does nothing else
  page.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errors.push(name+': '+m.text().slice(0,300))});page.on('pageerror',e=>errors.push(name+': '+(e.stack||e.message).split('\n').slice(0,6).join(' | ')))
  const real=o.hands&&!pad&&!i
  // B2109: a finger on the stick (1) and one on a button (2).
  const cdp=real&&small?await page.context().newCDPSession(page):null,held=new Map(),send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...held.values()]})
  const tapAt=async(x,y)=>{held.set(2,{x,y,id:2});await send('touchStart');await sleep(110);held.delete(2);await send(held.size?'touchMove':'touchEnd')}
  const middle=sel=>page.evaluate(sel=>{const b=[...document.querySelectorAll(sel)].find(b=>b.getBoundingClientRect().width);if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},sel)
  me.walk=async()=>{
    if(!real)return
    const on=await page.evaluate(()=>window.wish||'')
    if(cdp){ // the rim of the stick sprints, halfway walks
      const [x,z]=on?await page.evaluate(()=>[g.p.x,g.p.z]):[0,0];if(!on||!me.was||Math.hypot(x-me.was.x,z-me.was.z)>.4)me.was={x,z,t:Date.now()}
      if(on&&me.on&&Date.now()-me.was.t>4000){held.delete(1);await send('touchEnd');me.on='';me.was=null} // a finger put down on the loading screen steers nothing: once more, as anybody would
      if(on===(me.on||''))return
      if(on){if(!held.has(1)){held.set(1,{x:84,y:764,id:1});await send('touchStart')}const [dx,dy]=on==='run'?[0,-64]:on==='D'?[34,0]:on==='A'?[-34,0]:[0,-34];held.set(1,{x:84+dx,y:764+dy,id:1});await send('touchMove')}
      else if(held.delete(1))await send(held.size?'touchMove':'touchEnd')
      me.on=on
    }
    else if(on||me.on){ // the game lets go of all keys when a mission takes one elsewhere; as a player would, the bot then presses anew
      const has=await page.evaluate(()=>[...g.G.keys])
      for(const [k,a,b] of [['KeyW',!!on,!!me.on],['ShiftLeft',on==='run',me.on==='run'],['KeyD',on==='D',me.on==='D'],['KeyA',on==='A',me.on==='A']])if(a!==b||a&&!has.includes(k)){if(a&&b)await page.keyboard.up(k);await page.keyboard[a?'down':'up'](k)}
      me.on=on
    }
  }
  me.pick=async n=>{ // the n-th answer on the screen
    if(cdp){const q=await middle('#askMenu:not([hidden]) li:nth-of-type('+(n+1)+') button');if(q)await tapAt(...q)}
    else await page.keyboard.press('Digit'+(n+1))
  }
  me.setup=()=>page.evaluate(async ([name,PACE,padded,real])=>{
    window.g=await import('./game.js');const c=await import('./cutscene.js')
    setInterval(()=>{if(c.active()&&!g.G.filming)c.stop('shots');g.p.input=g.net.now();g.p.name=name},300)
    // Walks to window.goal in a straight line, as fast as one runs.
    let last=performance.now(),hp=100;window.goal=null;window.lost=[];window.earned=[];let had=g.stats.money;(await import('./earn.js')).onEarned((n,why)=>window.earned.push(why+' €'+n))
    setInterval(()=>{const h=g.stats.health;if(h<hp-1)window.lost.push(Math.round(hp-h)+' at '+[g.p.x,g.p.y,g.p.z].map(Math.round)+' '+test.mission.line());hp=h;if(g.stats.money!==had){window.earned.push('purse '+(g.stats.money-had)+' at '+test.mission.line());had=g.stats.money}},30)
    setInterval(()=>{
      const t=performance.now(),dt=Math.min(.3,(t-last)/1000),q=window.goal;last=t
      if(!q||g.down()||g.ui.modal&&!document.body.classList.contains('asking'))return
      const x=q.x-g.p.x,z=q.z-g.p.z,l=Math.hypot(x,z)
      window.wish=''
      if(real&&!q.ride&&!g.p.ride&&l<25){
        const far=l>q.near;if(far)g.p.a+=Math.atan2(Math.sin(Math.atan2(-x,-z)-g.p.a),Math.cos(Math.atan2(-x,-z)-g.p.a))*.4
        const been=window.been??={t,x:g.p.x,z:g.p.z,side:0,n:0,free:t};if(t-been.t>(been.side?Math.min(12e3,700*2**been.n):700)){ // round a house: each time it is still in the way, a longer step aside
          const shut=far&&Math.hypot(g.p.x-been.x,g.p.z-been.z)<.4;if(shut&&been.side)been.turn=-(been.turn||1)
          if(shut){been.n=t-been.free<4000?been.n+1:0;been.side=been.turn||=1}else{if(been.side)been.free=t;been.side=0}
          Object.assign(been,{t,x:g.p.x,z:g.p.z})}
        window.wish=!far?'':been.side>0?'D':been.side<0?'A':q.slow||l<3?'walk':'run';return
      }
      if(padded&&!q.ride){g.p.ride='' // the stick, as far as it is to go; a wall in the way is gone round by a step aside
        const far=l>q.near;g.p.a+=Math.atan2(Math.sin(Math.atan2(-x,-z)-g.p.a),Math.cos(Math.atan2(-x,-z)-g.p.a))*.4
        const been=window.been??={t,x:g.p.x,z:g.p.z,side:0};if(t-been.t>700){been.side=far&&Math.hypot(g.p.x-been.x,g.p.z-been.z)<.4?(been.side>0?-1:1):0;Object.assign(been,{t,x:g.p.x,z:g.p.z})}
        __pad.axes[0]=far?been.side*.8:0;__pad.axes[1]=far?q.slow||l<3?-.6:been.side?-.5:-1:0;return
      }
      if(padded)__pad.axes[0]=__pad.axes[1]=0
      if(l<=q.near){if(q.ride&&q.speed!==undefined)g.p.speed=0;if(q.face!==undefined)g.p.a=q.face;return} // B2394: parked
      const go=q.ride?q.speed||14:PACE*(q.slow||1);g.p.ride=q.ride===true?'Car':q.ride||'';g.p.speed=q.ride?go:0;const k=Math.min(1,go*dt/l);g.p.x+=x*k;g.p.z+=z*k;g.p.a=Math.atan2(-x,-z)
    },16)
  },[name,+process.env.PACE||7,!!pad,!!real])
  await me.setup()
  me.go=async q=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[q.x,q.z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading.active,null,{timeout:180000,polling:300});await sleep(500);await page.evaluate(([x,z,a])=>{g.stats.health=100;g.p.dead=0;if(Number.isFinite(a))g.p.a=a},[q.x,q.z,q.a])}
  me.state=()=>page.evaluate(()=>({view:test.mission.view,end:test.mission.end,m:test.party.view?.m||0,stand:test.buswalk.stand,members:test.party.view?.members||[],asks:test.party.asks,x:g.p.x,y:g.p.y,z:g.p.z,boat:g.G.boat?'rib':undefined,real:true,dead:g.p.dead,hp:g.stats.health,now:g.net.now(),line:test.mission.line(),cast:[...test.mission.cast(),...test.mission.companions().map(c=>({...c,i:c.id}))],others:g.w.others.map(q=>[q.id,q.x,q.z]),id:g.net.id,cash:g.stats.money}))
  me.press=async()=>{
    if(pad){const t=await me.offer();await pad.press('X',220,150);return t}
    if(real){const t=await me.offer();if(t&&!await page.evaluate(()=>!!test.question.open)){if(cdp){const q=await middle('.act[data-key="KeyE"]');if(q)await tapAt(...q)}else{await page.keyboard.down('KeyE');await sleep(110);await page.keyboard.up('KeyE')}await sleep(250)}return t}
    return page.evaluate(()=>{g.G.promptAt=0;g.runPrompt();const t=g.G.action?.label;g.G.action?.fn();return t})
  }
  me.offer=()=>page.evaluate(()=>{g.G.promptAt=0;g.runPrompt();return g.G.action?.label})
  // One turn: where to go, and what the mission wants pressed, through E and the answers of the game.
  me.turn=async()=>{
    const s=await me.state()
    if(!s.view||!me.bot)return s
    const part=def.steps[s.view.step]?.do[s.view.part];if(part?.kind==='lights'&&(real||pad)&&s.view.s){await park(me,part,{cdp,pad,tapAt,middle});return s}
    const mates=new Map(s.members.map(q=>[q.m,s.others.find(o=>o[0]===q.id)]).filter(q=>q[1]).map(([m,[,x,z]])=>[m,{x,z}])),t=next(s.view,s.m,s,mates,s.now,new Map(s.cast.map(c=>[c.i,c])),me.route??=router(free,refill))
    // B2014: along the aisle of a tram.
    await page.evaluate(z=>{clearInterval(window.aisle);if(z!==null)window.aisle=setInterval(()=>{const s=test.buswalk.stand;if(s&&Math.abs(z-s.z)>.05)test.buswalk.put(s.z+Math.max(-.025,Math.min(.025,z-s.z)))},16)},t.cabin??null)
    await page.evaluate(q=>{window.goal=q;if(!q)window.wish=''},t.to&&!t.boat?{...t.to,near:t.near||.5,ride:t.ride||false,speed:t.speed,slow:t.slow,face:t.face}:null)
    await me.walk()
    // B2394: the lamp of a lighthouse: turned with the keys, the finger's stick or the pad's, else straight to where it should point.
    if(t.act?.do==='aim'){
      const q=await page.evaluate(()=>test.isle.grip);if(!q.on)return s
      const u=t.act.i-q.u,v=t.act.k-q.v,x=Math.abs(u)<14?0:Math.sign(u),y=Math.abs(v)<14?0:Math.sign(v)
      if(pad)await page.evaluate(([x,y])=>{__pad.axes[0]=x;__pad.axes[1]=-y},[x,y])
      else if(cdp){if(x||y){held.set(1,{x:84,y:764,id:1});if(!me.lamp)await send('touchStart');held.set(1,{x:84+x*50,y:764-y*50,id:1});await send('touchMove');me.lamp=true}else if(me.lamp){held.delete(1);await send('touchEnd');me.lamp=false}}
      else if(real)for(const [k,on] of [['KeyD',x>0],['KeyA',x<0],['KeyW',y>0],['KeyS',y<0]]){if(on!==!!(me.keys??={})[k]){me.keys[k]=on;await page.keyboard[on?'down':'up'](k)}}
      else await page.evaluate(q=>test.isle.aim(q),[t.act.i,t.act.k])
      return s
    }
    if(me.keys)for(const k in me.keys)if(me.keys[k]){me.keys[k]=false;await page.keyboard.up(k)}
    if(me.lamp){me.lamp=false;held.delete(1);await send('touchEnd')}
    // B2394: a boat: into it with E, and then the wheel and the throttle with the keys, the finger's stick or the pad's.
    if(t.boat&&!s.boat){if((await me.offer())==='Istu kummipaati')await me.press();return s}
    // Beside one that flees: full ahead till one is level with it, and towards a point before its bow.
    const rudder=s.boat&&t.to?await page.evaluate(q=>{const b=g.G.boat;if(!b)return null;
      if(q.chase){const fx=-Math.sin(q.chase.a),fz=-Math.cos(q.chase.a),l=Math.hypot(q.x-b.x,q.z-b.z),by=Math.min(14,5+l*.4),x=q.x+fx*by,z=q.z+fz*by,e=Math.atan2(b.x-x,b.z-z)-b.a,turn=Math.atan2(Math.sin(e),Math.cos(e)),on=(b.x-q.chase.x)*fx+(b.z-q.chase.z)*fz;return [Math.abs(turn)<.1?0:Math.sign(turn),Math.abs(turn)>1.5&&b.speed>9||on>5&&l<14?-1:on>1&&l<14?0:1]}
      const l=Math.hypot(q.x-b.x,q.z-b.z),e=Math.atan2(b.x-q.x,b.z-q.z)-b.a,turn=Math.atan2(Math.sin(e),Math.cos(e)),v=b.speed;return [Math.abs(turn)<.12?0:Math.sign(turn),l<=q.near+1?v>3?-1:0:Math.abs(turn)>1.6&&v>5||l<16&&v>5?-1:l>4?1:0]},{...t.to,near:t.near||4,chase:t.chase||null}):null
    if(rudder||me.rudder){
      const [x,y]=rudder||[0,0];me.rudder=!!rudder
      if(pad)await page.evaluate(([x,y])=>{const b=(i,v)=>Object.assign(__pad.buttons[i],{pressed:v>0,touched:v>0,value:v});__pad.axes[0]=-x*.8;__pad.axes[1]=0;b(7,y>0?1:0);b(6,y<0?1:0)},[x,y])
      else if(cdp){if(x||y){if(!held.has(1)){held.set(1,{x:84,y:764,id:1});await send('touchStart')}held.set(1,{x:84-x*45,y:764-y*50,id:1});await send('touchMove')}else if(held.delete(1))await send(held.size?'touchMove':'touchEnd')}
      else{const has=await page.evaluate(()=>[...g.G.keys]);for(const [k,on] of [['KeyA',x>0],['KeyD',x<0],['KeyW',y>0],['KeyS',y<0]])if(on!==!!(me.oars??={})[k]||on&&!has.includes(k)){if(on&&me.oars[k])await page.keyboard.up(k);me.oars[k]=on;await page.keyboard[on?'down':'up'](k)}}
    }
    // B2394: asked about somebody else than the one that was meant: not yet.
    if(t.act?.do!=='blame'&&def.steps[s.view.step]?.do[s.view.part]?.kind==='mask'&&await page.evaluate(()=>!!test.question.open)){await sleep(700);if(pad){await pad.press('down',60,80);await pad.press('X',80,200)}else if(real)await me.pick(1);else await page.evaluate(()=>document.querySelectorAll('#askMenu:not([hidden]) li button')[1]?.click());await sleep(400);return s}
    if(!t.act)return s
    if(t.act.do==='hit')await page.evaluate(a=>test.mission.hit(a.i,a.k),t.act)
    else if(t.act.do==='blame'&&await page.evaluate(()=>!!test.question.open)){await sleep(950);if(pad)await pad.press('X',80,200);else if(real)await me.pick(0);else await page.evaluate(()=>document.querySelector('#askMenu:not([hidden]) li button')?.click());await sleep(400)} // B2394
    else if(pad&&(t.act.do==='choose'||t.act.do==='say')){
      await page.evaluate(()=>{__pad.axes[0]=__pad.axes[1]=0}) // who walks on, shuts the window
      const n=t.act.do==='say'?t.act.i:place(t.act,s.view);if(!await page.evaluate(()=>!!test.question.open)){await sleep(500);if(!await page.evaluate(()=>!!test.question.open))await pad.press('X',80,500);return s} // the window shuts for who walks on; the button opens it again
      await sleep(950);for(let k=0;k<9&&![n,undefined].includes((await page.evaluate(()=>test.question.open))?.on);k++)await pad.press('down',60,80)
      await pad.press('X',80,200)
    }else if(real&&(t.act.do==='choose'||t.act.do==='say')){if(await page.evaluate(()=>!!test.question.open)){await sleep(950);await me.pick(t.act.do==='say'?t.act.i:place(t.act,s.view));await sleep(400)}else{await sleep(500);if(!await page.evaluate(()=>!!test.question.open))await me.press()}
    }else if(t.act.do==='choose')await page.evaluate(n=>document.querySelectorAll('#askMenu:not([hidden]) li button')[n]?.click(),place(t.act,s.view))
    else if(t.act.do==='say')await page.evaluate(i=>{const l=document.querySelectorAll('#askMenu:not([hidden]) li button');l[i]?.click()},t.act.i)
    else{if(t.act.do==='hay')await page.evaluate(([x,z])=>{g.p.a=Math.atan2(g.p.x-x,g.p.z-z)},[t.act.i,t.act.k]);await me.press()} // B2394: thrown the way one looks
    return s
  }
  return me
}
const until=async(what,fn,ms=20000)=>{for(const end=Date.now()+ms;Date.now()<end;){if(await fn())return say(true,what);await sleep(100)}return say(false,what)}
const pages=[],bots=[];let failed=false
try{
  for(let i=0;i<real;i++)pages.push(await page(i))
  const at=def.start
  if(o.tale&&pages[0]){await pages[0].page.evaluate(q=>test.wasteStory.set(q),JSON.parse(o.tale));await sleep(600)}
  for(const [i,q] of pages.entries())await q.go({x:at.x+i*1.5,z:at.z,a:at.a||0})
  const late=o.story&&n>1?1:0
  const y=pages[0]?await pages[0].page.evaluate(()=>g.p.y):0 // connections know nothing of the ground
  for(let i=real;i<n;i++){const q=await client(o.url,names[i]+tag,{x:at.x+(i%3),z:at.z+1+(i>>1),y});q.route=router(free,refill);bots.push(q)}
  const lead=pages[0]||null,first=lead?await lead.state():null
  // The party: asked by the first, answered by the second in the panel of the map.
  if(lead){
    for(const q of pages.slice(1)){
      await lead.page.evaluate(()=>test.party.show());await sleep(1300)
      if(!shot)await picture('kutsu',lead)
      const id=(await q.state()).id;await lead.page.evaluate(id=>test.party.send({invite:id}),id)
      await until(q.name+' is asked',async()=>(await q.state()).asks.length>0);await q.page.evaluate(()=>test.party.show());await sleep(500);await picture('kutse',q)
      await q.page.locator('button:visible',{hasText:/^Tulen$/}).first().click();await until(q.name+' is in the party',async()=>(await q.state()).members.length>1);await sleep(1600)
    }
    for(const q of bots){await lead.page.evaluate(id=>test.party.send({invite:id}),q.id);await until(q.name+' is asked',()=>q.asks.length>0);q.send({party:{yes:q.asks[0].id}});await until(q.name+' is in the party',()=>!!q.party);await sleep(1400)}
    if(n>2)await picture('brigaad',lead)
    if(late&&pages[1])await pages[1].go({x:at.x+3000,z:at.z+2600})
    for(const q of pages)await q.page.evaluate(()=>test.party.hide())
    await sleep(500);for(let i=0;i<20&&!/^Alusta: /.test(await lead.offer()||'');i++)await sleep(500);say(/^Alusta: /.test(await lead.offer()||''),'at its place E says: '+await lead.offer())
    // B2109: two of an owner's missions begin in the same yard; only one is open there but on a test server.
    if((await lead.offer())==='Alusta: '+def.title){for(let i=0;i<5&&!(await lead.state()).view;i++){await lead.press();await sleep(1500)}}else await lead.page.evaluate(id=>test.mission.start(id),def.id)
    await until('the mission is on',async()=>!!(await lead.state()).view);await sleep(1500);await picture('rida',lead)
    const v=(await lead.state()).view;say(v.players===(late&&pages[1]?n-1:n),'begun for '+v.players)
    if(o.step)await lead.page.evaluate(i=>test.mission.send({test:{step:+i}}),o.step)
  }else{
    for(const q of bots.slice(1)){bots[0].send({party:{invite:q.id}});await until(q.name+' is asked',()=>q.asks.length>0);q.send({party:{yes:q.asks[0].id}});await sleep(1700)}
    bots[0].send({mission:{start:def.id}});await until('the mission is on',()=>!!bots[0].view)
  }
  const view=async()=>lead?(await lead.state()).view:bots[0].view
  if(late&&pages[1]){
    const q=pages[1];await until('the other one reads one line',async()=>/^Aita brigaadi · /.test((await q.state()).line));await sleep(1000);await picture('liitu',q)
    await q.page.evaluate(()=>{const b=document.querySelector('#missionLine button');b.click()});const cp=cpOf(def,(await view()).step)
    await until('the button brings them to the checkpoint',async()=>{const s=await q.state();return Math.hypot(s.x-cp.x,s.z-cp.z)<6&&s.view.who.find(q=>q.m===s.m)?.in})
    await q.page.waitForFunction(()=>debug.ready(),null,{timeout:120000,polling:300});await sleep(1500);await picture('kohal',q)
    // Down, and helped up by the first page.
    await q.page.evaluate(()=>{test.w.damage?.(1e3)??0});if(!(await q.state()).dead)await q.page.evaluate(async()=>(await import('./wounds.js')).damage(1000,null,'Kukkumine'))
    await until('one is down, for the mission',async()=>{const s=await lead.state();return !!s.view.who.find(q=>q.m===2)?.down});await sleep(1200);say(!(await q.page.evaluate(()=>!!g.G.rescue)),'no ambulance for them');await picture('maas',q)
    const s=await q.state();if(s.stand)await lead.page.evaluate(z=>test.buswalk.put(z),s.stand.z+1);else await lead.page.evaluate(q=>{window.goal={...q,near:1.6}},{x:s.x,z:s.z});await until('E offers to help',async()=>/^Aita püsti|juba aitab/.test(await lead.offer()||""));await picture("aita",lead)
    await lead.press();await sleep(1200);await picture('aitab',lead);let up;if(!await until('up again with some health, on the spot',async()=>{up=await q.state();return !up.dead&&up.hp>=45&&up.hp<80&&(s.stand?!!up.stand:Math.hypot(up.x-s.x,up.z-s.z)<2)}))console.log('     '+JSON.stringify([up.dead,up.hp,s.x-up.x,s.z-up.z]))
    // The page loaded anew: the same place in the mission.
    await q.page.bringToFront();await q.page.evaluate(()=>sessionStorage.setItem('resume-test','1'));await q.page.addInitScript(()=>{history.replaceState=()=>{}});await q.page.goto(o.url+'/?test',{waitUntil:'commit'}) // in front, or it gets no frames; the debug layer's at= in the address would leave window.test out
    for(const end=Date.now()+180e3;Date.now()<end;){ // the welcome screen may ask first
      const on=await q.page.evaluate(n=>{if(window.test?.w?.net?.online&&window.debug?.ready?.())return true;const b=document.querySelector('#joinWin[data-scene=back] .go'),i=document.querySelector('#joinWin #nickname');if(b?.offsetParent)b.click();else if(i?.offsetParent&&!window.joined){window.joined=1;i.value=n;i.form.requestSubmit()}return false},q.name).catch(()=>false)
      if(on)break
      await sleep(500)
    }
    await sleep(1000);await q.setup();await until('a page loaded anew is in it again',async()=>{const t=await q.state();return t.view?.who.find(q=>q.m===2)?.in&&!t.dead})
  }
  if(o.story&&lead){
    // B2012: companions help up twice in a try, so all may have to go down more than once.
    const was=(await view()).try;for(const q of bots)q.bot=false
    const again=async()=>(await view()).try===was+1
    for(let k=0;k<(bandOf(def).length?4:1)&&!await again();k++){
      for(const q of bots)if(!q.dead)q.fall()
      for(const q of pages)await q.page.evaluate(async()=>{if(!g.p.dead)(await import('./wounds.js')).damage(1000,null,'Kukkumine')})
      for(const end=Date.now()+9000;Date.now()<end&&!await again()&&(await view()).who.some(q=>q.down);)await sleep(200)
    }
    await until('everybody down: the step again',again,15000);await until('all up at the checkpoint',async()=>(await view()).who.every(q=>!q.down));for(const q of bots)q.bot=true
    await sleep(1500);await picture('uuesti',lead)
  }
  // B2013: a shared scene: each page's own second of it against the one clock of this computer, every frame for a while.
  const film=async v=>{
    const id=def.steps[v.film.i].id,ms=q=>q.page.evaluate(async at=>{
      const l=[];for(const end=Date.now()+4000;Date.now()<end&&l.length<60;){await new Promise(r=>requestAnimationFrame(r));if(test.cutscene.active&&test.cutscene.t>0)l.push(Date.now()-at-test.cutscene.t*1000)}
      l.sort((a,b)=>a-b);return l.length?Math.round(l[l.length>>1]):null
    },v.film.at)
    if(o.skip){for(const q of bots)q.skips=true;await sleep(1500);for(const q of pages){await q.page.bringToFront();if(q.pad)await q.pad.press('A',1200);else{await q.page.keyboard.down('Space');await sleep(1000);await q.page.keyboard.up('Space')}}}
    else if(pages.length){
      const l=await Promise.all(pages.map(ms));console.log('     scene '+id+', '+((v.film.end-v.film.at)/1000).toFixed(1)+' s; the pages are off the clock by '+l.join(', ')+' ms')
      say(l.every(t=>t!==null)&&Math.max(...l)-Math.min(...l)<=150,'they see the same moment, '+(Math.max(...l)-Math.min(...l))+' ms apart');await picture('stseen',...pages)
    }
    const t0=Date.now();while((await view())?.film&&Date.now()-t0<70e3)await sleep(100)
    say(!(await view())?.film,'the scene is over, the step begins');for(const q of pages)await until(q.name+' has its own view back',()=>q.page.evaluate(()=>!test.cutscene.active&&!g.G.filming))
  }
  // B2012: where each page draws the characters at one moment of the server's clock, and whether they stand in a wall.
  const apart=[],stuck=new Map();let seenBy=0
  async function compare(){
    const all=await Promise.all(pages.map(q=>q.page.evaluate(()=>{ // asked of the feed itself: a page behind another one gets no pictures
      const t=g.net.now(),l=[]
      for(const c of test.mission.cast())if(!c.down)l.push(c.i)
      for(const c of test.mission.companions())if(c.st!=='seat'&&c.st!=='bus'&&!c.r)l.push(c.id)
      return {t,l:l.map(i=>{const q=test.mission.sample(i,t,.016);if(!q)return null;const {x,z,st}=q,y=g.floor(x,z,g.p.y);return [i,x,z,st,g.p.room==='city'&&test.mission.shut(x,z,y)?`${i>100?'companion':'opponent'} ${st} at ${x.toFixed(1)},${z.toFixed(1)}`:'']}).filter(Boolean)}})))
    for(const [,,,,w] of all[0].l){seenBy++;if(w)stuck.set(w,(stuck.get(w)||0)+1)}
    if(all[1])for(const [i,x,z,st] of all[0].l){const q=all[1].l.find(q=>q[0]===i);if(q)apart.push([Math.hypot(q[1]-x,q[2]-z),Math.abs(all[1].t-all[0].t),i,st])}
  }
  if(o.voices&&lead)await lead.page.evaluate(()=>{ // each 30 ms: which words are up and which clips sound
    const said=window.saidAt=[],clips=window.clipAt=[];setInterval(()=>{
      const t=performance.now(),text=test.missionTalk.said.talk||'',on=test.clips.playing()
      if(said.at(-1)?.text===text)said.at(-1).to=t;else said.push({text,from:t,to:t})
      for(const key of on){const c=clips.findLast(c=>c.key===key);if(c&&t-c.to<400)c.to=t;else clips.push({key,from:t,to:t})}
    },30)
  })
  // On to the end.
  for(const q of pages)q.bot=true
  let seen='',result='',spoken='';const t0=Date.now()
  let roll=null
  let high=0;const heights=[]
  if(o.film&&pages[0]){
    const at=await pages[0].page.context().newCDPSession(pages[0].page),ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','15','-c:v','mjpeg','-i','-','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p','-crf','25','-movflags','+faststart',o.film],{stdio:['pipe','inherit','inherit']})
    let last=null,n=0;at.on('Page.screencastFrame',q=>{last=Buffer.from(q.data,'base64');at.send('Page.screencastFrameAck',{sessionId:q.sessionId}).catch(()=>{})})
    await at.send('Page.startScreencast',{format:'jpeg',quality:80});const from=Date.now(),beat=setInterval(()=>{for(;last&&n<(Date.now()-from)*.015;n++)ff.stdin.write(last)},30)
    roll=async()=>{clearInterval(beat);await at.send('Page.stopScreencast').catch(()=>{});await new Promise(ok=>{ff.on('close',ok);ff.stdin.end()});console.log('     film '+o.film)}
  }
  let next0=Date.now()+(+o.every||1e9)*1000
  while(Date.now()-t0<1400e3){
    if(Date.now()>next0&&pages.length){next0=Date.now()+o.every*1000;await picture('hetk',pages[shot%pages.length])}
    if(pages.length&&!o.phone)await compare()
    const s=(await Promise.all(pages.map(q=>q.turn())))[0]||{view:bots[0].view,line:''},v=s.view
    if(!v)break
    if(v.film){await film(v);continue}
    for(const t of pages.length?[await pages[0].page.evaluate(()=>test.missionTalk.said.talk)]:[])if(t!==spoken){spoken=t;if(t)console.log('     „'+t+'“')}
    const k=v.step+'/'+v.part
    if(v.result){result=v.result;break}
    if(k!==seen){seen=k;const d=def.steps[v.step].do[v.part];console.log('     '+((Date.now()-t0)/1000).toFixed(0)+' s  '+def.steps[v.step].id+' '+d.kind+' '+s.line);if(lead&&o.shots){const q=pages[shot%pages.length];await sleep(d.kind==='wave'||d.kind==='escape'?1500:700);if(d.at||d.from)await q.page.evaluate(()=>{const c=test.mission.cast()[0];if(c)g.p.a=Math.atan2(g.p.x-c.x,g.p.z-c.z)});await picture(d.kind,q)}}
    // A connection knows nothing of the ground: the first page tells it, so that it does not hang in the air there.
    if(lead&&bots.length){const l=await lead.page.evaluate(l=>g.p.room==='city'?l.map(([x,z,y])=>g.floor(x,z,y)):null,bots.map(q=>[q.at.x,q.at.z,(q.at.y||0)+.5]));l?.forEach((y,i)=>{if(Number.isFinite(y))bots[i].at.y=y})}
    // B2394: how high the first page sees the others over the ground: nobody may hang in the air.
    if(lead&&n>1&&Date.now()>high){high=Date.now()+6000;const l=await lead.page.evaluate(()=>g.p.room!=='city'?[]:test.w.others.filter(q=>q.room==='city'&&!q.ride&&!q.boat&&Math.hypot(q.x-g.p.x,q.z-g.p.z)<60).map(q=>[q.name,+(q.y-g.floor(q.x,q.z,q.y+.5)).toFixed(2)]));for(const [name,y] of l)heights.push([name,y,def.steps[v.step].id])}
    await sleep(120)
  }
  for(const id of new Set(heights.map(q=>q[2])))console.log('     over the ground in '+id+': '+[...new Set(heights.filter(q=>q[2]===id).map(q=>q[0]+' '+q[1]))].join(', '))
  await roll?.()
  say(result==='won','played to the end: '+(result||'no'))
  if(apart.length){const l=apart.map(q=>q[0]).sort((a,b)=>a-b);console.log(`     characters drawn on two pages, ${l.length} pairs: apart p50 ${l[l.length>>1].toFixed(2)} m, p95 ${l[Math.floor(l.length*.95)].toFixed(2)} m, most ${l.at(-1).toFixed(2)} m (asked ${Math.round(apart.map(q=>q[1]).sort((a,b)=>a-b)[apart.length>>1])} ms apart)`)}
  if(seenBy)console.log(`     inside something solid: ${[...stuck.values()].reduce((a,b)=>a+b,0)} of ${seenBy} looks`+[...stuck].map(([w,n])=>`\n       ${n} × ${w}`).join(''))
  await sleep(1300);for(const q of pages)await picture('tulemus',q)
  for(const [i,q] of pages.entries()){const s=await q.state();say(s.end?.done&&s.end.euros===paid(i),q.name+': '+JSON.stringify(s.end)+' · '+s.line)}
  for(const [i,q] of bots.entries())say(q.ends.length===1&&q.ends[0].euros===paid(i+pages.length),q.name+': '+JSON.stringify(q.ends))
  if(o.voices&&lead){
    await sleep(6500) // the last one may speak on
    const asks=new Set(def.steps.flatMap(s=>s.do.flatMap(d=>(d.asks||[]).map(a=>a.text)))) // the bot answers at once, and who answers cuts the question
    const [said,clips]=await lead.page.evaluate(()=>[window.saidAt,window.clipAt]),all=def.steps.flatMap(s=>s.do.flatMap(linesOf)),f=i=>'public/voice/'+i+'.ogg',l=[]
    for(const q of said.slice(1)){ // the first was on its way already
      const t=q.text&&all.filter(a=>q.text.endsWith(a.text)).sort((a,b)=>b.text.length-a.text.length)[0]?.text;if(!t)continue
      const id=voiceId(t),c=clips.find(c=>c.key.split(/[^\w]/).some(k=>k===id||k===id+'w')&&c.from>q.from-500&&c.from<q.to);if(!existsSync(f(id)))continue
      const key=c?.key===id+'w'?id+'w':id,ms=oggMs(readFileSync(f(key)));l.push({t,hers:key!==id,late:c?c.from-q.from:null,cut:c?ms-(c.to-c.from):null,after:c?c.to-q.to:null})
    }
    const no=l.filter(q=>q.late===null),cut=l.filter(q=>q.cut>350&&!asks.has(q.t)),late=l.filter(q=>q.late>700),keys=new Set(all.map(a=>voiceId(a.text)).flatMap(i=>[i,i+'w'])),talk=clips.filter(c=>keys.has(c.key)),both=talk.flatMap((a,i)=>talk.slice(i+1).filter(b=>Math.min(a.to,b.to)-Math.max(a.from,b.from)>150).map(b=>a.key+' + '+b.key))
    say(l.length>0&&!no.length&&!cut.length,l.length+' lines with a voice, '+(l.length-no.length)+' heard ('+l.filter(q=>q.hers).length+' by a woman who works for one), '+cut.length+' cut, '+late.length+' late; the voice ends at most '+Math.round(Math.max(0,...l.map(q=>q.after||0)))+' ms after the words')
    if(both.length||no.length||cut.length)for(const q of [...said.filter(q=>q.text).map(q=>[q.from,q.to,'words',q.text.slice(0,60)]),...clips.map(c=>[c.from,c.to,'  clip',c.key])].sort((a,b)=>a[0]-b[0]))console.log('       '+q.map((v,i)=>i<2?(v/1000).toFixed(1):v).join(' '))
    for(const q of [...no,...cut])console.log('       '+(q.late===null?'not heard':'cut by '+Math.round(q.cut)+' ms')+': '+q.t);say(!both.length,'nobody of the talk speaks at the same time'+(both.length?': '+both.join(', '):''))
  }
  for(const q of pages)console.log('     '+q.name+' lost health: '+((await q.page.evaluate(()=>window.lost)).join(' | ')||'none'));console.log('     earned: '+(await pages[0]?.page.evaluate(()=>window.earned.join(', '))))
  if(lead){say((await lead.state()).cash-first.cash===def.pay,'in the purse €'+((await lead.state()).cash-first.cash));await lead.page.evaluate(()=>test.party.show('brigaad'));await sleep(900);await lead.page.evaluate(()=>{const b=document.getElementById('brigaadApp');b.scrollTop=b.scrollHeight});await sleep(300);await picture('oskus',lead);const f=await lead.page.evaluate(()=>test.perks.factor('regen'));if(def.perk==='soup')say(f===1.15,'Salme supp works: ×'+f)}
}catch(e){console.log('BAD  '+e.stack);failed=true}
for(const q of bots)q.close()
await browser?.close()
if(errors.length)console.log('page errors:\n'+[...new Set(errors)].join('\n'))
console.log(failed||bad.length||errors.length?'VIGU '+(bad.length+errors.length+(failed?1:0)):'KORRAS');process.exit(failed||bad.length||errors.length?1:0)
