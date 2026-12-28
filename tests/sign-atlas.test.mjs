// B1706: the sign atlas's sizes and packing (sign-atlas-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {PAGE,GAP,SIZE,SPRITE,signPixels,inColour,packer,place,unplace,fill,changed} from '../public/sign-atlas-rules.js'

test('a sign gets pixels by its size: fewer than the fixed 768 px wide, far fewer when square or tall',()=>{
  // A shop board of 4 × .55 m had 768 × 106.
  assert.deepEqual(signPixels(4,.55),[640,88])
  // A bay number of .62 m square had 768 × 768.
  assert.deepEqual(signPixels(.62,.62),[96,96])
  // The station's 13 × 1.9 m name: its letters as tall as any sign's, a little narrower than before.
  assert.deepEqual(signPixels(13,1.9),[657,96])
  // A '?' over someone (.36 × .44 m, a sprite) had 768 × 939; a sprite gets more than a plane of its size.
  const [w,h]=signPixels(.36,.44,true)
  assert.ok(h<=SPRITE.high&&w<h&&w*h<768*939/40,w+'×'+h)
  assert.ok(w>signPixels(.36,.44)[0])
  // Never wider than before, never taller than the cap, and the shape kept.
  for(const [W,H] of [[13,1.9],[2.65,.53],[1,.48],[.5,.5],[9,.8],[.7,.24],[1.35,.126]])for(const sprite of [false,true]){
    const [a,b]=signPixels(W,H,sprite),S=sprite?SPRITE:SIZE
    assert.ok(a<=S.wide&&b<=S.high,W+'×'+H)
    assert.ok(Math.abs(a/b-W/H)/(W/H)<.1||b===S.least||a===S.least,W+'×'+H+' → '+a+'×'+b)
  }
})

test('spots on a page do not overlap, keep a border and stay on the page',()=>{
  const p=packer(),got=[]
  let seed=7
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
  for(let i=0;i<400;i++){
    const r=place(p,...signPixels(.3+rnd()*4.5,.2+rnd()*.8))
    if(!r)break
    got.push(r)
  }
  assert.ok(got.length>=20,got.length+' spots')
  for(const r of got){
    assert.ok(r.x-GAP>=0&&r.y-GAP>=0&&r.x+r.w+GAP<=PAGE.w&&r.y+r.h+GAP<=PAGE.h)
    assert.equal((r.x-GAP)%4,0)
  }
  for(let i=0;i<got.length;i++)for(let j=i+1;j<got.length;j++){
    const a=got[i],b=got[j]
    const apart=a.x+a.w+GAP<=b.x-GAP||b.x+b.w+GAP<=a.x-GAP||a.y+a.h+GAP<=b.y-GAP||b.y+b.h+GAP<=a.y-GAP
    assert.ok(apart,'spots '+i+' and '+j+' overlap')
  }
  assert.ok(fill(p)>.75,'the page is filled '+fill(p))
})

test('a freed spot is used again, and a page that is emptied has no shelves left',()=>{
  const p=packer(),a=place(p,300,100),b=place(p,300,100),c=place(p,300,100)
  unplace(p,b)
  const d=place(p,280,96)
  assert.equal(d.x,b.x,'the freed middle spot is taken again')
  assert.equal(d.y,b.y)
  for(const r of [a,c,d])unplace(p,r)
  assert.equal(p.used,0)
  assert.equal(p.shelves.length,0)
  assert.equal(place(p,PAGE.w,10),null,'wider than a page with its border')
})

test('a full page says so',()=>{
  const p=packer()
  let n=0
  while(place(p,760,120))n++
  assert.ok(n>=10&&n<=2*Math.floor(PAGE.h/136)+2,n+' big spots')
  assert.equal(place(p,760,120),null)
})

test('a label with an emoji keeps its colours on a canvas of its own; plain text and symbols go to the atlas',()=>{
  for(const label of ['🗳 Kapsaerakond','📢 Vali meid','★ Päeva foto · Mari · ❤ 3'])assert.ok(inColour(label),label)
  for(const label of ['Kringlituba','8  Väike-Õismäe','★★★','♪ Tuljak ♪','🗳'.slice(2),''])assert.ok(!inColour(label),label)
})

test('B1732: only the changed parts of a page are sent, one rectangle a shelf that covers every change',()=>{
  const p=packer(),news=[],spots=[]
  for(let i=0;i<60;i++){const r=place(p,40+i*7%90,[20,44,90][i%3]);spots.push(r);if(i%4===0)changed(news,r)}
  for(let i=0;i<60;i+=4){
    const r=spots[i]
    assert.ok(news.some(q=>q.x<=r.x-GAP&&q.y<=r.y-GAP&&q.x+q.w>=r.x-GAP+r.W&&q.y+q.h>=r.y+r.h+GAP),'spot '+i)
  }
  assert.ok(news.length<=p.shelves.length)
  for(const q of news)assert.ok(q.x>=0&&q.y>=0&&q.x+q.w<=PAGE.w&&q.y+q.h<=PAGE.h)
  for(const a of news)for(const b of news)assert.ok(a===b||a.y+a.h<=b.y||b.y+b.h<=a.y,'two shelves do not overlap')
})

test('B1982: a painted sign is read into its page a pixel at a time: its red as the ink, its alpha as where it is',async()=>{
  const {fakeCanvas}=await import('./helpers/canvas.mjs'),had=globalThis.document,fake=fakeCanvas();let shown
  globalThis.document={createElement(){const c=fake.createElement(),ctx=c.getContext('2d');c.getContext=()=>new Proxy(ctx,{get:(o,k)=>k==='getImageData'?(x,y,w,h)=>({data:shown=new Uint8ClampedArray(w*h*4).map((_,i)=>i*37%251)}):o[k]});return c}}
  try{
    const {spot,drop}=await import('../public/sign-atlas.js'),s=spot('proov',37,11,()=>{},{back:'#000000',ink:'#ffffff'}),{data}=s.page
    for(let j=0;j<11;j++)for(let i=0;i<37;i++){const o=((s.r.y+j)*PAGE.w+s.r.x+i)*2,k=(j*37+i)*4;assert.deepEqual([data[o],data[o+1]],[shown[k],shown[k+3]])}
    assert.equal(data[((s.r.y)*PAGE.w+s.r.x+37)*2],0,'nothing beside it');clearTimeout(s.page.timer);drop(s);assert.equal(s.page.tex.image.data.length,2,'B1982: its last sign gone, a page gives its pixels back')
  }finally{globalThis.document=had}
})
