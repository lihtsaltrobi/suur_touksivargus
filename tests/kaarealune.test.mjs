// B1488: the kaarealune in Varbola, open on the park side, and Geiro on its bench.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {floors} from '../public/clearings.js'
import {built} from '../public/kaarealune-art.js'
import {outline,frame,world,local,middle,W,L,wall,roof,roofAt,door,board,pier,posts,benches,seatH,geiro,seat,talkSpot,reach,hail,
  mound,moundAt,poles,trees,clear,owns,replaced,talk,answer,greet} from '../public/kaarealune-rules.js'
import {within} from '../public/busstation-rules.js'

const spot=[-15531.2,44097.1] // Karl's ?at=
// OSM ways round it (2026-12-18): the Rapla–Varbola road, its sidewalk, Kaevu tee to the west, the lane to the south.
const road=[[-15495.8,44047.8],[-15538.6,44043.1],[-15593,44035.4]]
const sidewalk=[[-15548,44059.3],[-15541.7,44060.7],[-15532.9,44062.6],[-15523.3,44063.8],[-15512.7,44064],[-15504.3,44063.4]]
const kaevu=[[-15568.2,44089.8],[-15561,44082],[-15548,44059.3],[-15538.6,44043.1]]
const lane=[[-15533.2,44098.6],[-15538.4,44104.9],[-15546.5,44108.7],[-15553.4,44106.5],[-15568.2,44089.8]]
const mansion=[[-15570.5,44071.2],[-15575.2,44067.5],[-15567.6,44058],[-15562.9,44061.8]] // Mõisa kelder, its neighbour
function off(line,x,z){
  let best=Infinity
  for(let i=0;i+1<line.length;i++){
    const [a,b]=line[i],[c,d]=line[i+1],dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    best=Math.min(best,Math.hypot(a+dx*t-x,b+dz*t-z))
  }
  return best
}
const ground=29.5
function tile(x=-15600,z=44100){
  const t={x,z,g:new T.Group(),keep:[],rides:[],solids:[],props:[],height:()=>ground}
  for(const f of floors)f(t)
  return t
}
const inside=(b,x,z)=>{const dx=x-b.x,dz=z-b.z;return Math.abs(dx*b.c-dz*b.s)<b.w/2&&Math.abs(dz*b.c+dx*b.s)<b.d/2}
const top=(b,x,z)=>b.roofAt?b.roofAt(x,z):b.h

