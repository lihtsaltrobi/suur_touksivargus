// B1513: the Finnish tourists (finns-rules.js): the karaoke group by the clock, the hand trolleys on their routes,
// the made-up names and the lines.
import test from 'node:test'
import assert from 'node:assert/strict'
import {karaoke,isKaraoke,crowdSize,listeners,member,pole,local,spot,said,toasting,grumble,lines,brands,routes,at,
  pace,gap,drop,share,sailingSoon,pullers,shout,fallen,helpReach,helpFor,tip} from '../public/finns-rules.js'
import {finns,keep,shops,spare} from '../public/parody-names.js'
import {parody} from '../server/parody.mjs'
import {ferries,dwells,period} from '../public/ships-rules.js'
import {cityEpoch,dayMs} from '../public/clock.js'

// Real bars, drinks and drink makers people know in Tallinn and Finland: none may show on a sign or a crate.
const real=['helsinki','hartwall','original long drink','long drink company','koff','karhu','olvi','lapin kulta','sinebrychoff',
  'saku','le coq','alko','superalko','napue','kyrö','finlandia','koskenkorva','gordon','tanqueray','bombay','beefeater','smirnoff',
  'somersby','strongbow','sandels','karjala','krono','upcider','viru valge','laua viin','tallink','viking','eckerö','sokos','gin long']

test('the karaoke bar is the Viru hotel karaoke place under a made-up name',()=>{
  assert.equal(karaoke.name,finns.bar)
  const shown=parody({id:111438,kind:'ooklubi',name:'Original Sokos Hotel Viru Karaokebaar'},true)
  assert.equal(shown.name,'Karaoke Hölsinki')
  assert.ok(isKaraoke(shown)&&isKaraoke({id:111438})&&!isKaraoke({id:1,name:'Café Amigo'}))
  // The group, the pole and the local stand out on the square, west of the door, within a few metres of it.
  for(const q of [...[0,1,2,3,4,5].map(member),pole,local]){
    assert.ok(q.x<karaoke.door.x-1,'in front of the wall: '+q.x)
    assert.ok(Math.hypot(q.x-karaoke.door.x,q.z-karaoke.door.z)<13)
  }
  assert.deepEqual([0,1,2,3].map(k=>member(k).role),['sing','kerb','hug','sway'])
  // The hugger stands by the pole.
  assert.ok(Math.hypot(member(2).x-pole.x,member(2).z-pole.z)<.7)
  assert.deepEqual(spot(0,0),{x:karaoke.door.x,z:karaoke.door.z})
})

test('few sing outside by day, more in the evening, most at night; three to six',()=>{
  const at=h=>crowdSize(h*60)
  assert.equal(at(11),3);assert.equal(at(16),4);assert.equal(at(19),5);assert.equal(at(23),6);assert.equal(at(1),6);assert.equal(at(5),3)
  for(let m=0;m<1440;m+=10){const n=crowdSize(m);assert.ok(n>=3&&n<=6);assert.ok(listeners(m)>=1&&listeners(m)<=3)}
  assert.equal(crowdSize(-60),crowdSize(1380))
})

test('the lines are there, short enough for a bubble, and the same for everyone',()=>{
  for(const [k,list] of Object.entries(lines)){
    assert.ok(list.length>=2,k)
    for(const l of list){assert.ok(l.trim().length>1&&l.length<=40,k+': '+l)}
  }
  assert.ok(lines.local.includes('Jälle soomlased…'))
  for(const w of ['Kippis!','Yksi vielä!'])assert.ok(lines.shout.includes(w),w)
  for(const w of ['Moi!','Halpaa!','Missä satama?'])assert.ok(lines.haul.includes(w),w)
  // Bubbles follow the clock: the same at the same moment, one speaker at the toast.
  for(let t=1000;t<1400;t+=.7)assert.equal(said(0,5,t),said(0,5,t))
  let sung=0
  for(let t=0;t<400;t+=3.5)if(said(0,6,t))sung++
  assert.ok(sung>40,'the singer sings most of the time: '+sung)
  const t=4000
  assert.ok(toasting(t))
  assert.equal([0,1,2,3,4,5].filter(k=>said(k,6,t)).length,1)
  assert.ok(lines.toast.includes([0,1,2,3,4,5].map(k=>said(k,6,t)).find(Boolean)))
  let grumbles=0
  for(let s=0;s<1200;s+=1)if(grumble(s))grumbles++
  assert.ok(grumbles>100&&grumbles<1200*.5,'the local grumbles now and then: '+grumbles)
})

