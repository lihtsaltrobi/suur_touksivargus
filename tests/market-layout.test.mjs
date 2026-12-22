// B1688: the huts of the Christmas market stand clear of each other and of everybody's ways over Raekoja plats.
import test from 'node:test'
import assert from 'node:assert/strict'
import {huts,stage,train,carousel,poles,tables,strings,square,local,taken} from '../public/market-layout.js'
import {solids,crowd} from '../public/market.js'
import {nearest,looking,shops,show,stalls,goods,reach} from '../public/market-rules.js'
import {loop as run,rounds} from '../public/xmas-panic-rules.js'
import {WALL} from '../public/jostle-rules.js'
import {groups,memberAt,cycle} from '../public/tourists-rules.js'
import {banks} from '../public/bank-rules.js'
import {places as starts} from '../public/start-rules.js'
import {eventIn,fixed,fixedIn,cellOf,period} from '../public/street-events-rules.js'

const all=solids((x,z,w,d,h,a)=>({x,z,w,d,h,a}),()=>0)
// Metres from the outside of a solid, below 0 inside.
const gap=(r,x,z)=>{const dx=x-r.x,dz=z-r.z,u=Math.abs(dx*Math.cos(r.a)-dz*Math.sin(r.a))-r.w/2,v=Math.abs(dx*Math.sin(r.a)+dz*Math.cos(r.a))-r.d/2;return Math.max(u,v)<0?Math.max(u,v):Math.hypot(Math.max(u,0),Math.max(v,0))}
const clear=(x,z)=>Math.min(...all.map(r=>gap(r,x,z)))
const rim=r=>{const out=[];for(let i=-8;i<=8;i++)for(const s of [-1,1])out.push(local(r,r.w/2*i/8,s*r.d/2),local(r,s*r.w/2,r.d/2*i/8));return out}

test('20 to 28 huts, in walkways wide enough for two',()=>{
  assert.ok(huts.length>=20&&huts.length<=28)
  const big=[...huts,stage,{x:square.x,z:square.z,a:0,w:2.5,d:2.5}]
  for(let i=0;i<big.length;i++)for(let j=i+1;j<big.length;j++)assert.ok(Math.min(...rim(big[i]).map(q=>gap(big[j],q.x,q.z)))>1.7,i+' and '+j)
  for(const h of [...huts,stage])assert.ok(Math.min(...rim(h).map(q=>Math.hypot(q.x-carousel.x,q.z-carousel.z)))>carousel.fence+1.2)
})
test('the footpaths over the square, the start, the cash machine and the doors stay free',()=>{
  // The ways of the map (OpenStreetMap) that cross the square; walkers keep within a metre of them.
  for(const l of [[[624.3,85.6],[592.6,149.4]],[[624.3,85.6],[656.3,155.4]],[[580.4,117.3],[601,133.8],[610.7,140.3],[628.9,145.7],[656.3,155.4]],[[650.9,80.8],[624.3,85.6],[603.9,89.2],[580.4,92.4]]])
    for(let i=1;i<l.length;i++)for(let k=0;k<=1;k+=.01)assert.ok(clear(l[i-1][0]+(l[i][0]-l[i-1][0])*k,l[i-1][1]+(l[i][1]-l[i-1][1])*k)>1.2)
  const start=starts.find(s=>s.id==='vanalinn'),bank=banks.find(b=>b.id==='toomas')
  assert.ok(clear(start.x,start.z)>2);assert.ok(clear(bank.x,bank.z+1.2)>.6)
  for(const [x,z] of [[660.1,135.4],[583.9,138.1],[662.8,118.2],[629.7,147.6],[658.6,149.8]])assert.ok(clear(x,z)>5)
})
test('tourists, panicking shoppers and those at the counters stand in nothing',()=>{
  for(let t=0;t<cycle;t+=2)groups.forEach((g,i)=>{for(let k=0;k<g.size;k++){const m=memberAt(i,k,t);assert.ok(clear(m.x,m.z)>.25,'tourist at '+t)}})
  for(const k of [0,1])for(let t=0;t<30;t+=.1){const q=run(square,k,t);assert.ok(clear(q.x,q.z)>.25,'runner '+k)}
  const people=crowd()
  assert.ok(people.length>40)
  for(const q of people){assert.ok(clear(q.x,q.z)>.2);assert.ok(!taken(q.x,q.z,.2));assert.ok(Math.hypot(q.x-square.x,q.z-square.z)>rounds.from+rounds.apart+.5)}
})
test('a customer can stand before every counter, and each hut answers there',()=>{
  const people=crowd()
  assert.equal(shops.length+show.length,huts.length)
  assert.deepEqual(stalls.map(s=>s.i),goods.map((_,i)=>i))
  for(const s of shops){assert.equal(nearest(s.front),s);assert.ok(people.every(q=>Math.hypot(q.x-s.front.x,q.z-s.front.z)>.6),'free to stand at '+s.k)}
  for(const s of show)assert.equal(looking(s.front),s)
  for(const s of [...shops,...show])assert.ok(clear(s.front.x,s.front.z)>.2&&reach>1,'hut '+s.k)
})
test('the garlands hang from poles that are there and pass over neither stage nor carousel',()=>{
  for(const [a,b] of strings){
    const p=poles[a],q=b==='T'?[square.x,square.z]:poles[b];assert.ok(p&&q)
    for(let k=0;k<=1;k+=.02){const x=p[0]+(q[0]-p[0])*k,z=p[1]+(q[1]-p[1])*k;assert.ok(Math.hypot(x-carousel.x,z-carousel.z)>3.2&&gap(stage,x,z)>.5,a+'-'+b)}
  }
})
test('no film crew or band is put down among the huts while the market is open',()=>{
  const at=fixed.find(q=>q.name==='Raekoja plats'),i=cellOf(at.x),j=cellOf(at.z),spots=fixedIn(i,j).filter(q=>q===at)
  let winter=0,summer=0
  for(let k=0;k<4000;k++){
    if(eventIn(i,j,Math.floor(Date.parse('2026-12-01T00:00Z')/1000/period)+k,spots))winter++
    if(eventIn(i,j,Math.floor(Date.parse('2026-06-01T00:00Z')/1000/period)+k,spots))summer++
  }
  assert.equal(winter,0);assert.ok(summer>0)
})
test('no pocket between the shoppers, the counters and the tables can hold a player',()=>{
  // Every free spot on the square (a player keeps .6 m from people, .32 m from walls) is reached from its edge.
  const step=.1,x0=586,z0=86,W=700,H=600,g=new Uint8Array(W*H),people=crowd()
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=x0+i*step,z=z0+j*step
    if(all.some(r=>Math.abs(r.x-x)<6&&Math.abs(r.z-z)<6&&gap(r,x,z)<WALL)||people.some(q=>Math.abs(q.x-x)<.6&&Math.hypot(q.x-x,q.z-z)<.6))g[j*W+i]=1
  }
  const fill=k=>{let n=0;const todo=[k];g[k]=1;while(todo.length){const c=todo.pop(),i=c%W;n++;for(const m of [i?c-1:-1,i<W-1?c+1:-1,c-W,c+W])if(m>=0&&m<W*H&&!g[m]){g[m]=1;todo.push(m)}}return n}
  assert.ok(fill(0)>W*H/2)
  for(let k=0;k<g.length;k++)if(!g[k])assert.ok(fill(k)<=3,'a pocket at '+(x0+k%W*step).toFixed(1)+','+(z0+Math.floor(k/W)*step).toFixed(1))
})