test('B1488: the kaarealune stands on its OSM outline at Karl\'s spot, the door end towards the road',()=>{
  assert.ok(Math.hypot(middle.x-spot[0],middle.z-spot[1])<15)
  assert.ok(W>4&&W<5&&L>9.5&&L<10.5,W+' x '+L)
  for(const [u,v] of [[.3,.3],[W-.3,L-.3],[W/2,L/2]]){const q=world(u,v);assert.ok(within(outline,q.x,q.z),u+','+v)}
  const q=local(...Object.values(world(2,7)));assert.ok(Math.abs(q.u-2)<1e-9&&Math.abs(q.v-7)<1e-9)
  // The door's end (v 0) is the one nearer the road; the open side (+u) looks away from Kaevu tee, which Karl's
  // pictures 18 and 19 were taken from.
  const n=world(W/2,0),s=world(W/2,L),open=world(W+1,L/2),closed=world(-1,L/2)
  assert.ok(off(road,n.x,n.z)<off(road,s.x,s.z)-8)
  assert.ok(off(kaevu,closed.x,closed.z)<off(kaevu,open.x,open.z))
  assert.ok(door.u-door.w/2>wall.t&&door.u+door.w/2<board.u-board.w/2&&board.u+board.w/2<W)
  // Clear of the road, its sidewalk and the lanes: the mound, the trees and the poles.
  const far=(x,z,r)=>off(road,x,z)>r+4&&off(sidewalk,x,z)>r+1.5&&off(kaevu,x,z)>r+2&&off(lane,x,z)>r+2
  for(const [u,v] of [[-mound.R,L/2],[W/2,-mound.R],[W/2,L+mound.R],[W+mound.R,0],[W+mound.R,L]]){const p=world(u,v);assert.ok(far(p.x,p.z,0),u+','+v)}
  for(const [u,v] of trees){const p=world(u,v);assert.ok(far(p.x,p.z,1),'tree '+u+','+v);assert.ok(!(u>W&&u<W+6&&v>0&&v<L),'tree before the opening')}
  for(const P of poles){const p=world(P.u,P.v);assert.ok(far(p.x,p.z,.3),'pole '+P.v);assert.ok(off(road,p.x,p.z)<off(road,n.x,n.z))}
  assert.equal(poles.filter(P=>P.strut).length,1)
  // The generic house on the outline gives way; the manor cellar next door does not.
  assert.ok(replaced(outline)&&!replaced(mansion))
  assert.ok(Math.hypot(clear[0]-middle.x,clear[1]-middle.z)<1&&clear[2]>L)
})
test('B1488: the roof comes down low at both long sides, the mound hugs the closed side and leaves the open one, benches at the ends (B1501)',()=>{
  // A hipped mansard: steep low ring, flat top; everywhere over the walls and higher in the middle.
  assert.ok(roofAt(-roof.over,L/2)<2.2&&roofAt(W+roof.over,L/2)>=1.9) // low, but a head clears it
  assert.ok(roofAt(0,L/2)>=wall.h&&roofAt(W/2,L/2)===roof.ridge)
  assert.ok(roofAt(roof.inset,L/2)-roofAt(0,L/2)>roofAt(W/2,L/2)-roofAt(roof.inset,L/2)) // the low ring is the steeper
  assert.ok(Math.abs(roofAt(W/2,0)-roofAt(0,L/2))<1e-9) // hipped at the ends too
  assert.equal(moundAt(W/2,L/2),0)
  assert.ok(moundAt(-.2,L/2)>1.3&&moundAt(-.2,L/2)<roofAt(-.2,L/2)-.3) // the roof's edge just over the grass
  for(let v=1.5;v<=L-1.5;v+=.5)assert.ok(moundAt(W+.5,v)<.35,'open side at '+v)
  assert.ok(moundAt(W+.5,-.5)>.5&&moundAt(W+.5,L+.5)>.5) // shoulders by the ends, as in pictures 16 and 19
  assert.ok(moundAt(door.u,-1.2)<.2) // level in front of the door
  assert.equal(moundAt(-mound.R-.1,L/2),0)
  // B1501: the benches stand across the two narrow ends, parallel to the end walls, Geiro on the south one; the north
  // one leaves the door's width free, both stop short of the open side, under the roof.
  assert.equal(benches.length,2)
  const [nb,sb]=benches
  assert.ok(nb.v<1&&sb.v>L-1,'at the ends')
  for(const b of benches){
    assert.ok(b.u1-b.u0>1.2&&b.u1-b.u0>3*.42,'parallel to the short side') // long along u, the end wall's direction
    assert.ok(b.u0>=wall.t&&b.u1<=W-wall.t-.1,'clear of the open side')
    assert.ok(roofAt((b.u0+b.u1)/2,b.v)>2.5)
  }
  assert.ok(nb.u0>door.u+door.w/2+.15,'the door stays free')
  assert.ok(geiro.u>sb.u0+.3&&geiro.u<sb.u1-.3&&Math.abs(geiro.v-sb.v)<.2)
  const g=local(talkSpot.x,talkSpot.z)
  assert.ok(g.u>wall.t&&g.u<W-.6&&g.v>posts[1]&&g.v<L-pier-.8&&Math.hypot(talkSpot.x-seat.x,talkSpot.z-seat.z)<reach)
})
test('B1488: the tile builds it with walls to bump into and an open side to walk in by',()=>{
  const t=tile()
  assert.ok(owns(t)&&!owns(tile(-15300)))
  assert.ok(t.g.children.some(o=>o.name==='Kaarealune')&&t.keep.includes(clear))
  assert.ok(Math.abs(built.y-ground-.02)<1e-9)
  // Walls of the closed sides block; the walk from the grass east of it to Geiro meets nothing above a step.
  const blocks=(x,z,y)=>t.solids.some(b=>inside(b,x,z)&&top(b,x,z)>y+.32)
  for(const [u,v] of [[wall.t/2,L/2],[W/2,wall.t/2],[W/2,L-wall.t/2],[W-wall.t/2,pier/2]]){const q=world(u,v);assert.ok(blocks(q.x,q.z,ground),u+','+v)}
  const g=local(talkSpot.x,talkSpot.z)
  const walk=(from,to,y)=>{
    for(let k=0;k<=1;k+=.02){
      const x=from.x+(to.x-from.x)*k,z=from.z+(to.z-from.z)*k
      assert.ok(!blocks(x,z,y),'blocked at '+k.toFixed(2))
      for(const b of t.solids)if(inside(b,x,z)&&top(b,x,z)<=y+.32)y=Math.max(y,top(b,x,z))
    }
    return y
  }
  assert.ok(Math.abs(walk(world(W+6,g.v),talkSpot,ground)-built.y-.05)<.01) // on the floor
  // B1501: from just inside the door, the floor to the talk spot is free of benches too.
  walk(world(door.u,wall.t+.15),talkSpot,built.y+.05)
  // The posts of the open side stand where the walk does not pass; the mound is walkable ground.
  for(const v of posts){const q=world(W-wall.t/2,v);assert.ok(blocks(q.x,q.z,ground))}
  const hill=t.solids.find(b=>b.roofAt),w=world(-1,L/2)
  assert.ok(hill&&Math.abs(hill.roofAt(w.x,w.z)-ground-moundAt(-1,L/2))<1e-9)
  assert.ok(t.props.length>=trees.length)
})
test('B1488: Geiro asks whether the boys come to Varbola, three answers, a reply to each',()=>{
  assert.equal(talk.name,'Geiro')
  assert.equal(talk.ask,'Kas poisid nv-l Varbsi ka tulevad v?')
  assert.deepEqual(talk.replies.map(r=>r[0]),['Jah, tuleme','Ei tea veel','Ei, seekord mitte'])
  for(let i=0;i<3;i++){assert.ok(answer(i).length>10&&answer(i).length<90);assert.equal(answer(i),talk.replies[i][1])}
  assert.equal(new Set(talk.replies.map(r=>r[1])).size,3)
  assert.equal(answer(5),'')
  // He asks once as the player comes near, and again only after they have walked off.
  let s=greet(false,20);assert.deepEqual(s,{near:false,ask:false})
  s=greet(s.near,hail-.5);assert.deepEqual(s,{near:true,ask:true})
  s=greet(s.near,hail+1);assert.deepEqual(s,{near:true,ask:false})
  s=greet(s.near,2);assert.equal(s.ask,false)
  s=greet(s.near,hail+3);assert.equal(s.near,false)
  assert.equal(greet(s.near,hail).ask,true)
  assert.ok(seatH>.4&&seatH<.5)
})
