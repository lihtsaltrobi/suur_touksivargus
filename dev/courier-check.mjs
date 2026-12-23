// B1945: the courier job for real, with keys only (J, W, Shift, G; the script only looks where to go, as the mouse does):
// a fast delivery, a fragile one with a fall, one of each thing on the way, a phone and two players at the same time.
//   DEBUG=1 PORT=8530 GRAFFITI_DB=:memory: APARTMENT_DB=:memory: node server.mjs
//   node dev/courier-check.mjs http://127.0.0.1:8530 [folder for pictures] [fast,fragile,dog,extra,move,rain,train,phone,two]
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const [url='http://127.0.0.1:8530',out='.debug/courier',only='fast,fragile,dog,extra,move,rain,train,phone,two']=process.argv.slice(2),t0=Date.now(),which=only.split(',')
mkdirSync(out,{recursive:true})
const {browser}=await launch(),bad=[]
const ok=(name,yes,seen='')=>{console.log((yes?'✓ ':'✗ ')+name+(seen===''?'':' · '+JSON.stringify(seen)));if(!yes)bad.push(name)}
async function player(label,size=[1280,800],weather='clear'){
  const phone=label==='phone',{page,errors}=await open(phone?{newPage:o=>browser.newPage({...o,hasTouch:true,isMobile:true})}:browser,url,{...parseArgs(['--at','0,0','--weather',weather]),size,hud:true,'no-freeze':true},label)
  page.setDefaultTimeout(60000)
  const ev=(f,a)=>page.evaluate(f,a),until=(f,a,timeout=15000)=>page.waitForFunction(f,a,{timeout}).then(()=>true,()=>false)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden,null,{timeout:90000})
  await until(()=>{__cut.stop();if(test.story.mine.seen.includes('intro'))return !__cut.active();if(test.story.got)test.story.play('intro');return false})
  await ev(()=>{
    __toasts=[];new MutationObserver(()=>{const t=document.querySelector('#toast').textContent;if(t&&__toasts.at(-1)!==t)__toasts.push(t)}).observe(document.querySelector('#toast'),{childList:true,subtree:true,characterData:true})
    // Looks along the walk to a place; the keys do the walking.
    __look=null
    setInterval(()=>{
      if(!__look)return
      const {pts,near}=__look,p=test.w.p
      while(pts.length>1&&Math.hypot(pts[0][0]-p.x,pts[0][1]-p.z)<near)pts.shift()
      p.a=Math.atan2(p.x-pts[0][0],p.z-pts[0][1])
    },40)
  })
  const run=()=>ev(()=>test.courier.run),line=()=>ev(()=>document.querySelector('#objective').textContent||test.w&&document.querySelector('#goal').textContent)
  const cash=()=>ev(()=>test.w.stats.money),said=()=>ev(()=>__toasts.slice(-6))
  const put=(x,z)=>ev(async([x,z])=>{debug.teleport(x,z)},[x,z])
  const shot=n=>page.screenshot({path:join(out,label+'-'+n+'.png')})
  // On a phone J is the yellow button, while it offers something.
  const tap=async k=>{
    if(phone&&k==='KeyJ'&&await run()&&await until(()=>/pakk/i.test(document.querySelector('#pad .act')?.textContent||''),null,4000))return page.locator('#pad .act').tap()
    await page.keyboard.down(k);await page.waitForTimeout(60);await page.keyboard.up(k)}
  // Runs along the streets to {x,z}, at most secs; stops when stop() says so.
  async function go(to,{secs=70,sprint=true,close=2.5,stop=null}={}){
    const plan=()=>ev(async to=>{
      // A free way round the houses on a grid fine enough that no thin wall falls between two points.
      const {G}=await import('./game.js'),{inside}=await import('./city.js'),{nearby}=await import('./shoulder.js'),p=test.w.p
      const solids=[...G.solids,...(G.props||[])]
      let end=null,from,S
      // A metre off the walls, closer only where there is no other way (beside a shelter).
      for(const [step,margin] of [[1.5,1],[.75,.45]]){if(end)break
      S=step
      const memo=new Map(),key=(i,j)=>i+','+j,u=[Math.round(p.x/S),Math.round(p.z/S)],v=[Math.round(to.x/S),Math.round(to.z/S)]
      const shut=(i,j)=>{const k=key(i,j);if(!memo.has(k))memo.set(k,nearby(solids,i*S,j*S,2).some(b=>b.h>p.y+1.2&&!(b.base>p.y+2)&&inside(b,i*S,j*S,margin)));return memo.get(k)}
      const h=(i,j)=>Math.hypot(i-v[0],j-v[1]),best=new Map([[key(...u),0]]),open=[[h(...u),0,...u]];from=new Map()
      for(let n=0;open.length&&n<60000;n++){
        let m=0;for(let q=1;q<open.length;q++)if(open[q][0]<open[m][0])m=q
        const [,c,i,j]=open.splice(m,1)[0]
        if(h(i,j)*S<2.3){end=key(i,j);break}
        if(c>best.get(key(i,j)))continue
        for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++)if(di||dj){
          const a=i+di,b=j+dj,k=key(a,b),d=c+Math.hypot(di,dj)
          if(d>=(best.get(k)??1e9)||shut(a,b)||di&&dj&&(shut(i,b)||shut(a,j)))continue
          best.set(k,d);from.set(k,key(i,j));open.push([d+h(a,b),d,a,b])
        }
      }
      }
      const pts=[];for(let k=end;k;k=from.get(k)){const [i,j]=k.split(',');pts.unshift([i*S,j*S])}
      __look={pts:[...pts.filter((q,i)=>S<1||i%2===1),[to.x,to.z]],near:S<1?.7:1.6}
    },to)
    await plan()
    if(sprint)await page.keyboard.down('ShiftLeft')
    await page.keyboard.down('KeyW')
    const from=Date.now();let there=false,last=null,still=0,hops=0
    while(Date.now()-from<secs*1000){
      const q=await ev(to=>({d:Math.hypot(test.w.p.x-to.x,test.w.p.z-to.z),x:test.w.p.x,z:test.w.p.z}),to)
      if(q.d<close){there=true;break}
      if(stop&&await stop())break
      // The platforms are 0.9 m high: hold Space to get up. Still stuck: a step aside, as anyone would.
      still=last&&Math.hypot(q.x-last.x,q.z-last.z)<.15?still+1:0;last=q
      if(still>2){still=0;await page.keyboard.down('Space');await page.waitForTimeout(350);await page.keyboard.up('Space');if(++hops%3===0){await page.keyboard.down('KeyD');await page.waitForTimeout(500);await page.keyboard.up('KeyD')}await plan()}
      await page.waitForTimeout(80)
    }
    await page.keyboard.up('KeyW');await page.keyboard.up('ShiftLeft');await ev(()=>{__look=null})
    return {there,secs:Math.round((Date.now()-from)/100)/10}
  }
  // The order and the parcel at the office, with J, as `wish` wants the trip.
  async function begin(wish){
    if(await run()){await tap('KeyX');await until(()=>!test.courier.run);await page.waitForTimeout(500)}
    const near=await ev(async()=>{const r=await import('./courier-rules.js');return r.routes[0].from})
    await put(near.x+1.5,near.z+1.5);await until(()=>test.town.current(test.w.p.x,test.w.p.z)?.built);await page.waitForTimeout(1300)
    await ev(()=>test.w.net.send({courier:{test:{turn:0}}}));await page.waitForTimeout(300)
    for(let i=0;i<4&&!await run();i++){await tap('KeyJ');await until(()=>test.courier.run,null,2500)} // a key does nothing while one lies on the ground
    await page.waitForTimeout(500)
    await ev(wish=>test.w.net.send({courier:{test:wish}}),wish);await page.waitForTimeout(300)
    if(label==='main'&&wish.shots)await shot(wish.shots+'-1-order')
    let got=false
    for(let i=0;i<4&&!got;i++){
      await tap('KeyJ') // keys wait behind the loading screen after a jump over the city
      got=await until(()=>test.courier.run?.picked,null,3000)
    }
    await page.waitForTimeout(400);return got
  }
  async function give(){
    const before=await cash();await page.waitForTimeout(250);await tap('KeyJ');const done=await until(()=>!test.courier.run,null,5000);await page.waitForTimeout(500)
    return {done,paid:await cash()-before,said:(await said()).slice(-2)}
  }
  return {page,errors,ev,until,run,line,cash,said,put,shot,tap,go,begin,give}
}
try{
  const main=which.some(k=>!['phone','rain'].includes(k))?await player('main'):null
  const has=k=>which.includes(k),worth=async m=>m.ev(async()=>{const r=test.courier.run;return r?(await import('./courier-rules.js')).worth(r,(r.until-test.w.net.now())/1000):0})
  if(has('fast')){
    ok('fast: J takes the order and the parcel',await main.begin({event:'',fragile:false,shots:'fast'}),await main.line())
    const r=await main.run();await main.shot('fast-2-picked');ok('the time is from the walk',r.seconds>=45&&r.seconds<=70&&!r.extra,{metres:r.metres,seconds:r.seconds})
    const a=await worth(main);let mid
    const g=await main.go(r.to,{stop:async()=>{if(!mid&&(await main.ev(()=>test.w.net.now()))-r.picked>18000){mid=await main.line();await main.shot('fast-3-way')}return false}})
    const b=await worth(main);ok('a sprint gets there in time',g.there,g);ok('the pay ran down on the way',b<a,{a,b,mid});await main.shot('fast-4-there')
    const e=await main.give();ok('handed over and paid by the server',e.done&&e.paid>0&&Math.abs(e.paid-b)<=1,e);await main.shot('fast-5-paid')
  }
  if(has('fragile')){
    ok('fragile: said clearly at the pick-up',await main.begin({event:'',fragile:true})&&/ÕRN PAKK/.test((await main.said()).join()),(await main.said()).slice(-1));await main.shot('fragile-1-picked')
    const r=await main.run();await main.go(r.to,{secs:8});await main.tap('KeyG')
    ok('a fall hurts it',await main.until(()=>test.courier.run?.state===70,null,4000),await main.line());await main.page.waitForTimeout(300);await main.shot('fragile-2-fall')
    ok('it is heard',await main.ev(()=>test.courier.heard==='fall'));await main.page.waitForTimeout(2200);await main.go(r.to,{secs:5});await main.tap('KeyG');await main.page.waitForTimeout(2500)
    const g=await main.go(r.to);await main.page.waitForTimeout(300);await main.shot('fragile-3-there')
    const w=await worth(main),e=await main.give();ok('less pay and the customer sees it',g.there&&e.paid>0&&e.paid<=30&&Math.abs(e.paid-w)<=1,e);await main.shot('fragile-4-paid')
  }
  if(has('dog')){
    await main.begin({event:'dog',fragile:false});const r=await main.run()
    await main.go(r.to,{sprint:true,stop:()=>main.ev(()=>!!test.courier.dog)});ok('a dog comes after the parcel',await main.ev(()=>!!test.courier.dog),(await main.said()).slice(-1))
    await main.until(()=>{const p=test.w.p,d=test.courier.dog;if(!d)return true;p.a=Math.atan2(p.x-d.x,p.z-d.z)+.5;return Math.hypot(p.x-d.x,p.z-d.z)<5});await main.shot('dog-1');ok('and bites it when one stops',await main.until(()=>test.courier.run?.state===85&&!test.courier.dog,null,9000),await main.said())
    const g=await main.go(r.to);const e=await main.give();ok('delivered all the same',g.there&&e.paid>0,e)
  }
  if(has('extra')){
    await main.begin({event:'extra',fragile:false});const r=await main.run();await main.go(r.to,{stop:()=>main.ev(()=>!!test.courier.run?.second)})
    const q=(await main.run()).second;ok('a second parcel is offered',!!q,(await main.said()).slice(-1));await main.go(q);await main.shot('extra-1');await main.tap('KeyJ')
    ok('taken with J',await main.until(()=>test.courier.run?.add===7,null,3000),await main.line());const g=await main.go(r.to),e=await main.give();ok('both delivered',g.there&&e.paid>=45,e)
  }
  if(has('move')){
    await main.begin({event:'move',fragile:false});const r=await main.run();await main.go(r.to,{stop:()=>main.ev(()=>!!test.courier.run?.event)})
    const n=await main.run();ok('the customer moved, with time for it',n.to.x!==r.to.x&&n.until>=r.until,{said:(await main.said()).slice(-1),secs:(n.until-r.until)/1000})
    ok('the mark and the map lead there',await main.ev(()=>test.w.destination.x===test.courier.run.to.x));const g=await main.go(n.to),e=await main.give();ok('delivered at the new address',g.there&&e.paid>0,{...g,...e});await main.shot('move-1')
  }
  if(has('rain')){
    const wet=await player('rain',[1280,800],'rain')
    await wet.ev(async()=>{const {stations}=await import('./weather-station-rules.js');debug.teleport(stations[0].x+2,stations[0].z)});await wet.page.waitForTimeout(4000)
    await wet.ev(()=>test.w.net.send({climate:{at:0,weather:'vihm'}}));await wet.page.waitForTimeout(9000)
    await wet.begin({event:'rain',fragile:false});const r=await wet.run();await wet.go(r.to,{secs:9});const s=await wet.run();ok('rain soaks the paper bag',s.state<100,{state:s.state,said:(await wet.said()).slice(-3)});await wet.shot('1')
    await wet.tap('Slash');await wet.page.waitForTimeout(1500);const a=await wet.run();await wet.shot('2-umbrella');await wet.page.waitForTimeout(2000);const b=await wet.run();ok('an umbrella keeps it dry',!!await wet.ev(()=>test.w.p.umbrella)&&a.state===b.state,[a.state,b.state])
    ok('rain: no errors',!wet.errors.length,wet.errors.slice(0,3));await wet.page.close();await main?.page.bringToFront()
  }
  if(has('two')){
    const other=await player('other');await Promise.all([main.begin({event:'',fragile:false}),other.begin({event:'',fragile:true})])
    const [a,b]=[await main.run(),await other.run()];ok('two players: a run each',!a.fragile&&b.fragile)
    // Each runs and hands over by itself; the other one falls on the way.
    const trip=async(m,to,fall)=>{if(fall){await m.tap('KeyG');await m.page.waitForTimeout(1900)}const way=await m.go(to),state=(await m.run())?.state;return {...way,state,...await m.give()}}
    const [e,f]=await Promise.all([trip(main,a.to),trip(other,b.to,true)]);await other.shot('paid')
    ok('one fall is one player\'s',e.state===100&&f.state===70,[e.state,f.state]);ok('each is paid their own',e.paid>f.paid&&f.paid>0,[e,f]);ok('no errors for the other',!other.errors.length,other.errors.slice(0,3));await other.page.close();await main.page.bringToFront()
  }
  if(has('train')){
    const s=await main.ev(async()=>{const {stops}=await import('./rail.js');return stops[0]});if(await main.run())await main.tap('KeyX')
    await main.put(s.x+1,s.z+1);await main.page.waitForTimeout(2500);await main.ev(()=>test.w.net.send({courier:{test:{turn:1}}}));await main.page.waitForTimeout(300);for(let i=0;i<5&&!await main.run();i++){await main.tap('KeyJ');await main.until(()=>test.courier.run,null,2500)};await main.page.waitForTimeout(400);const r=await main.run()
    if(r?.from.label!=='Balti jaam')ok('train: the order starts at the station',false,r)
    else{
      await main.ev(()=>test.w.net.send({courier:{test:{event:'',fragile:false}}}));await main.page.waitForTimeout(300);await main.tap('KeyJ');await main.until(()=>test.courier.run?.picked)
      const t=Date.now();await main.tap('KeyE');await main.page.locator('dialog[open] button',{hasText:'Tartu'}).first().click();await main.page.locator('dialog[open] button',{hasText:'2. klass'}).click()
      ok('train: in Tartu',await main.until(()=>test.w.p.x>1e5),(Date.now()-t)/1000);
      await main.until(()=>test.town.current(test.w.p.x,test.w.p.z)?.built);const n=await main.run(),g=await main.go(n.to);await main.until(()=>!test.loading.active);const e=await main.give();ok('delivered in Tartu',g.there&&e.paid>80,{...g,...e});await main.shot('train-1')
    }
  }
  if(main)ok('no errors on the page',!main.errors.length,main.errors.slice(0,3))
  if(main)await main.page.close()
  if(has('phone')){
    const ph=await player('phone',[390,844]);ok('phone: touch controls',await ph.ev(()=>document.body.classList.contains('touch')))
    await ph.begin({event:'',fragile:true});await ph.shot('1-picked');const r=await ph.run();await ph.go(r.to,{secs:9});await ph.shot('2-way');await ph.tap('KeyG');await ph.page.waitForTimeout(900);await ph.shot('3-fall')
    await ph.page.waitForTimeout(3500);await ph.go(r.to,{secs:4});await ph.shot('4-chip');const l=await ph.ev(()=>{const vis=e=>e&&!e.hidden&&e.getBoundingClientRect();const a=vis(document.querySelector('#objective'))||vis(document.querySelector('#goal'));return {x:a.x,right:a.right,w:innerWidth,text:document.querySelector('#goal').textContent}})
    ok('phone: the line fits the screen',l.x>=0&&l.right<=l.w,l);const g=await ph.go(r.to),e=await ph.give();ok('phone: delivered',g.there&&e.paid>0,e);await ph.shot('5-paid');ok('phone: no errors',!ph.errors.length,ph.errors.slice(0,3))
  }
}finally{await browser.close()}
console.log((bad.length?bad.length+' FAILED':'all ok')+' · '+((Date.now()-t0)/1000).toFixed(0)+' s · '+out)
process.exit(bad.length?1:0)
