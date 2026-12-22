import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,onYard,subtract,triangles,rectangles,linked,away,DRIVE} from '../public/fuel-yard-rules.js'
import {site,layout} from '../public/fuel-rules.js'
import {carriageway} from '../public/roadway.js'
import {field} from '../public/kerb-rules.js'

const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2)
const inConvex=(q,x,z)=>{let s=0;for(let i=0,j=q.length-1;i<q.length;j=i++){const d=(q[i][0]-q[j][0])*(z-q[j][1])-(q[i][1]-q[j][1])*(x-q[j][0]);if(Math.abs(d)<1e-9)continue;if(!s)s=Math.sign(d);else if(d*s<0)return false}return true}
const paved=(y,x,z)=>y.rings.filter(r=>inConvex(r,x,z)).length
// A station at the middle with its shop at z<0 and a street 30 m south (z=30).
const street={line:[[-80,30],[0,30],[80,30]],width:7,name:'Tee'},row=[0,0,0,2]
const square=(x,z,r)=>({line:[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],h:8})

test('a station on grass gets a yard round its pumps and shop and a way in and out',()=>{
  const y=plan(row,{ways:[street]}),{pumps,shop}=layout(...row)
  for(const q of [...pumps,shop])assert.ok(onYard([y],q.x,q.z)&&paved(y,q.x+.13,q.z+.17)===1)
  assert.ok(!onYard([y],0,26)&&!onYard([y],60,0))
  assert.equal(y.joined,'drive');assert.equal(y.drives.length,2)
  for(const d of y.drives){
    assert.ok(d.yard&&d.width<5&&carriageway(d),'a street to drive on that the traffic leaves alone')
    assert.ok(Math.abs(d.line[0][1]-30)<1e-6&&onYard([y],...d.line[1]))
  }
  assert.ok(Math.abs(y.drives[0].line[0][0]-y.drives[1].line[0][0])>=DRIVE.apart[0])
  // The pavement's kerb comes down where the drive crosses it and stands beside it.
  const raise=field({ways:[street,...y.drives],edges:()=>31}),x=(y.drives[0].line[0][0]+y.drives[0].line[1][0]*0)
  assert.equal(raise(x,26.3),0);assert.ok(raise(x+12,26.3)>.05||raise(x-12,26.3)>.05)
})
test('nothing is paved twice: not a car park, not another yard, not the yard itself',()=>{
  const lot=[[-30,-3],[2,-3],[2,40],[-30,40],[-30,-3]],y=plan(row,{ways:[street],lots:[lot]})
  let seen=0
  for(let x=-30.03;x<30;x+=.7)for(let z=-30.03;z<30;z+=.7){const n=paved(y,x,z);assert.ok(n<2);if(x<1.9&&x>-29.9&&z>-2.9)assert.equal(n,0);seen+=n}
  assert.ok(seen>100)
  const next=plan([12,0,0,2],{ways:[street],laid:y.rings})
  for(const r of next.rings){const c=[0,1].map(k=>r.reduce((s,p)=>s+p[k],0)/r.length);assert.equal(paved(y,...c),0)}
})
test('a mapped lane that leads to a street is joined; one that leads nowhere is not enough',()=>{
  const lane={line:[[8,30],[8,2]],width:4,name:''},on={...street,line:[[-80,30],[8,30],[80,30]]}
  const y=plan(row,{ways:[on,lane]});assert.equal(y.joined,'lane');assert.equal(y.drives.length,0)
  assert.equal(plan(row,{ways:[on,{...lane,line:[[8,20],[8,2]]}]}).joined,'drive')
  assert.equal(plan(row,{ways:[on,{...lane,surface:'gravel'}]}).joined,'drive')
  assert.deepEqual([...linked([on,lane,{line:[[0,0],[0,9]],width:4}])],[on,lane])
})
test('a drive crosses no house, water, track or other carriageway, and is left out when it would',()=>{
  const wall={line:[[-70,18],[70,18],[70,20],[-70,20]],h:8}
  for(const about of [{blocks:[wall]},{rails:[[[-80,19],[80,19]]]},{wet:(x,z)=>z>17&&z<21}]){
    const y=plan(row,{ways:[street],...about});assert.equal(y.drives.length,0);assert.equal(y.joined,'')
  }
  // A house in the way of the shortest: the drive goes beside it.
  const y=plan(row,{ways:[street],blocks:[square(0,20,5)]})
  assert.ok(y.drives.length)
  for(const {line:[p,q]} of y.drives)for(let f=0;f<=1;f+=.02){const x=p[0]+(q[0]-p[0])*f,z=p[1]+(q[1]-p[1])*f;assert.ok(!(Math.abs(x)<5+2.4&&Math.abs(z-20)<5))}
  // Of a divided street only the near carriageway: the drive never crosses the median.
  const near={...street,oneway:true},far={line:[[80,42],[-80,42]],width:7,oneway:true}
  for(const d of plan(row,{ways:[far,near]}).drives)assert.ok(Math.abs(d.line[0][1]-30)<1e-6)
})
test('the yard keeps off houses, water, tracks and a verge from the street, and has a kerb where it is open ground',()=>{
  const near={line:[[-80,14],[80,14]],width:7},y=plan(row,{ways:[near],blocks:[square(12,-8,3)],wet:(x)=>x<-9})
  assert.ok(!onYard([y],12,-8)&&!onYard([y],-9.6,0)&&!onYard([y],7.5,9.5)&&onYard([y],0,5))
  assert.ok(y.kerbs.length>3)
  for(const [p,q] of y.kerbs){const m=[(p[0]+q[0])/2,(p[1]+q[1])/2];assert.ok(away(near.line,...m)>3.5&&!y.drives.some(d=>away(d.line,...m)<2.4))}
})
test('the shop does not step aside for the station\'s own drive',()=>{
  const over={line:[[0,-30],[0,30]],width:4.9}
  assert.notDeepEqual(site(row,[over]),row);assert.equal(site(row,[{...over,yard:true}]),row)
})
test('cutting and tiling keep the area',()=>{
  const sq=[[0,0],[4,0],[4,4],[0,4]],parts=subtract(sq,[[1,1],[9,1],[9,2],[1,2]])
  assert.ok(Math.abs(parts.reduce((s,p)=>s+area(p),0)-13)<1e-9)
  assert.deepEqual(subtract(sq,[[5,5],[6,5],[6,6]]),[sq]);assert.equal(subtract(sq,[[-1,-1],[5,-1],[5,5],[-1,5]]).length,0)
  assert.deepEqual(subtract(sq,[[1,1],[1,1],[1,1],[1,1]]),[sq])
  const L=[[0,0],[6,0],[6,2],[2,2],[2,6],[0,6]]
  for(const ring of [L,[...L].reverse(),[...L,L[0]]])assert.ok(Math.abs(triangles(ring).reduce((s,p)=>s+area(p),0)-20)<1e-9)
  assert.deepEqual(rectangles([1,1,0,1,1,1],3,2),[[0,0,2,2],[2,1,3,2]])
})
test('the server sends a yard with every tile it touches, the same plan each time, and its drives among the streets',async()=>{
  const {data,fuelYard}=await import('../server/geo.mjs')
  let seams=0
  for(const n of [23,34,173]){
    const y=await fuelYard(n),at=v=>Math.round(v/300),[x0,x1,z0,z1]=y.box
    const tiles=[...new Set([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>at(x)+','+at(z)))]
    if(tiles.length>1)seams++
    assert.ok(y.drives.length)
    for(const k of tiles){
      const mine=(await data('tile',...k.split(',').map(Number))).yards.find(q=>q.x===y.x&&q.z===y.z)
      assert.deepEqual(mine.zone,y.zone);assert.deepEqual(mine.rings,y.rings)
    }
    for(const d of y.drives)for(const [x,z] of d.line)assert.ok((await data('tile',at(x),at(z))).ways.some(w=>w.yard&&String(w.line)===String(d.line)))
  }
  assert.ok(seams)
})
