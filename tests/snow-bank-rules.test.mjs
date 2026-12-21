// B1668: the plough's snow bank along a kerb (public/snow-bank-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {BANK,bankSections,bankMesh,profile,hashAt,noiseAt} from '../public/snow-bank-rules.js'

const along=s=>[s,0]
test('a bank is a heap 30..110 cm high and 50..130 cm wide, its size wandering along the kerb', () => {
  const q=bankSections(0,200,along,()=>false,4)
  assert.ok(q.length>=200/BANK.step)
  for(const s of q){
    assert.ok(s.h>=.2&&s.h<=1.1,'height '+s.h)
    assert.ok(s.w>=.5&&s.w<=1.3,'width '+s.w)
    assert.ok(s.r>0&&s.r<=BANK.road)
  }
  const hs=q.map(s=>s.h),spread=Math.max(...hs)-Math.min(...hs)
  assert.ok(spread>.25,'lumpy, not a tube: '+spread.toFixed(2))
  // Neighbouring sections differ, but not wildly.
  for(let i=1;i<q.length;i++)assert.ok(Math.abs(q[i].h-q[i-1].h)<.45)
})

test('the same for every player and across the pieces of a street: by its place in the world', () => {
  const L=BANK.step,a=bankSections(0,40*L,along,()=>false,4),b=bankSections(0,40*L,along,()=>false,4)
  assert.deepEqual(a,b)
  const shifted=bankSections(10*L,50*L,along,()=>false,4)
  const at=(list,s)=>list.find(q=>Math.abs(q.s-s)<1e-6)
  const shared=shifted.filter(q=>at(a,q.s))
  assert.ok(shared.length>3)
  for(const q of shared)assert.ok(Math.abs(at(a,q.s).h-q.h)<1e-9,'the same heap where pieces overlap')
  assert.equal(hashAt(3.1,4.2),hashAt(3.1,4.2))
  for(let i=0;i<50;i++){const v=noiseAt(i*.37,-i*.91,3);assert.ok(v>=0&&v<1)}
})

test('cut at crossings to nothing, a little higher just beside each cut', () => {
  const cut=s=>s>40&&s<45
  const q=bankSections(0,90,along,cut,4)
  for(const s of q.filter(s=>cut(s.s)))assert.equal(s.h,0)
  const free=bankSections(0,90,along,()=>false,4)
  const beside=q.filter(s=>(s.s>=45+BANK.pileAt-.6&&s.s<=45+BANK.pileAt+.6)||(s.s>=40-BANK.pileAt-.6&&s.s<=40-BANK.pileAt+.6))
  assert.ok(beside.length>0)
  for(const s of beside){const f=free.find(o=>Math.abs(o.s-s.s)<1e-6);assert.ok(s.h>f.h,'piled beside the cut')}
  // It shrinks towards the cut, so it ends rounded, not cut off square.
  const near=q.filter(s=>s.s>45&&s.s<45+BANK.end*.5)
  for(const s of near)assert.ok(s.h<free.find(o=>Math.abs(o.s-s.s)<1e-6).h)
})

test('the walkers keep their room: a narrow pavement gets a narrower bank, a very narrow one none', () => {
  for(const s of bankSections(0,60,along,()=>false,2))assert.ok(s.w<=2-BANK.room+1e-9||s.w<=.45+1e-9)
  assert.deepEqual(bankSections(0,60,along,()=>false,BANK.least-.1),[])
  assert.deepEqual(bankSections(5,5,along,()=>false,4),[])
})

test('its mesh: five points a section (foot on the road, steep road side, crest, walkers\' side, foot), 8 triangles a step', () => {
  const q=bankSections(0,30,along,()=>false,4),{points,faces}=bankMesh(q)
  assert.equal(points.length,q.length*5)
  assert.equal(faces.length,(q.length-1)*8)
  for(const f of faces)for(const i of f)assert.ok(i>=0&&i<points.length)
  const p=profile(q[3])
  assert.ok(p[0][0]<0&&p[4][0]>0,'from the road onto the pavement')
  assert.ok(p[0][1]<0&&p[4][1]<0,'its feet sink into the surface, no gap')
  assert.ok(p[2][1]>p[1][1]&&p[2][1]>p[3][1],'the crest is its highest point')
  const steep=q.map(profile),mean=f=>steep.reduce((sum,p)=>sum+f(p),0)/steep.length
  assert.ok(mean(p=>p[2][0]-p[0][0])<mean(p=>p[4][0]-p[2][0]),'the road side is the steeper')
  for(let i=1;i<5;i++)assert.ok(p[i][0]>p[i-1][0])
  // Some 7 triangles a metre: a 300 m tile's few kilometres of kerb cost a few tens of thousands.
  assert.ok(faces.length/30<7.5)
  // No faces where a cut leaves nothing.
  const cutAll=bankMesh(bankSections(0,30,along,()=>true,4))
  assert.equal(cutAll.faces.length,0)
})
