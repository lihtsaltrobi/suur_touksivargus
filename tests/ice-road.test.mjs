// B2379: the sea ice and the winter road over it: its rules, and the server that keeps both.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as I from '../public/ice-rules.js'
import * as R from '../public/ice-road-rules.js'
import {iceKeeper,winterOf} from '../server/ice.mjs'
import {vehicles} from '../public/motion.js'
import {lines} from '../public/ferry-rules.js'
import {dayMs,cityEpoch,cityMinutes} from '../public/clock.js'
import {seaThere} from '../server/shore.mjs'
import {seasonMs,dateAt} from '../public/calendar-rules.js'
import {fault} from '../public/goal-rules.js'

let noon=cityEpoch+dayMs*400;while(Math.abs(cityMinutes(noon)-720)>1)noon+=1000 // noon of some day of the city
const winter={since:noon-36e5*5,until:noon+864e5}
// A keeper with hand-made players, and everything it says.
function world({players=[],rides={},winter:w=winter,open=true}={}){
  const said=[],sunk=[],k=iceKeeper({climate:()=>({}),players:()=>players,rides:()=>rides,sink:(id,v)=>{sunk.push(id);rides[`ride:${id}`]=v},all:o=>said.push(o),near:(x,z,r,o)=>said.push(o),to:(p,o)=>said.push({...o,for:p.id})})
  k.wish({winter:w,...open&&{road:{open:true,why:''}}},noon);said.length=0
  return {k,said,sunk,rides}
}
// Drives a car for so many seconds at kmh along its way from s; gives the ticks it took until the first of each stage.
function run(kmh,seconds,{type='Estate',s=1300,d=0,dir=1,others=[],stop=()=>false}={}){
  const p={id:1,ride:type,x:0,y:-14,z:0,a:0},q=world({players:[p,...others]}),first={};let t=0
  for(;t<seconds&&!stop();t+=.25){const at=R.spot(s+dir*kmh/3.6*t,dir*R.off(s)+d);Object.assign(p,{x:at.x,z:at.z,a:at.a});q.k.tick(noon+t*1000);const r=q.k.who.get(1);if(r&&!(r.stage in first))first[r.stage]=t}
  return {...q,first,p,r:q.k.who.get(1),t}
}

