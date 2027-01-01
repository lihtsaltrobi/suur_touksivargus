// B2278: the airport's hangar: what stands in it when, that the planes fit through its doors, its walls, its mechanic, its drawing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import * as H from '../public/hangar-rules.js'
import {traffic,service,serviced,inHangar,nextService,hangarStands,missed,away,plan,tips,kinds,paved} from '../public/airport-rules.js'
import {midnight,weekdayOf,daySeconds} from '../public/flights-rules.js'
import {frames,craft,stepPlane} from '../public/plane-rules.js'
import {airKey} from '../public/heli-rules.js'
import {validState} from '../server/state.mjs'
import {inside} from '../public/shapes.js'
import {owner} from '../public/landmark-rules.js'
import {landmarks,data} from '../server/geo.mjs'
import {replaces} from '../public/landmark-rules.js'
import {hangar,light} from '../public/hangar-art.js'
import {terrain} from '../public/streets.js'
import {fakeCanvas} from './helpers/canvas.mjs'

process.env.OFFLINE='1'
globalThis.document=fakeCanvas()
const monday=4,spin=a=>({...a,c:Math.cos(a.a),s:Math.sin(a.a)}),walls=H.walls(()=>0).map(spin),solid=(x,z,y=.5,r=.28)=>walls.some(b=>!(b.base>y)&&b.h>y&&inside(b,x,z,r))
const noon=day=>midnight(day)+daySeconds/2
test('by the timetable another plane stands there another day, the same for everybody, and one is always in',()=>{
  const seen=new Set()
  for(let t=midnight(monday);t<midnight(monday+14);t+=45){
    const here=inHangar(t);assert.ok(here.length>=1,'empty at '+t);assert.deepEqual(here,inHangar(t))
    for(const q of here){assert.equal(q.look,serviced(q.id,t).look);if(q.doing==='hoolduses')seen.add(q.look)}
  }
  assert.ok(seen.size>=7,'looks '+[...seen])
  const both=Array.from({length:14*60},(_,i)=>inHangar(midnight(monday)+i*daySeconds/60).length>1);assert.ok(both.filter(Boolean).length/both.length>.6)
  // Monday and Tuesday differ; at the weekend nothing moves; all trips end with their day.
  assert.notDeepEqual(hangarStands.map(s=>serviced(s,noon(monday)+900).look),hangarStands.map(s=>serviced(s,noon(monday+1)+900).look))
  for(let d=monday;d<monday+70;d++){
    const list=service(d);assert.equal(list.length,weekdayOf(d)>5?0:1)
    for(const q of list){assert.ok(q.out.start>0&&q.in.start+q.in.run.time<daySeconds);assert.equal(serviced(q.stand,midnight(d)).look,q.look);assert.equal(serviced(q.stand,midnight(d+1)).look,q.next)}
  }
  assert.deepEqual(service(monday),service(monday+70))
  const next=nextService(midnight(monday)+10);assert.equal(next.way,'out');assert.ok(next.at>midnight(monday));assert.equal(nextService(noon(monday+5)),null)
})
test('the flights of the terminal are as they were without the hangar',()=>{
  for(let w=1;w<=7;w++)assert.ok(plan(w).every(q=>q.stand<6))
  const t=noon(monday);assert.deepEqual(traffic(t).filter(q=>q.id<6),traffic(t,{6:t-900,7:t-900}).filter(q=>q.id<6))
})
test('each plane rolls out and is pushed in through the door with its wings, tail and all, and touches nothing',()=>{
  const high=(x,z)=>walls.filter(b=>b.base&&!b.roof&&inside(b,x,z,0)).map(b=>b.base)
  for(let d=monday;d<monday+14;d++)for(const q of service(d))for(const [m,wait] of [[q.out,q.out.wait],[q.in,q.in.wait]]){
    for(let t=0;t<m.run.time+wait;t+=.5){
      const at=m.run.place(Math.min(t,m.run.time));if(at.alt||!H.indoors(at.x,at.z,45))continue
      const k=kinds[at.kind],c=Math.cos(at.a),s=Math.sin(at.a),on=(u,v)=>[at.x+u*c+v*s,at.z-u*s+v*c]
      // The body to the ground, the wings at their height, the tail at its own.
      for(let v=-.5;v<=.5;v+=.05)assert.ok(!solid(...on(0,v*k.length),1,.4),q.look+' body '+at.doing+' '+on(0,v*k.length))
      for(let u=-.5;u<=.5;u+=.05)assert.ok(!solid(...on(u*k.span,0),frames[at.kind].wingY+.5,.2),q.look+' wing '+at.doing+' '+on(u*k.span,0))
      for(const h of high(...on(0,k.length*.43)))assert.ok(h>k.high+.3,q.look+' tail '+k.high+' under '+h)
      for(const u of [-.17,.17])for(const h of high(...on(u*k.span,k.length*.43)))assert.ok(h>k.high*.8||at.kind==='jet'||at.kind==='freighter'||at.kind==='small',q.look+' fin')
      assert.ok(paved(at.x,at.z),'on grass at '+at.x+','+at.z)
    }
  }
  for(const s of hangarStands)for(let l=0;l<8;l++){const k=kinds[['jet','prop','jet','jet','freighter','small','small','jet'][l]];assert.ok(k.span/2+2<(H.doors[0].z1-H.doors[0].z0)/2);assert.ok(k.high+.3<H.doors[0].tail,k.high)}
})
test('a plane driven askew is stopped by the door frame and can back off; straight out it goes free',()=>{
  const spec=frames.jet,jamb=(x,y,z)=>walls.some(b=>b.wings&&!(b.base>y+.7)&&b.h>y&&inside(b,x,z,.3))
  const wing=h=>(x,y,z,back)=>!back&&[-1,1].some(d=>jamb(h.x+Math.cos(h.a)*d*spec.wing,2.4,h.z-Math.sin(h.a)*d*spec.wing))
  const drive=(z,seconds,gas,h=craft({x:4637,z,a:Math.PI/2}))=>{let hit='';for(let i=0;i<seconds*60&&hit!=='crash';i++)hit=stepPlane(h,{gas:Math.abs(h.speed)>5?-.6*Math.sign(h.speed)*gas*gas:gas},1/60,()=>0,wing(h),undefined,spec)||hit;return {h,hit}}
  const free=drive(H.lanes[6].z,26,1);assert.equal(free.hit,'');assert.ok(free.h.x<4575,free.h.x)
  const off=drive(H.lanes[6].z+6,26,1);assert.equal(off.hit,'bump');assert.ok(off.h.x>4601,off.h.x)
  const fast=craft({x:4637,z:H.lanes[6].z+6,a:Math.PI/2});fast.speed=12;let end='';for(let i=0;i<360&&!end;i++)end=stepPlane(fast,{gas:1},1/60,()=>0,wing(fast),undefined,spec);assert.equal(end,'crash','as into any wall')
  const x=off.h.x;drive(0,8,-1,off.h);assert.ok(off.h.x>x+2,'backs off')
})
test('a walker gets in by both doors and round the planes, and through no wall, chest or stair',()=>{
  for(const d of H.doors)for(let z=d.z0+.6;z<d.z1-.6;z+=.5)for(let x=4596;x<4606;x+=.5)assert.ok(!solid(x,z),x+','+z)
  for(const [a,b] of H.frames)for(let z=a+.1;z<b;z+=.3)assert.ok(solid(4602.6,z))
  for(let z=2214;z<2338;z+=.5)assert.ok(solid(4659.5,Math.max(2215,z)));for(let x=4603;x<4658;x+=.5){assert.ok(solid(x,2237));assert.ok(solid(x,2331))}
  for(const q of H.things){assert.ok(solid(q.x,q.z),q.kind);assert.ok(H.indoors(q.x,q.z,-.4),q.kind)}
  assert.ok(!solid(H.mechanic.x,H.mechanic.z))
  // From the apron to the mechanic by the middle aisle's ends and to every corner that is free: one flood from the door.
  const start='4600,2260',open=[start],done=new Set(open)
  while(open.length){const [x,z]=open.pop().split(',').map(Number);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(x+a)+','+(z+b);if(!done.has(k)&&x+a>4590&&H.indoors(x+a,z+b,12)&&!solid(x+a,z+b)){done.add(k);open.push(k)}}}
  assert.ok(done.has(Math.round(H.mechanic.x)+','+Math.round(H.mechanic.z)));assert.ok(done.has('4640,2310')&&done.has('4655,2240'))
  for(const k of done)if(H.indoors(...k.split(',').map(Number),-1))assert.ok(+k.split(',')[0]<4659)
})
test('one key each, which the server takes from one player only; taken, it stays away until the next, a day at the most',()=>{
  for(const id of hangarStands){
    assert.match('air:'+id,airKey);const q=serviced(id,noon(monday)),at=noon(monday)
    assert.ok(validState('city',{['air:'+id]:{x:q.stand?.x??H.lanes[id].x,y:27,z:H.lanes[id].z,a:H.lanes[id].a,at,owner:3}}))
    for(let d=monday;d<monday+7;d++){const t=midnight(d)+400,m=missed(id,t),taken={[id]:t};assert.ok(m.till>t&&m.till<=t+daySeconds)
      assert.ok(away(id,t,t+1));for(let u=t;u<m.till;u+=60)assert.ok(!traffic(u,taken).some(q=>q.id===id));assert.ok(!away(id,t,m.till+1))}
  }
})
test('the mechanic talks of what stands there',()=>{
  const t=noon(monday+5),here=inHangar(t),all=Array.from({length:8},(_,n)=>H.talk({here,next:null,n}))
  for(const q of here)if(q.name)assert.ok(all.some(l=>l.startsWith(q.name)),q.name)
  assert.ok(H.talk({wanted:true}).includes('politsei'));assert.match(H.talk({}),/tühi/);for(const l of all)assert.ok(l.length<190)
  assert.ok(Array.from({length:9},(_,n)=>H.talk({here,next:{way:'in',name:'X',minutes:4},n})).some(l=>/4 minuti/.test(l)))
})
test('it takes the mapped box out of both tiles and is drawn once, in steps, with few meshes',async()=>{
  const e=landmarks.find(e=>e.model==='angaar');assert.deepEqual(owner(e.middle),[4500,2400])
  let mapped=0;for(const [i,j] of [[15,8],[15,7]])for(const b of (await data('tile',i,j))?.blocks||[])if(replaces([e],b.line))mapped++
  assert.ok(mapped)
  const t={x:4500,z:2400,grid:Array(289).fill(41.8),g:new T.Group(),solids:[],props:[]};let steps=0;for(const _ of hangar(t))steps++
  const list=[];t.g.traverse(o=>{if(o.isMesh&&o.userData.tileGeometry)list.push(o)});assert.deepEqual(list.map(m=>m.name),['Angaar','Angaari sisemus'])
  let n=0;for(const m of list){const {position:p,color,normal}=m.geometry.attributes;n+=p.count/3;assert.equal(color.itemSize,4);assert.ok(p.array.every(Number.isFinite)&&normal.array.every(Number.isFinite)&&color.array.every(Number.isFinite),m.name)}
  assert.ok(n>5000&&n<45000,n+' triangles');assert.equal(t.solids.length+t.props.length,H.walls(()=>0).length);assert.equal(t.covers.length,1)
  // Lit most on the floor under the lamps, and nowhere black.
  assert.ok(light(4636,0,2260,0,1,0)>light(4603,1,2238,0,0,1)&&light(4636,26,2284,0,-1,0)>=.13)
  assert.ok(H.rising((x,z)=>terrain(t,x,z))(4630,2240)>terrain(t,4630,2240))
  assert.match(String(readFileSync(new URL('../docs/webgpu-migration.md',import.meta.url))),/\| `hangar-art\.js` \|/)
})
