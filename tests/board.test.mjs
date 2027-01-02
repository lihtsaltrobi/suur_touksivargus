// B2453: the way to the door of a car that stands empty, and the whole of it played in node on a made-up street by the game's own hooks and a held clock.
import './page-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const {share,G,testObject}=await import('../public/game.js')
const {T,vehicle}=await import('../public/art.js'),{acting,doorFor,lengths}=await import('../public/acts.js')
const {board}=await import('../public/board.js'),B=await import('../public/board-rules.js'),R=await import('../public/carjack-rules.js')
const {openDoors}=await import('../public/car-doors.js'),{hulls}=await import('../public/thing-rules.js'),{cars}=await import('../public/car-types.js')
const {validState}=await import('../server/state.mjs')
const types=[...cars.map(c=>c.type),'Van','Truck','Rig','Tractor']

test('from wherever E is offered: to the nearer free door, round the car, in two seconds at the most, and never through it',()=>{
  for(const type of types){
    const d=doorFor({ride:type}),size=hulls[type].size,far=Math.max(3,size[1]/2+.9)
    for(let i=0;i<24;i++){
      const a=i/24*Math.PI*2,from={x:Math.sin(a)*far,z:Math.cos(a)*far};if(Math.abs(from.x)<size[0]/2+.3&&Math.abs(from.z)<size[1]/2+.3)continue
      const to=B.choose(from,d,size,()=>false),T=B.timesOf(to.way);assert.ok(T.walk<=2);assert.equal(to.wide,1);if(Math.abs(from.x)>1)assert.equal(to.side,Math.sign(from.x),type+' '+i)
      for(let t=0;t<=T.end;t+=.04){const q=R.taker(t,T,to.way,to.side);assert.ok(Math.abs(q.x)>size[0]/2+.18||Math.abs(q.z)>size[1]/2+.18,`${type}: through the car at ${t.toFixed(2)}`)}
    }
  }
})
test('a wall or a car at one door: the other one; something close: it opens less; hemmed in on both sides: none',()=>{
  const d=doorFor({ride:'Car'}),size=hulls.Car.size,at={x:-3,z:.5}
  assert.equal(B.choose(at,d,size,()=>false).side,-1);assert.ok(lengths.steal>1)
  const from={x:0,z:3},left=(x,z)=>x<-1.1&&Math.abs(z)<2;assert.equal(B.choose({x:-.2,z:3.2},d,size,left).side,1)
  const near=B.choose(from,d,size,(x,z)=>x>1.72||x<-1.1&&z<2);assert.equal(near.side,1);assert.ok(near.wide<1&&near.wide>=.5)
  assert.equal(B.choose(from,d,size,(x,z)=>Math.abs(x)>1.15&&z<2),null)
})
const hooks=testObject().hooks.chain('frame').filter(h=>/^board\.js/.test(h.at)),scene=new T.Scene();let clock=1.9e12
function street(){
  const root=new T.Group();scene.add(root);testObject().board.scenes.clear()
  const state={},p={x:3,y:0,z:1.5,a:0,room:'city',ride:'',look:0,profile:{}},tile={cars:[],walkers:[],animals:[],traffic:[],ways:[]}
  const town={root,tiles:new Map([['0,0',tile]]),movers:[],changes:0,ground:0,about:tile,height:()=>0,onRoad:()=>true,seen:()=>true,current:()=>tile,transit:{pieces:()=>[]}}
  const net={id:7,online:true,rooms:{city:{values:state}},players:[],now:()=>clock,clock:()=>clock,get state(){return this.rooms.city.values},emit(){},
    change(c,ok,fail){const v={...this.state};for(const [k,o] of Object.entries(c))if(o===null)delete v[k];else v[k]=JSON.parse(JSON.stringify(o));assert.ok(validState('city',v),'the server takes it: '+JSON.stringify(c));if(net.deaf)return fail?.();this.rooms.city.values=v;ok?.()}}
  const w={others:[],wanted:0,events:new EventTarget(),name:()=>'Mari',game:null},me=new T.Group();root.add(me)
  const acts=acting(root);Object.assign(G,{walls:[],props:[],rides:[],officers:[],push:null,rescue:null,elapsed:(clock+=1e4)/1000-1.8e9,actors:new Map([['me',me]]),rideId:''});G.parked.clear()
  share({p,net,town,w,stats:{health:100,money:0},scene,outside:root,camera:{position:new T.Vector3()},acts,talk:{held:new Map()},cover:{on:false},seats:{},ui:{},copter:{},pad:{},touch:{}})
  const v={id:'a1',type:'Car',x:0,z:0,a:0,wear:0,color:0x336699},actor=vehicle(root,'Car',0x336699);G.rides.push(v);G.parked.set(v.id,actor);state['ride:a1']=v
  let walks=false;const s={root,p,net,w,v,actor,acts,set walks(on){walks=on},step(seconds,each){for(let i=0;i<Math.round(seconds*60);i++){clock+=1000/60;G.elapsed+=1/60;p.moving=walks;for(const h of hooks)h.fn(1/60);acts.update(G.elapsed);each?.()}}}
  return s
}
test('E: the player runs to the door, it opens, and only then the car is theirs',()=>{
  const s=street(),{p,net,actor}=s;board(s.v);assert.equal(p.ride,'','not at once');assert.ok(net.state['getin:a1'])
  let took=0,most=0,last={x:p.x,z:p.z};const from=clock
  s.step(4,()=>{const far=Math.hypot(p.x-last.x,p.z-last.z);assert.ok(p.ride||far<.2,'no jump: '+far);last={x:p.x,z:p.z};if(openDoors(actor))most=Math.max(most,actor.getObjectByName('uks doorR').rotation.y);if(p.ride&&!took){took=clock-from;assert.ok(most>1.1,'the door is open by then')}})
  assert.equal(p.ride,'Car');assert.ok(took>700&&took<2600,took+' ms');assert.ok(!net.state['getin:a1']);assert.equal(net.state['ride:a1'].owner,7);assert.equal(testObject().board.scenes.size,0);assert.equal(openDoors(actor),0)
})
test('broken off by a step of one\'s own: the door shuts again and nothing is left in the state',()=>{
  const s=street();board(s.v);s.step(.7);assert.equal(openDoors(s.actor),2);s.walks=true;s.step(.05);s.walks=false;s.step(1)
  assert.equal(s.p.ride,'');assert.equal(openDoors(s.actor),0);assert.ok(!s.net.state['getin:a1']);assert.equal(testObject().board.scenes.size,0)
})
test('two at one car: the first one\'s word counts, and the other page shows their door',()=>{
  const s=street(),o={id:'a1',type:'Car',x:0,z:0,a:0,at:clock,by:9,side:-1,from:[-3,1,0],wide:1};s.w.others.push({id:9,x:-3,y:0,z:1,a:0,ride:''});G.actors.set(9,new T.Group())
  s.net.change({'getin:a1':o});board(s.v);assert.equal(testObject().board.own,null);let most=0;s.step(1.2,()=>{most|=openDoors(s.actor)});assert.equal(most,1,'the left one')
  s.net.change({'ride:a1':{...s.v,owner:9},'getin:a1':null});s.step(.1);assert.equal(G.boarding(s.net.state['ride:a1']),true,'it stays in sight till they sit in it');s.w.others[0].ride='Car';s.step(.1);assert.equal(testObject().board.scenes.size,0)
  // The server said no: nothing is left of it here.
  const t=street();t.net.deaf=true;board(t.v);return new Promise(r=>setTimeout(r,700)).then(()=>{t.step(1.5);assert.equal(t.p.ride,'');assert.equal(testObject().board.scenes.size,0)})
})
test('refused because something else in the city changed: asked again, and it goes on',async()=>{
  const s=street(),real=s.net.change;let no=2;s.net.change=(c,ok,fail)=>no-->0?fail?.():real.call(s.net,c,ok,fail)
  board(s.v);await new Promise(r=>setTimeout(r,400));assert.ok(s.net.state['getin:a1']);no=0
  let first=true;s.net.change=(c,ok,fail)=>{if(first&&c['ride:a1']){first=false;return fail()}real.call(s.net,c,ok,fail)}
  s.step(2);assert.equal(s.p.ride,'');await new Promise(r=>setTimeout(r,200));s.step(.5);assert.equal(s.p.ride,'Car')
})
test('someone who left in the middle is tidied away, and the server takes only whole words',()=>{
  const s=street(),o={id:'a1',type:'Car',x:0,z:0,a:0,at:clock,by:9,side:1,from:[3,1,0],wide:1};s.net.change({'getin:a1':o});s.step(14);assert.ok(!s.net.state['getin:a1']);assert.equal(openDoors(s.actor),0)
  assert.ok(B.validBoard('getin:a1',o));for(const bad of [{id:'b'},{type:'Yacht?'},{side:0},{wide:3},{by:'x'},{from:[90,0,0]},{at:null}])assert.ok(!B.validBoard('getin:a1',{...o,...bad}),JSON.stringify(bad))
})
