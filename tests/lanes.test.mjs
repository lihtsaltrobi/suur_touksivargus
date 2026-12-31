import test from 'node:test'
import assert from 'node:assert/strict'
import {clearance,patience} from '../public/spacing.js'
import {network,edgeBetween,drive,lanesOf,laneOffset,laneMarks} from '../public/traffic.js'
import {direct,traffic} from '../server/oneway.mjs'
import {data} from '../server/geo.mjs'

// A divided road: the north carriageway runs west and the south one east, as in right-hand traffic
// (+x is east, +z south), with a cross street at x=0 and open ends where the map data stops.
const east={line:[[-200,8],[0,8],[200,8]],width:7,oneway:true,lanes:2}
const west={line:[[200,-8],[0,-8],[-200,-8]],width:7,oneway:true,lanes:2}
const cross={line:[[0,-80],[0,-8],[0,8],[0,80]],width:7}
const fit=e=>e.width>=5
const along=(path,fn,step=.2)=>{for(let t=0;t<path.seconds;t+=step)fn(path.at(t),path.at(t+.05),t)}

test('traffic on each carriageway of a divided road runs one way only, in two lanes',()=>{
  const nodes=network([east,west,cross]),lanes=new Set()
  for(const [way,from,to] of [[east,[-200,8],[0,8]],[west,[200,-8],[0,-8]],[cross,[0,8],[0,80]]])for(let seed=0;seed<12;seed++){
    const path=drive(nodes,edgeBetween(nodes,from,to),from,seed,fit,320,7)
    along(path,(q,next)=>{
      if(q.gone||next.gone||Math.abs(q.x)>185||Math.abs(q.x)<14)return
      const dx=next.x-q.x
      if(Math.abs(q.z-8)<4&&Math.abs(next.z-q.z)<.05){assert.ok(dx>0,'against traffic on the south side');lanes.add(Math.round(q.z*10)/10)}
      if(Math.abs(q.z+8)<4&&Math.abs(next.z-q.z)<.05)assert.ok(dx<0,'against traffic on the north side')
    })
  }
  assert.deepEqual([...lanes].sort((a,b)=>a-b),[6.3,9.7])
})
test('a trip is smooth, also where a car crosses to the other carriageway',()=>{
  const nodes=network([east,west,cross])
  for(let seed=0;seed<12;seed++){
    const path=drive(nodes,edgeBetween(nodes,[-200,8],[0,8]),[-200,8],seed,fit,320,7)
    let last=path.at(0)
    for(let t=1/30;t<=path.seconds;t+=1/30){const q=path.at(t);if(q.gone)break;assert.ok(Math.hypot(q.x-last.x,q.z-last.z)<7/30*1.1,'jump at '+t);last=q}
  }
})
test('a lone one-way street is driven to its end and started over out of sight',()=>{
  const nodes=network([east]),path=drive(nodes,edgeBetween(nodes,[-200,8],[0,8]),[-200,8],3,fit,320,7)
  let gone=0
  along(path,(q,next)=>{if(q.gone)gone+=.2;else if(!next.gone)assert.ok(next.x>=q.x)})
  assert.ok(gone>5&&gone<7)
})
test('lanes: two each way on a wide road, one each way on a street, all one way on a carriageway',()=>{
  assert.equal(lanesOf({width:7}),1);assert.equal(laneOffset({width:7},5),1.52)
  const wide={width:14,lanes:4}
  assert.equal(lanesOf(wide),2);assert.deepEqual([0,1].map(k=>laneOffset(wide,k)),[5.25,1.75]);assert.deepEqual(laneMarks(wide),[-3.5,0,3.5])
  assert.deepEqual(laneMarks({width:7}),[0]);assert.deepEqual(laneMarks({width:5.5,oneway:true}),[])
  assert.deepEqual([0,1].map(k=>laneOffset(east,k)),[1.7,-1.7]);assert.deepEqual(laneMarks(east),[0])
})
test('OSM tags give the direction and the server turns the line the way traffic drives',()=>{
  assert.deepEqual(traffic({oneway:'yes',lanes:'2'}),{oneway:1,lanes:2})
  assert.equal(traffic({oneway:'-1'}).oneway,-1);assert.equal(traffic({junction:'roundabout'}).oneway,1);assert.equal(traffic({oneway:'no',junction:'roundabout'}).oneway,0)
  const road={oneway:true,lanes:3,line:[[0,0],[100,0]]},at=()=>[road]
  const [a,b,c]=direct([{line:[[90,.2],[50,.2],[10,.2]],width:7},{line:[[0,0],[0,90]],width:7},{line:[[10,9],[90,9]],width:7}],at)
  assert.ok(a.oneway);assert.equal(a.lanes,3);assert.deepEqual(a.line[0],[10,.2])
  assert.ok(!b.oneway&&!c.oneway)
})
test('Tallinn and Tartu streets know their directions',async()=>{
  let one=0,all=0
  for(const [i,j] of [[0,0],[0,1],[1,0],[-1,1],[393,384],[392,383]]){const t=await data('tile',i,j);for(const w of t.ways)if(w.width>=5){all++;if(w.oneway)one++}}
  assert.ok(one>all*.1&&one<all*.9,one+' of '+all)
})
test('a car held up by crossing traffic pushes on in the end, but never past a player or a queue',()=>{
  const me={x:0,y:0,z:0},at=(a,flow=true)=>[{x:0,y:0,z:-4,a,ride:true,flow}]
  // B2136: pushing takes it past one that only reaches into its way, never through one that stands across it, but at last (2).
  for(const a of [Math.PI/2,Math.PI]){assert.ok(clearance(me,0,false,at(a))<.2);assert.ok(clearance(me,0,false,at(a),1)<.2);assert.equal(clearance(me,0,false,at(a),2),Infinity)}
  const aside=[{x:1.7,y:0,z:-4,a:Math.PI,ride:true,flow:true}];assert.ok(clearance(me,0,false,aside)<Infinity);assert.equal(clearance(me,0,false,aside,1),Infinity)
  for(const o of [[{...at(0)[0],z:-5.3}],[{x:0,y:0,z:-2}],at(Math.PI/2,false)])for(const push of [1,2])assert.ok(clearance(me,0,false,o,push)<.2)
  const calm=patience(5);let time=0
  for(;time<4.5;time+=.5)calm.stand(time,.5,0)
  assert.ok(!calm.pushing(time));calm.stand(time,.5,0);assert.ok(calm.pushing(time+1)&&!calm.pushing(time+5))
  for(;time<40;time+=.5){const moving=time%2<1;calm.stand(time,.5,moving?3:0)}
  assert.ok(!calm.pushing(time))
})
test('B1016: a car held up by something standing drives round it on the free side and back into its lane',async()=>{
  const {detour,clearance:room,travelSpeed}=await import('../public/spacing.js')
  // Along -z (yaw 0): right is +x. One car per run, against what stands in its lane.
  const run=(others,free=()=>true)=>{
    const round=detour(4);let z=0,aside=0,v=7,most=0,least=0,back=null,close=Infinity
    for(let t=0;t<60;t+=.05){
      const at={x:aside,y:0,z},gap=room(at,0,false,others),to=round.aim(.05,{x:0,y:0,z},0,aside,gap,[...others,{...at,ride:true,flow:true}],free)
      aside+=Math.max(-.09,Math.min(.09,(to??0)-aside));v=travelSpeed(v,.05,gap);if(to!==null&&Math.abs(to-aside)>.3)v=Math.max(v,.5)
      z-=v*.05;most=Math.max(most,aside);least=Math.min(least,aside)
      for(const o of others)if(Math.abs(o.z-z)<3.5)close=Math.min(close,Math.abs(o.x-aside)/(o.ride?1:1.3))
      if(z<-80){back=t;break}
    }
    return {most,least,back,close}
  }
  const parked={x:.2,y:0,z:-40,a:0,ride:true}
  const left=run([parked]);assert.ok(left.back&&left.least<-2&&left.most<.1&&left.close>1.6,JSON.stringify(left))
  // Somebody stands in the other lane: by the kerb instead. Walls on both sides: it waits.
  const right=run([parked,{x:-2.4,y:0,z:-46,a:0,ride:true}]);assert.ok(right.back&&right.most>2&&right.close>1.6,JSON.stringify(right))
  assert.equal(run([parked],()=>false).back,null)
  // Two in a row are passed in one go.
  assert.ok(run([parked,{...parked,z:-47}]).back)
  // B2108: a truck behind a bin lorry that stands: their middles are eleven metres apart, and it goes round all the same, a little wider.
  const held=own=>{const round=detour(4);let to=null;for(let t=0;t<8&&to===null;t+=.05)to=round.aim(.05,{x:0,y:0,z:0},0,0,0,[{x:.2,y:0,z:-11,a:0,ride:true,hard:true,half:4.4}],()=>true,own);return to}
  assert.ok(held(4.6)<-2.4,String(held(4.6)));assert.ok(held(2.2)<-2&&held(2.2)>-2.4)
})
