// B2001: Linnahall's parts (public/linnahall-rules.js): one walks over it from the city to the sea without a wall or a fall
// in the way, the street and the service road run under it, what is drawn is what carries, and its far boxes are in the skyline.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as R from '../public/linnahall-rules.js'
import {model} from '../public/linnahall.js'
import {parse,replaces,covers,owner} from '../public/landmark-rules.js'
import {decode,BLIND,tileKey} from '../public/skyline-rules.js'
import {inside} from '../public/shapes.js'
import {datum} from '../public/streets.js'

const ground=(w,v)=>R.groundAt(w,v)-R.datum
const floor=(w,v,y,heading)=>R.floorAt(...R.world(w,v),y,heading,ground(w,v))
const solids=R.walls()
// What stops one at (w,v) with the feet at y (movement.js walled).
const blocked=(w,v,y,r=.32)=>{const [x,z]=R.world(w,v);return solids.find(b=>b.h>y+.32&&(b.roofAt?b.roofAt(x,z)>y+.32:true)&&!(b.base>y+1.8)&&inside(b,x,z,r))}
// Along a way of [w,v] in steps of 10 cm; returns the heights gone through.
function walk(way,y=null){
  const ys=[];y??=floor(...way[0],null)
  for(let k=1;k<way.length;k++){
    const [a,b]=[way[k-1],way[k]],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/.1)
    for(let i=0;i<=n;i++){
      const w=a[0]+(b[0]-a[0])*i/n,v=a[1]+(b[1]-a[1])*i/n,h=floor(w,v,y),wall=blocked(w,v,y)
      assert.ok(!wall,`a wall at ${w.toFixed(1)},${v.toFixed(1)}, feet at ${(y+R.datum).toFixed(2)}, its top ${wall&&(wall.h+R.datum).toFixed(2)}`)
      assert.ok(Math.abs(h-y)<.3,`a step of ${(h-y).toFixed(2)} m at ${w.toFixed(1)},${v.toFixed(1)}`)
      ys.push((y=h)+R.datum)
    }
  }
  return ys
}
test('B2001: the heights are measured from the game\'s own zero, and the frame goes there and back',()=>{
  assert.equal(R.datum,datum)
  for(const q of [[0,0],[-27,100],[60,250],[12.5,400]]){const [w,v]=R.local(...R.world(...q));assert.ok(Math.hypot(w-q[0],v-q[1])<1e-9)}
})
test('B2001: over both walkways from the city to the sea and back, no wall, no drop',()=>{
  for(const way of [[[-17,-6],[-17,12],[-9,30],[-9,72],[-17,100],[-17,295],[-18,411]],[[18,411],[18,160],[10,80],[10,30],[17,14],[17,-6]]]){
    const ys=walk(way);assert.ok(Math.max(...ys)>20.5&&Math.min(...ys)<4,'over the roof of the hall, 20.6 m above the sea')
  }
})
test('B2001: up from the street, onto the roofs, to the water, and out of every court and yard',()=>{
  for(const way of [[[-16,49],[-16,70]],[[18,72],[18,50]],[[-17,220],[-17,224.5],[-40,224.5]],[[18,224.5],[-17,224.5]],[[18,224.5],[40,224.5]],[[-37,376],[-49.7,376]],[[0,340],[0,312]],[[0,340],[0,362]],
    [[0,276],[0,312]],[[0,264],[-9,269.7],[-17,269.7]],[[0,180],[-9,175.3],[-17,175.3]],[[0,180],[9,175.3],[17,175.3]],[[-60,171],[-32.6,171],[-32.6,150]],[[65,171],[32,171],[32,150]],[[-95,221.5],[-75,221.5],[-75,282],[-24,282],[-24,295],[-17,296]],
    [[95,221.5],[75,221.5],[75,282],[24,282],[24,295],[17,296]],[[.5,10],[.5,-6]]])walk(way)
})
test('B2001: the street, the tram and the service road run under it, the terrace carries over them',()=>{
  walk([[-40,28],[40,28]]);walk([[-40,47],[40,47]]);walk([[-50,171],[50,171]])
  for(const [w,v] of [[0,30],[-20,45],[0,170]]){
    const top=R.topOf(R.partAt(w,v),w,v)-R.datum
    assert.equal(floor(w,v,ground(w,v)),ground(w,v));assert.equal(floor(w,v,top),top);assert.equal(floor(w,v,null),ground(w,v))
    assert.equal(floor(w,v,null,R.angle+Math.PI),top,'one setting out along it is up there');assert.equal(floor(w,v,null,R.angle+Math.PI/2),ground(w,v),'one along the street down there')
    assert.ok(R.partAt(w,v).under-R.groundAt(w,v)>4,'room for a tram and a lorry')
  }
  const lids=solids.filter(b=>b.base!=null);assert.ok(lids.length&&lids.every(b=>b.maxX>b.minX&&b.base<b.h))
})
test('B2001: wherever the building stands higher than a step over what is beside it, a wall stands there',()=>{
  // From below: nobody walks into the mass. Every 1.5 m round and over the plan, towards each neighbour 80 cm on.
  let seen=0
  for(let v=-5;v<412;v+=1.5)for(let w=-94;w<94;w+=1.5){
    const y=floor(w,v,null)
    for(const [dw,dv] of [[.8,0],[-.8,0],[0,.8],[0,-.8]]){
      const top=floor(w+dw,v+dv,null),p=R.partAt(w+dw,v+dv)
      if(!p||p.hole||p.under!==null||top<y+1.3||top<=ground(w+dw,v+dv))continue
      seen++;assert.ok([.2,.4,.6,.8].some(f=>blocked(w+dw*f,v+dv*f,y)),`open mass at ${w+dw},${v+dv} from ${w},${v}`)
    }
  }
  assert.ok(seen>300,seen+' looked at')
})
test('B2001: the drawn mesh is the floor: at every place its highest face is where one stands, to half a step',()=>{
  const job=model((w,v)=>R.groundAt(w,v));let s=job.next();while(!s.done)s=job.next()
  const a=s.value.attributes.position.array,tris=a.length/9
  assert.ok(tris<15000,tris+' triangles')
  const up=[];for(let i=0;i<a.length;i+=9){const n=(a[i+5]-a[i+2])*(a[i+6]-a[i])-(a[i+3]-a[i])*(a[i+8]-a[i+2]);if(n>1e-6)up.push(i)}
  let n=0,far=0
  for(let v=1.13;v<408;v+=6.7)for(let w=-78.17;w<78;w+=5.3){
    const p=R.partAt(w,v);if(!p||p.hole||p.look==='soil')continue
    let top=-99
    for(const i of up){const [x0,z0,x1,z1,x2,z2]=[a[i],a[i+2],a[i+3],a[i+5],a[i+6],a[i+8]],d=(z1-z2)*(x0-x2)+(x2-x1)*(z0-z2),q=((z1-z2)*(w-x2)+(x2-x1)*(-v-z2))/d,r=((z2-z0)*(w-x2)+(x0-x2)*(-v-z2))/d
      if(q>=-1e-6&&r>=-1e-6&&q+r<=1+1e-6)top=Math.max(top,q*a[i+1]+r*a[i+4]+(1-q-r)*a[i+7])}
    const off=Math.abs(top-R.topOf(p,w,v));n++;if(off>.1&&top-R.topOf(p,w,v)<.7&&top>R.topOf(p,w,v))far++;else assert.ok(off<.1,`drawn ${top.toFixed(2)}, stood on ${R.topOf(p,w,v).toFixed(2)} at ${w.toFixed(1)},${v.toFixed(1)}`)
  }
  assert.ok(n>900&&far<n*.02,far+' of '+n+' under a tuft of grass')
})
test('B2001: the landmark entry holds its outline, takes the place of the data\'s blocks and leaves the street its trees',()=>{
  const json=JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url),'utf8')),e=parse(json).find(e=>e.model==='linnahall')
  assert.deepEqual(e.outline.slice(0,-1),R.outline());assert.deepEqual(owner(e.middle),[1200,-900])
  const box=(w0,w1,v0,v1)=>[[w0,v0],[w1,v0],[w1,v1],[w0,v1],[w0,v0]].map(q=>R.world(...q))
  for(const b of [box(-27,27,15,153),box(-70,70,175,271),box(-27,-13,307,400),box(-14,14,392,402)])assert.ok(replaces([e],b))
  assert.ok(!replaces([e],box(-52,-44,318,330)),'the house by the quay stands')
  assert.ok(covers([e],...R.world(0,100))&&!covers([e],...R.world(-45,100)))
})
test('B2001: without the elevation model it stands on the flat ground, as high as it is',()=>{
  const at=(w,v,known)=>R.floorAt(...R.world(w,v),null,null,known?ground(w,v):0,known)
  assert.ok(Math.abs(at(0,100,false)-7)<.01);assert.equal(at(-60,120,false),0);assert.equal(R.walls(false).length,solids.length)
})
test('B2001: far off it is plain stone boxes without windows, in the tile that draws it near by',()=>{
  const {boxes:b}=decode(new Uint8Array(gunzipSync(readFileSync(new URL('../public/skyline.bin',import.meta.url))))),own=[]
  for(let i=0;i<b.n;i++){const [w,v]=R.local(b.x[i],b.z[i]);if(Math.abs(w)<80&&v>0&&v<405&&(Math.abs(w)<30||v>160&&v<286))own.push(i)}
  assert.ok(own.length>=R.far.length&&own.length<20)
  assert.ok(own.every(i=>b.tone[i]&BLIND&&b.tile[i]===tileKey(4,-3)));assert.ok(Math.abs(Math.max(...own.map(i=>b.ground[i]+b.h[i]))+R.datum-22.75)<.6)
})
