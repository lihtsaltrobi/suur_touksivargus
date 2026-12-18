// B1590: Pudeli-Enn in Jõgeva: his walk on the shared clock (public/enn-rules.js), the empties, and the street rep the
// server grants only next to him, once in 10 minutes and five times a day (server/rep.mjs, server/msg/enn.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {enn,machine,loop,pace,where,isOut,hours,litter,regrow,revive,lying,pick,drained,hand,bag,leavesEmpty,
  reach,gift,dayOf,nearEnn,refused,title,validView,lines,said} from '../public/enn-rules.js'
import {houses,houseOf} from '../public/jogeva-rules.js'
import {within} from '../public/busstation-rules.js'
import {cityMinutes,dayMs} from '../public/clock.js'
import {shopOf,itemOf} from '../public/shop-rules.js'
import {foodOf} from '../public/foods.js'
import {repStore} from '../server/rep.mjs'
import {taara as handler} from '../server/msg/enn.mjs'
import {deeds,counted,fresh,record} from '../public/stats-rules.js'

// A moment the city clock shows hh:mm (the city day is 45 real minutes from noon at the epoch).
const at=(hh,mm=0,day=400)=>{const t0=Date.UTC(2026,0,1)+day*dayMs,m=((hh*60+mm)-720+1440)%1440;return t0+m*dayMs/1440}

test('his loop runs through Jõgeva\'s centre, never through its houses, and passes the machine, the square and the station',()=>{
  assert.equal(enn.name,'Pudeli-Enn');assert.equal(enn.nick,'Korgi-Enn')
  assert.ok(loop.length>500&&loop.length<1200,'a stroll round the centre: '+loop.length)
  assert.ok(loop.period>loop.length/pace)
  const t=at(12)
  for(let s=0;s<loop.period;s+=1){
    const q=where(t+s*1000)
    assert.ok(q,'out at noon')
    assert.ok(Math.abs(q.x-97150)<200&&Math.abs(q.z-74720)<200,'in the centre: '+q.x+','+q.z)
    for(const h of houses)assert.ok(!within(h.line,q.x,q.z),'not inside '+h.name+' at '+q.x.toFixed(1)+','+q.z.toFixed(1))
  }
  const stops=loop.parts.filter(p=>p.at).map(p=>p.what)
  assert.deepEqual(stops,['machine','bin','station'])
  // The machine stands by the supermarket's door, just outside its wall.
  const pood=houseOf('pood'),door=pood.signs[0]
  assert.ok(Math.hypot(machine.x-door.x,machine.z-door.z)<4)
  assert.ok(!within(pood.line,machine.x,machine.z))
  const stand=loop.parts.find(p=>p.what==='machine').at
  assert.ok(Math.hypot(stand.x-machine.x,stand.z-machine.z)<2,'he stands at it')
})

test('every browser and the server put him at the same spot at the same moment; he walks slowly and smoothly',()=>{
  const t=at(8)
  assert.deepEqual(where(t),where(t))
  const a=where(t),b=where(t+loop.period*1000)
  assert.ok(Math.abs(a.x-b.x)<1e-6&&Math.abs(a.z-b.z)<1e-6,'one loop later, at the same spot')
  let prev=where(t)
  for(let k=1;k<600;k++){
    const q=where(t+k*500)
    assert.ok(Math.hypot(q.x-prev.x,q.z-prev.z)<=pace*.5+1e-6,'no jumps')
    prev=q
  }
  // Facing: walking he looks the way he goes (-sin a, -cos a).
  let walked=0
  for(let k=0;k<400;k++){
    const a=where(t+k*2000),b=where(t+k*2000+200)
    if(!a.walking||!b.walking)continue
    const l=Math.hypot(b.x-a.x,b.z-a.z);if(l<.1)continue
    assert.ok(Math.abs(-Math.sin(a.a)-(b.x-a.x)/l)<1e-6&&Math.abs(-Math.cos(a.a)-(b.z-a.z)/l)<1e-6);walked++
  }
  assert.ok(walked>100)
})

test('he is out from 07:00 to 21:00 city time only',()=>{
  assert.equal(isOut(hours.from),true);assert.equal(isOut(hours.to-1),true);assert.equal(isOut(hours.to),false);assert.equal(isOut(3*60),false)
  for(const [hh,out] of [[6,false],[7,true],[12,true],[20,true],[21,false],[23,false],[2,false]]){
    const t=at(hh,5)
    assert.equal(Math.floor(cityMinutes(t)/60),hh)
    assert.equal(!!where(t),out,hh+':05')
  }
})

