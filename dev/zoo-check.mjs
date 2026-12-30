// B2104: the zoo looked at and played in one headless browser, a part at a time (zoo.js):
//   node dev/zoo-check.mjs --url http://127.0.0.1:8623 --only look [--hour 12.1] [--season winter] [--shots dir] [--size 1280x720] [--at lovi,elevant]
// look: the gate and each enclosure from its visitors' side, how many draws each takes, the animals' heights over the ground. above: the whole
// from the air. walk: from the bus stop through the gate past every enclosure to the shop on foot, --by keys|touch|pad, --short only to the bears
// and back. fences: a walker pressed and jumping at every fence. events: without a ticket, in with the lions, the bucket, the gate at night. car: into every enclosure with a car, out again.
// two: a second player sees every animal where the first does. draws: what an enclosure costs with its animals in.
// A server with DEBUG=1; the hour is the zoo's own clock (test.zoo.pin), so --time is only the light.
import {parseArgs} from 'node:util'
import {mkdirSync,readFileSync} from 'node:fs'
import {launch,open,frame} from './shots.mjs'
import {plug,hand} from './pad-hand.mjs'
import * as Z from '../public/zoo-place.js'
import * as R from '../public/zoo-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string'},only:{type:'string',default:'look'},shots:{type:'string',default:'.debug/zoo'},size:{type:'string',default:'1280x720'},season:{type:'string',default:'summer'},hour:{type:'string',default:''},at:{type:'string',default:''},time:{type:'string',default:'13:00'},tag:{type:'string',default:''},by:{type:'string',default:'keys'},short:{type:'boolean',default:false}}})
const size=o.size.split('x').map(Number),phone=size[0]<900,sleep=ms=>new Promise(r=>setTimeout(r,ms));mkdirSync(o.shots,{recursive:true})
const {browser}=await launch(),wrap={newPage:async a=>(await browser.newContext(phone?{...a,hasTouch:true,isMobile:true}:a)).newPage()},bad=[]
const say=(ok,text)=>{console.log((ok?'ok   ':'BAD  ')+text);if(!ok)bad.push(text)}
const {page,errors,logs}=await open(wrap,o.url,{size,season:o.season,time:o.time,weather:'clear','no-freeze':true,hud:true,...o.by==='pad'&&{init:plug}},'zoo')
await page.evaluate(async()=>{window.g=await import('./game.js');window.Z=await import('./zoo-place.js');window.R=await import('./zoo-rules.js');setInterval(()=>{if(window.__cut.active())window.__cut.stop('shots');g.stats.health=g.p.health=100;g.w.wanted=0;g.p.input=g.net.now()},300);g.p.name='Mari'})
const go=(x,z,a=0)=>page.evaluate(([x,z,a])=>{g.w.warp(x,z,a);g.p.y=g.floor(x,z);g.net.update?.()},[x,z,a])
const built=(x,z)=>sleep(700).then(()=>page.waitForFunction(([x,z])=>test.town.current(x,z)?.built&&debug.ready()&&!test.loading.shown,[x,z],{timeout:180000})).then(()=>true,()=>false) // the loading screen comes a moment after the jump
const pin=(h,season=o.season)=>page.evaluate(([h,s])=>test.zoo.pin(h,s),[h,season])
const shot=async name=>{const f=o.shots+'/'+name+(o.tag?'-'+o.tag:'')+'.jpg';await page.screenshot({path:f,type:'jpeg',quality:86});console.log('     '+f)}
const fly=(x,y,z,yaw,pitch)=>page.evaluate(q=>debug.flyMode(true,q),{x,y,z,yaw,pitch}),land=()=>page.evaluate(()=>debug.flyMode(false))
await page.addStyleTag({content:'#debug,[id^=fly],.fly-help{visibility:hidden!important}'})
const ids=await page.evaluate(()=>Z.enclosures.map(q=>q.id)),want=o.at?o.at.split(','):ids
const parts={
  async look(){
    await go(-4224,1437);await built(-4224,1437);await pin(+o.hour||10.5);await sleep(1500)
    if(!o.at){const y=await page.evaluate(()=>g.floor(-4224,1437));await fly(-4232,y+3.6,1426,-2.68,.06);await sleep(2500);await shot('gate');await fly(-4236,y+4,1480,-.52,.08);await sleep(1200);await shot('inside-gate');await land()}
    for(const id of want){
      const q=await page.evaluate(id=>{const q=Z.enclosure(id);return {x:q.edge.x+q.edge.nx*3,z:q.edge.z+q.edge.nz*3,a:Math.atan2(q.edge.nx,q.edge.nz),feed:q.feed,n:q.kinds.length}},id)
      await go(q.x,q.z,q.a);say(await built(q.x,q.z),id+': the ground is there');await pin(+o.hour||q.feed+.12);await page.waitForFunction(id=>test.zoo.live.get(id)?.list.length,id,{timeout:60000}).catch(()=>{});await sleep(2600)
      const r=await page.evaluate(id=>{const l=test.zoo.live.get(id)?.list||[],q=Z.enclosure(id);return {all:l.length,seen:l.filter(m=>m.visible).length,out:l.filter(m=>m.visible&&!Z.within(q.ring,m.position.x,m.position.z)).length,up:l.map(m=>+(m.position.y-test.town.height(m.position.x,m.position.z)).toFixed(2))}},id)
      say(r.all===q.n&&!r.out,id+' '+JSON.stringify(r));const e=await page.evaluate(id=>{const q=Z.enclosure(id),e=q.edge;return [e.x+e.nx*5.5+e.nz*1.5,g.floor(e.x+e.nx*5.5,e.z+e.nz*5.5)+3.4,e.z+e.nz*5.5-e.nx*1.5,Math.atan2(e.nx,e.nz)]},id)
      await fly(...e,.22);await sleep(900);await shot(id);await land()
    }
  },
  async above(){
    await go(-4224,1500);await built(-4224,1500);await pin(+o.hour||11)
    for(const [name,x,y,z,yaw,pitch] of [['above-gate',-4224,95,1400,Math.PI,.62],['above-south',-4040,170,2480,0,.7]]){await go(x,z);await built(x,z);const h=await page.evaluate(([x,z])=>g.floor(x,z),[x,z]);await fly(x,h+y,z,yaw,pitch);await sleep(6000);await page.waitForFunction(()=>debug.ready(),null,{timeout:120000}).catch(()=>{});await sleep(1500);await shot(name);await land()}
  }
}
// ---- On foot. The way is found on the map of tests/zoo-map.json, round houses and enclosures, on the paths where there are any.
const map=JSON.parse(readFileSync(new URL('../tests/zoo-map.json',import.meta.url),'utf8')),pairs=a=>{const l=[];for(let i=0;i<a.length;i+=2)l.push([a[i],a[i+1]]);return l},G0=[-4720,1395],W=560,H=600,cell=2,cost=new Float32Array(W*H).fill(3),mark=(x,z,v)=>{const i=Math.round((x-G0[0])/cell),j=Math.round((z-G0[1])/cell);if(i>=0&&j>=0&&i<W&&j<H)cost[j*W+i]=v}
for(const [w,...l] of map.ways){const p=pairs(l);for(let i=1;i<p.length;i++){const n=Math.ceil(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));for(let k=0;k<=n;k++)mark(p[i-1][0]+(p[i][0]-p[i-1][0])*k/n,p[i-1][1]+(p[i][1]-p[i-1][1])*k/n,1)}}
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=G0[0]+i*cell,z=G0[1]+j*cell;for(const h of map.houses){if(Math.abs(h[0]-x)>90||Math.abs(h[1]-z)>120)continue;const p=pairs(h);if(!Z.replaced(p)&&(Z.within(p,x,z)||Z.toFence({ring:p},x,z)<1.7))cost[j*W+i]=0}const q=Z.enclosures.find(q=>Math.hypot(x-q.centre.x,z-q.centre.z)<q.r+3);if(q&&(Z.within(q.ring,x,z)||Z.toFence(q,x,z)<1.5))cost[j*W+i]=0;for(const [a,b,r] of [[Z.till.x,Z.till.z,3],[Z.shop.x+1.95,Z.shop.z,2.6],[Z.boards[0].x,Z.boards[0].z,2.2]])if(Math.hypot(x-a,z-b)<r)cost[j*W+i]=0;if(Z.boundary.some((b,k)=>k&&Z.toFence({ring:[Z.boundary[k-1],b]},x,z)<1.6)&&Math.hypot(x-Z.gate.x,z-Z.gate.z)>3)cost[j*W+i]=0}
function route([ax,az],[bx,bz]){
  const at=(x,z)=>{let i=Math.round((x-G0[0])/cell),j=Math.round((z-G0[1])/cell);for(let r=0;r<9;r++)for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++)if(cost[(j+v)*W+i+u])return (j+v)*W+i+u;return j*W+i},from=at(ax,az),to=at(bx,bz),d=new Float32Array(W*H).fill(1e9),by=new Int32Array(W*H).fill(-1),heap=[[0,from]];d[from]=0
  const done=new Uint8Array(W*H),put=e=>{let i=heap.push(e)-1;while(i&&heap[i>>1][0]>e[0]){heap[i]=heap[i>>1];i>>=1}heap[i]=e},take=()=>{const top=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let k=i*2;if(k===0)k=1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[k][0]>=e[0])break;heap[i]=heap[k];i=k}heap[i]=e}return top}
  while(heap.length){const [,c]=take();if(c===to)break;if(done[c])continue;done[c]=1;const ci=c%W,cj=c/W|0
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const i=ci+u,j=cj+v,n=j*W+i;if(!(u||v)||i<0||j<0||i>=W||j>=H||!cost[n]||u&&v&&(!cost[cj*W+i]||!cost[j*W+ci]))continue;const g=d[c]+Math.hypot(u,v)*(cost[c]+cost[n])/2;if(g<d[n]-1e-4){d[n]=g;by[n]=c;put([g+Math.hypot(i-to%W,j-(to/W|0)),n])}}}
  const l=[];for(let c=to;c>=0;c=by[c])l.unshift([G0[0]+c%W*cell,G0[1]+(c/W|0)*cell]);return l.length>1?l.filter((_,i)=>i%2===0||i===l.length-1):null
}
const h=o.by==='pad'?hand(page):null,cdp=o.by==='touch'?await page.context().newCDPSession(page):null
const thumb=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const go_on=async on=>{
  if(o.by==='keys')return on?(await page.keyboard.down('ShiftLeft'),await page.keyboard.down('KeyW')):(await page.keyboard.up('KeyW'),await page.keyboard.up('ShiftLeft'))
  if(o.by==='pad')return h.axes([0,on?-1:0])
  if(on){const y=size[1]-90;await thumb('touchStart',{x:90,y});await thumb('touchMove',{x:90,y:y-30});await thumb('touchMove',{x:90,y:y-60})}else await thumb('touchEnd')
}
const act=async()=>{if(o.by==='keys')return page.keyboard.press('KeyE',{delay:60});if(o.by==='pad')return h.press('X');const b=await page.locator('.act[data-key="KeyE"]').boundingBox();if(b)await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)}
const see=()=>page.evaluate(()=>({x:g.p.x,z:g.p.z,room:g.p.room,hint:g.G.action?.label||'',asks:test.question.open?.title||'',answers:test.question.open?.answers||[],ticket:!!test.zoo.view?.ticket,signs:test.zoo.view?.signs?.length||0,spot:test.zoo.spot,bucket:test.zoo.view?.bucket,win:document.querySelector('dialog[open]')?.id||'',modal:!!g.ui.modal}))
async function pick(re){
  const q=await see(),i=q.answers.findIndex(a=>re.test(a));if(i<0)return false
  if(o.by==='touch')await page.locator('#choose button').nth(i).tap({timeout:3000});else if(o.by==='pad')await h.answer(re);else await page.keyboard.press(String(i+1),{delay:50})
  await sleep(700);return true
}
// Holds the stick or the key and turns the head to the next point of the way, as a hand on the mouse does.
// The rails of a footbridge are not on that map: who is held by one goes round that spot.
async function walkTo(x,z,near=1.6){
  let went=0,r;for(let k=0;k<5;k++){r=await leg(x,z,near);went+=r.went;if(r.ok||!/stuck/.test(r.why))break;const [a,b]=r.for;mark(a,b,40);console.log('     '+r.why+', round it')}
  return {...r,went}
}
async function leg(x,z,near){
  const a=await see(),l=route([a.x,a.z],[x,z]);if(!l)return {ok:false,went:0,why:'no way'}
  l.push([x,z])
  await page.waitForFunction(()=>!g.down(),null,{timeout:15000}).catch(()=>{}) // a cyclist may have knocked one down: no key counts then
  await go_on(true)
  const r=await page.evaluate(([l,near])=>new Promise(done=>{
    let i=0,t0=performance.now(),best=1e9,since=t0,went=0,px=g.p.x,pz=g.p.z;const f=()=>{
      const [x,z]=l[i],d=Math.hypot(x-g.p.x,z-g.p.z),end=i===l.length-1;went+=Math.hypot(g.p.x-px,g.p.z-pz);px=g.p.x;pz=g.p.z
      if(d<(end?near:2.4)){if(end)return done({ok:true,went});i++;best=1e9;since=performance.now()}
      if(d<best-.2){best=d;since=performance.now()}
      if(performance.now()-since>7000)return done({ok:false,why:(g.down()?'knocked down ':'stuck ')+g.p.x.toFixed(1)+','+g.p.z.toFixed(1)+' for '+l[i],for:l[i],went})
      if(!g.ui.modal)g.p.a=Math.atan2(-(x-g.p.x),-(z-g.p.z));else since=performance.now()
      if(performance.now()-t0>400000)return done({ok:false,why:'too long',went});setTimeout(f,50)}
    f()}),[l,near]);await go_on(false);return r
}
Object.assign(parts,{
  async walk(){
    await go(-4269,1417);await built(-4269,1417);await pin(+o.hour||10.05);await sleep(1500);let went=0
    let r=await walkTo(Z.till.at.x+.6,Z.till.at.z,1);went+=r.went||0;say(r.ok,'from the stop through the gate to the till '+(r.why||''))
    await page.evaluate(()=>{const q=Z.till;g.p.a=Math.atan2(-(q.x-g.p.x),-(q.z-g.p.z));g.stats.money=Math.max(g.stats.money,50)});await sleep(600);let q=await see();say(/Osta pilet/.test(q.hint)||q.ticket,'the till offers a ticket: '+q.hint);await shot('till-'+o.by)
    if(!q.ticket){await act();await sleep(900);q=await see();say(/Leida/.test(q.asks),'Leida answers: '+q.asks+' '+q.answers.join(' | '));await shot('till-talk-'+o.by);await pick(/Osta pilet/);await sleep(900);q=await see();say(q.ticket,'the ticket is bought')}
    const left=o.short?[Z.enclosure('jaakaru')]:o.at?want.map(Z.enclosure):['jaakaru','kaamel','manul','elevant','irbis','tur','ninasarvik','lovi','pesukaru','leopard','tiiger'].map(Z.enclosure)
    for(const e of left){const a=e.at(.4,1.5);r=await walkTo(a.x,a.z,1.3);went+=r.went||0;await page.evaluate(([x,z])=>{g.p.a=Math.atan2(-(x-g.p.x),-(z-g.p.z))},[e.centre.x,e.centre.z]);await sleep(1300);q=await see();say(r.ok&&q.spot===e.id,e.id+' '+(r.why||'reached')+', boards read '+q.signs);if(o.short||e.id==='tur'||e.id==='irbis')await shot('walk-'+e.id+'-'+o.by)}
    if(o.short){const b=Z.boards[0];r=await walkTo(b.x+1.6,b.z,1.2);await page.evaluate(([x,z])=>{g.p.a=Math.atan2(-(x-g.p.x),-(z-g.p.z))},[b.x,b.z]);await sleep(500);q=await see();say(/plaan/.test(q.hint),'the plan: '+q.hint);await act();await sleep(1200);q=await see();say(q.win==='zooPlan','the plan opens');await shot('plan-'+o.by)
      if(o.by==='touch')await page.locator('#zooPlan .win-close').tap();else if(o.by==='pad')await h.press('B');else await page.keyboard.press('Escape');await sleep(600);q=await see();say(!q.win,'and shuts')}
    r=await walkTo(Z.shop.x-.2,Z.shop.z,1);went+=r.went||0;await page.evaluate(()=>{g.p.a=-Math.PI/2});await sleep(700);q=await see();say(r.ok&&/Mihkel/.test(q.hint),'the shop: '+q.hint+' '+(r.why||''));await act();await sleep(900);q=await see();say(/Mihkel/.test(q.asks),'Mägra-Mihkel answers: '+q.answers.join(' | '));await shot('shop-'+o.by);await pick(/Aitäh/);console.log('     '+Math.round(went)+' m on foot by '+o.by)
  },
  async fences(){
    await pin(+o.hour||12);let through=0,tried=0
    for(const id of want){const e=Z.enclosure(id),at=e.at(0,3);await go(at.x,at.z);await built(at.x,at.z);await built(e.centre.x,e.centre.z);await sleep(800);await page.keyboard.down('KeyW')
      const r=await page.evaluate(async id=>{
        const q=Z.enclosure(id),bad=[];let n=0;test.zoo.set&&0
        for(let i=0;i<q.ring.length;i++){const [a,b]=q.ring[i],[c,d]=q.ring[(i+1)%q.ring.length],l=Math.hypot(c-a,d-b),m=Math.max(1,Math.round(l/3))
          for(let k=0;k<=m;k++){const x=a+(c-a)*k/m,z=b+(d-b)*k/m;let nx=-(d-b)/l,nz=(c-a)/l;if(Z.within(q.ring,a+(c-a)/2+nx*.1,b+(d-b)/2+nz*.1)){nx=-nx;nz=-nz}
            g.p.x=x+nx*1;g.p.z=z+nz*1;g.p.y=g.floor(g.p.x,g.p.z);g.G.vy=0;g.p.a=Math.atan2(nx,nz);const t=performance.now()
            while(performance.now()-t<420){await new Promise(f=>setTimeout(f,30));if(g.p.y<g.floor(g.p.x,g.p.z)+.05&&performance.now()-t>120&&!g.G.vy)g.G.vy=5}
            n++;if(Z.insideOf(g.p.x,g.p.z)===q)bad.push([+x.toFixed(1),+z.toFixed(1)])}}
        return {n,bad}},id)
      await page.keyboard.up('KeyW');tried+=r.n;through+=r.bad.length;say(!r.bad.length,id+' fence pressed at '+r.n+' places, through at '+JSON.stringify(r.bad.slice(0,6)))}
    console.log('     '+tried+' places, '+through+' through')
  },
  async car(){
    await pin(12)
    for(const id of want){const q=Z.enclosure(id),c=R.plan(q).spots[8];await go(c[0],c[1]);await built(c[0],c[1]);await sleep(700)
      const got=await page.evaluate(async([x,z])=>{for(let i=0;i<5&&g.p.ride!=='Car';i++){await test.breakables.enter('Car',x,z,0,'zoo'+Math.random().toString(36).slice(2,7));await new Promise(r=>setTimeout(r,400))}g.p.x=x;g.p.z=z;return g.p.ride},c)
      if(id===want[0]){await sleep(3000);await shot('car-in');await act();await sleep(1800);let q=await see();say(/talitaja uksest/.test(q.hint),'out of the car first, then: '+q.hint);await act();await sleep(900);q=await see();say(!Z.insideOf(q.x,q.z),'and by the door, the car stays in');continue}
      const led=await page.waitForFunction(()=>!Z.insideOf(g.p.x,g.p.z),null,{timeout:45000,polling:300}).then(()=>true,()=>false),q1=await see(),ride=await page.evaluate(()=>g.p.ride);say(got==='Car'&&led&&ride==='Car',id+' with a car: led out in it to '+q1.x.toFixed(0)+','+q1.z.toFixed(0)+(ride?'':', the car gone'))
      if(id===want[1]){await shot('car');const at=[q1.x,q1.z];await page.keyboard.down('KeyS');await sleep(1800);await page.keyboard.up('KeyS');const m=await see();say(!ride||Math.hypot(m.x-at[0],m.z-at[1])>.5,'and it drives on')}
      await page.evaluate(()=>{g.p.ride='';g.G.rideId=''})}
  },
  async two(){
    const second=(await open(wrap,o.url,{size:[640,360],season:o.season,time:o.time,weather:'clear','no-freeze':true,hud:true},'zoo2')).page
    await second.evaluate(async()=>{window.g=await import('./game.js');window.Z=await import('./zoo-place.js');window.R=await import('./zoo-rules.js');setInterval(()=>{if(window.__cut?.active())window.__cut.stop('shots');g.p.input=g.net.now()},300)})
    const e=Z.enclosure('lovi');await go(...Object.values(e.at(2,3)));await second.evaluate(([x,z])=>{g.w.warp(x,z,0);g.p.y=g.floor(x,z)},Object.values(e.at(-3,4)));await built(e.sign.x,e.sign.z);await second.waitForFunction(()=>test.zoo.live.get('lovi')?.list.length,null,{timeout:180000});await pin(14.1);await sleep(2500)
    const read=p=>p.evaluate(()=>[...test.zoo.live].flatMap(([id,l])=>l.list.map((m,i)=>[id+i,m.visible,+m.position.x.toFixed(2),+m.position.z.toFixed(2),test.zoo.time()])))
    for(let k=0;k<4;k++){const [a,b]=await Promise.all([read(page),read(second)]),m=new Map(b.map(q=>[q[0],q]));let n=0,far=0;for(const q of a){const w=m.get(q[0]);if(w){n++;far=Math.max(far,Math.hypot(q[2]-w[2],q[3]-w[3]))}}say(n>=4&&far<1.6,n+' animals on both screens, at most '+far.toFixed(2)+' m apart, clocks '+(a[0][4]-b[0][4]).toFixed(2)+' city minutes apart');await sleep(2500)}
    await shot('two');await second.close()
  },
  async draws(){
    for(const id of want){const e=Z.enclosure(id),a=e.at(0,3);await go(a.x,a.z,Math.atan2(e.edge.nx,e.edge.nz));await built(a.x,a.z);await built(e.centre.x,e.centre.z);await pin(e.feed+.12);await sleep(2200)
      const r=await page.evaluate(id=>{const q=Z.enclosure(id),n={ground:0,boards:0,animals:0,other:0},is=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
        g.w.scene?.updateMatrixWorld?.();const root=g.scene||g.w.scene;root.traverse(o=>{if(!o.isMesh||!is(o))return;const e=o.matrixWorld.elements;if(/^Loomaaia /.test(o.name)){if(test.zoo.live.get(id).list.includes(o))n.animals++}else if(o.name==='Loomaaed'){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const c=o.geometry.boundingSphere;if(Math.hypot(c.center.x+e[12]-q.centre.x,c.center.z+e[14]-q.centre.z)<c.radius+q.r)n.ground++}else if(Math.hypot(e[12]-q.sign.x,e[14]-q.sign.z)<.5)n.boards++})
        return {...n,sum:n.ground+n.boards+n.animals,live:[...test.zoo.live.keys()],shown:[...test.zoo.live.values()].flatMap(l=>l.list).filter(m=>m.visible).length}},id)
      say(r.sum<=16,id+' '+JSON.stringify(r))}
    const top=await page.evaluate(async()=>(await import('./draw-cost.js')).costs(g.scene||g.w.scene,g.p).slice(0,6).map(q=>q.name+' '+q.draws));console.log('     dearest things there: '+top.join(', '))
  },
  async events(){
    // Without a ticket: the loudspeaker, then Priidik.
    await pin(12.3);const e=Z.enclosure('jaakaru'),a=e.at(3,4);await go(a.x,a.z);await built(a.x,a.z);await sleep(1500)
    let q=await see();if(!q.ticket){await page.waitForFunction(()=>test.zoo.watch.on,null,{timeout:60000,polling:200}).then(()=>say(true,'somebody without a ticket is noticed'),()=>say(false,'nobody notices'));await sleep(3500);await shot('priidik-comes');await page.waitForFunction(()=>/Priidik/.test(test.question.open?.title||''),null,{timeout:40000,polling:200}).then(()=>say(true,'Priidik asks for the ticket'),()=>say(false,'he never comes'));await sleep(500);await shot('priidik');await page.evaluate(()=>{g.stats.money=Math.max(g.stats.money,50)});await pick(/Lähen välja/);q=await see();say(Math.hypot(q.x-Z.gate.x,q.z-Z.gate.z)<8,'shown out by the gate')}
    // In with the lions, from the air; out by the door, and led out after a while.
    const l=Z.enclosure('lovi');await go(l.centre.x,l.centre.z);await built(l.centre.x,l.centre.z);await page.evaluate(([x,z])=>{g.p.x=x;g.p.z=z;g.p.y=g.floor(x,z)+14;g.G.vy=-1},[l.centre.x-8,l.centre.z-6]);await sleep(3500);q=await see();say(q.hint==='Mine talitaja uksest välja','in with the lions: '+q.hint);await page.evaluate(()=>{g.p.a=Math.atan2(-(Z.enclosure('lovi').sign.x-g.p.x),-(Z.enclosure('lovi').sign.z-g.p.z))});await sleep(500);await shot('with-lions')
    say(await page.evaluate(()=>test.zoo.notes.has('lovi')),'the board says who the new one is');await act();await sleep(900);q=await see();say(!Z.insideOf(q.x,q.z),'out by the keeper\'s door');const s=l.sign;await page.evaluate(([x,z])=>{g.p.x=x+3;g.p.z=z},[s.x,s.z]);await sleep(500)
    for(const id of ids){const t=Z.enclosure(id),c=R.plan(t).spots[8];await go(c[0],c[1]);await built(c[0],c[1]);await sleep(900);const was=await see(),r=await page.waitForFunction(()=>!test.zoo.set?.with&&!Z.insideOf(g.p.x,g.p.z),null,{timeout:40000,polling:300}).then(()=>true,()=>false),now=await see();say(r&&Math.hypot(now.x-t.keeper.x,now.z-t.keeper.z)<4,id+': whoever does nothing is led out ('+was.hint+')')}
    // The bucket.
    await pin(12.5);const b=Z.base;await go(b.x+Math.sin(b.a)*2.8,b.z+Math.cos(b.a)*2.8);await built(b.x,b.z);await sleep(2200);await page.evaluate(()=>{g.p.a=Math.atan2(-(Z.base.x-g.p.x),-(Z.base.z-g.p.z));g.G.promptAt=0});await sleep(400);q=await see();say(/Taimo/.test(q.hint),'Taimo: '+q.hint);await act();await sleep(900);await shot('taimo');await pick(/Otsin/);await sleep(900);q=await see();say(q.bucket==='asked','the hunt is on: '+q.answers.join(' | '));await shot('taimo-clue');await pick(/Lähen/)
    const id=await page.evaluate(()=>R.thief(test.zoo.time())),t=Z.enclosure(id),v=t.at(1.2,1.7);await go(v.x,v.z,Math.atan2(t.edge.nx,t.edge.nz));await built(v.x,v.z);await sleep(2200);q=await see();say(/ämber/.test(q.hint),id+' has it: '+q.hint);await shot('bucket');await act();await sleep(900);await shot('swap');const right=R.main(t).menu;await pick(new RegExp(R.menus.find(m=>m!==right),'i'));await sleep(700);q=await see();say(q.bucket==='asked'&&q.answers.length===2,'the wrong food is refused');await pick(/uuesti/);await pick(new RegExp('^'+right,'i'));await sleep(700);q=await see();say(q.bucket==='found','the right one gets it');
    await go(b.x+Math.sin(b.a)*2.8,b.z+Math.cos(b.a)*2.8);await built(b.x,b.z);await sleep(2500);await act();await sleep(1000);q=await see();say(q.bucket==='back','paid: '+q.answers.join(' | '));await pick(/Aitäh/)
    // The night: everybody in, the gate shut.
    await pin(22);await go(-4224,1436);await built(-4224,1436);await sleep(3000);await page.keyboard.down('KeyW');await page.evaluate(()=>{g.p.a=Math.PI});await sleep(2500);await page.keyboard.up('KeyW');q=await see();say(q.z<Z.gate.z,'the gate is shut at night ('+q.z.toFixed(1)+')');await shot('night-gate')
  }
})
try{for(const k of o.only.split(','))await parts[k]()}catch(e){say(false,String(e.message).slice(0,400))}
for(const e of new Set(errors))say(false,'page error: '+e.slice(0,300))
for(const [t,n] of logs)if(!/404|Failed to load|GPU stall|WebGL-|Program Info Log/.test(t))console.log('note '+n+'x '+t.slice(0,300))
await frame(page).catch(()=>{});await browser.close();console.log(bad.length?bad.length+' BAD':'all good');process.exit(bad.length?1:0)
