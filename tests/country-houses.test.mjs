// B2262: the houses and yards outside the big cities.
import test from 'node:test'
import assert from 'node:assert/strict'
import {countryType,homes,flats,sheds,ETAK,eavesOf} from '../public/country-house-rules.js'
import {countryRoof,mainRect} from '../public/country-roof-rules.js'
import {yardOf,boxOf,nearestWay,blockTrees} from '../public/country-yard-rules.js'
import {TYPES,invalid,classify,plan} from '../public/housing-rules.js'
import {placeOf} from '../public/housing.js'
import {OPEN,VILLAGE,SMALL,TOWN} from '../public/place-rules.js'
import {guess,guessHouses} from '../server/house-guess.mjs'
import {kindsOf,countryside} from '../server/settled.mjs'
import {within} from '../public/roadway.js'
import {layYards} from '../public/country-yard-job.js'
import {streetData,layStreets} from '../public/street-job-rules.js'
import {finish} from '../public/build-steps.js'
import {posted} from './posted.mjs'

const rect=(w,d,a=0,x=0,z=0)=>{const c=Math.cos(a),s=Math.sin(a);return [[0,0],[w,0],[w,d],[0,d],[0,0]].map(([u,v])=>[x+u*c-v*s,z+u*s+v*c])}
const type=(line,h,more)=>countryType({h,...plan(line),...more})

test('B2262 every countryside type is a valid one, and belongs to one of the three sets',()=>{
  const country=Object.keys(TYPES).filter(id=>TYPES[id].country)
  for(const id of country)assert.equal(invalid(TYPES[id]),'',id)
  assert.deepEqual([...homes,...flats,...sheds].sort(),country.sort())
})
test('B2262 a farm: a low home, a shed, a barn',()=>{
  for(let k=0;k<40;k++){
    const n=k*.37
    assert.ok(homes.has(type(rect(14+n/4,8,.3),6,{place:OPEN,eaves:2.8,etak:ETAK.HOME})))
    assert.ok(['laudkuur','kivikuur'].includes(type(rect(6+n/8,4),3,{place:OPEN,eaves:2.2,etak:ETAK.OUT})))
    assert.ok(['laut','kuun'].includes(type(rect(30+n,11),6,{place:OPEN,eaves:3,etak:ETAK.OUT})))
  }
})
test('B2262 a small town: old blocks of flats, nothing new',()=>{
  for(let k=0;k<40;k++){
    assert.ok(flats.has(type(rect(40+k,12),14,{place:SMALL,etak:ETAK.HOME,levels:5})))
    assert.ok(flats.has(type(rect(24+k/3,11),6.5,{place:SMALL,etak:ETAK.HOME})))
  }
})
test('B2262 a church and a shop keep their look, and no type is chosen without a place: a city stays as it was',()=>{
  assert.equal(type(rect(20,10),9,{place:VILLAGE,kind:'church'}),'')
  assert.equal(type(rect(20,10),4,{place:VILLAGE,shop:true}),'')
  const f={h:6,...plan(rect(14,8)),eaves:2.8,measured:true,etak:ETAK.HOME,labels:['Harju maakond','Tallinn','Kristiine linnaosa','Tondi asum']}
  assert.ok(!TYPES[classify(f)]?.country);assert.ok(!TYPES[classify({...f,place:null})]?.country);assert.ok(TYPES[classify({...f,place:OPEN})].country)
})
test('B2262 the walls under a roof: never lower than a door, always under the ridge',()=>{
  assert.equal(eavesOf('taluhoone',6,1.4),2.25);assert.equal(eavesOf('laudkuur',3,1),1.7);assert.equal(eavesOf('taluhoone',5,undefined),undefined)
  assert.ok(eavesOf('taluhoone',5,4.9)<=4.5)
})
test('B2262 a roof stands out over the walls, its ridge along the house; one with a porch has it over the house',()=>{
  const r=countryRoof(rect(14,8,.4,100,50).slice(0,4),2.6,6,{over:.4})
  assert.equal(r.sheets.length,2);assert.ok(Math.abs(r.width-8)<.01&&Math.abs(r.length-14)<.01);assert.equal(r.main,null)
  assert.ok(Math.abs(Math.hypot(r.ridge[1][0]-r.ridge[0][0],r.ridge[1][1]-r.ridge[0][1])-14)<.01)
  for(const s of r.sheets){assert.ok(s[0][1]<2.6&&Math.abs(s[2][1]-6)<1e-9)}
  const porch=[[0,0],[14,0],[14,8],[9,8],[9,10],[6,10],[6,8],[0,8]],m=mainRect(porch)
  assert.ok(m&&Math.abs(m.share-112/118)<.01)
  assert.equal(countryRoof(rect(8,4).slice(0,4),2.2,3.4,{lean:true}).plan.kind,'lean')
  // A star has none.
  assert.equal(mainRect([...Array(16)].map((_,k)=>[Math.cos(k*Math.PI/8)*(k%2?4:9),Math.sin(k*Math.PI/8)*(k%2?4:9)])),null)
})
test('B2262 a house the building model lacks: a shed is low, a home has a roof, what is known stays',()=>{
  assert.ok(guess(rect(4,3),6.4).h<3);assert.equal(guess(rect(4,3),6.4).etak,ETAK.OUT)
  const home=guess(rect(14,9),6.4,[0,0,'','','house',''])
  assert.ok(home.etak===ETAK.HOME&&home.eaves===2.7&&home.h>5&&home.h<7)
  const had={line:rect(9,9),h:7,eaves:3},city={line:rect(9,9),h:6.4}
  assert.equal(guessHouses([had])[0],had);assert.equal(guessHouses([city],[],()=>false)[0],city)
})
test('B2262 the kind of place of a house is that of the roads, and a city has none',()=>{
  assert.equal(countryside(0,0),false);assert.equal(kindsOf(0,0),null)
  const t={x:0,z:0,settled:'01-231222'}
  assert.equal(placeOf(t,-100,-100),0);assert.equal(placeOf(t,100,-100),null);assert.equal(placeOf(t,0,-100),1);assert.equal(placeOf(t,0,10),3);assert.equal(placeOf({x:0,z:0},0,0),null)
})