test('empties: a bottled drink leaves one, a few lie about and come back, the bag holds twelve, giving takes what there is',()=>{
  assert.equal(leavesEmpty(foodOf('purks:limps')),true,'Rabarberilimps is a bottle')
  assert.equal(leavesEmpty(foodOf('kribu:kohv')),false,'coffee in a cup is not')
  assert.equal(itemOf(shopOf('purks'),'limps').look,'soda')
  const e=revive()
  assert.deepEqual(e,{n:0,taken:{}})
  assert.equal(pick(e,0,1000),true);assert.equal(e.n,1)
  assert.equal(pick(e,0,2000),false,'gone until it lies there again');assert.equal(lying(e,0,1000+regrow-1),false);assert.equal(lying(e,0,1000+regrow),true)
  assert.equal(pick(e,99,0),false)
  for(let i=0;i<20;i++)drained(e)
  assert.equal(e.n,bag.most);assert.equal(drained(e),false);assert.equal(pick(e,1,0),false,'the bag is full')
  assert.equal(hand(e,0),false);assert.equal(hand(e,bag.most+1),false);assert.equal(hand(e,1.5),false);assert.equal(hand(e,'3'),false)
  assert.equal(hand(e,5),true);assert.equal(e.n,bag.most-5)
  // A stored record is checked field by field.
  assert.deepEqual(revive({n:999,taken:{0:5,7:1,x:2,1:'a'}}),{n:bag.most,taken:{0:5}})
  assert.deepEqual(revive({n:-3}),{n:0,taken:{}});assert.deepEqual(revive(null),{n:0,taken:{}})
  for(const q of litter)assert.ok(Math.abs(q.x-97150)<250&&Math.abs(q.z-74720)<250&&houses.every(h=>!within(h.line,q.x,q.z)))
})

test('the server\'s check: next to him, in the city, a sane count, then the cooldown and the day\'s cap',()=>{
  const t=at(12),q=where(t),p={uid:'u1',room:'city',x:q.x+1,z:q.z}
  assert.equal(nearEnn(q.x,q.z,t),true);assert.equal(nearEnn(q.x+reach.server+20,q.z,t),false)
  assert.equal(refused(p,null,3,t),null)
  assert.match(refused({...p,uid:undefined},null,3,t),/Kes sa/)
  for(const n of [0,-1,1.5,gift.most+1,'3',NaN,null])assert.match(refused(p,null,n,t),/Tühja kotiga/,String(n))
  assert.match(refused({...p,x:q.x+30},null,3,t),/lähemale/)
  assert.match(refused({...p,room:'bar'},null,3,t),/lähemale/)
  assert.match(refused(p,null,3,at(23)),/lähemale/,'at night he is not there')
  assert.match(refused(p,{last:t-gift.cool+1,day:dayOf(t),today:1},3,t),/just andsid/)
  assert.equal(refused(p,{last:t-gift.cool,day:dayOf(t),today:1},3,t),null)
  assert.match(refused(p,{last:t-gift.cool,day:dayOf(t),today:gift.perDay},3,t),/Täna aitab/)
  assert.equal(refused(p,{last:t-gift.cool,day:dayOf(t)-1,today:gift.perDay},3,t),null,'a new day')
  assert.equal(title(0),'');assert.equal(title(10),'Kõva vend');assert.equal(title(49),'Kõva vend');assert.equal(title(50),'Taaralegend')
})

// The handler with a fake world: what goes to whom and what the store keeps.
function world(){
  const sent=[],peers=new Map(),reps=repStore(':memory:')
  const w={peers,reps,send:(s,o)=>sent.push([s.n,o])}
  const join=(n,p)=>{const s={n};peers.set(s,p);return {s,p,c:{}}}
  return {w,sent,join,reps}
}
const run=(k,w,m,now)=>handler.taara(m,{...k,now,w})
// The first moment from t on when he is out.
const out=t=>{while(!where(t))t+=30000;return t}

