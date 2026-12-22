// B978: zebra crossings from the map (server/crossings.mjs, public/crossings-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {kindOf,pack,crossingsAt} from '../server/crossings.mjs'
import {KIND,place,merge,litBy,lightsOf,atKerb,plan,groupOffset,offsetAt,GROUP,signSpots,walkOf,kerbOf,switchAt,viaCrossings,holds,waitPoints,lengthFor,OVER,REROUTE,YIELD_GO} from '../public/crossings-rules.js'
import {crossings as derive,stripes,stopLine,zebra} from '../public/markings-rules.js'
import {junctions} from '../public/junctions.js'
import {asphalt} from '../public/streets.js'
import {walkerPath} from '../public/traffic.js'
import {stopLines} from '../public/jams-rules.js'
import {network} from '../public/traffic.js'
import {onRoad,kerb,walkOf as walkLight,headPhase,timing} from '../public/signals-rules.js'
import {clearance} from '../public/spacing.js'

// A 12 m main street east-west, a 10 m street crossing it at x=0 (both through the node), and a quiet 6 m one.
const ew={line:[[-200,0],[0,0],[200,0]],width:12,oneway:false,lanes:0,name:'Narva mnt'}
const ns={line:[[0,-150],[0,0],[0,150]],width:10,oneway:false,lanes:0,name:'Kreutzwaldi'}
const all=(ways,points)=>{const list=junctions(ways),covered=asphalt(ways);return {list,covered,c:merge(derive(list,covered),place(points,ways,covered),list)}}

test('B978: OSM tags give the kind; a crossing way gives way to its own node; the tile gets those within reach',()=>{
  assert.equal(kindOf({highway:'crossing',crossing:'uncontrolled','crossing:markings':'zebra'}),KIND.zebra)
  assert.equal(kindOf({highway:'crossing'}),KIND.zebra)
  assert.equal(kindOf({highway:'crossing',crossing:'unmarked'}),KIND.unmarked)
  assert.equal(kindOf({highway:'crossing',crossing:'uncontrolled','crossing:markings':'dashes'}),KIND.unmarked)
  assert.equal(kindOf({highway:'crossing',crossing:'traffic_signals','crossing:markings':'zebra'}),KIND.signals)
  assert.equal(kindOf({highway:'crossing',crossing:'traffic_signals','crossing:markings':'no'}),KIND.lights)
  assert.equal(kindOf({highway:'traffic_signals',crossing:'traffic_signals'}),KIND.signals)
  assert.equal(kindOf({highway:'crossing',crossing:'no'}),null)
  assert.equal(kindOf({highway:'crossing',foot:'no'}),null)
  const tiles=pack([[10,20,1,0],[12,21,1,1],[100,20,2,1],[400,5,0,0]])
  assert.deepEqual(tiles['0,0'],[100,200,1,1000,200,2])
  assert.deepEqual(tiles['1,0'],[4000,50,0])
  assert.deepEqual(crossingsAt(0,0,tiles),[[10,20,1],[100,20,2]])
  assert.deepEqual(crossingsAt(0,0,tiles,260),[[10,20,1],[100,20,2],[400,5,0]])
})

test('B978: a mapped crossing lies on its street, as long as the street wants, clear of a crossing carriageway',()=>{
  const ways=[ew,ns],covered=asphalt(ways)
  // Mid-block on Narva mnt, half a metre off its line (the game's streets are smoothed).
  const [m]=place([[60,.5,KIND.zebra]],ways,covered)
  assert.equal(m.way,ew);assert.ok(Math.abs(m.s-260)<1e-9);assert.equal(Math.abs(m.far-m.near),4)
  assert.equal(lengthFor({width:7},KIND.zebra),3);assert.equal(lengthFor({width:7},KIND.signals),4)
  // Its stripes run along the street, across the whole carriageway.
  for(const q of stripes(m))for(const [x,z] of q){assert.ok(Math.abs(x-60)<=2.01);assert.ok(Math.abs(z)<=6.01)}
  // Mapped on the junction's node: moved out along its street until clear of the other's asphalt.
  const [j]=place([[0,4,KIND.zebra]],ways,covered)
  assert.equal(j.way,ns);assert.ok(Math.abs(j.z)>=6+.6+1.5-.01&&Math.abs(j.z)<=12,String(j.z))
  // Off every street (a park path) or on a footway: none.
  assert.equal(place([[60,30,KIND.zebra]],ways,covered).length,0)
  assert.equal(place([[5,60,KIND.zebra]],[{line:[[5,0],[5,100]],width:2}],covered).length,0)
  // Two nodes on one spot (a crossing mapped twice): the one with lights wins.
  const two=place([[100,0,KIND.zebra],[101.5,0,KIND.signals]],ways,covered)
  assert.equal(two.length,1);assert.equal(two[0].kind,KIND.signals)
})

