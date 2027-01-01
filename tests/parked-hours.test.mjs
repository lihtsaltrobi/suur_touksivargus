// B1693: how full the car parks are by the hour, and cars that come and go only behind the player's back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {shares,share,fullest,there,hourOf,useAt,unseen,clear} from '../public/parked-hours-rules.js'
import {rankOf,parkedIn} from '../public/car-parks-rules.js'
import {styles,standing,park,seat,shift} from '../public/parked-cars.js'

const hours=Array.from({length:24},(_,h)=>h),mean=list=>list.reduce((a,b)=>a+b,0)/list.length
test('a shop fills by day, a block of flats at night, a workplace in office hours',()=>{
  assert.ok(share('shop',14)>.45&&share('shop',2)<.1&&share('shop',14,true)>.45)
  assert.ok(share('home',2)>.5&&share('home',13)<.4&&share('home',13,true)>share('home',13))
  assert.ok(share('work',10)>.5&&share('work',22)<.12&&share('work',10,true)<.15)
  for(const use in shares)for(const free of [false,true]){
    for(const h of [...hours,24])assert.ok(share(use,h,free)>0&&share(use,h,free)<=(use==='yard'?1:fullest),use+' '+h)
    assert.equal(share(use,0,free),share(use,24,free),'no jump at midnight')
  }
  // By day the car parks of the town together are about half full.
  const day=mean(hours.slice(9,18).map(h=>mean(Object.keys(shares).filter(use=>use!=='yard').map(use=>share(use,h+.5)))))
  assert.ok(day>.38&&day<.52,String(day))
})
test('the bays taken are the share of the hour, spread over the car park, and only ever ones parkedIn() has a car for',()=>{
  const lot=Array.from({length:3000},(_,i)=>({x:100+i%60*2.7,z:-900+Math.floor(i/60)*6,a:0}))
  for(const [use,h] of [['shop',12],['shop',3],['home',12],['home',3]]){
    const on=lot.map(q=>there({use,rank:rankOf(q.x,q.z)},h)),n=on.filter(Boolean).length
    assert.ok(Math.abs(n/3000-share(use,h+.5))<.03,use+' '+h+' '+n)
    on.forEach((v,i)=>{if(v)assert.ok(parkedIn(lot[i]))})
    // Every tenth of the car park has its part, the first rows as the last.
    for(let k=0;k<10;k++)assert.ok(Math.abs(on.slice(k*300,k*300+300).filter(Boolean).length-n/10)<40,use+' '+k)
  }
})
test('the hour as one number, weekends apart',()=>{
  assert.equal(hourOf(0),0);assert.equal(hourOf(839.9),13);assert.equal(hourOf(1440),0);assert.equal(hourOf(60,true),25)
  const q={use:'work',rank:.3};assert.ok(there(q,hourOf(600)));assert.ok(!there(q,hourOf(600,true)))
})
test('a car park belongs to the nearest house with a known use',()=>{
  const at=(x,kind)=>[x,0,'Tänav','1',kind,'']
  assert.equal(useAt([at(20,'yes'),at(50,'apartments'),at(70,'office')],0,0),'home')
  assert.equal(useAt([at(50,'apartments'),at(80,'retail')],0,0),'shop')
  assert.equal(useAt([at(10,'roof'),at(95,'office')],0,0),'town');assert.equal(useAt(undefined,0,0),'town')
})
test('a car comes and goes only behind the camera and away from the player',()=>{
  const eye={x:0,y:2,z:0},way={x:0,y:0,z:-1},q=(x,z)=>({x,y:0,z})
  assert.ok(unseen(q(0,clear+5),eye,way,eye));assert.ok(!unseen(q(0,-clear-5),eye,way,eye));assert.ok(!unseen(q(0,clear-5),eye,way,eye))
  assert.ok(!unseen(q(0,60),eye,way,{x:0,z:50}))
  // From a camera high up looking down, all of the ground is in front of it.
  assert.ok(!unseen(q(0,60),{x:0,y:80,z:0},{x:0,y:-1,z:0},{x:300,z:0}))
})
test('a car that is away is not drawn, not in the way and not counted, and comes back as itself',()=>{
  const g=new T.Group(),t={props:[]},list=Array.from({length:12},(_,i)=>({x:i*3,y:1,z:-5,a:.4,type:styles[i%2],color:0x102030+i,off:i%3===0})),m=new T.Matrix4(),c=new T.Color()
  park(t,standing(g,list))
  const drawn=()=>g.children.reduce((n,o)=>n+o.count,0),right=()=>{for(const q of list)if(!q.off){q.mesh.getMatrixAt(q.i,m);assert.ok(Math.abs(m.elements[12]-q.x)<1e-5);q.mesh.getColorAt(q.i,c);assert.equal(c.getHex(),q.color)}}
  assert.equal(drawn(),8);assert.equal(t.standing.length,8);assert.equal(t.props.length,8);right()
  const ids=list.map(q=>q.id);assert.equal(new Set(ids).size,12)
  for(const q of [list[0],list[1]]){shift(t,q);seat(q.mesh)}
  assert.equal(drawn(),8);assert.ok(t.standing.includes(list[0])&&!t.standing.includes(list[1])&&!t.props.includes(list[1].slab));right()
  assert.deepEqual(list.map(q=>q.id),ids);assert.equal(t.props.version,2)
  for(const q of list)if(!q.off){shift(t,q);seat(q.mesh)}
  assert.equal(drawn(),0);assert.equal(t.props.length,0)
})
test('leaning a car with the ground leaves its place in the queue alone',()=>{
  const list=[{x:0,y:0,z:0,a:.4,type:'Car',color:1,use:'shop',rank:.3}];standing(new T.Group(),list,(x,z)=>x*.1)
  assert.ok(list[0].roll);assert.ok(there(list[0],13)&&!there(list[0],2))
})
