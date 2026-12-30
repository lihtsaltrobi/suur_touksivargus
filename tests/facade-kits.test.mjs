// B960: the houses' 3D facade parts (public/facade-kits-rules.js, facade-details.js): which kit a building type gets,
// frames placed from the painted window grid, doors at the stairwells and clear of the game's own doors, blank gable
// ends left blank, the distance the parts fade over and how many instances a tile holds.
import test from 'node:test'
import assert from 'node:assert/strict'
import {kitFor,openings,PAIR,STRIP_WINDOWS,OLD_WINDOWS,KITS,stairBays,clearOfPlaces,depthShown,detailRange,RANGES,NEAR,heightAt,landings,cellOf,MOST,DOORSTEP,stairOut,stepDepth,stepTop} from '../public/facade-kits-rules.js'
import {TYPES,STRIP,look,plan,seedOf} from '../public/housing-rules.js'
import {blankPlan} from '../public/gable-rules.js'
import {facades} from '../public/facades.js'
import {kits as collector} from '../public/facade-kits.js'
import {within} from '../public/roadway.js'
import {FACADE_SILLS} from '../public/wear-rules.js'
import {roomRow} from '../public/room-rules.js'

const rect=(w,d,x=0,z=0)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
// The street on the side of the low z (facing -z).
const typed=(type,line,h,more={})=>({...look(type,seedOf(line[0])),...plan(line),front:s=>s.nz<0?0:10,...more})
// A collector that keeps what it is given: frames as {x,y,z,n,w,h,kit}, boxes as {x,y,z,n,w,h,d,colour,opts}.
function recorder(more={}){
  const frames=[],boxes=[]
  return {frames,boxes,places:[],house(){},...more,
    frame(x,y,z,n,w,h,kit,colour,opts){frames.push({x,y,z,n,w,h,kit,colour,opts});return true},
    slab(x,y,z,n,w,h,d,colour,opts={}){boxes.push({x,y,z,n,w,h,d,colour,opts});return true},
    solid(c,X,Y,Z,w,h,d,colour,opts={}){boxes.push({x:c[0],y:c[1],z:c[2],w,h,d,colour,opts,solid:true});return true}}
}
const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
function draw(line,h,house,k=recorder(),address){
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  const f=facades(k)
  f.add(line,0,h,address,[],undefined,undefined,house)
  return {k,blank:f.blank}
}

