import test from 'node:test'
import assert from 'node:assert/strict'
import {shut,views,amount,door,fade,glide,shade,tone,mix} from '../public/cabin-rules.js'
import {hear} from '../public/whoosh-rules.js'
import {glassed,spaces} from '../public/reverb-rules.js'
import {update,status,listenFrom} from '../public/sound.js'

test('a car, a van, a truck and a tractor have a cabin; a scooter, a motorbike, a bike and a quad do not',()=>{
  for(const t of ['Car','Van','Truck','Tractor','Tank','Sport'])assert.ok(shut(t),t)
  for(const t of ['Bolt','Moto','Bike','Quad','Skate','Solo','Cargo','','Ski'])assert.ok(!shut(t),t)
})
test('the amount: inside view all of it, chase view part, on foot and on two wheels none, a door or window lets the street in',()=>{
  assert.equal(amount({ride:'Car',view:'inside'}),1)
  assert.equal(amount({ride:'Car',view:'chase'}),views.chase);assert.ok(views.chase>0&&views.chase<1)
  assert.equal(amount({ride:'Car'}),views.chase)
  for(const ride of ['','Bolt','Moto','Quad'])for(const view of ['inside','chase'])assert.equal(amount({ride,view}),0)
  assert.equal(amount({aboard:true,view:'inside'}),1);assert.equal(amount({aboard:true}),views.chase)
  assert.equal(amount({ride:'Car',view:'inside',door:1}),0)
  assert.ok(Math.abs(amount({ride:'Car',view:'inside',window:1})-.2)<1e-9)
  assert.ok(amount({ride:'Car',view:'inside',window:.5})>amount({ride:'Car',view:'inside',window:1}))
})
test('getting in: the door stays open until the player is in, shut by 0.95 s (a theft 0.8 s later)',()=>{
  assert.equal(door(0),1);assert.equal(door(.5),1);assert.equal(door(.95),0);assert.equal(door(5),0)
  assert.ok(door(.85)>0&&door(.85)<1);assert.equal(door(1.2,true),1);assert.equal(door(1.75,true),0)
  assert.equal(door(-1),0);assert.equal(door(NaN),0)
  let was=1;for(let t=0;t<2;t+=.05){const d=door(t);assert.ok(d<=was+1e-12);was=d}
})
test('the crossfade glides without a step: about 0.3 s to 95 %, and not past the target',()=>{
  let a=0,t=0
  while(a<.95){const b=glide(a,1,1/60);assert.ok(b-a<.2,'no jump');a=b;t+=1/60}
  assert.ok(t>.2&&t<.4,String(t));assert.ok(fade>0)
  assert.equal(glide(.4,1,0),.4);assert.ok(glide(.4,0,10)<1e-6&&glide(.4,0,10)>=0)
})
test('the mix: the engine loses its highs and a little level, the street goes duller and quieter, by octaves',()=>{
  const open=mix(0),cab=mix(1),half=mix(views.chase)
  assert.equal(open.engineHz,20000);assert.equal(open.streetHz,16000);assert.equal(open.engineGain,1);assert.equal(open.streetGain,1)
  assert.ok(Math.abs(cab.engineHz-1100)<1e-6&&Math.abs(cab.streetHz-700)<1e-6&&cab.engineGain===.75&&Math.abs(cab.streetGain-.4)<1e-9)
  assert.ok(half.engineHz<open.engineHz&&half.engineHz>cab.engineHz&&half.streetGain<1&&half.streetGain>.4)
  assert.ok(Math.abs(tone(.5,16000,700)-Math.sqrt(16000*700))<1e-6);assert.equal(shade(2,1,.4),.4);assert.equal(mix(-1).amount,0)
})
test('wind, road and rain follow the amount: open as on a scooter at 0, the old glass sound at 1',()=>{
  const at=cabin=>hear({ride:'Car',speed:20,rain:1,blow:1,cabin})
  assert.deepEqual(at(undefined),at(1))
  assert.ok(at(0).wind.gain>at(.5).wind.gain&&at(.5).wind.gain>at(1).wind.gain)
  assert.ok(at(1).rain.gain>at(0).rain.gain&&at(1).rain.hz<at(0).rain.hz)
  assert.deepEqual(hear({ride:'Moto',speed:20,cabin:1}),hear({ride:'Moto',speed:20,cabin:0}))
  assert.ok(Math.abs(glassed(spaces.tunnel,.5).wet-spaces.tunnel.wet*.65)<1e-9)
})
test('sound.js keeps one cabin mix and glides it when the view, the door or the ride changes',()=>{
  const p={x:0,y:0,z:0,ride:'',speed:0,moving:false}
  const run=(n,ear)=>{for(let i=0;i<n;i++)update(1/60,p,true,ear)}
  run(30,{});assert.equal(status().cabin.amount,0)
  p.ride='Car';run(1,{view:'inside'});assert.ok(status().cabin.amount<.2,'the door is open while getting in')
  run(120,{view:'inside'});assert.ok(status().cabin.amount>.97);assert.equal(status().door,0)
  run(1,{view:'chase'});assert.ok(status().cabin.amount>.8,'no step to the chase view');run(120,{view:'chase'})
  assert.ok(Math.abs(status().cabin.amount-views.chase)<.01)
  listenFrom({door:1});run(60,{view:'inside'});assert.ok(status().cabin.amount<.02);listenFrom(null)
  p.ride='';run(60,{});assert.ok(status().cabin.amount<.01)
  p.ride='Bolt';run(120,{view:'inside'});assert.equal(status().cabin.amount<1e-3,true)
  assert.equal(status().engines,0,'no audio context in node: no engine voice is built')
})
