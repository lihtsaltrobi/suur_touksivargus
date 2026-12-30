// B2104: the zoo: where it stands against the map, that no animal ever gets out of its enclosure, the hours, the till, the boards, the bucket.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as Z from '../public/zoo-place.js'
import * as R from '../public/zoo-rules.js'
import {cityEpoch,dayMs} from '../public/clock.js'
import {places} from '../public/beasts-rules.js'
import {look} from '../public/watch-rules.js'
import {books} from '../public/nature-rules.js'
import {zooBook,zooDesk} from '../server/zoo.mjs'

const map=JSON.parse(readFileSync(new URL('./zoo-map.json',import.meta.url),'utf8')),pairs=a=>{const o=[];for(let i=0;i<a.length;i+=2)o.push([a[i],a[i+1]]);return o}
const ways=map.ways.map(([w,...l])=>({w,line:pairs(l)})),houses=map.houses.map(pairs)
const off=(line,x,z)=>{let b=Infinity;for(let i=1;i<line.length;i++){const [a,c]=line[i-1],[d,e]=line[i],k=Math.max(0,Math.min(1,((x-a)*(d-a)+(z-c)*(e-c))/((d-a)**2+(e-c)**2||1)));b=Math.min(b,Math.hypot(x-a-(d-a)*k,z-c-(e-c)*k))}return b}
const toWay=(x,z)=>Math.min(...ways.map(w=>off(w.line,x,z)-w.w/2)),toHouse=(x,z)=>Math.min(...houses.map(h=>Z.within(h,x,z)?-off([...h,h[0]],x,z):off([...h,h[0]],x,z)))
const along=(ring,step=1)=>ring.flatMap(([a,b],i)=>{const [c,d]=ring[(i+1)%ring.length],n=Math.ceil(Math.hypot(c-a,d-b)/step);return Array.from({length:n},(_,k)=>[a+(c-a)*k/n,b+(d-b)*k/n])})
const day=1440

