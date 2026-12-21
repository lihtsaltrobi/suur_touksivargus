import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {SHORE,shoreField,shoreAt,nearStrips,strips,softAt,softField,encode,decode} from '../public/shore-rules.js'
import {groundPaint,PAINT} from '../public/ground-paint-rules.js'
import {SIDE} from '../public/landcover-rules.js'

const coast=JSON.parse(gunzipSync(readFileSync(new URL('../server/coast.json.gz',import.meta.url))))
const tileAt=(i,j)=>({x:i*300,z:j*300,sea:coast[i+','+j]||[],seaNear:nearStrips(coast,i,j)})
const fieldOf=t=>shoreField(strips(t),t.x-150,t.z-150)
// Where the shore crosses the line x = const, searching z from the water (z0) towards the land (z1).
function crossing(field,x,z0,z1){
  if(!(shoreAt(field,x,z0)<0&&shoreAt(field,x,z1)>=0))return null
  for(let k=0;k<30;k++){const z=(z0+z1)/2;if(shoreAt(field,x,z)<0)z0=z;else z1=z}
  return (z0+z1)/2
}

test('B1728 a staircase of 2 m strips becomes one smooth shore line',()=>{
  // A shore at 1 in 5 across the strips, each strip's end rounded to the metre as tools/pack-coast.mjs does.
  const line=x=>20+x/5,rects=[]
  for(let x=-150;x<150;x+=2)rects.push([x,x+2,-150,Math.round(line(x+1))])
  const field=shoreField(rects,-150,-150,{near:false})
  let worst=0,stair=0,bend=0,last=null
  for(let x=-100;x<100;x+=.5){
    const z=crossing(field,x,line(x)-6,line(x)+6),step=Math.round(line(Math.floor(x/2)*2+1))
    worst=Math.max(worst,Math.abs(z-line(x)))
    stair=Math.max(stair,Math.abs(step-line(x)))
    if(last!=null)bend=Math.max(bend,Math.abs(z-last-.1))
    last=z
  }
  assert.ok(worst<.35,'off the true line by '+worst)
  assert.ok(stair>.6,'the strips step by '+stair)
  // No step: between two points half a metre apart the line rises by its slope (0.1) give or take some centimetres.
  assert.ok(bend<.1,'bends by '+bend)
  // Deep water and far land are clamped to the kept range.
  assert.equal(shoreAt(field,0,-140),decode(encode(-SHORE.water)))
  assert.equal(shoreAt(field,0,140),SHORE.land)
})

test('B1728 two tiles agree on their seam with the strips their neighbours lend them',()=>{
  for(const [i,j] of [[16,-9],[5,-3],[-10,-1]]){
    const a=fieldOf(tileAt(i,j)),east=fieldOf(tileAt(i+1,j)),south=fieldOf(tileAt(i,j+1)),N=SHORE.size
    for(let k=0;k<N;k++){
      assert.equal(a.data[k*N+N-1],east.data[k*N],`${i},${j} east seam texel ${k}`)
      assert.equal(a.data[(N-1)*N+k],south.data[k],`${i},${j} south seam texel ${k}`)
    }
  }
  // Only strips within the margin come along, cut to it, x from the tile's own middle.
  for(const [a,b,c,d] of nearStrips(coast,16,-9)){
    assert.ok(a>=-150-SHORE.margin&&b<=150+SHORE.margin&&a<b)
    assert.ok(c>=-9*300-150-SHORE.margin&&d<=-9*300+150+SHORE.margin&&c<d)
    assert.ok(a<-150||b>150||c<-9*300-150||d>-9*300+150,'a neighbour\'s, not the tile\'s own')
  }
})

test('B1728 the shore stays within a metre of the mapped strips and keeps their water',()=>{
  const t=tileAt(16,-9),field=fieldOf(t)
  const inStrip=(x,z)=>t.sea.some(([a,b,c,d])=>x>=t.x+a&&x<t.x+b&&z>=c&&z<d)
  let checked=0
  for(let x=t.x-149;x<t.x+149;x+=1.7)for(let z=t.z-149;z<t.z+149;z+=1.3){
    const d=shoreAt(field,x,z),wet=inStrip(x,z)
    // Far enough from every strip edge, the smooth shore says the same as the strips.
    const clear=[[1.2,0],[-1.2,0],[0,1.2],[0,-1.2],[.9,.9],[-.9,.9],[.9,-.9],[-.9,-.9]].every(([u,v])=>inStrip(x+u,z+v)===wet)
    if(!clear)continue
    assert.equal(d<0,wet,`${x.toFixed(1)},${z.toFixed(1)}: ${d}`);checked++
  }
  assert.ok(checked>10000)
})

