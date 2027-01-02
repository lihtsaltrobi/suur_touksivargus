// B2411: the known places (public/sight-rules.js) and who has taken a picture of them (server/sights.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as R from '../public/sight-rules.js'
import {sightDesk,sightWorn} from '../server/sights.mjs'
import {natureBook} from '../server/nature.mjs'
import {lights,mills,castle} from '../public/island-place.js'
import {titleOf,badgeOf} from '../public/explorer-rules.js'
import {solid} from '../public/shapes.js'
import {alver} from '../public/jogeva-rules.js'

const maakond={Harjumaa:'Harju',Hiiumaa:'Hiiu','Ida-Virumaa':'Ida-Viru',Jõgevamaa:'Jõgeva',Järvamaa:'Järva',Läänemaa:'Lääne','Lääne-Virumaa':'Lääne-Viru',Põlvamaa:'Põlva',Pärnumaa:'Pärnu',Raplamaa:'Rapla',Saaremaa:'Saare',Tartumaa:'Tartu',Valgamaa:'Valga',Viljandimaa:'Viljandi',Võrumaa:'Võru'}
test('at least sixty places, some in every county, each with a name and a short line',()=>{
  assert.ok(R.total>=60,String(R.total))
  assert.equal(new Set(R.sights.map(s=>s.id)).size,R.total);assert.equal(new Set(R.sights.map(s=>s.name)).size,R.total)
  assert.equal(Object.keys(maakond).length,15)
  for(const c of R.counties)assert.ok(R.inCounty(c).length>=3,c)
  for(const s of R.sights){
    assert.ok(R.counties.includes(s.county),s.id);assert.match(s.id,/^[a-z]+$/)
    assert.ok(s.say.length>15&&s.say.length<=90,s.id+': '+s.say.length);assert.match(s.say,/[.!?“]$/,s.id)
    assert.ok(s.h>1&&s.r>=1&&Number.isFinite(s.x+s.z),s.id)
    assert.ok(R.farOf(s)>=20&&R.farOf(s)<=380,s.id+' '+R.farOf(s))
    assert.ok(R.pay(s)>=5&&R.pay(s)<=15,s.id)
  }
})
test('the places stand where the things of the game stand',()=>{
  const all=[...lights,...mills,castle],c=JSON.parse(gunzipSync(readFileSync(new URL('../server/churches.json.gz',import.meta.url))))
  for(const [id,x,z] of [['kopu',-145374,57042],['sorve',-156933,168826],['linnus',-130958,131941.7]])assert.ok(all.some(q=>Math.hypot(q.x-x,q.z-z)<3),id)
  assert.ok(Math.hypot(R.sightOf('alver').x-alver.x,R.sightOf('alver').z-alver.z)<1,'the statue, not the square')
  // Every church of the list has a church of the churches' file, or a hand-built landmark, under it.
  const spots=[],walk=v=>{if(Array.isArray(v)){if(v.length>2&&v.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))spots.push([v.reduce((a,p)=>a+p[0],0)/v.length,v.reduce((a,p)=>a+p[1],0)/v.length]);else v.forEach(walk)}else if(v&&typeof v==='object')Object.values(v).forEach(walk)}
  walk(c);walk(JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url))))
  assert.ok(spots.length>300)
  for(const s of R.sights)if(/kirik|katedraal|klooster|toomkirik/.test(s.name))assert.ok(spots.some(([x,z])=>Math.hypot(x-s.x,z-s.z)<s.r+16),s.id)
})

