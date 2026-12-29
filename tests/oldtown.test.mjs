import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {inOldTown,onToompea,lift,oldTile,unpack,roofHeight,fronts,drawnParts,row,kinds,covers,spires,roofTone,toomas,toomasAt,toomasTurn} from '../public/oldtown-rules.js'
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
    assert.ok(h.top>(h.floor===null?1:2),'a roof at '+h.x+','+h.z)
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
test('B1477: the Toompea wall stands along Falgi tee and round the castle, and follows the bank',()=>{
  const pieces=town.filter(h=>h.floor===null),at=(x0,x1,z0,z1)=>pieces.filter(h=>h.x>x0&&h.x<x1&&h.z>z0&&h.z<z1)
  // Kuberneri aed's wall over Falgi tee from Pikk Hermann east, and the bastion below the road.
  assert.ok(at(170,260,394,402).length>=6,'Falgi tee north side');assert.ok(at(210,280,428,438).length>=3,'Falgi tee bastion')
  // The castle's west wall from Pilsticker to Pikk Hermann and the north edge over Toompuiestee.
  assert.ok(at(130,160,230,375).length>=10);assert.ok(at(190,340,-15,130).length>=6)
  assert.ok(onToompea(200,398)&&!onToompea(600,100)&&!onToompea(700,-450),'not the earth bastions of the lower town')
  // On a bank the piece starts at the low corner and keeps its height over the high one.
  const piece=at(170,260,394,402)[0],{top}=piece,highs=piece.walls.filter((_,i)=>i%7===5)
  assert.ok(piece.walls.every((v,i)=>i%7!==4||v===0),'from the ground up')
  lift(piece,3.5);assert.ok(Math.abs(piece.top-top-3.5)<1e-9&&piece.walls.filter((_,i)=>i%7===5).every((v,i)=>v===highs[i]+35))
  lift(piece,0);assert.equal(piece.top,top)
  // A full wall by a tower is tall enough already: lifted only where the bank climbs over 6.2 m of it.
  const full={walls:[0,0,40,0,0,74,1],gables:[],roofs:[],top:7.4}
  lift(full,4);assert.equal(full.walls[5],74);lift(full,7);assert.equal(full.walls[5],82)
})
test('B1763: the painted parts of an old wall are known: shutters, doors, shop fronts',()=>{
  // Walls in tenths of a metre, from the house's own middle: one 11.6 m wide, 9.9 m high, along x.
  const at=x=>({x,z:0,kind:kinds.house??1,colour:-1,walls:[-58,0,58,0,0,99,0]}),edge=h=>({a:[h.x-5.8,0],tx:1,tz:0,len:11.6})
  const seen=new Set()
  for(let x=0;x<40;x++){
    const h=at(x),rows=fronts(h,11.6,0,9.9),parts=drawnParts(h,edge(h),0,9.9)
    for(const f of rows)seen.add(f.row)
    const upper=parts.filter(p=>p[2]>3.3&&p[3]<6.6)
    assert.equal(upper.length,4)
    if(rows[1].row===row.shutter)assert.ok(Math.abs(upper[0][1]-upper[0][0]-74/128*2.9)<.01) // the shutters too
    for(const [u,v,p,q] of parts)assert.ok(u>=0&&v<=11.6&&p<q)
    assert.equal(drawnParts(h,{...edge(h),a:[h.x-5.8,3]},0,9.9).length,0) // another wall
  }
  assert.ok(seen.has(row.shutter)&&seen.has(row.shop)&&seen.has(row.door))
})
