// B2426: one rule says who sits in a vehicle, and everybody goes by it: the glass, the one who gets out, the police.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coats,hairs,skins,dye,numberOf,partsOf,beside,peopleOf,glassOf,personOf,seatsOf,temper,likest,SEATS,PLACES,TIMES,VEST,SOMEBODY,bare} from '../public/car-people-rules.js'
import {coloursOf} from '../public/person-art.js'
import {dyes} from '../public/appearance.js'
import {capacity} from '../public/seats.js'
import {T,vehicle} from '../public/art.js'
import {seatPeople,noteLamps,lampClock} from '../public/car-shine.js'
import {RUNNING} from '../public/car-shine-rules.js'

const ids=Array.from({length:3000},(_,i)=>(300*(i%37))+','+(300*(i%53))+','+i)
test('the same vehicle has the same people, whatever its stay with a player put before its id',()=>{
  for(const id of ids.slice(0,300))for(const type of ['Car','Van','Sport'])
    assert.deepEqual(peopleOf({id,type}),peopleOf({id:'traffic:'+id,type}))
  assert.equal(bare('traffic:1,2,3'),'1,2,3')
  // As the accident's car, the theft's ride and the police see it: what it is called besides makes no other person.
  const a={id:ids[7],type:'Car',speed:7,crash:{}};assert.equal(glassOf(a),glassOf({id:'traffic:'+ids[7],type:'Car',owner:4}))
})
test('the figure outside has the coat, the hair and the skin that the glass shows',()=>{
  for(let n=0;n<256;n++){
    const {coat,hair,skin,woman}=partsOf(n),{look,profile}=personOf(n),c=coloursOf(look,profile)
    assert.deepEqual([c.coat,c.hair,c.skin,+c.woman],[coats[coat],hairs[hair],skins[skin],woman],String(n))
    assert.equal(profile.hair===0,!woman,'long hair is a woman\'s')
    assert.equal(numberOf(partsOf(n)),n);assert.deepEqual(personOf(n),personOf(n))
    assert.equal(likest(c),n,'a player who looks so is that number behind the glass')
  }
  dye.forEach((d,i)=>assert.equal(dyes[d][1],hairs[i]))
})
test('a seat is taken once, only where there is one, and a taxi mostly has somebody in the back',()=>{
  const count={}
  for(const id of ids)for(const car of [{id,type:'Car'},{id,type:'Car',taxi:true},{id,type:'Sport'},{id,type:'Truck'},{id,type:'Van'},{id,type:'Car',police:true},{id,type:'Car',mupo:true}]){
    const list=peopleOf(car),key=car.taxi?'taxi':car.police||car.mupo?'police':car.type
    assert.equal(list[0].seat,'driver');assert.equal(new Set(list.map(q=>q.seat)).size,list.length);assert.ok(list.length-1<=capacity(car.type))
    if(capacity(car.type)<3)assert.ok(list.every(q=>q.seat==='driver'||q.seat==='front'))
    for(const q of list)assert.equal(q.n,q.seat==='driver'?list[0].n:beside(list[0].n,q.seat))
    const c=count[key]??={n:0,more:0};c.n++;if(list.length>1)c.more++
    if(car.taxi)assert.ok(list.slice(1).every(q=>q.role==='fare'&&q.seat!=='front'))
    if(car.police||car.mupo){assert.equal(list.length,1);assert.equal(partsOf(list[0].n).coat,0)}
  }
  const share=k=>count[k].more/count[k].n
  assert.ok(share('taxi')>.6&&share('taxi')<.8);assert.ok(share('Car')>.3&&share('Car')<.6);assert.ok(share('Truck')<.25);assert.equal(share('police'),0)
})
test('the glass gets the driver and the seats in one number, a seat empties when its person is out',()=>{
  const car={id:ids[3],type:'Car',taxi:true},all=peopleOf(car),n=glassOf(car)
  assert.ok(n<4096);assert.equal(n%256,all[0].n);assert.equal(n>>8,seatsOf(all))
  assert.equal(glassOf(car,all.slice(1))>>8&SEATS.driver,0);assert.equal(glassOf(car,[])>>8,0)
  assert.equal(partsOf(glassOf({id:'5,5,5',type:'Car',police:true})%256).coat,VEST)
  // How the shader works a passenger out is how the rule does.
  const glsl=readFileSync(new URL('../public/car-shine.js',import.meta.url),'utf8')
  assert.match(glsl,/mod\(cabWho\*\$\{TIMES\[i\]\[0\]\}\.\+\$\{TIMES\[i\]\[1\]\}\.,256\.\)/);assert.match(glsl,/Object\.values\(SEATS\)\.map/)
  assert.equal(PLACES.length,TIMES.length)
})
test('who sits in a car goes to the glass with its place, beside the state of its lamps',()=>{
  const actor=new T.Group(),mesh=vehicle(actor,'Car',0x1f5fd6).children[0];actor.updateMatrixWorld(true)
  const told=()=>{mesh.onBeforeRender();const v=Math.fround(mesh.matrixWorld.elements[3])*2**32;return [Math.floor(v+.25/4096),Math.floor((v+.25/4096)%1*4096+.25)]}
  lampClock.tick++;noteLamps(actor,RUNNING);assert.deepEqual(told(),[RUNNING,SOMEBODY],'nobody said who: somebody')
  for(const state of [RUNNING,31])for(const n of [0,1,255,256,4095]){noteLamps(actor,state);seatPeople(actor,n);assert.deepEqual(told(),[state,n])}
  assert.equal(Math.fround(1+mesh.matrixWorld.elements[3]*6),1,'no position moves by it')
  seatPeople(actor,null);lampClock.tick++;assert.deepEqual(told(),[0,0],'left standing: empty')
})
test('about one driver in six does not give in, of cabbies and lorry drivers one in three, an officer always, a passenger never',()=>{
  const share=more=>{let hard=0,all=0;for(const id of ids)for(const q of peopleOf({id,type:'Car',...more}))if(q.seat==='driver'){all++;if(['holds','fights'].includes(temper(id,q)))hard++}return hard/all}
  assert.ok(Math.abs(share({})-1/6)<.03);assert.ok(Math.abs(share({taxi:true})-1/3)<.04);assert.ok(Math.abs(share({type:'Truck'})-1/3)<.04);assert.equal(share({police:true}),1)
  for(const id of ids)for(const q of peopleOf({id,type:'Car'}).slice(1))assert.ok(['scared','angry','pleading'].includes(temper(id,q)))
})
test('whoever draws somebody out of a vehicle asks this rule',()=>{
  const of=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  for(const f of ['accident.js','police-ram.js','police-play.js','road-art.js'])assert.match(of(f),/from '\.\/car-people-rules\.js'/,f)
  assert.doesNotMatch(of('accident.js'),/wardrobe/)
})
