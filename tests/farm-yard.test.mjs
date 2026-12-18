// B1609: Lapitalu's farmyard: the mapped cowshed north of the plots gets the farm building type, the houses round the
// farm keep theirs, and the dwelling, the ait and the fence keep off the plots, the glasshouse, the animals, the
// machines, the mapped ways and each other.
import test from 'node:test'
import assert from 'node:assert/strict'
import {farmBuilding,restyle,restyled,gap,houses,stepsBox,keepOut,runs,posts,fence,edgeLength,ways,wayGap,solids,clear,
  dwelling,ait,middle} from '../public/farm-yard-rules.js'
import {TYPES,invalid,STRIP} from '../public/housing-rules.js'
import {barn} from '../public/farm-animals-rules.js'

const world=line=>line.map(([x,z])=>[middle.x+x,middle.z+z])
// The comb of long wings north of the plots, as Maa-amet's LoD2 model (server/land.mjs) and belt.bin hold it.
const comb={h:9.28,eaves:3.99,line:world([[-40.6,-138.1],[-34.1,-140.1],[29.8,-159.6],[35.4,-141.6],[-29.6,-121.7],[-26.3,-111],[38.5,-130.8],[42.7,-117.1],
  [-18.5,-98.4],[-11.6,-75.7],[50.4,-94.6],[58,-69.7],[-4.6,-50.5],[-1.9,-42],[-8.5,-40],[-11.3,-49],[-23,-45.4],[-24.9,-51.6],[-40.2,-47],[-42.4,-54.3],
  [-28.3,-58.6],[-35.1,-80.7],[-39.9,-79.2],[-44.7,-95.1],[-47,-102.6],[-41.1,-104.5],[-43.7,-112.9],[-40.1,-114],[-41.4,-118.3],[-35.1,-120.3],[-40.6,-138.1]])}
const beltComb={h:10,line:world([[35.2,-141.5],[-30.1,-121.7],[-26.5,-110.6],[38.2,-130.4],[42.3,-117.1],[-19,-98.5],[-11.8,-75.2],[50,-94.9],[57.7,-70.5],
  [-5.3,-50.7],[-2.3,-43],[-8.6,-40.7],[-11.5,-49.5],[-22.9,-46.1],[-24.6,-51.6],[-40,-47],[-42.3,-54.7],[-28.1,-58.2],[-35.3,-81.6],[-39.8,-80.4],[-46.9,-102.6],
  [-40.7,-104.9],[-43.6,-112.6],[-40.2,-113.8],[-41.4,-118.2],[-34.6,-120.6],[-40.5,-138.3],[-34.9,-139.5],[29.8,-159.2],[35.2,-141.5]])}
// The nearest dwelling (east, across the yard) and the hall 60 m west: not the farm's.
const neighbour={h:6.4,line:world([[50.8,16.5],[74.2,17.3],[73.7,24],[68,24.1],[68.1,27.4],[50.4,26.5],[50.8,16.5]])}
const hall={h:7,line:world([[-51.1,-30.1],[-77.8,-20.9],[-89.7,-58.6],[-63,-66.7],[-51.1,-30.1]])}

test('B1609 the cowshed north of the plots gets the farm look, the houses round the farm keep theirs',()=>{
  assert.ok(farmBuilding(comb)&&farmBuilding(beltComb))
  assert.ok(!farmBuilding(neighbour)&&!farmBuilding(hall))
  const c=restyle(comb)
  assert.equal(c.style,'farmbuilding');assert.equal(c.eaves,3.99);assert.equal(c.h,9.28);assert.equal(c.line,comb.line)
  // Without a measured roof: one storey to 4 m eaves, the top at most 6 m over them, never the 10 m block.
  const b=restyle(beltComb)
  assert.equal(b.eaves,4);assert.ok(b.h<=10&&b.h<=b.eaves+6)
  // The tile's list: only the farm's building is changed, the rest are the same objects.
  const out=restyled([neighbour,comb,hall])
  assert.equal(out[0],neighbour);assert.equal(out[2],hall);assert.equal(out[1].style,'farmbuilding')
  assert.equal(comb.style,undefined) // the tile's own data is left alone
  assert.ok(gap(comb.line,middle.x,middle.z)>35)
})
test('B1609 the farm building type: a valid low one-storey type with its own wall strip',()=>{
  const t=TYPES.farmbuilding
  assert.equal(invalid(t),'')
  assert.equal(t.wall,STRIP.barn);assert.ok(t.low&&t.roof!=='flat'&&t.corners>=32)
  assert.ok(Math.round(restyle(comb).eaves/t.storey)===1)
})

