// B1613: Eesti Rahva Muuseum stands on its OSM outline at Raadi, with a foyer and four exhibition halls one walks
// into (erm-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {outline,courtyards,canopyLine,ring,yards,canopy,open,stores,east,world,local,frame,roofAt,ceilingAt,roof,sides,isFront,
  doors,walls,thick,aisle,partitions,partitionWalls,halls,panels,pieces,kinds,footprint,foyer,zone,doorAt,floorAt,depthAt,
  runway,threshold,replaced,serves,ground,onRunway,gap,owner,clears} from '../public/erm-rules.js'
import {within} from '../public/busstation-rules.js'
import {inside} from '../public/shapes.js'
import {data} from '../server/geo.mjs'

const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
const overlap=(a,b,m=0)=>a.u0<b.u1+m&&b.u0<a.u1+m&&a.v0<b.v1+m&&b.v0<a.v1+m
// The tiles around the museum and its runway, once.
let around
async function tiles(){
  if(around)return around
  around=[]
  for(let i=395;i<=401;i++)for(let j=374;j<=378;j++){const t=await data('tile',i,j);if(t)around.push({i,j,t})}
  return around
}
const ways=async()=>{const seen=new Set(),out=[];for(const {t} of await tiles())for(const w of t.ways){const k=JSON.stringify(w.line);if(!seen.has(k)){seen.add(k);out.push(w)}}return out}
// Where two segments cross (strictly), as the share along the first, or null.
function cross([a,b],[c,d],[e,f],[g,h]){
  const r=[c-a,d-b],s=[g-e,h-f],den=r[0]*s[1]-r[1]*s[0]
  if(Math.abs(den)<1e-9)return null
  const k=((e-a)*s[1]-(f-b)*s[0])/den,l=((e-a)*r[1]-(f-b)*r[0])/den
  return k>0&&k<1&&l>0&&l<1?k:null
}

