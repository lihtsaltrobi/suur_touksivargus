import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/lighthouse-rules.js'
import {beacon,drawn} from '../public/lighthouse-art.js'
import {Sheet} from '../public/old-farm-kit.js'
import {solid,inside} from '../public/shapes.js'

// A walker that only goes forward, kept and carried as lighthouse.js and the tile's height do it.
function walker(w){
  const q={u:0,v:w.way+1,y:0,least:0,drop:0}
  q.go=(a,d=.05)=>{q.u+=Math.sin(a)*d;q.v+=Math.cos(a)*d;const k=R.keep(w,q.u,q.v,q.y);if(k){q.u=k[0];q.v=k[1]}const h=R.carries(w,q.u,q.v,q.y);if(h!==null){q.drop=Math.max(q.drop,q.y-h);q.y=h}}
  return q
}
const turn=(q,to)=>{const t=Math.atan2(q.u,q.v);return Math.atan2(Math.sin(to-t),Math.cos(to-t))}
test('the towers of Hiiumaa are gone up by the stair, walked round on the gallery and left by the door, without a fall',()=>{
  assert.deepEqual(R.towers.map(w=>w.id).sort(),['kopu','ristna','tahkuna'])
  for(const w of R.towers){
    const q=walker(w);for(let i=0;i<600&&Math.hypot(q.u,q.v)>1;i++)q.go(Math.PI)
    for(let i=0;i<3000&&q.y<w.h-1e-6;i++)q.go(Math.atan2(q.u,q.v)+Math.PI/2)
    assert.equal(q.y,w.h,w.id+' up')
    const g=R.gate(w);for(let i=0;i<200&&Math.abs(turn(q,g))>.05;i++)q.go(Math.atan2(q.u,q.v)+Math.sign(turn(q,g))*Math.PI/2)
    for(let i=0;i<90;i++)q.go(g);assert.equal(R.where(w,q.u,q.v,q.y),'gallery',w.id+' out')
    for(let i=0;i<900;i++){q.go(Math.atan2(q.u,q.v)+(i%3?1.2:.1));assert.ok(R.reach(w,q.u,q.v)<w.rim-.2&&q.y===w.h,w.id+' stays within the rail')}
    for(let i=0;i<900&&Math.abs(turn(q,g))>.05;i++)q.go(Math.atan2(q.u,q.v)+Math.sign(turn(q,g))*Math.PI/2)
    for(let i=0;i<90;i++)q.go(g+Math.PI);q.drop=0
    for(let i=0;i<4000&&q.y>.05;i++)q.go(Math.atan2(q.u,q.v)-Math.PI/2)
    assert.ok(q.y<.06&&q.drop<.2,w.id+' down without a fall '+q.drop)
  }
})
test('no wall of a tower stands in its way: the door, the stair and the gate let a walker of .32 m by, every other way in is shut',()=>{
  for(const w of R.towers){
    const all=R.walls(w).map(([u,v,wide,deep,top,a])=>solid(u,v,wide,deep,top,a)),low=all,hit=(u,v)=>low.some(b=>inside(b,u,v,.32))
    for(let v=w.way+1;v>1;v-=.05)assert.ok(!hit(0,v),w.id+' the door at '+v.toFixed(2))
    for(let i=0;i<72;i++){const a=i*Math.PI/36;assert.ok(!hit(Math.sin(a)*R.STAIR.far,Math.cos(a)*R.STAIR.far),w.id+' the stair at '+i*5)}
    for(let i=4;i<69;i++){const a=i*Math.PI/36,r=(w.hull+1.85)/2;assert.ok(hit(Math.sin(a)*r,Math.cos(a)*r),w.id+' shut at '+i*5)}
  }
})
test('the ground is the ground to whoever asks without a height, and the camera stays inside',()=>{
  const w=R.towerOf('ristna'),t={beacons:[w],grid:{}},at=R.at(w,1,0),ground=()=>2
  assert.equal(R.towerHeight(t,at.x,at.z,null,2,ground),2);assert.ok(R.towerHeight(t,at.x,at.z,14,2,ground)>8)
  for(const [u,v,y] of [[1,0,8],[0,1.1,w.h],[0,2.6,w.h]])for(let i=0;i<24;i++){const a=i*Math.PI/12,d=R.arm(w,u,v,y,Math.sin(a),Math.cos(a));assert.ok(d>=.24&&d<5.1)}
  assert.ok(R.arm(w,1,0,8,1,0)<.8)
})
test('each is drawn from finite points, its parts within its reach',()=>{
  for(const w of R.towers){
    assert.ok(drawn(w.id));const s=new Sheet();s.frame(0,0,0,0);for(const _ of beacon(s,w,1)){}
    assert.ok(s.at.length>9000&&s.triangles<14000,w.id+' '+s.triangles);assert.ok(s.at.every(Number.isFinite),w.id)
    let top=0;for(let i=1;i<s.at.length;i+=3)top=Math.max(top,s.at[i]);assert.ok(top>w.h+3&&top<w.h+9,w.id+' top '+top)
  }
})
