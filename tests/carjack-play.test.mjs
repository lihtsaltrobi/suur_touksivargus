// B2426: the whole of it played in node on a made-up street, by the game's own hooks and a held clock: however a car comes into a player's hands,
// each person of it is there once at every moment, behind the glass or on the road.
import './page-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const {share,G,testObject,runSetup}=await import('../public/game.js')
const {T,vehicle}=await import('../public/art.js')
await import('../public/carjack.js');await import('../public/folk-play.js')
const {crash}=await import('../public/accident.js'),{peopleOf,temper,glassOf}=await import('../public/car-people-rules.js')
const {seatPeople}=await import('../public/car-shine.js'),{acting}=await import('../public/acts.js')
const {validState}=await import('../server/state.mjs')

const hooks=testObject().hooks.chain('frame').filter(h=>/^(carjack|accident|folk-play)\.js/.test(h.at)),events=testObject().hooks.chain('event').filter(h=>/^(carjack|rides|accident)\.js/.test(h.at))
const scene=new T.Scene();let clock=1.8e12
function street({by=7}={}){
  const root=new T.Group(),{carjack:c,accident:a}=testObject();scene.add(root);c.scenes.clear();c.crowd.clear();a.wrecks.clear()
  const tile={cars:[],walkers:[],animals:[],traffic:[],ways:[]},state={},p={x:-3,y:0,z:1.5,a:0,room:'city',ride:'',look:0,profile:{}}
  const town={root,tiles:new Map([['0,0',tile]]),movers:[],changes:0,ground:0,about:tile,height:()=>0,onRoad:x=>Math.abs(x)<5,seen:()=>true,current:()=>tile,street:()=>'Tänav',transit:{pieces:()=>[]},
    steal(id){for(const c of tile.cars)if(c.id===id){c.stolen=true;c.actor.removeFromParent()}}}
  const net={id:7,online:true,rooms:{city:{values:state}},players:[],sent:[],delay:0,now:()=>clock,clock:()=>clock,get state(){return this.rooms.city.values},send(){},emit(e){this.sent.push(e)},
    change(c,ok,fail){const v={...this.state};for(const [k,o] of Object.entries(c))if(o===null)delete v[k];else v[k]=JSON.parse(JSON.stringify(o));assert.ok(validState('city',v),'the server takes it: '+JSON.stringify(c));this.rooms.city.values=v;ok?.()}}
  const w={others:[],wanted:0,crime:'',events:new EventTarget(),name:()=>'Mari',game:null}
  Object.assign(G,{walls:[],props:[],rides:[],officers:[],push:null,rescue:null,elapsed:(clock+=1e4)/1000-1.8e9,actors:new Map([['me',{}]]),rideId:''})
  share({p,net,town,w,stats:{health:100,money:0},scene,outside:root,camera:{position:new T.Vector3()},acts:acting(root),witness:{crime(){}},talk:{held:new Map()},cover:{on:false},seats:{},ui:{},copter:{},pad:{},touch:{}})
  const add=(q,x=0,z=0,a=0)=>{const actor=vehicle(root,q.type,0x336699);actor.position.set(x,.08,z);actor.rotation.y=a;const car={color:0x336699,speed:0,stolen:false,crash:null,nearest:()=>3,joins:-1,...q,actor};seatPeople(actor,glassOf(car));tile.cars.push(car);return car}
  const step=(seconds,each)=>{for(let i=0;i<Math.round(seconds*60);i++){clock+=1000/60;G.elapsed+=1/60;p.moving=!!s.walks;if(G.push&&clock-G.push.at>250)G.push=null;for(const h of hooks)h.fn(1/60);root.updateMatrixWorld(true);each?.()}}
  const s={root,tile,p,net,w,town,add,step};return s
}
const figures=root=>root.children.filter(o=>o.visible&&o.userData.joints&&o.parent)
// Of a car that is the player's already: whoever waits behind them until they are in.
const seated=car=>car.stolen?(testObject().carjack.scenes.get(car.id)?.people.filter(q=>q.state==='in'&&!q.fig).length??0):[1,2,4,8].filter(b=>(car.actor.userData.people??0)>>8&b).length
// A car whose driver is of that mood, with those seats taken.
const ids=Array.from({length:4000},(_,i)=>'300,600,'+i)
const pick=(q,mood,seats=['driver'])=>ids.find(id=>{const all=peopleOf({id,...q});return all.map(v=>v.seat).join()===seats.join()&&temper(id,all[0])===mood})
const {begin}=await import('../public/carjack.js')
function counted(s,car){const all=peopleOf(car).length;return ()=>assert.equal(figures(s.root).length+seated(car),all,`${car.id}: ${figures(s.root).length} on the road and ${seated(car)} behind the glass, of ${all}`)}