test('B978: the map replaces the zebras derived at its junctions; elsewhere B1539 derives them as before',()=>{
  const ways=[ew,ns]
  assert.equal(all(ways,[]).c.length,4) // B1539: one on each arm
  assert.ok(all(ways,[]).c.every(z=>z.kind===KIND.zebra&&!z.osm&&z.paint&&z.stops.length===1))
  // The map has one crossing at this junction (on its north arm): the junction is the map's, the derived ones go.
  const {c}=all(ways,[[0,10,KIND.zebra]])
  assert.equal(c.length,1);assert.ok(c[0].osm)
  // It faces its junction as a derived one does: near on the junction's side, the stop line for the drivers coming in.
  const z=c[0];assert.equal(z.sign,1);assert.ok(z.near<z.far);assert.equal(z.stops.length,1)
  assert.ok(Math.abs(z.stop-(z.far+zebra.gap+zebra.stop/2))<1e-9)
  assert.ok(stopLine({...z,sign:z.stops[0].sign,stop:z.stops[0].at}))
  // A crossing mapped 40 m out leaves the junction to B1539; one lying on a derived zebra replaces just that one.
  assert.equal(all(ways,[[0,60,KIND.zebra]]).c.length,5)
  const far=all([ew,ns,{line:[[-300,0],[-200,0]],width:12}],[[0,40,KIND.unmarked]]).c
  assert.equal(far.filter(z=>!z.osm).length,4);assert.ok(far.some(z=>z.osm&&!z.paint))
})

test('B978: lights out on a street stop both ways and show the walkers the phase the cars do not have',()=>{
  const {c}=all([ew],[[50,0,KIND.signals]]),[x]=c
  assert.equal(x.stops.length,2)
  const s=lightsOf(x)
  assert.equal(s.arms.length,2);assert.equal(s.walks.length,2);assert.ok(s.mid)
  // Each arm's stop line on the right half for its drivers, a metre past the stripes; its pole on their kerb.
  for(const arm of s.arms){
    const {hx,hz}=arm.line,ahead=(arm.line.x-50)*hx+(arm.line.z)*hz
    assert.ok(ahead<-2,'before the crossing: '+ahead)
    for(const q of arm.points)assert.ok((q.x-arm.line.x)*-hz+(q.z-arm.line.z)*hx>0)
  }
  // The walk heads face each other over the street.
  const [a,b]=s.walks
  assert.ok(Math.abs(a.x-50)<1e-9&&Math.abs(Math.abs(a.z)-6.9)<1e-9&&Math.sign(a.z)===-Math.sign(b.z))
  for(const h of s.walks){const fz=Math.cos(h.a);assert.ok(fz*-Math.sign(h.z)>.99)}
  // A walker stepping off the kerb waits on the cars' green and walks on the walkers': never both at once.
  const pl={mode:'normal',split:.6}
  for(let u=0;u<64;u+=.5){
    const waits=kerb(s,50,7.2,50,5.2,u,pl),cars=timing(u,0,pl).state
    if(cars==='green')assert.ok(waits,'waits while the cars have green: '+u)
    if(!waits)assert.equal(walkLight(u,headPhase(s.walks[0].phase),pl),'walk')
  }
  assert.ok(onRoad(s,50,0));assert.ok(!onRoad(s,50,7.2))
  // Only on its kerb, beside the crossing: not out on the road, nor far along the pavement.
  assert.ok(atKerb(s,50,7.2)&&atKerb(s,51,-6.5));assert.ok(!atKerb(s,50,3)&&!atKerb(s,60,7.2)&&!atKerb(s,50,14))
  // On a one-way street one stop line, for the way it is driven.
  const one=all([{...ew,oneway:true}],[[50,0,KIND.lights]]).c[0]
  assert.deepEqual(one.stops.map(q=>q.sign),[-1]);assert.ok(!one.paint)
})

