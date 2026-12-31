// B1969: the shared lift of every shopping centre (public/mall-lift-rules.js, lift-rules.js, server/lift.mjs) and the name
// plates of the street doors that several places share (public/door-plates-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {malls} from '../public/malls.js'
import {plan,yOf,reach,numberAt} from '../public/mall-rules.js'
import {lifts,pose,rideTime,times,valid} from '../public/lift-rules.js'
import * as R from '../public/mall-lift-rules.js'
import {inside} from '../public/shapes.js'
import {liftDesk} from '../server/lift.mjs'
import {plates,toWorld,sidesOf,meant,lines,board} from '../public/door-plates-rules.js'

for(const data of malls){
  const m=plan(data),spec=lifts[m.id],list=R.buttons(m),panel=R.panel(m)
  const at=(n,u,v,more)=>({room:m.id,x:m.lift.x+u,y:yOf(m,n)+.09,z:m.lift.z+v,...more})
  test(m.name+': the lift has a floor, a button and a door for each level, as high as the level is',()=>{
    assert.deepEqual(spec.floors.map(f=>f.y),R.heights(m));assert.deepEqual(spec.floors.map(f=>f.id),m.levels.map(l=>String(l.n)))
    assert.deepEqual(list.filter(b=>b.to!==undefined).map(b=>m.levels[b.to].n).sort(),m.levels.map(l=>l.n).sort())
    for(let i=0;i<m.levels.length;i++){assert.equal(numberAt(m,spec.floors[i].y),m.levels[i].n);assert.notEqual(R.usual(m,i),i);assert.ok(spec.floors[R.usual(m,i)])}
    assert.ok(rideTime(spec,0,spec.floors.length-1)<2000*Math.max(4,spec.floors.length-1));assert.ok(rideTime(spec,0,1)<4000)
    // On the plate, apart from one another, and each found by looking at it.
    for(const [i,b] of list.entries()){
      assert.ok(Math.abs(b.y)<panel.h/2-.08&&Math.abs(b.v)<panel.w/2-.08,b.id)
      for(const o of list.slice(i+1))assert.ok(Math.hypot(b.v-o.v,b.y-o.y)>.18,b.id+' '+o.id)
      const du=panel.u-.9,dv=panel.v-b.v-.2,dy=panel.y+b.y-1.6,l=Math.hypot(du,dv,dy);assert.equal(R.lookedAt(m,list,.9,.2,1.6,du/l,dv/l,dy/l),b)
    }
    for(const l of m.levels)assert.equal(R.keyed(list,l.n<0?'Minus':'Digit'+l.n,l.n===-2?'-1':'0')?.id,String(l.n))
    assert.equal(R.keyed(list,'Digit9'),null);assert.equal(R.keyed(list,'KeyE'),null)
  })
  test(m.name+': one walks in through the open doors on every level, between panes that let nobody past',()=>{
    for(const l of m.levels){
      const hit=(u,v,r=.32)=>l.solids.some(b=>inside(b,m.lift.x+u,m.lift.z+v,r))
      for(let u=0;u<2.4;u+=.1)assert.ok(!hit(u,0),l.n+' '+u)
      for(const v of [-1,1])assert.ok(hit(m.lift.w/2,v,0))
      assert.ok(R.inCar(m,0,0)&&R.before(m,R.step(m).u,0)&&R.by(m,R.step(m).u,0)&&!R.inCar(m,R.step(m).u,0)&&!hit(R.step(m).u,0))
    }
    for(let u=.7;u<1.7;u+=.05){const to=R.aside(m,u,0);if(Math.abs(u-1.2)<.4)assert.ok(to!==null&&R.aside(m,to,0)===null&&(to<1.2)===(u<1.2))}
    for(const open of [0,.3,1])for(const s of [-1,1]){const o=R.leaf(m,s,open);assert.ok(Math.abs(o.v)+o.w/2<=m.lift.d/2+1e-9);if(open===1)assert.ok(Math.abs(o.v)-o.w/2>=R.half-.01)}
    const g=reach(m,{n:m.doors[0].level,x:m.doors[0].inside.x,z:m.doors[0].inside.z});for(const l of m.levels)assert.ok(g.get(l.n).has(m.lift.x,m.lift.z))
  })
  test(m.name+': the server lets those in the car and by its doors press, on any level, and nobody else',()=>{
    const d=liftDesk(),id=m.id,near=at(1,2,0),car=at(1,0,0)
    for(const p of [at(1,9,0),at(1,2,0,{room:'city'}),at(1,0,0,{room:'home'})])assert.ok(!d.press(p,{id,call:0},0))
    assert.ok(!d.press(near,{id:'t35',call:1},0),'another house\'s lift');assert.ok(!d.press(near,{id,open:true},0));assert.ok(!d.press(near,{id,call:m.levels.length},0))
    for(const l of m.levels)assert.ok(R.by(m,at(l.n,2,0).x-m.lift.x,0))
    const top=m.levels.length-1,hi=R.indexOf(m,1);assert.ok(d.press(near,{id,call:hi},0));let t=0;const run=(ms,who)=>{for(const end=t+ms;t<end;t+=200)d.tick(who,t)},s=()=>d.view()[id]
    run(9000,[near]);assert.equal(pose(spec,s(),t).at,hi);assert.ok(d.press(car,{id,call:0},t));if(hi===top)run(3000,[car]);assert.ok(d.press(near,{id,call:top},t))
    let got=null;for(let i=0;i<60&&got!==0;i++){run(400,[car]);got=pose(spec,s(),t).at}
    assert.equal(got,0,'on in its way first or the nearest: '+JSON.stringify(s()))
    assert.ok(valid(spec,s()));run(20000,[]);assert.equal(pose(spec,s(),t).at,top,'the other call is answered with nobody left inside');assert.equal(pose(spec,s(),t).open,0)
    run(1000,[at(m.levels[top].n,0,0)]);assert.equal(pose(spec,s(),t+times.door).open,1,'open for whoever is found inside')
    assert.equal(pose(lifts.t35,d.view().t35,t).at,0,'the office\'s lift has stood still')
  })
}
test('name plates: every place has one, none over another, all in reach of the eye, on the sides that are free',()=>{
  for(let n=2;n<=8;n++)for(const sides of [[-1,1],[1],[-1]]){
    const list=plates(n,sides);assert.equal(list.length,n)
    if(n/sides.length<=4)for(const q of list)assert.ok(q.y>.6&&q.y<2.1&&sides.includes(q.side)&&Math.abs(q.x)>.78+board.w/2)
    for(const [i,a] of list.entries())for(const b of list.slice(i+1))assert.ok(a.side!==b.side||Math.abs(a.y-b.y)>=board.h)
  }
  const d={x:10,y:2,z:5,a:Math.PI/2};assert.ok(Math.abs(toWorld(d,{x:0,y:1,z:1}).x-11)<1e-9)
  assert.deepEqual(sidesOf(d,()=>false),[-1,1]);assert.deepEqual(sidesOf(d,(x,z)=>z<5),[-1]);assert.equal(sidesOf(d,()=>true).length,1)
})
test('the plate looked at is the one meant, and a tremble does not change it',()=>{
  const d={x:0,y:0,z:0,a:0},list=plates(7).map(q=>toWorld(d,q)),eye={x:.3,y:1.7,z:2.6}
  const to=q=>{const x=q.x-eye.x,y=q.y-eye.y,z=q.z-eye.z,l=Math.hypot(x,y,z);return {x:x/l,y:y/l,z:z/l}}
  list.forEach((q,i)=>assert.equal(meant(list,eye,to(q)),i))
  const mid=to({x:list[0].x,y:(list[0].y+list[1].y)/2,z:list[0].z});assert.equal(meant(list,eye,mid,0),0);assert.equal(meant(list,eye,mid,1),1)
  assert.equal(meant([],eye,mid),-1)
})
test('a long name takes two lines at most',()=>{
  assert.deepEqual(lines('Kohvik IVA'),['Kohvik IVA']);assert.deepEqual(lines('Pannkoogikohvik Looder'),['Pannkoogikohvik','Looder'])
  for(const name of ['Tallinna vanalinna ekskursioon ja šokolaadikommide valmistamise töötuba','Kohvik "Nobel"','Harmoonikumi Eesti toidukultuuri õpitoad']){const l=lines(name);assert.ok(l.length<3&&l.every(t=>t.length<25),l.join('|'))}
})
