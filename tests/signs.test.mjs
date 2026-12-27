// B977: traffic signs from the map and by the rules (server/signs.mjs, public/signs-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {kindsOf,maxspeedOf,parkOf,packPoints,signsAt,lay} from '../server/signs.mjs'
import {SIGN,PLACE,junctionSigns,priority,armsOf,limitSpots,onewaySpots,parkSpots,pointSpots,settle,poles,spotAt,kerbSpot,
  holds,mainComing,leadCar,plateLimit,STAND,GAP,CROSSING_TOP,onArm} from '../public/signs-rules.js'
import {network} from '../public/traffic.js'
import {stopLines} from '../public/jams-rules.js'
import {clearance} from '../public/spacing.js'
import {limitAt,mappedAt,mappedNear} from '../public/speeding-rules.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
// A 10 m main street east-west through x=0 and a 5.5 m side street coming down to it from the north (-z), a T.
const main={line:[[-150,0],[0,0],[150,0]],width:10,oneway:false,lanes:0,name:'Pikk'}
const side={line:[[0,-120],[0,0]],width:5.5,oneway:false,lanes:0,name:'Lühike'}
const near=(p,x,z,r=1)=>Math.hypot(p.x-x,p.z-z)<r

test('B977: OSM tags give the signs; maxspeed and parking bans are read; a tile gets the nodes within reach',()=>{
  assert.deepEqual(kindsOf({highway:'give_way'}),[SIGN.give])
  assert.deepEqual(kindsOf({highway:'stop'}),[SIGN.stop])
  assert.deepEqual(kindsOf({highway:'give_way',traffic_sign:'EE:222'}),[SIGN.stop],'a stop sign is the give way and more')
  assert.deepEqual(kindsOf({traffic_sign:'EE:311;EE:372'}),[SIGN.noEntry,SIGN.noPark])
  assert.deepEqual(kindsOf({traffic_sign:'no_stopping'}),[SIGN.noStop])
  assert.deepEqual(kindsOf({traffic_sign:'EE:550'}),[SIGN.oneway])
  assert.deepEqual(kindsOf({traffic_sign:'maxspeed',maxspeed:'30'}),[],'a limit comes from the street, never from a node')
  assert.deepEqual(kindsOf({traffic_sign:'city_limit'}),[])
  assert.equal(maxspeedOf('30'),30);assert.equal(maxspeedOf('EE:urban'),50);assert.equal(maxspeedOf('EE:rural'),90)
  assert.equal(maxspeedOf('30 mph'),null);assert.equal(maxspeedOf('signals'),null);assert.equal(maxspeedOf(undefined),null)
  assert.deepEqual(parkOf({'parking:both:restriction':'no_stopping'}),[2,2])
  assert.deepEqual(parkOf({'parking:left:restriction':'no_parking','parking:right':'lane'}),[0,1])
  const tiles=packPoints([[10,20,SIGN.give],[10,20,SIGN.give],[400,5,SIGN.stop]])
  assert.deepEqual(tiles['0,0'],[100,200,SIGN.give],'the same sign twice is one')
  assert.deepEqual(signsAt(0,0,tiles),[[10,20,SIGN.give]],'400 m away is out of reach')
  assert.deepEqual(signsAt(1,0,tiles).map(p=>p[2]),[SIGN.stop])
})

test('B977: the mapped limits and bans are laid along a street, the way it runs',()=>{
  const way={line:[[0,0],[200,0]],width:7}
  // The mapped road runs back along the first 100 m, 30 km/h, no stopping on its right (the street's left).
  const road={kmh:30,park:[2,0],line:[[100,.4],[0,.4]]}
  lay([way],()=>[road])
  assert.equal(way.limits.length,1)
  const [a,b,v]=way.limits[0]
  assert.ok(a===0&&Math.abs(b-100)<=4&&v===30,JSON.stringify(way.limits))
  assert.deepEqual(way.park.map(r=>r[2]),[2<<2],'the road\'s right is the street\'s left')
  assert.equal(mappedAt(way,50),30);assert.equal(mappedAt(way,150),null)
  const narrow={line:[[0,0],[200,0]],width:4};lay([narrow],()=>[road]);assert.equal(narrow.limits,undefined,'a lane is no car street')
})

