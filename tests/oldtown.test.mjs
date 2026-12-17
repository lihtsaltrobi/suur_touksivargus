import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {inOldTown,oldTile,unpack,roofHeight,fronts,row,kinds,covers,spires,roofTone,toomas,toomasAt,toomasTurn} from '../public/oldtown-rules.js'
import {within} from '../public/roadway.js'

const {tiles,source}=JSON.parse(gunzipSync(readFileSync(new URL('../server/oldtown.json.gz',import.meta.url))))
const packed=Object.values(tiles).flat(),town=packed.map(unpack),houses=town.filter(h=>h.floor!==null)

test('B1012: the old town ends at its walls',()=>{
  for(const [x,z] of [[627,152],[742,-328],[288,301],[459,279],[900,200]])assert.ok(inOldTown(x,z),x+','+z)
  for(const [x,z] of [[0,0],[503,488],[1100,100],[600,700],[229,-327]])assert.ok(!inOldTown(x,z),x+','+z)
  for(const key of Object.keys(tiles))assert.ok(oldTile(...key.split(',').map(Number)),key)
  assert.ok(!oldTile(-1,0)&&!oldTile(2,3));assert.match(source,/OpenStreetMap/)
})
test('B1012: every packed house has an outline, a roof over it and stands in the tile that holds it',()=>{
  assert.ok(houses.length>650);assert.ok(town.length-houses.length>30,'pieces of the town wall')
  for(const [key,list] of Object.entries(tiles))for(const h of list.map(unpack)){
    assert.ok(h.blocks.length&&h.blocks.every(b=>b.line.length>3&&b.line[0].join()===b.line.at(-1).join()))
    const [x,z]=h.floor===null?[h.x,h.z]:h.blocks[0].line[0];assert.ok([x,z].every((v,i)=>Math.abs(v/300-key.split(',')[i])<.501),key+' holds '+x+','+z)
    assert.ok(h.top>2,'a roof at '+h.x+','+h.z)
  }
  // The laser data gives flat roofs to few: most of the old town is under sloping red tiles.
  const red=houses.filter(h=>h.roofs.some((v,i)=>i%10===0&&v===covers.tiles)).length
  assert.ok(red/houses.length>.6,red+' of '+houses.length)
  assert.ok(roofTone(houses[0],covers.tiles)>>16>0xa0)
})
test('B1012: feet stand on the slope of the roof, and nowhere beside it',()=>{
  const house=unpack([0,-1,100,10,200,[[-50,-40,50,-40,50,40,-50,40]],[[]],[],[],[0,-50,60,-40,50,60,-40,50,90,0,0,-50,60,-40,50,90,0,-50,90,0,0,50,60,40,-50,60,40,-50,90,0,0,50,60,40,-50,90,0,50,90,0]])
  const at=roofHeight(house);assert.equal(house.top,9)
  for(const [x,z,y] of [[100,200,9],[100,198,7.5],[102,203,6.75],[97,196.1,6.075]])assert.ok(Math.abs(at(x,z)-y)<.02,at(x,z)+' at '+x+','+z)
  assert.equal(at(106,200),undefined);assert.equal(at(100,205),undefined)
})
test('B1012: walls are filled from the ground up with small windows, and fire walls stay blind',()=>{
  const all=Object.values(row)
  for(const h of town)for(let i=0;i<h.walls.length;i+=7){
    const [a,b,c,d,low,high,blind]=h.walls.slice(i,i+7).map((v,k)=>k<6?v/10:v),list=fronts(h,Math.hypot(a-c,b-d),low,high,blind)
    assert.ok(Math.abs(list[0].low-low)<1e-9&&Math.abs(list.at(-1).high-high)<1e-9)
    for(const [k,f] of list.entries()){assert.ok(all.includes(f.row)&&f.bays>0&&(!k||Math.abs(f.low-list[k-1].high)<1e-9));if(blind)assert.ok(f.row===row.plain||f.row===row.stone)}
  }
  const house={kind:kinds.house,x:1,z:2,colour:-1}
  assert.ok([row.door,row.shop].includes(fronts(house,12,0,9.9)[0].row));assert.equal(fronts(house,12,0,9.9).length,3)
  assert.equal(fronts({...house,kind:kinds.church},20,0,12)[0].row,row.gothic)
  assert.equal(fronts({...house,kind:kinds.hall},20,0,12)[0].row,row.arcade)
})
test('B1012: the spires stand on their own churches at their real heights',()=>{
  for(const s of spires.filter(s=>s.outline)){
    const house=houses.find(h=>h.blocks.some(b=>within(b.line,s.x,s.z)));assert.ok(house,(s.name||'part')+' stands on a house')
    if(s.cut)assert.ok(Math.max(...house.roofs.filter((_,i)=>i%10%3===2&&Math.hypot(house.roofs[i-1]/10+house.x-s.x,house.roofs[i+1]/10+house.z-s.z)<s.clear-1))/10<=s.cut+.1,s.name)
  }
  const tall=name=>spires.find(s=>s.name===name).outline.at(-1)[0]
  assert.deepEqual([tall('Oleviste'),tall('Niguliste'),tall('Raekoda')],[123.8,105,64])
})
test('B1472: Vana Toomas stands on the Town Hall spire tip, guard-sized, flag downwind',()=>{
  const hall=spires.find(s=>s.name==='Raekoda'),at=toomasAt(hall),feet=at.y-toomas.spindle
  assert.ok(Math.abs(feet-hall.outline.at(-1)[0])<=.5&&at.x===hall.x&&at.z===hall.z)
  assert.deepEqual(spires.filter(s=>s.toomas),[hall])
  const ys=toomas.parts.flat().map(p=>p[1]),body=toomas.parts.slice(0,6).flat().map(p=>p[1])
  assert.ok(Math.max(...body)>1.5&&Math.max(...body)<2&&Math.min(...ys)===0&&Math.max(...ys)<2.5)
  // Calm: the flag points within 15 degrees of the trees' lean.
  for(let t=0;t<600;t+=7)assert.ok(Math.abs(toomasTurn(t,0)-Math.atan2(-.34,.94))<.26)
})
