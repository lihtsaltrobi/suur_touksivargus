// B1735: the searches made cheaper for slow processors give the same answers as going through everything.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cells} from '../public/near-cells.js'
import {field} from '../public/kerb-rules.js'
import {surfaceAt} from '../public/road-surface.js'
import {besides,inMedian,inPolygon} from '../public/road-joins.js'
import {sampler} from '../public/traffic.js'
import {inside,solid} from '../public/shapes.js'
import {standing,lying,slackAt} from '../public/standing.js'
import {allowance} from '../public/tile-build-rules.js'
import {open} from '../public/market-rules.js'

// The same random numbers every time.
const dice=seed=>()=>{seed=Math.imul(seed^seed>>>15,seed|1)+0x6d2b79f5|0;return ((seed^seed>>>14)>>>0)/4294967296}
const kinds=['asphalt','sett','gravel',undefined]
function town(r,n=40){
  return Array.from({length:n},(_,k)=>{
    let x=r()*300-150,z=r()*300-150,a=r()*7
    const line=[[x,z]]
    for(let i=0;i<2+r()*4;i++){a+=r()-.5;x+=Math.sin(a)*(8+r()*50);z+=Math.cos(a)*(8+r()*50);line.push([x,z])}
    return {name:'t'+k,width:[2,3.5,5,6,7,8,10,14][Math.floor(r()*8)],line,surface:kinds[Math.floor(r()*4)],bridge:r()<.08}
  })
}
// Two carriageways side by side with a median, so besides() finds some.
const pair=(r,k)=>{const x=r()*200-100,z=r()*200-100,a=r()*7,u=Math.sin(a),v=Math.cos(a),w=8+r()*6,l=[0,30,60,90].map(d=>[x+u*d,z+v*d])
  return [{name:'p'+k,width:7,line:l},{name:'p'+k,width:7,line:l.map(([x,z])=>[x+v*w,z-u*w])}]}

test('the kerb is as high from the items of a small cell as from all of the big one, to the bit',()=>{
  let lifted=0
  for(let seed=1;seed<9;seed++){
    const r=dice(seed),ways=town(r)
    const crossings=ways.filter(w=>w.width>=6).map(w=>{const [a,b]=w.line,l=Math.hypot(b[0]-a[0],b[1]-a[1]),half=1.5+r()*2;return {x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l,half,reach:w.width/2+3}})
    const raise=field({ways,crossings,edges:(w,s)=>s%40<30?31:19})
    for(let i=0;i<40000;i++){
      const x=r()*340-170,z=r()*340-170,h=raise.rise(x,z)
      assert.equal(h,raise.slow(x,z),x+','+z);if(h)lifted++
    }
    // Right on the cells' edges and close to the kerbs' own.
    for(let i=0;i<4000;i++){const x=Math.round(r()*100-50)*3,z=r()*300-150;assert.equal(raise.rise(x,z),raise.slow(x,z))}
    for(const w of ways)for(let k=1;k<w.line.length;k++){
      const [a,b]=[w.line[k-1],w.line[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
      for(let i=0;i<60;i++){const d=r()*(l+4)-2,o=(r()<.5?-1:1)*(w.width/2+r()*5-.2),x=a[0]+dx*d+dz*o,z=a[1]+dz*d-dx*o;assert.equal(raise.rise(x,z),raise.slow(x,z))}
    }
  }
  assert.ok(lifted>5000,'the pavements were asked too')
})

function surfaceBefore(ways,x,z){
  let best=Infinity,kind=null
  for(const w of ways||[]){
    const reach=w.width/2+(w.width>=4?3.5:.1),line=w.line
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1],[c,d]=line[k],dx=c-a,dz=d-b,l=dx*dx+dz*dz||1
      if(Math.min(a,c)>x+reach+20||Math.max(a,c)<x-reach-20||Math.min(b,d)>z+reach+20||Math.max(b,d)<z-reach-20)continue
      const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l)),gap=Math.hypot(x-a-dx*f,z-b-dz*f)-w.width/2
      if(gap<best&&gap<reach-w.width/2){best=gap;kind=w.surface||'asphalt'}
    }
  }
  return kind
}
test('what lies underfoot is the same, and a tile built again is asked anew',()=>{
  assert.equal(surfaceAt(undefined,0,0),null);assert.equal(surfaceAt([],0,0),null)
  for(let seed=1;seed<7;seed++){
    const r=dice(seed),ways=town(r,60)
    for(let i=0;i<8000;i++){const x=r()*400-200,z=r()*400-200;assert.equal(surfaceAt(ways,x,z),surfaceBefore(ways,x,z))}
  }
  const line=[[0,0],[50,0]]
  assert.equal(surfaceAt([{width:6,line,surface:'sett'}],20,1),'sett');assert.equal(surfaceAt([{width:6,line,surface:'gravel'}],20,1),'gravel')
})
test('a median is found at the same points',()=>{
  assert.equal(inMedian(null,0,0),false);assert.equal(inMedian({index:new Map(),count:0},0,0),false)
  const before=(m,x,z)=>(m.index.get(Math.floor(x/25)+','+Math.floor(z/25))||[]).some(q=>inPolygon(q,x,z))
  let hits=0
  for(let seed=1;seed<7;seed++){
    const r=dice(seed),m=besides([0,1,2,3,4,5].flatMap(k=>pair(r,k)))
    assert.ok(m.count)
    for(let i=0;i<20000;i++){const x=r()*400-200,z=r()*400-200,q=inMedian(m,x,z);assert.equal(q,before(m,x,z));if(q)hits++}
  }
  assert.ok(hits>500)
})
test('a point among walls: the cells leave out none that inside() would find',()=>{
  const r=dice(5),list=Array.from({length:300},()=>{
    const x=r()*300-150,z=r()*300-150
    if(r()<.5)return solid(x,z,1+r()*20,1+r()*20,5,r()*7)
    const line=[0,1,2,3,4].map(i=>[x+Math.sin(i*1.256)*(3+r()*12),z+Math.cos(i*1.256)*(3+r()*12)]),xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
    return {line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),h:5}
  })
  // As city.js walls.along() gives the boxes.
  const find=cells(list,b=>{if(b.line)return [b.minX-.35,b.maxX+.35,b.minZ-.35,b.maxZ+.35];const q=(b.w+b.d)/2+.7;return [b.x-q,b.x+q,b.z-q,b.z+q]})
  let hits=0
  for(let i=0;i<30000;i++){
    const x=r()*340-170,z=r()*340-170,all=list.filter(b=>inside(b,x,z,.35))
    assert.deepEqual(find(x,z).filter(b=>inside(b,x,z,.35)),all);hits+=all.length
  }
  assert.ok(hits>1000)
  assert.equal(cells([{}],()=>[NaN,NaN,NaN,NaN])(5,5).length,1,'an unknown box lies everywhere')
})

