// B2421: things to do aboard the ferries: places within reach and free, one person a place, passengers who walk on a floor and
// through nothing, throws, balls, sights, and what the server lets through.
import test from 'node:test'
import assert from 'node:assert/strict'
import {layout,floorAt,lines,ferry} from '../public/ferry-rules.js'
import * as R from '../public/ferry-life-rules.js'
import {T,painted} from '../public/art.js'
import {bitesIn} from '../public/bite-rules.js'
import {looks} from '../public/food-art.js'
import {foodOf} from '../public/foods.js'
import {shopOf,buy} from '../public/shop-rules.js'
import {curios} from '../public/raeapteek-rules.js'

const sizes=['big','small']
// What stands in the way of a body of radius r at u, v on a floor at y.
const hit=(size,u,v,y,r=.2,skip=[])=>layout(size).walls.find(q=>!q.angle&&!skip.includes(q.kind)&&q.y+q.h>y+.35&&q.y<y+1.7&&Math.abs(u-q.u)<q.l/2+r&&Math.abs(v-q.v)<q.w/2+r)
test('every seat has a floor to stand up on and room there, and looks at no wall',()=>{
  for(const size of sizes){
    const o=layout(size),list=R.seats(size);assert.ok(list.length>=(size==='big'?50:4),size+' '+list.length)
    for(const q of list){
      assert.ok(Math.abs(floorAt(o,q.out.u,q.out.v,q.out.y)-q.out.y)<.01,'floor '+q.kind)
      assert.equal(hit(size,q.out.u,q.out.v,q.out.y),undefined,q.kind+' '+q.out.u+' '+q.out.v)
      assert.equal(R.seatNear(size,q.out)?.out.y,q.out.y)
    }
    const a=R.seatNear(size,list[0].out),b=R.seatNear(size,list[0].out,[a]);assert.ok(a&&b?.i!==a.i,'a taken one is not offered')
  }
})
test('the rail is leant on where the feet have room, never through a boat or a stair',()=>{
  for(const size of sizes){
    let n=0
    for(const r of R.rails(size))for(let k=0;k<=1;k+=.02){
      const l={u:r.u??r.u0+(r.u1-r.u0)*k,v:r.v??r.v0+(r.v1-r.v0)*k,y:r.y},at=R.railNear(size,l);if(!at)continue;n++
      assert.ok(Math.abs(floorAt(layout(size),at.u,at.v,at.y)-at.y)<.01,'floor '+at.u+' '+at.v)
      assert.equal(hit(size,at.u,at.v,at.y,.2,['rail']),undefined)
    }
    assert.ok(n>(size==='big'?200:100),size+' '+n)
    assert.ok(!R.railNear(size,{u:0,v:0,y:layout(size).decks.sun}))
  }
})
test('passengers walk on floors, through nothing, one to a place, and are below before the ferry is in',()=>{
  for(const q of lines)for(let n=0;n<6;n++){
    const key=q.id+n,o=layout(q.size),list=R.passengers(q.size,key,q.sail),spots=list.flatMap(p=>p.places);assert.ok(list.length>=(q.size==='big'?10:4),key+' '+list.length)
    for(const [i,a] of spots.entries())for(const b of spots.slice(i+1))assert.ok(Math.hypot(a.u-b.u,a.v-b.v)>.6||Math.abs(a.y-b.y)>1,'two in one place')
    for(const p of list){
      assert.equal(R.passengerAt(p,0),null);assert.equal(R.passengerAt(p,q.sail-30),null)
      let was=null,sat=0
      for(let t=0;t<q.sail;t+=.2){
        const at=R.passengerAt(p,t);if(!at){was=null;continue}
        if(was&&at.k==='walk'&&was.k==='walk')assert.ok(Math.hypot(at.u-was.u,at.v-was.v,at.y-was.y)<.6,key+' jumps at '+t)
        if(at.k==='walk'){const f=floorAt(o,at.u,at.v,at.y+.3);assert.ok(Math.abs(f-at.y)<.35,key+' floor '+[at.u,at.v,at.y,f].map(x=>x.toFixed(2)));assert.equal(hit(q.size,at.u,at.v,at.y,.14,['rail','core','plinth']),undefined,key+' walks into '+hit(q.size,at.u,at.v,at.y,.14,['rail','core','plinth'])?.kind+' at '+[at.u.toFixed(1),at.v.toFixed(1),at.y.toFixed(1)])}
        else sat+=.2
        was={...at}
      }
      assert.ok(sat>q.sail*.35,key+' sits '+sat)
    }
  }
})
test('a gull has the bread in the air, and a coin falls past the side into the sea',()=>{
  for(const q of lines){
    const o=layout(q.size),list=Array.from({length:R.gulls},(_,i)=>R.gullAt(q.size,i,100,1));for(const g of list)assert.ok(Math.abs(g.v)>o.beam/2+.4&&g.y>o.decks.sun+1)
    assert.ok(R.thrown('feed',R.swing+R.meets).up>.5);assert.equal(R.dive(R.swing+R.meets),1);assert.equal(R.dive(0),0);assert.equal(R.thrown('coin',.1),null)
    let t=0;while(R.thrown('coin',R.swing+t).up>-(o.decks.sun+2))t+=.05;assert.ok(R.thrown('coin',R.swing+t).out>2&&t<3)
  }
})
test('balls part before a body, some fly out and every one is home again',()=>{
  const q=R.pit('big'),list=R.fill(q);assert.ok(list.length>100&&list.length<200,list.length);assert.equal(R.pit('small'),null)
  const body={u:0,v:0,r:.55,pace:1};for(let i=0;i<60;i++)R.roll(list,q,[body],1/60)
  assert.ok(list.every(b=>Math.hypot(b.u,b.v)>.25),'a hole round the body')
  const n=R.splash(list,0,0,1);assert.ok(n>4);let away=0
  for(let i=0;i<60*45;i++){R.roll(list,q,[],1/60);away=Math.max(away,list.filter(b=>Math.abs(b.u)>q.l/2||Math.abs(b.v)>q.w/2).length)}
  assert.ok(away>0,'some are out');assert.ok(list.every(b=>!b.out&&Math.hypot(b.u-b.hu,b.v-b.hv)<.1),'all home');assert.equal(R.roll(list,q,[],1/60),false,'and at rest')
})
test('the sights lie by the ways of the ferries and are told one at a time',()=>{
  assert.equal(new Set(R.sightIds).size,R.sights.length)
  for(const q of lines){let n=0;for(const s of R.sights)if(s.far&&q.way.line.some(([x,z])=>Math.hypot(x-s.x,z-s.z)<s.far))n++;assert.ok(n>=2,q.id+' '+n)}
  const from={x:R.sights[0].x,z:R.sights[0].z+2000};assert.equal(R.seen(from,0).id,'viirelaid');assert.equal(R.seen({x:0,z:0},0),null)
  assert.deepEqual(R.reviveSights({'tuli-kopu':2,x:1,muhu:'a'}),{'tuli-kopu':2})
})
test('the captain sits where the ferry goes, speaks of its own line and lets one blow the horn at sea',()=>{
  for(const q of lines)for(const t of [q.first+200,q.first+q.period/2+200,q.first-60]){
    const s=ferry(q,0,t),c=R.captainAt(s);assert.ok(R.byCaptain(s,{...c,v:1.15}));assert.equal(R.mayBlow(s,{...c,v:1.15}),s.doing==='merel');assert.ok(!R.mayBlow(s,{u:0,v:0,y:0}))
    for(const l of R.captainLines({line:q.id,doing:s.doing,to:'Kihnu',minutes:3,rain:0,free:true}))assert.ok(l&&l.length<100,l)
  }
})
test('what is sold aboard is eaten by hand, paid and kept as in every shop',()=>{
  for(const s of [R.cafe,R.shop]){
    assert.equal(shopOf(s.id),s)
    for(const i of s.menu){
      if(i.curio){assert.ok(curios[i.curio]);const shelf={};assert.equal(buy({money:50},s,i.id,shelf).curio,i.curio);assert.equal(shelf[i.curio],1);continue}
      assert.ok(looks[i.look],i.look);assert.equal(foodOf(s.id+':'+i.id).name,i.name);assert.ok((i.heal||0)/i.price<6.1,i.name+' is not too good a bargain')
      const purse={money:10,health:50};assert.ok(buy(purse,s,i.id).ok);assert.equal(purse.money,10-i.price)
    }
  }
})
test('the server lets only a place on a ferry through',()=>{
  const ok={id:'VK1',x:3,y:5.1,z:-20,a:7,w:'seat',e:'feed',t:12.4}
  assert.deepEqual(R.validSea(ok),{id:'VK1',x:3,y:5.1,z:-20,a:R.validSea(ok).a,w:'seat',e:'feed',t:12});assert.ok(Math.abs(R.validSea(ok).a)<=Math.PI)
  for(const bad of [null,1,{},{...ok,id:'XX1'},{...ok,x:40},{...ok,y:NaN}])assert.equal(R.validSea(bad),undefined)
  assert.equal(R.validSea({...ok,w:'fly',e:'x'}).w,undefined)
})
test('the food of the ferries\' counters is one mesh in the hand, and every bite shows',()=>{
  for(const [s,q] of [...R.cafe.menu.map(q=>['praam',q]),...R.shop.menu.map(q=>['praamipood',q])]){
    const f=foodOf(s+':'+q.id);if(!f||!['wrap','kohuke','chips'].includes(f.look))continue
    const of=bitesIn(f),seen=new Set()
    for(let left=of;left>0;left--){const g=new T.Group();looks[f.look](g,left/of);assert.equal(g.children.length,1);assert.equal(g.children[0].material,painted);const a=g.children[0].geometry.attributes.position;assert.ok(a.count/3<700,f.look+' '+a.count/3);seen.add([...a.array].map(v=>v.toFixed(4)).join())}
    assert.equal(seen.size,of,f.look+' in '+of)
  }
})
test('the glasses look out to sea from every stand, and not through the ship',()=>{
  const list=R.glasses('big');assert.ok(list.length)
  for(const g of list){
    assert.ok(R.past('big',g,g.a),'outwards at '+g.u+' '+g.v);assert.ok(!R.past('big',g,g.a+Math.PI),'inwards at '+g.u+' '+g.v)
    let open=0;for(let k=-10;k<=10;k++)if(R.past('big',g,g.a+k*.1))open++
    assert.ok(open>=12,'a wide view at '+g.u+' '+g.v+': '+open+' of 21')
  }
})
