// B1486, B1487: the Varbola school court with Kaarel and Andrus, their missions, and their two cars by the school road.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {floors} from '../public/clearings.js'
import '../public/varbola-court-art.js'
import {readFileSync} from 'node:fs'
import {frame,world,local,pad,onPad,paint,lines,posts,reachOut,hoop,spotsUV,goal,bin,bench,lads,seatOf,talkSpot,cars,carOf,roadLine,rest,parked,astray,home,dayOf,dayMs,pay,tea,
  fresh,revive,offer,sealed,handOver,won,stolen,sulking,grudgeMs,hostile,range,hitChance,rim,spots,startGame,shoot,ballSpot,andrusSpot,
  andrusThrow,botChance,botSpot,players} from '../public/varbola-court-rules.js'
import {judge,after,power,msPerMetre,aimAt,toHoop,offSpot,spotSlack,outAt} from '../public/plugins/horse/rules.js'
import {vehicles} from '../public/motion.js'
import {cars as makes,iceTea} from '../public/parody-names.js'
import {hulls} from '../public/thing-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {shopOf,buy} from '../public/shop-rules.js'
import {foodOf} from '../public/foods.js'
import {looks} from '../public/food-art.js'
import {bitesIn} from '../public/bite-rules.js'

const court=[-15653.3,43877.3],verge=[-15681.9,43878.9] // Karl's two ?at= spots
// The school's east wing (rural.bin) and the school road beside it.
const school=[[-15683.8,43866.2],[-15688.4,43892.3],[-15705,43889.4],[-15704.3,43885.5],[-15709.1,43884.6],[-15705.9,43866.6],[-15700.9,43867.5],[-15700.1,43863.3]]
const toLine=([a,b],x,z)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z)}
function tile(x=-15600){
  const t={x,z:43800,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>31.4}
  for(const f of floors)f(t)
  return t
}

