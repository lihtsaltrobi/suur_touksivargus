// B1538: the painted bays, the kerbed hedge strips between rows that stand nose to nose and the kerbs round a car park.
import test from 'node:test'
import {begin} from '../public/build-steps.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layout,rows as pack,clash} from '../tools/parking-layout.mjs'
import {rowsOf,places,linesOf,islands,islanding,strip,hedges,rims} from '../public/car-parks-rules.js'
import {T} from '../public/art.js'
import {pavement} from '../public/road-mesh.js'

const square=(w,d,x=0,z=0)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
const turned=(ring,a)=>ring.map(([x,z])=>[x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)])
const unpack=bays=>rowsOf({b:pack(bays).flatMap(([x,z,...r])=>[Math.round(x*10),Math.round(z*10),...r])})
// A rectangle as its four corners: the middle, a unit vector along its length, the length and the width.
const rect=(x,z,[ux,uz],len,w)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+ux*len/2*i-uz*w/2*j,z+uz*len/2*i+ux*w/2*j])
function overlap(A,B,slack=.005){
  for(const P of [A,B])for(let k=0;k<4;k++){
    const [x0,z0]=P[k],[x1,z1]=P[(k+1)%4],nx=z0-z1,nz=x1-x0,f=([x,z])=>x*nx+z*nz,m=A.map(f),n=B.map(f),l=Math.hypot(nx,nz)
    if(Math.max(...m)<=Math.min(...n)+slack*l||Math.max(...n)<=Math.min(...m)+slack*l)return false
  }
  return true
}
const islandRect=s=>rect(s.x+s.along[0]*s.len/2,s.z+s.along[1]*s.len/2,s.along,s.len,s.w)
// The longest body (4.8 by 2 m), standing as askew as repeat-rules.js lets it: 0.035 rad and 12 cm aside.
const carRect=q=>{const a=q.a+.035,f=[-Math.sin(a),-Math.cos(a)];return rect(q.x,q.z,f,4.8+.04,2+.24)}
// A place, less the 10 cm at each end that no car reaches.
const bayRect=(r,q)=>rect(q.x,q.z,r.nose,4.8,r.pitch)

