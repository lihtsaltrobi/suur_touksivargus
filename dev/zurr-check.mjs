// B1781: plays „Udune foto“ (public/zurr.js) from the bus stop to the departure on your DEBUG=1 server: the walking, the driving, E
// and the answers are key presses and clicks; only the turning of the head is done for the mouse, and the
// car is kept whole (this driver is no better than the traffic). Says how many times it had to be
// helped past something in its way. Some eight minutes.
//   node dev/zurr-check.mjs http://127.0.0.1:8810 [folder for the pictures] [--from 0..6] [--to 0..6] [--stays] [--fails] [--phone] [--time 13:00]
// --jump: leaves out most of the long road. --fails: also lets every part that can go wrong go wrong once. --phone: a phone's screen, E and the answers are tapped.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'

const {values:o,positionals:[url,dir='.debug/shots/zurr']}=parseArgs({allowPositionals:true,options:{jump:{type:'boolean'},from:{type:'string',default:'0'},to:{type:'string',default:'6'},stays:{type:'boolean'},fails:{type:'boolean'},phone:{type:'boolean'},time:{type:'string',default:'13:00'},season:{type:'string',default:'summer'}}})
if(!url)throw Error('node dev/zurr-check.mjs http://127.0.0.1:PORT [folder]')
mkdirSync(dir,{recursive:true})
const t0=Date.now(),wait=ms=>new Promise(r=>setTimeout(r,ms)),from=+o.from,to=+o.to;let helped=0
const {browser}=await launch(),wrap={newPage:async a=>(await browser.newContext(o.phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
const {page,errors}=await open(wrap,url,{size:o.phone?[844,390]:[1100,680],season:o.season,time:o.time,weather:'clear',renderer:'webgl',hud:true,'no-freeze':true},'zurr')
const shot=name=>page.screenshot({path:join(dir,name+'.jpg'),type:'jpeg',quality:90})
const stop=async e=>{console.error('STOPPED:',e.message);await shot('stopped').catch(()=>{});await browser.close();process.exit(1)}
process.on('uncaughtException',stop);process.on('unhandledRejection',stop)
const ok=(name,good=true,note='')=>{console.log(((Date.now()-t0)/1000).toFixed(1).padStart(6)+'s',good?'ok  ':'FAIL',name,note);if(!good)throw Error(name+' '+note)}
await page.evaluate(async()=>{
  const g=window.g=await import('./game.js'),f=await import('./facing.js'),{ask}=await import('./question.js');window.asking=(await import('./question.js')).asking
  setInterval(()=>{if(window.__cut?.active())window.__cut.stop('people');g.p.input=g.net.now();if(g.stats.health<100)g.stats.health=100;if(!window.crash&&g.p.wear)g.p.wear=0},60)
  // The legs and the wheel: keys as the browser sends them, chosen here so that they are in time.
  const down=new Set(),key=(code,on)=>{if(!on&&!down.has(code))return;on?down.add(code):down.delete(code);document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code.slice(-1).toLowerCase(),bubbles:true}))}
  window.job=null;window.helped=0
  const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),free=()=>{for(const c of [...down])key(c,false)}
  window.goTo=(x,z,near,run)=>{window.job={x,z,near,run,since:performance.now(),was:null}}
  window.driveTo=(x,z,near,fast=14)=>{const r=g.w.trip.way(g.p,{x,z});window.job={drive:true,x,z,near,fast,path:r?.points?[...r.points,[x,z]]:null,i:0,since:performance.now(),was:null}}
  setInterval(()=>{
    const j=window.job,p=g.p;if(!j||window.paused){free();return}
    const now=performance.now(),d=Math.hypot(j.x-p.x,j.z-p.z)
    if(j.drive&&(j.end||d<j.near)){j.end=true;const v=p.speed||0;key('KeyW',false);key('KeyS',v>.6);if(v<=.6){window.job=null;free()}return}
    if(d<j.near){window.job=null;free();j.done=true;return}
    if(!j.was||Math.hypot(j.was.x-p.x,j.was.z-p.z)>.8)j.was={x:p.x,z:p.z,t:now}
    if(g.ui.modal){free();j.was.t=now;return}
    let aim=[j.x,j.z]
    if(j.drive){
      if(!j.path){const r=g.w.trip.way(p,j);if(r?.points)Object.assign(j,{path:[...r.points,[j.x,j.z]],i:0});else g.w.trip.load?.();free();return}
      const ahead=7+Math.abs(p.speed||0)*.55;while(j.i<j.path.length-1&&Math.hypot(j.path[j.i][0]-p.x,j.path[j.i][1]-p.z)<ahead)j.i++
      // Long stretches have few points: the place on the line a little ahead.
      const a=j.path[Math.max(0,j.i-1)],b=j.path[j.i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,s=Math.min(l,Math.max(0,((p.x-a[0])*(b[0]-a[0])+(p.z-a[1])*(b[1]-a[1]))/l)+ahead);aim=[a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l]
      const off=turn(p.a,f.headingOf(aim[0]-p.x,aim[1]-p.z)),v=Math.abs(p.speed||0),want=Math.min(j.fast,Math.abs(off)>.5?5:Math.abs(off)>.22?9:99,2.5+Math.max(0,d-j.near)*.5)
      key('KeyA',off>.05);key('KeyD',off<-.05);key('KeyW',v<want);key('KeyS',v>want+2.5)
    }else{p.a+=turn(p.a,f.headingOf(aim[0]-p.x,aim[1]-p.z))*.35;key('KeyW',true);key('ShiftLeft',!!j.run&&d>5)}
    if(now-j.was.t>(j.drive?3500:2500)){window.helped++;const l=Math.hypot(aim[0]-p.x,aim[1]-p.z)||1,k=Math.min(l,j.drive?9:3);p.x+=(aim[0]-p.x)/l*k;p.z+=(aim[1]-p.z)/l*k;p.speed=0;if(j.drive)p.a=f.headingOf(aim[0]-p.x,aim[1]-p.z)||p.a;j.was.t=now}
  },40)
  window.look=(x,z)=>{g.p.a=f.headingOf(x-g.p.x,z-g.p.z)}
  window.see=()=>{const r=test.zurr.run,q=g.p;return {x:q.x,z:q.z,ride:q.ride,speed:q.speed,wear:q.wear||0,part:test.zurr.state.part,phase:r.phase,seat:r.seat||0,label:g.G.action?.label||'',modal:!!g.ui.modal,room:q.room,busy:!!window.job,line:test.zurr.line(),watch:r.watch,jars:r.jars,at:r.at,fail:r.fail,load:r.load,have:[...test.zurr.state.have],heat:r.siege?.heat,talks:r.chase?.c.talks}}
})
const see=()=>page.evaluate(()=>see())
let told=Date.now();
const until=async(what,test,seconds=20,each)=>{const end=Date.now()+seconds*1000;told=Date.now();for(;;){const s=await see();if(errors.length)throw Error('page error: '+errors[0]);if(test(s))return s;if(Date.now()-told>20000){told=Date.now();console.log('       …',what,'at',Math.round(s.x)+','+Math.round(s.z),'speed',(s.speed||0).toFixed(1),s.line,await page.evaluate(()=>JSON.stringify({path:window.job?.path?.length,i:window.job?.i,helped:window.helped})))}if(Date.now()>end)throw Error('never: '+what+' · '+JSON.stringify(s));await each?.(s);await wait(60)}}
const E=async re=>{await until('E '+re,s=>re.test(s.label)&&!s.modal,12);if(o.phone){const b=page.locator('button.act');if(await b.isVisible()){await b.tap();return}}await page.keyboard.press('KeyE',{delay:40})}
// Answers until nobody asks any more: pick says which answer of a node, by default the first.
const heard=new Set()
async function talk(pick={},{on}={}){
  await until('a question',s=>s.modal,8);let last='',same=0
  for(let i=0;i<60;i++){
    const s=await see();if(!s.modal){await wait(260);if(!(await see()).modal)return;continue}
    const n=s.at;heard.add(n);if(on?.[n]&&last!==n)await on[n]()
    const b=page.locator('#choose button').nth(pick[n]??0);if(last===n&&++same>12)throw Error('stuck at '+n);if(last!==n)same=0;last=n
    await wait(300);try{await (o.phone?b.tap({timeout:1500}):b.click({timeout:1500}))}catch{}
    await wait(160)
  }
}
const walk=async(x,z,near=1.6,run=false,seconds=70)=>{await page.evaluate(a=>goTo(...a),[x,z,near,run]);return until('there '+x+','+z,s=>!s.busy,seconds)}
const drive=async(x,z,near=14,fast=14,seconds=420,each)=>{await page.evaluate(a=>driveTo(...a),[x,z,near,fast]);return until('driven to '+x+','+z,s=>!s.busy||s.fail,seconds,each)}
const P=await page.evaluate(async()=>JSON.parse(JSON.stringify(await import('./zurr-place.js'))))
const stand=async(x,z)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>g.town.current(g.p.x,g.p.z)?.built&&!test.loading.active,null,{timeout:90000});await wait(1200)}
const board=async()=>{const c=await page.evaluate(()=>{const v=g.G.rides.filter(v=>v.id.startsWith('zurr-')&&!(v.wear>=3)).sort((a,b)=>Math.hypot(a.x-g.p.x,a.z-g.p.z)-Math.hypot(b.x-g.p.x,b.z-g.p.z))[0];return v&&{x:v.x,z:v.z,a:v.a}});ok('a car stands by the road',!!c);await walk(c.x-Math.cos(c.a)*2.1,c.z+Math.sin(c.a)*2.1,.8);await E(/^Sõida/);await until('in the car',s=>!!s.ride,6);await until('Zurr has a seat',s=>s.seat>0,8)}
// --jump: the car and who is in it, set down further along the way.
const hop=async(x,z,a)=>{await page.evaluate(([x,z,a])=>{Object.assign(g.p,{x,z,a,speed:0});const c=test.zurr.run.chase;if(c){c.trail.push({x,z,s:c.trail.at(-1).s+4});c.c.s=c.trail.at(-1).s;c.c.hold=9}},[x,z,a]);await page.waitForFunction(()=>g.town.current(g.p.x,g.p.z)?.built&&!test.loading.active,null,{timeout:90000});await wait(1500)}
const passed=async(n,seconds=12)=>{await until('part '+(n+1)+' done',s=>s.part===n+1,seconds);ok('part '+(n+1)+' done and saved',await page.evaluate(n=>JSON.parse(JSON.stringify(test.zurr.state)).part===n+1,n))}

