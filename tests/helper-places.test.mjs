// B2258: where in the towns somebody asks for help, how far from every stop and from each other, and that it is another
// person each time (public/helper-rules.js, helper-places.js, helper-folk.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {places,themes,apart,stray,offStop,offStation,calm,slot,stay,troublesAt,personAt,nameAt,guestAt,placeAt} from '../public/helper-rules.js'
import {names,guests,others,ways,lookOf,wayOf} from '../public/helper-folk.js'
import {keysNear,parse,slotAt,bornOf,endOf,cellAt,middle,seedOf,present,CARE,keyOf} from '../public/shared-people-rules.js'
import {kinds,caring,wishes,suspects,mateOf,voiced} from '../public/favours-rules.js'
import {inTallinn} from '../public/chores-rules.js'
import {cityMinutes,dayMs} from '../public/clock.js'
import {stops as rail,second} from '../public/rail-stops.js'
import {terminals} from '../public/coach-rules.js'

const read=f=>readFileSync(new URL('../server/'+f,import.meta.url)),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const stops=[...JSON.parse(gunzipSync(read('transit.json.gz'))).stops,...JSON.parse(read('coach.json')).stops,...JSON.parse(read('ski-bus.json')).stops].map(([x,z])=>({x,z}))
const T0=Date.UTC(2026,11,29,18),nearest=(q,l)=>Math.min(...l.map(s=>gap(s,q)))
const see=110 // how far off they are drawn (care.js, favours.js)

