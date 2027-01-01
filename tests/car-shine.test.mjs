// B1537: cars with glass windows, lamps that light up in the evening, wheels with rims and more colours, all in the
// same meshes as before.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle} from '../public/art.js'
import {styles,standing,closeUps} from '../public/parked-cars.js'
import {lensGlow,skyIn,kindOf,hsl,glassy,PLAIN,GLASS,HEAD,TAIL,PAINT,OFF,RUNNING,BRAKING,lampState,withLamps,lampsOf,shareOf,lensCorners,LENS} from '../public/car-shine-rules.js'
import {carLight,setLight,noteLamps,lampsNow,lampClock} from '../public/car-shine.js'
import {paints,bodywork} from '../public/traffic.js'
import {parkedIn} from '../public/car-parks-rules.js'
import {daylightAt} from '../public/clock.js'
import {painted} from '../public/prims-art.js'
import '../public/patrol.js'

const at=hhmm=>lensGlow(1-daylightAt(+hhmm.slice(0,2)*60+ +hhmm.slice(3)))
test('by day only the middle of the headlamps is lit and the brake lamps, the rest comes on through the dusk and glows all night',()=>{
  for(const t of ['07:00','13:00','19:30']){const q=at(t);assert.ok(q.head===0&&q.tail===0&&q.core>.3&&q.core<1&&q.brake>=1,t)}
  for(const t of ['22:00','23:30','02:00','03:50'])assert.ok(at(t).head>.8&&at(t).core>1.5&&at(t).tail>.5,t)
  // A brake lamp is clearly brighter than a tail lamp at any hour.
  for(let n=0;n<=1;n+=.05){const q=lensGlow(n);assert.ok(q.brake>q.tail*2,String(n))}
  // Rising evenly in the dusk, without a jump.
  let last=0
  for(let m=1200;m<=1320;m+=5){const {head}=lensGlow(1-daylightAt(m));assert.ok(head>=last&&head-last<.25,String(m));last=head}
  assert.ok(at('20:30').head<at('21:15').head&&at('21:15').head<at('22:00').head)
  // The glass mirrors a light sky by day and a dark one at night.
  assert.ok(skyIn(1).every((v,i)=>v>skyIn(0)[i]*3))
  const four=n=>{const q=lensGlow(n);return [q.core,q.head,q.tail,q.brake]}
  for(const n of [1,0]){setLight(n,1-n);assert.deepEqual(carLight.carLamps.value.toArray(),four(n))}
})
test('B1772: a car nobody drives is dark; the state goes with each car, on its own or in a shared mesh',()=>{
  assert.deepEqual([lampState(false,false),lampState(false,true),lampState(true,false),lampState(true,true)],[OFF,OFF,RUNNING,BRAKING])
  // In one number with the share of a cross-fade, whole for a parked one.
  for(const share of [-1,-.5,-1/16,0,1/16,.5,1])for(const s of [OFF,RUNNING,BRAKING]){
    const n=Math.fround(withLamps(share,s));assert.equal(lampsOf(n),s);assert.ok(Math.abs(shareOf(n)-share)<1e-6)
  }
  assert.equal(withLamps(.25,OFF),.25)
  // On its own: noted on the actor each frame, handed over in the last row of the matrix, dark once no longer noted.
  const actor=new T.Group(),o=vehicle(actor,'Car',0x1f5fd6),mesh=o.children[0],told=()=>{mesh.onBeforeRender();return Math.floor(mesh.matrixWorld.elements[3]*2**32)}
  actor.updateMatrixWorld(true);assert.equal(told(),OFF)
  lampClock.tick++;noteLamps(actor,BRAKING);assert.equal(told(),BRAKING);assert.equal(lampsNow(actor),BRAKING)
  assert.equal(Math.fround(1+mesh.matrixWorld.elements[3]*3),1,'no position moves by it')
  lampClock.tick++;noteLamps(actor,RUNNING);assert.equal(told(),RUNNING)
  lampClock.tick++;assert.equal(told(),OFF)
})
test('B1772: each corner of a lamp knows where in its lens it is, a pair as two lenses, a strip across as one',()=>{
  const pane=(x0,x1)=>[x0,0,0, x1,0,0, x1,1,0, x0,0,0, x1,1,0, x0,1,0]
  const read=(coords)=>{
    const colors=coords.map(()=>1);lensCorners(coords,colors,0,coords.length/3)
    return Array.from({length:coords.length/3},(_,i)=>[Math.floor(colors[i*3+1]/2)/LENS-1,Math.floor(colors[i*3+2]/2)/LENS-1,colors[i*3+1]%2,colors[i*3+2]%2])
  }
  const pair=read([...pane(-.8,-.4),...pane(.4,.8)])
  assert.deepEqual(pair[0],[-1,-1,1,1]);assert.deepEqual(pair[2],[1,1,1,1]);assert.deepEqual(pair[6],[-1,-1,1,1]);assert.deepEqual(pair[7],[1,-1,1,1])
  const strip=read([...pane(-.8,0.1),...pane(.1,.8)])
  assert.equal(strip[0][0],-1);assert.ok(Math.abs(strip[1][0]-.125)<.04);assert.equal(strip[7][0],1)
  // Nothing outside the asked corners changes.
  const c=[...pane(0,1),...pane(0,1)],k=c.map(()=>.5);lensCorners(c,k,6,12);assert.ok(k.slice(0,18).every(v=>v===.5))
})
const v=(x,y,z)=>({x,y,z}),low=v(-1,0,-2.3),high=v(1,1.5,2.3)
test('a part is a lamp at the end of the body beside the plate, glass by its colour, paint by the body colour',()=>{
  const small=v(.4,.14,.06)
  assert.equal(kindOf(0xfff9e9,v(.61,.69,-2.2),small,low,high),HEAD)
  assert.equal(kindOf(0xfff9e9,v(0,.41,-2.26),small,low,high),PLAIN,'the plate')
  assert.equal(kindOf(0xfff9e9,v(.6,.6,-1),small,low,high),PLAIN,'a stripe along the side')
  assert.equal(kindOf(0xff3638,v(.6,.69,2.25),small,low,high),TAIL)
  assert.equal(kindOf(0xff2a34,v(0,.69,2.2),v(1.6,.07,.05),low,high),TAIL,'a light strip across the tail')
  assert.equal(kindOf(0xff3638,v(.6,.69,-2.2),small,low,high),PLAIN,'red at the front')
  assert.equal(kindOf(0xffad29,v(.8,.66,-2.25),small,low,high),PLAIN,'the indicator')
  assert.equal(kindOf(0xffffff,v(0,1.01,-.7),small,low,high,null,true),PLAIN)
  assert.equal(kindOf(0xffffff,v(0,1.01,-2.2),small,low,high,null,true),HEAD,'one lamp in the middle')
  for(const hex of glassy)assert.equal(kindOf(hex,v(0,1.1,0),v(1.8,.5,3),low,high),GLASS)
  assert.equal(kindOf(0xd42a2a,v(.6,.69,2.25),small,low,high,0xd42a2a),PAINT,'a red car is not a lamp')
  assert.deepEqual(hsl(0xff0000).map(n=>+n.toFixed(2)),[0,1,.5])
})
const kinds=geo=>{const c=geo.attributes.color,n=new Set();for(let i=0;i<c.count;i++)n.add(c.getX(i)<0?PAINT:Math.floor(c.getX(i)/2));return n}
const one=o=>{let g=null;o.traverse(m=>{if(m.isMesh&&!g)g=m.geometry});return g}
const count=geo=>(geo.index?geo.index.count:geo.attributes.position.count)/3
test('every car, van and patrol car has glass, head and tail lamps in its one baked mesh',()=>{
  for(const [type,body] of [['Car','Car'],['Sport','Sport'],['SUV','SUV'],['Estate','Estate'],['Coupe','Coupe'],['Crossover','Crossover'],['Wagon','Wagon'],['Saloon','Saloon'],['Pemm','Pemm'],['Laada','Laada'],['Aiksamm','Aiksamm'],['Aukude','Aukude'],['Toidujota','Toidujota'],['Tosla','Tosla'],['Hiiluks','Hiiluks'],['Fantoom','Fantoom'],['Van','Van'],['Car','Patrol'],['Van','PatrolVan']]){
    const o=vehicle(new T.Group(),type,0x1f5fd6,0,0,body),meshes=[];o.traverse(m=>{if(m.isMesh)meshes.push(m)})
    assert.equal(meshes.length,1,body);assert.equal(meshes[0].material,painted)
    const k=kinds(meshes[0].geometry)
    for(const want of [GLASS,HEAD,TAIL])assert.ok(k.has(want),body+' '+want)
    // The colours that are not a kind stay real colours.
    const c=meshes[0].geometry.attributes.color;for(let i=0;i<c.count;i++)assert.ok(c.getX(i)>=0&&c.getX(i)-2*Math.floor(c.getX(i)/2)<=1)
  }
  // A wreck has the same model but its lamps stay dark.
  const wreck=vehicle(new T.Group(),'Car',0x1f5fd6,3),body=[];wreck.traverse(m=>{if(m.isMesh&&m.geometry.attributes.color)body.push(m)})
  assert.ok(body.length&&body.every(m=>m.material!==painted&&m.material.vertexColors))
})
test('standing cars keep one mesh a style and stay within their triangle budget, with wheels and lamps from afar too',()=>{
  for(const type of styles){
    const g=new T.Group(),[q]=standing(g,[{x:0,y:0,z:0,a:0,type,color:0xffffff}]),far=q.mesh.geometry,close=closeUps(new T.Group()).meshes.get(type).geometry
    assert.equal(g.children.length,1)
    for(const want of [GLASS,HEAD,PAINT])assert.ok(kinds(far).has(want)&&kinds(close).has(want),type+' '+want)
    assert.ok(count(far)<300,type+' far '+count(far));assert.ok(count(close)<700,type+' close '+count(close))
    // The far wheels: a pale rim on a dark tyre at both ends of each axle.
    const c=far.attributes.color;let rims=0;for(let i=0;i<c.count;i++)if(Math.abs(c.getX(i)-new T.Color(0xc3ced8).r)<1e-6)rims++
    assert.equal(rims,4*4*3,type)
  }
})
test('cars come in many colours: white, silver, dark grey, black, blue, red, green and yellow, none too common',()=>{
  const family=hex=>{const [h,s,l]=hsl(hex);return l>.85&&s<.3?'white':s<.2?l>.6?'silver':l>.17?'grey':'black':h<15||h>340?'red':h<70?'yellow':h<170?'green':h<260?'blue':'other'}
  const car=new Set(paints.Car.map(family))
  for(const f of ['white','silver','grey','black','blue','red','green','yellow'])assert.ok(car.has(f),f)
  for(const [type,list] of Object.entries(paints))assert.ok(list.length>=4&&new Set(list).size===list.length,type)
  // A town's car park: many colours and no one colour on more than a fifth of the cars.
  const seen=new Map();let n=0
  for(let x=0;x<60;x++)for(let z=0;z<40;z++){const q=parkedIn({x:-4800+x*2.6,z:1900+z*5.3,a:0});if(!q)continue;n++;seen.set(q.color,(seen.get(q.color)||0)+1)}
  assert.ok(n>1000&&seen.size>=14,String(seen.size)) // (six kinds of the place, four to six paints each, B2131)
  assert.ok(Math.max(...seen.values())<n/5)
  // Plain cars in the traffic are no longer pastel.
  for(let i=0;i<300;i++){const {type,color}=bodywork('600,0,'+i);if(type==='Car')assert.ok(paints.Car.includes(color))}
})
