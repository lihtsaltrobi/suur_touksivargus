// B1737: a tile's doors and signs made piece by piece (places.js, door-build-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {fakeCanvas} from './helpers/canvas.mjs'
globalThis.document=fakeCanvas()
const {T,group,box,orb,sign,batch,ink}=await import('../public/art.js')
const {brandSign}=await import('../public/brand-sign.js')
const {board:hung}=await import('../public/boards.js')
const {inside}=await import('../public/shapes.js')

const {frontageFor,nearWalls,planDoors,hangDoors,entrances,makeDoors}=await import('../public/places.js')
const {cover}=await import('../public/door-parts.js')
const {boxOf,sourcesOf,current,turn,bare,doorTime,samePlan,SHARE}=await import('../public/door-build-rules.js')

const {begin}=await import('../public/build-steps.js')
const box4=(x,z,w,d,h=8)=>({line:[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d],[x-w,z-d]],minX:x-w,maxX:x+w,minZ:z-d,maxZ:z+d,h})
const run=g=>{for(;;){const {done,value}=g.next();if(done)return value}}
const height=(x,z)=>.01*x-.02*z
const place=(id,x,z,more={})=>({id,x,z,name:'Pood '+id,kind:'pood',type:'pood',...more})
// The doors as they were made before, all at once with a mesh for each part.
function atOnce(plan){
  const all=new T.Group()
  for(const d of plan){
    const g=group(all,d.x,d.y,d.z,d.a||0),q=d.places[0]
    if(d.info){hung(g,'i',1.05,2.35,-.5,.6,.6,'#125967','#ffffff',{a:Math.PI/2,post:'',wood:0x103b45});box(g,ink,0,1,0,.09,2,.09);continue}
    box(g,0x125967,0,1.22,-.97,1.56,2.44,.19);box(g,0x56cabb,0,1.25,-.86,1.26,2.23,.064)
    box(g,0x173b4d,0,1.73,-.81,1.06,.98,.06);orb(g,0xffd57a,.41,.92,-.78,.17,.17,.17)
    brandSign(g,q,0,q.sign?2.86:2.75,-.81,3.8,q.sign?.74:.53,'#103b45','#b8fff0')
  }
  batch(all);return all
}
const meshes=g=>{const out=[];g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh||o.isSprite)out.push(o)});return out}

test('doors made in pieces are the ones made at once: the same meshes, places, colours and signs',()=>{
  const plan=[{x:5,y:1,z:-3,a:.7,places:[place(1,5,-3)]},{x:40,y:2,z:9,a:-2,places:[place(2,40,9,{sign:['#e30613','#fff','disc']})]},
    {x:-20,y:0,z:12,places:[place(3,-20,12)],info:true},{x:80,y:3,z:60,a:0,places:[place(4,80,60)]}]
  const want=meshes(atOnce(plan)),g=new T.Group(),steps=hangDoors(g,plan)
  let n=0,r;while(begin(),!(r=steps.next()).done)n++
  assert.ok(n>=plan.length,'a door a step, and more for the merging on a slow machine (B1837)')
  const got=meshes(g),kind=o=>o.isInstancedMesh?'parts '+o.geometry.type:o.isSprite?'sprite':'signs'
  assert.deepEqual(got.map(kind).sort(),want.map(kind).sort())
  const which=o=>[kind(o),o.count||o.geometry.attributes?.position?.count,...o.matrixWorld.elements.map(v=>Math.round(v*100)+0)].join()
  for(const a of want){
    const b=got.find(o=>which(o)===which(a));assert.ok(b,which(a))
    assert.equal(a.material===b.material||a.isSprite,true)
    assert.equal(a.castShadow,b.castShadow);assert.equal(a.receiveShadow,b.receiveShadow)
    const near=(p,q)=>{assert.equal(p.length,q.length);p.forEach((v,i)=>assert.ok(Math.abs(v-q[i])<1e-5,kind(a)+' '+i+': '+v+' '+q[i]))}
    near([...a.matrixWorld.elements],b.matrixWorld.elements)
    if(a.isInstancedMesh){assert.equal(a.count,b.count);near([...a.instanceMatrix.array],b.instanceMatrix.array);near([...a.instanceColor.array],b.instanceColor.array)}
    else for(const name in a.geometry.attributes)if(!a.isSprite)near([...a.geometry.attributes[name].array],b.geometry.attributes[name].array)
  }
  assert.deepEqual(r.value.map(s=>s?.parts.length),[4,4,undefined,4])
})

