// B1884: a car of the traffic is a citizen of the whole game: this fails when a type is missing in one of the tables that
// know the cars by name, and names the table. B2127: they all take the cars from the rows of car-types.js; a new car is a row there.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bodies} from '../public/art.js'
import {vehicles} from '../public/motion.js'
import {hulls} from '../public/thing-rules.js'
import {masses} from '../public/mass-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {spots} from '../public/lamp-rules.js'
import {layouts} from '../public/seats.js'
import {profiles} from '../public/sound.js'
import {types as voices} from '../public/engine-voices-rules.js'
import {rides} from '../public/whoosh-rules.js'
import {soft} from '../public/lean-rules.js'
import {cars} from '../public/parody-names.js'
import {doors} from '../public/acts.js'
import {body,top} from '../public/car-bodies.js'
import {types as farTypes} from '../public/far-cars-rules.js'
import {worth} from '../public/kapajev-rules.js'
import {share} from '../public/stickers-rules.js'
import {styles} from '../public/parked-cars.js'
import {blender,late,isIn} from '../public/sport-model.js'
import {paints,bodywork} from '../public/traffic.js'
import {least} from '../public/trucks-rules.js'
import {validState} from '../server/state.mjs'
import {rows,cars as every,carTypes,table,complete} from '../public/car-types.js'
import {catalogue} from '../public/autod-rules.js'
import {useRows,firstRows,carRows,centres,towns,mixAt,placeOf,stripOf,own,STRIP,SLOW,slowEdge,housed,exotics,exoticOf,exoticPlace,luxury,TILE} from '../public/car-mix-rules.js'

const everywhere=[]
for(let x=-150e3;x<210e3;x+=1000)for(let z=0;z<235e3;z+=5000)everywhere.push([x,z])
for(const [u,v] of [[600,0],...centres,...towns.map(([,u,v])=>[u,v])])for(let x=-7500;x<=7500;x+=750)for(let z=-7500;z<=7500;z+=750)everywhere.push([u+x,v+z])
const kindsAt=(x,z)=>['Car',...Object.keys(mixAt(x,z))]
const traffic=new Set([...everywhere.flatMap(([x,z])=>kindsAt(x,z)),...exotics,...carRows().map(q=>q.type)])
// B2127: who stands where is asked of the first cars; with more of them see car-models.test.mjs.
useRows(firstRows)
const firsts=['Aiksamm','Aukude','Car','Coupe','Crossover','Estate','Fantoom','Hiiluks','Laada','Pemm','SUV','Sport','Toidujota','Tosla']

