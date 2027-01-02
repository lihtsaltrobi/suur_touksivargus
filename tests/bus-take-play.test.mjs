// B2443: a bus taken from beginning to end in node, by the game's own hooks and a held clock: every one of its people is there once at every
// moment, goes by a door and round the others, and what the server hears is what it allows.
import './page-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const {share,G,testObject}=await import('../public/game.js')
const {T,group}=await import('../public/art.js')
await import('../public/carjack.js');const {begin}=await import('../public/bus-take.js')
const {solid}=await import('../public/city.js'),B=await import('../public/bus-take-rules.js'),{lines,start,vehicleId,point}=await import('../public/transit.js')
const late=await import('../public/transit-late.js'),{acting}=await import('../public/acts.js'),{validState}=await import('../server/state.mjs'),{toLocal,toWorld}=await import('../public/carjack-rules.js')

const hooks=testObject().hooks.chain('frame').filter(h=>/^(bus-take|carjack)\.js/.test(h.at)),events=testObject().hooks.chain('event').filter(h=>/^bus-take\.js/.test(h.at)),keys=testObject().hooks.chain('key').filter(h=>/^bus-take\.js/.test(h.at))
let clock=1.8e12
const scene=new T.Scene(),r=lines([[1,'9','Lõpp',[0,0,1000,0,1000,0,1000,0],[20,500,1200,1900,2980]]])[0]
// A bus that stands at stop 1, and the player at its front door.
function street({walls=[],id=7,mood}={}){
  const root=new T.Group(),c=testObject().carjack,b=testObject().busTake;scene.add(root);c.scenes.clear();c.crowd.clear();b.scenes.clear();b.outs.clear();late.lates.clear();late.goners([])
  let k=100000;while(mood&&B.moodOf(vehicleId(r,k))!==mood)k++
  clock=(start(r,k)+late.stopTimes(r,k,1).came-start(r,k)+4)*1000
  const q=point(r,r.stops[1]),parts=[group(root)],v={id:vehicleId(r,k),r,dep:k,kind:1,x:q.x,y:0,z:q.z,a:q.a??0,speed:0,state:'wait',wait:9,next:2,open:true,parts,k:{title:'bus'}}
  late.put(r,k,late.next(r,k,null,{t:clock,on:1,until:clock+20e3}))
  const tile={cars:[],walkers:[],animals:[],traffic:[],ways:[]},at=toWorld(v,{x:2.2,z:-4.5}),state={},p={...at,y:0,a:v.a,room:'city',ride:'',look:0,profile:{},speed:0}
  const town={root,tiles:new Map([['0,0',tile]]),movers:[],changes:0,ground:0,about:tile,height:()=>0,onRoad:()=>false,seen:()=>true,water:()=>false,current:()=>tile,transit:{live:[v],network:{routes:[r]},clock:()=>clock/1000,pieces:()=>[]}}
  const net={id,online:true,rooms:{city:{values:state}},players:[],sent:[],delay:0,now:()=>clock,clock:()=>clock,get state(){return this.rooms.city.values},send(){},update(){},emit(e){this.sent.push(e)},
    change(c,ok,fail){const o={...this.state};for(const [k,q] of Object.entries(c))if(q===null)delete o[k];else o[k]=JSON.parse(JSON.stringify(k.startsWith('bus:')&&q.taken?{...q,until:clock+1e6}:q));assert.ok(validState('city',o),'the server takes it: '+JSON.stringify(c));this.rooms.city.values=o;ok?.()}}
  const w={others:[],wanted:0,crime:'',keys:new Set(),events:new EventTarget(),name:()=>'Mari',game:null}
  Object.assign(G,{walls,props:[],rides:[],officers:[],push:null,rescue:null,passenger:null,action:null,elapsed:(clock-1.8e12)/1000,actors:new Map([['me',new T.Group()]]),rideId:''})
  share({p,net,town,w,stats:{health:100,money:0},scene,outside:root,camera:new T.PerspectiveCamera(),acts:acting(root),witness:{crime(){}},talk:{held:new Map()},cover:{on:false},seats:{},ui:{},copter:{},pad:{},touch:{}})
  const step=(seconds,each)=>{for(let i=0;i<Math.round(seconds*60);i++){
    clock+=1000/60;G.elapsed+=1/60;p.moving=!!s.walks
    if(late.isGone(r,k))town.transit.live=[] // as town.update does
    for(const h of hooks)h.fn(1/60);root.updateMatrixWorld(true);each?.()}}
  const s={root,p,net,w,town,v,b,c,step,id:v.id,people:B.riders(v.id)};return s
}
const figures=s=>s.root.children.filter(o=>o.visible&&o.userData.joints&&o.parent)
function apart(s){
  const l=figures(s).map(f=>toLocal(s.v,f.position));if(!s.p.ride)l.push(toLocal(s.v,s.p))
  for(const [i,q] of l.entries()){
    if(Math.abs(Math.abs(q.x)-B.HALF)<.2&&Math.abs(q.z)<B.SIZE[1]/2)assert.ok(q.x>0&&B.DOORS.some(z=>Math.abs(z-q.z)<.6),'through the side at '+q.z.toFixed(2))
    for(let j=0;j<i;j++)assert.ok(Math.hypot(q.x-l[j].x,q.z-l[j].z)>.3,'one in another: '+JSON.stringify([q,l[j]]))
  }
}
for(const mood of ['scared','angry','pleading','holds'])test('taken, the driver '+mood+': all come out but one, each once, by the doors',()=>{
  const s=street({mood});let most=0;begin(s.v)
  s.step(16,()=>{apart(s);const n=figures(s).length;assert.ok(n>=most||most>=s.people.length,'nobody vanishes');most=Math.max(most,n);assert.ok(n<=s.people.length)})
  assert.equal(s.p.ride,'Bus');assert.equal(G.rideId,'bus:'+s.id);assert.equal(figures(s).length,s.people.length,'the driver and all riders but the one who stays')
  assert.ok(s.net.state['bus:'+s.id].taken);assert.ok(s.net.state['ride:bus:'+s.id]);assert.ok(late.gones.has(s.id),'the departure is gone');assert.equal(s.b.scenes.size,0);assert.ok(s.b.stay.who)
})
test('who stayed gets out at the next halt, once, and the others hear of it',()=>{
  const s=street({mood:'scared'});begin(s.v);s.step(16);const was=figures(s).length
  s.p.speed=8;for(let i=0;i<40;i++){s.p.x+=Math.cos(.3);s.p.z+=Math.sin(.3);s.step(1/60)}
  assert.equal(s.p.doors,undefined,'the doors shut as it goes');assert.equal(s.net.sent.length,0)
  s.p.speed=0;s.step(1);assert.equal(s.net.sent.length,0);s.step(3);assert.equal(s.net.sent.filter(e=>e.busout).length,1);assert.ok(s.p.doors)
  const now=figures(s).length;assert.ok(now<=was+1);assert.ok(figures(s).some(f=>Math.hypot(f.position.x-s.p.x,f.position.z-s.p.z)<6),'beside the bus');s.step(5);assert.equal(s.net.sent.length,1)
})
test('left before that: they get out too',()=>{
  const s=street({mood:'scared'});begin(s.v);s.step(16);s.p.ride='';G.rideId='';s.step(1);assert.equal(s.net.sent.filter(e=>e.busout).length,1)
})
test('broken off by walking away: nothing is left of it',()=>{
  const s=street({mood:'angry'});begin(s.v);s.step(.6);assert.ok(s.net.state['bus:'+s.id]);s.walks=true;s.step(.1);s.walks=false;s.step(1)
  assert.deepEqual(Object.keys(s.net.state),[]);assert.equal(s.p.ride,'');assert.equal(figures(s).length,0);assert.ok(!s.v.opened);assert.equal(s.b.own,null)
})
test('another page shows the same people from the record alone, and is put out of it when it sat inside',()=>{
  const a=street({mood:'holds'});begin(a.v);a.step(.5);const o=JSON.parse(JSON.stringify(a.net.state['bus:'+a.id])),T=a.b.scenes.get(a.id).T
  a.step(12-.5);const n=figures(a).length,places=figures(a).map(f=>[f.position.x,f.position.z]),at=clock;a.p.ride='';a.step(.1) // both pages are one module here: who stayed on the first one is out
  const s=street({mood:'holds',id:9});clock=o.at+400;G.elapsed=(clock-1.8e12)/1000;s.net.rooms.city.values={['bus:'+s.id]:o};s.w.others.push({id:7,x:s.p.x,y:0,z:s.p.z,a:0});s.p.x+=12
  G.passenger=s.v;s.step(T.take-.4+.05,()=>apart(s));assert.equal(G.passenger,null,'no passenger any more')
  s.net.rooms.city.values={['bus:'+s.id]:{...o,taken:clock,until:clock+1e6}};s.step((at-clock)/1000)
  assert.equal(figures(s).length,n);assert.equal(s.p.ride,'')
  for(const f of figures(s))assert.ok(places.some(([x,z])=>Math.hypot(x-f.position.x,z-f.position.z)<2),'at the same place')
})
test('whoever began it is gone: they are back in, and the bus goes on',()=>{
  const s=street({mood:'scared'}),o={id:s.id,at:clock,by:99,x:s.v.x,z:s.v.z,a:s.v.a,doors:7,from:[s.p.x,s.p.z,0]};s.net.rooms.city.values={['bus:'+s.id]:o};s.p.x+=12
  const T=B.times('scared',B.walkOf(B.wayFrom(toLocal(s.v,s.p))),false);let most=0,both=0;s.step(30,()=>{apart(s);const d=s.b.scenes.get(s.id)?.driver;most=Math.max(most,figures(s).length);if(d?.fig&&G.busHeld(s.id))both++})
  assert.ok(both>60,'the bus waits for its driver');assert.equal(s.b.scenes.size,0);assert.ok(![...s.c.crowd].some(m=>m.q.role==='busman'),'the driver is back at the wheel');assert.ok(!s.v.opened);assert.deepEqual(Object.keys(s.net.state),[])
})
test('a wall before a door: nobody comes out there; before the front one it cannot be taken',()=>{
  const s=street({mood:'scared'}),at=toWorld(s.v,{x:B.HALF+.9,z:B.DOORS[2]});G.walls=[solid(at.x,at.z,1,1,3)];begin(s.v);s.step(1)
  assert.equal(s.net.state['bus:'+s.id].doors&4,0);assert.ok(s.b.scenes.get(s.id).people.every(q=>q.at===null||q.door!==2))
  const q=street({mood:'scared'}),front=toWorld(q.v,{x:B.HALF+.9,z:B.DOORS[0]});G.walls=[solid(front.x,front.z,1,1,3)];begin(q.v);q.step(1);assert.deepEqual(Object.keys(q.net.state),[]);assert.equal(q.b.own,null)
})
