import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ownWater,tallinn} from '../server/water.mjs'
import {deckLine,railDeck,wetSpan,quantile,nameOf,trim,rampLength,lengthOf,footClear,roadClear,simplify} from '../tools/bridge-decks.mjs'
import {prepare} from '../public/grades.js'
import {deckPieces} from '../public/piers.js'
import {data,E,N} from '../server/geo.mjs'

const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const decks=JSON.parse(readFileSync(new URL('../server/bridge-decks.json',import.meta.url))).fixes

test('B1606: only Tallinn keeps the bundled water, Tartu and the other towns take the on-demand water',()=>{
  const bundled={'0,0':[[[0,0,1,0,1,1]]],'392,384':[[[0,0,1,0,1,1]]]}
  assert.equal(ownWater(0,0,index,bundled),true) // the office
  assert.equal(ownWater(0,0,index,{}),true) // a dry Tallinn city tile
  assert.equal(ownWater(393,383,index,bundled),false) // Tartu by Kaarsild: a city tile, but not Tallinn
  assert.equal(ownWater(392,384,index,bundled),false) // a Tartu tile with bundled ponds too
  assert.equal(ownWater(-60,49,index,bundled),false) // the next town west
  assert.equal(ownWater(200,300,{},{}),false) // the country
  assert.ok(tallinn>13000&&tallinn<18500) // Tallinn's tiles reach 13 km, the next bundled town starts at 18.5 km
})

// No upstream service is asked in a test.
async function offline(fn){
  const was=process.env.OFFLINE
  process.env.OFFLINE='1'
  try{return await fn()}finally{if(was===undefined)delete process.env.OFFLINE;else process.env.OFFLINE=was}
}
test('B1606: a Tartu tile sends no bundled ponds and its /water falls back to them only when upstream is out',()=>offline(async()=>{
    assert.deepEqual((await data('tile',392,384)).ponds,[])
    const w=await data('water',392,384)
    assert.equal(w.src,'fallback')
    assert.ok(w.ponds.length>0)
    assert.equal(await data('water',393,383),null) // no bundled water there and nothing upstream
    assert.deepEqual(await data('water',0,0),{ponds:[],src:'bundled'})
}))

// A straight bridge from x 0 to 60 over a river between x 10 and 50 at 30 m, banks at 34 m.
const line=[[0,0],[60,0]],isWet=x=>x>10&&x<50
test('B1606: a deck runs from bank to bank with a camber, lifted where it would stand too low over the water',()=>{
  const d=deckLine({line,ends:[34,34],water:30,ground:()=>30,isWet:(x)=>isWet(x)})
  assert.equal(d.line[0][2],34);assert.equal(d.line.at(-1)[2],34) // its ends at the banks: the ramps meet them
  assert.equal(d.lift,0)
  const mid=d.line.find(p=>p[0]===30)[2]
  assert.ok(Math.abs(mid-34-.72)<.01,String(mid)) // 1.2 % of 60 m
  assert.ok(d.clear>=4,String(d.clear))
  // An arch rises more.
  assert.ok(deckLine({line,ends:[34,34],water:30,ground:()=>30,isWet,arch:true}).line.find(p=>p[0]===30)[2]>mid+1)
  // Low banks: the road bridge is lifted to stand 2.5 m over the water, a footbridge 1.5 m.
  const low=deckLine({line,ends:[30.5,30.5],water:30,ground:()=>30,isWet})
  assert.ok(low.lift>0&&low.clear>=roadClear-.05,JSON.stringify(low))
  assert.equal(low.line[0][2],30.5)
  const foot=deckLine({line,ends:[30.5,30.5],water:30,ground:()=>30,isWet,foot:true})
  assert.ok(foot.clear>=footClear-.05&&foot.lift<low.lift)
  // The game's blurred ground over the water counts too: its water is drawn on it.
  const game=deckLine({line,ends:[34,34],water:30,ground:()=>34,isWet})
  assert.ok(game.line.find(p=>p[0]===30)[2]>=34+.23+.65)
})

