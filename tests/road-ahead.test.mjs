// B1953: the calls of the road ahead, on made pieces and on real roads of the archive.
import test from 'node:test'
import assert from 'node:assert/strict'
import {archiveWays} from '../server/geo.mjs'
import {direct} from '../server/oneway.mjs'
import {graph,plan} from '../public/taxi.js'
import {roadGraph,onRoad,straightOn,alongRoute,readAhead,bends,nextCall,callName,lead,easy,rankOf} from '../public/road-ahead-rules.js'
import {groups} from '../public/codriver-lines.js'

const way=(line,o={})=>({line,width:7,name:'T',...o})
const ahead=(ways,x,z,hx,hz,reach=400)=>{const g=roadGraph(ways),at=onRoad(g,x,z,hx,hz);assert.ok(at,'on a road');return readAhead(straightOn(g,at,reach))}
// An arc of the given radius (m) and angle (degrees) after 100 m north; right: to the east.
const arc=(r,deg,right=true)=>{
  const line=[[0,0],[0,-100]],n=Math.ceil(deg/8)
  for(let i=1;i<=n;i++){const t=deg*Math.PI/180*i/n,s=right?1:-1;line.push([s*r*(1-Math.cos(t)),-100-r*Math.sin(t)])}
  const t=deg*Math.PI/180,[x,z]=line.at(-1),s=right?1:-1;line.push([x+s*Math.sin(t)*120,z-Math.cos(t)*120]);return line
}
test('a bend: right is right, left is left, and driven back it is the other',()=>{
  for(const right of [true,false]){
    const line=arc(40,70,right),b=ahead([way(line)],0,-5,0,-1).find(o=>o.kind==='bend')
    assert.equal(b.dir,right?'right':'left');assert.ok(Math.abs(b.s-95)<14,'starts at the bend: '+b.s)
    const [x,z]=line.at(-1),[u,v]=line.at(-2),l=Math.hypot(u-x,v-z),back=ahead([way(line)],x+(u-x)/l*5,z+(v-z)/l*5,(u-x)/l,(v-z)/l).find(o=>o.kind==='bend')
    assert.equal(back.dir,right?'left':'right')
  }
})
test('the sharper the bend, the higher its number; a straight road has none',()=>{
  const sharp=(r,deg)=>ahead([way(arc(r,deg))],0,-5,0,-1).find(o=>o.kind==='bend')?.sharp||0
  const all=[sharp(150,35),sharp(60,60),sharp(25,80),sharp(12,160)]
  assert.ok(all.every((v,i)=>!i||v>=all[i-1]),all.join());assert.ok(all[0]>=1&&all[0]<all[3]);assert.equal(all[3],4)
  assert.equal(bends([[0,0],[0,-50],[0,-100],[0,-200]]).length,0)
})
test('the end of the road, and a T where one has to choose',()=>{
  const end=ahead([way([[0,0],[0,-150]])],0,-5,0,-1).find(o=>o.kind==='end')
  assert.ok(Math.abs(end.s-145)<3)
  const tee=ahead([way([[0,0],[0,-150]]),way([[-200,-150],[0,-150]],{name:'P'}),way([[0,-150],[200,-150]],{name:'P'})],0,-5,0,-1)
  assert.ok(tee.some(o=>o.kind==='tee'));assert.ok(!tee.some(o=>o.kind==='end'))
})
test('a turn on the chosen way is called to its own side',()=>{
  const ways=[way([[0,0],[0,-150]]),way([[0,-150],[0,-300]]),way([[-200,-150],[0,-150]]),way([[0,-150],[200,-150]])],g=roadGraph(ways)
  for(const [end,dir] of [[[200,-150],'right'],[[-200,-150],'left']]){
    const list=readAhead(alongRoute(g,{points:[[0,0],[0,-150],end],i:0,x:0,z:-5},400)),t=list.find(o=>o.kind==='turn')
    assert.equal(t?.dir,dir);assert.ok(Math.abs(t.s-145)<4)
  }
  assert.ok(!ahead(ways,0,-5,0,-1).some(o=>o.kind==='turn'),'straight on is no turn')
})
// Real places. Both ways of a one-way pair come from the archive as the server serves them.
async function real(from,to){
  const m=new Map(),n=Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/250)
  for(let k=0;k<=n;k++){const i=Math.round((from[0]+(to[0]-from[0])*k/n)/300),j=Math.round((from[1]+(to[1]-from[1])*k/n)/300)
    for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)if(!m.has(a+','+b))m.set(a+','+b,direct(await archiveWays(a,b)))}
  const tiles=[...m.values()],r=plan(graph(tiles.flat()),{x:from[0],z:from[1]},{x:to[0],z:to[1]});assert.ok(r,'a way there')
  return {points:r.points,list:readAhead(alongRoute(roadGraph(...tiles),{points:r.points,i:0,x:r.points[0][0],z:r.points[0][1]},1e9))}
}
// The side a route turns to around a place, measured apart from the code under test: 25 m before it and 25 m after.
function side(points,x,z){
  const s=[0];for(let i=1;i<points.length;i++)s.push(s[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  let k=0;points.forEach((q,i)=>{if(Math.hypot(q[0]-x,q[1]-z)<Math.hypot(points[k][0]-x,points[k][1]-z))k=i})
  const at=d=>{d=Math.max(0,Math.min(s.at(-1),d));let i=1;while(i<s.length-1&&s[i]<d)i++;const f=(d-s[i-1])/((s[i]-s[i-1])||1);return [points[i-1][0]+(points[i][0]-points[i-1][0])*f,points[i-1][1]+(points[i][1]-points[i-1][1])*f]}
  const a=at(s[k]-25),b=at(s[k]),c=at(s[k]+25)
  return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])>0?'right':'left'
}
test('Tondi and Linnu tee (Tallinn): the roundabout, its first exit, and the turns before it',async()=>{
  const {points,list}=await real([-330,3230],[-560,3400]),ring=list.filter(o=>o.kind==='ring')
  assert.equal(ring.length,1);assert.equal(ring[0].exit,1);assert.ok(Math.hypot(ring[0].x+421,ring[0].z-3346)<28)
  const turns=list.filter(o=>o.kind==='turn');assert.ok(turns.length>=2)
  for(const t of turns)assert.equal(t.dir,side(points,t.x,t.z),`turn at ${t.x},${t.z}`)
})
test('Tehnika and Veerenni (Tallinn): a roundabout is one call, no string of bends',async()=>{
  const {list}=await real([1100,2100],[900,2250]),ring=list.find(o=>o.kind==='ring')
  assert.ok(ring);assert.ok(!list.some(o=>o.kind==='bend'&&Math.hypot(o.x-1013,o.z-2185)<18))
})
test('Rõuge to Haanja: every bend of the winding road is called to the right side',async()=>{
  const {points,list}=await real([136633,188098],[138556,188623]),sharp=list.filter(o=>o.kind==='bend'&&o.sharp>=1)
  assert.ok(sharp.length>=5,'bends: '+sharp.length)
  for(const o of sharp)assert.equal(o.dir,side(points,o.x,o.z),`bend at ${o.x},${o.z}`)
})
test('a call comes seconds ahead, not metres, and only once; every call has words',()=>{
  const o={kind:'bend',dir:'left',sharp:2,s:0,x:0,z:0,r:40,angle:1}
  assert.ok(lead(o,25)>=3);assert.ok(lead(o,25)*25>lead(o,8)*8)
  const near=[{...o,s:lead(o,14)*14-3}],far=[{...o,s:lead(o,14)*14+60}]
  assert.ok(nextCall(near,14,[]));assert.equal(nextCall(far,14,[]),null);assert.equal(nextCall(near,14,[{kind:'bend',x:1,z:1}]),null)
  for(const k of ['left.1','left.4','right.1','right.4','turn.left','turn.right','tee','junction','ring','ring.1','ring.4','bridge','lights','red','camera','camera.fast','rail','end','arrive'])assert.ok(groups['call.'+k],k)
  assert.equal(callName(o),'left.2')
})
test('a speed camera is called on the way it measures, once for two boxes, and earlier when driving too fast',()=>{
  const way={points:[[0,0],[0,-120],[0,-240]],steps:[],stop:null},cam=(i,z,...heads)=>({i,x:5,z,reach:12,heads,limit:50})
  const at=cams=>readAhead(way,{cams}).filter(o=>o.kind==='camera')
  assert.equal(at([cam(1,-150,180)]).length,0) // it looks at those who come the other way
  const [o,more]=at([cam(1,-150,0),cam(2,-155,0)])
  assert.ok(o);assert.equal(more,undefined);assert.equal(o.s,143);assert.equal(o.limit,50)
  assert.ok(lead(o,25)>lead(o,13));assert.equal(callName(o),'camera');assert.equal(callName({...o,fast:true}),'camera.fast')
})