// A church of 40 m at 0,0 on flat ground, 0 up; looking from the south (+z) to the north.
const church={id:'x',name:'x',county:'Tallinn',x:0,z:0,h:40,r:12}
const look=(x,y,z,tx=0,ty=20,tz=0,more={})=>{const dx=tx-x,dy=ty-y,dz=tz-z,d=Math.hypot(dx,dy,dz);return {x,y,z,fx:dx/d,fy:dy/d,fz:dz/d,fov:59,aspect:16/9,...more}}
test('a picture is judged: in it, too far, half out of it, small, from above, from inside',()=>{
  assert.equal(R.missed(church,look(0,3,80),0),null)
  assert.equal(R.missed(church,look(0,3,900),0),'far')
  assert.equal(R.missed({...church,h:400,r:12},look(0,3,290,0,20),0),'out','its middle is over the picture')
  assert.equal(R.missed(church,look(0,3,80,90,20,0),0),'out')
  assert.equal(R.missed(church,look(0,3,80,0,20,160),0),'out','behind one\'s back')
  assert.equal(R.missed(church,look(0,3,45,0,-20),0),'out','half of it is over the edge')
  assert.equal(R.missed(church,look(0,120,60),0),null,'flying over it')
  assert.equal(R.missed(church,look(0,150,2),0),null,'straight from above')
  assert.equal(R.missed(church,look(2,3,2,0,20,40),0),'near')
  assert.equal(R.missed(church,look(0,3,200,0,20,0,{fov:110}),0),'small')
  // An upright telephone: the same place, a narrow picture.
  assert.equal(R.missed(church,look(0,3,80,0,20,0,{aspect:.46}),0),null)
  assert.equal(R.missed(church,look(0,3,80,40,20,0,{aspect:.46}),0),'out')
})
test('behind a house it is hidden; a house at its foot, its own walls and a low wall are not in the way',()=>{
  const cam=look(0,3,90)
  assert.equal(R.missed(church,cam,0,[solid(0,70,60,10,25)]),'hidden')
  assert.equal(R.missed(church,cam,0,[solid(0,30,60,8,7)]),null,'only its foot is hidden')
  assert.equal(R.missed(church,cam,0,[solid(0,0,20,24,60)]),null,'its own walls')
  assert.equal(R.missed(church,cam,0,[solid(0,70,60,10,13)]),'hidden','a spire over the roof of a house is not a church')
  const low=solid(0,60,60,10,5);low.roofAt=(x,z)=>5+2*(5-Math.abs(z-60))
  assert.equal(R.missed(church,cam,0,[low]),'hidden','its roof hides too');assert.equal(R.missed(church,cam,0,[{...low,roofAt:undefined}]),null)
  assert.equal(R.missed({...church,r:3},cam,0,[solid(0,30,60,8,12)]),null,'a slender tower over one is')
  assert.equal(R.missed(church,cam,0,[solid(0,86,60,.3,2)]),null,'one looks over a fence')
  assert.equal(R.missed(church,cam,0,[solid(0,70,60,10,40),{...solid(0,70,60,10,40),base:30}].slice(1)),null,'under a bridge')
  assert.equal(R.missed(church,look(0,120,90),0,[solid(0,70,60,10,25)]),null,'from over the roofs')
  const line=[[-30,65],[30,65],[30,75],[-30,75],[-30,65]]
  assert.equal(R.missed(church,cam,0,[{line,minX:-30,maxX:30,minZ:65,maxZ:75,h:25}]),'hidden')
  assert.equal(R.missed(church,cam,0,[],(x,z)=>z>40&&z<60?30:0),'hidden','behind a hill')
  assert.equal(R.missed(church,cam,0,[],()=>0),null)
})
test('a wheel on a roof is judged over the roof',()=>{
  const wheel=R.sightOf('vaateratas'),from=look(wheel.x,3,wheel.z+110,wheel.x,56,wheel.z)
  assert.equal(R.missed(wheel,from,0,[solid(wheel.x,wheel.z+20,200,60,20)]),null)
})
test('the rare pictures: sunset, storm, snow, and the flag on the tower only',()=>{
  const a=R.sightOf('raekoda'),h=R.sightOf('hermann'),now=(h,season='summer',rain=0,cloud=.2)=>({h,season,rain,cloud})
  assert.equal(R.rareOf(a,now(12)),null);assert.equal(R.rareOf(a,now(20.8)),'sunset');assert.equal(R.rareOf(a,now(20.8,'summer',0,.8)),null)
  assert.equal(R.rareOf(a,now(14,'summer',.55,1)),'storm');assert.equal(R.rareOf(a,now(14,'spring',.57,.8)),null)
  assert.equal(R.rareOf(a,now(14,'winter',1,1)),'snow')
  let flag=0;for(let m=0;m<1440;m++)if(R.rareOf(h,now(m/60))==='flag')flag++
  assert.ok(flag>0&&flag<60,String(flag));assert.notEqual(R.rareOf(a,now(300/60+.02)),'flag')
})

function desk(sky={h:12,season:'summer',rain:0,cloud:.2}){
  const store=natureBook(),worn=sightWorn(),paid=new Map(),o={sky}
  const money={once(who,key,n,now,reason){const k=who+key;if(paid.has(k))return null;paid.set(k,n);return {n,state:{cash:1,reason}}}}
  return {d:sightDesk({store,worn,here:()=>o.sky,money}),paid,o}
}
const at=(s,d=40,uid='u1')=>({uid,room:'city',x:s.x+d,z:s.z})
test('the server: each place pays once to one, and only to who is there',()=>{
  const {d,paid,o}=desk(),s=R.sightOf('kose')
  const r=d.snap(at(s),['kose'],1)
  assert.deepEqual(r.got,[{id:'kose',first:true,pay:R.pay(s),rare:null}]);assert.equal(r.n,1);assert.equal(r.state.reason,'nature')
  assert.deepEqual(d.snap(at(s),['kose'],2).got,[])
  assert.equal(d.snap(at(s,R.farOf(s)+200),['kose'],3),null,'too far')
  assert.equal(d.snap({...at(s),room:'kino'},['kose'],3),null);assert.equal(d.snap({...at(s),uid:''},['kose'],3),null)
  for(const bad of [null,'kose',['nosuch'],[{}],[['kose']],[]])assert.equal(d.snap(at(s),bad,3),null)
  assert.equal(d.snap(at(s,40,'u2'),['kose','kose'],4).got.length,1)
  o.sky={h:20.9,season:'summer',rain:0,cloud:.1}
  assert.deepEqual(d.snap(at(s),['kose'],5).got,[{id:'kose',first:false,pay:R.RARE,rare:'sunset'}]);assert.deepEqual(d.snap(at(s),['kose'],6).got,[])
  assert.deepEqual(d.view('u1'),{have:['kose'],rare:['kose:sunset'],worn:''});assert.equal(paid.size,3)
})
test('a whole county gives its title, the steps pay by themselves, and only an earned title is worn',()=>{
  const {d}=desk();let step=[],done=[]
  assert.equal(d.wear('u1','Valgamaa'),false)
  for(const s of R.sights){const r=d.snap(at(s,s.r+5),[s.id],1);assert.equal(r.got.length,1,s.id);if(r.step)step.push(r.step);done.push(...r.counties)}
  assert.deepEqual(step.map(q=>[q.n,q.pay]),R.steps);assert.deepEqual([...done].sort(),[...R.counties].sort())
  assert.equal(d.wear('u1','Valgamaa'),true);assert.equal(d.worn('u1'),'Valgamaa');assert.equal(d.wear('u1','Atlantis'),false);assert.equal(d.wear('u1',''),true);assert.equal(d.worn('u1'),'')
  assert.equal(titleOf('pilt:Valgamaa'),'Piltnik · Valgamaa');assert.equal(badgeOf('pilt:Valgamaa').letter,'V');assert.equal(titleOf('Valga'),'Avastaja · Valga')
})
