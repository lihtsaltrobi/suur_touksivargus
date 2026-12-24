import {test} from 'node:test'
import assert from 'node:assert/strict'
import {herdAt,panels,gateOf,animal,kinds,share,flee,settle,sides,spell,hash,TILE} from '../public/herd-rules.js'
import {stables,stableAt} from '../public/herd-rules.js'
import {classAt} from '../public/landcover-rules.js'

const all=c=>String(c).repeat(900),clear=()=>true,day=()=>false,night=()=>true
const many=(cover,houses=0,free=clear,n=40)=>{const out=[];for(let i=-n;i<n;i++)for(let j=-n;j<n;j++){const h=herdAt(i*TILE,j*TILE,cover,houses,free);if(h)out.push(h)}return out}
test('B1800: herds of all three kinds on meadows and fields, the same for everybody',()=>{
  const a=many(all(3)),b=many(all(3));assert.deepEqual(a,b)
  assert.ok(Math.abs(a.length/6400-share)<.04);assert.deepEqual([...new Set(a.map(h=>h.kind))].sort(),Object.keys(kinds).sort())
  assert.ok(many(all(5)).length>1000)
  for(const h of a){const k=kinds[h.kind];assert.ok(h.n>=k.least&&h.n<=k.most);assert.ok(Math.abs(h.x-h.i*TILE)+h.r<150&&Math.abs(h.z-h.j*TILE)+h.r<150)}
  assert.ok(a.filter(h=>h.kind==='hobune').every(h=>h.saddles>=1&&h.saddles<=2&&h.saddles<h.n));assert.ok(a.some(h=>h.fence)&&a.some(h=>!h.fence))
})
test('B1800: none in a wood, yard, bog, park or unknown land, nor in a town',()=>{
  for(const c of [0,1,2,4,6,7,8])assert.equal(many(all(c)).length,0,'class '+c)
  assert.equal(many(all(3),40).length,0);assert.equal(herdAt(0,0,undefined,0,clear),null)
})
test('B1800: never by a road or water: the whole herd ground is asked about, and is of open cells',()=>{
  // A road along x=tx+20 and a wood in the north half.
  let n=0
  const cover=all(1).slice(0,450)+all(3).slice(450)
  for(let i=-30;i<30;i++)for(let j=-30;j<30;j++){
    const tx=i*TILE,tz=j*TILE,free=(x,z,r)=>Math.abs(x-(tx+20))>r+4,h=herdAt(tx,tz,cover,0,free);if(!h)continue
    n++;assert.ok(Math.abs(h.x-tx-20)>h.r+7.9)
    const o={};for(let k=0;k<h.n;k++)for(const t of [0,1e5,1e5+20]){animal(h,k,t,day,o);assert.equal(classAt(cover,tx-150,tz-150,o.x,o.z),3);assert.ok(Math.abs(o.x-tx-20)>8)}
  }
  assert.ok(n>30)
})
test('B1800: the fence goes round with one gate, all animals inside it',()=>{
  for(const h of many(all(3),0,clear,8)){
    const p=panels(h),g=gateOf(h);assert.equal(p.length,sides(h.r)-1);assert.ok(p.every(q=>Math.hypot(q.x-g.x,q.z-g.z)>2))
    const o={};for(let i=0;i<h.n;i++)for(let t=0;t<300;t+=17){animal(h,i,t,day,o);assert.ok(Math.hypot(o.x-h.x,o.z-h.z)<=h.r-1.5)}
  }
})
test('B1800: they graze by day, lie at night, and never jump from place to place',()=>{
  const herd=many(all(3),0,clear,8),count=(when)=>{const c={};const o={};for(const h of herd)for(let i=0;i<h.n;i++){animal(h,i,5e6+77,when,o);c[o.does]=(c[o.does]||0)+1}return c}
  const d=count(day),n=count(night);assert.ok(d.graze>d.stand&&d.graze>(d.lie||0)*2);assert.ok(d.walk>0);assert.ok(n.lie>(n.stand||0)&&!n.graze)
  const h=herd[0],o={},when=t=>t>400
  for(let i=0;i<h.n;i++){let was=null;for(let t=0;t<900;t+=.1){animal(h,i,t,when,o);if(was)assert.ok(Math.hypot(o.x-was.x,o.z-was.z)<.2,`${i} at ${t}`);was={x:o.x,z:o.z}}}
  // Two who look at the same moment see the same.
  assert.deepEqual({...animal(h,1,1234.5,day,{})},{...animal(h,1,1234.5,day,{})});assert.ok(spell>10&&hash(1,2)===hash(1,2))
})
test('B1800: a frightened one runs from the noise, stays in its fence and walks back',()=>{
  const h=many(all(3),0,clear,8).find(h=>h.fence),q={x:0,z:0,vx:0,vz:0,until:0},x=h.x+h.r-3,z=h.z
  flee(q,x,z,h.x,h.z,4,0);let t=0,far=0,off=true
  for(;t<1.5;t+=.02){off=settle(q,h,x,z,t,.02,1);far=Math.max(far,q.x)}
  assert.ok(far>1&&Math.hypot(x+q.x-h.x,z+q.z-h.z)<=h.r-1.1);for(;off&&t<60;t+=.02)off=settle(q,h,x,z,t,.02,1)
  assert.equal(off,false);assert.equal(q.x,0)
})
test('B1800: at a riding farm the herd is of horses, three with a saddle',()=>{
  for(const s of stables){const tx=Math.round(s.x/TILE)*TILE,tz=Math.round(s.z/TILE)*TILE,h=herdAt(tx,tz,all(3),30,clear);assert.equal(stableAt(tx,tz),s);assert.equal(h.kind,'hobune');assert.equal(h.saddles,3)
    assert.equal(herdAt(tx,tz,all(6),3,clear),null)}
})