test('B1606: the helpers: wet span, water level, names, ramps, rail decks',()=>{
  assert.deepEqual(wetSpan(line,isWet),{wet:39,first:11,last:49,length:60})
  assert.equal(quantile([33,31,30,30.5,40],.2),30.5)
  assert.equal(quantile([NaN],.2),null)
  const outline={name:'Kaarsild',arch:true,line:[[20,-5],[40,-5],[40,5],[20,5],[20,-5]]},way={name:'Turusild',arch:false,line:[[0,8],[60,8]]}
  assert.equal(nameOf(line,[way,outline]).name,'Kaarsild')
  assert.equal(nameOf(line,[way]).name,'Turusild')
  assert.equal(nameOf(line,[{...way,line:[[0,40],[60,40]]}]),null)
  assert.deepEqual(trim([[0,0],[10,0],[10,10]],4),[[4,0],[10,0],[10,10]])
  assert.equal(lengthOf(trim([[0,0],[6,0]],4)),5) // at least 5 m kept
  assert.equal(rampLength(.1),20);assert.equal(rampLength(3),42);assert.equal(rampLength(20),150)
  assert.equal(railDeck([33,34],30),34);assert.equal(railDeck([31,31],30),32.5)
  // A straight level run is its two ends, a camber keeps enough points to stay within 2 cm.
  assert.deepEqual(simplify([[0,0,5],[5,0,5],[10,0,5],[15,0,5]]),[[0,0,5],[15,0,5]])
  const arc=Array.from({length:21},(_,k)=>[k*5,0,30+4*(k/20)*(1-k/20)]),kept=simplify(arc)
  assert.ok(kept.length>3&&kept.length<21,String(kept.length))
  for(const [x,,h] of arc){const k=kept.findIndex(p=>p[0]>=x),[a,b]=[kept[Math.max(0,k-1)],kept[k]],f=b[0]===a[0]?0:(x-a[0])/(b[0]-a[0]);assert.ok(Math.abs(a[2]+(b[2]-a[2])*f-h)<=.02+1e-9)}
})

test('B1606: a deck over water never stands on a wall, the river flows under it',()=>{
  const g=water=>prepare([{kind:'deck',id:'d',width:8,blend:[0,0],water,line:[[0,0,5],[40,0,5]]}],0)[0]
  const t={ways:[],rails:[],grades:[]}
  const dry=deckPieces(t,g(false),()=>2),wet=deckPieces(t,g(true),()=>2)
  assert.ok(dry.some(p=>p.wall))
  assert.ok(wet.length&&!wet.some(p=>p.wall))
  assert.ok(wet.every(p=>p.slab<=p.gap-.6+1e-9))
})

test('B1606: the named Tartu bridges stand over Emajõgi, their ends at the banks and ramps up to them',async()=>{
  for(const name of ['Kaarsild','Vabadussild','Rahu sild','Sõpruse sild','Kroonuaia sild','Turusild','Ihaste sild']){
    const mine=decks.filter(f=>f.name===name&&f.town==='Tartu')
    assert.ok(mine.length,name)
    for(const f of mine){
      const [deck,...ramps]=f.lines
      assert.equal(deck.kind,'deck');assert.equal(deck.water,true);assert.deepEqual(deck.blend,[0,0])
      assert.ok(f.water>30&&f.water<33,name+' water '+f.water) // Emajõgi through Tartu, EH2000
      assert.ok(f.clear>=3,name+' clear '+f.clear)
      // The middle third of the deck stands at least 3 m over the water, no deck more than 12 m.
      const H=deck.line.map(p=>p[2]),n=H.length
      assert.ok(H.slice(Math.floor(n/3),Math.ceil(2*n/3)).every(h=>h-f.water>=3&&h-f.water<12),name+' '+H)
      // Each end at least at its bank, and a ground ramp from each end at the deck's height there.
      for(const [k,end] of [[0,deck.line[0]],[1,deck.line.at(-1)]]){
        assert.ok(end[2]>=f.banks[k]-.01,name+' end '+end[2]+' bank '+f.banks[k])
        assert.ok(ramps.some(r=>r.kind==='ground'&&Math.abs(r.line[0][2]-end[2])<.01&&Math.hypot(r.line[0][0]-end[0],r.line[0][1]-end[1])<8),name+' ramp at end '+k)
      }
    }
  }
  // Kaarsild is an arch: its middle rises over its banks.
  const kaar=decks.find(f=>f.name==='Kaarsild').lines[0].line
  assert.ok(Math.max(...kaar.map(p=>p[2]))>kaar[0][2]+1.5)
  // The tile under it gets its deck with the other measured lines.
  const [e,n]=kaar[Math.floor(kaar.length/2)],tile=await offline(()=>data('tile',Math.round((e-E)/300),Math.round((N-n)/300)))
  assert.ok(tile.grades.some(g=>g.kind==='deck'&&g.water&&g.id.startsWith('tartu-kaarsild')))
})