test('B977: the side road gives way to the main road; equal streets and junctions with lights get no sign',()=>{
  const nodes=network([main,side])
  const {signs,rules}=junctionSigns(nodes)
  assert.equal(signs.length,1);assert.equal(rules.length,1)
  assert.equal(signs[0].kind,SIGN.give);assert.equal(signs[0].osm,false)
  // Coming south (+z) the traffic's right is -x: the sign on the west kerb before the junction, facing north.
  const s=onArm(signs[0],0,PLACE.kerb)
  assert.ok(s.x<-side.width/2&&s.x>-side.width/2-1.2&&s.z<-main.width/2,JSON.stringify(s))
  assert.ok(Math.abs(Math.sin(s.a))<1e-9&&Math.cos(s.a)<0,'it faces -z, towards the cars coming')
  assert.equal(rules[0].points.length,1)
  assert.ok(rules[0].points.every(q=>q.z<-main.width/2&&q.x<0&&q.x>-side.width/2),'the stop point in the side road\'s lane')
  // Equal streets: the rule of the right hand, no sign.
  assert.equal(junctionSigns(network([main,{...side,width:10}])).signs.length,0)
  // Only 1 m narrower: no sign either.
  assert.equal(junctionSigns(network([main,{...side,width:9}])).signs.length,0)
  // A main road by class wins over a wider street.
  const arms=armsOf(network([{...main,width:8,name:'Narva mnt'},{...side,width:9}]),'0,0')
  assert.equal(priority(arms).minor.length,1)
  // At a junction with lights there are none.
  assert.equal(junctionSigns(nodes,[{x:0,z:0,box:8}]).signs.length,0)
  // And none at a node the tile does not own.
  assert.equal(junctionSigns(nodes,[],()=>false).signs.length,0)
})

test('B977: a stop or give way node from the map goes to its arm and wins',()=>{
  const nodes=network([main,side])
  const stop=junctionSigns(nodes,[],()=>true,[[1,-12,SIGN.stop]])
  assert.equal(stop.signs.length,1);assert.equal(stop.signs[0].kind,SIGN.stop);assert.equal(stop.signs[0].osm,true)
  assert.equal(stop.rules[0].kind,SIGN.stop)
  // A give way mapped on the main road's arm: that arm gives way, as the map says (the side road keeps its own).
  const odd=junctionSigns(nodes,[],()=>true,[[30,2,SIGN.give]])
  assert.equal(odd.signs.length,2)
  // One far from any junction is left out.
  assert.equal(junctionSigns(nodes,[],()=>true,[[0,-100,SIGN.stop]]).signs[0].kind,SIGN.give)
})

test('B977: speed limit signs where the limit changes, the number the fine uses; none for the implied town 50',()=>{
  const a={line:[[-300,0],[0,0]],width:7},b={line:[[0,0],[900,0]],width:7,limits:[[0,900,70]]}
  const town=()=>50,nodes=network([a,b])
  const list=limitSpots([a,b],nodes,town)
  const into=list.filter(s=>s.way===b&&s.dir===1)
  assert.deepEqual(into.map(s=>[s.value,Math.round(s.s)]),[[70,8],[70,508]],'a change sign 8 m in and a repeater 500 m on')
  // Back from 70 into the unmapped street: its 50 is the default, implied.
  assert.equal(list.filter(s=>s.way===a).length,0)
  // The number is the limit the fine uses there.
  assert.equal(limitAt({road:true,town:true,mapped:mappedNear([a,b],100,1)}),70)
  assert.equal(limitAt({road:true,town:true,mapped:mappedNear([a,b],-100,1)}),50)
  // Two defaults meet (the town ends): no sign.
  const c={line:[[0,0],[400,0]],width:7},d={line:[[400,0],[800,0]],width:7}
  assert.equal(limitSpots([c,d],network([c,d]),x=>x<400?50:90).length,0)
  // A change within a street, both ways; a 50 stretch is not repeated.
  const e={line:[[0,0],[1200,0]],width:7,limits:[[0,600,30],[600,1200,50]]}
  const both=limitSpots([e],network([e]),town)
  assert.deepEqual(both.map(s=>[s.value,s.dir,Math.round(s.s)]).sort(),[[30,-1,592],[50,1,608]])
  assert.equal(plateLimit(35),30);assert.equal(plateLimit(50),50)
})

test('B977: a one-way street gets 550 where it starts and no entry at its far end; not a dual carriageway or a ring',()=>{
  const one={line:[[0,0],[0,100]],width:6,oneway:true,lanes:1}
  const cross=z=>({line:[[-80,z],[0,z],[80,z]],width:7})
  const ways=[one,cross(0),cross(100)],list=onewaySpots(ways,network(ways))
  assert.deepEqual(list.map(s=>[s.kind,s.dir,s.s]),[[SIGN.oneway,1,6],[SIGN.noEntry,-1,94]])
  const entry=kerbSpot(one,6,1),noEntry=kerbSpot(one,94,-1)
  assert.ok(entry.x<0&&Math.cos(entry.a)<-.99,'550 right of the traffic going +z, facing it')
  assert.ok(noEntry.x>0&&Math.cos(noEntry.a)>.99,'311 right of those who would come in from the far end, facing them')
  // The other half of a dual carriageway beside it: none.
  const back={line:[[12,100],[12,0]],width:6,oneway:true,lanes:1}
  const dual=[one,back,cross(0),cross(100)]
  assert.equal(onewaySpots(dual,network(dual)).length,0)
  // The street goes on two-way under the same name: the end of the one-way too.
  const named={...one,name:'Uus'},on={line:[[0,100],[0,200]],width:6,name:'Uus'}
  const w2=[named,cross(0),on,{line:[[0,100],[80,100]],width:7}]
  assert.deepEqual(onewaySpots(w2,network(w2)).map(s=>s.kind),[SIGN.oneway,SIGN.noEntry,SIGN.onewayEnd])
  // A one-way that ends where nothing goes on (the data ends): no no-entry.
  const w3=[one,cross(0)]
  assert.deepEqual(onewaySpots(w3,network(w3)).map(s=>s.kind),[SIGN.oneway])
})

