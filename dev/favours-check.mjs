// B1795: plays the favours for passers-by (public/favours-rules.js) from the talk to the pay with real keys: W, Shift, A, D,
// Space, E and the buttons of the talk; only the turning of the head is done for the mouse. Each needs a street where it
// has room: the places of public/helper-places.js that may ask for it and where somebody is now, the nearest to --at first (B2258).
// The server must run with DEBUG=1.
//   node dev/favours-check.mjs --url http://127.0.0.1:8252 [--only phone,push] [--at 488,1300] [--shots dir] [--time 13:00] [--weather clear] [--phone] [--pad] [--two] [--real]
// --real: nothing is chosen: whoever is there asks for what they want, and the server judges hour, weather and place as in the game.
// --phone: a phone's screen, touch: E and the talk are tapped there, the walking stays on keys. --two: two players in one street.
// --lost (B2140): the server's answer to „Võta telefon“ does not come; E (X) is pressed 20 times in 6 s and what the screen says is told.
// --pad (B2138): a made-up Xbox controller instead: X, the D-pad and the left stick, no key at all. Prints a line for each.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string'},only:{type:'string'},at:{type:'string',default:'621,124'},shots:{type:'string'},time:{type:'string',default:'13:00'},weather:{type:'string',default:'clear'},season:{type:'string',default:'summer'},phone:{type:'boolean'},two:{type:'boolean'},lost:{type:'boolean'},real:{type:'boolean'},pad:{type:'boolean'},size:{type:'string',default:'960x600'}}})
const [X,Z]=o.at.split(',').map(Number),sleep=ms=>new Promise(r=>setTimeout(r,ms)),errors=[]
if(o.shots)mkdirSync(o.shots,{recursive:true})
const {browser}=await launch()
const wrap={newPage:async a=>(await browser.newContext(o.phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
let page
async function join(name){
  const side=await open(wrap,o.url,{size:o.phone?[844,390]:o.size.split('x').map(Number),season:o.season,time:o.time,weather:o.weather,'no-freeze':true,hud:true},name);page=side.page
  // A 404 is a line nobody has recorded yet.
  page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,300))});page.on('pageerror',e=>errors.push(String(e).slice(0,300)))
  await page.evaluate(async real=>{
    window.g=await import('./game.js');window.R=await import('./favours-rules.js');window.S=await import('./shared-people-rules.js');window.H=await import('./helper-rules.js')
    setInterval(()=>{if(window.__cut?.active())window.__cut.stop('people');g.p.input=g.net.now();for(const e of document.querySelectorAll('body *'))if(e.children.length<4&&/^Esimene tööots/.test(e.textContent))e.parentElement.style.display='none'},300)
    if(!real)g.net.send({favour:{test:{free:true}}})
    window.__pad={id:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],timestamp:0,buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))}
    // The head turns to where the check looks, as the mouse would.
    window.aim=null;const turn=()=>{const q=typeof aim==='function'?aim():aim;if(q&&!g.G.busyHands){const a=Math.atan2(g.p.x-q.x,g.p.z-q.z);let d=((a-g.p.a+Math.PI*3)%(Math.PI*2))-Math.PI;g.p.a+=d*.25}requestAnimationFrame(turn)};turn()
  },!!o.real)
  if(o.pad)await page.evaluate(()=>{navigator.getGamepads=()=>[window.__pad,null,null,null]})
  return page
}
// A button of the made-up controller (2 is X, 0 A, 1 B), let go of after ms.
const button=async(i,ms=90)=>{for(const on of [true,false]){await page.evaluate(([i,on])=>{const b=__pad.buttons[i];b.pressed=b.touched=on;b.value=+on},[i,on]);await sleep(ms)}}
// The stick for W, A, S, D and Shift, its edge for a run.
const tilt=()=>{const n=k=>+down.has(k),far=n('ShiftLeft')?1:.85,x=n('KeyD')-n('KeyA'),y=n('KeyS')-n('KeyW'),l=Math.hypot(x,y)||1;return page.evaluate(a=>{__pad.axes[0]=a[0];__pad.axes[1]=a[1]},[x/l*far,y/l*far])}
const first=await join('favours')
const down=new Set(),key=async(k,on)=>{if(on===down.has(k))return;on?down.add(k):down.delete(k);if(o.pad)return tilt();await page.keyboard[on?'down':'up'](k)}
const free=async()=>{for(const k of [...down])await key(k,false)}
const state=()=>page.evaluate(()=>{const f=test.favours,c=f.own;return {x:g.p.x,z:g.p.z,kind:c?.kind,m:c?.m,at:c?.at,spots:c?.spots,status:f.line(),label:g.G.action?.label||'',key:g.G.action?.key||'',goal:f.api.at,modal:!!g.ui.modal,count:f.count,cash:g.stats.cash??g.p.cash,toast:document.querySelector('#toast')?.textContent||''}})
const E=async()=>{if(process.env.TRACE)console.log('E on',(await state()).label);if(o.pad)return button(2);if(o.phone){const b=page.locator('button.act');if(await b.isVisible())return b.tap()}await page.keyboard.press('KeyE',{delay:40})}
const pick=async text=>{
  if(o.pad){ // the D-pad to the answer, X takes it
    const on=()=>page.evaluate(()=>test.question.open)
    const t0=Date.now();let q;while(!(q=await on())&&Date.now()-t0<6000)await sleep(80)
    if(!q)throw Error('no question for '+text)
    const i=q.answers.findIndex(a=>a.includes(text));if(i<0)throw Error('no answer '+text)
    await sleep(260);for(let n=0;n<9&&(await on())?.on!==i;n++)await button(13)
    await button(2);return sleep(250)
  }
  const b=page.locator('dialog button, .choice button, #modal button, button').filter({hasText:text}).first();await b.waitFor({timeout:6000});await (o.phone?b.tap():b.click());await sleep(250)}
