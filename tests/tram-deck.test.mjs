import test from 'node:test'
import assert from 'node:assert/strict'
import {prepare,deckAlong,nearest} from '../public/grades.js'
import {datum,deck,road,terrain,footing,tramHeight} from '../public/streets.js'
import {data} from '../server/geo.mjs'

// B1545: trams ride the deck their track runs along, also where the track runs on past the deck's ends and
// wherever the tram came from; a track crossing under a deck keeps to the ground.

// A flat tile at 8 m with a viaduct along z = 0 from x 450 to 750: ramps up to a deck at 16 m between x 550 and 650.
const viaduct=[{kind:'deck',width:10,blend:[10,0],line:[[450,0,8],[550,0,16],[650,0,16],[750,0,8]]}]
const flat=trams=>({x:600,z:0,grid:Array(289).fill(8),grades:prepare(viaduct,datum),ways:[],trams})
const y=h=>h-datum,near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps

test('a tram track along a deck rides it from wherever the tram comes, also past where the track is split',()=>{
  // One track runs on 100 m past the ramp's foot, so the whole line is not on the deck (carrier() fails).
  const along=[[350,1],[700,1]],t=flat([along])
  assert.equal(deckAlong(t.grades,along,500,1)?.kind,'deck')
  assert.ok(near(tramHeight(t,600,1,y(8)),y(16)),'on the deck though the tram was down on the ground')
  assert.ok(near(tramHeight(t,600,1),y(16)),'a tram placed there fresh')
  assert.ok(near(tramHeight(t,500,1,y(8)),y(12)),'half way up the ramp')
  assert.ok(near(tramHeight(t,400,1,y(8)),y(8)),'on the ground past the ramp')
})

test('a tram track crossing under a deck keeps the tram on the ground',()=>{
  const under=[[600,-150],[600,150]],t=flat([under])
  assert.equal(deckAlong(t.grades,under,600,0),null)
  assert.ok(near(tramHeight(t,600,0,y(8)),y(8)),'under the deck')
  assert.ok(near(tramHeight(t,600,0),y(8)),'placed fresh under it')
  assert.ok(near(tramHeight(t,600,-40,y(8)),y(8)))
  // A tram far from any track (a route off its rails) stands where footing() puts it, as before.
  assert.ok(near(tramHeight(flat([]),600,0,y(8)),footing(flat([]),600,0,y(8))))
})

// The real viaduct: Pärnu mnt over the railway at Tehnika (grades.json parnu-tehnika-viaduct), tiles 1,6 to 2,7 and 1,8.
const real=async(i,j)=>{const raw=await data('tile',i,j);return {...raw,x:i*300,z:j*300,grid:String(await data('terrain',i,j)).split(',').map(Number),grades:prepare(raw.grades,datum)}}
test('on the Pärnu mnt viaduct the trams ride at the height of the road beside them',async t=>{
  if(!(await data('terrain',1,7)))return t.skip('no heights without the net')
  let checked=0,high=0
  for(const [i,j] of [[1,7],[1,8],[2,6],[2,7]]){
    const t=await real(i,j),g=t.grades.find(g=>g.id==='parnu-tehnika-viaduct'),pärnu=t.ways.filter(w=>w.name==='Pärnu mnt'&&w.width>=4)
    assert.ok(g,'the deck reaches tile '+i+','+j)
    for(const line of t.trams)for(let k=1;k<line.length;k++){
      const [ax,az]=line[k-1],[bx,bz]=line[k],len=Math.hypot(bx-ax,bz-az)
      for(let d=0;d<len;d+=5){
        const x=ax+(bx-ax)*d/len,z=az+(bz-az)*d/len,p=nearest(g.line,x,z)
        if(Math.abs(x-t.x)>150||Math.abs(z-t.z)>150||p.d>g.half||p.s<1||p.s>g.length-1)continue
        // The Pärnu mnt carriageways beside the track that ride the deck, as streets.js lays them.
        const sides=pärnu.filter(w=>nearest(w.line.map(([u,v])=>[u,v,0,0]),x,z).d<16).map(w=>deck(t,x,z,w)).filter(h=>h!=null)
        assert.ok(sides.length,'a carriageway on the deck beside '+x.toFixed(0)+','+z.toFixed(0))
        const ground=road(t,x,z)??terrain(t,x,z)
        for(const at of [undefined,ground,sides[0]])for(const roadway of sides){
          const h=tramHeight(t,x,z,at)
          assert.ok(Math.abs(h-roadway)<.1,`tram ${h.toFixed(2)} road ${roadway.toFixed(2)} at ${x.toFixed(0)},${z.toFixed(0)} from ${at}`)
        }
        checked++
        if(sides[0]-ground>5)high++
      }
    }
  }
  assert.ok(checked>=100,'points checked '+checked)
  assert.ok(high>=40,'points over 5 m above the ground '+high)
})
