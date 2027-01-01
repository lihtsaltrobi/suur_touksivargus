// B2417: what one can do on Hiiumaa, in the game itself (docs/hiiumaa.md): Kivivise, the strays of Sääretirp, the stamps of three lighthouses. Needs a server with DEBUG=1.
//   node dev/hiiu-check.mjs <url> [folder] --only klahv,puude,pult,lambad,sama,mujal,kaal
// klahv, puude, pult: a stone with a run-up, the four mishaps (klahv), three stamps and the last of the sheep by keyboard, by touch and by controller. lambad: the whole flock
// from where it was found into the fold by keyboard (some five minutes; not in the default list). sama: two pages and one that comes later have the same record and the
// same sheep. mujal: nothing is there, or sent, when nobody is near. kaal: frame time and garbage on the spit; also of a server without these things.
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import * as R from '../public/hiiu-throw-rules.js'
import * as S from '../public/hiiu-sheep-rules.js'
import {stamps,foot} from '../public/hiiu-stamp-rules.js'
const args=process.argv.slice(2),at=args.indexOf('--only'),only=at<0?['klahv','puude','pult','sama','mujal']:args[at+1].split(',')
const [url='http://localhost:9110',out='.debug/hiiu-check']=args.filter((a,i)=>!a.startsWith('--')&&i!==at+1||at<0),wait=ms=>new Promise(r=>setTimeout(r,ms))
mkdirSync(out,{recursive:true})
const {browser}=await launch({webgpu:true}),begun=Date.now();let bad=0
const r1=v=>Math.round(v*10)/10,say=(k,o)=>console.log(((Date.now()-begun)/1000).toFixed(0).padStart(4)+' s',k,typeof o==='string'?o:JSON.stringify(o)),check=(ok,name,o='')=>{if(!ok)bad++;say((ok?'✓ ':'✗ ')+name,o)}
const ms=(q,f,a)=>Promise.race([q.evaluate(f,a),wait(30000).then(()=>{throw Error('leht ei vasta 30 s')})])
async function join(name,more={}){
  const {pad:own,...rest}=more,tab={newPage:async a=>{const c=await browser.newContext({...a,...more.touch&&{hasTouch:true,isMobile:true}});if(own)await c.addInitScript(plug);return c.newPage()}}
  const {page:q}=await open(tab,url,{size:[1000,600],time:'13:00',season:'summer',weather:'clear',renderer:'own',hud:true,'no-freeze':true,...rest},name)
  q.on('pageerror',e=>{bad++;say('✗ viga lehel',e.message.slice(0,200))})
  await q.waitForFunction(()=>{__cut.stop();if(test.story.mine.seen.includes('intro'))return !__cut.active();if(test.story.got)test.story.play('intro');return false},null,{timeout:20000}).catch(()=>say('sissejuhatus jäi pooleli',name))
  await ms(q,async()=>{window.g=await import('./game.js');window.__toasts=[];new MutationObserver(()=>{const t=document.querySelector('#toast').textContent;if(t&&__toasts.at(-1)!==t)__toasts.push(t)}).observe(document.querySelector('#toast'),{childList:true,subtree:true,characterData:true})})
  return q
}
const shot=async(q,n)=>{await q.bringToFront();await q.screenshot({path:`${out}/${n}.png`,timeout:30000}).catch(()=>say('pilti ei tulnud',n))}
async function go(q,x,z,a=0){await q.bringToFront();await ms(q,([x,z,a])=>{debug.teleport(x,z,a)},[x,z,a]);await wait(700);await q.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active,null,{timeout:60000});await wait(700)}
const prompt=q=>ms(q,()=>{const e=[...document.querySelectorAll('#pad .act,#prompt')].find(e=>e.getClientRects().length);return e?e.textContent.trim():''})
const until=(q,f,a,timeout=8000)=>q.waitForFunction(f,a,{timeout,polling:50}).then(()=>true,()=>false)
const look=(q,a)=>ms(q,a=>{g.p.a=a},a)
// ---- Three pairs of hands: forward (fast: a run), stop, act (what the yellow hint offers).
const keyboard=q=>{let on=false;return {async walk(fast){if(on)return;on=true;if(fast)await q.keyboard.down('ShiftLeft');await q.keyboard.down('KeyW')},async stop(){on=false;await q.keyboard.up('KeyW');await q.keyboard.up('ShiftLeft')},act:()=>q.keyboard.press('KeyE',{delay:50}),close:()=>q.keyboard.press('Escape')}}
const pad=q=>{const h=hand(q);return {walk:async fast=>{await h.axes([0,-1]);if(fast)await h.set('LS',1)},stop:async()=>{await h.axes([0,0]);await h.set('LS',0)},act:()=>h.press('X',70,0),close:()=>h.press('B')}}
async function fingers(q){
  const cdp=await q.context().newCDPSession(q),[w,h]=[844,390],x=120,y=h-110;let held=null
  const send=(type,more=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...held?[{x,y:held,id:1}]:[],...more]})
  return {async walk(fast){if(held)return;held=y;await send('touchStart');held=y-(fast?70:38);await send('touchMove')},async stop(){held=null;await send('touchEnd')},
    async act(){const b=await ms(q,()=>{const e=[...document.querySelectorAll('#pad .act,#prompt')].find(e=>e.getClientRects().length).getBoundingClientRect();return [e.x+e.width/2,e.y+e.height/2]});await send('touchStart',[{x:b[0],y:b[1],id:2}]);await wait(60);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{x:b[0],y:b[1],id:2}]})},
    close:()=>q.locator('dialog[open] .win-close').last().tap()}
}
const L=R.line
// A stone: taken at its heap, a run to the line, let go when the mark is at deg.
async function stone(q,hands,{kind='munakas',deg=42,run=true,turn=0,at=L.z-1.2,stand=null}={}){
  const k=R.stoneOf(kind),n=await ms(q,()=>__toasts.length);await go(q,k.x+1.1,k.z,R.south);check(await until(q,w=>document.querySelector('#prompt')?.textContent.includes(w),'Võta '+k.name.toLowerCase()),'vihje hunniku juures',await prompt(q))
  await hands.act();if(!await until(q,()=>test.kivivise.mine))check(false,'kivi kätte');const from=stand??L.z-17;await ms(q,([x,z,a])=>{g.p.x=x;g.p.z=z;g.p.a=a},[L.x,from,R.south+turn]);await wait(250)
  // The arm begins so that the mark comes to deg as one comes to the line.
  const half=R.AIM.period/2,rise=(deg-R.AIM.low)/(R.AIM.high-R.AIM.low)*half
  if(run){await hands.walk(true);await until(q,z=>g.p.z>z,at-Math.max(1.5,rise/1000*6.3+.9))}
  await hands.act();await until(q,()=>test.kivivise.mine?.wound);await q.waitForFunction(([d])=>{const m=test.kivivise.mine;return m?.wound&&test.kivivise.rules.angleAt(performance.now()-m.wound+70)>=d},[deg],{polling:'raf',timeout:5000}).catch(()=>{})
  await hands.act();await until(q,()=>!test.kivivise.mine);await wait(run?120:0);await hands.stop()
  await until(q,n=>__toasts.length>n+0&&!test.kivivise.flying.some(o=>!o.hit),n,9000);await wait(300)
  return ms(q,n=>({said:__toasts.slice(n),best:test.kivivise.best}),n)
}
async function stamp(q,hands,s){
  await go(q,s.w.x,s.w.z+6);await ms(q,([x,y,z,a])=>{g.p.x=x;g.p.z=z;g.p.y=y;g.p.a=a;g.G.vy=0},[s.x-s.dx*.5,foot[s.id]+s.y+.1,s.z-s.dz*.5,Math.atan2(-s.dx,-s.dz)])
  const had=await until(q,()=>/Löö tempel/.test(document.querySelector('#prompt')?.textContent));await hands.act();const got=await until(q,id=>test.majakad.view?.got[id],s.id);await until(q,()=>document.querySelector('#majakad[open]'));check(had&&got,'tempel '+s.name);return got
}
// The shepherd: behind the flock, or behind the one that is furthest, seen from the gate; round the sheep and not through them.
const door=[S.door[0]+S.fold.dx*3,S.door[1]+S.fold.dz*3]
async function drive(q,hands,secs){
  const t0=Date.now();let on=false
  while(Date.now()-t0<secs*1000){
    const o=await ms(q,()=>({x:g.p.x,z:g.p.z,shut:test.lambad.state.shut,s:test.lambad.sheep?.map(s=>[s.x,s.z,s.in])})),out_=(o.s||[]).filter(s=>!s[2]);if(o.shut||!out_.length)break
    const c=[0,1].map(i=>out_.reduce((a,s)=>a+s[i],0)/out_.length),d=s=>Math.hypot(s[0]-door[0],s[1]-door[1]),far=out_.reduce((a,s)=>d(s)>d(a)?s:a),t=Math.hypot(far[0]-c[0],far[1]-c[1])>7?far:c
    const g=d(t)<9?[S.fold.x,S.fold.z]:door,l=Math.hypot(t[0]-g[0],t[1]-g[1])||1,ux=(t[0]-g[0])/l,uz=(t[1]-g[1])/l
    let dx=t[0]+ux*4.5-o.x,dz=t[1]+uz*4.5-o.z;const D=Math.hypot(dx,dz)
    for(const s of out_){const ex=o.x-s[0],ez=o.z-s[1],e=Math.hypot(ex,ez)||1;if(e<7&&ex*ux+ez*uz<2){const k=(7-e)/7*D*1.5,w=ux*ez-uz*ex>0?1:-1;dx+=ex/e*k-uz*w*k;dz+=ez/e*k+ux*w*k}}
    if(Math.hypot(dx,dz)>.7){await look(q,Math.atan2(-dx,-dz));if(!on)await hands.walk(false);on=true}else if(on){await hands.stop();on=false}
    await wait(90)
  }
  await hands.stop();return Math.round((Date.now()-t0)/1000)
}
async function played(q,hands,name,all){
  let o=await stone(q,hands,{});check(o.best?.[0]?.m>40,name+': kivi kaugele',{m:o.best?.[0]?.m,öeldud:o.said});await shot(q,name+'-kivi')
  o=await stone(q,hands,{kind:'lutsukivi',deg:10});check(/Hüppeid/.test(o.said.join()),name+': lutsukivi',o.said)
  if(all){
    for(const [what,opt,re] of [['pähe',{deg:76,run:false},R.mishaps.pea],['varbale',{deg:-8,run:false},R.mishaps.varvas],['üle joone',{deg:40,run:false,stand:L.z+1.2},R.mishaps.jalad],['vale suund',{deg:40,run:false,turn:Math.PI},R.mishaps.maa]]){const e=await stone(q,hands,opt);check(e.said.some(t=>re.includes(t)),name+': '+what,e.said)}
    await stone(q,hands,{kind:'rahn'}).then(e=>check(/Mürts|Suur kivi/.test(e.said.join()),name+': suur kivi',e.said))
  }
  for(const s of stamps){await stamp(q,hands,s);await wait(600);if(s.id!=='tahkuna')await shot(q,name+'-tempel-'+s.id);await hands.close();await wait(400)}
  await wait(2800);check(await ms(q,()=>g.p.badge)==='Kolm majakat',name+': märk seljas')
  // The flock a stone's throw from the gate.
  const u=(a,b)=>[S.door[0]+S.fold.dx*a-S.fold.dz*b,S.door[1]+S.fold.dz*a+S.fold.dx*b]
  await go(q,...u(34,0),Math.atan2(S.fold.dx,S.fold.dz));const money=await ms(q,()=>g.stats.money);await ms(q,o=>{g.net.send({hiiu:{o:'wish',lambad:o}})},{lay:true,at:[[17,2],[19,-2],[21,3],[16,0],[22,0],[24,-3]].map(([a,b])=>u(a,b))});await wait(1500)
  await shot(q,name+'-lambad');const t=await drive(q,hands,110);await wait(3500);const e=await ms(q,()=>({...test.lambad.state,money:g.stats.money,said:__toasts.slice(-4)}));check(e.shut&&e.inside===6,name+': lambad aias '+t+' s',{raha:e.money-money,öeldud:e.said});await shot(q,name+'-aias')
}
if(only.includes('klahv')){const A=await join('Klahv');await played(A,keyboard(A),'klahv',true);await A.context().close()}
if(only.includes('puude')){const T=await join('Puude',{touch:true,size:[844,390]});await wait(500);await played(T,await fingers(T),'puude');await T.context().close()}
if(only.includes('pult')){const P=await join('Pult',{pad:true});await hand(P).press('Y');await wait(400);await played(P,pad(P),'pult');await P.context().close()}
if(only.includes('lambad')){
  const A=await join('Karjus');await go(A,S.middle[0]+4,S.middle[1]);await ms(A,()=>{g.net.send({hiiu:{o:'wish',lambad:{lay:true}}})});await wait(1200);const t=await drive(A,keyboard(A),560);await wait(3200);const e=await ms(A,()=>({...test.lambad.state,said:__toasts.slice(-8)}));check(e.shut,'kogu kari aias '+t+' s',e.said);await shot(A,'karjus');await A.context().close()
}
if(only.includes('sama')){
  const A=await join('Esimene'),B=await join('Teine')
  await go(B,L.x+3,L.z-12,R.south);const o=await stone(A,keyboard(A),{});await B.bringToFront();await wait(2500);const best=q=>ms(q,()=>JSON.stringify(test.kivivise.best));const [a,b]=[await best(A),await best(B)];check(a===b&&o.best.length,'sama päeva rekord kahel lehel',a);await shot(B,'sama-teine')
  await ms(A,()=>{g.net.send({hiiu:{o:'wish',lambad:{lay:true}}})});const q=[S.middle[0],S.middle[1]];await go(B,q[0]+6,q[1]);await go(A,q[0],q[1]);await drive(A,keyboard(A),16);await wait(2500)
  // Three pages at once are too much for a headless browser: the second goes before the late one comes.
  const flock=async list=>{const all=[];for(const p of list){await p.bringToFront();await wait(1500);all.push(await ms(p,()=>test.lambad.sheep.map(s=>[s.x,s.z])))}return Math.max(...all[0].map((s,k)=>Math.hypot(s[0]-all[1][k][0],s[1]-all[1][k][1])))}
  let gap=await flock([A,B]);check(gap<1.5,'samad lambad kahel lehel, suurim vahe m',r1(gap));await shot(B,'sama-lambad');await B.context().close()
  const C=await join('Hiline');await go(C,q[0]-5,q[1]+5);await wait(6500);gap=await flock([A,C]);check(gap<1.5,'samad lambad hilisemal lehel, suurim vahe m',r1(gap))
  await go(C,L.x+3,L.z-12,R.south);await wait(1200);check(await best(C)===a,'hilisemal lehel sama rekord');await shot(C,'sama-hiline');for(const p of [A,C])await p.context().close()
}
if(only.includes('mujal')){
  const A=await join('Eemal');await go(A,S.middle[0],S.middle[1]);await wait(1000);const on=await ms(A,()=>!!test.lambad.sheep);await go(A,-102540,63120);await wait(1200)
  const o=await ms(A,async()=>{let n=0;const was=g.net.onSheep;g.net.onSheep=m=>{n++;was(m)};await new Promise(r=>setTimeout(r,4000));g.net.onSheep=was;return {lambaid:test.lambad.sheep,siin:test.kivivise.here,kast:test.majakad.box,sõnumeid:n,joonistusi:[...test.lambad.art.made.values()].reduce((s,m)=>s+m.count,0)}});check(on&&!o.lambaid&&!o.siin&&!o.kast&&!o.sõnumeid&&!o.joonistusi,'eemal magab kõik',o);await A.context().close()
}
if(only.includes('kaal')){
  const A=await join('Kaal',{size:[1280,720]}),cdp=await A.context().newCDPSession(A)
  for(const [n,x,z,a] of [['lammaste juures',...S.middle,R.south],['kiviviske juures',L.x-2,L.z-20,R.south]]){
    await go(A,x,z,a);await wait(5000);const o=[];for(let k=0;k<3;k++){await cdp.send('HeapProfiler.collectGarbage');o.push(await ms(A,()=>new Promise(res=>{const d=[],m0=performance.memory?.usedJSHeapSize;let t=performance.now();const t0=t,f=()=>{const n=performance.now();d.push(n-t);t=n;if(n-t0<5000)requestAnimationFrame(f);else{d.sort((a,b)=>a-b);res({kaadreid:d.length,mediaan:+d[d.length>>1].toFixed(2),p95:+d[Math.floor(d.length*.95)].toFixed(2),joonistusi:g.renderer.info.render.drawCalls??g.renderer.info.render.calls,kolmnurki:g.renderer.info.render.triangles,KBkaadris:+((performance.memory.usedJSHeapSize-m0)/1024/d.length).toFixed(1)})}};requestAnimationFrame(f)})))}
    say('kaal · '+n,o)
  }
}
await browser.close();console.log(bad?'VIGU '+bad:'KORRAS');process.exit(bad?1:0)