const play=[
  async()=>{
    await stand(P.ulo.x+3,P.ulo.z-3);await wait(800);await shot('1a-stop');await walk(P.ulo.x+.4,P.ulo.z-1.7,.6);await E(/Räägi · Ülo/)
    await talk({ulo1:1},{on:{ulo3:()=>shot('1b-photo')}});ok('looking for the place')
    await walk(P.photo.x+30,P.photo.z-20,3);await wait(400);await shot('1c-blurred');await page.evaluate(([x,z])=>goTo(x,z,1,false),[P.photo.x,P.photo.z]);await until('found',s=>s.phase==='found',40);await page.evaluate(()=>{window.job=null})
    await talk({ulo5:0});await passed(0)
  },
  async()=>{
    await stand(P.hilve.x-9,P.hilve.z);await walk(P.hilve.x-1.7,P.hilve.z,.5);await E(/Räägi · Hilve/);await talk({hilve2:1});await wait(600);await shot('2a-field')
    await walk(P.ring.x-P.ring.r,P.ring.z,1.2);await wait(500);await shot('2b-ring')
    for(let i=1;i<=13;i++){const a=-Math.PI/2+i*Math.PI/6;await walk(P.ring.x+Math.sin(a)*P.ring.r,P.ring.z+Math.cos(a)*P.ring.r,1.3,false,12);if((await see()).phase==='walked')break}
    await until('the round is done',s=>s.phase==='walked',3);ok('walked the ring');await walk(P.ring.x+.5,P.ring.z+.4,.5);await E(/Räägi · Kalju/);await talk({kalju2:1,kalju5:2},{on:{kalju5:()=>shot('2c-kalju')}});await passed(1)
  },
  async()=>{
    await stand(P.door.x+6,P.door.z-1);await walk(P.door.x+1.9,P.door.z-.6,.5);await shot('3a-door');await E(/Räägi · Ülo/);await talk({uloDay:1,uloNight:1});await until('inside',s=>s.room==='zurri-silo',8);await wait(900);await shot('3b-dark')
    const S=await page.evaluate(async()=>{const R=await import('./zurr-rules.js');return {jars:R.jars,nooks:R.nooks}})
    const aim=(x,y,z)=>page.evaluate(([x,y,z])=>{const p=g.p;look(x,z);g.G.pitch=.126+Math.tan(-Math.atan2(y-1.62,Math.hypot(x-p.x,z-p.z))-.029)},[x,y,z])
    await walk(0,0,.4,false,8).catch(()=>{});await page.evaluate(()=>{window.job=null})
    for(const [i,j] of S.jars.entries()){const end=Date.now()+4000;while(Date.now()<end&&!(await page.evaluate(i=>test.zurr.silo.h.seen.includes(i),i))){await aim(j.x,j.y,j.z);await wait(80)}if(i===2)await shot('3c-jar')}
    ok('all jars read',await page.evaluate(()=>test.zurr.silo.h.out))
    const nook=()=>page.evaluate(()=>test.zurr.silo.h.nook);let n=S.nooks[await nook()]
    for(let i=0;i<14;i++){await aim(n.x,1,n.z);await wait(45)}await shot('3d-zurr');await wait(900);ok('lit in the eyes he moves',await nook()!==S.nooks.indexOf(n));n=S.nooks[await nook()]
    await page.evaluate(([x,z])=>goTo(x,z,2.2,false),[n.x,n.z]);await wait(1500);await page.evaluate(()=>{window.job=null});await aim(n.x,0,n.z);await page.evaluate(()=>{g.G.pitch=.9});await wait(300);await E(/Räägi/)
    await talk({zurr1:1},{on:{zurr2:async()=>{await aim(n.x,.7,n.z);await wait(200);await shot('3e-talk')}}});await until('out again',s=>s.room==='city',8);await passed(2)
  },
  async()=>{
    await stand(P.yard.x-1,P.yard.z+9);await walk(P.yard.x-1,P.yard.z+3,.7);await shot('4a-hilve');await E(/Räägi · Hilve/);await talk({hilve6:1});await wait(500);await page.evaluate(()=>{const z=test.zurr.zurr.g.position;look(z.x,z.z)});await wait(600);await shot('4b-dressed')
    await board();await shot('4c-seat')
    if(o.fails){
      await page.evaluate(()=>{window.crash=true;g.p.wear=3});await until('a wreck',s=>s.at==='wreck'&&s.modal,8);await talk();await page.keyboard.press('KeyE',{delay:40});await until('out of the wreck',s=>!s.ride,8);await page.evaluate(()=>{window.crash=false});await wait(1500);await board();ok('another car, the part goes on',(await see()).phase==='drive')
      if(o.jump)await hop(4110,47645,-.52)
      await page.evaluate(()=>{test.zurr.run.watch=150});await until('noticed',s=>s.modal,6);ok('all eyes: he says so',(await see()).fail==='crowd');await talk();const s=await until('again',s=>!s.fail,5);ok('the same part again',s.part===3&&s.watch===0);await walkOrDriveBack()}
    if(o.jump){await hop(4110,47645,-.52)}let mid=false,far=false;await drive(P.table.x+7,P.table.z,9,14,420,async s=>{const d=Math.hypot(s.x-P.table.x,s.z-P.table.z);if(!far&&d<1500){far=true;await shot('4d-road')}if(!mid&&d<330){mid=true;await shot('4e-town')}});await page.evaluate(()=>{window.job=null});await until('stopped',s=>Math.abs(s.speed||0)<1.5,8)
    ok('at the pickles',true,'watched '+Math.round((await see()).watch)+'%');await E(/Räägi · Aino/);await talk({aino1:1},{on:{aino1:()=>shot('4f-aino')}});ok('three jars',(await see()).jars)
    await drive(P.kerb.x,P.kerb.z,6,12);await until('stopped',s=>Math.abs(s.speed||0)<1.2,8);await page.keyboard.press('KeyE',{delay:40});await until('out',s=>!s.ride,6);await walk(P.cellar.x+1.2,P.cellar.z-4,.8);await shot('4g-cellar');await E(/Räägi · Hilve/);await talk();await passed(3)
  },
  async()=>{
    await stand(P.kerb.x-14,P.kerb.z+4);await wait(1500);await shot('5a-post');await walk(P.cellar.x-1.6,P.cellar.z-4.4,.7);await E(/Räägi · Zurr/);await talk({kask1:1},{on:{kask1:()=>shot('5b-kask')}});ok('the flight begins',(await see()).phase==='flee')
    await board();await wait(500)
    // They are let to come up once, for the question; then off.
    await page.evaluate(()=>{const c=test.zurr.run.chase;c.c.hold=0});await page.evaluate(a=>driveTo(...a),[P.kerb.x+90,P.kerb.z-30,12,8]);await until('caught up with',s=>s.talks===1&&s.modal,60);await page.evaluate(()=>{window.job=null});await wait(400);await shot('5c-form');await talk({stopA:2});ok('one question answered')
    if(o.fails){await until('second',s=>s.talks===2,70);await talk({stopB:1});await until('third',s=>s.fail==='stopC',80);await talk();const s=await until('again',s=>!s.fail,5);ok('three talks: the part again, no other',s.part===4&&s.phase==='flee');await walkOrDriveBack()}
    if(o.jump){await hop(3300,45864,-1.86)}let once=false;for(let go=0;go<4;go++){await drive(P.yard.x+8,P.yard.z,26,17,420,async s=>{if(s.modal){await talk();return}if(!once&&s.z<47000){once=true;await page.evaluate(()=>{window.paused=false});await shot('5d-chase')}});const s=await until('safe or stopped',s=>s.modal||s.phase==='safe',30);if(!s.modal)break;console.log('       … stopped by the officials, talks',s.talks);await talk();await until('again',s=>!s.fail,8);await walkOrDriveBack()}await until('safe',s=>s.phase==='safe',30);await page.evaluate(()=>{window.job=null});await until('stopped',s=>Math.abs(s.speed||0)<1.2,8)
    await page.keyboard.press('KeyE',{delay:40});await until('out',s=>!s.ride,6);await walk(P.yard.x+3.4,P.yard.z-4.8,.9);await E(/Räägi · Kalju/);await talk({},{on:{kalju8:()=>shot('5e-kalju')}});await passed(4)
  },
  async()=>{
    await stand(P.ship.x+2,P.ship.z-9);await walk(P.ship.x+1.5,P.ship.z-3.6,.6);await shot('6a-ship');await E(/Räägi · Zurr/);await talk()
    const bring=async(id,name)=>{await until('carrying',s=>s.load?.id===id,8);await wait(700);await shot('6-'+id);if(o.fails&&id==='cooler'){await page.evaluate(()=>goTo(g.p.x-30,g.p.z-6,2,true));await until('it falls when one runs',s=>s.load&&!s.load.held,8);await page.evaluate(()=>{window.job=null});ok('dropped at a run');await E(/Võta uuesti/);await until('up again',s=>s.load?.held,4)}await walk(P.ship.x+(id==='dish'?.6:1.6),P.ship.z-2.7,.8);await E(/Paigalda/);await until(name+' fitted',s=>s.have.includes(id)||s.part>5,4);ok(name+' fitted')}
    await walk(P.cooler.x+1.5,P.cooler.z-2.6,.6);await E(/Räägi · Kalju/);await talk({kalju9:1});await bring('cooler','the cooler')
    const bench=await page.evaluate(()=>{const q=test.zurr.P,a=q.house.a;return {x:q.house.x+1.3*Math.cos(a)-6.4*Math.sin(a),z:q.house.z-1.3*Math.sin(a)-6.4*Math.cos(a)}});await walk(bench.x,bench.z,.6);await E(/Räägi · Ülo/);await talk()
    const front=await page.evaluate(()=>{const q=test.zurr.P.bench,a=q.a;return {x:q.x-1.5*Math.sin(a),z:q.z-1.5*Math.cos(a)}});await walk(front.x,front.z,.35)
    for(const id of ['lid','wok']){await page.evaluate(id=>{const q=test.zurr.here.tries?.find(t=>t.id===id)?.g.position||test.zurr.P.bench;look(q.x,q.z)},id);await wait(700);for(let i=0;i<12&&!(await page.evaluate(id=>test.laid.open?.on===id,id));i++){await page.evaluate(id=>{const q=test.zurr.here.tries.find(t=>t.id===id).g.position;look(q.x,q.z)},id);await wait(250)}if(id==='lid')await shot('6b-bench');await E(id==='lid'?/Potikaas/:/Vokk/);await wait(500)}
    await talk();await bring('dish','the dish')
    await walk(P.stove.x-1.4,P.stove.z-3.2,.7);await E(/Räägi · Hilve/);await talk();for(let i=1;i<=3;i++){await E(new RegExp('leili · '+i));await wait(300);if(i===2)await shot('6c-steam')}await bring('stove','the stove');await passed(5)
  },
  async()=>{
    await stand(P.ship.x+2,P.ship.z-9)
    const guard=async()=>{await walk(P.ship.x+.8,P.ship.z-3.4,.6);await E(/Räägi · Zurr/);await talk();ok('the ship is being defended',(await see()).phase==='defend')}
    await guard()
    if(o.fails){await until('three forms',s=>s.fail==='noor2',110);await shot('7-forms');await talk();const s=await until('again',s=>!s.fail,5);ok('the part begins again, no other',s.part===6&&s.phase==='start');await guard()}
    let pics=0;await until('steam',s=>s.phase==='steam',140,async s=>{
      const q=await page.evaluate(()=>{const d=test.zurr.run.siege;if(!d)return null;const m=d.men.filter(m=>m.does==='come').map(m=>({x:m.x,z:m.z,d:Math.hypot(m.x-test.zurr.P.ship.x,m.z-test.zurr.P.ship.z)})).sort((a,b)=>a.d-b.d)[0];return {m,fuel:d.fuel}})
      if(!q)return
      if(/vorm|Kuupäev|tempel|kirjutate/i.test(s.label)){if(pics<2)await shot('7a-turned'+pics++);await page.keyboard.press('KeyE',{delay:30});return}
      const wood=q.fuel<9&&(!q.m||q.m.d>12);if(wood&&/Pane ahju/.test(s.label)){await page.keyboard.press('KeyE',{delay:30});return}
      const t=wood?P.wood:q.m||P.ship;await page.evaluate(([x,z])=>goTo(x,z,1.5,true),[t.x,t.z]);await wait(120)
    });await page.evaluate(()=>{window.job=null});ok('steam');await wait(500);await shot('7b-steam')
    if(!(await see()).modal){await walk(P.ship.x+.8,P.ship.z-3.6,.8);await E(/Räägi · Zurr/)}
    await talk({ulo13:o.stays?1:0},{on:{ulo13:()=>shot('7c-choice')}});await page.evaluate(()=>{const q=test.zurr.P.ship;goTo(q.x+5,q.z-13,1,false)});await wait(5200);await page.evaluate(()=>{const q=test.zurr.P.ship;window.job=null;look(q.x,q.z);g.G.pitch=-.1});await wait(700);await shot('7d-rise');await wait(2500);await page.evaluate(()=>{g.G.pitch=-.45});await wait(300);await shot('7e-away')
    await until('the end',s=>s.part===7&&!s.busy,20);await wait(6000);ok('the hat is the player\'s',await page.evaluate(()=>test.zurr.state.hat&&g.p.zurrHat))
  }
]
// After a part went wrong Zurr waits: back to him the way one is.
async function walkOrDriveBack(){const q=await page.evaluate(()=>test.zurr.run.wait),s=await see();if(!q)return;if(s.ride)await drive(q.x,q.z,7,13,300);else await walk(q.x,q.z,5,true,200);await until('Zurr is with one again',s=>s.seat>0||!s.ride,12)}
if(from)await page.evaluate(n=>test.zurr.set({part:n}),from);else await page.evaluate(()=>test.zurr.set({part:0,runs:0,hat:false,choice:''}))
for(let n=from;n<=to;n++)await play[n]()
if(to===6){
  await stand(P.stop.x+5,P.stop.z-4);await wait(1200);await shot('8a-after');await walk(P.ulo.x+.3,P.ulo.z-1.7,.6);await E(o.stays?/Ülo/:/Hilve/);await wait(500);await shot('8b-after-talk');await page.keyboard.press('KeyX')
}
const text=await page.evaluate(()=>window.helped)
console.log('helped past something '+text+' times · nodes heard '+heard.size+' · page errors '+errors.length);for(const e of errors.slice(0,5))console.log(e)
await browser.close();process.exit(errors.length?1:0)