test('B1728 a beach is soft and a harbour quay hard, and the sand is painted only on the soft shore',()=>{
  assert.equal(softAt(4745,-2805),1,'Pirita, south of the river')
  assert.equal(softAt(4880,-3060),0,'the Pirita sailing centre\'s quay')
  assert.equal(softAt(-2908,-410),1,'Stroomi')
  assert.equal(softAt(1500,-1010),0,'the basin by Linnahall')
  assert.equal(softAt(-100,-1700),0,'Noblessner')
  // Sea north of z = 0 (and of z = −900): a tile on open coast round 0,0, another in the harbour round 1500,−750.
  const open=shoreField([[-200,200,-200,0]],-150,-150,{near:false})
  const quay=shoreField([[1300,1700,-1000,-900]],1350,-1050,{near:false})
  assert.ok(Math.abs(shoreAt(open,0,0))<.15)
  const N=SHORE.size
  assert.equal(softField(open)[64*N+128],255,'water off a beach')
  assert.equal(softField(quay)[64*N+128],0,'water off a quay')
  const N2=PAINT.size,at=(p,i,j)=>[...p.data.slice((j*N2+i)*4,(j*N2+i)*4+3)]
  const grass='0'.repeat(SIDE*SIDE),sandy=groundPaint(grass,-150,-150,[],open),plain=groundPaint(grass,-150,-150,[])
  // Row 65 lies 2.3 m inland of the line, row 72 some 19 m.
  const sand=[0xc9,0xb8,0x9b],dist=c=>Math.hypot(...c.map((v,k)=>v-sand[k]))
  assert.ok(dist(at(sandy,40,65))<dist(at(plain,40,65))-40,'sand by the water '+at(sandy,40,65))
  assert.equal(differ(at(sandy,40,72),at(plain,40,72)),0,'the cover beyond the strip')
  // Row 22 of the harbour tile lies 1.5 m inland of its quay.
  assert.equal(differ(at(groundPaint(grass,1350,-1050,[],quay),40,22),at(groundPaint(grass,1350,-1050,[]),40,22)),0,'no sand on a quay')
})

// How many bytes two arrays differ in (assert.deepEqual on big arrays costs a lot of memory when they differ).
const differ=(a,b)=>{if(a.length!==b.length)return Infinity;let n=0;for(let k=0;k<a.length;k++)if(a[k]!==b[k])n++;return n}

test('B1728 the ground job works the shore out with the paint, the same in a worker as on the page',async()=>{
  const {groundJob}=await import('../public/ground-job-rules.js')
  const t=tileAt(-10,-1),sea={rects:strips(t),near:true},x0=t.x-150,z0=t.z-150
  const job={cover:null,x0,z0,roads:[],heights:null,side:16,sea}
  const page=groundJob(job),worker=groundJob(structuredClone(job)),field=shoreField(sea.rects,x0,z0)
  assert.equal(differ(page.shore.data,field.data),0,'the field as shoreField makes it')
  assert.equal(differ(worker.shore.data,field.data),0,'and after the copy to the worker')
  assert.equal(differ(worker.soft,softField(field)),0)
  assert.equal(differ(worker.data,page.data),0)
  assert.equal(differ(page.data,groundPaint(null,x0,z0,[],field).data),0,'the sand by that same field')
  assert.ok(differ(page.data,groundPaint(null,x0,z0,[]).data)>100,'Stroomi has sand')
  // A field already worked out is used, not made again; a tile with no sea round it gets none.
  const again=groundJob({...job,sea:null,shore:field})
  assert.equal(again.shore,null);assert.equal(differ(again.data,page.data),0)
  assert.equal(groundJob({...job,sea:null}).shore,null)
})

test('B1728 only the coast is worked out: open sea and dry land are filled at once',()=>{
  const water=shoreField([[-500,500,-500,500]],-150,-150),land=shoreField([],-150,-150)
  assert.ok(water.data.every(v=>v===0));assert.ok(land.data.every(v=>v===255))
})