test('rows that stand nose to nose step back for a kerbed hedge strip, and every car keeps off it',()=>{
  for(const a of [0,.3,1.2]){
    const before=unpack(layout([turned(square(40,32),a)],{ways:[],houses:[]})),{rows,strips}=islands(before)
    assert.equal(rows.length,before.length)
    assert.ok(strips.length>=2,a+' '+strips.length)
    for(const s of strips){
      assert.ok(s.w>=.7&&s.w<=3,String(s.w));assert.ok(s.len>=4)
      for(const r of rows)for(const q of places(r))assert.ok(!overlap(islandRect(s),carRect(q)),a+' car on the strip at '+[q.x,q.z])
    }
    // The places move only backwards, by at most strip.back, and stay as many.
    rows.forEach((r,i)=>{
      const o=before[i],d=[r.x-o.x,r.z-o.z]
      assert.equal(r.n,o.n);assert.ok(Math.hypot(...d)<=strip.back+1e-9)
      assert.ok(d[0]*o.nose[0]+d[1]*o.nose[1]<=1e-9)
    })
  }
})
test('the painted lines lie between the places of a row, one more than the places',()=>{
  const {rows}=islands(unpack(layout([turned(square(40,32),.3)],{ways:[],houses:[]})))
  for(const r of rows){
    const lines=linesOf(r),ps=places(r)
    assert.equal(lines.length,r.n+1)
    ps.forEach((q,k)=>{
      const [a,b]=[lines[k],lines[k+1]]
      assert.ok(Math.abs(Math.hypot(b[0]-a[0],b[1]-a[1])-r.pitch)<1e-6)
      assert.ok(Math.hypot((a[0]+b[0])/2-q.x,(a[1]+b[1])/2-q.z)<1e-6)
    })
  }
})
test('the lanes between rows that turn their backs to each other stay over five metres wide',()=>{
  const before=unpack(layout([square(60,48)],{ways:[],houses:[]})),{rows,strips}=islands(before)
  assert.ok(strips.length>=3)
  let lanes=0
  for(const a of rows)for(const b of rows){
    if(a===b||Math.cos(a.a-b.a)>-.995)continue
    const f=(b.x-a.x)*a.nose[0]+(b.z-a.z)*a.nose[1]
    if(f>=0)continue
    // Backs to each other: the gap between the back ends of the two rows of places.
    lanes++;assert.ok(-f-5>=5.2,String(-f-5))
  }
  assert.ok(lanes>=2)
  // A strip never runs across a lane: it touches no place of any row.
  for(const s of strips)for(const r of rows)for(const q of places(r))assert.ok(!overlap(islandRect(s),bayRect(r,q),.02),'strip over a place')
})
test('rows that already have room between them keep their places; lone rows and rows nose to tail get no strip',()=>{
  const row=(x,z,deg,n)=>[x*10,z*10,deg*10,n,260,0]
  const apart=rowsOf({b:[...row(0,0,0,6),...row(13,-7,180,6)]}),{rows,strips}=islands(apart)
  assert.equal(strips.length,1);assert.deepEqual(rows.map(r=>[r.x,r.z]),apart.map(r=>[r.x,r.z]))
  assert.ok(Math.abs(strips[0].w-2-2*strip.edge)<1e-6,String(strips[0].w))
  assert.equal(islands(rowsOf({b:row(0,0,0,6)})).strips.length,0)
  assert.equal(islands(rowsOf({b:[...row(0,0,0,6),0,-50,1800,6,600,1]})).strips.length,0)
  // Too far apart: a lane or a path between them, no strip.
  assert.equal(islands(rowsOf({b:[...row(0,0,0,6),...row(13,-12,180,6)]})).strips.length,0)
})
test('a hedge leaves gaps to walk through and keeps off the ends of its strip',()=>{
  for(const len of [4,9,20,47.3]){
    const list=hedges(len)
    assert.ok(list.length>=1)
    for(const [a,b] of list){assert.ok(a>=.2&&b<=len-.2&&b-a>=1.5&&b-a<=9,len+' '+[a,b])}
    for(let k=1;k<list.length;k++)assert.ok(list[k][0]-list[k-1][1]>=1.1)
  }
  assert.equal(hedges(1.5).length,0)
})
test('kerbs run round a car park but leave its entrances and the streets beside it open',()=>{
  const ring=square(40,30),road={line:[[-20,-6],[60,-6]],width:8},drive={line:[[20,-6],[20,8]],width:5},path={line:[[45,20],[30,20]],width:2}
  const kerbs=rims(ring,[road,drive,path])
  assert.ok(kerbs.length>20)
  const away=(w,[x,z])=>{let best=Infinity;for(let i=1;i<w.line.length;i++){const [a,b]=w.line[i-1],[c,d]=w.line[i],dx=c-a,dz=d-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))}return best}
  for(const k of kerbs){
    for(const w of [road,drive,path])for(const e of [-.5,0,.5])assert.ok(away(w,[k.x+Math.sin(k.a)*k.len*e,k.z+Math.cos(k.a)*k.len*e])>w.width/2+.9,'kerb in a way at '+[k.x,k.z])
    assert.ok(k.len>.3&&k.len<=4.01)
  }
  // The side away from the streets is kerbed all along.
  assert.ok(kerbs.filter(k=>Math.abs(k.z-30)<.01).reduce((s,k)=>s+k.len,0)>39)
})
test('B1669: far-off ways change nothing about the kerbs, the box check skips them',()=>{
  const ring=square(40,30),road={line:[[-20,-6],[60,-6]],width:8},drive={line:[[20,-6],[20,8]],width:5}
  const far=Array.from({length:300},(_,i)=>({line:[[500+i,500],[520+i,560],[600,700+i]],width:6}))
  // A long way whose box covers the car park but whose line stays clear of it, and one that crosses a corner.
  const round={line:[[-50,-50],[-50,80],[90,80]],width:6},corner={line:[[35,40],[45,25]],width:4}
  const plain=rims(ring,[road,drive,round,corner]),busy=rims(ring,[...far,road,round,...far,drive,corner])
  assert.deepEqual(busy,plain)
  assert.ok(plain.length>15)
})
test('a kerb or hedge block is laid with the surface: one mesh, five faces turned out, its top tapered',()=>{
  const g=new T.Group(),surface=pavement({x:0,z:0,g,ways:[],height:()=>0})
  surface.block(3,4,1,.6,.7,2,.5,0x3b7031,.5)
  surface.finish()
  assert.equal(g.children.length,1)
  const geo=g.children[0].geometry,p=geo.attributes.position,v=i=>new T.Vector3().fromBufferAttribute(p,geo.index.getX(i))
  assert.equal(geo.index.count,5*6)
  const middle=new T.Vector3(3,1.35,4)
  for(let i=0;i<geo.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>v(i+j)),n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a))
    assert.ok(n.dot(new T.Vector3().addVectors(a,b).add(c).divideScalar(3).sub(middle))>0,'face '+i/3+' turned in')
  }
  const ys=Array.from({length:p.count},(_,i)=>p.getY(i)),top=[...Array(p.count).keys()].filter(i=>p.getY(i)>1.6)
  assert.equal(Math.min(...ys),1);assert.ok(Math.abs(Math.max(...ys)-1.7)<1e-6)
  // The top is half the foot: .3 by 1 m round the middle.
  for(const i of top)assert.ok(Math.hypot(p.getX(i)-3,p.getZ(i)-4)<=Math.hypot(.15,.5)+1e-6)
  assert.ok(geo.attributes.slush.array.every(s=>s===9))
  geo.dispose()
})
const packed=JSON.parse(gunzipSync(readFileSync(new URL('../server/parking.json.gz',import.meta.url))))
test('the packed country: hedge strips where rows stand nose to nose, no parked car on one or on another that stepped back',()=>{
  let count=0,length=0,moved=0
  for(const [key,t] of Object.entries(packed)){
    const [i,j]=key.split(',').map(Number),before=rowsOf(t,i*300,j*300),{rows,strips}=islands(before)
    if(!strips.length)continue
    count+=strips.length;length+=strips.reduce((s,q)=>s+q.len,0);moved+=rows.filter(r=>r.back).length
    const cars=rows.flatMap(places)
    for(const s of strips){
      const box=islandRect(s),[mx,mz]=[s.x+s.along[0]*s.len/2,s.z+s.along[1]*s.len/2],reach=s.len/2+s.w/2+3
      for(const q of cars)if(Math.hypot(q.x-mx,q.z-mz)<reach)assert.ok(!overlap(box,carRect(q)),key+' car on a strip at '+[q.x.toFixed(1),q.z.toFixed(1)])
    }
    // A row that stepped back brings none of its cars onto a car that was clear of it before.
    rows.forEach((r,k)=>{
      if(!r.back)return
      const mine=places(r),old=places(before[k])
      rows.forEach((o,m)=>{if(m!==k)places(o).forEach((p,l)=>mine.forEach((q,n)=>assert.ok(!clash(q,p)||clash(old[n],places(before[m])[l]),key+' '+[q.x,q.z])))})
    })
  }
  assert.ok(count>3000&&length>40000,count+' '+length);assert.ok(moved>4000,String(moved))
})
test('B1982: a big car park is laid in steps, with the same rows and strips',()=>{
  for(const key of ['-121,39','648,-1','567,-2']){
    const [i,j]=key.split(',').map(Number),l=rowsOf(packed[key],i*300,j*300),job=islanding(l);let steps=0,r
    for(;;){begin();r=job.next();if(r.done)break;steps++}
    assert.ok(steps>0&&r.value.strips.length>5,key+' '+steps);assert.deepEqual(r.value,islands(l))
  }
})
