// B1556: the train cars inside as Elron's, 1st class full of business people (train-inside-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {looks,lookOf,temperature,degrees,kmh,business,overheard,line,pause} from '../public/train-inside-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('1st class has its carpet, taupe walls, striped dark seats and tables; 2nd class a grey floor', () => {
  assert.equal(lookOf(true),looks[1]);assert.equal(lookOf(false),looks[2])
  assert.ok(looks[1].tables&&looks[1].stripes&&!looks[2].tables)
  const lum=c=>((c>>16)&255)+((c>>8)&255)+(c&255)
  assert.ok(lum(looks[1].floor)<lum(looks[2].floor),'carpet darker than the grey floor')
  assert.ok(lum(looks[1].wall)<lum(looks[2].wall),'taupe below the windows')
})

test('the screen gives the speed and a temperature that fits the season and the hour', () => {
  assert.equal(kmh(33.06),'119 km/h');assert.equal(kmh(-1),'0 km/h');assert.equal(kmh(undefined),'0 km/h')
  assert.equal(degrees(3),'+3 °C');assert.equal(degrees(-4),'−4 °C');assert.equal(degrees(0),'0 °C')
  assert.ok(temperature('summer',900)>temperature('summer',180));assert.ok(temperature('winter',900)<temperature('spring',900))
  assert.ok(temperature('winter',180)<0&&temperature('summer',900)>18)
})

test('1st class passengers dress for the office, all at laptops, a few on the phone, the same for everyone', () => {
  assert.deepEqual(business(57),business(57))
  let phones=0
  for(let n=0;n<200;n++){
    const {profile,phone}=business(n)
    assert.ok([4,5].includes(profile.fit[0]),'a shirt or a jacket');assert.equal(profile.fit[4],1,'proper shoes');assert.equal(profile.bag,3)
    assert.equal(profile.fit[1],profile.fit[3],'a matching suit');if(phone)phones++
  }
  assert.ok(phones>20&&phones<80,'some on the phone '+phones)
})

test('lines from the next table come round every 18 to 30 seconds', () => {
  assert.ok(overheard.length>=10&&overheard.every(s=>s.length>10))
  for(let n=0;n<50;n++){assert.ok(overheard.includes(line(n)));assert.ok(pause(n)>=18&&pause(n)<=30)}
  assert.notEqual(line(0),line(1))
})

test('the car is built by class and the 1st class one filled with laptops', () => {
  const art=read('trainride-art.js'),ride=read('trainride.js'),crowd=read('train-crowd.js')
  assert.ok(art.includes("export function inside(mode,i,display,first=false)")&&art.includes("'ESIMENE KLASS'")&&art.includes('display.info'))
  assert.ok(ride.includes('inside(v.kind,i,display,first)')&&ride.includes('businessPeople(g,v.kind,i,i*17,s=>mine(v,i,s,.35,true))')&&ride.includes('room.first===first'))
  assert.ok(crowd.includes('export function businessPeople(')&&crowd.includes('const pc=laptop()'))
})

test('seated people face the way their seat does, not into its back (karl.s #21064)', () => {
  // A figure looks down its own -z (the pupils in person-art.js), so a seat facing +z turns it half round.
  assert.ok(read('person-art.js').includes('1.733+y*.008,-.168)'),'pupils on -z')
  const crowd=read('train-crowd.js')
  assert.equal(crowd.split('o.rotation.y=s.face>0?Math.PI:0').length-1,2,'both crowds')
  assert.ok(!crowd.includes('o.rotation.y=s.face>0?0:Math.PI'))
  assert.ok(crowd.includes('pc.rotation.y=Math.PI'),'the laptop screen towards its owner')
})
