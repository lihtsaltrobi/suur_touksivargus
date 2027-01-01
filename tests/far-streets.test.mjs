import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {data}=await import('../server/geo.mjs')
const {network,edgeBetween,drive}=await import('../public/traffic.js')
const {unpack,round}=await import('../public/rounds.js')
const {bendsOn}=await import('../public/curve-rules.js')
const {STRETCH}=await import('../public/jams-rules.js')

test('B1441: a tile knows the streets two tiles around, joined to its own, so nearly every car has a round',async()=>{
  // Kristiine in Tallinn and the middle of Rakvere.
  for(const [i,j] of [[-8,5],[310,27]]){
    const t=await data('tile',i,j),beyond=t.beyond.map(unpack),nodes=network([...t.ways,...t.reach,...beyond]);let cars=0,rounds=0
    assert.ok(beyond.some(w=>w.line.some(([x,z])=>Math.max(Math.abs(x-i*300),Math.abs(z-j*300))>500)),'two tiles away')
    const own=new Set([...t.ways,...t.reach].flatMap(w=>w.line.map(String)));assert.ok(beyond.filter(w=>w.line.some(p=>own.has(String(p)))).length>3,'shared points')
    // B2425: where road-art.js starts a car: on a straight piece of its own, or after a while of a bend's short ones.
    for(const w of t.ways)for(let k=1,bent=0;k<w.line.length;k++){
      const [a,b]=[w.line[k-1],w.line[k]],len=Math.hypot(a[0]-b[0],a[1]-b[1]);bent=bendsOn(w.line,k-1)?bent+len:len
      if(len<=18&&bent<STRETCH*1.5)continue
      bent=0;if(w.width<5||Math.max(Math.abs(a[0]-i*300),Math.abs(a[1]-j*300))>140)continue
      cars++;if(round(nodes,edgeBetween(nodes,a,b),a,k,5,320))rounds++
    }
    assert.ok(cars>8&&rounds/cars>.85,rounds+' of '+cars)
  }
})
test('B1441: on a main road through the fields a car drives on out of sight',async()=>{
  const i=200,j=207,t=await data('tile',i,j),nodes=network([...t.ways,...t.reach,...t.beyond.map(unpack)]),w=t.ways.find(w=>w.width>=5),path=drive(nodes,edgeBetween(nodes,w.line[0],w.line[1]),w.line[0],1,5,320,7)
  const a=path.at(0),b=path.peek(path.ends-.1);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>1000)
})
