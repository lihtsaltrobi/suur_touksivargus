// B1475: more people where and when the city is busy (throng-rules.js), within the quality tier's cap, the far ones
// drawn as one plain figure each (throng-art.js), and the street walkers and talking pairs that follow it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spot,density,throng,peak,walkersFor,need,gate,cap,caps,extraFor,top,centres,simple,farFor,slack,hours} from '../public/throng-rules.js'
import {spots,out,share,more} from '../public/chats-rules.js'
import {standIns,figureGeometry} from '../public/throng-art.js'
import {nearBox,sunBox} from '../public/shadow-rules.js'
import {T,pedestrian,dispose} from '../public/art.js'
import {wardrobe} from '../public/crowd.js'
import {stepNpc} from '../public/npc-motion.js'
import {inOldTown} from '../public/oldtown-rules.js'
import {people,mostFor} from '../public/shoppers-rules.js'
import {solid,inside,distance} from '../public/shapes.js'

const at=(h,extra={})=>({minutes:h*60,season:'winter',day:3,...extra})
// Viru väljak, Raekoja plats, a Lasnamäe street (Linnamäe tee) and a Mustamäe yard.
const viru=[1160,162],raekoja=[637.7,117.8],lasnamae=[6416,-692],mustamae=[-2000,3000]
const d=([x,z],h,extra)=>throng(x,z,at(h,extra))

test('the centre, the Old Town and the shopping centres are busier than a suburb; a suburb by day stays as before',()=>{
  for(const busy of [viru,raekoja])assert.ok(d(busy,13)>=2*d(lasnamae,13),'busy '+busy)
  for(const quiet of [lasnamae,mustamae]){
    assert.ok(d(quiet,13)>.85&&d(quiet,13)<1.15,'about one walker a stretch by day, '+d(quiet,13))
    assert.deepEqual(spot(...quiet),{})
  }
  // Every shopping centre is busier round it in its opening hours than a plain street.
  for(const c of centres.filter(c=>c.kind==='mall'))assert.ok(throng(c.x,c.z,at(13))>1.7,c.name)
  assert.ok(centres.some(c=>c.name==='Viru Keskus')&&centres.some(c=>c.name==='Balti jaam'),'from the game\'s places')
  // Cafés and a stop make a street busier, more cafés more but not without end.
  const cafes=n=>Array.from({length:n},(_,i)=>({x:mustamae[0]+i,z:mustamae[1],kind:'toitlustus'}))
  assert.ok(throng(...mustamae,at(19),{places:cafes(3)})>throng(...mustamae,at(19)))
  assert.equal(throng(...mustamae,at(19),{places:cafes(30)}),throng(...mustamae,at(19),{places:cafes(60)}))
  assert.ok(throng(...mustamae,at(8),{stops:[[mustamae[0]+5,mustamae[1],'Peatus','bus']]})>throng(...mustamae,at(8)))
  // Never more than `top` times the old walkers.
  for(const p of [viru,raekoja])for(let h=0;h<24;h+=.5)assert.ok(d(p,h,{season:'summer',day:6})<=top)
})

test('the day is busier than the night, except in the Old Town in the evening',()=>{
  for(const p of [viru,lasnamae,mustamae]){
    assert.ok(d(p,13)>d(p,23)*1.8,'night '+p)
    assert.ok(d(p,13)>d(p,3)*2.5,'small hours '+p)
  }
  assert.ok(inOldTown(...raekoja))
  assert.ok(d(raekoja,23)>.6*d(raekoja,13),'the Old Town keeps its evening')
  assert.ok(d(raekoja,23)>2*d(lasnamae,13),'busier at 23 than a suburb at noon')
  assert.ok(d(raekoja,4)<.5*d(raekoja,23),'but sleeps before dawn')
  // A shopping centre empties after closing, more than the street round it.
  assert.ok(hours.mall(23*60)<.2&&hours.mall(13*60)>.9)
  // The weekday rush adds a little at a stop; a weekend morning is quieter.
  const stop={commute:.3}
  assert.ok(density(stop,at(8))>density(stop,at(11)))
  assert.ok(density({},at(9,{day:6}))<density({},at(9,{day:3})))
  // Rain and snow keep some indoors, a little.
  for(const p of [viru,lasnamae]){
    assert.ok(d(p,13,{rain:1})<d(p,13)&&d(p,13,{rain:1})>.6*d(p,13))
    assert.ok(d(p,13,{snow:true})<d(p,13)&&d(p,13,{snow:true})>.8*d(p,13))
  }
})