test('the table of the regulation: what so many cm bear',()=>{
  assert.equal(I.bears(10),0);assert.equal(I.bears(24),2.5);assert.equal(I.bears(30),3.5);assert.equal(I.bears(50),10)
  assert.ok(I.bears(30,true)<I.bears(30),'cracked ice bears less')
  for(let k=1;k<I.annex.length;k++)assert.ok(I.annex[k][1]>I.annex[k-1][1])
})
test('the road runs from shore to shore, over water, 200 m and more from the ferries',()=>{
  assert.ok(R.length>20000&&R.length<27000)
  const ferry=lines.find(q=>q.id==='RH').route
  for(let s=120;s<R.length-120;s+=50)for(const e of [1,-1]){
    const q=R.spot(s,e*R.off(s));assert.ok(seaThere(q.x,q.z),'sea at '+s);assert.ok(R.iceAt(q.x,q.z),'ice at '+s)
    for(let i=1;i<ferry.length;i++){const [a,b]=ferry[i-1],[c,d]=ferry[i],f=Math.max(0,Math.min(1,((q.x-a)*(c-a)+(q.z-b)*(d-b))/((c-a)**2+(d-b)**2||1)));assert.ok(Math.hypot(q.x-a-(c-a)*f,q.z-b-(d-b)*f)>198,'the channel at '+s)}
  }
})
test('no ice lies where a ferry goes',()=>{for(const l of lines.filter(q=>q.id==='RH'||q.id==='RS'))for(const [x,z] of l.route)for(const [u,v] of [[0,0],[25,0],[-25,0],[0,25],[0,-25]])assert.ok(!R.iceAt(x+u,z+v),l.id)})
test('a place on the road and its numbers are each other\'s',()=>{for(const [s,d] of [[500,12],[7000,-13],[15000,40],[R.length-600,-5]]){const p=R.spot(s,d),q=R.locate(p.x,p.z,{s:0,d:0,far:0});assert.ok(Math.abs(q.s-s)<1.5&&Math.abs(q.d-d)<.5,[s,d,q.s,q.d].join())}})
test('between 27 and 38 km/h is what breaks it, not below nor above',()=>{
  const c={rate:0,cap:1,why:''},at=v=>R.causes({t:1.7,v,still:0,s:3000,d:R.off(3000),far:12,gap:Infinity},2.5,c).rate
  for(const v of [12,20,25,40,55,70])assert.equal(at(v),0,v+' km/h');for(const v of [28,32,37])assert.ok(at(v)>.05,v+' km/h')
  assert.equal(R.causes({t:.43,v:32,still:0,s:3000,d:R.off(3000),far:12,gap:Infinity},2.5,c).rate,0,'a quad bike')
})
test('the forbidden speed: groan, crack, hole, in that order and with time to get away',()=>{
  const q=run(32,40),{first}=q;assert.ok(first[1]>=3&&first[2]>first[1]+2&&first[3]>first[2]+3,JSON.stringify(first))
  const hole=q.said.findIndex(m=>m.hole),last=q.said.findIndex(m=>m.crack?.step===3);assert.ok(last>=0&&hole>last,'the last crack before the hole')
  assert.ok(!q.said.some((m,i)=>m.hole&&i<last))
  assert.ok(run(60,90).r.strain===0,'60 km/h');assert.ok(run(20,90).r.strain===0,'20 km/h')
})
test('who stops is warned, and who goes on again leaves it behind',()=>{
  const a=run(0,60);assert.ok(a.first[1]>10&&a.first[3]-a.first[2]>5);assert.ok(a.said.some(m=>m.hole))
  const p=a.p,q=world({players:[p]});let t=0;for(;t<30;t+=.25){const at=R.spot(1300,12.5);p.x=at.x;p.z=at.z;q.k.tick(noon+t*1000);if(q.k.who.get(1)?.stage===2)break}
  for(let u=0;u<20;u+=.25){const at=R.spot(1300+55/3.6*u,12.5);p.x=at.x;p.z=at.z;q.k.tick(noon+(t+u)*1000)}
  assert.equal(q.k.who.get(1).strain,0);assert.ok(!q.said.some(m=>m.hole))
})
test('too heavy breaks it at any speed, off the road and a car close behind strain it, walkers never',()=>{
  const heavy=Object.keys(vehicles).find(k=>vehicles[k].mass>=14000);assert.ok(run(55,30,{type:heavy}).said.some(m=>m.hole),heavy)
  assert.ok(run(55,20,{d:60}).r.strain>.3)
  const lead={id:2,ride:'Estate',x:0,y:-14,z:0,a:0},p={id:1,ride:'Estate',x:0,y:-14,z:0,a:0},q=world({players:[lead,p]})
  for(let t=0;t<60;t+=.25){for(const [o,ahead] of [[lead,80],[p,0]]){const at=R.spot(1300+15*t+ahead,12.5);o.x=at.x;o.z=at.z}q.k.tick(noon+t*1000)}
  assert.ok(q.k.who.get(1).strain>.5&&q.k.who.get(1).strain<1,'behind: '+q.k.who.get(1).strain);assert.equal(q.k.who.get(1).why,'vahe');assert.equal(q.k.who.get(2).strain,0,'the one ahead')
  const w=world({players:[{id:3,ride:'',x:R.spot(2000).x,y:-14,z:R.spot(2000).z}]});w.k.tick(noon);assert.equal(w.k.who.size,0)
})
test('a seam is crossed slowly',()=>{assert.equal(R.jolt(25,1.7),0);assert.ok(R.jolt(70,1.7)>.25);assert.ok(run(70,20,{s:R.seams[0].s-60}).said.some(m=>m.me?.why==='pragu'));assert.ok(!run(24,30,{s:R.seams[0].s-60}).said.some(m=>m.me))})
test('a car left on the ice goes down by itself; one whose driver stands by it too',()=>{
  const at=R.spot(5000,12.5),q=world({rides:{'ride:x':{type:'Estate',x:at.x,z:at.z,a:0}}});for(let t=0;t<200;t+=2)q.k.tick(noon+t*1000)
  assert.deepEqual(q.sunk,['x']);assert.ok(q.rides['ride:x'].sank);assert.ok(q.said.filter(m=>m.crack).length>=3)
  const b=world({rides:{'ride:q':{type:'Quad',x:at.x,z:at.z,a:0}}});for(let t=0;t<200;t+=2)b.k.tick(noon+t*1000);assert.equal(b.sunk.length,0,'a quad bike stays')
})
test('a hole is water for everybody until the frost has closed it',()=>{
  const q=world(),at=R.spot(4000);assert.ok(I.lies(at.x,at.z));const h=q.k.hole(at.x,at.z,1.7,noon)
  assert.equal(I.lies(at.x,at.z),null);assert.ok(I.lies(at.x+h.r+.5,at.z));assert.equal(q.k.view().holes.length,1)
  for(let t=0;t<I.LAST.hole+4000;t+=2000)q.k.tick(noon+t);assert.ok(I.lies(at.x,at.z));assert.ok(q.said.some(m=>m.gone?.includes(h.i)))
})
test('no hole closes over somebody in it',()=>{const at=R.spot(4000),q=world({players:[{id:5,ride:'',x:at.x,z:at.z,y:-14.7}]});q.k.hole(at.x,at.z,1.7,noon);for(let t=0;t<I.LAST.hole+9000;t+=2000)q.k.tick(noon+t);assert.equal(I.lies(at.x,at.z),null)})
test('open by day, shut by night, while it freezes and before it melts; the ice outlives the winter by twelve minutes',()=>{
  assert.ok(['','tuisk'].includes(R.shut(noon,winter,null)))
  assert.equal(R.shut(noon+dayMs/2,winter,null),'pime');assert.equal(R.shut(noon,{since:noon-60e3,until:noon+36e5},null),'jaa')
  assert.equal(R.shut(noon,{since:1,until:noon+5*60e3},null),'sula');assert.equal(R.shut(noon,{since:1,until:noon-60e3},null),'sula');assert.equal(R.shut(noon,{since:1,until:noon-R.thaw-1},null),'suvi');assert.equal(R.shut(noon,{since:0,until:0},null),'suvi')
  const q=world({open:false});q.k.wish({winter:null},noon);q.k.tick(noon+1000);assert.ok(I.sheetOf('vainameri').on,'still there');assert.equal(q.k.road.why,'sula')
  for(let t=0;t<R.thaw+5000;t+=1000)q.k.tick(noon+2000+t);assert.ok(!I.sheetOf('vainameri').on);assert.equal(q.k.road.why,'suvi');assert.equal(I.lies(R.spot(4000).x,R.spot(4000).z),null)
})
test('open for a good part of a winter week, and what the sign says about the next change is so',()=>{
  const ice={since:noon,until:noon+seasonMs};let open=0,n=0
  for(let t=noon+36e5;t<noon+36e5*49;t+=60e3){n++;if(!R.shut(t,ice,null))open++}
  assert.ok(open/n>.35&&open/n<.6,'share '+open/n)
  for(let k=0;k<12;k++){const t=noon+36e5+k*17*60e3,o=R.opening(t,ice,null);assert.equal(!R.shut(o.next-11e3,ice,null),o.open);assert.equal(!R.shut(o.next,ice,null),!o.open)}
})
test('the winter is the calendar\'s or the one asked for at a weather station',()=>{
  let t=noon;while(dateAt(t).season!=='winter')t+=36e5;const w=winterOf(null,t);assert.ok(w.since<=t&&w.until>t);assert.equal(Math.round(w.until-w.since),seasonMs)
  let s=noon;while(dateAt(s).season!=='summer')s+=36e5;assert.equal(winterOf(null,s),null);const c=winterOf({chosen:{season:'winter',until:s+5e5}},s);assert.equal(c.until,s+5e5)
  assert.equal(winterOf({chosen:{season:'summer',until:t+5e5}},t),null)
})
test('every line of the task begins with a verb and fits a phone',()=>{
  const road={limit:2.5},base={strain:0,stage:0,why:'',gap:0}
  for(const why of ['raske','laine','seisab','korval','vahe','pragu','auk'])assert.equal(fault(R.lineOf({me:{...base,strain:.5,why,gap:87},road,to:'Heltermaale',left:9000,t:12.3})),'',why)
  for(const [me,melts] of [[base,0],[base,5e5],[{...base,stage:3},0]])assert.equal(fault(R.lineOf({me,road,to:'Heltermaale',left:21900,t:1.7,melts})),'')
})
test('a crack looks the same from the same number',()=>{assert.deepEqual(I.crackLines({i:7,a:1,step:3}),I.crackLines({i:7,a:1,step:3}));assert.ok(I.crackLines({i:7,a:1,step:3}).length>I.crackLines({i:7,a:1,step:1}).length)})
test('a crossing is told once, with its time',()=>{
  const p={id:1,ride:'Coupe',x:0,y:-14,z:0,a:0},q=world({players:[p]});let t=0
  for(let s=20;s<R.length-20;s+=70/3.6*.5,t+=.5){const at=R.spot(s,R.off(s));p.x=at.x;p.z=at.z;q.k.tick(noon+t*1000)}
  const c=q.said.filter(m=>m.crossed);assert.equal(c.length,1);assert.equal(c[0].crossed.to,1);assert.ok(Math.abs(c[0].crossed.kmh-70)<5,c[0].crossed.kmh)
})
