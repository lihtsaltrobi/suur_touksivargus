// B2263: the smooth heights of the main and secondary highways (server/highway-profile.mjs, highway-norm.mjs, public/grades.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {evenTops} from '../server/highway-profile.mjs'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {allowed,speeds} from '../server/highway-norm.mjs'
import {profile,hard,pack,unpack,highwayTiles,evenDecks,OPEN,DECK,FREE,OVER} from '../server/highway-profile.mjs'
import {prepare,shape,surface,overHighway} from '../public/grades.js'
import {push} from '../public/road-joins.js'

const S=Array.from({length:400},(_,k)=>k*5),flat=S.map(()=>1)
const bends=h=>h.slice(1,-1).map((v,k)=>(h[k+2]-2*v+h[k])/25),limit=kmh=>{const a=allowed(kmh);return (k,sag)=>1/(sag?a.sag:a.crest)}
test('the norm: a faster road bends less, in height and in slope',()=>{
  for(let v=50;v<=120;v+=10){const a=allowed(v-10),b=allowed(v);assert.ok(b.crest>a.crest&&b.sag>=a.sag&&b.slope<=a.slope,v+'')}
  const v=speeds(Array.from({length:60},(_,k)=>[k*5,0]),Array.from({length:60},(_,k)=>k*5),()=>90);assert.ok(v.every(q=>Math.abs(q-90)<1e-3))
})
test('a profile takes out the steps of the elevation model, and keeps a real hill',()=>{
  const hill=S.map(s=>40*Math.exp(-(((s-1000)/600)**2))),raw=hill.map((h,k)=>h+(k%4===0?.8:-.3)*(k%7<3?1:-1))
  const h=[...profile(S,raw,flat,limit(90))]
  const {crest,sag}=allowed(90);for(const b of bends(h))assert.ok(b<1.1/sag&&b>-1.1/crest,b+'')
  assert.ok(Math.max(...h.map((v,k)=>Math.abs(v-hill[k])))<1.2)
})
test('a height that is given is kept, and one wrong measurement does not lift the road',()=>{
  const w=[...flat],d=S.map(()=>10);d[200]=18;w[0]=hard;d[0]=10.5
  const h=profile(S,d,w,limit(90));assert.ok(Math.abs(h[0]-10.5)<.01);assert.ok(Math.abs(h[200]-10)<.5,h[200]+'')
})
test('the file of the highways: whole numbers there and back, small, and every tile gets the same line',()=>{
  const row={rank:3,width:7,ends:[FREE,DECK],line:[[-420.3,12.1,31.27],[10,14,32],[395.5,-3.2,30.01]]}
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack([row]))))[0],row)
  const t=highwayTiles([row]),a=t.get('0,0')[0],b=t.get('1,0')[0]
  assert.equal(a.net,3);assert.equal(a.width,11)
  // Over the seam between the two tiles the ground and the road are the same from both.
  const A=prepare(t.get('0,0'),0),B=prepare(t.get('1,0'),0)
  for(let z=-14;z<=30;z+=2)assert.ok(Math.abs(shape(A,150,z,25)-shape(B,150,z,25))<1e-9)
  const file=readFileSync(new URL('../server/highways.json.gz',import.meta.url));assert.ok(file.length<1e6)
  const rows=unpack(JSON.parse(gunzipSync(file))),km=rows.reduce((s,r)=>s+r.line.reduce((q,p,k)=>k?q+Math.hypot(p[0]-r.line[k-1][0],p[1]-r.line[k-1][1]):0,0),0)/1000
  assert.ok(km>4500,km+' km')
})
const road=(line,more={})=>({kind:'road',net:1,id:'hw-1',width:11,blend:[0,0],default:true,smooth:true,line,...more})
test('road and ground follow the profile together, up and down, and meet the land without a step',()=>{
  for(const land of [6,10,14]){
    const g=prepare([road([[-200,0,10],[200,0,10]])],0)
    for(let z=0;z<3.6;z+=.5){assert.ok(Math.abs(surface(g,'road',0,z,land,shape(g,0,z,land))-10)<.01);assert.ok(Math.abs(shape(g,0,z,land)-9.85)<.01)}
    let last=shape(g,0,0,land);for(let z=.25;z<40;z+=.25){const y=shape(g,0,z,land);assert.ok(Math.abs(y-last)<=.42,land+' '+z);last=y}
    assert.equal(last,land)
  }
})
test('where two highways meet the bigger one lies over the lesser',()=>{
  const g=prepare([road([[-100,0,10],[100,0,10]]),road([[0,-100,10.4],[0,100,10.4]],{net:7,id:'hw-7'})],0)
  assert.ok(Math.abs(surface(g,'road',0,0,10,shape(g,0,0,10))-10)<.01)
  assert.ok(Math.abs(surface(g,'road',0,60,10,shape(g,0,60,10))-10.4)<.01)
})
test('a bridge without a deck of its own lies on the profile, nothing is raised to it',()=>{
  const g=prepare([road([[-20,0,10],[20,0,10]],{over:true})],0)
  assert.equal(overHighway(g,0,2),10);assert.equal(overHighway(g,30,0),undefined);assert.equal(overHighway(g,22,0),null)
  assert.equal(shape(g,0,0,4),4);assert.ok(shape(g,0,0,12)<10)
})
test('a measured deck is as even as asphalt, its ends stay',()=>{
  const line=Array.from({length:40},(_,k)=>[k*5,0,20+(k&&k<39?(k%5<2?.4:-.3):0)]),[f]=evenDecks([{id:'x',lines:[{kind:'deck',width:10,line}]}]),h=f.lines[0].line.map(p=>p[2])
  assert.equal(h[0],20);assert.equal(h.at(-1),20);for(const b of bends(h))assert.ok(Math.abs(b)<.004,b+'')
})
test('a branch that lies on its twin is pushed to one side, not to and fro',()=>{
  const twin=[[0,0],[100,0]],line=push([[0,0],[100,0]],twin,8,8)
  for(let k=2;k<line.length;k++)assert.ok(line[k][0]>=line[k-1][0]&&line[k][1]*line[k-1][1]>=0,k+'')
})

test('B2263: a deck out of the surface model does not turn up at its end where a sign stands on it',()=>{
  const heights=[48.75,48.66,48.8,48.77,49.07,49.18,49.41,49.88],[line]=evenTops([heights.map((h,k)=>[k*16,0,h])])
  assert.ok((line[7][2]-line[6][2])/16<.025,'it rose 5 % there')
  assert.ok(line.every((p,k)=>p[0]===k*16&&Math.abs(p[2]-heights[k])<.4),'and near what was measured')
  const arch=[0,1,2,3,4,5,6].map(k=>[k*20,0,10+k*(6-k)*.1]);assert.ok(evenTops([arch])[0].every((p,k)=>Math.abs(p[2]-arch[k][2])<.1),'an arch stays')
})