test('no two places are in sight of each other, wherever somebody stands at them',()=>{
  assert.ok(places.length>=70&&places.filter(q=>inTallinn(q.x,q.z)).length>=50,places.length)
  for(const a of places)for(const b of places)if(a.i<b.i)assert.ok(gap(a,b)>=apart,[a.x,a.z,b.x,b.z].join())
  assert.ok(apart>=2*see+2*stray)
})
test('nobody asks where one waits: not at a stop, a platform or a station, nor in front of Toompuiestee 35',()=>{
  assert.ok(stops.length>1500&&rail.length>40)
  for(const q of places){
    assert.ok(nearest(q,stops)>=offStop+stray,'stop '+q.x+','+q.z)
    assert.ok(nearest(q,[...rail,...second,...terminals])>=offStation+stray,'station '+q.x+','+q.z)
    assert.ok(gap(q,calm)>calm.r+stray)
  }
})
test('a place has troubles that fit it, all of them somewhere, and stands inside one tile',()=>{
  const seen=new Set()
  for(const q of places){
    assert.ok(q.kinds.length>=2&&q.kinds.every(k=>themes[q.theme].includes(k)&&(caring.includes(k)||kinds[k])),q.theme+' '+q.kinds)
    for(const k of q.kinds)seen.add(k)
    assert.equal(placeAt(...cellAt('c',q.x,q.z)),q);assert.deepEqual(middle('c',q.cx,q.cz),{x:q.x,z:q.z})
    for(const v of [q.x,q.z])assert.ok(Math.abs(v-Math.round(v/300)*300)<=150-stray)
  }
  assert.deepEqual([...seen].sort(),[...Object.keys(kinds),...caring].sort());assert.equal(new Set(Object.keys(themes).map(t=>places.some(q=>q.theme===t))).size,1)
})
test('somebody comes in the morning and somebody in the evening, for a third of a day; after them nobody for minutes',()=>{
  let there=0,n=0
  for(const q of places)for(let t=T0;t<T0+dayMs;t+=71e3){
    const [k]=keysNear('c',q.x,q.z,1,t);n++;if(!k)continue
    there++;const p=parse(k),from=bornOf('c',q.cx,q.cz,p.n),h=cityMinutes(from)/60
    assert.ok(t>=from&&t<endOf('c',q.cx,q.cz,p.n));assert.ok(h>=7.4&&h<=11.6||h>=19.4&&h<=23.6,'comes at '+h)
  }
  assert.ok(Math.abs(there/n-CARE*stay/slot)<.09,there/n);assert.ok(slot-stay>=7*60e3)
  // There is somebody somewhere at any time but the change itself.
  const T=places.filter(q=>inTallinn(q.x,q.z)),count=[];for(let t=T0;t<T0+dayMs;t+=60e3)count.push(T.filter(q=>keysNear('c',q.x,q.z,1,t).length).length)
  assert.ok(count.filter(c=>c>=8).length>count.length*.8,count.join())
})
test('no two of one name at once, ten met one after another are ten people, and the next one at a place is another',()=>{
  const all=[...names,...guests,...others.m,...others.w].map(q=>q.n);assert.equal(new Set(all).size,all.length);assert.ok(names.length>=2*places.length)
  assert.ok(new Set(names.map(q=>JSON.stringify(lookOf(q)))).size>names.length*.95,'faces and clothes')
  for(const sex of ['w','m'])for(const age of ['y','m','o'])assert.ok(names.filter(q=>q.sex===sex&&q.age===age).length>=30)
  for(let t=T0;t<T0+3*dayMs;t+=97e3){
    const now=places.flatMap(q=>{const n=slotAt('c',q.cx,q.cz,t);return [nameAt(q,n).n,...q.kinds.includes('photo')?[guestAt(q,n).n]:[]]})
    assert.equal(new Set(now).size,now.length)
  }
  // A walk from place to place, three minutes from one to the next, there and back.
  const city=places.filter(q=>gap(q,{x:621,z:124})<4000),last=[]
  for(let i=0;i<200;i++){
    const q=city[i%city.length],n=slotAt('c',q.cx,q.cz,T0+i*180e3),who=nameAt(q,n).n
    assert.ok(!last.slice(-9).includes(who),who);last.push(who)
    const a=nameAt(q,n),b=nameAt(q,n+1);assert.ok(a.n!==b.n&&JSON.stringify(lookOf(a))!==JSON.stringify(lookOf(b)))
  }
  // Of everybody met about as many are women as men, and all ages come.
  const met=places.flatMap(q=>[0,1,2,3].map(d=>nameAt(q,1309100+d)));for(const s of ['w','m'])assert.ok(met.filter(q=>q.sex===s).length>met.length*.4)
})
test('another trouble comes each time, in words that fit who says them',()=>{
  const s={h:10,to:18,season:'summer',rain:0,cloud:0,wind:1,city:true,town:true,water:true},first={};let same=0,n=0
  for(const q of places)for(let i=0;i<12;i++){
    const k=keyOf('c',q.cx,q.cz,i),l=wishes(k,s);assert.ok(l.length,'nothing to ask at '+q.theme+' '+q.kinds)
    first[l[0]]=(first[l[0]]||0)+1;n++;if(i>1&&wishes(keyOf('c',q.cx,q.cz,i-2),s)[0]===l[0])same++
    for(const kind of l){
      const w=personAt(q,i,kind);assert.equal(w.way.sex,w.sex);assert.ok(!w.way.age||w.way.age.includes(w.age));assert.equal(w.look.model,w.sex==='w'?1:0)
      assert.ok(!/[{}]/.test(JSON.stringify([w.way.lines,w.way.later,w.way.thanks,w.way.say.answers||''])));assert.ok(w.who.endsWith(w.n))
      if(w.title==='Vanaproua'||kind==='cross'||kind==='home')assert.equal(w.age,'o')
    }
  }
  assert.ok(same<n*.3,'the same again '+same+' of '+n);assert.ok(Math.max(...Object.values(first))<n*.2,JSON.stringify(first))
  for(const kind of [...Object.keys(kinds),...caring])for(const sex of ['w','m'])assert.ok(wayOf(kind,{sex,age:'o'}),kind+' '+sex)
})
test('a line is recorded in one voice, the one of whoever says it',()=>{
  const by=new Map();for(const {text,voice} of voiced){assert.ok(voice==='w'||voice==='m');assert.equal(by.get(text)??voice,voice,text);by.set(text,voice)}
  for(const [kind,l] of Object.entries(ways))for(const w of l)for(const t of [...w.lines,w.later])assert.equal(by.get(t),w.sex,kind+': '+t)
  for(let i=0;i<50;i++){const m=mateOf(seedOf('c:1,1:'+i));assert.equal(m.look.model,0);for(const q of suspects(i*7919))assert.equal(q.look.model,q.sex==='w'?1:0)}
})