test('the walls near a place give every place of the real centre the door that all the walls gave',async()=>{
  const tiles=[]
  for(let i=1;i<=3;i++)for(let j=-1;j<=1;j++){
    const t=await data('tile',i,j)
    tiles.push({x:i*300,z:j*300,solids:t.blocks,places:t.places})
  }
  const walls=tiles.flatMap(t=>t.solids),near=nearWalls(tiles),t=tiles.find(t=>t.x===600&&t.z===0)
  assert.ok(t.places.length>40,'places '+t.places.length)
  let doors=0
  for(const q of t.places.slice(0,40)){
    const a=frontageFor(q,walls,inside),b=frontageFor(q,null,inside,near)
    assert.deepEqual(b,a,q.name);if(a)doors++
  }
  assert.ok(doors>25,'doors '+doors)
})

const town0=()=>{
  const tile=(x,z,places=[],solids=[])=>({x,z,places,solids,built:1,dynamic:new T.Group()})
  const home=tile(0,0,[place(1,0,12),place(2,60,12),place(3,-100,0)],[box4(0,0,8,8),box4(60,0,8,8)]),far=tile(300,0)
  const tiles=new Map([['0,0',home],['1,0',far]])
  return {town:{tiles,height},home,far,tile,p:{x:100,y:0,z:100}}
}
const settle=(town,p,n=60)=>{for(let i=0;i<n;i++){entrances(town,p,inside);makeDoors(town)}}

test('the old doors stand until the new are complete, a door that is the same stays itself and hidden parts stay hidden',()=>{
  const {town,home,far,p}=town0()
  settle(town,p)
  assert.equal(home.doors.length,3);assert.equal(home.doors.filter(d=>d.info).length,1)
  const [a,b]=home.doors,group0=home.entryGroup
  assert.equal(home.dynamic.children.length,1)
  cover(a,'room',true);a.seam={ok:true};b.seam={ok:true}
  // A neighbour comes with houses that change nothing: worked out again, nothing made; the rooms are measured again.
  far.solids=[box4(200,0,8,8)];entrances(town,p,inside)
  assert.equal(a.seam,undefined);settle(town,p)
  assert.equal(home.entryGroup,group0);assert.equal(home.doors[0],a)
  // Its own houses change: the second door moves.
  home.solids=[box4(0,0,8,8),box4(60,-3,8,8)]
  let whole=0
  for(let i=0;i<60;i++){entrances(town,p,inside);makeDoors(town);assert.equal(home.doors.length,3);assert.equal(home.dynamic.children.length,1);if(home.entryGroup===group0)whole++}
  assert.ok(whole>0&&whole<60);assert.notEqual(home.entryGroup,group0);assert.equal(group0.parent,null)
  assert.equal(home.doors[0],a,'the same door');assert.notEqual(home.doors[1],b)
  const {mesh,i}=a.shut.parts[0];assert.equal(mesh.parent,home.entryGroup)
  assert.ok(mesh.instanceMatrix.array.slice(i*16,i*16+16).every(v=>v===0),'still hidden behind its room')
  cover(a,'room',false);assert.ok(Math.abs(mesh.instanceMatrix.array[i*16+15]-1)<1e-6,'and back again')
  // Nothing changed: no more work.
  const g=home.entryGroup;settle(town,p);assert.equal(home.entryGroup,g)
  // The places go: so do the doors.
  home.places=[];entrances(town,p,inside);assert.equal(home.entryGroup,null);assert.deepEqual(home.doors,[])
})