for(const [what,q,seats] of [['a car',{type:'Car'},['driver']],['a full car',{type:'Car'},['driver','front','left']],['a taxi with a passenger',{type:'Car',taxi:true},['driver','right']],['a van',{type:'Van'},['driver']],['a lorry',{type:'Truck'},['driver','front']]])
  for(const mood of ['scared','angry','pleading','holds'])for(const side of [-1,1])test(`${what}, ${mood}, from the ${side<0?'left':'right'}: everybody is there once all the time`,()=>{
    const s=street(),car=s.add({id:pick(q,mood,seats),...q});s.p.x=side*3
    const was=glassOf(car);begin(car);const check=counted(s,car);let took=0
    s.step(6,()=>{check();if(car.stolen&&!took)took=clock})
    assert.ok(car.stolen,'it is the player\'s');assert.equal(s.p.ride,car.type);assert.ok(s.net.state['ride:traffic:'+car.id]);assert.ok(!Object.keys(s.net.state).some(k=>k.startsWith('jack:')))
    assert.equal(was>>8,peopleOf(car).reduce((n,v)=>n+{driver:1,front:2,left:4,right:8}[v.seat],0))
    s.step(4,check)
  })
test('after a crash: whoever stands beside the car is its driver, the only one, and the accident is over',()=>{
  const s=street(),car=s.add({id:pick({type:'Car'},'angry'),type:'Car'});crash(car,false)
  const check=counted(s,car);s.step(8,check);assert.equal(figures(s.root).length,1,'the driver is out');const f=figures(s.root)[0]
  begin(car);s.step(4,check);assert.ok(car.stolen);assert.deepEqual(figures(s.root),[f],'the same figure, still there');assert.ok(!s.net.state['crash:'+car.id])
})
test('just crashed, the driver not out yet: pulled out, and nobody else gets out for the accident',()=>{
  const s=street(),car=s.add({id:pick({type:'Car'},'scared'),type:'Car'});crash(car,false)
  s.step(.3);begin(car);s.step(10,counted(s,car));assert.ok(car.stolen);assert.equal(figures(s.root).length,1)
})
test('broken off by walking away: the doors shut, everybody is back in and the car drives on',()=>{
  const q={type:'Car'},s=street(),car=s.add({id:pick(q,'scared',['driver','front']),...q}),check=counted(s,car)
  begin(car);s.step(1.1,check);s.walks=true;s.step(.02,check);s.walks=false;s.step(3,check)
  assert.ok(!car.stolen&&!s.p.ride);assert.equal(figures(s.root).length,0);assert.equal(car.crash,null);assert.equal(car.joins,3);assert.equal(Object.keys(s.net.state).length,0)
})
test('one who fights: shoves the player off, gets out, hits and is hit; three blows and the car stands there for the taking',()=>{
  const q={type:'Car'},s=street(),car=s.add({id:pick(q,'fights'),...q}),check=counted(s,car),stats={health:100,money:0,armour:0};share({stats})
  begin(car);s.step(3,check);assert.ok(!car.stolen);const c=testObject().carjack,rec=s.net.state['jack:'+car.id];assert.ok(rec.fight,'everybody is told')
  s.step(5,check);assert.ok(stats.health<100,'he hits back');const f=figures(s.root)[0];assert.ok(Math.hypot(f.position.x-s.p.x,f.position.z-s.p.z)<1.6)
  const entry=[...testObject().folk.people];assert.equal(entry.length>0,true)
  begin(car);s.step(.1);assert.ok(!c.own,'not while he stands there')
  return import('../public/local-npcs.js').then(({locals})=>{
    const e=[...locals].find(e=>e.body===f);for(let i=0;i<3;i++){e.hit('blow',s.p);s.step(.7,check)}
    assert.ok(f.userData.laid);s.step(8,check)
    begin(car);s.step(.4,check);s.walks=true;s.step(.05,check);s.walks=false;s.step(4,check);assert.ok(!car.stolen&&s.net.state['jack:'+car.id].fight,'left again: it goes on standing there empty')
    begin(car);s.step(4,check);assert.ok(car.stolen)
  })
})
test('one who fights, and the player runs: he gets back in and drives on',()=>{
  const q={type:'Car'},s=street(),car=s.add({id:pick(q,'fights'),...q}),check=counted(s,car)
  begin(car);s.step(3,check);s.p.x=-30;s.step(14,check);assert.equal(figures(s.root).length,0);assert.equal(car.crash,null);assert.equal(seated(car),1);assert.equal(Object.keys(s.net.state).length,0)
})
test('another player\'s page shows the same, from the record alone, and lets it go when they have left',()=>{
  const q={type:'Car'},s=street(),car=s.add({id:pick(q,'scared',['driver','right']),...q}),check=counted(s,car)
  const o={id:car.id,type:'Car',x:0,z:0,a:0,at:clock,v:0,by:9,side:-1,from:[-3,1.5,0]};s.w.others.push({id:9,x:-3,y:0,z:1.5,a:0})
  s.net.change({['jack:'+car.id]:o});s.step(1.6,check)
  const ride={type:'Car',id:'traffic:'+car.id,x:0,z:0,a:0,wear:0,owner:9};s.net.rooms.city.values={['ride:traffic:'+car.id]:ride};for(const h of events)h.fn({stolen:car.id},9)
  s.step(4,check);assert.equal(figures(s.root).length,2)
  const t=street(),other=t.add({id:pick(q,'scared'),...q});t.net.change({['jack:'+other.id]:{...o,id:other.id,at:clock}});t.step(20,counted(t,other))
  assert.equal(other.crash,null);assert.equal(Object.keys(t.net.state).length,0,'nobody came back to it')
})
test('of two who grab it the later one gets nothing',()=>{
  const q={type:'Car'},s=street(),car=s.add({id:pick(q,'angry'),...q})
  s.net.change({['jack:'+car.id]:{id:car.id,type:'Car',x:0,z:0,a:0,at:clock,v:0,by:9,side:1,from:[3,1.5,0]}});s.step(.1);begin(car);assert.ok(!testObject().carjack.own)
})
test('a car close beside it: who gets out stays off it; no room for the door at all on either side: nothing is begun',()=>{
  const q={type:'Car'},s=street(),car=s.add({id:pick(q,'angry'),...q}),check=counted(s,car);s.add({id:ids[9],type:'Car'},-3.5)
  begin(car);s.step(5,()=>{check();for(const f of figures(s.root))assert.ok(Math.abs(f.position.x+3.5)>1.0||Math.abs(f.position.z)>2.3,'in the other car at '+f.position.x.toFixed(2))});assert.ok(car.stolen)
  const t=street(),shut=t.add({id:pick(q,'angry'),...q});t.add({id:ids[9],type:'Car'},-2.3);t.add({id:ids[10],type:'Car'},2.3);begin(shut);assert.ok(!testObject().carjack.own&&!Object.keys(t.net.state).length)
})
test('a moving car stops first, and its driver goes down for a moment',()=>{
  const q={type:'Car'},s=street(),car=s.add({id:pick(q,'angry'),...q,speed:7}),check=counted(s,car);s.p.z=-3
  begin(car);s.step(1.3);assert.ok(car.actor.position.z<-3.5);let laid=false;s.step(5,()=>{check();laid||=figures(s.root).some(f=>f.userData.laid)});assert.ok(car.stolen&&laid)
})
test('a police officer: out of the car, one of them, and after the player',()=>{
  const q={type:'Car',police:true},s=street(),car=s.add({id:ids[5],...q});begin(car);s.step(4)
  assert.ok(!car.stolen);assert.equal(figures(s.root).length,0,'the chase has them now');assert.equal(seated(car),0);assert.ok(s.w.wanted>0)
  s.step(1);begin(car);s.step(3);assert.ok(car.stolen);assert.equal(figures(s.root).length,0)
})