function atBefore(points,speed,time){
  const edges=[];let total=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len<1e-6)continue
    const secs=len/speed/Math.min(a[2]||1,b[2]||1)
    edges.push({a,len,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len,secs,at:total});total+=secs
  }
  const t=((time%total)+total)%total,count=edges.length
  let i=0;while(i+1<count&&edges[i+1].at<=t)i++
  const e=edges[i],d=Math.min(e.len,(t-e.at)/e.secs*e.len),half=Math.min(2.2,e.len/2)
  let hx=e.dx,hz=e.dz
  const back=d<half,left=back?d:e.len-d
  if(left<half){
    const other=edges[(back?i-1+count:i+1)%count],f=.5*(1-left/half),mx=hx+(other.dx-hx)*f,mz=hz+(other.dz-hz)*f
    if(Math.hypot(mx,mz)>.3){hx=mx;hz=mz}
  }
  return {x:e.a[0]+e.dx*d,z:e.a[1]+e.dz*d,heading:Math.atan2(hx,hz)}
}
test('a route is where it was at every time, before zero and after days too',()=>{
  const r=dice(3)
  for(let n=0;n<40;n++){
    const points=Array.from({length:3+Math.floor(r()*20)},()=>[r()*200,r()*200,...r()<.3?[.4+r()*.6]:[]]);points.push(points[0])
    const speed=1+r()*8,path=sampler(points,speed)
    for(let i=0;i<400;i++){
      const time=i%3?r()*1e6:-r()*1e4,a=path.at(time),b=atBefore(points,speed,time)
      assert.ok(Math.abs(a.x-b.x)<1e-5&&Math.abs(a.z-b.z)<1e-5,time+'');assert.ok(Math.abs(Math.sin(a.heading-b.heading))<1e-5&&Math.cos(a.heading-b.heading)>0)
    }
    for(const t of [0,-1e-20,path.seconds,-path.seconds,path.seconds*7])assert.ok(Math.hypot(path.at(t).x-points[0][0],path.at(t).z-points[0][1])<1e-6)
  }
})

