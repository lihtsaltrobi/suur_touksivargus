// B2387: plays with the cars that wait for, ride on and leave the ferries, on one's own DEBUG=1 server with what a player has: the keys, a phone's buttons or a
// made-up controller. The pages' clock is set to the minute of the timetable that is wanted, the same for all of them.
//   node dev/ferry-cars-check.mjs --url http://127.0.0.1:8688 [--only take,block,round,two,late,walk,fences] [--hand keys|touch|pad] [--yard kuivastu:VK] [--shots dir]
//   take: a car from the lane, one from the deck at sea, one that is coming ashore; block: a person, then a parked car, before those that come ashore;
//   round: a car parked before one for good; two: two pages and a third that comes later see the same after a push and a theft;
//   fences: at every harbour the walkers of a whole stay against all that is solid there; late: one car wrecked, one taken, one blocked: the ferry sails on time; walk: whoever walks up against a waiting car and the bar stops
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {plug,hand as padHand} from './pad-hand.mjs'
import {yards,inYard,quayPoint,quayFrame,hours,bar} from '../public/ferry-harbour-rules.js'
import {departures,raise,clock,ferry} from '../public/ferry-rules.js'
import {atBerth} from '../public/transit-folk-rules.js'
import {hulls} from '../public/thing-rules.js'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8688'},only:{type:'string',default:'take,block,round,two,late,walk,fences'},hand:{type:'string',default:'keys'},yard:{type:'string',default:'kuivastu:VK'},shots:{type:'string'}}})
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now();let bad=0,shot=0
const say=(what,ok,more='')=>{if(!ok)bad++;console.log((ok?'ok   ':'VIGA ')+((Date.now()-t0)/1000).toFixed(0).padStart(4)+' s  '+what+(more!==''?'  · '+(typeof more==='string'?more:JSON.stringify(more)):''))}
const [harbour,line]=o.yard.split(':'),y=yards.find(y=>y.berth.harbour===harbour&&y.line===line),{browser}=await launch()
if(o.shots)mkdirSync(o.shots,{recursive:true})
// The skew of the clock with which it is `since` s after a ferry came in to the yard. Every call a later ferry of the day (by night few cars cross): the clock never goes back, for the words in the
// room's state would then be from the future.
let base=0
const skewFor=since=>{const now=Date.now()/1000;do base=departures(y.q,y.berth.end,Math.max(now+3600,base+1),1)[0].time;while(+clock(base).slice(0,2)<8||+clock(base).slice(0,2)>20);return Math.round((base-y.q.dock+since-now)*1000)}
const pages=[]
async function join(name,how='keys'){
  const phone=how==='touch',wrap={newPage:async a=>(await browser.newContext(phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()}
  const {page,errors}=await open(wrap,o.url,{size:phone?[844,390]:[1120,630],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true,...how==='pad'&&{init:plug}},name);page.setDefaultTimeout(30000)
  await page.evaluate(async()=>{window.g=await import('./game.js');window.R=await import('./ferry-cars-rules.js');const c=await import('./cutscene.js');window.at0=0;setInterval(()=>{if(c.active())c.stop('s');g.stats.health=100;g.p.input=g.net.now()},200)})
  const pad=how==='pad'&&padHand(page)
  const P={page,errors,name,ev:(f,a)=>page.evaluate(f,a),cars:()=>page.evaluate(()=>test.ferryQueue.cars().map(c=>({...c,t:test.ferryQueue.at}))),
    clock:skew=>page.evaluate(skew=>{g.net.now=()=>Date.now()+at0+skew},skew),
    async put(x,z,a,yy){await page.evaluate(([x,z,a,yy])=>{g.p.x=x;g.p.z=z;if(a!=null)g.p.a=a;if(yy!=null)g.p.y=yy},[x,z,a,yy])},
    async go(x,z,a=0){await page.evaluate(([x,z,a])=>debug.teleport(x,z,a),[x,z,a]);await sleep(500);await P.until(()=>debug.ready()&&!debug.landing&&document.querySelector('#loading')?.hidden!==false,90000);await sleep(1200);await P.put(x,z,a)},
    async until(f,ms=8000,a){for(const t=Date.now();Date.now()-t<ms;){const v=await page.evaluate(f,a).catch(()=>false);if(v)return v;await sleep(60)}return false},
    me:()=>page.evaluate(()=>({x:g.p.x,y:g.p.y,z:g.p.z,a:g.p.a,ride:g.p.ride||'',id:g.G.rideId||'',aboard:test.ferries.aboard?.id||'',doing:test.ferries.aboard?.doing||'',prompt:document.querySelector('#prompt')?.innerText||''})),
    async use(){if(phone){const at=await page.locator('#pad .act,.act[data-key="KeyE"]').first().boundingBox();if(at)await page.touchscreen.tap(at.x+at.width/2,at.y+at.height/2);return !!at}if(pad)return pad.press('X',90,200);await page.keyboard.press('KeyE',{delay:70})},
    async gas(ms){if(phone)return page.evaluate(async ms=>{const k=t=>dispatchEvent(new KeyboardEvent(t,{code:'KeyW'}));k('keydown');await new Promise(r=>setTimeout(r,ms));k('keyup')},ms);if(pad){await pad.set('RT',1);await sleep(ms);return pad.set('RT',0)}await page.keyboard.down('KeyW');await sleep(ms);await page.keyboard.up('KeyW')},
    async walk(a,ms){await page.evaluate(a=>{g.p.a=a},a);if(pad){await pad.axes([0,-1]);await sleep(ms);return pad.axes([0,0])}await page.keyboard.down('KeyW');await sleep(ms);await page.keyboard.up('KeyW')},
    async pic(n){if(o.shots)await page.screenshot({path:o.shots+'/'+String(++shot).padStart(2,'0')+'-'+how+'-'+n+'.png'})}}
  pages.push(P);return P
}
const side=(c,m,f=0)=>[c.x+Math.cos(c.a)*m-Math.sin(c.a)*f,c.z-Math.sin(c.a)*m-Math.cos(c.a)*f],small=c=>!['Van','Truck','Rig'].includes(c.type),shore=quayPoint(y,24,y.foot*9.2)
// Beside the left door of the car with this id, and then into it.
async function take(P,id,what){
  const c=(await P.cars()).find(c=>c.id===id),[x,z]=what==='ashore'?side(c,0,hulls[c.type].size[1]/2+.5):side(c,-1.45);await P.put(x,z,c.a-Math.PI/2,c.deck?c.y:undefined)
  const asks=await P.until(()=>/Varasta auto/.test(document.body.innerText),5000);await P.pic('before-'+what);id=await P.ev(id=>{let n=9,best=id;for(const c of test.ferryQueue.cars()){const d=Math.hypot(c.x-g.p.x,c.z-g.p.z);if(d<n){n=d;best=c.id}}return best},id);await P.use()
  const ok=await P.until(id=>g.G.rideId==='traffic:'+id,14000,id),left=!await P.until(id=>!test.ferryQueue.cars().some(c=>c.id===id),1500,id),me=await P.me()
  say(what+': '+(me.ride||c.type)+' is the player\'s, and no more in the queue',!!asks&&!!ok&&!left,{asks:!!asks,ride:me.ride,left});await sleep(1800);return ok&&id
}
// Where the way of a car is m further on.
const ahead=(P,id,m)=>P.ev(([id,m])=>{for(const o of test.ferryQueue.trips.values())for(const c of o.cars)if(c.id===id){const t=g.net.now()/1000,st=c.st||test.ferryQueue.planned(o,c,t,{}),w=R.wayFor(o,c,st.l,st.p||st.n?st:null),q=w.pose(Math.min(w.S,st.s+m),{});R.seen(o,st,t,q);return q}},[id,m])
const only=new Set(o.only.split(','))
try{
  const P=await join('Praami Paul',o.hand)
  if(only.has('walk')){
    await P.go(shore.x,shore.z);await P.clock(skewFor(40));await sleep(2500)
    const c=(await P.cars()).find(c=>c.l===undefined&&!c.deck&&c.v<.01&&c.real&&small(c)),[x,z]=side(c,-2.6);await P.put(x,z);await P.walk(c.a-Math.PI/2,1600)
    const me=await P.me(),f=Math.abs((me.x-c.x)*Math.cos(c.a)-(me.z-c.z)*Math.sin(c.a));say('a walker stops at a waiting car',f>.9&&f<1.9,f.toFixed(2)+' m from its middle')
  }
  if(only.has('fences'))for(const y of yards)if(!process.argv.includes('--yard')||o.yard===y.berth.harbour+':'+y.line){
    const at=quayPoint(y,24,y.foot*9.2);await P.go(at.x,at.z);await P.until(()=>test.ferryHarbours.here?.state,30000);await sleep(2500)
    const dep=departures(y.q,y.berth.end,Date.now()/1000+7200,1)[0].time,steps=[]
    for(let s=1;s<y.q.dock;s+=.4){const t=dep-y.q.dock+s,f=Array.from({length:y.q.ships.length},(_,k)=>ferry(y.q,k,t)).find(f=>f.doing==='kai'&&f.at===y.berth.end);if(f)for(const w of atBerth(f,t)){const u=quayFrame(y,w.x,w.z).u;if(u>6&&u<60)steps.push([w.x,w.z,w.id])}}
    const hits=await P.ev(async steps=>{const all=[],{extras}=await import('./props-rules.js');for(const t of g.town.tiles.values())for(const k of ['solids','railings'])if(t[k])all.push(...t[k].map(b=>({...b,of:k})));for(const [k,l] of extras.lists)if(k!=='ferry-bars')all.push(...l.map(b=>({...b,of:k})))
      const near=all.filter(b=>b&&b.w!=null&&b.d!=null&&b.w*b.d<900),out={};for(const [x,z,id] of steps)for(const b of near){if(Math.abs(b.x-x)>40||Math.abs(b.z-z)>40)continue;const c=Math.cos(b.a||0),s=Math.sin(b.a||0),dx=x-b.x,dz=z-b.z;if(Math.abs(dx*c-dz*s)<b.w/2&&Math.abs(dx*s+dz*c)<b.d/2&&(b.h==null||b.h>g.town.height(x,z)+.25)&&(b.base==null||b.base<g.town.height(x,z)+1.5)){const k=b.of+'_'+[b.w,b.d,b.h-g.town.height(b.x,b.z)].map(n=>n.toFixed(1)).join('x')+' '+b.x.toFixed(1)+','+b.z.toFixed(1);(out[k]??=new Set()).add(id)}}
      return {n:near.length,out:Object.entries(out).map(([k,v])=>[k,v.size])}},steps)
    say(y.name+' '+y.line+': the walkers go through nothing solid',steps.length>50&&hits.n>5&&!hits.out.length,{places:steps.length,solids:hits.n,through:hits.out.slice(0,6).map(([k,n])=>{const [x,z]=k.split(' ')[1].split(',').map(Number),q=quayFrame(y,x,z);return k+' u'+q.u.toFixed(1)+' v'+q.v.toFixed(1)+' by '+n})})
  }
  if(only.has('take')){
    await P.go(shore.x,shore.z);await P.clock(skewFor(20));await sleep(3000)
    const c=(await P.cars()).filter(c=>!c.deck&&c.v<.01&&c.real&&small(c)&&quayFrame(y,c.x,c.z).u>20).sort((a,b)=>quayFrame(y,a.x,a.z).u-quayFrame(y,b.x,b.z).u)[0];if(await take(P,c.id,'lane')){await P.gas(1300);await sleep(500);await P.pic('driven-lane');const a=await P.me();say('it drives',Math.hypot(a.x-c.x,a.z-c.z)>1,Math.hypot(a.x-c.x,a.z-c.z).toFixed(1)+' m');await P.until(()=>Math.abs(g.p.speed)<.3,9000);await P.use();await sleep(1500);say('and can be left',(await P.me()).ride==='')}
    // Ashore: they stop for who stands there, and then one is taken.
    await P.clock(skewFor(21));await sleep(2500)
    const d=await P.until(()=>test.ferryQueue.cars().find(c=>c.v>3&&!c.deck&&!['Van','Truck','Rig'].includes(c.type)&&c.real&&test.ferryHarbours.yards.some(y=>Math.hypot(y.berth.x-c.x,y.berth.z-c.z)<34)),40000)
    if(d){const {x,z}=await ahead(P,d.id,12+d.v*.9);await P.put(x,z,d.a+Math.PI);const s=await P.until(()=>test.ferryQueue.cars().find(c=>!c.deck&&c.v<.05&&Math.hypot(c.x-g.p.x,c.z-g.p.z)<9),9000);say('one that comes ashore stops for a person',!!s,s&&{v:s.v,stuck:s.stuck});await P.pic('ashore-stops');if(s)await take(P,s.id,'ashore')}else say('one comes ashore',false)
    // Out of it again: a press while the theft is still shown does nothing, so as a person would, once more.
    await sleep(800);let presses=0;while(presses<5&&(await P.me()).ride){presses++;await P.use();await sleep(1500)}say('and out of it',!(await P.me()).ride,presses+' presses')
    // At sea: aboard before the ramp goes up, and away with her.
    await P.clock(skewFor(y.q.dock-raise-6));await P.put(shore.x,shore.z);await sleep(3000)
    const e=(await P.cars()).find(c=>c.deck&&c.v<.01&&small(c)&&quayFrame(y,c.x,c.z).u<-15),[x,z]=side(e,-1.9);await P.put(x,z,0,e.y);await sleep(600)
    const sea=await P.until(()=>test.ferries.aboard?.doing==='merel',40000);await sleep(7000);const m=await P.ev(()=>[test.ferries.aboard?.doing,g.net.now()/1000]);say('at sea with the cars',!!sea||m[0]==='merel',(await P.cars()).filter(c=>c.deck).length+' on deck, '+m[0]+' '+(m[1]-base).toFixed(0)+' s after the timetable, waited for: '+!!sea)
    e.id=await take(P,e.id,'sea');if(e.id){const m=await P.me(),ride=await P.ev(id=>g.net.state['ride:traffic:'+id],e.id);say('it stays on the deck of the ship that sails',m.aboard!==''&&Math.abs(m.y-e.y)<.6,{aboard:m.aboard,y:m.y,deck:!!ride?.deck});await P.gas(350);await sleep(700);await P.pic('driven-sea');await P.use();await sleep(1500);say('left there it is on the deck',!!(await P.ev(id=>g.net.state['ride:traffic:'+id]?.deck,e.id)))}
  }
  if(only.has('block')){
    await P.go(shore.x,shore.z);await P.clock(skewFor(19));await sleep(1500)
    const d=await P.until(()=>test.ferryQueue.cars().find(c=>c.v>3&&!c.deck&&c.real&&test.ferryHarbours.yards.some(y=>Math.hypot(y.berth.x-c.x,y.berth.z-c.z)<30)),40000);if(!d)throw Error('nobody comes ashore: '+JSON.stringify((await P.cars()).map(c=>[c.i,c.l,c.v.toFixed(1),c.deck,c.real,c.is])));const {x,z}=await ahead(P,d.id,12+d.v*.9);await P.put(x,z,d.a+Math.PI)
    let least=9,stood=0;for(let k=0;k<50;k++){const m=await P.me(),l=await P.cars();for(const c of l)if(!c.deck&&c.v>.3){const f=-(m.x-c.x)*Math.sin(c.a)-(m.z-c.z)*Math.cos(c.a),s=Math.abs((m.x-c.x)*Math.cos(c.a)-(m.z-c.z)*Math.sin(c.a));if(s<1&&Math.abs(f)<8)least=Math.min(least,Math.abs(f))}stood=Math.max(stood,l.filter(c=>c.st?.l===3&&c.v<.05).length);await sleep(200)}
    const at=await P.me();await P.pic('block-person');say('a person in the way: the first stops and those behind it too',stood>=2&&Math.hypot(at.x-x,at.z-z)<.7,{stood,moved:Math.hypot(at.x-x,at.z-z).toFixed(2)})
    await P.put(shore.x,shore.z);const on=await P.until(id=>{const c=test.ferryQueue.cars().find(c=>c.id===id);return c&&c.v>3},8000,d.id);say('out of the way they go on',!!on,on?'':(await P.cars()).filter(c=>c.st).map(c=>[c.i,c.st.l,c.st.s.toFixed(0),c.v.toFixed(1),c.stuck.toFixed(1),c.lead,JSON.stringify(c.why)]));await sleep(6000);await P.pic('block-goes-on')
  }
  if(only.has('round')){
    await P.go(shore.x,shore.z);await P.clock(skewFor(2));await sleep(2500)
    const q=await P.ev(k=>{const c=test.ferryQueue.cars(),y=test.ferryHarbours.yards[k],o=R.other(y),m=test.ferryQueue.trips.get(c.find(c=>c.deck).trip)||[...test.ferryQueue.trips.values()].find(o=>o.y!==y),w=R.wayFor(m,m.cars[0],3);let s=0,q;for(;s<w.S;s++){q=w.pose(s,{});if(Math.hypot(q.x-y.berth.x,q.z-y.berth.z)>75&&Math.hypot(q.x-y.berth.x,q.z-y.berth.z)<78&&s>60)break}return q},y.i)
    await P.ev(q=>g.net.change({'ride:tee-ees':{type:'Estate',id:'tee-ees',x:q.x,z:q.z,a:q.a+.5,wear:0,tyres:0,color:0x7d3f4b}}),q);await P.clock(skewFor(12))
    let most=0,past=0,seen=0;const w=Date.now();while(Date.now()-w<75000){const l=await P.cars(),b=l.filter(c=>c.st?.l===3);most=Math.max(most,...b.map(c=>c.stuck));past=await P.ev(q=>test.ferryQueue.cars().filter(c=>c.st?.l===3&&c.st.o&&-(c.x-q.x)*Math.sin(q.a)-(c.z-q.z)*Math.cos(q.a)>7).length,q);if(past>0&&!seen){seen=1;await P.pic('round')}if(past>2)break;await sleep(400)}
    await P.pic('round-past');say('a car left in the road: they drive round it, one after another',past>2,{most:most.toFixed(0),past,tried:past?0:(await P.cars()).filter(c=>c.tried).map(c=>[c.i,c.type,c.v.toFixed(1),JSON.stringify(c.why),...c.tried.map(String)])});await P.ev(()=>g.net.change({'ride:tee-ees':null}))
  }
  if(only.has('late')){
    await P.go(shore.x,shore.z);await P.clock(skewFor(hours(y.q).open-20));await sleep(3000)
    const l=(await P.cars()).filter(c=>!c.deck&&c.v<.01&&quayFrame(y,c.x,c.z).u>20).sort((a,b)=>quayFrame(y,a.x,a.z).u-quayFrame(y,b.x,b.z).u),[a,b,c]=[l.at(-1),l.filter(q=>small(q)&&q!==l[0]&&Math.hypot(q.x-l.at(-1).x,q.z-l.at(-1).z)>7)[0],l[0]]
    await P.ev(id=>{const c=test.ferryQueue.trips;for(const o of c.values())for(const q of o.cars)if(q.id===id)g.net.change({['ride:traffic:'+id]:{type:q.type,id:'traffic:'+id,x:q.x,z:q.z,a:q.a,wear:3,tyres:0,color:q.color}},()=>{g.net.emit({stolen:id});g.town.steal(id)})},a.id)
    await take(P,b.id,'late');const [x,z]=side(c,0,4);await P.use();await sleep(1500);await P.ev(([x,z,a])=>g.net.change({'ride:tee-ees':{type:'Estate',id:'tee-ees',x,z,a:a+1.57,wear:0,tyres:0,color:0x7d3f4b}}),[x,z,c.a])
    await sleep((y.q.dock-raise-hours(y.q).open)*1000-20000);const now0=await P.cars(),lanes=[a,b,c].map(q=>q.plan[0]),free=l.filter(q=>!lanes.includes(q.plan[0]));say('those in the lanes beside are aboard',free.length>0&&free.every(q=>now0.some(n=>n.id===q.id&&n.deck)),free.length+' of '+l.length)
    await P.until(()=>test.ferryQueue.cars().some(c=>c.deck&&Math.abs(c.v)>=0&&c.trip),1000);await P.until(t=>g.net.now()/1000>t,120000,base+3);const now=await P.ev(()=>g.net.now()/1000),left=await P.cars();const gone=await P.ev(()=>test.ferryQueue.cars().filter(c=>c.deck).length);say('the ferry has sailed on time without the blocked one',now>base&&left.some(q=>!q.deck&&q.st?.n===1),{'s after the timetable':+(now-base).toFixed(1),'on deck':gone,ashore:left.filter(q=>q.st&&!q.deck).map(q=>[q.i,q.st.l,q.st.n])});await P.pic('late');await P.ev(()=>g.net.change({'ride:tee-ees':null}))
  }
  if(only.has('two')){
    await P.go(shore.x,shore.z);await P.clock(skewFor(45));const Q=await join('Praami Pille');await Q.clock(skewFor(45));await Q.go(shore.x+2,shore.z+2);const s=skewFor(45);await P.clock(s);await Q.clock(s);await sleep(2500)
    // Both at one moment: a page that still loads has drawn its last picture seconds ago.
    const same=async(A,B,what)=>{let l,m;for(let k=0;k<60;k++){[l,m]=await Promise.all([A.cars(),B.cars()]);if(l[0]&&m[0]&&Math.abs(l[0].t-m[0].t)<.3)break;await sleep(250)}const apart=l[0]&&m[0]?Math.abs(l[0].t-m[0].t):9;let most=0,n=0;const miss=[],off=[];for(const c of l){const q=m.find(q=>q.id===c.id);if(!q){if(Math.hypot(c.x-shore.x,c.z-shore.z)<150)miss.push(c.i);continue}n++;const d=(c.t-q.t)*(c.v+q.v)/2,e=Math.hypot(c.x-q.x+Math.sin(c.a)*d,c.z-q.z+Math.cos(c.a)*d);if(e>.6)off.push([c.i,c.type,q.type,c.plan.join(),q.plan.join(),[c.x-q.x,c.z-q.z].map(n=>n.toFixed(1)).join(),c.trip,q.trip,e.toFixed(1),c.v.toFixed(1),q.v.toFixed(1),c.lead,q.lead,c.st,q.st]);most=Math.max(most,e)}say(what,n>5&&apart<.3&&most<1.6&&!miss.length,{cars:n,'s apart':+apart.toFixed(2),'most m apart':most.toFixed(2),miss,off})}
    await same(P,Q,'two pages see the same cars')
    const l=(await P.cars()).filter(c=>!c.deck&&c.v<.01&&c.real&&small(c)),c=l[0],d=l[3];await P.ev(([id])=>{const q=test.ferryQueue.cars().find(c=>c.id===id);const car=[...test.ferryQueue.trips.values()].flatMap(o=>o.cars).find(c=>c.id===id).car;g.G.nudge(car,{vx:-Math.cos(q.a)*3,vz:Math.sin(q.a)*3,w:1.2,blow:4})},[c.id]);await sleep(3500)
    const moved=(await P.cars()).find(q=>q.id===c.id);say('a push moves it',Math.hypot(moved.x-c.x,moved.z-c.z)>.25,Math.hypot(moved.x-c.x,moved.z-c.z).toFixed(2)+' m');await take(P,d.id,'two');await sleep(1500);await same(P,Q,'the same after a push and a theft')
    say('the stolen one is a ride for the other',await Q.ev(id=>!!g.net.state['ride:traffic:'+id]&&!test.ferryQueue.cars().some(c=>c.id===id),d.id))
    const L=await join('Hiline Helmi');await L.clock(s);await L.go(shore.x-2,shore.z-2);await sleep(3500);await same(P,L,'who comes later sees the same');await L.pic('two-late');await sleep(45000);await same(P,L,'and still while they drive aboard');await P.pic('two')
  }
  for(const q of pages)say(q.name+': no errors on the page',!q.errors.length,q.errors.slice(0,3))
}catch(e){say('the check itself: '+(e.stack||e).slice(0,400),false)}finally{await browser.close()}
console.log(bad?bad+' wrong':'all well');process.exit(bad?1:0)