test('B978: the junction lights cover their crossings; the others get lights of their own, or a sign and the give way',()=>{
  const main={line:[[0,-200],[0,0],[0,200]],width:14,lanes:4,name:'Pärnu mnt',noise:72}
  const west={line:[[-150,0],[0,0]],width:8,name:'Tatari',noise:66},east={line:[[0,0],[150,0]],width:8,name:'Tatari',noise:66}
  const ways=[main,west,east],lit=stopLines(network(ways))
  assert.equal(lit.length,1)
  const {c}=all(ways,[[0,-12,KIND.signals],[0,90,KIND.zebra],[0,-120,KIND.signals]])
  assert.ok(litBy(c.find(z=>Math.abs(z.z+12)<4),lit))
  const p=plan(c,lit,()=>true,asphalt(ways))
  assert.equal(p.lights.length,1);assert.ok(Math.abs(p.lights[0].z+120)<1e-9)
  // The zebra gives way and has a sign on each kerb; the lights out on the street give way only when they flash.
  assert.equal(p.yields.length,2);assert.equal(p.yields.filter(y=>y.lit).length,1)
  assert.equal(p.signs.length,2)
  assert.equal(p.walks.length,c.length)
  // Not the tile's own: walked over, but no lights, sign or give way of this tile.
  const q=plan(c,lit,()=>false,asphalt(ways))
  assert.equal(q.lights.length+q.yields.length+q.signs.length,0);assert.equal(q.walks.length,c.length)
})

test('B978: the sign 611 stands on each kerb at the edge the traffic on that side comes to, facing it',()=>{
  const [x]=all([ew],[[50,0,KIND.zebra]]).c
  const spots=signSpots(x)
  assert.equal(spots.length,2)
  for(const s of spots){
    const f=[Math.sin(s.a),Math.cos(s.a)]
    // Right-hand traffic: the kerb at z>0 is on the right of the drivers going +x (traffic.js beside), from low x.
    const along=s.x-50,going=s.z>0?1:-1
    assert.ok(Math.abs(Math.abs(s.z)-6.55)<1e-9)
    assert.ok(along*going<0,'at the edge they come to');assert.ok(f[0]*going<-.99,'facing them')
  }
  // On a one-way street both face its traffic.
  // B1808: a bus loop that comes back over the spot: no solid post in its own lane.
  const loop={line:[[0,0],[100,0],[100,5],[0,5]],width:6,oneway:false,lanes:0,name:'Balti jaam'},looped=all([loop],[[50,0,KIND.zebra]])
  assert.equal(signSpots(looped.c[0],()=>null).length,2);assert.equal(signSpots(looped.c[0],looped.covered).length,1)
  const one=signSpots(all([{...ew,oneway:true}],[[50,0,KIND.zebra]]).c[0])
  assert.equal(one.length,2);assert.ok(one.every(s=>Math.sin(s.a)<-.99&&s.x<50))
})

test('B978: walkers step over a street at the crossing near them, not where they happen to be',()=>{
  const ways=[ew,ns],covered=asphalt(ways),{c}=all(ways,[[60,0,KIND.zebra]])
  const list=c.map(walkOf),onRoad=(x,z)=>covered(x,z,null)
  // A walker along the north pavement of Narva mnt, straight over Kreutzwaldi at the junction, would cross it at the
  // node's line: it goes by Kreutzwaldi's zebra instead (the derived ones there stay; the map's is on Narva mnt).
  const path=[[-60,-6.65],[60,-6.65]]
  const via=viaCrossings(path,list,onRoad)
  assert.ok(via.length>2)
  const over=list.find(w=>Math.abs(w.dz)>.9&&w.z<0)
  const k=kerbOf(over,1),l=kerbOf(over,-1)
  assert.ok(via.some(p=>Math.hypot(p[0]-k[0],p[1]-k[1])<1e-9)&&via.some(p=>Math.hypot(p[0]-l[0],p[1]-l[1])<1e-9))
  // Every piece of it on the asphalt lies on a crossing.
  for(let i=1;i<via.length;i++){
    const [x,z]=via[i-1],[u,v]=via[i]
    for(let f=0;f<=1;f+=.05){
      const X=x+(u-x)*f,Z=z+(v-z)*f
      if(onRoad(X,Z))assert.ok(list.some(w=>Math.abs((X-w.x)*w.dx+(Z-w.z)*w.dz)<w.half+.6),X+','+Z)
    }
  }
  // Over the main street at the mapped zebra 20 m off rather than where it is.
  const cross=viaCrossings([[40,-30],[40,30]],list,onRoad)
  const mapped=list.find(w=>Math.abs(w.x-60)<1e-9)
  assert.ok(cross.some(p=>Math.abs(p[0]-60)<1e-9&&p[1]<0)&&cross.some(p=>Math.abs(p[0]-60)<1e-9&&p[1]>0))
  assert.equal(mapped.mid,true)
  // None within reach: it crosses where it is (rarely, on a street without a crossing near).
  const lone=[[-60-REROUTE,-30],[-60-REROUTE,30]]
  assert.deepEqual(viaCrossings(lone,list,onRoad),lone)
  // A wall in the way round: left as it was.
  assert.deepEqual(viaCrossings(path,list,onRoad,(x,z)=>Math.abs(x)<1&&z<-8),path)
})

