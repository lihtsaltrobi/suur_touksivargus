// B1177 (M109): the residents' days (public/resident-rules.js) and their packed ways (tools/pack-residents.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {people,where,planOf,walkOf,mapOf,spotOn,setOut,lightOn,lineAt,partOf,startle,step,spotOf,hold,perMinute,porch}=await import('../public/resident-rules.js')
const {cityMinutes,dayMs,cityEpoch}=await import('../public/clock.js')
const {weekday}=await import('../public/piro-rules.js')
const {runSpeed}=await import('../public/startle-rules.js')
const {inside}=await import('../public/shapes.js')

const byId=id=>people.find(r=>r.id===id),mins=t=>{const [h,m]=t.split(':');return +h*60+ +m}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const dt=dayMs/1440/1000 // real seconds in a city minute

test('about ten made-up people, each with a home, a week without a gap and a line for each time of day',()=>{
  assert.ok(people.length>=8&&people.length<=12);assert.equal(new Set(people.map(r=>r.name)).size,people.length)
  for(const r of people){
    const m=mapOf(r.id);assert.equal(m.places.home.kind,'door')
    for(const d of [1,2,3,4,5,6,7]){
      const plan=planOf(r,d);assert.equal(plan[0].t,0);assert.equal(plan[0].place,'home');assert.equal(plan.at(-1).place,'home',r.id+' sleeps at home')
      plan.forEach((s,i)=>{
        assert.ok(m.places[s.place],r.id+' '+s.place);assert.equal(m.places[s.place].kind==='door',s.act==='in',r.id+' '+s.place+' '+s.act)
        if(i){assert.notEqual(s.place,plan[i-1].place);assert.ok(s.t+walkOf(r,plan[i-1].place,s.place)+15<(plan[i+1]?.t??1440),r.id+' '+d+': no time at '+s.place)}
      })
    }
    assert.notDeepEqual(planOf(r,3),planOf(r,6),'the weekend differs')
    for(const k of ['hommik','paev','louna','ohtu','vaba'])assert.ok(r.lines[k]?.length>8&&r.lines[k].length<90,r.id+' '+k)
    assert.equal(lineAt(r,mins('8:00'),2),r.lines.hommik);assert.equal(lineAt(r,mins('8:00'),6),r.lines.vaba);assert.ok(lineAt(r,mins('19:00'),6,1))
  }
  assert.deepEqual(['5:00','10:30','12:00','15:00','20:00','1:00'].map(t=>partOf(mins(t))),['hommik','paev','louna','paev','ohtu','ohtu'])
})
test('a whole day at speed: the places in order, a stay at each, never a step longer than a walk',()=>{
  for(const r of people)for(const d of [2,6]){
    const seen=[],real=.5;let was=null,act=0
    for(let m=0;m<1440;m+=real/dt){
      const q=where(r,m,d)
      if(q.inside||!q.walking||q.act){if(seen.at(-1)?.place!==q.place)seen.push({place:q.place,stay:0});seen.at(-1).stay+=real/dt}
      if(was&&!(was.inside||q.inside))assert.ok(gap(was,q)<=Math.max(r.v,.9)*real+.02,`${r.id} ${d} ${(m/60).toFixed(2)}: ${gap(was,q).toFixed(2)} m`)
      if(q.act&&!q.inside)act++
      was={...q}
    }
    assert.deepEqual(seen.map(s=>s.place),planOf(r,d).map(s=>s.place),r.id)
    assert.ok(seen.every(s=>s.stay>14),r.id);assert.ok(act>100)
  }
})
test('in and out by the door: the last step out of sight lies inside the house',()=>{
  const r=byId('endel'),t=mins('15:30')+walkOf(r,'peatus','home'),on=where(r,t-.05,2),there=where(r,t+.05,2),home=mapOf('endel').places.home
  assert.ok(on.walking&&!on.inside&&there.inside);assert.ok(gap(on,home)>1.5&&gap(on,home)<2.1)
})
test('two pages with the same clock have them at the same spot; over midnight they sleep on',()=>{
  const a={},b={}
  for(let k=0;k<400;k++){
    const now=cityEpoch+5e9+k*777123,m=cityMinutes(now),d=weekday(now)
    for(const r of people){where(r,m,d,a);where(r,cityMinutes(now),weekday(now),b);assert.deepEqual(a,b)}
  }
  for(const r of people)for(let d=1;d<8;d++)assert.ok(where(r,1439.9,d).inside&&where(r,.1,d%7+1).inside)
})
test('the stall stands out through lunch and is gone at night; the light at home burns in the evening dark',()=>{
  const l=byId('leida');assert.deepEqual(['6:00','9:00','12:30','15:00','20:00'].map(t=>setOut(l,'lett',mins(t),2)),[false,true,true,true,false])
  assert.deepEqual(['3:00','12:00','17:00','21:30','23:00'].map(t=>lightOn(l,mins(t),2)),[false,false,false,true,false])
  assert.ok(lightOn(byId('riina'),mins('3:30'),2)&&!lightOn(byId('riina'),mins('4:30'),2))
})
// Drives one resident off the plan as residents.js does. dangers: [from, to] city minutes with a shot every 6 s.
function live(r,from,to,scare,unseen){
  let s=null,shot=0,was=null;const stops=[],q={},real=.1
  for(let m=from;m<to;m+=real/dt){
    const now=m*dt;where(r,m,2,q)
    const o=s?spotOf(r,s):q
    if(m>=scare[0]&&m<scare[1]&&now>=shot&&!(q.inside&&!s)){s=startle(r,s||q,o.x+3,o.z+2,now);shot=now+6}
    s=step(r,s,q,now,real,unseen)
    const at=s?spotOf(r,s):{...q}
    if(was&&!unseen&&(s||!q.inside))assert.ok(gap(at,was)<=runSpeed*real+.36,(m/60).toFixed(2)+': '+gap(at,was))
    if(!s&&!q.walking&&m>scare[1]&&stops.at(-1)!==q.place)stops.push(q.place)
    was=q.inside&&!s?null:{x:at.x,z:at.z}
  }
  return {s,stops}
}
test('a danger from 08:10 to 12:20 leads to lunch, not to the work missed',()=>{
  for(const id of ['endel','leida','aino','hilja','volli']){
    const r=byId(id),lunch=where(r,mins('12:55'),2).place,end=planOf(r,2).find(s=>s.t>mins('12:55')).t
    for(const unseen of [undefined,()=>true]){
      const {s,stops}=live(r,mins('8:00'),end,[mins('8:10'),mins('12:20')],unseen)
      assert.equal(s,null,id);assert.equal(stops[0],lunch,id+': '+stops)
    }
  }
})
test('one who is frightened runs away from it along a way of their own and catches up with the plan on foot',()=>{
  const r=byId('leida'),m0=mins('9:00'),q=where(r,m0,2,{}),from={x:q.x+4,z:q.z}
  let s=startle(r,q,from.x,from.z,0),t=0
  for(;t<4;t+=.05)s=step(r,s,q,t,.05)
  assert.ok(gap(spotOf(r,s),from)>12,'ran '+gap(spotOf(r,s),from))
  let n=0;while(s&&n++<4000){t+=.05;s=step(r,s,where(r,m0+t/dt,2,{}),t,.05)}
  assert.equal(s,null);assert.ok(t<30,'back after '+t+' s')
  // While they walk: held by a talk, then faster than the plan until they are with it.
  const w=where(r,mins('6:20'),2,{});assert.ok(w.walking)
  s=hold(w,0,5,'talk');t=0;while(s&&t<60){t+=.05;s=step(r,s,where(r,mins('6:20')+t/dt,2,{}),t,.05)}
  assert.equal(s,null);assert.ok(t>5&&t<16,'with the plan again after '+t+' s')
  // Nobody runs into a house: a run ends before the door.
  const near=where(r,mins('6:00')+walkOf(r,'home','lett')*.05,2,{});s=startle(r,near,near.x+near.dx*6,near.z+near.dz*6,0)
  for(t=0;t<4.5;t+=.05)s=step(r,s,near,t,.05)
  assert.ok(s.d>=porch-1e-6)
})
test('every way of every one of them is free of houses, and along no street',async()=>{
  const {data}=await import('../server/geo.mjs'),tiles=new Map(),pick=(x,z)=>{const k=Math.round(x/300)+','+Math.round(z/300);if(!tiles.has(k))tiles.set(k,data('tile',...k.split(',').map(Number)).then(t=>(t.blocks||[]).filter(b=>b.line?.length>2).map(b=>{const X=b.line.map(p=>p[0]),Z=b.line.map(p=>p[1]);return {...b,minX:Math.min(...X),maxX:Math.max(...X),minZ:Math.min(...Z),maxZ:Math.max(...Z)}})));return tiles.get(k)}
  const hit=(list,x,z)=>list.find(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ&&inside(b,x,z,.3))
  let metres=0
  for(const r of people){
    const m=mapOf(r.id)
    for(const w of m.list){
      const doors=[m.places[w.from].kind==='door'?porch:0,m.places[w.to].kind==='door'?porch:0]
      for(let d=doors[0];d<w.length-doors[1];d+=.4){const {x,z}=spotOn(w,d);metres+=.4;assert.ok(!hit(await pick(x,z),x,z),`${r.id} ${w.key} at ${d.toFixed(1)} m: ${x.toFixed(1)},${z.toFixed(1)}`)}
    }
    for(const k in m.places){const q=m.places[k];if(k!=='home'&&q.kind!=='door')for(const s of [-1,0,1])assert.ok(!hit(await pick(q.x,q.z),q.x+Math.cos(q.front)*s,q.z-Math.sin(q.front)*s),r.id+' '+k)}
  }
  assert.ok(metres>5000)
})