test('the server grants +10 only next to him, keeps the cooldown and the day\'s cap, and ignores a forged rep',()=>{
  const {w,sent,join,reps}=world()
  let t=at(12)
  const q=where(t),a=join(1,{uid:'ua',room:'city',x:q.x+30,z:q.z}),b=join(2,{uid:'ua',room:'city',x:0,z:0}),c=join(3,{uid:'uc',room:'city',x:0,z:0})
  // Far off: nothing, whatever the packet claims.
  run(a,w,{taara:{give:3,rep:9999,x:q.x,z:q.z}},t)
  assert.match(sent.at(-1)[1].taara.error,/lähemale/);assert.equal(reps.view('ua').rep,0)
  // Next to him: +10, to the sender with d, to the other tab of the same identity without; not to others.
  Object.assign(a.p,{x:q.x+1.5,z:q.z})
  t+=2000;const q2=where(t);Object.assign(a.p,{x:q2.x+1,z:q2.z})
  run(a,w,{taara:{give:3,rep:9999,d:500}},t)
  assert.deepEqual(sent.find(([n,o])=>n===1&&o.taara.d)[1].taara,{rep:10,given:1,bottles:3,d:10,n:3})
  assert.deepEqual(sent.find(([n])=>n===2)[1].taara,{rep:10,given:1,bottles:3})
  assert.equal(sent.some(([n])=>n===3),false)
  // A burst within a second is dropped; within ten minutes he says you just gave.
  let n=sent.length;run(a,w,{taara:{give:1}},t+500);assert.equal(sent.length,n)
  run(a,w,{taara:{give:1}},t+5000);assert.match(sent.at(-1)[1].taara.error,/just andsid/);assert.equal(reps.view('ua').rep,10)
  // Bad counts and bad packets.
  for(const bad of [{give:0},{give:-4},{give:2.5},{give:'5'},{give:gift.most+1}]){
    t=out(t+gift.cool);const r=where(t);Object.assign(a.p,{x:r.x,z:r.z})
    run(a,w,{taara:bad},t);assert.match(sent.at(-1)[1].taara.error,/Tühja kotiga/,JSON.stringify(bad))
  }
  n=sent.length
  for(const bad of [{taara:null},{taara:5},{taara:'give'},{taara:{}}])run(a,w,bad,t+=2000)
  assert.equal(sent.length,n)
  // No identity: nothing at all.
  run({s:{n:9},p:{room:'city',x:q.x,z:q.z},c:{}},w,{taara:{give:1}},t);assert.equal(sent.length,n)
  assert.equal(reps.view('ua').rep,10)
  // Five handovers on one real day at most, each ten minutes apart and by city day; then the next day again.
  const day=Date.UTC(2026,11,18),{w:w2,sent:s2,join:j2,reps:r2}=world(),me=j2(1,{uid:'ud',room:'city',x:0,z:0})
  const go=s=>{const r=where(s);Object.assign(me.p,{x:r.x,z:r.z});run(me,w2,{taara:{give:2}},s)}
  let s=out(day)
  for(let k=0;k<gift.perDay+2;k++){go(s);s=out(s+gift.cool)}
  assert.equal(dayOf(s),dayOf(day),'all on the same real day')
  assert.equal(r2.view('ud').given,gift.perDay);assert.equal(r2.view('ud').rep,gift.perDay*gift.rep)
  assert.match(s2.at(-1)[1].taara.error,/Täna aitab/)
  go(out(day+864e5))
  assert.equal(r2.view('ud').rep,(gift.perDay+1)*gift.rep,'a new day')
  reps.close();r2.close()
})

test('the rep outlives the connection: kept per identity in the database',()=>{
  const r=repStore(':memory:'),t=at(12),q=where(t)
  assert.deepEqual(r.view('x'),{rep:0,given:0,bottles:0});assert.deepEqual(r.view(''),{rep:0,given:0,bottles:0})
  assert.equal(r.give({uid:'x',room:'city',x:q.x,z:q.z},4,t).d,10)
  assert.deepEqual(r.view('x'),{rep:10,given:1,bottles:4})
  assert.ok(r.give({uid:'x',room:'city',x:q.x,z:q.z},4,t+1000).error)
  assert.deepEqual(r.view('x'),{rep:10,given:1,bottles:4},'a refusal changes nothing')
  r.close()
  assert.deepEqual(validView({rep:10,given:1,bottles:4,d:10}),{rep:10,given:1,bottles:4})
  for(const bad of [null,5,{rep:-1,given:0,bottles:0},{rep:1.5,given:0,bottles:0},{rep:1}])assert.equal(validView(bad),null)
})

test('the deed the client notes once the server agrees: +10 to the reputation, counted on its own row',()=>{
  assert.equal(deeds.taara.rep,10);assert.ok(counted.includes('taara'))
  const b=fresh(),r=record(b,'taara',{},1000)
  assert.equal(r.d,10);assert.equal(b.score,10);assert.equal(b.all.taara,1);assert.match(b.log[0].why,/Pudeli-Ennule/)
})

test('his lines: Estonian, the nickname among them, friendly; at a stop he talks about it',()=>{
  assert.ok(lines.idle.some(l=>l.includes('Korgi-Enn')))
  assert.ok(lines.idle.some(l=>/keskkonnaaktivist/.test(l)))
  assert.equal(lines.ask,'Vennas, taarat on?');assert.equal(lines.thanks,'Kõva vend!')
  const q=where(at(12))
  const heard=new Set([...Array(200)].map((_,k)=>said(q,at(12)+k*6000)).filter(Boolean))
  assert.ok(heard.size>2)
  assert.equal(said(null,0),'')
  const m={...q,what:'machine'},all=new Set([...Array(60)].map((_,k)=>said(m,k*6000)).filter(Boolean))
  for(const l of all)assert.ok(lines.machine.includes(l))
})