const picture=async name=>{if(o.shots)await page.screenshot({path:`${o.shots}/${name}.jpg`,type:'jpeg',quality:90})}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Walks with W to a place given in page code; until(state) or within near metres. Steps aside when something stands in the way.
async function go(where,near=1.2,{run=false,seconds=90,until}={}){
  // A way round the houses: a grid of 1.5 m over what stands in between; the head looks at the farthest point of it in sight.
  await page.evaluate(async w=>{
    const goal=Function('return '+w),{inside}=await import('./city.js'),step=1.5
    window.aim=()=>{
      const q=goal();if(!q||Math.hypot(q.x-g.p.x,q.z-g.p.z)<4)return q
      const now=performance.now();if(window.way&&now-way.t<1500&&way.w===w)return way.next()
      const x0=Math.min(q.x,g.p.x)-45,z0=Math.min(q.z,g.p.z)-45,n=Math.ceil((Math.abs(q.x-g.p.x)+90)/step),m=Math.ceil((Math.abs(q.z-g.p.z)+90)/step)
      const walls=[...new Set([...(g.G.walls||[]),...(g.G.solids||[])])].filter(b=>(b.h??99)>g.p.y+.4&&!(b.base>g.p.y+1.8)),memo=new Int8Array(n*m),shut=k=>memo[k]||(memo[k]=walls.some(b=>inside(b,x0+(k%n)*step,z0+Math.floor(k/n)*step,.75))?1:2)
      const id=o=>Math.round((o.z-z0)/step)*n+Math.round((o.x-x0)/step),from=new Int32Array(n*m).fill(-1),a=id(g.p),b=id(q),queue=[b];from[b]=b
      for(let i=0;i<queue.length&&from[a]<0;i++){const k=queue[i],c=k%n;for(const d of [1,-1,n,-n,n+1,n-1,1-n,-n-1]){const j=k+d;if(j<0||j>=n*m||Math.abs(j%n-c)>1||from[j]>=0||shut(j)===1&&j!==a)continue;from[j]=k;queue.push(j)}}
      const path=[];if(from[a]>=0)for(let k=a,i=0;k!==b&&i<400;i++){k=from[k];path.push({x:x0+(k%n)*step,z:z0+Math.floor(k/n)*step})}
      window.way={t:now,w,next:()=>{while(path.length>1&&Math.hypot(path[0].x-g.p.x,path[0].z-g.p.z)<1.3)path.shift();return path[0]||q}}
      return way.next()
    };window.goal=goal
  },where)
  const t0=Date.now();let was=null,stuck=0,n=0
  while(Date.now()-t0<seconds*1000){
    const s=await page.evaluate(()=>{const q=goal();return {x:g.p.x,z:g.p.z,d:q?Math.hypot(q.x-g.p.x,q.z-g.p.z):0}})
    if(until&&await until(await state()))break
    if(!until&&s.d<near)break
    await key('KeyW',s.d>near*.7);await key('ShiftLeft',run&&s.d>6)
    if(was&&s.d>near&&gap(s,was)<.12){if(++stuck>5){const k=n++%2?'KeyA':'KeyD';await key(k,true);if(n%3===0)await (o.pad?button(0):page.keyboard.press('Space'));await sleep(900);await key(k,false);stuck=0}}else stuck=0
    was=s;await sleep(110)
  }
  await free();return state()
}
const until=async(ok,seconds,what,each)=>{const t0=Date.now();while(Date.now()-t0<seconds*1000){const s=await state();if(ok(s))return s;await each?.(s);await sleep(90)}throw Error('never: '+what+' · '+JSON.stringify(await state()))}
const label=(re,seconds=8)=>until(s=>re.test(s.label),seconds,'E '+re)
const at=c=>`test.favours.own?.${c}`

