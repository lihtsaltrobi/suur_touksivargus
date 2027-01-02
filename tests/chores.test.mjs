import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {stops} from '../public/rail.js'
import {generate,begin,step,target,reward,status,kinds,inTallinn} from '../public/chores-rules.js'
import {nearestOn,speedAt,SLOW,off} from '../public/plea-place.js'
import {within} from '../public/roadway.js'
import {slab} from '../public/props-rules.js'

// A small synthetic hamlet around the centre of tile 100,100: a crossroads named Kooli
// and Jaama tee, two houses, a school and a library.
const O=30000,m=([x,z])=>[x+O,z+O]
const tile={
  ways:[{line:[[-140,0],[140,0]].map(m),width:5,name:'Kooli'},{line:[[0,-140],[0,140]].map(m),width:5,name:'Jaama tee'}],
  blocks:[{line:[[10,10],[30,10],[30,30],[10,30],[10,10]].map(m)},{line:[[-90,-60],[-70,-60],[-70,-40],[-90,-40],[-90,-60]].map(m)}],
  details:[['school',20+O,20+O]],places:[{kind:'raamatukogu',name:'Küla raamatukogu',x:-80+O,z:-50+O}],labels:[[50+O,4+O,'Kooli',0]],
}
test('same tile gives the same tasks, a different seed may differ',()=>{
  const a=generate(tile,100,100),b=generate(structuredClone(tile),100,100)
  assert.ok(a.length>=1&&a.length<=2)
  assert.deepEqual(a,b)
  for(const t of a){assert.match(t.id,/^L100,100:/);assert.ok(kinds[t.kind]);assert.ok(t.points.length>=1)}
  // Mapped places (library, the station street) come before the everyday fallbacks.
  assert.ok(['books','timetable'].includes(a[0].kind),a[0].kind)
})
test('nothing in Tallinn, nothing on empty land',()=>{
  assert.equal(inTallinn(0,0),true)
  assert.deepEqual(generate(tile,0,0),[])
  assert.deepEqual(generate({ways:tile.ways,blocks:[]},100,100),[])
})
test('real settlements along the rail line get varied tasks',async()=>{
  const seen=new Set()
  for(const name of ['Rapla','Turba','Tartu','Aegviidu','Elva']){
    const s=stops.find(s=>s.name===name),i=Math.round(s.x/300),j=Math.round(s.z/300)
    let n=0
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const d=await data('tile',i+a,j+b);if(!d)continue
      const g=generate(d,i+a,j+b,stops);n+=g.length
      assert.deepEqual(g,generate(d,i+a,j+b,stops))
      // B2433: a whole scene off every street, its rails and houses, and back from a fast road; its front to where people come from.
      const ways=[...d.ways,...d.reach||[]].filter(w=>w.line?.length>1),houses=[...d.blocks||[],...d.over||[]].filter(b=>b.line?.length>2)
      for(const t of g)for(const [q,r] of [[t,kinds[t.kind].r],...t.points.map(q=>[q,.5]),...t.ball?[[t.ball,0]]:[]]){
        for(const w of ways){
          const k=nearestOn(w.line,q.x,q.z),gap=k.d-(w.width||4)/2
          assert.ok(gap>=(q===t.ball?0:r),t.id+' stands on '+(w.name||'a way')+': '+gap.toFixed(1))
          if(q===t&&w.width>=4&&!w.bike&&speedAt(w,k.s)>SLOW)assert.ok(gap-r>=off.yard-.1,t.id+' on the verge of a fast road: '+(gap-r).toFixed(1))
        }
        assert.ok(!houses.some(b=>within(b.line,q.x,q.z)),t.id+' in a house')
        for(const l of d.rails||[])assert.ok(nearestOn(l.line||l,q.x,q.z).d>=Math.min(r+4.9,5),t.id+' by the rails')
      }
      for(const t of g){seen.add(t.kind);assert.equal(Math.round(t.x/300),i+a);assert.equal(Math.round(t.z/300),j+b)}
    }
    assert.ok(n>=3,name+' has tasks')
  }
  assert.ok(seen.size>=6,'varied kinds: '+[...seen])
  assert.ok(seen.has('timetable'))
})
test('B2433: a scene keeps off what the game has put up on the tile',()=>{
  const [t]=generate(tile,100,100),fence=slab(t.x+1,t.z,.1,6,1.2,.4)
  for(const u of generate({...tile,props:[fence]},100,100))assert.ok(Math.hypot(u.x-fence.x,u.z-fence.z)>kinds[u.kind].r,'not through the fence')
})
test('B2433: what was brought shows at the giver, also halfway',()=>{
  const t={id:'w',kind:'wood',x:0,z:0,points:[{x:20,z:0},{x:22,z:0},{x:0,z:20},{x:0,z:24}]}
  let s=begin(t);assert.equal(s.home,0)
  s=step(step(s,t.points[0],.1),t.points[1],.1);assert.equal(s.home,0,'still in the arms')
  s=step(s,{x:0,z:3},.1);assert.equal(s.home,2);assert.equal(s.phase,'go')
  s=step(step(s,t.points[2],.1),t.points[3],.1);assert.equal(s.home,2);assert.equal(s.phase,'back')
  s=step(s,{x:0,z:3},.1);assert.equal(s.home,4);assert.equal(s.phase,'done')
})
test('collect, carry and goals run to done',()=>{
  const t={id:'b',kind:'books',x:0,z:0,points:[{x:10,z:0},{x:20,z:0},{x:0,z:15}]}
  let s=begin(t)
  for(const q of t.points)s=step(s,q,.1)
  assert.equal(s.phase,'back')
  assert.match(status(s,t.points[0]),/tagasi/)
  assert.deepEqual(target(s,t.points[0]),t)
  s=step(s,t,.1);assert.equal(s.phase,'done');assert.ok(reward(s)>0)
  const carry=begin({id:'c',kind:'parcel',x:0,z:0,points:[{x:120,z:0}]})
  assert.equal(step(carry,{x:60,z:0},.1).phase,'go')
  assert.equal(step(carry,{x:120,z:0},.1).phase,'done')
  assert.equal(reward(carry),8)
  let g=begin({id:'g',kind:'goals',x:0,z:0,points:[{x:0,z:12}]})
  for(let n=0;n<3;n++){
    g=step(g,{x:0,z:-.6},.05)
    for(let k=0;k<100&&g.score===n;k++)g=step(g,{x:0,z:-50},.05)
  }
  assert.equal(g.phase,'done')
})