const road={width:5,line:[[-80,30],[80,30]]},free=(line,ways=[road])=>(x,z,r,walls=0)=>{
  const near=line.some((p,i)=>{if(!i)return false;const [a,b]=line[i-1],dx=p[0]-a,dz=p[1]-b,s=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(a+dx*s-x,b+dz*s-z)<r+walls})
  return !near&&!within(line,x,z)&&!ways.some(w=>nearestWay([w],x,z,1e4).d<w.width/2+r+.3)
}
test('B2262 a yard: a drive from the road to a place beside the house, nothing on the road, the same every time',()=>{
  let drives=0,trees=0,gardens=0
  for(const place of [OPEN,VILLAGE,SMALL,TOWN])for(let k=0;k<30;k++){
    const line=rect(12+k%5,8,(k%7)*.2-.6,-6+k*.31,-4),f=free(line),y=yardOf({line,place,ways:[road],free:f})
    assert.deepEqual(y,yardOf({line,place,ways:[road],free:f}))
    if(y.drive){drives++;assert.ok(y.drive.len<70&&!within(line,y.drive.x,y.drive.z))}
    trees+=y.trees.length;gardens+=y.fields.some(q=>q.kind==='dirt')?1:0
    for(const [x,z] of y.trees)assert.ok(!within(line,x,z)&&z<27.5)
    for(const b of y.blocks)if(b.solid)assert.ok(!within(line,b.x,b.z)&&b.z<28,'a fence on the road')
    for(const q of y.fields){assert.equal(q.ring.length,4);for(const p of q.ring)assert.ok(p.every(Number.isFinite))}
  }
  assert.ok(drives>110,'drives '+drives);assert.ok(trees>240);assert.ok(gardens>50)
})
test('B2262 the ends of a drive: none without a road, up to the asphalt where the road ends',()=>{
  const line=rect(12,8),bare=yardOf({line,place:OPEN,ways:[],free:free(line,[])})
  assert.equal(bare.drive,null);assert.ok(bare.trees.length)
  assert.ok(nearestWay([{width:4,line:[[30,40],[30,90]]}],30,0,100).last);assert.ok(!nearestWay([road],0,0,100).last)
  assert.ok(boxOf(line).half[0]===6)
  assert.ok(blockTrees({line:rect(40,12),free:()=>true}).length>=2)
})

const house=(line,kind,h=6)=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return {line,kind,h,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}}
const tile=(settled,more={})=>({x:0,z:0,ways:[{width:5,name:'Proovi',surface:'asphalt',line:[[-150,30],[150,30]]}],reach:[],lots:[],ponds:[],rails:[],trams:[],stops:[],areas:[],crossings:[],grades:[],decks:[],lie:null,props:[],
  grid:Array.from({length:289},()=>16),solids:[house(rect(13,8,.1,-90,0),'taluhoone'),house(rect(13,8,0,-20,0),'krohveramu'),house(rect(12,9,-.1,60,-5),'laudmaja'),house(rect(6,4,0,-60,-20),'laudkuur',3)],
  yard:{season:'summer',settled,mask:null,yards:null,keep:[],doors:[],rides:[],boxes:[],beyond:[]},...more})
test('B2262 a tile\'s yards: each home has one, a city none, and nothing lies in what a feature keeps clear',()=>{
  const out=finish(layYards(tile('111111111')))
  assert.equal(out.count.homes,3);assert.ok(out.count.drives>=2&&out.trees.length>3&&out.keep.length%3===0)
  assert.deepEqual(out,finish(layYards(tile('111111111'))))
  const city=finish(layYards(tile('---------')));assert.equal(city.count.homes,0);assert.equal(city.lots.length,0)
  assert.equal(finish(layYards(tile('111111111',{solids:[]}))),null)
  // A clearing round the first home: only the others have a yard, and nothing is put in it.
  const kept=tile('111111111');kept.yard.keep=[[-84,4,45]]
  const more=finish(layYards(kept));for(const [x,z] of more.trees)assert.ok(Math.hypot(x+84,z-4)>45)
  for(const l of more.lots)for(const b of l.blocks||[])assert.ok(Math.hypot(b[0]+84,b[1]-4)>45)
  // So does the page's map of odd ground.
  const wet=tile('111111111');wet.yard.mask=new Uint8Array(51*51).fill(1)
  const none=finish(layYards(wet));assert.equal(none.lots.length+none.trees.length,0)
})
test('B2262 the yards are the same laid by a worker as on the page, and leave with the streets',()=>{
  const triangulate=()=>[],get=t=>finish(streetData(t,{free:()=>true,triangulate,snow:false,season:'summer'}))
  const job=get(tile('222222222')),here=finish(layStreets(job)),there=finish(layStreets(posted(job)))
  assert.deepEqual(there,here);assert.equal(here.yards.count.homes,3);assert.ok(here.props.length&&here.yards.trees.length)
  const bare=tile('222222222');delete bare.yard;assert.equal(finish(layStreets(get(bare))).yards,undefined)
})
