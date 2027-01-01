// B2425: the highways of real places all over Estonia as the tiles send them: smooth curves, the same in every tile, their height lines
// bent with them (server/curves.mjs, docs/roads.md).
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {data,archiveWays,roadWays,roadHeights}=await import('../server/geo.mjs')
const {nearest}=await import('../public/grades.js')
const {pairs}=await import('../server/curves.mjs')

const size=300,deg=180/Math.PI,key=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
// Tiles in the middle of much highway.
const places={Haapsalu:[-227,188],Ääsmäe:[-112,158],Risti:[-128,168],Tartu:[383,354],Pärnu:[-31,395],Narva:[604,0],Mäo:[171,190],Otepää:[351,503],Kuressaare:[-431,434],Viljandi:[168,398],Rakvere:[307,28],Võru:[453,574],Luunja:[394,383],Jõhvi:[509,15],Keila:[-53,46]}
const tilesOf=(place,r=2)=>{const [i,j]=places[place],out=[];for(let u=i-r;u<=i+r;u++)for(let v=j-r;v<=j+r;v++)out.push([u,v]);return out}
const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const turnAt=(a,p,b)=>{const u=p[0]-a[0],v=p[1]-a[1],x=b[0]-p[0],z=b[1]-p[1];return Math.abs(Math.atan2(u*z-v*x,u*x+v*z))*deg}
// The radius of the bend three points lie on.
const radius=(a,p,b)=>Math.min(len(a,p),len(p,b))/(turnAt(a,p,b)/deg||1e-9)

const LIMIT=3.3 // 3 and what the rounding to a centimetre adds on pieces of a few metres; more only where the bend is tighter than 62 m
test('no two pieces of a highway in open country turn more than 3 degrees, on no way and from way to way',async()=>{
  let pieces=0,joints=0
  for(const place of Object.keys(places))for(const [i,j] of tilesOf(place)){
    const tile=await data('tile',i,j),ends=new Map()
    for(const w of tile.ways)if(w.width>=5&&!w.bridge&&!w.passage&&w.line.length>1)for(const s of [true,false]){
      const p=s?w.line[0]:w.line.at(-1),q=s?w.line[1]:w.line.at(-2),l=len(p,q)||1;if(!ends.has(key(p)))ends.set(key(p),[]);ends.get(key(p)).push({w,way:w,q,p,out:[(q[0]-p[0])/l,(q[1]-p[1])/l]})
    }
    for(const w of tile.ways)if(w.road!==undefined&&w.rural&&!w.bridge&&!w.passage&&!w.off&&!w.under)for(let k=1;k<w.line.length-1;k++){
      const [a,p,b]=[w.line[k-1],w.line[k],w.line[k+1]],t=turnAt(a,p,b);pieces++
      if(t>LIMIT&&t<35&&len(a,p)>.5&&len(p,b)>.5)assert.ok(radius(a,p,b)<62,place+' '+w.name+' '+t.toFixed(1)+' at '+p)
    }
    // Two ways of one highway that meet, and nothing else there.
    for(const list of ends.values())if(list.length===2&&list.every(e=>e.w.road!==undefined&&e.w.rural)){
      const [a,b]=list,t=turnAt(a.q,a.p,b.q);joints++
      if(t>LIMIT&&t<35&&!a.w.bridge&&!b.w.bridge)assert.ok(radius(a.q,a.p,b.q)<62,place+' joint '+t.toFixed(1)+' at '+a.p)
    }
  }
  assert.ok(pieces>1500&&joints>60,pieces+' pieces, '+joints+' joints')
})
test('two tiles give the same way the same curve, every shared node stays, and no road goes three metres from the map',async()=>{
  const seen=new Map();let twice=0
  for(const place of Object.keys(places))for(const [i,j] of tilesOf(place,1)){
    const raw=await archiveWays(i,j),drawn=await roadWays(i,j),count=new Map()
    for(const w of raw)for(const p of w.line)count.set(key(p),(count.get(key(p))||0)+1)
    raw.forEach((w,k)=>{
      const id=JSON.stringify(w.line),line=JSON.stringify(drawn[k].line);if(seen.has(id)){twice++;assert.equal(line,seen.get(id))}seen.set(id,line)
      if(w.bridge||w.passage||w.width<5)assert.deepEqual(drawn[k].line,w.line)
      const on=new Set(drawn[k].line.map(key))
      for(const p of w.line)if(count.get(key(p))>1&&Math.round(p[0]/size)===i&&Math.round(p[1]/size)===j)assert.ok(on.has(key(p)),'node '+p)
      const flat=w.line.map(p=>[...p,0,0]);for(const [x,z] of drawn[k].line)assert.ok(nearest(flat,x,z).d<3,w.name+' '+[x,z])
    })
  }
  assert.ok(twice>500,'twice '+twice)
})
test('the height lines lie under the curves, with the heights they had',async()=>{
  let on=0
  for(const place of Object.keys(places))for(const [i,j] of tilesOf(place,1)){
    const {was,now}=await roadHeights(i,j),raw=await archiveWays(i,j),drawn=await roadWays(i,j)
    assert.equal(was.length,now.length)
    const flat=(lines)=>lines.filter(g=>g.net!==undefined&&!g.over).map(g=>{let s=0;return g.line.map((p,k)=>[...p,s+=k?len(g.line[k-1],p):0])}),A=flat(was),B=flat(now)
    raw.forEach((w,k)=>{
      if(w.width<5||w.bridge||w.passage||w.off||w.under)return
      for(const [x,z] of drawn[k].line){
        if(Math.abs(x-i*size)>150||Math.abs(z-j*size)>150)continue
        // Only where this road is the one that has a height line.
        const map=nearest(w.line.map(p=>[...p,0,0]),x,z),near=A.map(l=>nearest(l,x,z)).filter(Boolean).sort((a,b)=>a.d-b.d)[0]
        if(!near||near.d>map.d+.2)continue
        const q=B.map(l=>nearest(l,x,z)).filter(Boolean).sort((a,b)=>a.d-b.d)[0];on++
        assert.ok(q.d<.75,place+' '+w.name+' '+q.d.toFixed(2)+' beside its heights at '+[x,z]);assert.ok(Math.abs(q.h-near.h)<.25,'height '+q.h+' '+near.h+' at '+[x,z])
      }
    })
  }
  assert.ok(on>900,'points '+on)
})
test('which road goes on as which: straight on, at a fork neither, a slip road on its own',()=>{
  const e=(deg0,name='A',width=7)=>({out:[Math.cos(deg0/deg),Math.sin(deg0/deg)],way:{name,width}})
  const a=e(180),b=e(4),c=e(90,'B');let r=pairs([a,b,c]);assert.equal(r[0],b);assert.equal(r[1],a);assert.equal(r[2],0)
  r=pairs([e(180),e(6),e(-5)]);assert.ok(r.every(v=>v===1),'a Y')
  const on=[e(180),e(1),e(10,'',5.5)];r=pairs(on);assert.equal(r[0],on[1]);assert.equal(r[2],1)
  r=pairs([e(8,'',5.5)],[e(0),e(180)]);assert.equal(r[0],1)
})