// What the player sees while the answer to a step is lost: the hint and the toast, whenever they change.
async function lost(){
  await page.evaluate(()=>{const s=g.net.send;window.keep=s;g.net.send=m=>m.favour?.o==='step'?undefined:s.call(g.net,m)
    window.said=[];const t0=performance.now();let was='';window.watch=setInterval(()=>{const q=document.querySelector('#prompt'),t=document.querySelector('#toast'),now=(q.classList.contains('gone')?'':q.innerText.replace(/\s+/g,' '))+' | '+(t.hidden?'':t.innerText);if(now!==was){was=now;said.push(((performance.now()-t0)/1000).toFixed(1)+' s: '+now)}},50)})
  for(let i=0;i<20;i++){await E();await sleep(120)}
  console.log('     20 presses, no answer:\n       '+(await page.evaluate(()=>said)).join('\n       '));await picture('lost')
  await page.evaluate(()=>{clearInterval(watch);g.net.send=keep});await sleep(5500)
}

const play={
  async phone(){
    await go(at('spots[0]'),1.6);await label(/Võta telefon/);await picture('phone');if(o.lost)await lost();await E();await pick('Ma olen aus');await go(at('at'),2);await label(/Anna telefon/);await E()
  },
  async push(){
    await go('test.favours.own&&(c=>({x:c.home.x-c.u.x*3,z:c.home.z-c.u.z*3}))(test.favours.own)',.6)
    await page.evaluate(()=>{window.aim=()=>test.favours.own?.car})
    for(const last of [false,true]){
      await key('KeyW',true);if(last)setTimeout(()=>picture('push'),4000)
      await until(s=>/Hüüa/.test(s.label),40,'speed');await E();await until(s=>last?s.count>base:s.m>0,8,'the shout is heard')
    }
    await free()
  },
  async door(){
    const n=await page.evaluate(()=>test.favours.own.spots.length),right=await page.evaluate(()=>R.answerOf(test.favours.own.seed,test.favours.own.spots.length))
    for(const i of [(right+1)%n,right]){await go(at(`spots[${i}]`),1.4);await label(/Koputa/);await E();await sleep(500);if(i!==right)await picture('door')}
  },
  async coffee(){setTimeout(()=>picture('coffee'),5000);await go(at('spots[0]'),2);await label(/Anna kohv/);await E()},
  async scooter(){
    await go(at('spots[0]'),1);await page.evaluate(()=>{const c=test.favours.own;window.aim={x:c.spots[0].x+c.out.x*8,z:c.spots[0].z+c.out.z*8}})
    for(let n=0;n<3;n++){await until(s=>/Viska/.test(s.label),8,'throw');await E();await label(/Tõmba/,9);let pics=0;await until(s=>s.m>n||s.count>base,40,'pulled out',async s=>{if(/^Tõmba/.test(s.label)&&!/pingul [6-9]\d/.test(s.status))await E();if(n===2&&++pics===9)await picture('scooter')})}
  },
  async photo(){
    for(const [n,d] of [[0,4.5],[1,9],[2,2]]){
      await go(`(c=>c&&({x:(c.at.x+c.sign.x*${n===2?0:1})/${n===2?1:2}-c.n.x*${d}*.9,z:(c.at.z+c.sign.z*${n===2?0:1})/${n===2?1:2}-c.n.z*${d}*.9}))(test.favours.own)`,.6,{seconds:25})
      await page.evaluate(n=>{const c=test.favours.own;window.aim=n===2?c.at:{x:(c.at.x+c.sign.x)/2,z:(c.at.z+c.sign.z)/2}},n);await sleep(900)
      await until(s=>/Tee pilt/.test(s.label),10,'picture '+(n+1));if(n!==1)await picture('photo'+(n?n:''));await E();await until(s=>s.m>n||s.count>base,5,'taken')
    }
  },
  async gulls(){
    // Runs at whichever gull is nearest to the pies.
    await page.evaluate(()=>{window.aim=()=>{const c=test.favours.own;if(!c)return null;const b=c.birds.filter(b=>b.mode==='in'||b.mode==='eat').sort((a,b)=>Math.hypot(a.x-c.table.x,a.z-c.table.z)-Math.hypot(b.x-c.table.x,b.z-c.table.z))[0];return b||c.table}})
    let n=0;await until(s=>s.count>base,75,'the lid comes',async s=>{const d=await page.evaluate(()=>{const q=aim();return q?Math.hypot(q.x-g.p.x,q.z-g.p.z):0});await key('KeyW',d>1.6);await key('ShiftLeft',d>4);if(/Vehi/.test(s.label))await E();if(++n===150)await picture('gulls')});await free()
  },
  async ladder(){
    await go('(c=>c&&({x:c.at.x-c.n.x*1.1,z:c.at.z-c.n.z*1.1}))(test.favours.own)',.7);await label(/Hoia redelit/);await E();let n=0
    await until(s=>s.count>base,80,'the lamp is lit',async s=>{if(/^Hoia redelit/.test(s.label)){console.log('let go of the ladder:',JSON.stringify(await page.evaluate(()=>({down:g.down(),seat:!!g.p.seat,swim:!!g.p.swimming,health:g.stats.health??g.p.health,modal:!!g.ui.modal}))));await E();return}const x=await page.evaluate(()=>parseFloat(document.querySelector('#favourView .level i').style.left)-50);await key('KeyA',x>5);await key('KeyD',x<-5);if(++n===70)await picture('ladder')});await free()
  },
  async hat(){
    let n=0;await go('(o=>o&&({x:o.x,z:o.z}))(test.favours.hatAt?.())',1.2,{run:true,seconds:70,until:async s=>{if(++n===20)await picture('hat');return /Võta kübar/.test(s.label)}});await label(/Võta kübar/);await E();await go(at('at'),2);await label(/Anna kübar/);await E()
  },
  async gossip(){
    let n=0,was=null,stuck=0,seen=false;await go(at('spots[0]'),2,{seconds:1,until:()=>true}) // sets the way
    await until(s=>s.modal,170,'at the door',async s=>{
      const d=s.at?gap(s,s.at):0,h=gap(s,s.spots[0]),on=d<5&&h>1.5;await key('KeyW',on)
      if(/kuula/.test(s.status)&&!seen){seen=true;await free();await page.evaluate(()=>{window.way0=window.aim;window.aim=()=>test.favours.own?.at});await sleep(1200);await picture('gossip');await page.evaluate(()=>{window.aim=way0});return}
      if(on&&was&&gap(s,was)<.1){if(++stuck>6){stuck=0;const k=n++%2?'KeyA':'KeyD';await key(k,true);await sleep(1100);await key(k,false)}}else stuck=0
      was=s
    });await free()
    await picture('gossip-asks');await pick(await page.evaluate(()=>R.stories[test.favours.own.story].right))
  },
  async queue(){
    let n=0;await until(s=>s.count>base,110,'he comes back',async s=>{
      if(/Ütle/.test(s.label)){if(!n++)await picture('queue');await E()}
      const g=s.goal;if(g&&gap(s,g)>.5){await page.evaluate(q=>{window.aim=q},g);await key('KeyW',true)}else await key('KeyW',false)
    });await free()
  },
  async parked(){
    await go(at('car'),2.9);await label(/Piilu/);await E();await sleep(400);await picture('parked')
    const right=await page.evaluate(()=>R.answerOf(test.favours.own.seed,3))
    for(const i of [(right+1)%3,right]){await go(at(`folks[${i}].position`),1.9);await label(/Räägi/);await E();await pick('See on sinu auto');await sleep(900);if(i===right)await sleep(1500),await picture('parked-found')}
  },
}
let base=0,ok=0
const force=kind=>page.evaluate(kind=>{window.aim=null;test.favours.last='';g.net.send({favour:{test:{free:true,last:''}}});test.favours.force((k,o)=>{const seed=S.seedOf(k),q=R.planOf(kind,seed,o);return q&&{k,seed,...q}})},kind)
const jump=async(x,z,wait=3500)=>{await page.evaluate(([x,z])=>debug.teleport(x,z),[x,z]);await page.waitForFunction(()=>debug.ready()&&!debug.landing,null,{timeout:90000,polling:300});await sleep(wait)}
// Where somebody is now for four minutes more, at a place that may ask for this; the nearest to --at first.
const placesFor=kind=>page.evaluate(([kind,X,Z])=>S.keysNear('c',X,Z,12000,g.net.now()).map(k=>{const {cx,cz,n}=S.parse(k),q=H.placeAt(cx,cz);return {k,x:q.x,z:q.z,kinds:q.kinds,left:S.endOf('c',cx,cz,n)-g.net.now()}}).filter(q=>q.left>240e3&&(!kind||q.kinds.includes(kind))).sort((a,b)=>Math.hypot(a.x-X,a.z-Z)-Math.hypot(b.x-X,b.z-Z)),[kind,X,Z])
const list=()=>page.evaluate(()=>test.favours.list.map(q=>({...q,spots:0})))
const beside=async(c,side)=>{await page.evaluate(([k,s])=>{const q=test.favours.cast.get(k);debug.teleport(q.at.x-q.n.x*3+q.u.x*s,q.at.z-q.n.z*3+q.u.z*s);window.aim=()=>test.favours.cast.get(k)?.at},[c.k,side]);await page.waitForFunction(()=>!debug.landing&&!test.loading.active,null,{timeout:60000,polling:200});await sleep(1500)}
const begin=async(c,kind)=>{base=(await state()).count;await go(`test.favours.cast.get('${c.k}')?.at`,2.1,{seconds:12});await label(/Räägi/);await E();await pick('Aitan');await until(s=>s.kind===kind,8,'begun')}
if(o.two){
  // Two players in one street: the same people on both, one is told that the other helps, each does a favour of their own.
  const say=(good,text)=>{console.log((good?'ok   ':'BAD  ')+text);if(!good)errors.push(text)},a=page,b=await join('Jaan')
  const some=async()=>{for(let i=0;i<40&&!(await list()).length;i++)await sleep(250);return list()}
  // The first of these places where the street has room for it.
  const find=async l=>{for(const q of l.splice(0,5)){await jump(q.x,q.z);const c=(await some())[0];if(c)return [q,c]}throw Error('nobody with it')}
  for(page of [a,b])await force('phone')
  page=a;const near=await placesFor('phone'),[P]=await find(near),la=await list();page=b;await jump(P.x,P.z);const lb=await some(),both=la.filter(q=>lb.some(r=>r.k===q.k))
  say(la.length===1&&both.length===1&&both.every(q=>{const r=lb.find(r=>r.k===q.k);return r.who===q.who&&r.kind===q.kind&&Math.hypot(r.x-q.x,r.z-q.z)<.05}),both.map(q=>q.who).join()+', the same on both pages')
  const [c]=both;page=a;await beside(c,-1);page=b;await beside(c,1.4)
  page=a;await begin(c,'phone');page=b;await sleep(700)
  say((await list()).find(q=>q.k===c.k).by>0,'the other sees that somebody helps');await go(`test.favours.cast.get('${c.k}')?.at`,2.1,{seconds:8});await label(/Räägi/);await E();await sleep(300)
  say(/ametis/.test(await page.evaluate(()=>document.body.innerText)),'and is told so');await picture('two-b');page=a;await picture('two-a')
  page=b;const [,d]=await find(near);await beside(d,0);await begin(d,'phone');page=a;say((await state()).kind==='phone','the first one goes on while the second begins their own')
  base=0;await play.phone();await until(s=>s.count===1&&!s.kind,10,'the first is paid');page=b;say((await state()).kind==='phone'&&(await state()).count===0,'the second is not touched by that');await play.phone();await until(s=>s.count===1&&!s.kind,10,'the second is paid');say(true,'both paid')
  console.log(errors.length?'WRONG: '+errors.join(' | '):'two players: all as it should be');await browser.close();process.exit(errors.length?1:0)
}
const names=o.real?['']:(o.only||await page.evaluate(()=>R.names.join())).split(',')
const again=new Set();let turn=-1
for(let kind of names){
  turn=names.indexOf(kind,turn+1)
  const t0=Date.now()
  try{
    if(kind)await force(kind)
    let c=null,near=await placesFor(kind)
    // Between the morning's people and the evening's hardly anybody is about for some minutes (helper-rules.js shiftOf).
    for(let i=0;i<30&&!near.length;i++){if(!i)console.log('waiting for somebody with '+(kind||'anything'));await sleep(10000);near=await placesFor(kind)}
    for(const q of near.slice(0,8)){
      await jump(q.x,q.z);c=(await list()).find(q=>(!kind||q.kind===kind)&&q.asks&&!q.end)
      if(c)break
    }
    if(!c)throw Error('nobody with it at '+near.length+' places')
    kind||=c.kind
    // Three metres off, on the side of the street (by a car to push on its other side, where they stand); from there on foot.
    await page.evaluate(c=>{const q=test.favours.cast.get(c.k);const n=q.auto?0:-3.4,u=q.auto?-4:-1.2;debug.teleport(q.at.x+q.n.x*n+q.u.x*u,q.at.z+q.n.z*n+q.u.z*u)},c);await page.waitForFunction(()=>!debug.landing&&!test.loading.active,null,{timeout:60000,polling:200})
    await page.evaluate(k=>{window.aim=()=>test.favours.cast.get(k)?.at},c.k);await sleep(1800);await picture(kind+'-asks')
    await go(`test.favours.cast.get('${c.k}')?.at`,2.1,{seconds:12})
    base=(await state()).count;await label(/Räägi/);await E();await sleep(400);await picture(kind+'-talk')
    // Their time may be over just then: the next one, then.
    if(!(await state()).modal&&!again.has(kind)){again.add(kind);names.splice(turn+1,0,kind);console.log('     '+c.who+' has just left');continue}
    await pick('Aitan')
    await until(s=>s.kind===kind,8,'begun')
    await play[kind]()
    const s=await until(s=>s.count>base&&!s.kind,10,'paid');await sleep(700);await picture(kind+'-done')
    ok++;console.log('ok  ',kind.padEnd(8),((Date.now()-t0)/1000).toFixed(0)+' s ·',c.who,'·',s.toast)
  }catch(e){
    await free();await picture(kind+'-failed');console.log('BAD ',kind.padEnd(8),String(e.message).split('\n')[0].slice(0,700),JSON.stringify(await page.evaluate(()=>test.favours.list.map(q=>({...q,spots:q.spots.length})))));await page.keyboard.press('Escape');await page.evaluate(()=>test.favours.quit())
  }
}
console.log(ok+' of '+new Set(names).size+' played to the end'+(errors.length?' · page errors: '+[...new Set(errors)].join(' | '):' · no page errors'))
await browser.close();process.exit(ok===new Set(names).size&&!errors.length?0:1)