test('B2104: no enclosure lies on a path or in a house of the map, nor in another',()=>{
  for(const q of Z.enclosures){
    for(const [x,z] of along(q.ring)){assert.ok(toWay(x,z)>.15,q.id+' fence on a way at '+x.toFixed(1)+','+z.toFixed(1));assert.ok(toHouse(x,z)>.05,q.id+' fence in a house at '+x.toFixed(1)+','+z.toFixed(1));assert.ok(Z.inside(x,z),q.id)}
    for(let x=q.centre.x-q.r;x<q.centre.x+q.r;x+=1.5)for(let z=q.centre.z-q.r;z<q.centre.z+q.r;z+=1.5)if(Z.within(q.ring,x,z)){assert.ok(toWay(x,z)>0&&toHouse(x,z)>0,q.id+' has a way or a house in it');assert.equal(Z.insideOf(x,z),q);assert.ok(Z.ground(x,z))}
    for(const c of R.denBox(q))assert.ok(Z.within(q.ring,...c)&&Z.toFence(q,...c)>.1,q.id+': its house stands through the fence')
    for(const [x,z,r] of q.rocks)assert.ok(Z.within(q.ring,x,z)&&Z.toFence(q,x,z)>r+.25,q.id+': a rock in the fence')
    for(const [x,z] of q.trees)assert.ok(Z.within(q.ring,x,z)&&Z.toFence(q,x,z)>.6,q.id+': a tree in the fence')
    // One stands before the board outside, on no way's edge and in no house.
    assert.ok(!Z.insideOf(q.sign.x,q.sign.z)&&toHouse(q.sign.x,q.sign.z)>.3,q.id);assert.ok(toHouse(q.edge.x+q.edge.nx*1.6,q.edge.z+q.edge.nz*1.6)>.35,q.id+': nobody can stand there')
  }
})
test('B2104: the till, the shop, the plans and the machine stand free, the gate on the way in',()=>{
  for(const [x,z,r] of [[Z.till.x,Z.till.z,1.7],[Z.shop.x+1.95,Z.shop.z,1.5],...Z.boards.map(b=>[b.x,b.z,.6]),[Z.machine.x,Z.machine.z,.4],[Z.base.x,Z.base.z,1],[Z.pointer.x,Z.pointer.z,.3]])assert.ok(toWay(x,z)>r&&toHouse(x,z)>r,x+','+z+' '+toWay(x,z).toFixed(1)+' '+toHouse(x,z).toFixed(1))
  assert.ok(toWay(Z.gate.x,Z.gate.z)<Z.gate.w/2,'the way does not go through the gate')
  const S=books.beast.seller;assert.ok(Math.hypot(S.x-Z.shop.x,S.z-Z.shop.z)<.1,'the kiosk is the shop')
})
test('B2104: the keeper\'s door is in the fence, all of it, and near the board',()=>{
  for(const q of Z.enclosures){const {x,z,a}=q.door,c=Math.cos(a),s=Math.sin(a);for(const u of [-.55,0,.55])assert.ok(Z.toFence(q,x+u*c,z-u*s)<.06,q.id+' '+Z.toFence(q,x+u*c,z-u*s));assert.ok(!Z.within(q.ring,x+s*.3,z+c*.3),q.id+' opens outwards');assert.ok(Math.hypot(x-q.edge.x,z-q.edge.z)<4.5,q.id)}
})
test('B2104: the zoo is no hunting ground for the book: no wild beast in the glasses from inside it',()=>{
  for(const q of places)for(const [x,z] of [...along(Z.boundary,20),...Z.enclosures.map(e=>[e.centre.x,e.centre.z])])assert.ok(Math.hypot(q.x-x,q.z-z)>look.far+q.r,q.id)
})
test('B2104: no animal ever comes through its fence, stands in its house wall or jumps',()=>{
  for(const q of Z.enclosures)for(const season of ['summer','winter'])for(let i=0;i<q.kinds.length;i++){
    const k=R.kinds[q.kinds[i]];let last=null
    for(let T=5*day;T<8*day;T+=.53){
      const o=R.where(q,i,T,season),at=q.id+' '+i+' '+season+' '+R.clock(R.timeOf(T))
      assert.ok(Z.within(q.ring,o.x,o.z),at+' out')
      if(!o.hidden)assert.ok(Z.toFence(q,o.x,o.z)>=k.reach,at+': '+Z.toFence(q,o.x,o.z).toFixed(2)+' m from its fence')
      if(last)assert.ok(Math.hypot(o.x-last.x,o.z-last.z)<4*.53/R.second,at+' jumped '+Math.hypot(o.x-last.x,o.z-last.z).toFixed(1))
      last=o
    }
  }
})
test('B2104: they are out by day, in by night, few hours in the frost, and all at the fence when fed',()=>{
  for(const q of Z.enclosures)for(const season of ['summer','winter']){
    const [a,b]=R.outside(q,season);assert.ok(q.feed>=a&&q.feed<b,q.id+' is fed asleep')
    const p=R.plan(q);assert.equal(p.feed.length,q.kinds.length);assert.ok(p.live.length>=8,q.id);assert.ok(p.live.every(i=>p.d[0][i]<1e9))
    for(let i=0;i<q.kinds.length;i++){
      assert.ok(R.where(q,i,6*day+3*60,season).hidden,q.id);assert.ok(R.where(q,i,6*day+23*60,season).hidden,q.id)
      const f=R.where(q,i,6*day+q.feed*60+q.slot+(-q.slot+38),season);assert.ok(!f.hidden&&Math.hypot(f.x-q.edge.x,f.z-q.edge.z)<R.kinds[q.kinds[i]].reach+4+q.kinds.length*2.2,q.id+' '+i+' is not at its food')
    }
    if(q.swims)assert.ok(p.wet.size>0,q.id+' cannot swim')
  }
  const hours=R.feedings.filter(f=>R.keeperOf(Z.enclosure(f.id))==='oie').map(f=>f.h);assert.equal(new Set(hours).size,hours.length,'Õie in two places')
  const rein=R.feedings.filter(f=>R.keeperOf(Z.enclosure(f.id))==='rein').map(f=>f.h);assert.equal(new Set(rein).size,rein.length)
  assert.ok(R.isOpen(9*60,'winter')&&!R.isOpen(18*60,'winter')&&R.isOpen(18*60,'summer')&&!R.isOpen(8*60,'summer'))
})
test('B2104: the same for everybody: a place asked for in any order is the same',()=>{
  const q=Z.enclosure('tiiger'),want=[];for(let T=0;T<3000;T+=77)want.push(R.where(q,1,T,'summer'))
  for(let T=2926,i=want.length-1;i>=0;T-=77,i--)assert.deepEqual(R.where(q,1,T,'summer'),want[i])
  assert.ok(Math.abs(R.minutesAt(cityEpoch+dayMs)-R.minutesAt(cityEpoch)-1440)<1e-6)
})
test('B2104: the words are short, and each thief has a food of the board',()=>{
  for(const q of Z.enclosures){const k=R.main(q);assert.ok(k.sign.length<95,q.id+' '+k.sign.length);assert.ok(k.latin&&k.menu&&k.inside)}
  for(const id of R.thieves){assert.ok(Z.enclosure(id),id);assert.equal(R.clues[id].length,2);assert.ok(R.menus.includes(R.main(Z.enclosure(id)).menu))}
  assert.equal(new Set(Array.from({length:R.thieves.length},(_,d)=>R.thief(d*1440))).size,R.thieves.length)
  for(let j=0;j<R.peacocks.length;j++)for(let T=0;T<2880;T+=3){const o=R.peacockAt(j,T,'summer');if(o)assert.ok(!Z.insideOf(o.x,o.z)&&toHouse(o.x,o.z)>.3,'peacock '+j)}
})
const at=(q,o)=>({uid:'u',name:'Mari',room:'city',x:q.x,z:q.z,...o})
function desk(cash=100){
  const paid=new Set();let purse=cash
  const money={fee:(w,n)=>purse<n?null:{cash:purse-=n},once:(w,k,n)=>paid.has(k)?{again:true}:(paid.add(k),purse+=n,{n,state:{cash:purse}})}
  const d=zooDesk({store:zooBook(),here:()=>({season:'summer',h:12}),money,open:true});return {...d,get purse(){return purse}}
}
const noon=cityEpoch+dayMs*7
test('B2104: a ticket is bought at the till in its hours, dearer from the inspector, and lasts two city days',()=>{
  const d=desk(),far={x:0,z:0}
  assert.ok(d.act(at(far),{o:'ticket'},noon).error);assert.equal(d.purse,100)
  assert.ok(d.wish({h:22,season:'summer'},noon));assert.match(d.act(at(Z.till.at),{o:'ticket'},noon).error,/kell 9/)
  d.wish({h:12,season:'summer'},noon);assert.equal(d.act(at(Z.till.at),{o:'ticket'},noon).got,'ticket');assert.equal(d.purse,94)
  assert.ok(d.act(at(Z.till.at),{o:'ticket'},noon).error);assert.ok(d.view(at(far),noon+2*dayMs-1).ticket);assert.ok(!d.view(at(far),noon+2*dayMs+1).ticket)
  const e=desk(),q=Z.enclosure('lovi').sign;assert.equal(e.act(at(q),{o:'ticket'},noon).cost,R.ticket.late);assert.ok(desk(5).act(at(Z.till.at),{o:'ticket'},noon).error)
  assert.ok(!zooDesk({store:zooBook(),here:()=>({season:'summer'}),money:{}}).wish({h:3,season:'winter'},noon),'anybody could turn the clock of a live server')
})
test('B2104: the boards count where they stand, and all of them pay once',()=>{
  const d=desk();assert.equal(d.act(at(Z.till.at),{o:'sign',id:'lovi'},noon),null)
  let last;for(const q of Z.enclosures){last=d.act(at(q.sign),{o:'sign',id:q.id},noon);assert.equal(d.act(at(q.sign),{o:'sign',id:q.id},noon),null)}
  assert.equal(last.pay,R.reward.signs);assert.equal(d.purse,100+R.reward.signs);assert.equal(d.view(at(Z.gate),noon).signs.length,Z.enclosures.length)
})
test('B2104: the bucket is asked for, swapped for the right food and paid once a city day',()=>{
  const d=desk(),T=R.minutesAt(noon),q=Z.enclosure(R.thief(T)),right=R.main(q).menu,wrong=R.menus.find(m=>m!==right)
  assert.equal(d.act(at(q.sign),{o:'swap',menu:right},noon),null);assert.equal(d.act(at(Z.gate),{o:'ask'},noon),null)
  assert.equal(d.act(at(Z.base),{o:'ask'},noon).got,'asked');assert.equal(d.act(at(Z.base),{o:'back'},noon),null)
  assert.equal(d.act(at(Z.enclosures.find(e=>e!==q).sign),{o:'swap',menu:right},noon),null);assert.equal(d.act(at(q.sign),{o:'swap',menu:wrong},noon).got,'wrong')
  assert.equal(d.act(at(q.sign),{o:'swap',menu:right},noon).got,'found');assert.equal(d.act(at(Z.base),{o:'back'},noon).pay,R.reward.bucket)
  assert.equal(d.act(at(Z.base),{o:'ask'},noon),null);assert.equal(d.view(at(Z.base),noon+dayMs).bucket,'none');assert.equal(d.act(at(Z.base),{o:'ask'},noon+dayMs).got,'asked');assert.equal(d.purse,100+R.reward.bucket)
})