test('each stretch starts its old walker and the new ones its peak asks for; a walker is out below the density now',()=>{
  for(let seed=0;seed<300;seed++){
    for(const most of [.5,1,1.5,2.2,3]){
      const list=walkersFor(seed,most)
      assert.ok(list[0]>=0&&list[0]<1,'the old walker always')
      assert.ok(list.length<=top&&list.slice(1).every(n=>n<most))
      assert.deepEqual(list,walkersFor(seed,most),'the same for every player')
    }
    assert.equal(Math.floor(need(seed,2)),2)
  }
  // Over many stretches as many walkers are out as the density says.
  const stretches=Array.from({length:4000},(_,i)=>walkersFor(i,peak(spot(...viru),'winter')))
  for(const h of [3,13,23]){
    const want=d(viru,h),outs=stretches.reduce((n,l)=>n+l.filter(q=>q<want).length,0)/stretches.length
    assert.ok(Math.abs(outs-want)<.06,h+': '+outs+' for '+want)
  }
  const quiet=Array.from({length:4000},(_,i)=>walkersFor(i,peak(spot(...lasnamae),'winter')))
  assert.ok(quiet.every(l=>l.length===1),'a quiet street starts just its old walker, as before')
  assert.ok(peak({},'summer')>=density({},at(13,{season:'summer'})))
})

test('the quality tier caps the walkers out at once, the lowest about as many as before',()=>{
  assert.ok(caps.every((c,i)=>!i||c<caps[i-1]),'fewer on a slower tier')
  assert.ok(cap(4)>=90&&cap(4)<=110&&cap(0)>=2.5*cap(4))
  assert.equal(cap(9),cap(4));assert.equal(cap(-1),cap(0))
  assert.ok(extraFor(4)<extraFor(0))
  const ratios=Array.from({length:900},(_,i)=>((i*7919)%1000)/600)
  for(let level=0;level<5;level++){
    const s=gate(ratios,cap(level)),n=ratios.filter(r=>r<s).length
    assert.ok(n<=cap(level),'tier '+level+': '+n)
    assert.ok(n>=cap(level)-2,'and fills it')
  }
  assert.equal(gate([.1,.5,.9,1.2],10),1,'no cap reached: all whose need is met')
  assert.equal(gate([.1,.5,.9],0),.1)
})

test('far walkers are drawn as plain figures in their own colours, with hysteresis at the edge',()=>{
  for(let level=0;level<5;level++){
    const f=farFor(level)
    assert.equal(simple(f+slack+.1,false,level),true)
    assert.equal(simple(f,false,level),false)
    assert.equal(simple(f,true,level),true,'stays simple inside the slack')
    assert.equal(simple(f-slack-.1,true,level),false)
  }
  const root=new T.Group(),actor=pedestrian(root,1,wardrobe(15),true),figures=standIns(4)
  assert.equal(actor.userData.palette.length,4)
  actor.position.set(10,2,-5);actor.rotation.y=1
  assert.ok(figures.add(actor))
  assert.equal(figures.mesh.count,1);assert.ok(figures.mesh.visible)
  const m=new T.Matrix4();figures.mesh.getMatrixAt(0,m)
  assert.ok(m.elements.every((v,i)=>Math.abs(v-actor.matrix.elements[i])<1e-5))
  const top=new T.Color().setHex(actor.userData.palette[2]),a=figures.mesh.geometry.attributes.topColor
  assert.ok(Math.abs(a.getX(0)-top.r)<1e-6&&Math.abs(a.getZ(0)-top.b)<1e-6)
  for(let i=1;i<4;i++)figures.add(actor)
  assert.equal(figures.add(actor),false,'full: the walker draws itself')
  figures.clear();assert.equal(figures.mesh.count,0);assert.equal(figures.mesh.visible,false)
  // The figure stands on the ground about as tall as a walker, every part one of the four colours.
  const g=figureGeometry();g.computeBoundingBox()
  assert.ok(Math.abs(g.boundingBox.min.y)<.05&&g.boundingBox.max.y>1.8&&g.boundingBox.max.y<2.05)
  assert.ok([...g.attributes.color.array].every((v,i)=>i%3?v===0:[0,1,2,3].includes(v)))
  // No limbs are posed for a walker drawn far off (npc-motion.js), its step goes on.
  const arm=actor.userData.joints.arms[0]
  actor.userData.far=true
  for(let k=0;k<5;k++){actor.position.x+=.3;assert.equal(stepNpc(actor,k*.2),false)}
  assert.equal(arm.rotation.x,0)
  actor.userData.far=false;actor.position.x+=.3
  assert.equal(stepNpc(actor,1.2),true)
  dispose(root)
})

