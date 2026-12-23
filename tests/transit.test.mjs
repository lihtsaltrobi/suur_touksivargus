import test from 'node:test'
import assert from 'node:assert/strict'
import {route,point,pose,nearest,advance,nextStop,unpack,trip,timetable,lines,start,running,arrivals,departuresAt,vehicleId,parseId,headway,dwell,layover,stopAt,board,passes} from '../public/transit.js'
import {validBus} from '../server/state.mjs'
import {data,transit} from '../server/geo.mjs'
import {gunzipSync} from 'node:zlib'
import {graph,path,heal,measure} from '../tools/heal-route.mjs'
import {stopNames} from '../public/busride-rules.js'
import {streetGraph,snap,offroad} from '../tools/snap-route.mjs'

// An L-shaped route: 100 m east, then 50 m south, stops at 40 and 120 m.
const r=route([1,'17','Kopli',[0,0,100,0,0,50],[40,120]])
test('routes unpack from deltas and measure their length',()=>{
  assert.deepEqual(unpack([5,6,1,1,-2,0]),[[5,6],[6,7],[4,7]])
  assert.equal(r.length,150)
  assert.deepEqual(r.line,[[0,0],[100,0],[100,50]])
})
test('a point along the route keeps to the right-hand side of travel',()=>{
  const a=point(r,30,1.5)
  assert.deepEqual([a.x,a.z],[30,1.5])
  const b=point(r,120,1.5)
  assert.deepEqual([b.x,b.z],[98.5,20])
  assert.deepEqual(point(r,-5),{...point(r,0)})
  assert.equal(point(r,999).z,50)
})
test('a body faces from its rear to its front and cuts the corner',()=>{
  const straight=pose(r,50,10)
  assert.deepEqual([straight.x,straight.z],[45,0])
  // Facing +x means a yaw of -90 degrees in the game's -z forward convention.
  assert.ok(Math.abs(straight.a+Math.PI/2)<1e-9)
  const corner=pose(r,105,10)
  assert.ok(corner.x>95&&corner.x<100&&corner.z>0&&corner.z<5)
})
test('the nearest point is found along the route',()=>{
  const n=nearest(r,60,-8)
  assert.equal(n.d,60);assert.equal(n.off,8)
  assert.equal(nearest(r,110,30).d,130)
  assert.equal(nextStop(r,0),0)
  assert.equal(nextStop(r,40),1)
  assert.equal(nextStop(r,130),2)
})
test('a vehicle brakes into each stop, dwells there and pulls away',()=>{
  const v={d:0,speed:0,wait:0,next:0}
  let state,t=0
  while((state=advance(v,r,.05))==='drive'&&t<60)t+=.05
  assert.equal(state,'stop');assert.equal(v.d,40);assert.equal(v.speed,0)
  assert.ok(t>5&&t<20)
  assert.equal(v.next,1);assert.equal(v.wait,7)
  for(let i=0;i<20;i++)advance(v,r,.3)
  assert.equal(v.d,40)
  for(let i=0;i<40;i++)advance(v,r,.05)
  assert.ok(v.d>40&&v.speed>0)
  while((state=advance(v,r,.05))!=='end'&&t<200)t+=.05
  assert.equal(v.d,150)
})
test('a vehicle never closes a short gap ahead and never exceeds its top speed',()=>{
  const v={d:0,speed:8,wait:0,next:0}
  advance(v,r,.1,0)
  assert.equal(v.speed,0);assert.equal(v.d,0)
  const w={d:45,speed:0,wait:0,next:1}
  for(let i=0;i<100;i++)advance(w,r,.05,Infinity,6)
  assert.ok(w.speed<=6)
})
test('bundled network has city buses, trolleybuses and trams with stops and tram tracks',async()=>{
  const {stops,routes}=JSON.parse(gunzipSync(transit))
  for(const mode of [1,2,4])assert.ok(routes.filter(r=>r[0]===mode).length>=4,'mode '+mode)
  for(const raw of routes){
    const r=route(raw)
    assert.ok(r.length>=300&&r.stops.every((d,i)=>d>=0&&d<=r.length+1&&(!i||d>r.stops[i-1])))
  }
  assert.ok(stops.length>500&&stops.every(([x,z,name,mode])=>Number.isFinite(x+z)&&name&&mode>0))
  const tile=await data('tile',1,-1)
  assert.ok(tile.stops.length>0&&tile.trams.length>0)
})
test('Tartu has its city lines with stops in the city and a headsign on every bus',async()=>{
  const {stops,routes}=JSON.parse(gunzipSync(transit)),inTartu=([x,z])=>Math.hypot(x-117500,z-114500)<12000
  const city=routes.map(route).filter(r=>r.mode<8&&inTartu(r.line[0])),lines=new Set(city.map(r=>r.ref))
  for(const ref of ['1','2','3','4','5','6','7','8','9','10','11','12','13'])assert.ok(lines.has(ref),'line '+ref)
  assert.ok(city.every(r=>r.mode===1&&r.to&&r.length>2000&&r.stops.length>1&&inTartu(r.line.at(-1))))
  assert.ok(stops.filter(inTartu).length>400)
  // No line jumps across blocks where its streets were missing from the map data.
  const jump=r=>Math.max(...r.lengths.slice(1).map((d,i)=>d-r.lengths[i]))
  assert.ok(city.every(r=>jump(r)<1500),city.map(r=>r.ref+':'+Math.round(jump(r))).join(' '))
  const q=stops.find(s=>inTartu(s)&&/^Raudteejaam/.test(s[2])),tile=await data('tile',Math.round(q[0]/300),Math.round(q[1]/300))
  assert.ok(tile.stops.some(s=>s[2]===q[2]))
})
// B1022: Tallinn lines come from the city's GTFS: every line both ways, out past the border to Laagri.
test('Tallinn has every official line both ways, line 27 to Laagri alevik through Nõmme',()=>{
  const {stops,routes}=JSON.parse(gunzipSync(transit)),tallinn=routes.map(route).filter(r=>Math.hypot(r.line[0][0]-117500,r.line[0][1]-114500)>30000)
  const refs=mode=>new Set(tallinn.filter(r=>r.mode===mode).map(r=>r.ref))
  assert.deepEqual([...refs(4)].sort(),['T1','T2','T3','T4','T5','T6'])
  assert.ok(refs(1).size>=60&&refs(1).has('42')&&refs(2).size>=4,refs(1).size+' '+refs(2).size)
  for(const ref of [...refs(1),...refs(2),...refs(4)])assert.ok(tallinn.filter(r=>r.ref===ref).length>=2,'both ways '+ref)
  const l27=tallinn.filter(r=>r.ref==='27'),to=l27.find(r=>r.to==='Laagri alevik')
  assert.deepEqual(l27.map(r=>r.to).sort(),['Harkujärve','Laagri alevik'])
  const names=stopNames(to,stops)
  assert.ok(names.includes('Nõmme')&&names.indexOf('Nõmme')<names.indexOf('Laagri alevik'),names.join(','))
  // Laagri lies past the city border, south-west of Nõmme.
  const nomme=stops.find(s=>s[2]==='Nõmme'),laagri=stops.find(s=>s[2]==='Laagri alevik')
  assert.ok(laagri[0]<nomme[0]-3000&&laagri[1]>nomme[1]+2000)
})
// B1022: GTFS shapes are matched onto the game's streets, so a bus never cuts through a house.
test('a shape is matched onto one-way and two-way streets without turning round',()=>{
  // A two-way avenue along z=0 and a one-way street eastwards along z=20, joined at both ends.
  const g=streetGraph([{line:[[0,0],[100,0],[200,0],[300,0]],width:7},{line:[[0,20],[300,20]],width:5.5,oneway:true},{line:[[0,0],[0,20]],width:7},{line:[[300,0],[300,20]],width:7}])
  // A shape that cuts the corner and wanders 5 m off the avenue comes back on it.
  const line=snap(g,[[-3,5],[150,-5],[295,-6],[300,17]])
  assert.ok(line.every(p=>offroad(g,p)<.5),JSON.stringify(line))
  assert.deepEqual(line.at(-1).map(Math.round),[300,17])
  // Eastwards it keeps to the one-way street; westwards it may not, so it takes the avenue.
  assert.ok(snap(g,[[290,18],[150,18],[10,18]].reverse()).every(p=>Math.abs(p[1]-20)<.5))
  const west=snap(g,[[290,18],[150,18],[10,18]])
  assert.ok(west.every(p=>p[0]<1||Math.abs(p[1])<.5)&&west.some(p=>p[0]>100),JSON.stringify(west))
})
test('bundled buses at Viru, Hobujaama, Balti jaam and Kaubamaja drive on the streets and signs stand off them',async()=>{
  const {stops,routes}=JSON.parse(gunzipSync(transit)),ways=[]
  for(let i=-1;i<=5;i++)for(let j=-2;j<=2;j++)ways.push(...(await data('tile',i,j)).ways)
  const g=streetGraph(ways),inBox=(x,z)=>x>-150&&x<1650&&z>-450&&z<450
  let all=0,off=0
  for(const r of routes.map(route))if(r.mode!==4&&r.mode<16)for(let d=0;d<r.length;d+=10){const q=point(r,d);if(inBox(q.x,q.z)){all++;if(offroad(g,[q.x,q.z])>3)off++}}
  // A few metres remain where the line enters a bus terminal the map does not draw as a street (Viru keskus).
  assert.ok(all>2000&&off/all<.015,off+'/'+all)
  const signs=stops.filter(s=>s[3]&3&&inBox(s[0],s[1]))
  assert.ok(signs.length>40&&signs.every(s=>offroad(g,[s[0],s[1]])>2),signs.filter(s=>offroad(g,[s[0],s[1]])<=2).map(s=>s[2]).join())
})
test('a broken line is joined over known streets and a street listed out of order is left out',()=>{
  const a=[[0,0],[500,0],[1000,0]],corner=[[1000,0],[1000,100],[1100,100]],b=[[1100,100],[2200,100]],far=[[9000,9000],[9100,9000]]
  const nodes=graph([a,corner,b,far])
  assert.deepEqual(path(nodes,[1000,0],[1100,100],400),corner)
  assert.equal(path(nodes,[0,0],[9000,9000],1e5),null)
  const whole=heal([a,b,far],nodes)
  assert.equal(whole.length,1);assert.equal(measure(whole[0]),2300)
  assert.equal(heal([a,[[1000,900],[2500,900]]],nodes).length,2)
})
// B979: the shared timetable.
test('the timetable puts a departure at the same place for the same time',()=>{
  const [a]=lines([[1,'17','Kopli',[0,0,100,0,0,50],[40,120]]]),[b]=lines([[1,'17','Kopli',[0,0,100,0,0,50],[40,120]]])
  assert.equal(a.offset,b.offset);assert.ok(a.offset>=0&&a.offset<headway)
  for(const t of [0,3.3,dwell+4.1,27,40])assert.deepEqual(trip(a,t),trip(b,t))
  // It dwells at the first stop, drives without overshooting, brakes into the next, dwells there.
  assert.deepEqual(trip(a,2),{d:40,speed:0,next:1,wait:dwell-2,state:'wait'})
  const {arrive}=timetable(a)
  let d=40
  for(let t=dwell;t<arrive[1];t+=.1){const s=trip(a,t);assert.ok(s.d>=d-1e-9&&s.d<=120&&s.speed<=8.5+1e-9);d=s.d}
  assert.ok(Math.abs(trip(a,arrive[1]-.01).d-120)<.01)
  assert.equal(trip(a,arrive[1]+1).wait,dwell-1);assert.equal(trip(a,arrive[1]+1).d,120)
  // The leg from 40 to 120 m: 80 m at 8.5 m/s top with 1.6 up and 1.2 down.
  assert.ok(arrive[1]-dwell>12&&arrive[1]-dwell<16)
  assert.equal(trip(a,arrive[2]).state,'end');assert.equal(trip(a,arrive[2]).d,150)
  assert.equal(trip(a,arrive[2]+layover+1),null);assert.equal(trip(a,-1),null)
})
test('departures run every headway from the server clock and arrive at each stop on time',()=>{
  const [r]=lines([[1,'17','Kopli',[0,0,100,0,0,50],[40,120]]]),now=start(r,3e6)+5
  const list=running(r,now)
  assert.ok(list.length>=1&&list.every(k=>trip(r,now-start(r,k))))
  assert.equal(start(r,list[0]+1)-start(r,list[0]),headway)
  const next=arrivals(r,1,now,3)
  assert.equal(next.length,3)
  assert.ok(next[0].leaves>now&&next[1].at-next[0].at===headway)
  // At the arrival time that vehicle stands at the stop.
  const {k}=parseId(next[0].id),s=trip(r,next[0].at+1-start(r,k))
  assert.equal(s.d,120);assert.ok(Math.abs(s.wait-(dwell-1))<1e-6)
  assert.deepEqual(departuresAt([r],120,0,now,2).map(a=>a.id),[])
  assert.deepEqual(departuresAt([r],40,0,now,1).map(a=>a.id),[arrivals(r,0,now,1)[0].id])
  assert.equal(vehicleId(r,list[0]),'0:'+list[0])
  assert.equal(validBus('12:3000000'),'12:3000000');assert.equal(validBus('x'),undefined);assert.equal(validBus(5),undefined)
})
// B967: departure boards.
test('a platform belongs to the stop on the right-hand side of travel, an island tram platform to both',()=>{
  // Travel east along z=0, stops at 40 and 80 m: the right-hand side is +z.
  const bus=route([1,'5','Sadam',[0,0,100,0],[40,80]]),tram=route([4,'1','Kopli',[0,0,100,0],[40,80]])
  assert.equal(stopAt(bus,40,8),0)
  assert.equal(stopAt(bus,40,-8),-1)
  assert.equal(stopAt(bus,72,8),-1)
  // The terminus has no departures to show.
  assert.equal(stopAt(bus,80,8),-1)
  assert.equal(stopAt(tram,40,-3),0)
  assert.equal(stopAt(tram,40,-8),-1)
})
test('a board lists every line calling at the platform with the timetable seconds, soonest first',()=>{
  const all=lines([[1,'5','Sadam',[0,0,100,0],[40,90]],[2,'3','Tondi',[0,0,100,0],[42,90]],[1,'9','Mujal',[0,500,100,0],[40,90]],[1,'5','Kopli',[100,0,-100,0],[60,90]]])
  const now=1e6,list=board(all,40,6,now)
  assert.deepEqual(list.map(l=>l.ref).sort(),['3','5'])
  assert.ok(list[0].etas[0]<=list[1].etas[0])
  for(const l of list){
    assert.equal(l.etas.length,3)
    const r=all.find(r=>r.ref===l.ref),want=arrivals(r,0,now,3).map(a=>Math.max(0,a.at-now))
    assert.deepEqual(l.etas,want)
    assert.ok(l.etas[1]-l.etas[0]<=headway+1e-9)
  }
})
test('most bundled stops in Tallinn and Tartu get a board with real lines',()=>{
  const net=JSON.parse(gunzipSync(transit)),all=lines(net.routes)
  const served=net.stops.filter(([x,z])=>board(all,x,z,0,1).length)
  assert.ok(served.length>net.stops.length*.5,served.length+'/'+net.stops.length)
})

test('B1837: passes() finds the same routes as the nearest point does, line by line',()=>{
  let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647
  for(let n=0;n<60;n++){
    let x=R()*4000,z=R()*4000,a=R()*6;const line=[[x,z]]
    for(let i=0;i<5+n*2;i++){a+=R()-.5;x+=Math.cos(a)*40;z+=Math.sin(a)*40;line.push([x,z])}
    const lengths=[0];for(let i=1;i<line.length;i++)lengths.push(lengths[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
    const r={line,lengths,length:lengths.at(-1)}
    for(let k=0;k<20;k++){const u=R()*5000-500,v=R()*5000-500;assert.equal(passes(r,u,v,520),nearest(r,u,v).off<520)}
  }
})