const overlap=(a,b,m=0)=>a.x0<b.x1+m&&a.x1>b.x0-m&&a.z0<b.z1+m&&a.z1>b.z0-m
const things=[...houses,{name:'steps',...stepsBox}]
test('B1609 the dwelling and the ait keep off the plots, the animals, the machines and each other',()=>{
  for(const h of things)for(const k of keepOut())assert.ok(!overlap(h,k,1),h.name+' on '+k.what)
  assert.ok(!overlap(houses[0],houses[1],2))
  assert.ok(!overlap(houses[0],barn,5)&&!overlap(houses[1],barn,5))
  // A real house: the dwelling 7 × 10 m, the veranda on its yard side, the ait smaller.
  assert.equal(dwelling.x1-dwelling.x0,7);assert.equal(dwelling.veranda.x0,dwelling.x1)
  assert.ok((ait.x1-ait.x0)*(ait.z1-ait.z0)<(dwelling.x1-dwelling.x0)*(dwelling.z1-dwelling.z0)/2)
  // Off the mapped ways, and off the cowshed.
  for(const h of things)for(const [x,z] of [[h.x0,h.z0],[h.x1,h.z0],[h.x0,h.z1],[h.x1,h.z1]]){
    for(const [name,[half,line]] of Object.entries(ways))assert.ok(wayGap(line,x,z)>half+3,h.name+' by '+name)
    assert.ok(gap(comb.line,middle.x+x,middle.z+z)>10)
  }
  // Their collisions are their plans; trees stay off them.
  const s=solids(),c=clear()
  assert.equal(s.length,2)
  for(const line of s)for(const [x,z] of line)assert.ok(Math.hypot(x-c[0],z-c[1])<c[2]-.5)
})
// Points every 0.5 m along a run.
const along=([ax,az,bx,bz])=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.5);return Array.from({length:n+1},(_,i)=>[ax+(bx-ax)*i/n,az+(bz-az)*i/n])}
const inBox=([x,z],b,m)=>x>b.x0-m&&x<b.x1+m&&z>b.z0-m&&z<b.z1+m
test('B1609 the fence goes round the yard, off everything, with gates to the track and the road',()=>{
  const r=runs(),pts=r.flatMap(along)
  for(const q of pts){
    for(const k of keepOut())assert.ok(!inBox(q,k,.5),'fence through '+k.what+' at '+q)
    for(const h of things)assert.ok(!inBox(q,h,1),'fence through '+h.name)
    for(const [name,[half,line]] of Object.entries(ways))assert.ok(wayGap(line,...q)>half+1,'fence on '+name+' at '+q)
    assert.ok(gap(comb.line,middle.x+q[0],middle.z+q[1])>10)
  }
  // Everything of the farm is inside it.
  const c=fence.corners,within=([x,z])=>{let o=false;for(let i=0,j=c.length-1;i<c.length;j=i++){const [a,b]=c[i],[u,v]=c[j];if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))o=!o}return o}
  for(const k of keepOut())for(const q of [[k.x0,k.z0],[k.x1,k.z0],[k.x0,k.z1],[k.x1,k.z1]])assert.ok(within(q),k.what+' outside the fence')
  for(const h of things)assert.ok(within([h.x0,h.z0])&&within([h.x1,h.z1]),h.name+' outside the fence')
  // The gates: on their edges, at least 4 m wide, one wide enough for the tractor and a trailer.
  for(const g of fence.gates)assert.ok(g.from>=0&&g.to<=edgeLength(g.edge)&&g.to-g.from>=4,g.name)
  assert.ok(fence.gates.some(g=>g.to-g.from>=12))
  assert.ok(fence.gates.some(g=>g.edge===0)&&fence.gates.some(g=>g.edge===3))
  // The runs leave the gates open, and posts stand at most 3 m apart.
  const total=fence.corners.reduce((s,_,k)=>s+edgeLength(k),0),open=fence.gates.reduce((s,g)=>s+g.to-g.from,0)
  assert.ok(Math.abs(r.reduce((s,[a,b,c,d])=>s+Math.hypot(c-a,d-b),0)-(total-open))<.01)
  for(const run of r){const p=posts(run);for(let i=1;i<p.length;i++)assert.ok(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])<=3)}
})
test('B1609 the yard is the same in every game',()=>{
  assert.deepEqual(runs(),runs());assert.deepEqual(solids(),solids());assert.deepEqual(restyle(comb),restyle(comb))
})