test('a tile that goes while its doors are made takes them along, and the next one gets its own',()=>{
  const {town,home,tile,p}=town0()
  entrances(town,p,inside);town.tiles.delete('0,0')
  const other=tile(0,0,home.places,home.solids);town.tiles.set('0,0',other)
  settle(town,p);assert.equal(home.doors,undefined);assert.equal(other.doors.length,3)
})

test('walls count when they are there and near the places, asked without making anything',()=>{
  const {town,home,far}=town0(),all=[...town.tiles.values()]
  home.placeBox=boxOf(home.places)
  const was=sourcesOf(home,all);assert.deepEqual(was,[home.solids]);assert.ok(current(home,all,was))
  assert.ok(!current(home,all,undefined));far.solids=[box4(200,0,8,8)];assert.ok(!current(home,all,was))
  far.x=900;assert.ok(current(home,all,was),'too far off');home.solids=[...home.solids];assert.ok(!current(home,all,was))
})

test('the nearest tile first, one without its doors by the player before all; the time is shared with the builder',()=>{
  const at=(x,doors)=>({x,z:0,doors}),order=list=>[...list].sort((a,b)=>turn(a,0,0)-turn(b,0,0))
  const near=at(100),standing=at(0,[]),ahead=at(280),next=at(250,[])
  assert.deepEqual(order([next,ahead,standing,near]),[near,ahead,standing,next])
  assert.ok(bare(near,0,0)&&!bare(standing,0,0)&&!bare(ahead,0,0))
  assert.equal(doorTime({building:true}),SHARE);assert.equal(doorTime({building:false}),3);assert.equal(doorTime({near:true,building:true}),8)
  assert.equal(doorTime({building:true,gap:33}),SHARE);assert.equal(doorTime({building:true,gap:9999}),30);assert.equal(doorTime({near:true,gap:9999}),60)
  assert.ok(doorTime({building:true,gap:200})>20&&doorTime({near:true,gap:200})===50)
  assert.ok(samePlan([],[])&&!samePlan([],undefined))
})
test('B1969: a door that several places share has a plate for each beside it, on the sides without a wall',()=>{
  const house=box4(0,0,10,5),inner=box4(-9,8,1,4),town={height},where=[place(1,0,4.5),place(2,.3,4.5,{name:'Pannkoogikohvik Looder'}),place(3,.6,4.5)]
  const make=walls=>{const near=nearWalls([{solids:walls}]),plan=run(planDoors(town,where,near,inside)),g=new T.Group();run(hangDoors(g,plan));return {plan,g}}
  const {plan,g}=make([house]);assert.equal(plan.length,1);assert.equal(plan[0].places.length,3);assert.deepEqual(plan[0].sides,[-1,1])
  assert.ok(meshes(g).length<=6,'merged: '+meshes(g).length)
  const one=make([house,{...box4(-2.4,7,.6,3)}]).plan[0];assert.equal(one.sides.length,1,JSON.stringify(one.sides))
})

test('B1982: no step of the doors writes more than one text, also where many places share a door',()=>{
  let texts=0,most=0,all=0;fakeCanvas(()=>texts++)
  const many=n=>Array.from({length:n},(_,i)=>place('m'+n+i,5,5,{name:'Väga pika nimega asutus number '+i+' kõrvalmajas'}))
  const plan=[{x:500,y:0,z:0,a:0,sides:[1,-1],places:many(6)},{x:540,y:0,z:0,a:0,places:many(1)}],steps=hangDoors(new T.Group(),plan)
  for(;;){begin();texts=0;const {done}=steps.next();most=Math.max(most,texts);all+=texts;if(done)break}
  fakeCanvas()
  assert.ok(all>=8,'texts '+all);assert.equal(most,1)
})