test('B978: some walkers go over the street midway at a crossing, the same ones every time',()=>{
  const list=[walkOf(all([ew],[[50,0,KIND.zebra]]).c[0])],leg={from:[0,0],to:[200,0],width:12,len:200,oneway:false,lanes:0}
  let n=0
  for(let seed=0;seed<400;seed++){
    const d=switchAt(leg,list,seed)
    assert.equal(d,switchAt(leg,list,seed))
    if(d!=null){n++;assert.ok(Math.abs(d-50)<1e-9)}
  }
  assert.ok(Math.abs(n/400-OVER)<.08,String(n))
  // A small street gets no such crossing; a leg running across the street does not take it.
  assert.equal(switchAt({...leg,width:3},list,1),null)
  assert.equal(switchAt({from:[50,-60],to:[50,60],width:12,len:120},list,1),null)
  // walkerPath goes over at that spot and keeps to the other side.
  const path=walkerPath([leg],0,()=>false,()=>50)
  const side=path.slice(0,path.length/2+1).map(p=>Math.sign(p[1]))
  assert.equal(side[0],-side.at(-1))
  assert.ok(path.some(p=>Math.abs(p[0]-50)<1e-9&&p[1]>0)&&path.some(p=>Math.abs(p[0]-50)<1e-9&&p[1]<0))
})

test('B978: the traffic gives way while a walker is on the zebra or about to step on it, both ways, and goes on after',()=>{
  const [x]=all([ew],[[50,0,KIND.zebra]]).c,w=walkOf(x)
  assert.ok(holds(w,[{x:50,z:2,nx:50,nz:-1}]))
  assert.ok(holds(w,[{x:50,z:-7.2,nx:50,nz:-4}]),'stepping on within the look ahead')
  assert.ok(!holds(w,[{x:50,z:-7.2,nx:50,nz:-7.2}]),'standing on the kerb')
  assert.ok(!holds(w,[{x:40,z:-6.65,nx:52,nz:-6.65}]),'walking past along the pavement')
  assert.ok(!holds(w,[{x:50,z:7,nx:50,nz:9}]),'over and away')
  const pts=waitPoints(x)
  assert.equal(pts.length,4) // two lanes each way on 12 m
  for(const q of pts){
    // Before the stripes, on the lane of the drivers coming to them.
    assert.ok(Math.abs(q.x-50)>2+1.5-1e-9&&Math.abs(q.x-50)<4)
    assert.ok(Math.sign(q.x-50)===-Math.sign(q.z),'right-hand traffic: '+q.x+','+q.z)
    assert.equal(q.stop,YIELD_GO)
  }
  // A car coming to it stops before the line; one already over it goes on.
  const lane=pts.find(q=>q.x<50).z,at=(px,yaw)=>clearance({x:px,y:0,z:lane},yaw,false,pts)
  const east=-Math.PI/2 // facing +x (a car faces -z at yaw 0)
  assert.ok(at(37,east)<9,'stops before it: '+at(37,east))
  assert.equal(at(47,east),Infinity,'already at the line: goes on')
})

test('B978: the halves of a crossing over a dual carriageway keep one cycle, whichever tile asks; lights by a junction stop both ways',()=>{
  const north={line:[[-200,-8],[200,-8]],width:8,oneway:true,lanes:2},south={line:[[200,8],[-200,8]],width:8,oneway:true,lanes:2}
  const {c}=all([north,south],[[50,-8,KIND.signals],[50.5,8,KIND.signals],[50+GROUP+20,-8,KIND.signals]])
  const [a,b,far]=[c.find(x=>x.z<0&&x.x<60),c.find(x=>x.z>0),c.find(x=>x.x>80)]
  assert.equal(groupOffset(a,c),groupOffset(b,c))
  assert.equal(groupOffset(a,c),offsetAt(a.x,a.z))
  assert.equal(groupOffset(far,c),offsetAt(far.x,far.z))
  // A tile that only has one half (the other just past its reach) still agrees for the half it has with the other's.
  assert.equal(groupOffset(b,[b,a]),groupOffset(b,[a,b]))
  const p=plan(c,[],()=>true)
  assert.equal(p.lights.length,3);assert.equal(p.lights[0].offset,p.lights[1].offset)
  // Lights at a junction the game has none for: a stop line each way, the cars turning in wait for the walkers too.
  const ns={line:[[0,-150],[0,0],[0,150]],width:10,oneway:false,lanes:0}
  const {c:j}=all([ew,ns],[[0,12,KIND.signals]])
  assert.ok(j[0].j);assert.equal(j[0].stops.length,2);assert.equal(lightsOf(j[0]).arms.length,2)
})
