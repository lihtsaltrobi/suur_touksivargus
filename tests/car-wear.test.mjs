import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cars} from '../public/car-types.js'
import {districtOf,centres,towns} from '../public/car-mix-rules.js'
import {MOST,STEPS,wornTypes,shares,tones,pack,unpack,validWorn,standId,homeOf,wornOf,doorTone,rowOf,readRow} from '../public/car-wear-rules.js'
import {fumes,pipe} from '../public/puffs-rules.js'

const old=Object.keys(wornTypes),paint=0x9a1f1f
// The part of a thousand cars of a kind that is worn round a place, all in the same district.
const part=(type,x,z)=>{
  const where=districtOf(x,z);let n=0,all=0
  for(let i=0;i<1000;i++){const u=x+i%40*3.1,v=z+Math.floor(i/40)*3.7;if(districtOf(u,v)!==where)continue;all++;if(wornOf(standId(u,v),type,paint))n++}
  assert.ok(all>500);return n/all
}
const town=[centres[0][0],centres[0][1]],small=towns.find(([,x,z])=>districtOf(x,z)==='small').slice(1,3)
let land;for(let x=20000;!land;x+=1000)if(districtOf(x,60000)==='country'&&districtOf(x+130,60100)==='country')land=[x,60000]

test('B2188: only old and cheap kinds are ever worn, never a new or a dear one',()=>{
  assert.ok(old.length>=12)
  for(const type of ['Laada','Kopikas','Moskiito','Volang','Saabas','Fookus'])assert.ok(old.includes(type),type)
  for(const c of cars){
    if(c.worn){assert.ok(c.worn>0&&c.worn<=1&&c.price<6000,c.type);continue}
    for(let i=0;i<200;i++)assert.equal(wornOf(`p${land[0]+i}.0:${land[1]}.0`,c.type,paint),0,c.type)
  }
  assert.equal(wornOf('p1.0:2.0','constructor',0),0)
})
test('B2188: the same id looks the same to everybody, and after it is taken; a bought car or a mission\'s is as new',()=>{
  let worn=0
  for(let i=0;i<400;i++){
    const id=`${land[0]+i*7.5},${land[1]},${i}`,n=wornOf(id,'Laada',paint)
    assert.equal(wornOf(id,'Laada',paint),n);assert.equal(wornOf('traffic:'+id,'Laada',paint),n)
    if(!n)continue
    worn++;assert.ok(validWorn(n,'Laada'));const q=unpack(n);assert.equal(pack(q),n);assert.ok(q.rust||q.part,'something shows')
  }
  assert.ok(worn>250)
  for(const id of ['own-12','own-1,2,3','mission','',undefined,null,7])assert.equal(wornOf(id,'Laada',paint),0,String(id))
  assert.deepEqual(homeOf('p-12.5:300.0'),[-12.5,300]);assert.deepEqual(homeOf('traffic:1.5,-2,31'),[1.5,-2]);assert.equal(homeOf('own-4'),null)
})
test('B2188: more of them are worn in the country and in small towns than in the middle of Tallinn',()=>{
  assert.equal(districtOf(...town),'centre')
  for(const type of ['Laada','Fookus']){
    const a=part(type,...town),b=part(type,...small),c=part(type,...land)
    assert.ok(a>0&&b>a*2&&c>b,`${type} ${a} ${b} ${c}`)
    assert.ok(Math.abs(a-shares.centre*wornTypes[type])<.06&&Math.abs(c-shares.country*wornTypes[type])<.06)
  }
})
test('B2188: the odd panel is of a colour that can be told from the car\'s, and an opening door has it on its own side only',()=>{
  const far=(a,b)=>[16,8,0].reduce((s,k)=>s+Math.abs((a>>k&255)-(b>>k&255)),0),parts=new Set()
  for(const color of [...tones,paint,0xffffff,0x101010])for(let i=0;i<300;i++){
    const n=wornOf(standId(land[0]+i*3,land[1]),'Kopikas',color),q=unpack(n);if(!q.part)continue
    parts.add(q.part);assert.ok(far(tones[q.tone],color)>=140)
    assert.equal(doorTone(n,-1),q.part===1?tones[q.tone]:null);assert.equal(doorTone(n,1),q.part===2?tones[q.tone]:null)
  }
  assert.deepEqual([...parts].sort(),[1,2,3,4]);assert.equal(doorTone(undefined,1),null)
})
test('B2188: the two numbers in a car\'s place keep the look and the body\'s measures as 32-bit floats, and move nothing',()=>{
  for(const c of cars.filter(c=>c.worn))for(const n of [1,pack({rust:3,part:4,tone:7,seed:15}),1234]){
    const row=rowOf(c.type,n);assert.equal(rowOf(c.type,n),row)
    for(const [i,v] of row.entries()){assert.equal(Math.fround(v),v);assert.equal(Math.fround(1+v*40),1);assert.ok(v>0||i)}
    const q=readRow(row),near=(k,v)=>assert.ok(Math.abs(q[k]-v)<=STEPS[k][1]*.51,`${c.type} ${k} ${q[k]} ${v}`)
    assert.equal(q.worn,n);near('tyre',c.wheels[3]);near('axle',c.wheels[2]);near('sill',c.door.sill);near('waist',c.door.waist);near('door',c.door.length)
    assert.ok(Math.abs(q.hinge-c.door.hinge)<=STEPS.hinge[1]*.51)
  }
  assert.equal(rowOf('Laada',0),null);assert.equal(rowOf('Sport',5),null)
})
test('B2188: the server takes only a number that can be, for a kind that can be worn',()=>{
  assert.ok(validWorn(1,'Laada'));assert.ok(validWorn(pack({rust:3,part:4,tone:7,seed:15}),'Laada'))
  for(const n of [0,-1,1.5,MOST,NaN,'5',null,undefined,pack({part:5})])assert.ok(!validWorn(n,'Laada'),String(n))
  assert.ok(!validWorn(1,'Sport')&&!validWorn(1,'toString'))
  assert.ok(readFileSync(new URL('../server/msg/position.mjs',import.meta.url),'utf8').includes('old:ride&&validWorn(m.pos.old,ride)'))
})
test('B2188: a worn car smokes as it idles and sets off, not as it cruises or brakes, and only a few of them',()=>{
  assert.ok(pipe(0)>0&&pipe(2,-2)>pipe(0)&&pipe(-2,-2)>pipe(0));assert.equal(pipe(14),0);assert.equal(pipe(14,-3),0);assert.equal(pipe(6,4),0)
  assert.ok(fumes.cars<=4&&fumes.puffs<=40)
})