test('B977: parking bans and the map\'s other sign nodes stand on the right side for their traffic',()=>{
  const way={line:[[0,0],[100,0]],width:7,park:[[10,90,2|1<<2]]}
  assert.deepEqual(parkSpots([way]).map(s=>[s.kind,s.dir,s.s]),[[SIGN.noStop,1,12],[SIGN.noPark,-1,88]])
  // Beside a two-way street: south of it (+z) is the right of the traffic going +x, north of it that of those going -x.
  const p=pointSpots([[50,6,SIGN.noPark],[50,-6,SIGN.noStop]],[way])
  assert.deepEqual(p.map(s=>[s.kind,s.dir]),[[SIGN.noPark,1],[SIGN.noStop,-1]])
})

test('B977: placed on the kerb, off what is in the way, one per direction within 15 m, several on one pole at 2.1 m and up',()=>{
  const way={line:[[0,0],[100,0]],width:7}
  // Traffic going +x: its right is +z.
  const s=spotAt(50,0,1,0,7)
  assert.ok(Math.abs(s.z-(3.5+PLACE.kerb))<1e-9&&Math.abs(s.x-50)<1e-9)
  // The first spot is taken: it moves back towards where its traffic comes from.
  const placed=settle([{kind:SIGN.noPark,way,dir:1,s:50}],(x,z)=>x<49.5)
  assert.equal(placed.length,1);assert.ok(placed[0].x<49.5&&placed[0].x>=45)
  assert.equal(settle([{kind:SIGN.noPark,way,dir:1,s:50}],()=>false).length,0,'nowhere free: none')
  // Two of a kind and direction within 15 m: one. The other direction keeps its own.
  const two=settle([{kind:SIGN.noPark,way,dir:1,s:50},{kind:SIGN.noPark,way,dir:1,s:60},{kind:SIGN.noPark,way,dir:-1,s:55}],()=>true)
  assert.equal(two.length,2)
  // A give way and a limit together share a pole, the give way on top, the lowest plate's lower edge 2.1 m up.
  const list=poles([{kind:SIGN.limit,value:30,x:0,z:0,a:0},{kind:SIGN.give,x:1,z:.2,a:.1},{kind:SIGN.give,x:1,z:0,a:Math.PI}])
  assert.equal(list.length,2)
  const [shared]=list
  assert.deepEqual(shared.plates.map(p=>p.kind),[SIGN.give,SIGN.limit])
  const low=Math.min(...shared.plates.map(p=>p.y))-PLACE.plate/2
  assert.ok(low>=2.1-1e-9&&low<=2.5,'2.1 to 2.5 m to the lower edge')
  assert.ok(shared.plates[0].y>shared.plates[1].y&&shared.top>shared.plates[0].y+PLACE.plate/2)
  // By a crossing's sign 611 facing the same way: on its pole, above it.
  const [onCrossing]=poles([{kind:SIGN.give,x:0,z:0,a:0}],[{x:.8,z:.3,a:.05}])
  assert.equal(onCrossing.base,1);assert.ok(onCrossing.x===.8&&onCrossing.plates[0].y-PLACE.plate/2>CROSSING_TOP)
})

