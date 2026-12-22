// B1884: a car of the traffic is a citizen of the whole game: this fails when a type is missing in one of the tables that
// know the cars by name, and names the table. A new car: put it in car-mix-rules.js and follow the messages.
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
import {body} from '../public/car-bodies.js'
import {types as farTypes} from '../public/far-cars-rules.js'
import {worth} from '../public/kapajev-rules.js'
import {share} from '../public/stickers-rules.js'
import {styles} from '../public/parked-cars.js'
import {blender,late,isIn} from '../public/sport-model.js'
import {paints,bodywork} from '../public/traffic.js'
import {least} from '../public/trucks-rules.js'
import {validState} from '../server/state.mjs'
import {centres,towns,mixAt,placeOf,stripOf,own,STRIP,SLOW,slowEdge,housed} from '../public/car-mix-rules.js'

const everywhere=[]
for(let x=-150e3;x<210e3;x+=1000)for(let z=0;z<235e3;z+=5000)everywhere.push([x,z])
for(const [u,v] of [[600,0],...centres,...towns.map(([,u,v])=>[u,v])])for(let x=-7500;x<=7500;x+=750)for(let z=-7500;z<=7500;z+=750)everywhere.push([u+x,v+z])
const kindsAt=(x,z)=>['Car',...Object.keys(mixAt(x,z))]
const traffic=new Set(everywhere.flatMap(([x,z])=>kindsAt(x,z)))

test('every car of the traffic is in every table that knows the cars by name',()=>{
  assert.deepEqual([...traffic].sort(),['Aiksamm','Aukude','Car','Coupe','Crossover','Estate','Laada','Pemm','SUV','Sport','Toidujota','Tosla'])
  const tables={'motion.js vehicles':vehicles,'thing-rules.js hulls':hulls,'mass-rules.js masses':masses,'tyres.js wheelSpots':wheelSpots,'lamp-rules.js spots':spots,'seats.js layouts':layouts,
    'sound.js profiles':profiles,'engine-voices-rules.js types':voices,'whoosh-rules.js rides':rides,'lean-rules.js soft':soft,'parody-names.js cars':cars,'acts.js doors':doors,
    'kapajev-rules.js worth':worth,'stickers-rules.js share':share,'traffic.js paints':paints,'the drawn bodies (vehicles-art.js …)':{Car:1,...bodies},'sport-model.js files':blender}
  const road=readFileSync(new URL('../public/taxi-road.js',import.meta.url),'utf8')
  for(const type of traffic){
    for(const [name,table] of Object.entries(tables))assert.ok(table[type],type+' is missing in '+name)
    assert.ok(body(0,0,0,type,0).shape,type+' is missing in car-bodies.js shapes');assert.ok(farTypes.has(type),type+' is missing in far-cars-rules.js types')
    assert.ok(styles.includes(type),type+' is missing in parked-cars.js bodies');assert.ok(road.includes("'"+type+"'"),type+' is missing in taxi-road.js cars')
    assert.ok(validState('city',{'ride:a':{id:'a',type,x:0,z:0,a:0}}),type+' is refused by the server')
  }
  for(const type of late)assert.ok(isIn(type)&&traffic.has(type))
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
  // The id decides, for everybody alike.
  const seen=new Set();for(let s=0;s<400;s++){const id='-12900,117300,'+s,q=bodywork(id);assert.deepEqual(q,bodywork(id));seen.add(q.type);if(paints[q.type])assert.ok(paints[q.type].includes(q.color))}
  assert.ok(seen.has('Aiksamm')&&seen.has('Pemm'))
})
test('the moped car does 45 km/h and keeps off every road above 60',()=>{
  assert.ok(Math.abs(vehicles.Aiksamm.speed*3.6-45)<.01);assert.equal(least('Aiksamm'),slowEdge);assert.equal(least('Pemm'),5)
  const edge=(way,width=7)=>({width,way})
  assert.ok(slowEdge(edge({limits:[[0,80,50]]}))&&slowEdge(edge({}))&&slowEdge(edge({limits:[[0,80,SLOW]]})))
  for(const way of [{limits:[[0,80,70]]},{limits:[[0,40,50],[40,90,90]]},{noise:72},null])assert.ok(!slowEdge(edge(way)));assert.ok(!slowEdge(edge({},3)))
  assert.ok(housed('Aiksamm','main',50)&&housed('Aiksamm','street',70)&&!housed('Aiksamm','street',50)&&!housed('Aiksamm','street',null)&&!housed('Car','main',90))
})