test('B960 every building type gets its own kit',()=>{
  const panel=kitFor({type:'panel9'}),khr=kitFor({type:'khrushchovka'}),maja=kitFor({type:'tallinnamaja'})
  assert.equal(panel.stairs,'front');assert.ok(panel.fins&&panel.lift&&panel.coping)
  assert.equal(khr.stairs,'back');assert.ok(khr.caps&&!khr.fins)
  assert.ok(kitFor({type:'functionalist'}).band)
  assert.ok(maja.towerDoor&&maja.woodStack&&maja.chimney)
  assert.ok(kitFor({type:'woodhouse'}).porch)
  assert.ok(kitFor({type:'newbuild'}).lobby&&kitFor({style:4}).lobby,'offices and new blocks get a lobby')
  assert.ok(kitFor({style:12}).gate&&kitFor({type:'farmbuilding'}).gate,'halls and cowsheds get a gate')
  assert.deepEqual(kitFor({style:16}),{},'a church keeps its own look')
  // Every housing type's wall strip has frames or fins, and every frame kit is a real one.
  for(const t of Object.values(TYPES))assert.ok(STRIP_WINDOWS[t.wall]||[STRIP.curtain,STRIP.ribbon,STRIP.planks].includes(t.wall),t.name)
  for(const table of [STRIP_WINDOWS,OLD_WINDOWS])for(const s of Object.values(table)){
    assert.ok(KITS[s.kit],s.kit)
    for(const [x,y,w,h] of s.open)assert.ok(x>=0&&x+w<=128&&y>=0&&y+h<=128,'opening inside its bay')
  }
})
test('B960 frames sit round the painted windows: one a bay, centred where the atlas paints them',()=>{
  // A panel block's storey of 10 bays on 33 m, 2.8 m high: the painted window is 76 px of a 128 px bay, centred.
  const o=openings(STRIP_WINDOWS,STRIP.panel9,33,10,0,2.8)
  assert.equal(o.length,10)
  o.forEach((w,k)=>{
    assert.ok(Math.abs(w.u-(k+.5)*3.3)<1e-9,'middle of bay '+k)
    assert.ok(Math.abs(w.w-76/128*3.3)<1e-9)
    assert.ok(Math.abs(w.y-heightAt(94,0,2.8))<1e-9&&Math.abs(w.y+w.h-heightAt(30,0,2.8))<1e-9)
  })
  // Within the storey and its bay, with room for the frame.
  for(const w of o)assert.ok(w.y>0&&w.y+w.h<2.8&&w.w+2*KITS.panel.f<3.3)
  // A new block's cladding: wide windows in odd bays, narrow ones in even; a cowshed only every other bay.
  const c=openings(STRIP_WINDOWS,STRIP.cladding,13.2,4,0,3.15)
  assert.deepEqual(c.map(w=>[w.k,w.kit]).sort(),[[0,'slim'],[1,'frameBox'],[2,'slim'],[3,'frameBox']])
  assert.equal(openings(STRIP_WINDOWS,STRIP.barn,13.2,4,0,3.6).length,2)
  // Bays too narrow, storeys too low and strips without windows get none.
  assert.equal(openings(STRIP_WINDOWS,STRIP.panel9,5,4,0,2.8).length,0)
  assert.equal(openings(STRIP_WINDOWS,STRIP.panel9,33,10,0,1.5).length,0)
  assert.equal(openings(STRIP_WINDOWS,STRIP.balcony,33,10,0,2.8).length,0)
  assert.equal(openings(STRIP_WINDOWS,7,33,10,0,2.8).length,0)
  // The Old Town's ground floor: windows in three bays of four, the vaulted door in the fourth.
  assert.deepEqual(openings(OLD_WINDOWS,5,11.6,4,0,3.3).map(w=>w.k),[0,2,3])
})
test('B1713 the plain strips pair their windows: an even bay\'s right of its middle, an odd one\'s as far left',()=>{
  // Strip 1 (pale plaster): four bays on 13.2 m, the windows 14 px off the middle, so 0 and 1, 2 and 3 stand together.
  assert.equal(PAIR[1],14)
  const o=openings(STRIP_WINDOWS,1,13.2,4,0,3.35),px=3.3/128
  o.forEach((w,k)=>assert.ok(Math.abs(w.u-((k+.5)*3.3+(k%2?-14:14)*px))<1e-9,'bay '+k))
  assert.ok(o[1].u-o[0].u<o[2].u-o[1].u)
  // The hood over an Old Town-like window (strip 10) moves with it; balcony strips and the works' band stay centred.
  const h=openings(STRIP_WINDOWS,10,6.6,2,0,3.35)
  for(const w of h)assert.ok(Math.abs(w.head.u-w.u)<1e-9)
  for(const s of [5,12,13])assert.ok(!PAIR[s])
  // The sills streak from under the moved windows (wear-rules.js): one entry for the even bays, one for the odd.
  const row=FACADE_SILLS(28).slice(2,4)
  assert.deepEqual(row.map(r=>[r[0],Math.floor(r[3])]),[[64+14,5],[64-14,10]])
  // The rooms' curtains follow the glass (room-rules.js shift).
  assert.equal(roomRow(1,[1,0,0,1]).shift,+(14/128).toFixed(4))
})
test('B960 the frames of a drawn house face out of it and stand on its walls',()=>{
  for(const line of [rect(60,12),rect(60,12).reverse()]){
    const {k}=draw(line,14,typed('khrushchovka',line,14))
    assert.ok(k.frames.length>100)
    for(const f of k.frames){
      // On the wall, and its normal pointing away from the middle of the block.
      const onWall=Math.min(Math.abs(f.x),Math.abs(f.x-60),Math.abs(f.z),Math.abs(f.z-12))
      assert.ok(onWall<1.2,'on a wall '+[f.x,f.z])
      assert.ok((f.x-30)*f.n[0]+(f.z-6)*f.n[1]>0,'faces out')
      assert.ok(f.y>0&&f.y<14.5)
    }
  }
})
test('B960 stairwells: one a section, not in a balcony bay nor an end bay, each with a door at its foot',()=>{
  assert.deepEqual(stairBays(27,3.33,21,3),stairBays(27,3.33,21,3),'the same every time')
  for(const k of stairBays(27,3.33,21,3))assert.ok(k>0&&k<26&&(k-1)%3!==0)
  assert.equal(stairBays(27,3.33,21,3).length,4)
  assert.deepEqual(stairBays(2,3.3,16,null),[])
  assert.equal(stairBays(18,3.33,16,2).length,4)
  // A nine-storey block 90 m long: its stairwells on the street side, a door, canopy and lamp at each.
  const line=rect(90,12),{k}=draw(line,28,typed('panel9',line,28))
  const doors=k.frames.filter(f=>f.kit==='door')
  assert.equal(doors.length,4)
  for(const d of doors)assert.ok(d.n[1]<0&&d.y<2,'on the street side at the foot')
  const lamps=k.boxes.filter(b=>b.opts.lit===2)
  assert.equal(lamps.length,4)
  // Each stairwell's landing windows sit half a storey between the flats' rows.
  const rise=28/Math.round(28/2.8),stair=k.frames.filter(f=>f.kit==='stair')
  assert.equal(stair.length,4*(Math.round(28/2.8)-1))
  assert.deepEqual(landings(0,rise,3),[1.5*rise,2.5*rise])
  for(const s of stair)assert.ok(Math.abs((s.y/rise)%1-.5)<1e-6)
  // A khrushchovka's are on the yard side, away from its balconies.
  const kh=draw(rect(60,12),14,typed('khrushchovka',rect(60,12),14)).k
  assert.ok(kh.frames.filter(f=>f.kit==='door').every(d=>d.n[1]>0))
})
test('B960 doors keep clear of the game\'s own doors: places, walk-in shops and the next house',()=>{
  const line=rect(90,12)
  const all=draw(line,28,typed('panel9',line,28)).k.frames.filter(f=>f.kit==='door')
  // A shop's point inside the block, behind the second stairwell: its door (places.js) takes that spot.
  const p={x:all[1].x+1,z:6}
  assert.equal(clearOfPlaces(all[1].x,0,line,[p],within),false)
  assert.equal(clearOfPlaces(all[3].x,0,line,[p],within),true)
  const k=recorder({places:[p]}),doors=draw(line,28,typed('panel9',line,28),k).k.frames.filter(f=>f.kit==='door')
  assert.equal(doors.length,3)
  assert.ok(doors.every(d=>Math.abs(d.x-p.x)>3))
  // The window frames of a stairwell left out stay in their bay.
  assert.ok(k.frames.some(f=>f.kit==='panel'&&Math.abs(f.x-all[1].x)<.01&&f.n[1]<0))
  // Against another house no door is drawn.
  const shut=recorder({blocked:()=>true})
  assert.equal(draw(line,28,typed('panel9',line,28),shut).k.frames.filter(f=>f.kit==='door').length,0)
})
test('B960 blank gable ends stay blank: no frame, door or balcony on them',()=>{
  // (the advert sites of B1617 go there)
  const line=rect(90,12),house=typed('panel9',line,28),{k,blank}=draw(line,28,house)
  const ends=blankPlan(line,28,{type:'panel9'}).walls
  assert.ok(ends.length>=1&&blank.length===ends.length)
  for(const [a,b] of ends){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
    for(const f of [...k.frames,...k.boxes.filter(b=>!b.solid)]){
      const u=((f.x-a[0])*dx+(f.z-a[1])*dz)/len,v=Math.abs((f.x-a[0])*dz-(f.z-a[1])*dx)/len
      // Only the parapet's coping runs on round the roof, over the wall.
      assert.ok(!(u>.3&&u<len-.3&&v<.05&&f.y<28),'a part on the blank end at '+[f.x,f.y,f.z])
    }
  }
})
test('B960 the parts flatten into the wall towards the range and are gone beyond it, nearer on a slow tier',()=>{
  for(let tier=0;tier<RANGES.length;tier++){
    const r=detailRange(tier)
    assert.ok(r>=60&&r<=180)
    if(tier)assert.ok(r<detailRange(tier-1))
    assert.equal(depthShown(10,r),1);assert.equal(depthShown(r*NEAR,r),1)
    assert.ok(depthShown((r*NEAR+r)/2,r)>0&&depthShown((r*NEAR+r)/2,r)<1)
    assert.equal(depthShown(r,r),0);assert.equal(depthShown(r+50,r),0)
  }
  assert.equal(detailRange(undefined),detailRange(0))
  assert.ok(detailRange(0)>=80&&detailRange(0)<=180,'full 3D within about 180 m') // B2322
  // Parts come in 100 m squares, the same ones art.js batch() uses.
  assert.equal(cellOf(49,49),'0,0');assert.equal(cellOf(51,-51),'1,-1')
})
test('B960 instances a tile holds are bounded: a big block costs about a thousand, and the tile stops at MOST',()=>{
  const line=rect(90,12),k=collector(),house=typed('panel9',line,28)
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  facades(k).add(line,0,28,undefined,[],undefined,undefined,house)
  assert.ok(k.count>500&&k.count<1600,'a 90 m nine-storey block: '+k.count)
  // Small houses cost little.
  const w=collector(),small=rect(10,8)
  facades(w).add(small,0,8,undefined,[],undefined,undefined,typed('woodhouse',small,8,{eaves:4.5}))
  assert.ok(w.count>5&&w.count<80,'a wooden house: '+w.count)
  // Past MOST no more windows are framed, only entrances may still come.
  const full=collector()
  for(let i=0;full.count<MOST&&i<200;i++)facades(full).add(rect(90,12,0,i*20),0,28,undefined,[],undefined,undefined,typed('panel9',rect(90,12,0,i*20),28))
  const before=full.count
  facades(full).add(rect(90,12,0,5000),0,28,undefined,[],undefined,undefined,typed('panel9',rect(90,12,0,5000),28))
  assert.ok(full.count-before<120,'only the entrances past the cap: '+(full.count-before))
  // One mesh of each of the two shapes for every 100 m square.
  const root={children:[],add(m){this.children.push(m)}}
  k.finish(root,[])
  assert.ok(root.children.length<=4&&root.children.every(m=>m.isInstancedMesh&&m.userData.facadeKit))
  assert.equal(root.children.reduce((s,m)=>s+m.count,0),k.count)
})
test('B960 a ground-floor part gives way to a kept spot (a shop front, a marker); upper floors stay',()=>{
  const line=rect(60,12)
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  // B1837: a collector lets go of its parts once they are meshes, so each root has its own.
  const built=()=>{const k=collector();facades(k).add(line,0,14,undefined,[],undefined,undefined,typed('khrushchovka',line,14));return k}
  const count=root=>root.children.reduce((s,m)=>s+m.count,0)
  const a={children:[],add(m){this.children.push(m)}},b={children:[],add(m){this.children.push(m)}}
  built().finish(a,[]);built().finish(b,[[30,0,4]])
  const whole=count(a),once=built(),c={children:[],add(m){this.children.push(m)}};once.finish(a,[]);once.finish(c,[])
  assert.equal(c.children.length,0,'nothing is kept after the meshes are made')
  assert.ok(count(b)<whole&&whole-count(b)<20)
})
test('B1964: a stairwell and a step leave room to walk between the wall and the road',()=>{
  assert.equal(stairOut(5,1.1),1.1);assert.ok(Math.abs(stairOut(1.9,1.1)-.7)<1e-9);assert.equal(stairOut(.5,1.1),DOORSTEP.least)
  assert.equal(stepDepth(5,1.2),1.2);assert.ok(Math.abs(stepDepth(.9,1.2)-.7)<1e-9);assert.equal(stepDepth(.4,1.2),0)
  assert.equal(stepTop(0,-1),.1);assert.equal(stepTop(0,.09),.14);assert.equal(stepTop(0,.5),.16)
})
test('B1982 the lists of a tile being built go on to the next: the same numbers, no list of its own for each tile',async()=>{
  const {Pile,spareBytes}=await import('../public/piles.js'),{floats,indexed}=await import('../public/pile-art.js')
  const fill=(p,n)=>{for(let i=0;i<n;i++){p.push(i+.1);p.push(i,-i);p.push(i,.5,i);p.push(1,2,3,i)}return p},want=n=>Array.from({length:n},(_,i)=>[i+.1,i,-i||0,i,.5,i,1,2,3,i]).flat()
  const a=fill(new Pile(),3000);assert.deepEqual([...a.numbers].map(v=>v||0),want(3000));assert.equal(a.length,30000)
  assert.deepEqual(floats(a,3).array,new Float32Array(a.numbers))
  const room=a.a;a.clear();assert.equal(a.length,0);assert.ok(spareBytes()>=room.byteLength)
  const b=fill(new Pile(),50);assert.equal(b.a,room,'the next one writes into it');assert.deepEqual([...b.numbers].map(v=>v||0),want(50),'and nothing of the last is left')
  const c=fill(new Pile(),50);assert.notEqual(c.a,b.a,'two at once have a list each');c.three([7,8,9]);assert.deepEqual([...c.numbers.slice(-3)],[7,8,9])
  const i=new Pile();i.push(0,1,2);assert.equal(indexed(i).array.constructor,Uint16Array);i.push(65535);assert.equal(indexed(i).array.constructor,Uint32Array)
  a.clear();assert.equal(a.length,0,'emptied twice does no harm')
})