test('every car of the traffic is in every table that knows the cars by name',()=>{
  assert.deepEqual([...new Set(everywhere.flatMap(([x,z])=>kindsAt(x,z))),...firstRows.filter(q=>q.exotic).map(q=>q.type)].sort(),firsts);for(const type of firsts)assert.ok(traffic.has(type),type)
  const tables={'motion.js vehicles':vehicles,'thing-rules.js hulls':hulls,'mass-rules.js masses':masses,'tyres.js wheelSpots':wheelSpots,'lamp-rules.js spots':spots,'seats.js layouts':layouts,
    'sound.js profiles':profiles,'engine-voices-rules.js types':voices,'whoosh-rules.js rides':rides,'lean-rules.js soft':soft,'parody-names.js cars':cars,'acts.js doors':doors,
    'kapajev-rules.js worth':worth,'stickers-rules.js share':share,'traffic.js paints':paints,'the drawn bodies (vehicles-art.js …)':{Car:1,...bodies},'sport-model.js files':blender}
  const road=readFileSync(new URL('../public/taxi-road.js',import.meta.url),'utf8')
  assert.match(road,/new Set\(\[\.\.\.carTypes,'Van'\]\)/)
  for(const type of traffic){
    for(const [name,table] of Object.entries(tables))if(type!=='Sport'||table!==share)assert.ok(table[type],type+' is missing in '+name)
    assert.ok(body(0,0,0,type,0).shape,type+' is missing in car-bodies.js shapes');assert.ok(farTypes.has(type),type+' is missing in far-cars-rules.js types')
    assert.ok(styles.includes(type),type+' is missing in parked-cars.js bodies');assert.ok(carTypes.includes(type),type+' is missing in car-types.js')
    assert.ok(validState('city',{'ride:a':{id:'a',type,x:0,z:0,a:0}}),type+' is refused by the server')
  }
  for(const type of late)assert.ok(isIn(type)&&carTypes.includes(type),type)
})
test('a row has its own numbers and only its own; what it leaves out follows from its size, weight and power (B2127)',()=>{
  assert.equal(new Set(carTypes).size,rows.length);assert.equal(new Set(every.map(c=>c.file)).size,rows.length)
  // The measured cars keep the very numbers of their rows, in the driving above all.
  const has=(c,r,what)=>{if(r&&typeof r==='object')for(const [k,v] of Object.entries(r))has(c[k],v,what+'.'+k);else assert.equal(c,r,what)}
  for(const [i,row] of rows.entries()){has(every[i],row,row.type);assert.equal(vehicles[row.type],every[i].drive)}
  assert.deepEqual(catalogue.map(c=>c.price),catalogue.map(c=>c.price).sort((a,b)=>a-b));assert.deepEqual(catalogue.map(c=>c.type).sort(),rows.filter(r=>r.price).map(r=>r.type).sort())
  // What the formulas make of the barest row of each of them is close to what was measured.
  const near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,what+' '+a+' instead of '+b)
  for(const [i,bare] of rows.entries()){
    if(!bare.drive.speed)continue // a car that has little more than the barest row itself
    const row=every[i] // a row may name its speed and leave the length to the formula (B2128)
    const {mass,power,drive,motor}=row.drive,t=row.type
    const c=complete({type:t,make:row.make,body:row.body,price:row.price,hull:{size:row.hull.size,high:row.hull.high},wheels:row.wheels.slice(0,4),drive:{mass,power,drive,...(motor&&{motor})}})
    assert.equal(c.type,t);near(c.drive.length+c.drive.r,row.drive.length+row.drive.r,.13,t+' length');near(c.drive.cg,row.drive.cg,.1,t+' cg');near(c.drive.grip,row.drive.grip,.12,t+' grip')
    if(t!=='Aiksamm')near(c.drive.speed,row.drive.speed,8,t+' speed')
    for(const k of [0,3])near(c.top[k],row.top[k],k?.5:.17,t+' top '+k)
    for(const k of ['front','rear'])for(const i of [0,1,2])near(c.lamps[k][i],row.lamps[k][i],.27,t+' '+k+' lamp '+i)
    near(c.door.half,row.door.half,.05,t+' door');near(c.seats.y,row.seats.y,.06,t+' seats');near(c.soft,row.soft,.32,t+' soft');near(c.roll,row.roll,.17,t+' roll');near(c.worth,row.worth,.45,t+' worth')
    for(const [k,v] of Object.entries(c))if(!['round','cab','doors','pops','with','early','line','price','square','paints'].includes(k))assert.ok(v!==undefined,t+' '+k)
    JSON.stringify(c,(k,v)=>{assert.ok(typeof v!=='number'||Number.isFinite(v),t+' '+k);return v})
  }
  assert.deepEqual(Object.keys(table(c=>c.cab)),['SUV','Hiiluks'])
})
test('no more kinds of cars at once than the six there were before the new ones came (B1884)',()=>{
  // What one can see at once: the kinds of all places within 700 m.
  for(const [x,z] of everywhere){
    const kinds=new Set()
    for(const [u,v] of [[0,0],[700,0],[-700,0],[0,700],[0,-700],[500,500],[-500,500],[500,-500],[-500,-500]])for(const k of kindsAt(x+u,z+v))kinds.add(k)
    assert.ok(kinds.size<=6,[x,z]+' '+[...kinds])
  }
  // And in a street with 10, 20 or 40 cars no more of them come together than with the old shares.
  const old={downtown:[3,6,4,6,2,11],city:[1,3,2,5,8,13],town:[1,1,1,2,19,8],country:[1,1,1,2,19,8]},meet=(list,n)=>list.reduce((s,k)=>s+1-(1-k/32)**n,0)
  for(const [x,z] of everywhere){
    const mix=Object.values(mixAt(x,z)),rest=32-mix.reduce((a,b)=>a+b,0);assert.ok(rest>=7)
    const sum=list=>[10,20,40].reduce((s,n)=>s+meet(list,n),0)
    assert.ok(sum([...mix,rest])<=sum(old[placeOf(x,z)])*1.02,[x,z]+'')
  }
  assert.ok(stripOf(-899)===0&&stripOf(2099)===0,'downtown lies in one strip');for(let i=-60;i<80;i++)assert.notEqual(own(i),own(i+1))
  assert.ok(STRIP>=3*700)
})
test('the saloon is everywhere, the square one in the country and the small towns, the moped car in towns and suburbs',()=>{
  const n={},sum={}
  for(const [x,z] of everywhere){const p=placeOf(x,z),m=mixAt(x,z);n[p]=(n[p]||0)+32;for(const [k,v] of Object.entries(m))sum[p+k]=(sum[p+k]||0)+v}
  const part=(p,k)=>(sum[p+k]||0)/n[p]
  for(const p of Object.keys(n))assert.ok(part(p,'Pemm')>.06,p)
  assert.ok(part('city','Pemm')>.12&&part('downtown','Pemm')>.15)
  assert.ok(part('country','Laada')>.03&&part('town','Laada')>.015&&part('city','Laada')<.02&&!part('downtown','Laada'))
  assert.ok(part('town','Aiksamm')>.004&&part('town','Aiksamm')<.035&&part('city','Aiksamm')<.03&&!part('country','Aiksamm')&&!part('downtown','Aiksamm'))
  // Round 2: the long estate among the estates, the angular one here and there, the electric one by the two big towns.
  assert.ok(part('country','Aukude')>.02&&part('town','Aukude')>.02&&part('city','Aukude')>.06&&part('country','Toidujota')>.004)
  assert.ok(part('downtown','Aukude')+part('downtown','Tosla')>.2&&part('city','Tosla')>.02&&part('country','Tosla')<.005)
  for(const [x,z] of everywhere)if(centres.slice(0,2).every(([u,v])=>Math.hypot(x-u,z-v)>18e3))assert.ok(!mixAt(x,z).Tosla,[x,z]+'')
  // Round 3: the pickup in the country and the small towns, seldom in the cities.
  assert.ok(part('country','Hiiluks')>.01&&part('town','Hiiluks')>.004&&part('city','Hiiluks')<.01&&!part('downtown','Hiiluks'))
  for(const [x,z] of everywhere)assert.ok(!exotics.some(k=>mixAt(x,z)[k]))
  assert.ok(mixAt(600,0).Crossover&&mixAt(600,0).Coupe,'both of the Põrsas make stay in the middle of Tallinn')
  // The id decides, for everybody alike.
  const seen=new Set();for(let s=0;s<400;s++){const id='-12900,117300,'+s,q=bodywork(id);assert.deepEqual(q,bodywork(id));seen.add(q.type);if(paints[q.type])assert.ok(paints[q.type].includes(q.color))}
  assert.ok(seen.has('Aiksamm')&&seen.has('Pemm'))
})
test('the supercar and the great limousine: very rare, only where money is, never two in sight',()=>{
  const may=[],kinds={},where={}
  for(let i=-500;i<700;i++)for(let j=-60;j<790;j++){const q=exoticOf(i*TILE,j*TILE);if(q){may.push([i,j,q]);kinds[q.type]=(kinds[q.type]||0)+1;where[q.where]=(where[q.where]||0)+1}}
  assert.ok(may.length>30&&may.length<120,String(may.length));for(const k of exotics)assert.ok(kinds[k]>may.length*.25,k);assert.ok(where.road>10&&where.park>10)
  // Of the 3 by 3 tiles that are drawn (city.js) no more than one may have any, so two are never in one picture.
  for(const [i,j] of may)for(const [k,l] of may)assert.ok(i===k&&j===l||Math.abs(i-k)>2||Math.abs(j-l)>2)
  for(const [x,z] of [[600,0],[centres[1][0],centres[1][1]],[-12300,118400],[5339,-7475]])assert.ok(may.some(([i,j])=>Math.hypot(i*TILE-x,j*TILE-z)<900),[x,z]+'')
  for(const [i,j] of may)assert.ok(luxury(i*TILE,j*TILE)&&['downtown','city','town'].includes(placeOf(i*TILE,j*TILE)))
  // Traffic: an id draws it one time in six, a tile keeps the first (road-art.js), and plain gives the car it would be else.
  const [i,j,q]=may.find(([,,q])=>q.where==='road'),ids=Array.from({length:600},(_,n)=>[i*TILE,j*TILE,n].join()),hit=ids.filter(id=>bodywork(id).type===q.type)
  assert.ok(hit.length>60&&hit.length<145,String(hit.length))
  for(const id of hit){assert.deepEqual(bodywork(id),bodywork(id));assert.ok(paints[q.type].includes(bodywork(id).color));assert.ok(!exotics.includes(bodywork(id,true).type))}
  for(const n of ids)assert.ok(bodywork(n).type===q.type||bodywork(n).type===bodywork(n,true).type)
  assert.ok(!Array.from({length:600},(_,n)=>bodywork([(i+1)*TILE,j*TILE,n].join())).some(c=>exotics.includes(c.type)))
  // Car parks: one place of the whole tile, whatever the order of the list; a car that stands never draws it by its id.
  const [k,l,p]=may.find(([,,q])=>q.where==='park'),cars=Array.from({length:90},(_,n)=>({x:k*TILE+n%30*2.6-40,z:l*TILE+(n/30|0)*5.3})),one=exoticPlace(k*TILE,l*TILE,cars)
  assert.equal(one.type,p.type);assert.equal(cars[one.k],[...cars].reverse()[exoticPlace(k*TILE,l*TILE,[...cars].reverse()).k])
  assert.equal(exoticPlace(k*TILE,l*TILE,[]),null);assert.equal(exoticPlace(i*TILE,j*TILE,cars),null)
  assert.ok(cars.every(c=>!exotics.includes(bodywork(c.x.toFixed(1)+','+c.z.toFixed(1)).type)))
  // The cars of the drawn tiles round the start with 15 ordinary cars a tile: at most one in 150.
  // The claim is made by a car only, never by a walker, and a tile built anew starts without one.
  const road=readFileSync(new URL('../public/road-art.js',import.meta.url),'utf8'),town=readFileSync(new URL('../public/city.js',import.meta.url),'utf8')
  assert.match(road,/bodywork\(id,walk\|\|!!t\.exotic\)/);assert.match(road,/if\(!walk&&style\.type&&exotics/);assert.match(town,/Object\.create\(tile0\)[^\n]*exotic:null/)
  let all=0,rare=0;for(let a=-2;a<=6;a++)for(let b=-4;b<=4;b++){let had=false;for(let n=0;n<15;n++){all++;const c=bodywork([a*TILE,b*TILE,n].join(),had);if(exotics.includes(c.type)){rare++;had=true}}}
  assert.ok(rare>0&&rare/all<=1/150,rare+' of '+all)
})
test('one can stand in the open bed of the pickup, on its rails and on its roof',()=>{
  const b=body(0,0,0,'Hiiluks',0),t=(x,z)=>+top(b,x,z).toFixed(2)
  assert.equal(t(0,1.6),.88);assert.equal(t(.8,1.6),1.32);assert.equal(t(0,2.55),1.32);assert.equal(t(0,0),1.8);assert.equal(t(0,-1.8),1.32)
  // Turned a quarter: the bed lies along x.
  const q=body(10,0,5,'Hiiluks',Math.PI/2);assert.equal(+top(q,10+1.6,5).toFixed(2)===.88||+top(q,10-1.6,5).toFixed(2)===.88,true)
})
test('the moped car does 45 km/h and keeps off every road above 60',()=>{
  assert.ok(Math.abs(vehicles.Aiksamm.speed*3.6-45)<.01);assert.equal(least('Aiksamm'),slowEdge);assert.equal(least('Pemm'),5)
  const edge=(way,width=7)=>({width,way})
  assert.ok(slowEdge(edge({limits:[[0,80,50]]}))&&slowEdge(edge({}))&&slowEdge(edge({limits:[[0,80,SLOW]]})))
  for(const way of [{limits:[[0,80,70]]},{limits:[[0,40,50],[40,90,90]]},{noise:72},null])assert.ok(!slowEdge(edge(way)));assert.ok(!slowEdge(edge({},3)))
  assert.ok(housed('Aiksamm','main',50)&&housed('Aiksamm','street',70)&&!housed('Aiksamm','street',50)&&!housed('Aiksamm','street',null)&&!housed('Car','main',90))
})