test('B1613: the museum is the OSM relation at Muuseumi tee 2: a long wedge, two courtyards, the canopy to the west',async()=>{
  // Closed rings; the courtyards inside the outline, the canopy against its glass end.
  for(const r of [outline,canopyLine,...courtyards])assert.deepEqual(r[0],r.at(-1))
  for(const y of yards)for(const [u,v] of y.slice(0,-1))assert.ok(within(ring,u,v))
  // About 356 m from the canopy's edge to the runway end, 73 m across, as the real house.
  const us=[...ring,...canopy].map(p=>p[0]),vs=ring.map(p=>p[1])
  const long=Math.max(...us)-Math.min(...us),wide=Math.max(...vs)-Math.min(...vs)
  assert.ok(long>350&&long<362,'long '+long);assert.ok(wide>72&&wide<75,'wide '+wide)
  // The north wall runs straight along u from the frame's origin.
  assert.ok(Math.abs(local(...world(10,-4))[0]-10)<1e-9&&Math.abs(local(...world(10,-4))[1]+4)<1e-9)
  assert.deepEqual(local(...outline[10]).map(Math.round),[0,0])
  // The places of the map at this address stand inside it; the address point too.
  const placed=(await tiles()).flatMap(({t})=>t.places)
  const erm=placed.find(q=>q.name==='Eesti Rahva Muuseum'),theatre=placed.find(q=>q.name==='ERMi teater')
  assert.ok(erm&&theatre)
  assert.ok(serves(erm)&&serves(theatre))
  assert.ok(!placed.filter(q=>!/Muuseumi tee 2$/.test(q.address||'')).some(serves),'a place elsewhere is taken')
  assert.deepEqual(owner,[118800,113100])
  // The roof rises from the runway end to the glass end, 15 m at the canopy's edge.
  assert.equal(roofAt(roof.west),15);assert.equal(roofAt(roof.east),3.5)
  for(let u=-110;u<246;u+=5)assert.ok(roofAt(u)>roofAt(u+5))
  assert.ok(roofAt(-70)>13&&roofAt(east)>6)
  // The glass end is the walls under the canopy.
  const front=walls().filter(w=>w.front)
  assert.ok(front.length>=5&&front.every(w=>Math.max(w.a[0],w.b[0])<-69))
})
test('B1613: it was missing from the archives; generic blocks on it give way, the neighbours stay',async()=>{
  // tools/extract-cities.py reads closed ways only, and the museum is a multipolygon relation: no block of the
  // archives (or of the live map, which asks for ways) falls on it.
  for(const {t} of await tiles())for(const b of t.blocks||[]){
    const xs=b.line.map(p=>p[0]),zs=b.line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
    assert.ok(!within(outline,x,z),'a block on the museum')
    // Viinaköök (Muuseumi tee 2/1) and the rest stand.
    assert.ok(!replaced(b.line),'block at '+b.line[0])
  }
  // A LoD2 box or a stand-in on it gives way; one beside it does not.
  const [mx,mz]=world(60,36),[cx,cz]=world(-95,40)
  assert.ok(replaced(box(mx,mz,30))&&replaced(box(cx,cz,4)))
  assert.ok(!replaced(box(...world(60,-20),5))&&!replaced(box(...world(300,36),5))&&!replaced(box(0,0,5)))
})
test('B1613: doors in the walls where the paths come in, the walls whole elsewhere',async()=>{
  const W=walls()
  for(const d of doors){
    // On the outline, the normal out of it; a metre in is the museum, a metre out is not.
    assert.ok(gap(ring,d.u,d.v)<.05,d.id)
    assert.ok(within(ring,d.u-d.n[0],d.v-d.n[1])&&!within(ring,d.u+d.n[0],d.v+d.n[1]),d.id)
    assert.equal(zone(d.u-d.n[0]*1.5,d.v-d.n[1]*1.5),'room',d.id)
    // The opening is open: no wall piece over its middle.
    for(const k of [-.4,0,.4]){
      const pu=d.u+d.t[0]*k*d.w,pv=d.v+d.t[1]*k*d.w
      assert.ok(!W.some(w=>segGap(w,pu,pv)<.05),d.id+' blocked')
    }
    // Beside it is wall.
    const pu=d.u+d.t[0]*(d.w/2+.3),pv=d.v+d.t[1]*(d.w/2+.3)
    assert.ok(W.some(w=>segGap(w,pu,pv)<.05),d.id+' has no wall beside')
  }
  assert.equal(doors.filter(d=>d.id.startsWith('front')).length,2)
  // Every point of the walk-in part's outline is wall or door (the cut at `east` is the stores' block).
  for(let i=1;i<open.length;i++){
    const a=open[i-1],b=open[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(Math.abs(a[0]-east)<1e-6&&Math.abs(b[0]-east)<1e-6)continue
    for(let s=.05;s<l;s+=.5){
      const u=a[0]+(b[0]-a[0])*s/l,v=a[1]+(b[1]-a[1])*s/l
      const door=doors.some(d=>Math.abs((u-d.u)*d.t[0]+(v-d.v)*d.t[1])<d.w/2&&Math.abs((u-d.u)*d.n[0]+(v-d.v)*d.n[1])<.5)
      assert.equal(W.some(w=>segGap(w,u,v)<.02),!door,u.toFixed(1)+','+v.toFixed(1))
    }
  }
  // The mapped paths that run into the house cross its walls in a door.
  for(const w of await ways()){
    const l=w.line.map(p=>local(...p))
    if(!l.some(([u,v])=>within(ring,u,v)&&gap(ring,u,v)>2))continue
    for(let k=1;k<l.length;k++)for(let i=1;i<ring.length;i++){
      const f=cross(l[k-1],l[k],ring[i-1],ring[i])
      if(f===null)continue
      const u=l[k-1][0]+(l[k][0]-l[k-1][0])*f,v=l[k-1][1]+(l[k][1]-l[k-1][1])*f
      assert.ok(u<east,'a path into the stores at '+u.toFixed(0))
      assert.ok(doors.some(d=>Math.hypot(u-d.u,v-d.v)<d.w/2+1),'a path through the wall at '+u.toFixed(1)+','+v.toFixed(1))
    }
  }
})
function segGap(w,u,v){
  const [a,b]=w.a,[c,d]=w.b,du=c-a,dv=d-b,f=Math.max(0,Math.min(1,((u-a)*du+(v-b)*dv)/(du*du+dv*dv||1)))
  return Math.hypot(a+f*du-u,b+f*dv-v)
}
test('B1613: the halls: partitions open on the aisle, the exhibition inside them and apart, nothing in the way',async()=>{
  assert.equal(halls.length,4)
  for(const [k,h] of halls.entries()){
    assert.ok(h.u1-h.u0>30&&h.v1-h.v0>65,h.id)
    assert.ok(ceilingAt(h.u1)>5.5,h.id+' too low')
    assert.ok(k===0||Math.abs(h.u0-halls[k-1].u1-thick)<1e-9)
  }
  for(const p of partitionWalls()){
    const [n,s]=sides(p.u)
    assert.ok(p.v-p.d/2>=n-1e-9&&p.v+p.d/2<=s+1e-9)
    assert.ok(p.v+p.d/2<=aisle.v0+1e-9||p.v-p.d/2>=aisle.v1-1e-9,'a partition across the aisle')
  }
  const fp=pieces.map(footprint),rooms=[...halls,{id:'foyer',u0:foyer.u0,u1:foyer.u1}]
  const paths=(await ways()).map(w=>({w,l:w.line.map(p=>local(...p))})).filter(({l})=>l.some(([u,v])=>within(ring,u,v)&&gap(ring,u,v)>2))
  assert.ok(paths.length>=2)
  for(const [k,q] of pieces.entries()){
    const f=fp[k],r=rooms.find(h=>h.id===q.hall)
    assert.ok(kinds.includes(q.kind),q.kind)
    assert.ok(r,q.hall)
    // In its room, a metre clear of the walls and partitions, the courtyards and the outline.
    assert.ok(f.u0>=r.u0+.8&&f.u1<=r.u1-.8,q.kind+' at '+q.u+' too near a partition')
    for(const [u,v] of [[f.u0,f.v0],[f.u1,f.v0],[f.u0,f.v1],[f.u1,f.v1]]){
      assert.equal(zone(u,v),'room',q.kind+' at '+q.u+','+q.v)
      assert.ok(gap(ring,u,v)>1&&yards.every(y=>gap(y,u,v)>1),q.kind+' at '+q.u+','+q.v+' by a wall')
    }
    // Off the aisle, off the way in from each door and off the mapped paths through the house.
    assert.ok(!overlap(f,{u0:-200,u1:400,v0:aisle.v0,v1:aisle.v1}),q.kind+' in the aisle')
    for(const d of doors)assert.ok(Math.hypot(Math.max(f.u0-d.u,0,d.u-f.u1),Math.max(f.v0-d.v,0,d.v-f.v1))>4,q.kind+' at the door '+d.id)
    for(const {w,l} of paths)for(const [u,v] of l)assert.ok(Math.hypot(Math.max(f.u0-u,0,u-f.u1),Math.max(f.v0-v,0,v-f.v1))>w.width/2+.5,q.kind+' on a path')
    for(const [j,g] of fp.entries())if(j>k)assert.ok(!overlap(f,g,.8),q.kind+' at '+q.u+','+q.v+' meets '+pieces[j].kind)
  }
  // Each hall has its four panels, cases and a big piece; the foyer its desk, café and benches.
  for(const h of halls){
    const mine=pieces.filter(q=>q.hall===h.id)
    assert.equal(mine.filter(q=>q.kind==='panel').length,4,h.id)
    assert.ok(mine.filter(q=>q.kind==='case').length>=6&&mine.some(q=>q.kind==='model'),h.id)
  }
  for(const kind of ['desk','cafe','table','bench'])assert.ok(pieces.some(q=>q.hall==='foyer'&&q.kind===kind),kind)
  // Panels face the aisle (or, in the foyer, the glass end one comes in through).
  for(const q of pieces.filter(q=>q.kind==='panel')){
    if(q.hall==='foyer'){assert.deepEqual(q.face,[-1,0]);continue}
    assert.equal(Math.sign((aisle.v0+aisle.v1)/2-q.v),q.face[1])
  }
})
test('B1613: the exhibition texts: Estonian, short, every panel shown once, the toilet press conference as text only',()=>{
  const shown=pieces.filter(q=>q.kind==='panel').map(q=>q.text)
  assert.deepEqual([...shown].sort((a,b)=>a-b),panels.map((p,i)=>i))
  for(const p of panels){
    assert.ok(p.title.length<=40&&p.body.length<=120,p.id)
    assert.ok(/[a-zäöüõ]/i.test(p.body)&&!/\b(the|and|of)\b/i.test(p.body),p.id+' is not Estonian')
  }
  const toilet=panels.find(p=>p.id==='tualett')
  assert.equal(toilet.title,'Pressikonverents lennujaama tualetis')
  assert.match(toilet.body,/Lennart Meri/)
  // Its panel in the last hall, a small case with a microphone beside it.
  const at=pieces.find(q=>q.kind==='panel'&&panels[q.text]===toilet),box=pieces.find(q=>q.id==='tualett')
  assert.equal(at.hall,'vabadus');assert.equal(box.kind,'case')
  assert.ok(box.items.includes('mikrofon')&&box.w<=1.2)
  assert.ok(Math.hypot(box.u-at.u,box.v-at.v)<6)
  // No statue, figure, bust or face of anyone: only these kinds, the dress forms headless.
  assert.ok(!pieces.some(q=>/figure|statue|bust|kuju|person|face|nägu/i.test(q.kind+' '+(q.model||'')+' '+(q.items||[]).join(' '))))
})
test('B1613: walking in: the room, the door strips, the floor easing from the ground up to it',()=>{
  assert.equal(zone(-50,30),'room');assert.equal(zone(100,20),'room');assert.equal(zone(-10,38),'room')
  assert.equal(zone(-20,20),'') // a courtyard
  assert.equal(zone(200,10),'') // the stores
  assert.equal(zone(-95,40),'') // under the canopy
  assert.equal(zone(60,-6),'')
  for(const d of doors){
    const at=k=>[d.u+d.n[0]*k,d.v+d.n[1]*k]
    assert.equal(zone(...at(.5)),'door',d.id)
    assert.equal(zone(...at(d.strip+.2)),'',d.id)
    assert.equal(zone(d.u+d.t[0]*(d.w/2+.3)+d.n[0]*.5,d.v+d.t[1]*(d.w/2+.3)+d.n[1]*.5),'',d.id+': beside the door is wall')
    const street=()=>60
    assert.equal(floorAt(...at(-.5),60.4,street),60.4)
    assert.ok(Math.abs(floorAt(...at(d.strip-.001),60.4,street)-60)<.01)
    const mid=floorAt(...at(d.strip/2),60.4,street);assert.ok(mid>60&&mid<60.4)
    assert.equal(depthAt(...at(-.5)),1)
    assert.ok(depthAt(...at(d.strip/2))>0&&depthAt(...at(d.strip/2))<1)
    assert.equal(doorAt(...at(.2)).d,d)
  }
  assert.equal(floorAt(-95,40,60.4,()=>60),undefined)
  // The trees and benches of the tiles keep off it, its canopy and the runway.
  for(const [u,v] of [[0,36],[-90,40],[200,10],[700,20],[1300,50]])assert.ok(ground(...world(u,v)),u+','+v)
  for(const [u,v] of [[60,-12],[300,36],[1500,40]])assert.ok(!ground(...world(u,v)),u+','+v)
  // And the circles the tiles keep clear (their trees, bushes, benches, lamps) cover all of it, the halls included.
  const kept=(u,v)=>{const [x,z]=world(u,v);return clears.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<r)}
  for(const r of [ring,canopy])for(let k=1;k<r.length;k++)for(let f=0;f<=1;f+=.1)assert.ok(kept(r[k-1][0]+(r[k][0]-r[k-1][0])*f,r[k-1][1]+(r[k][1]-r[k-1][1])*f),'edge '+k)
  for(let u=-110;u<246;u+=4)for(let v=0;v<74;v+=4)if(within(ring,u,v))assert.ok(kept(u,v),u+','+v)
  for(const r of runway)for(let u=r.u0;u<=r.u1;u+=4)for(const v of [r.v0,r.v1])assert.ok(kept(u,v),'runway '+u+','+v)
})
test('B1613: the runway runs on past Ermi street, off the streets, paths, car parks and houses',async()=>{
  const all=await ways(),blocks=(await tiles()).flatMap(({t})=>t.blocks||[])
  const lots=(await tiles()).flatMap(({i,j,t})=>(t.parking?.l||[]).map(l=>{const r=[];for(let k=0;k<l.length;k+=2)r.push([i*300+l[k]/10,j*300+l[k+1]/10]);return [...r,r[0]]}))
  for(const r of runway){
    assert.ok(r.u0>660&&r.u1-r.u0>300&&r.v1-r.v0>20)
    // Every point of it, every 2 m: off every way (half its width and half a metre), car park and house.
    for(let u=r.u0;u<=r.u1;u+=2)for(let v=r.v0;v<=r.v1;v+=2){
      const [x,z]=world(u,v)
      for(const w of all){
        const l=w.line.map(p=>local(...p))
        assert.ok(gapLine(l,u,v)>w.width/2+.5,'on '+(w.name||'a way')+' at '+u+','+v)
      }
      assert.ok(!lots.some(l=>within(l,x,z)),'on a car park at '+u+','+v)
      assert.ok(!blocks.some(b=>inside(b,x,z,.5)),'on a house at '+u+','+v)
    }
  }
  for(const [u0,u1,v] of threshold)assert.ok(runway.some(r=>u0>=r.u0&&u1<=r.u1&&v-.9>=r.v0&&v+.9<=r.v1))
  assert.ok(onRunway(...world(800,15))&&!onRunway(...world(800,34)))
  // Ermi street crosses between the car park on the runway and this piece.
  const ermi=all.find(w=>w.name==='Ermi'&&w.width>10)
  assert.ok(ermi&&ermi.line.map(p=>local(...p)).some(([u,v])=>u>640&&u<660&&v>0&&v<70))
})
function gapLine(l,u,v){
  let best=Infinity
  for(let i=1;i<l.length;i++){
    const [a,b]=l[i-1],[c,d]=l[i],du=c-a,dv=d-b,f=Math.max(0,Math.min(1,((u-a)*du+(v-b)*dv)/(du*du+dv*dv||1)))
    best=Math.min(best,Math.hypot(a+f*du-u,b+f*dv-v))
  }
  return best
}
test('B1613: its tile builds the museum; the way in through the glass end to the last hall is open',async t=>{
  const ctx=new Proxy({},{get:(o,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const store=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){},removeItem(){}},configurable:true,writable:true})
  t.after(()=>{delete globalThis.document;delete globalThis.localStorage;if(store)Object.defineProperty(globalThis,'localStorage',store)})
  const {T}=await import('../public/art.js'),{erm,built}=await import('../public/erm.js')
  const {grounds}=await import('../public/clearings.js')
  const tile={x:owner[0],z:owner[1],g:new T.Group(),height:()=>60,keep:[],solids:[],props:[],covers:[],benches:[]}
  erm(tile)
  assert.ok(tile.keep.length>=20)
  const g=tile.g.getObjectByName('Eesti Rahva Muuseum')
  assert.ok(g)
  assert.equal(built.y0,60.15)
  assert.ok(grounds.some(f=>f(...world(50,36))))
  assert.equal(tile.benches.length,pieces.filter(q=>q.kind==='bench').length)
  assert.ok(tile.covers.length>=10)
  // Cheap: a handful of sheets, the rest boxes the tile batches into instanced meshes.
  let sheets=0,boxes=0
  g.traverse(o=>{if(o.isMesh)o.geometry.type==='BufferGeometry'?sheets++:boxes++})
  assert.ok(sheets<=12,'sheets '+sheets);assert.ok(boxes<2500,'boxes '+boxes)
  // In at the glass end's door, along the aisle through every hall: nothing in the way above the floor.
  const d=doors[0],y=60.15
  const blocked=(u,v)=>{const [x,z]=world(u,v);return tile.solids.some(b=>b.h>y+.3&&inside(b,x,z,.3))}
  for(let k=-3;k<=3;k+=.1)assert.ok(!blocked(d.u-d.n[0]*k,d.v),'blocked at the door '+k.toFixed(1))
  for(let u=-66;u<east-1;u+=.5)assert.ok(!blocked(u,(aisle.v0+aisle.v1)/2),'blocked in the aisle at '+u)
  // And in through the side doors to the foyer and the way between the courtyards.
  for(const s of doors.filter(q=>!q.id.startsWith('front')))for(let k=-3;k<=3;k+=.1)assert.ok(!blocked(s.u-s.n[0]*k,s.v-s.n[1]*k),s.id+' '+k.toFixed(1))
  // But not through a wall beside a door, into the stores or a courtyard.
  for(const [u,v] of [[d.u,d.v+d.w/2+.4],[60,sides(60)[0]],[60,sides(60)[1]],[200,10],[-15,20],[-10,52]])assert.ok(blocked(u,v),u+','+v)
  // Other tiles draw none of the house; the runway's tiles draw their pieces of it.
  const other={...tile,x:owner[0]+300,g:new T.Group(),solids:[]};erm(other)
  assert.ok(!other.g.getObjectByName('Eesti Rahva Muuseum'))
  const [rx,rz]=world(800,15),far={...tile,x:Math.round(rx/300)*300,z:Math.round(rz/300)*300,g:new T.Group(),solids:[]}
  erm(far)
  let pieces2=0;far.g.traverse(o=>{if(o.isMesh)pieces2+=o.geometry.attributes.position.count})
  assert.ok(pieces2>0,'no runway on its tile')
})