// Cars as signals.js passes them. The side road comes south (+z) to the line; a car facing +z has yaw PI.
const car=(id,x,z,yaw,speed)=>({id,x,z,yaw,speed})
test('B977: a car stops at the stop sign, then goes when the main road is clear; at give way it only yields',()=>{
  const {rules:[give]}=junctionSigns(network([main,side]))
  const {rules:[stop]}=junctionSigns(network([main,side]),[],()=>true,[[0,-12,SIGN.stop]])
  const line=stop.line,at=d=>line.z-d // d m before the line
  assert.equal(holds(give,[],0),false,'nothing comes: give way lets go')
  assert.equal(holds(stop,[],0),true,'a stop sign stands for the next car')
  // A car on the main road coming from the east (-x) at 10 m/s, 30 m out: 3 s away.
  const coming=car(9,30,-2.5,Math.PI/2,10)
  assert.ok(mainComing(give,[coming]));assert.equal(holds(give,[coming],0),true)
  assert.equal(holds(give,[car(9,30,-2.5,-Math.PI/2,10)],0),false,'one going away does not count')
  assert.equal(holds(give,[car(9,30+GAP*10+5,-2.5,Math.PI/2,10)],0),false,'one further than the gap does not')
  // The stop sign: the car arrives, stands STAND s, then goes; the next car stops again.
  const a=car(1,-1.4,at(3.3),Math.PI,0)
  assert.equal(leadCar(stop,[a]),a)
  assert.equal(holds(stop,[a],10),true,'just stopped')
  assert.equal(holds(stop,[a],10+STAND/2),true)
  assert.equal(holds(stop,[a],10+STAND+.01),false,'stood long enough, nothing comes')
  assert.equal(holds(stop,[a,coming],10+STAND+.02),true,'but it waits for the main road')
  const b=car(2,-1.4,at(6),Math.PI,3)
  assert.equal(holds(stop,[b],12),true,'the next one has not stood yet')
  // Deterministic: the same cars and times give the same answers on a fresh copy of the rule (another page).
  const again=junctionSigns(network([main,side]),[],()=>true,[[0,-12,SIGN.stop]]).rules[0]
  const seq=r=>[holds(r,[a],10),holds(r,[a],10.5),holds(r,[a],11.3),holds(r,[a,coming],11.4)]
  assert.deepEqual(seq(again),seq(junctionSigns(network([main,side]),[],()=>true,[[0,-12,SIGN.stop]]).rules[0]))
  // The held line stops a car before it (spacing.js): a car 10 m back sees a gap that ends before the line.
  const q=stop.points[0],origin={x:q.x,y:0,z:q.z-10}
  const gap=clearance(origin,Math.PI,false,stop.points.map(p=>({...p,y:0})))
  assert.ok(gap<10&&gap>4,String(gap))
  // One whose middle is already over the line goes on.
  assert.equal(clearance({x:q.x,y:0,z:q.z-2},Math.PI,false,stop.points.map(p=>({...p,y:0}))),Infinity)
})

test('B977: the junctions with lights (B1190) get no signs, and the art and the traffic are wired in',()=>{
  const big={line:[[-150,0],[0,0],[150,0]],width:12,name:'Narva mnt',noise:75},cross={line:[[0,-150],[0,0],[0,150]],width:9,noise:70}
  const nodes=network([big,cross]),lit=stopLines(nodes)
  assert.equal(lit.length,1)
  assert.equal(junctionSigns(nodes,lit).signs.length,0)
  const art=read('public/road-art.js'),sig=read('public/signals.js'),geo=read('server/geo.mjs'),sp=read('public/speeding.js')
  assert.ok(art.includes('junctionSigning(streets,[...lit,...crossings.lights],ownTile,t.signs||[])')&&art.includes('streetSide(t,{'))
  const side=read('public/street-side.js'),first=side.indexOf('roadSignArt(t,poles'),lamps=side.indexOf(',roadLamps(t,');assert.ok(first>0&&first<lamps,'before the lamps, which keep clear of them')
  assert.ok(sig.includes('r.holding=signHolds(r,seen,time)'))
  assert.ok(geo.includes('tile.signs=signs')&&geo.includes('layLimits(noisy('))
  assert.ok(sp.includes('mapped:mappedNear(ways,p.x,p.z)'),'the fine reads the same limit')
})
test('B1982: the junctions gone through in steps get the same signs',async()=>{
  const {junctionSigning}=await import('../public/signs-rules.js'),{begin}=await import('../public/build-steps.js'),ways=[]
  for(let i=0;i<24;i++){
    const row=[],col=[];for(let k=0;k<24;k++){row.push([k*80,i*80]);col.push([i*80,k*80])}
    ways.push({line:row,width:i%4?6:12,cls:i%4?'street':'main'},{line:col,width:6,cls:'street'})
  }
  const nodes=network(ways),plain=r=>JSON.stringify([r.signs.map(q=>[q.kind,q.osm,q.x,q.z,onArm(q,1,.5)]),r.rules.map(q=>[q.kind,q.x,q.z,q.box,q.line,q.points,q.main])])
  const job=junctionSigning(nodes,[],()=>true,[[1,-12,SIGN.stop]]);let steps=1,r;for(;;){begin();r=job.next();if(r.done)break;steps++}
  assert.ok(r.value.signs.length>100);assert.ok(steps>1);assert.equal(plain(r.value),plain(junctionSigns(nodes,[],()=>true,[[1,-12,SIGN.stop]])))
})
