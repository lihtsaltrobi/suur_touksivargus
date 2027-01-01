// B2320: plays a trip on an island ferry with nothing but what a player has: buys the ticket at the booth or the machine, waits in the lane,
// goes on board when the lanes are let on, crosses and goes ashore. The server is one's own, started with DEBUG=1. Takes up to 15 minutes a
// trip, for the timetable is the clock's.
//   node dev/ferry-check.mjs --url http://127.0.0.1:8633 [--trip RH|RS|VK|MK] [--end 0|1] [--foot] [--pad] [--sail] [--shots dir]
//   --sail: rides the whole way over instead of K; --then koguva,angla: then those works of the island (island-work-rules.js) as well;
//   --ashore: begins over there, without the ferry; --near: some hundred metres from the first work;
//   --time 05:00: the page's clock, for the quiet roads of the early morning
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {along,dense} from './haul-pilot.mjs'
import {yards,inYard,quayPoint,laneAt,hours,footway} from '../public/ferry-harbour-rules.js'
import {smooth} from '../public/ways.js'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:3000'},trip:{type:'string',default:'RH'},end:{type:'string',default:'0'},foot:{type:'boolean'},pad:{type:'boolean'},sail:{type:'boolean'},trace:{type:'boolean'},then:{type:'string'},ashore:{type:'boolean'},near:{type:'boolean'},time:{type:'string',default:'14:00'},shots:{type:'string'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now();let bad=0
const say=(what,ok,more='')=>{if(!ok)bad++;console.log((ok?'ok   ':'VIGA ')+((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s  '+what+(more?'  · '+more:''))}
const y=yards.find(y=>y.line===o.trip&&y.berth.end===+o.end),over=yards.find(q=>q.line===o.trip&&q.berth.end!==+o.end),P=q=>[q.x,q.z]
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch()
try{
  const {page,errors}=await open(browser,o.url,{size:[1280,720],season:'summer',time:o.time,weather:'clear','no-freeze':true,hud:true,...o.pad&&{init:plug}},o.pad?'Puldi Peeter':'Praami Paul')
  page.setDefaultTimeout(8000)
  await page.evaluate(async()=>{window.g=await import('./game.js');const c=await import('./cutscene.js');setInterval(()=>{if(c.active())c.stop('s');g.stats.health=100;g.stats.money=Math.max(g.stats.money,40);g.p.input=g.net.now()},200)})
  const until=async(e,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await page.evaluate(e).catch(()=>false))return true;await sleep(80)}return false}
  const see=()=>page.evaluate(()=>{const f=test.ferries;return {x:g.p.x,z:g.p.z,y:g.p.y,a:g.p.a,speed:g.p.speed||0,ride:g.p.ride||'',ticket:f.ticket,aboard:f.aboard?.id||'',doing:f.aboard?.doing||'',line:g.G.objective||'',prompt:document.querySelector('#prompt')?.textContent||'',shut:test.ferryHarbours.shut,on:test.ferryHarbours.here?.state?.on,since:test.ferryHarbours.here?.state?.since}})
  let shot=0;const pic=async n=>{if(o.shots)await page.screenshot({path:o.shots+'/'+[o.trip,o.foot?'jala':'autoga',...o.pad?['puldiga']:[],String(++shot).padStart(2,'0'),n].join('-')+'.png'})}
  // The two hands: the keys, or a controller and nothing else.
  const down=new Set(),key=async(k,on)=>{if(on===down.has(k))return;on?down.add(k):down.delete(k);await page.keyboard[on?'down':'up'](k)};let n=0
  const pad=o.pad&&padHand(page)
  const h=pad?{async drive(gas,wheel){await pad.axes([-wheel,0]);await pad.set('RT',gas>0?1:0);await pad.set('LT',gas<0?1:0)},rest:()=>pad.rest(),use:()=>pad.press('X',90,200),async walk(a,on){await page.evaluate(a=>{g.p.a=a},a);await pad.axes([0,on?-1:0])}}
    :{async drive(gas,wheel){n=(n+1)%6;const w=Math.abs(wheel)>.06&&n/6<Math.abs(wheel)*1.3?Math.sign(wheel):0;await key('KeyW',gas>0);await key('KeyS',gas<0);await key('KeyA',w>0);await key('KeyD',w<0)},
      async rest(){for(const k of [...down])await key(k,false)},use:()=>page.keyboard.press('KeyE',{delay:60}),async walk(a,on){await page.evaluate(a=>{g.p.a=a},a);await key('KeyW',on)}}
  const go=async(x,z,a)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await sleep(300);await until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,90000);await sleep(2000);await page.evaluate(a=>{g.p.a=a},a)}
  // Along points of [x, z] at the wheel or on foot, until the end or until `stop` (of see()). Gives '' or why it did not get there.
  async function drive(points,{top=7,ms=60000,stop=()=>false,patient=false}={}){
    const line=dense(points),s={};let still=0
    for(const t=Date.now();Date.now()-t<ms;){
      const p=await see();if(stop(p)){await h.rest();return ''}
      const d=along(line,p,s,{top,ahead:4});if(d.left<1.4&&Math.hypot(p.x-line.at(-1)[0],p.z-line.at(-1)[1])<3){await h.rest();for(let i=0,v;i<60&&Math.abs(v=(await see()).speed)>.3;i++){await h.drive(v>0?-1:1,0);await sleep(35)}await h.rest();return ''}
      still=Math.abs(p.speed)<.15?still+1:0;if(still>40&&patient){await h.rest();await sleep(2500);still=0;continue} // behind a car that has not gone yet
      if(still>70){await h.rest();return 'stands at '+p.x.toFixed(1)+','+p.z.toFixed(1)}
      await h.drive(d.gas,d.wheel);await sleep(45)
    }
    await h.rest();return 'time'
  }
  async function walk(points,{near=1,ms=60000,stop=()=>false}={}){
    let still=0,was=null,aside=0
    for(const [x,z] of points)for(const t=Date.now();;){
      // Against something for a while, such as the nose of a waiting car: a few steps aside, as anybody would.
      if(still>8){still=0;await h.walk(Math.atan2(was.x-x,was.z-z)+(aside++%4<2?1:-1)*1.3,true);await sleep(900)}
      const p=await see(),d=Math.hypot(x-p.x,z-p.z);if(stop(p)){await h.walk(p.a,false);return ''}if(d<near)break
      still=was&&Math.hypot(p.x-was.x,p.z-was.z)<.03?still+1:0;was=p;if(still>25||Date.now()-t>ms){await h.walk(p.a,false);return 'stands at '+p.x.toFixed(1)+','+p.z.toFixed(1)}
      await h.walk(Math.atan2(p.x-x,p.z-z),true);await sleep(60)
    }
    await h.walk((await see()).a,false);return ''
  }
  // B2387: the ramp's bar goes by the clock for everybody: up from when those on board drive off till the ramp goes up.
  // Where the others on foot wait: beside the way, or who drives off stops for one standing in it.
  const wait=footway(y)[2]
  const barUp=()=>page.evaluate(([a,b])=>{const s=test.ferryHarbours.here?.state;return !!s?.ferry&&s.since>a-3&&s.since<b},[hours(y.q).off,hours(y.q).shut])
  // The green path along the way to the ramp, as it is painted (ferry-harbour.js).
  const way=smooth(y.lead),beside=way.map(([x,z],j)=>{const [a,b]=way[Math.max(0,j-1)],[c,d]=way[Math.min(way.length-1,j+1)],k=Math.hypot(c-a,d-b)||1;return [x-(d-b)/k*3.1*y.side,z+(c-a)/k*3.1*y.side]}).filter(([x,z],j)=>j%4===0&&Math.hypot(x-y.tip[0],z-y.tip[1])>6).slice(0,-2)
  const move=o.foot?walk:drive
  trip:{
  if(o.ashore||o.near){let l=over.off.slice(-2);if(o.near){const {way}=await import('./road-way.mjs'),{byId}=await import('../public/island-work-rules.js'),q=byId[o.then.split(',')[0]].at;l=null;for(let k=0;k<16&&!l;k++){const r=await way({x:q.x+Math.cos(k*2.4)*(160+k*12),z:q.z+Math.sin(k*2.4)*(160+k*12)},q,900);if(r?.length>3){let i=r.length-1,m=0;while(i>1&&m<220)m+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[--i][1]);l=r.slice(i-1,i+1)}}if(!l)throw Error('no road near '+o.then)}const [x,z]=l.at(-1),[u,v]=l.at(-2),a=Math.atan2(u-x,v-z);await go(x,z,a);await page.evaluate(([x,z,a])=>test.breakables.enter('Car',x,z,a,'praam'+Date.now()%1e5),[x,z,a]);await sleep(1500);break trip}
  // ---- To the harbour.
  const start=inYard(y,y.end+(o.foot?3:12),o.foot?y.side*(y.wide-1):y.gates.at(-1)*.6)
  await go(start.x,start.z,y.a);if(!o.foot){await page.evaluate(([x,z,a])=>test.breakables.enter('Car',x,z,a,'praam'+Date.now()%1e5),[start.x,start.z,y.a]);await sleep(1500)}
  say('the harbour stands',await until(`test.ferryHarbours.here?.state`,30000));let p=await see();say('at the harbour the line says to buy a ticket',/Osta pilet/.test(p.line),p.line);await pic('sadam')
  // ---- Without a ticket the bar holds one.
  const gate=y.gates.at(-1)
  if(!o.foot){await drive([P(inYard(y,y.end+6,gate)),P(inYard(y,y.arm+2,gate)),P(inYard(y,y.arm-6,gate))],{ms:14000,top:4});p=await see()
    const s=-((p.x-y.at[0])*y.f[0]+(p.z-y.at[1])*y.f[1]);say('no ticket: the bar at the booth stays down',s>y.arm-.5,s.toFixed(1)+' m, the bar at '+y.arm.toFixed(1));await pic('tokkepuu')
    // Back to the window, as anybody would.
    for(let i=0;i<120&&!/Osta pilet/.test((await see()).prompt);i++){await h.drive(-1,0);await sleep(50)}await h.rest();await sleep(500)}
  else{const m=y.machines[1],k=quayPoint(y,18,0),sea=async()=>{const p=await see();return -((p.x-y.berth.x)*y.berth.d[0]+(p.z-y.berth.z)*y.berth.d[1])}
    await go(k.x,k.z,y.berth.a);const was=await barUp();await walk([P(quayPoint(y,14,0)),P(quayPoint(y,5,0))],{ms:6000});let u=await sea(),up=await barUp()
    if(up&&!was){await walk([P(quayPoint(y,5,0))],{ms:6000});u=await sea()} // it rose while one stood at it
    say('the bar at the ramp holds one while it is down, and lets one by while it is up',up?u<10:u>10,u.toFixed(1)+' m, '+(up?'up':'down'));await sleep(1200);await pic('piletita');await go(start.x,start.z,y.a);await sleep(500)
    const f=[-Math.sin(m.a),-Math.cos(m.a)];say('to the ticket machine',!(await walk([[m.x+f[0]*1.3,m.z+f[1]*1.3]],{near:.7})))}
  p=await see();say('the prompt sells a ticket',/Osta pilet/.test(p.prompt),p.prompt);await pic('kassa');await h.use();await sleep(600);p=await see()
  say('the ticket is bought',p.ticket?.paid===(o.foot?3:10),JSON.stringify(p.ticket));say('the line says where to go',/raja|pealeminek|pealesõit|laevale/i.test(p.line),p.line);await pic('pilet')
  // ---- To the lane, or by the green path to the quay.
  const w=o.foot?0:laneAt(y,p.ticket.lane)
  const why=o.foot?await walk([[y.arm-3,y.side*(y.wide+1.1)],[y.long,y.side*(y.half+.4)],[3,y.side*(y.half+.4)]].map(([s,w])=>P(inYard(y,s,w))).concat(beside,[wait]),{near:1.4}):await drive([P(inYard(y,y.booth,gate)),P(inYard(y,y.arm-1,gate)),P(inYard(y,y.long-4,w)),P(inYard(y,3,w))],{top:6})
  p=await see();say(o.foot?'by the green path to the quay':'into the lane',!why,why||p.line);await pic('ootab')
  if(!o.foot)say('the line says when it starts',/pealesõit algab|sõida laevale/i.test(p.line),p.line)
  else if(!p.on){const q=quayPoint(y,8,0);await walk([P(quayPoint(y,15,y.foot*3.4)),P(q)],{ms:9000});p=await see();const u=-((p.x-y.berth.x)*y.berth.d[0]+(p.z-y.berth.z)*y.berth.d[1]);const up=await barUp();say('before it starts the bar at the ramp holds one while it is down',up||u>10,u.toFixed(1)+' m, '+(up?'up':'down'));await walk([wait],{ms:20000})}
  // ---- Until they are let on, and on board. Not on one that is about to go.
  const h2=hours(y.q);say('they are let on',await until(`(()=>{const s=test.ferryHarbours.here?.state;return s?.on&&s.since>${o.foot?h2.open:h2.mine}&&s.since<${h2.shut-28}&&/laevale/.test(g.G.objective||'')})()`,(y.q.headway+90)*1000),(await see()).line);await pic('peale')
  const L=y.q.length,onto=o.foot?[...footway(y).slice(0,2).reverse(),P(quayPoint(y,-5,0)),P(quayPoint(y,-L*.3,0))]:[P(inYard(y,1,w)),...y.out,y.tip,P(quayPoint(y,-3,0)),P(quayPoint(y,-L*.45,0))]
  const failed=await move(onto,{top:5,ms:150000,patient:true});p=await see();if(failed)console.log('     near:',await page.evaluate(()=>JSON.stringify((test.ferryHarbours.cars||[]).map(c=>({x:+(c.x??c.g?.position.x).toFixed(1),z:+(c.z??c.g?.position.z).toFixed(1),w:c.waits||c.why||''})).filter(c=>Math.hypot(c.x-g.p.x,c.z-g.p.z)<25)).slice(0,600)).catch(e=>e.message));say('on board',!failed&&!!p.aboard,failed||p.aboard+' '+p.line);await pic('pardal')
  // What becomes of the car while the ferry fills up: every change of a few metres, told.
  if(o.trace)await page.evaluate(()=>{window.trail=[];let q=null;const h=setInterval(()=>{const f=test.ferries,n={t:Math.round(g.G.elapsed),x:g.p.x,y:g.p.y,z:g.p.z,ride:g.p.ride||'',on:f.aboard?.id||'',doing:f.aboard?.doing||'',hp:g.stats.health,room:g.p.room,rescue:!!g.G.rescue,toast:document.querySelector('#toast')?.innerText||''}
    if(!q||Math.hypot(n.x-q.x,n.z-q.z)>3||Math.abs(n.y-q.y)>1||n.ride!==q.ride||n.on!==q.on||n.doing!==q.doing||n.toast!==q.toast||n.hp!==q.hp||n.rescue!==q.rescue){q=n;trail.push(JSON.stringify({...n,x:+n.x.toFixed(1),y:+n.y.toFixed(1),z:+n.z.toFixed(1),hp:Math.round(n.hp)}));if(trail.length>400)clearInterval(h)}},250)})
  say('the ferry sails with one on it',await until(`test.ferries.aboard?.doing==='merel'`,(y.q.dock)*1000));await sleep(2500);p=await see();say('the ticket is used up, no second fare',!p.ticket&&/kohal/.test(p.line),p.line);await pic('merel')
  if(o.sail){
    await sleep(180000);await pic('avamerel');p=await see();say('still on it out at sea',p.doing==='merel'&&Math.hypot(p.x-y.berth.x,p.z-y.berth.z)>800,p.line)
    say('it comes in over there',await until(`test.ferries.aboard?.doing==='kai'`,y.q.sail*1000));await sleep(14000);await pic('kohal')
    const back=o.foot?await walk([P(quayPoint(over,-5,0)),P(quayPoint(over,4,0)),P(quayPoint(over,16,0))]):await drive([P(quayPoint(over,-L*.4,0)),P(quayPoint(over,-5,0)),over.tip,...over.off],{top:6,ms:240000,patient:true});say('ashore over the ramp',!back,back)
  }else{
    if(pad)await pad.press('down',120,200);else await page.keyboard.press('KeyK',{delay:60})
    if(!(await until(`Math.hypot(g.p.x-(${over.berth.x}),g.p.z-(${over.berth.z}))<90`,4000))&&pad)await pad.wheel(/kiirkeri|edasi/i).catch(e=>say('the wheel',false,e.message))
    say('the skip puts one ashore over there',await until(`Math.hypot(g.p.x-(${over.berth.x}),g.p.z-(${over.berth.z}))<90`,60000));await sleep(6000)
  }
  p=await see();await pic('maal');say('on dry land, free to go',Math.hypot(p.x-over.berth.x,p.z-over.berth.z)<220&&!p.aboard&&p.y>-14.5,p.x.toFixed(0)+','+p.z.toFixed(0)+' '+p.line)
  await until(`debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false`,60000) // not before the loading screen of the other harbour is gone
  if(!o.sail&&!o.foot){let i=0;over.off.forEach((q,k)=>{const d=q=>Math.hypot(q[0]-p.x,q[1]-p.z);if(d(q)<d(over.off[i]))i=k});const c=await drive(over.off.slice(Math.min(i+1,over.off.length-1)),{top:6,ms:60000});say('and drives away',!c,c)}
  }
  if(o.then){const {play}=await import('./island-play.mjs');const c={page,h,see,until,say,pic,pad};for(const id of o.then.split(','))await play(c,id)}
  if(o.trace)console.log((await page.evaluate(()=>trail.slice(0,60))).join('\n'))
  say('no errors of the page',!errors.length,errors.slice(0,3).join(' | ').slice(0,300))
}catch(e){bad++;console.log('VIGA '+e.stack)}finally{await browser.close()}
console.log(bad?bad+' viga':'kõik korras');process.exit(bad?1:0)
