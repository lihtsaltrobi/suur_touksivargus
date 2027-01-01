// B1394: the ferries' timetable and the yacht harbours.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {sailing,moored,outline,aboard,period,dwells,jetties,yachts,ferries,cruise} from '../public/ships-rules.js'

const coast=JSON.parse(gunzipSync(readFileSync(new URL('../server/coast.json.gz',import.meta.url))))
const sea=(x,z)=>{
  const i=Math.round(x/300),j=Math.round(z/300)
  return (coast[i+','+j]||[]).some(([a,b,u,v])=>x-i*300>=a&&x-i*300<=b&&z>=u&&z<=v)
}
const edge=(s,grow=0)=>{
  const o=outline(s,grow),list=[]
  o.forEach((q,i)=>{const n=o[(i+1)%o.length];for(let k=0;k<10;k++)list.push([q[0]+(n[0]-q[0])*k/10,q[1]+(n[1]-q[1])*k/10])})
  return list
}
const turned=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
test('no ferry runs aground and no two ships touch, all through the timetable',()=>{
  for(let t=0;t<period;t+=6){
    const list=sailing(t),all=[...list,...moored('winter'),...moored('summer')]
    for(const s of list){
      assert.ok(edge(s,-2.5).every(q=>sea(...q)),s.name+' '+s.doing+' '+t)
      for(const o of all)if(o!==s&&Math.hypot(o.x-s.x,o.z-s.z)<200)assert.ok(!edge(s).some(q=>aboard(o,...q,5)),s.name+' × '+o.name+' '+t)
    }
  }
  for(const season of ['winter','summer'])for(const s of moored(season))assert.ok(edge(s,-2.5).every(q=>sea(...q)),s.name)
})
test('a ship moves and turns smoothly, also over the end of the timetable',()=>{
  let before=sailing(-1)
  for(let t=0;t<=period+30;t++){
    const now=sailing(t)
    now.forEach((s,i)=>{
      const o=before[i],went=Math.hypot(s.x-o.x,s.z-o.z)
      assert.ok(went<=cruise+.2,s.name+' jumps '+went+' at '+t);assert.ok(Math.abs(went-(s.speed+o.speed)/2)<.6,s.name+' '+s.doing+' '+went+' '+s.speed)
      assert.ok(turned(s.a,o.a)<.1,s.name+' '+s.doing+' spins at '+t)
    })
    before=now
  }
})
test('everyone sees the same ships, some of them always in harbour, and they back in to their own quay',()=>{
  assert.deepEqual(sailing(1234),sailing(1234));assert.deepEqual(sailing(77).map(s=>[s.x,s.z]),sailing(77+period).map(s=>[s.x,s.z]))
  let most=0
  for(let t=0;t<period;t+=10){
    const list=sailing(t),home=list.filter(s=>s.doing==='kai').length;most=Math.max(most,home)
    for(const s of list){assert.equal(s.astern,s.doing==='saabub');assert.ok(s.leaves>=0&&s.leaves<=period);if(s.doing==='kai')assert.equal(s.speed,0)}
  }
  assert.equal(most,ferries.length);assert.ok(dwells.every(d=>d>600&&d<period*.6))
  assert.equal(moored('winter').some(s=>s.kind==='icebreaker'),true);assert.equal(moored('summer').some(s=>s.kind==='icebreaker'),false)
})
test('every yacht lies in the water clear of the jetties and of the others, and few are left in winter',()=>{
  // Tallinn's; Kärdla's harbour is in tests/kardla.test.mjs, the sea of this test ends before it.
  for(const name of Object.keys(jetties).filter(k=>k!=='paadimaja'&&k!=='kardla')){
    const summer=yachts(name,'summer'),winter=yachts(name,'winter')
    assert.ok(summer.length>=20&&summer.length<=84,name+' '+summer.length);assert.ok(winter.length<summer.length/2)
    for(const b of summer){assert.ok(sea(b.x,b.z),name);for(const o of summer)if(o!==b)assert.ok(Math.hypot(o.x-b.x,o.z-b.z)>2,name)}
  }
})