test('the names are made up: no real bar, drink or brand',()=>{
  const names=[finns.bar,...Object.values(finns.shops),...brands.map(b=>b.name),...Object.values(lines).flat()]
  for(const n of names)for(const r of real)assert.ok(!n.toLowerCase().includes(r),n+' has '+r)
  assert.equal(new Set(brands.map(b=>b.name)).size,brands.length)
  for(const b of brands){assert.match(b.label[0]+b.label[1],/^(#[0-9a-f]{6}){2}$/);assert.ok(Number.isInteger(b.crate))}
  // No clash with the other made-up names.
  const others=new Set([...keep,...Object.values(shops),...spare])
  for(const n of [finns.bar,...Object.values(finns.shops)])assert.ok(!others.has(n),n)
  // Every route's kinds of drink have a brand; long drink rolls out of Rotermann and Porto Franco.
  for(const r of routes)for(const k of r.kinds)assert.ok(brands.some(b=>b.kind===k),r.id+' '+k)
  assert.equal(routes.find(r=>r.id==='rotermann').kinds[0],'lonkero');assert.equal(routes.find(r=>r.id==='portofranco').kinds[0],'lonkero')
})

test('the routes run from Rotermann, Porto Franco and the harbour market to the terminals without jumps',()=>{
  assert.deepEqual(routes.map(r=>r.id),['rotermann','portofranco','sadamaturg'])
  const near=(q,x,z,r)=>Math.hypot(q[0]-x,q[1]-z)<r
  assert.ok(near(routes[0].line[0],1295,-160,25)&&near(routes[0].line.at(-1),1905,-530,30))
  assert.ok(near(routes[1].line[0],1245,-548,25)&&near(routes[1].line.at(-1),1492,-707,20))
  assert.ok(near(routes[2].line[0],1459,-600,25)&&near(routes[2].line.at(-1),1787,-550,20))
  for(const r of routes){
    assert.ok(r.length>300&&r.length<1100,r.id+' '+r.length)
    for(let i=1;i<r.line.length;i++){
      const step=Math.hypot(r.line[i][0]-r.line[i-1][0],r.line[i][1]-r.line[i-1][1])
      // The longest steps are a straight footway by the harbour and a street crossed at a junction.
      assert.ok(step<100,r.id+' step '+i+' '+step.toFixed(1))
    }
    const a=at(r,r.length/3)
    assert.ok(Math.abs(Math.hypot(a.dx,a.dz)-1)<1e-9)
    assert.deepEqual(at(r,-5),at(r,0))
  }
})

test('pullers are the same for every player, walk slower than walkers and pick a dropped crate up again',()=>{
  const t=1.78e9
  assert.deepEqual(pullers(0,t),pullers(0,t))
  assert.ok(pace<1.2)
  for(let ri=0;ri<routes.length;ri++){
    let seen=0,drops=0
    for(let k=0;k<400;k++){
      const time=t+k*37,list=pullers(ri,time)
      seen+=list.length
      for(const q of list){
        assert.ok(q.s>=0&&q.s<routes[ri].length)
        assert.ok(brands.some(b=>b.name===q.brand))
        assert.ok(q.crates>=3&&q.crates<=4)
        if(q.drop>=0){drops++;assert.ok(!q.walking&&q.drop<drop)}
      }
      // A puller moves on with the clock: a second later the same slot is pace metres further, unless stopped.
      for(const q of list){
        const later=pullers(ri,time+1).find(o=>o.slot===q.slot)
        if(later&&q.walking&&later.walking)assert.ok(Math.abs(later.s-q.s-pace)<1e-6)
      }
    }
    assert.ok(seen>0,routes[ri].id+' has pullers');assert.ok(drops>0,routes[ri].id+' drops a crate now and then')
  }
  const f=[0,.25,1,3,5,6.5].map(fallen)
  assert.deepEqual(fallen(-1),{down:0,lift:0,bend:0})
  assert.ok(f[1].down>0&&f[1].down<1&&f[2].down===1&&f[3].bend>0&&f[4].lift>0&&f[5].lift===1)
  assert.equal(shout({drop:1,seed:4},0),lines.oops[4%lines.oops.length]);assert.equal(shout({drop:6,seed:3},0),lines.fixed[3%lines.fixed.length])
})

test('more leave by day than at night, and more when a ferry is about to sail',()=>{
  assert.ok(share(12*60,0)>share(3*60,0))
  assert.ok(share(12*60,2)>share(12*60,0))
  for(let m=0;m<1440;m+=30)for(const s of [0,1,4])assert.ok(share(m,s)>0&&share(m,s)<=.7)
  // The ferries at their quay that sail within 15 minutes, from the ships' own timetable.
  const f=ferries[0],t=f.offset+dwells[0]-60
  assert.ok(sailingSoon(t)>=1)
  assert.equal(sailingSoon(f.offset+dwells[0]+10,0),0)
  // Over a day there are on average a few on the long route at any time, never a crowd.
  let n=0,most=0,k=0
  for(let s=0;s<dayMs/1000;s+=gap*3,k++){const c=pullers(0,cityEpoch/1000+s).length;n+=c;most=Math.max(most,c)}
  assert.ok(n/k>1&&n/k<12,'average '+n/k);assert.ok(most<=routes[0].length/pace/gap,'most '+most)
  assert.ok(period>0)
})

test('helping pays a small sum within the earning caps',()=>{
  for(let s=0;s<50;s++){const n=tip(s*7919);assert.ok(Number.isInteger(n)&&n>=5&&n<=10)}
  assert.ok(helpReach>1.5&&helpReach<4&&helpFor>=20&&helpFor<=60)
})