test('a far walker is drawn into the near shadow map only when it can shade what that holds',()=>{
  const root=new T.Group(),actor=pedestrian(root,1,wardrobe(15),true),figures=standIns(4),at=new T.Vector3()
  const put=(x,z,h)=>{const way=new T.Vector3(0,h,-Math.sqrt(1-h*h)),b=sunBox(h);figures.casts(nearBox(at,way,b.distance,b.far),at);figures.clear();actor.position.set(x,0,z);figures.add(actor);return figures.mesh.castShadow}
  figures.add(actor);assert.equal(figures.mesh.castShadow,true,'without a box as before');figures.clear()
  assert.equal(put(0,-60,.8),false,'the sun is high: 60 m off it shades nothing near')
  assert.equal(put(0,-20,.8),true)
  assert.equal(put(60,0,.2),false,'beside the light')
  assert.equal(put(0,-60,.2),true,'towards a low sun its shadow may reach the map')
  figures.add(actor);assert.equal(figures.mesh.count,2)
  dispose(root)
})

test('talking pairs: more where it is busy, each out while the density is above its need',()=>{
  const street=(x,z)=>({x,z,ways:[{width:12,line:[[x-150,z],[x+150,z]]}]})
  const both=()=>12
  const count=([x,z],h)=>{let n=0,all=0;for(let i=0;i<120;i++){const list=spots(street(x,z+i*1.5),both,'winter');all+=list.length;n+=list.filter(s=>out(s,at(h))).length}return {n,all}}
  const busy=count(viru,13),quiet=count(lasnamae,13),night=count(lasnamae,23)
  assert.ok(busy.n>1.8*quiet.n,'busy '+busy.n+' quiet '+quiet.n)
  assert.ok(night.n<.6*quiet.n,'night '+night.n)
  // A quiet street by day: about a third of the spots, as before.
  const per=quiet.n/(120*5)
  assert.ok(per>.25&&per<.42,'share '+per)
  assert.ok(more>=2&&share===.34)
})

test('window shoppers and queues stand on the pavement at a door, not in the house or on the road',()=>{
  // A house south of z=-5 with its door 1.1 m out on the pavement (places.js), a street along z=6, 6 m wide.
  const house=solid(0,-10,40,10,8),road={line:[[-60,6],[60,6]],width:6}
  const blocked=(x,z)=>inside(house,x,z,.3)||distance(road.line,x,z,4)<road.width/2+.3
  const doors=Array.from({length:400},(_,i)=>({x:-18+i*.09,z:-3.9,a:0,places:[{kind:i%2?'toitlustus':'muuseum'}]}))
  const at13=at(13),busy=spot(...viru)
  const all=doors.flatMap(door=>people(door,at13,busy,blocked).map(q=>({...q,door})))
  assert.ok(all.some(q=>q.kind==='window')&&all.some(q=>q.kind==='queue'))
  for(const q of all){
    assert.ok(!blocked(q.x,q.z),'free ground')
    assert.ok(q.z>-5.2&&q.z<3,'between the wall and the kerb')
    assert.ok(Math.abs(q.a-q.door.a)<.3,'facing the wall or the door')
    if(q.kind==='queue')assert.equal(q.door.places[0].kind,'toitlustus','queues at food places')
    else assert.ok(Math.abs(q.z-(-4.5))<.01,'at the window, half a metre from the wall')
  }
  assert.deepEqual(people(doors[5],at13,busy,blocked),people(doors[5],at13,busy,blocked),'the same for everybody')
  // A road close to the door cuts the queue short; a quiet night has nobody.
  const tight=(x,z)=>blocked(x,z)||Math.abs(z+1)<1.4
  assert.ok(doors.every(door=>people(door,at13,busy,tight).every(q=>q.z<-2.3)))
  assert.equal(doors.flatMap(door=>people(door,at(3),{},blocked)).length,0)
  const quiet=doors.flatMap(door=>people(door,at13,{},blocked)).length
  assert.ok(all.length>1.8*quiet,'busier at Viru väljak '+all.length+' than in a suburb '+quiet)
  assert.ok(mostFor(4)<mostFor(0)&&mostFor(9)===mostFor(4))
})
// B1982: the half hours are worked out once for a season, not for every spot.
test('B1982 a spot is at its fullest what the fullest half hour of a weekday or a Sunday gives it', () => {
  const kinds=Object.keys(hours);let seed=3;const r=()=>(seed=(seed*48271)%2147483647)/2147483647
  for(let i=0;i<120;i++){
    const s=i?Object.fromEntries(kinds.filter(()=>r()<.4).map(k=>[k,r()*1.5])):null,season=['summer','autumn','winter','spring'][i%4]
    let most=0;for(const day of [3,6])for(let m=0;m<1440;m+=30)most=Math.max(most,density(s,{minutes:m,season,day}))
    assert.equal(peak(s,season),peak(s,season));assert.ok(Math.abs(peak(s,season)-most)<1e-12,season)
  }
})