test('B1486: the court lies on the lawn at Karl\'s spot, clear of the school road and the school',()=>{
  const ends=[world(posts[0],0),world(posts[1],0)]
  assert.ok(Math.min(...ends.map(e=>Math.hypot(e.x-court[0],e.z-court[1])))<8)
  assert.ok(Math.hypot(ends[0].x-ends[1].x,ends[0].z-ends[1].z)>24)
  for(const [u,v] of [[pad.u0,pad.v0],[pad.u1,pad.v1],[pad.u0,pad.v1],[goal.u,goal.v],[bench.u,bench.v],[posts[0],0]]){
    const q=world(u,v);assert.ok(toLine(roadLine,q.x,q.z)>20,u+','+v);assert.ok(q.x>Math.max(...school.map(p=>p[0])))
  }
  const q=local(...Object.values(world(3,-2)));assert.ok(Math.abs(q.u-3)<1e-9&&Math.abs(q.v+2)<1e-9)
  // The bin stands by the court, the bench next to it, both on the goal's side; the lads sit on the bench.
  assert.ok(Math.hypot(bin.u-bench.u,bin.v-bench.v)<3&&bench.v>pad.v1&&goal.v>bench.v)
  assert.deepEqual(lads.map(l=>l.name).sort(),['Andrus','Kaarel'])
  for(const l of lads){const s=seatOf(l),b=world(bench.u,bench.v);assert.ok(Math.hypot(s.x-b.x,s.z-b.z)<bench.w/2)}
  assert.ok(Math.hypot(talkSpot.x-world(bench.u,bench.v).x,talkSpot.z-world(bench.u,bench.v).z)<1.5)
})
test('B1499: the court is the paved rectangle of the aerial photo, painted, hoops at its short ends',()=>{
  // Measured on the Maa-amet orthophoto at 0.1 m a pixel: 28.2 x 14.8 m, the long side 10.2° south of east, middle at
  // -15640.6,43875.7.
  assert.ok(Math.abs(pad.u1-pad.u0-28.2)<.3&&Math.abs(pad.v1-pad.v0-14.8)<.3)
  const e=world(1,0),deg=Math.atan2(e.z-frame.z,e.x-frame.x)*180/Math.PI
  assert.ok(Math.abs(deg-10.2)<.5,deg);assert.ok(Math.hypot(frame.x+15640.6,frame.z-43875.7)<.5)
  // Hoops: posts on the pavement behind the middle of each baseline, the rims 1.575 m in, the board in front of the post.
  for(const u of posts)assert.ok(onPad({u,v:0})&&!onPad({u,v:0},.5)&&Math.abs(u)>lines.end)
  assert.ok(Math.abs(hoop.u-(-lines.end+1.575))<1e-9&&hoop.v===0&&reachOut>1.5)
  // Lines: all on the pavement; the three-point arc 6.75 m round the rim, its straight parts 0.9 m in from the sides.
  const ps=paint().flat();assert.ok(ps.length>100&&ps.every(([u,v])=>onPad({u,v},.25)))
  const arc=ps.filter(([u,v])=>Math.abs(Math.hypot(u-hoop.u,v)-6.75)<1e-6&&u>hoop.u+2);assert.ok(arc.length>10)
  assert.ok(ps.some(([u,v])=>Math.abs(Math.abs(v)-(lines.side-.9))<1e-9&&u===-lines.end))
  // The shooting spots on the court: the free-throw line, behind the arc, a corner three; bench, bin and goal off it.
  assert.ok(spotsUV.every(q=>onPad(q,.3)))
  assert.ok(spotsUV.some(q=>Math.abs(q.u-(-lines.end+lines.ft))<1e-9&&q.v===0))
  assert.ok(spotsUV.filter(q=>Math.hypot(q.u-hoop.u,q.v)>lines.r3||Math.abs(q.v)>lines.side-.9).length>=3)
  for(const q of [bench,bin,goal,{u:goal.u,v:goal.v-goal.d}])assert.ok(!onPad(q,-.8),JSON.stringify(q))
})
test('B1486, B1487: the tile with the court builds it, keeps trees off and parks both cars',()=>{
  const t=tile()
  assert.ok(t.g.children.length===1&&t.solids.length>=5)
  assert.ok(t.g.children[0].children.filter(m=>m.isMesh&&!m.isInstancedMesh).length===2) // the asphalt and its lines
  assert.ok(t.keep.some(([x,z,r])=>Math.hypot(x-frame.x,z-frame.z)<5&&r>15))
  assert.deepEqual(t.rides.map(v=>v.id).sort(),cars.map(c=>c.id).sort())
  assert.ok(!tile(-15300).rides.some(v=>v.id.startsWith('varbola:'))) // only the tile that holds it
})
test('B1487: two made-up cars in a row on the verge, parallel to the road and off it',()=>{
  const [a,b]=roadLine,road=Math.atan2(b[0]-a[0],b[1]-a[1]) // nose north (-z ahead), along the road
  for(const c of cars){
    assert.ok(vehicles[c.type]&&hulls[c.type]&&wheelSpots[c.type],c.type)
    assert.ok(makes[c.type]&&!/audi|bmw|avant|quattro/i.test(makes[c.type]),makes[c.type])
    assert.ok(Math.hypot(c.x-verge[0],c.z-verge[1])<6)
    const off=toLine(roadLine,c.x,c.z);assert.ok(off>4.5&&off<7,c.id+' '+off)
    assert.ok(Math.abs(Math.atan2(Math.sin(c.a-road),Math.cos(c.a-road)))<.01)
  }
  assert.ok(Math.hypot(cars[0].x-cars[1].x,cars[0].z-cars[1].z)>hulls.Wagon.size[1]+.5)
  assert.ok(vehicles.Saloon.speed<vehicles.Sport.speed&&vehicles.Wagon.drive==='front'&&vehicles.Saloon.drive==='rear')
  assert.equal(carOf('varbola:kombi').owner,'andrus')
})
test('B1487: a car left elsewhere goes back home, a driven one does not',()=>{
  const c=cars[1],v=parked(c)
  assert.equal(astray(v,false,c),false);assert.equal(home(undefined,c),true)
  assert.equal(astray({...v,x:v.x+20},false,c),true);assert.equal(astray({...v,x:v.x+20},true,c),false)
  assert.equal(astray({...v,wear:1},false,c),true);assert.equal(home({...v,a:v.a+1},c),false)
  assert.equal(rest,30e3)
})
test('B1487: theft makes them hostile until 120 m away or both cars are back, never in peaceful mode',()=>{
  assert.equal(hostile(true,30,true,false,false),true)
  assert.equal(hostile(true,30,false,false,false),true) // left the car astray: still angry
  assert.equal(hostile(true,30,false,true,false),false) // both home again
  assert.equal(hostile(true,30,true,true,false),true) // still sitting in it
  assert.equal(hostile(true,range+1,true,false,false),false)
  assert.equal(hostile(true,30,true,false,true),false)
  assert.equal(hostile(false,30,true,false,false),false)
  assert.ok(hitChance(10,false)>hitChance(100,false)&&hitChance(30,true)<hitChance(30,false))
  const now=1e12,s=stolen({...fresh(),errand:true},now)
  assert.equal(s.errand,false);assert.equal(sulking(s,now),grudgeMs)
  assert.equal(offer(s,'andrus',3,now+1000),'grudge');assert.equal(offer(s,'kaarel',3,now+grudgeMs),'open')
})
test('B1486: each mission pays once a city day, the tea only new and unopened',()=>{
  const epoch=0,d=dayOf(dayMs*10,epoch),now=1e12
  assert.equal(dayOf(dayMs*10+dayMs*.49,epoch),d);assert.equal(dayOf(dayMs*10+dayMs*.51,epoch),d+1) // turns at midnight
  const s=fresh(),stats={money:0,snack:null}
  assert.equal(offer(s,'andrus',d,now),'open');assert.equal(won(s,stats,d,now),pay.hoops);assert.equal(offer(s,'andrus',d,now),'done')
  assert.equal(won(s,stats,d,now),0);assert.equal(offer(s,'andrus',d+1,now),'open')
  const full=bitesIn(foodOf(tea.key))
  assert.equal(handOver(s,stats,d,now,full),0) // not asked yet
  s.errand=true;assert.equal(offer(s,'kaarel',d,now),'errand')
  stats.snack={k:tea.key,left:full-1};assert.ok(!sealed(stats.snack,full));assert.equal(handOver(s,stats,d,now,full),0)
  stats.snack={k:tea.key,left:full,b:0};assert.equal(handOver(s,stats,d,now,full),pay.tea)
  assert.equal(stats.snack,null);assert.equal(stats.money,pay.hoops+pay.tea);assert.equal(offer(s,'kaarel',d,now),'done')
  assert.deepEqual(revive(JSON.parse(JSON.stringify(s))),s);assert.deepEqual(revive({hoops:'x',errand:1,grudge:-5}),fresh())
})
test('B1486: the Puhvet 24h sells the lemon iced tea under a made-up brand, as a bottle in the hand',()=>{
  const s=shopOf('puhvet'),i=s.menu.find(m=>m.id===tea.id)
  assert.ok(i&&/Sidruni jäätee/.test(i.name)&&i.name.includes(iceTea)&&!/nestea|lipton|fuze/i.test(i.name))
  const stats={money:10,health:100},r=buy(stats,s,tea.id)
  assert.ok(r.ok&&r.food===tea.key&&stats.money<10)
  const f=foodOf(tea.key);assert.ok(f.drink&&looks[f.look])
})
// B1570: the Varbola game plays on the rules of the Vana-Kalamaja court (plugins/horse/rules.js).
const at=(q,da=0)=>({x:q.x,z:q.z,a:aimAt(q,rim)+da})
const held=(g,who)=>({...g,owner:who})
test('B1570: viis miinust with Andrus is scored by the horse rules: the throw, the gold spot and the minuses',()=>{
  const src=readFileSync(new URL('../public/varbola-court.js',import.meta.url),'utf8')
  // B1595: the match is the shared horse-court.js, which plays on the horse rules.
  const shared=readFileSync(new URL('../public/horse-court.js',import.meta.url),'utf8')
  assert.match(src,/from '\.\/horse-court\.js'/);assert.match(shared,/from '\.\/plugins\/horse\/rules\.js'/)
  assert.doesNotMatch(src,/meter|sweet|powerErr|launch\(|step\(/) // the old swing meter and ball physics are gone
  for(const q of spots){
    const d=toHoop(q,rim)
    // The same throw as on the Vana-Kalamaja court: power within 1.45 m of the distance, facing the hoop.
    for(const [pw,da,hit] of [[d,0,true],[d+1.3,0,true],[d-2,0,false],[d+2,0,false],[d,.4,false]]){
      const g=shoot(held(startGame(),'player'),'player',at(q,da),pw)
      assert.equal(g.attempt.hit,hit,q.x+' '+pw+' '+da);assert.equal(g.attempt.hit,judge(at(q,da),pw,rim).hit)
    }
    assert.ok(shoot(held(startGame(),'player'),'player',at(q),power(d*msPerMetre)).attempt.hit) // F held d·85 ms
  }
  let g=startGame()
  assert.equal(shoot(g,'player',at(spots[0]),5),g) // the ball must be in the hand first
  assert.equal(shoot(held(g,'andrus'),'andrus',at(spots[0]),5).turn,'player') // not his turn: unchanged
  // A plain miss costs nothing; a basket makes Andrus match it from the gold spot, where the ball then waits.
  g=shoot(held(g,'player'),'player',at(spots[1]),toHoop(spots[1],rim)+3)
  assert.deepEqual(g.scores,{});assert.equal(g.turn,'andrus');assert.equal(g.challenge,false);assert.equal(g.owner,null)
  g=shoot(held(g,'andrus'),'andrus',at(spots[2]),0);assert.equal(g.round,1);assert.deepEqual(ballSpot(g),spots[1])
  g=shoot(held(g,'player'),'player',at(spots[3]),toHoop(spots[3],rim))
  assert.equal(g.challenge,true);assert.deepEqual(andrusSpot(g,{x:0,z:0}),{x:spots[3].x,z:spots[3].z})
  const side=andrusSpot(g,spots[3]);assert.ok(!offSpot(side,g.attempt)&&Math.hypot(side.x-spots[3].x,side.z-spots[3].z)>.9)
  g=shoot(held(g,'andrus'),'andrus',at(spots[3]),1);assert.deepEqual(g.scores,{andrus:1});assert.equal(g.challenge,false)
  // Same bookkeeping as the room's after(): the next shooter, the minus, the gold spot.
  const r=after({scores:{andrus:1},challenge:true},players,'player',false)
  assert.deepEqual(r,{scores:{andrus:1,player:1},out:false,challenge:false,next:'andrus'})
  assert.ok(!offSpot({x:1,z:spotSlack-.01},{x:1,z:0})&&offSpot({x:1,z:spotSlack+.01},{x:1,z:0}))
})
test('B1570: five minuses end the game; the winner reaches the mission as before',()=>{
  // Player makes every basket, Andrus misses every match: after five he is out and the player has won.
  const play=(mine,his)=>{
    let g=startGame()
    for(let i=0;i<40&&!g.done;i++){
      const who=g.turn,q=who==='player'?spots[1]:andrusSpot(g,{x:0,z:0}),made=who==='player'?mine:his
      const t=andrusThrow(q,made,.3);g=shoot(held(g,who),who,t,t.pw)
    }
    return g
  }
  let g=play(true,false);assert.equal(g.done,'player');assert.equal(g.scores.andrus,outAt);assert.ok(!g.scores.player)
  {const h=held(g,g.turn);assert.equal(shoot(h,g.turn,at(spots[0]),5),h)} // over
  const s=fresh(),stats={money:0},d=3,now=1e12
  assert.equal(won(s,stats,d,now),pay.hoops);assert.equal(offer(s,'andrus',d,now),'done')
  // Lost: no pay, Andrus still offers a rematch today.
  g=play(false,true);assert.equal(g.done,'andrus');assert.equal(g.scores.player,outAt)
  const s2=fresh();assert.equal(offer(s2,'andrus',d,now),'open')
})
test('B1570: Andrus makes about half, a made throw goes in and a missed one clearly misses',()=>{
  for(const q of spots)for(const r of [0,.3,.49,.5,.8,.99]){
    const y=andrusThrow(q,true,r),n=andrusThrow(q,false,r)
    assert.ok(judge(y,y.pw,rim).hit);assert.ok(!judge(n,n.pw,rim).hit,q.x+' '+r)
  }
  assert.ok(botChance(2.5)>botChance(6.5)&&botChance(4)>.4&&botChance(4)<.65)
  for(const s of spots){const b=botSpot(s,s);assert.ok(onPad(local(b.x,b.z),.3))}
})