test('one standing still asks for its height once, until it moves, comes from another height or the ground changes',()=>{
  let asked=0,ground=2
  const at=(x,z,y,a)=>{asked++;return ground+x+z+(y>50?100:0)+(y==null||y===-Infinity?a:0)},foot=standing(at)
  let y=foot(1,3,4,undefined,.5);assert.equal(y,9.5)
  y=foot(1,3,4,y,.5);assert.equal(y,9);y=foot(1,3,4,y,.5);assert.equal(y,9)
  asked=0;for(let i=0;i<9;i++)y=foot(1,3,4,y,i);assert.equal(asked,0);assert.equal(y,9)
  assert.equal(foot(1,3.5,4,y,0),9.5);assert.equal(foot(1,3.5,4,60,0),109.5)
  ground=5;assert.equal(foot(1,3.5,4,60,0),109.5,'no change told of');assert.equal(foot(2,3,4,60,0),112)
  assert.equal(foot(2,3,4,-Infinity,7),19,'starting out it always asks')
  let laid=0;const lies=lying((type,x,z,a,h)=>({pitch:h(x,z)+a,n:++laid}))
  const first=lies(1,'Car',1,2,.3,5,()=>1)
  assert.equal(lies(1,'Car',1,2,.3,5,()=>8),first)
  for(const q of [[2,'Car',1,2,.3,5],[2,'Car',1.1,2,.3,5],[2,'Car',1.1,2,.4,5],[2,'Car',1.1,2,.4,6]]){const n=laid;lies(...q,()=>1);assert.equal(laid,n+1)}
})

test('the build takes 3 ms of a frame, more only where the player would see or feel a tile missing',()=>{
  const usual={under:false,soon:false,rushing:false,first:false,built:9}
  assert.deepEqual([9,4,3,0].map(built=>allowance({...usual,built})),[3,3,8,8])
  assert.equal(allowance({...usual,first:true,built:0}),12);assert.equal(allowance({...usual,first:true,built:0,pace:80}),30);assert.equal(allowance({...usual,rushing:true}),250)
  assert.equal(allowance({...usual,soon:true}),8);assert.equal(allowance({...usual,under:true,soon:true,rushing:true}),Infinity)
  assert.deepEqual([9,3].map(built=>allowance({...usual,built,doors:true})),[2,7]);assert.equal(allowance({...usual,under:true,doors:true,pace:80}),Infinity);assert.equal(allowance({...usual,under:true,doors:true}),16) // B1737
  // B1879: high up and fast none is built in one frame, not even the one below.
  assert.equal(allowance({...usual,under:true,soon:true,built:1,air:true}),8);assert.equal(allowance({...usual,under:true,air:true}),4);assert.equal(allowance({...usual,rushing:true,air:true}),250)
})

test('two clocks a few minutes apart do not ask the calendar for each other every frame',()=>{
  const Real=Intl.DateTimeFormat;let made=0
  Intl.DateTimeFormat=function(...a){made++;return new Real(...a)}
  try{
    const xmas=Date.UTC(2026,11,24,12),summer=Date.UTC(2026,6,1,12)
    for(let i=0;i<50;i++){assert.equal(open(xmas+i),true);assert.equal(open(summer+i),false)}
    assert.equal(made,2)
    assert.equal(open(Date.UTC(2026,10,19,12)),false);assert.equal(open(Date.UTC(2026,10,20,12)),true);assert.equal(open(summer),false)
  }finally{Intl.DateTimeFormat=Real}
})

test('B1837 near the player the ground is asked at every move, far off only after a step, and never kept past a change of it',()=>{
  assert.equal(slackAt(0),0);assert.equal(slackAt(40),0)
  assert.ok(slackAt(41)>0&&slackAt(41)<.25);assert.ok(slackAt(80)<slackAt(100));assert.equal(slackAt(1000),1.2)
  let asked=0
  const h=standing((x,z)=>{asked++;return x*.05})
  let y=h(1,0,0,0,0,1)
  assert.equal(asked,1)
  y=h(1,.5,0,y,0,1);assert.equal(y,0);assert.equal(asked,1,'half a metre on: the same answer')
  y=h(1,1.1,0,y,0,1);assert.equal(asked,2);assert.ok(Math.abs(y-.055)<1e-9)
  h(1,1.2,0,y,0,0);assert.equal(asked,3,'near again: asked')
  h(2,1.2,0,y,0,1);assert.equal(asked,4,'the ground has changed')
  h(2,1.2,0,9,0,1);assert.equal(asked,5,'it comes from another height')
  let lay=0
  const l=lying(()=>({pitch:lay++,roll:0})),at=()=>0
  l(1,'Car',0,0,0,0,at,1);assert.equal(l(1,'Car',.5,0,.05,0,at,1).pitch,0)
  assert.equal(l(1,'Car',.5,0,.5,0,at,1).pitch,1,'it has turned');assert.equal(l(1,'Car',.6,0,.5,0,at,0).pitch,2)
})
