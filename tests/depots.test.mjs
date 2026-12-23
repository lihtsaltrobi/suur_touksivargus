// B1790: the homes of the emergency services: the data (server/depots.json) and where their vehicles stand.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {homeOf,nearestOf,spotsOf,sizes,toMap,MOST} from '../public/depot-rules.js'
import {padOf,keepOf} from '../public/depot-yard.js'
import {depots,data} from '../server/geo.mjs'
import {inside} from '../public/shapes.js'

const file=JSON.parse(readFileSync(new URL('../server/depots.json',import.meta.url))),homes=depots.map(homeOf)
const within=(line,x,z)=>{let c=false;for(let i=0,j=line.length-1;i<line.length;j=i++){const [a,b]=line[i],[u,v]=line[j];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}

test('police, fire and ambulance homes all over the country, with the source and the licence',()=>{
  assert.match(file.license,/ODbL/);assert.match(file.credit,/OpenStreetMap/);assert.match(file.retrieved,/^\d{4}-\d\d-\d\d$/)
  for(const [kind,least] of [['police',50],['fire',85],['ambulance',28]]){
    const list=homes.filter(h=>h.kind===kind);assert.ok(list.length>=least,kind+' '+list.length)
    // Nobody in Tallinn or Tartu is far from one.
    for(const [x,z] of [[0,0],[117400,115600]])assert.ok(Math.hypot(nearestOf(homes,kind,x,z).x-x,nearestOf(homes,kind,x,z).z-z)<4500,kind)
  }
  for(const h of homes){assert.ok(h.bays.length>=1&&h.bays.length<=MOST,h.name);assert.ok(h.out,h.name);for(const b of h.bays)assert.ok(Math.hypot(b.x-h.x,b.z-h.z)<60,h.name)}
})

test('the vehicles stand clear of houses and carriageways: Tallinn, Tartu and the countryside',async()=>{
  const some=homes.filter((h,i)=>Math.hypot(h.x,h.z)<4000||Math.hypot(h.x-117000,h.z-115500)<4500||i%9===0);assert.ok(some.length>25)
  for(const h of some){
    const i=Math.round(h.bays[0].x/300),j=Math.round(h.bays[0].z/300),t=[]
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)t.push(await data('tile',i+u,j+v))
    assert.ok(t.some(q=>q.depots?.some(r=>r[1]===h.x&&r[2]===h.z)),h.name+' goes out with its tile')
    const [W,L]=sizes[h.kind]
    for(const b of h.bays)for(const u of [-W/2,0,W/2])for(const v of [-L/2,0,L/2]){
      const [x,z]=toMap(b.x,b.z,b.a,u,v)
      for(const q of t){
        for(const o of q.blocks||[])assert.ok(!within(o.line,x,z),h.name+' in a house')
        for(const w of q.ways||[])if(w.width>=4&&!w.bridge&&!w.tunnel)for(let k=1;k<w.line.length;k++){
          const [a,c]=w.line[k-1],dx=w.line[k][0]-a,dz=w.line[k][1]-c,f=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1)))
          assert.ok(Math.hypot(a+dx*f-x,c+dz*f-z)>w.width/2-.01,h.name+' on a street')
        }
      }
    }
  }
})

test('a row is found on free ground with a clear way to the street, or nothing at all',()=>{
  const wall=[[-10,-20],[10,-20],[10,-8],[-10,-8],[-10,-20]],street={line:[[-80,20],[80,20]],width:7},map={blocks:[wall],wet:[],lots:[],ways:[street],posts:[],trees:[],rails:[]}
  let s;try{s=spotsOf({kind:'fire',x:0,z:-14},map,[])}catch(e){assert.fail('map fields: '+e.message)}
  assert.equal(s.bays.length,3);assert.equal(s.pad,1);assert.ok(Math.abs(s.out[1]-20)<4)
  for(const [x,z] of s.bays)assert.ok(!within(wall,x,z)&&z<20-3.5)
  assert.equal(spotsOf({kind:'fire',x:0,z:-14},{...map,ways:[]},[]),null,'no street, no yard')
})

test('the yard: its paving reaches the street, and nothing else is put on it',()=>{
  const h=homeOf(['police',0,0,'P',[[-3.4,0,0],[0,0,0],[3.4,0,0]],[0,-15],1]),[row,way]=padOf(h)
  for(const b of h.bays)for(const v of [-2.4,2.4])assert.ok(within(row,b.x+.9,b.z+v))
  assert.ok(Math.min(...way.map(p=>p[1]))<=-14.9)
  const keep=keepOf(h);assert.ok(keep.some(([x,z])=>Math.hypot(x,z+8)<2.5));assert.ok(keep.every(k=>k.every(Number.isFinite)))
})
