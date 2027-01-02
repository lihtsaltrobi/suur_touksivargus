// B2432: the rain and the snow round the camera, and the drips from the eaves (rain-rules.js, rain.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {drops,placeOf,amountOf,ROOMS,SNOW,SPAN,MOST,BELOW,under,dripping,edges,DRIPS,DRY} from '../public/rain-rules.js'
import {coverGrid,fill,topAt,cell,cells} from '../public/roof-rules.js'
import {forecast,weatherPeriod} from '../public/weather-rules.js'
import {T} from '../public/art.js'
import {rainfall,wetness} from '../public/rain.js'
import {roofsSeen,rainMaterial,rainUniforms} from '../public/weather-paint.js'

const box=(x,z,w,d,h,base)=>({x,z,w,d,h,a:0,c:1,s:0,...base==null?{}:{base}})
const list=drops()

test('every drop is in its room round the eye, near ones few and far ones many',()=>{
  const eye={x:1234.5,y:17,z:-876.2},n=[0,0,0]
  for(const d of list){
    n[d.room]++;const {side:L,high:H}=ROOMS[d.room],p=placeOf(d,eye,777.7)
    assert.ok(Math.abs(p.x-eye.x)<=L/2+1e-6&&Math.abs(p.z-eye.z)<=L/2+1e-6&&p.y-eye.y>=-BELOW*H-1e-6&&p.y-eye.y<=(1-BELOW)*H+1e-6)
    assert.ok(SPAN%L===0&&SPAN%H===0)
  }
  assert.ok(n[0]<n[1]&&n[1]<n[2]&&n[0]>100);assert.deepEqual(drops(),list)
  // The beginning of the list is the same rain, only thinner.
  const some=[0,0,0];for(const d of list.slice(0,600))some[d.room]++
  for(let k=0;k<3;k++)assert.ok(Math.abs(some[k]/600-n[k]/list.length)<.01)
})
test('a drop falls on its way and stays where it is when the eye moves: two players see the same one',()=>{
  const a={x:100,y:3,z:50},b={x:100.7,y:3.2,z:49.6};let same=0
  for(const d of list.slice(0,1500)){
    const p=placeOf(d,a,500),q=placeOf(d,b,500),r=placeOf(d,a,500.4)
    if(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<1e-6)same++
    if(r.y<p.y)assert.ok(Math.abs(p.y-r.y-.4)<1e-6&&Math.abs(p.x-r.x)+Math.abs(p.z-r.z)<1e-6)
  }
  assert.ok(same>1200,'the same place for both: '+same)
  // With the wind it is the further along the lower it is.
  const d=list[5],p=placeOf(d,a,500,{x:.3,z:0}),r=placeOf(d,a,500.4,{x:.3,z:0});if(r.y<p.y)assert.ok(r.x-p.x>.1)
})
test('no drop is seen under a roof, a bridge or a canopy, and it still rains beside it',()=>{
  const g=coverGrid(),eye={x:4,y:1.7,z:3};fill(g,[[box(10,3,8,8,6,4.5)],[box(-8,0,6,30,9)]],eye.x,eye.z)
  let hidden=0,open=0
  for(const d of list)for(const fallen of [0,7.3,11.1]){
    const p=placeOf(d,eye,fallen),top=topAt(g,p.x,p.z),foot=p.y-.33
    if(under(top,foot)){hidden++;continue}
    const roofed=p.x>6.5&&p.x<13.5&&p.z>-.5&&p.z<6.5||p.x>-10.5&&p.x<-5.5&&Math.abs(p.z)<14;if(roofed)assert.ok(foot>=(p.x>0?6:9)-.05,'under a roof at '+[p.x,p.y,p.z]);else open++
  }
  assert.ok(hidden>200&&open>3000)
  // The shader asks the same: its foot against the top in the same cell.
  assert.match(rainMaterial.vertexShader,/step\( top, up \+ 0\.5 \* rainStreak\.y/);assert.equal(roofsSeen.image.width,cells)
})
test('it swells and dies away smoothly, and a slow device has a thinner rain of the same kind',()=>{
  for(let s=0,was=amountOf(forecast(0).rain);s<weatherPeriod;s+=.1){const a=amountOf(forecast(s).rain);assert.ok(Math.abs(a-was)<.02,'at '+s);was=a}
  assert.equal(amountOf(0),0);assert.ok(amountOf(1)>.99&&amountOf(.3)<amountOf(.6));for(let k=1;k<5;k++)assert.ok(amountOf(.5,k)<amountOf(.5,k-1)&&MOST[k]<MOST[k-1])
})
test('the eaves drip while it rains and for a minute after, then stop',()=>{
  const rain=s=>s>=100&&s<160?.6:0
  assert.equal(dripping(rain,90),0);assert.ok(dripping(rain,130)>.9);assert.ok(dripping(rain,175)>.3&&dripping(rain,175)<=dripping(rain,161));assert.equal(dripping(rain,160+DRY+5),0)
  const g=coverGrid(),eye={x:0,y:1.7,z:0};fill(g,[[box(6,0,6,12,5,4)],[]],0,0)
  const a=edges(g,{cell,cells},eye,()=>0).map(e=>({...e})),h=coverGrid();fill(h,[[box(6,0,6,12,5,4)],[]],3.2,1.1)
  const b=edges(h,{cell,cells},{x:3.2,y:1.7,z:1.1},()=>0)
  assert.ok(a.length>5&&a.length<=DRIPS);for(const e of a){assert.equal(e.top,5);assert.equal(e.low,0);assert.ok(Math.abs(Math.max(Math.abs(e.x-6)-3,Math.abs(e.z)-6))<.3,'at the edge: '+e.x+','+e.z)}
  assert.ok(a.filter(e=>b.some(q=>Math.hypot(q.x-e.x,q.z-e.z)<1e-6&&q.seed===e.seed)).length>=a.length-3,'the same edges drip for somebody else')
})
test('a picture writes no drop: only a few numbers, and the roofs when they are new',()=>{
  const scene=new T.Scene(),fallIn=rainfall(scene),rain=scene.children.find(o=>o.name==='rain'),g=coverGrid(),eye={x:200000.25,y:3,z:150000.5};fill(g,[[],[]],eye.x,eye.z,1)
  const pos=rain.geometry.attributes.position,version=pos.version
  fallIn(150,.57,false,1,.8,eye,.016,g,.0011,0,()=>0);const first=wetness.drops,roofs=roofsSeen.version
  assert.ok(rain.visible&&first>1000);assert.equal(rain.position.x,eye.x)
  for(let i=0;i<20;i++){eye.x+=.3;fallIn(150+i*.016,.57,false,1,.8,eye,.016,g,.0011,0,()=>0)}
  assert.equal(pos.version,version);assert.equal(roofsSeen.version,roofs)
  // Far from the map's middle the numbers that go over are small.
  const v=rainUniforms.rainEye.value;assert.ok(Math.max(v.x,v.y,v.z)<SPAN&&v.w<SPAN*1024);assert.ok(Math.abs(rainUniforms.rainGrid.value.x)<40)
  // Driving, the rain comes to meet one.
  assert.ok(rainUniforms.rainStreak.value.x<-.4)
  fallIn(20,0,false,1,.4,eye,.016,g,.0011,0,()=>0);assert.equal(rain.visible,false)
  assert.doesNotMatch(readFileSync(new URL('../public/rain.js',import.meta.url),'utf8'),/Math\.random/)
})

test('the snow lies thicker in smaller rooms that repeat with the rest',()=>{
  for(const r of SNOW)for(const v of [r.side,r.high])assert.ok(Math.abs(SPAN/v-Math.round(SPAN/v))<1e-9,'a whole number of times in SPAN: '+v)
  for(let k=0;k<3;k++)assert.ok(SNOW[k].side<=ROOMS[k].side&&SNOW[k].high<=ROOMS[k].high)
})
