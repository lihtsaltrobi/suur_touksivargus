import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {data,E,N,project,inverse} from '../server/geo.mjs'
import {indexBuildings,decode,reaches} from '../server/land.mjs'
import {within} from '../public/roadway.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

test('EPSG:3301 projection and inverse across Estonia',()=>{
  assert.deepEqual(project([24.734286,59.43847]),[0,0])
  for(const [lon,lat] of [[22.5,58.4],[27.2,57.7],[24.75,59.44]]){
    const [a,b]=inverse(...project([lon,lat]))
    assert.ok(Math.abs(lon-a)+Math.abs(lat-b)<.000001)
  }
})
test('bundled OSM tiles cover the office and Pelgulinn',async()=>{
  for(const i of [0,-3])assert.ok((await data('tile',i,0)).ways.length>0)
  const {ways}=await data('tile',-3,0)
  assert.ok(ways.some(w=>w.width===4))
  assert.ok(ways.some(w=>w.width===5.5&&w.name))
  assert.equal(await data('tile',9000,9000),null)
})
test('mapped vegetation, trolley segments and school entrances have local tile data',async()=>{
  const keys=new Set()
  for(let i=-2;i<=0;i++)for(let j=0;j<=2;j++){
    const {details=[]}=await data('tile',i,j)
    for(const [kind,x,z,...tail] of details){
      keys.add(kind)
      assert.ok(Math.abs(x-i*300)<=150&&Math.abs(z-j*300)<=150)
      assert.ok(tail.every(Number.isFinite))
      assert.equal(tail.length,kind==='wire'?2:0)
    }
  }
  for(const name of ['school','wire','tree','shrub'])assert.ok(keys.has(name))
})
test('CityGML import selects the bottom face and keeps measured height',async()=>{
  const face=h=>'<gml:posList>'+[[0,0],[1,0],[1,1],[0,0]].map(([x,z])=>[N-z,E+x,h].join(' ')).join(' ')+'</gml:posList>'
  const doc='<core:cityObjectMember><bldg:measuredHeight uom="m">12</bldg:measuredHeight>'+face(20)+face(8)+'</core:cityObjectMember>'
  const tiles=await indexBuildings(Readable.from([doc.slice(0,77),doc.slice(77)]),E,N)
  assert.deepEqual(tiles.get('0,0'),[{line:[[0,0],[1,0],[1,1],[0,0]],h:12}])
})
test('CityGML footprint survives a ramp and a stray low vertex, height skips a mast (B1412)',async()=>{
  const face=pts=>'<gml:posList>'+[...pts,pts[0]].map(([x,z,y])=>[N-z,E+x,y].join(' ')).join(' ')+'</gml:posList>'
  const floor=[[0,0,10],[20,0,10],[20,10,10],[0,10,10]],ramp=[[20,0,10],[26,0,7],[26,10,7],[20,10,10]]
  const up=(ring,y)=>ring.map(([x,z])=>[x,z,y]).reverse()
  const doc='<core:cityObjectMember><bldg:measuredHeight uom="m">80</bldg:measuredHeight>'+
    face(floor)+face(ramp)+face(up(floor,22))+face(up([[9,4],[10,4],[10,5],[9,5]],60))+
    // A wall down to a vertex 30 m underground used to make the floor and leave no bottom face.
    face([[0,0,-20],[20,0,10],[20,0,22],[0,0,22]])+'</core:cityObjectMember>'
  const blocks=(await indexBuildings(Readable.from([doc]),E,N)).get('0,0')
  const ring=pts=>[...pts,pts[0]].map(([x,z])=>[x,z])
  assert.deepEqual(blocks,[{line:ring(floor),h:12},{line:ring(ramp),h:12}])
})
test('a spire stands as its own block, a wheel rim and a mast do not (B1412)',async()=>{
  const face=pts=>'<gml:posList>'+[...pts,pts[0]].map(([x,z,y])=>[N-z,E+x,y].join(' ')).join(' ')+'</gml:posList>'
  const up=(ring,y)=>ring.map(([x,z])=>[x,z,y]).reverse(),sq=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]]
  const base=sq(0,40,0,40).map(([x,z])=>[x,z,0])
  // A spire over 6 x 6 m to 40 m, four thin strips round an empty 12 x 12 m square at 30 m, a 1 m² mast to 60 m.
  const spire=sq(2,8,2,8).map((p,i,s)=>face([[5,5,40],[...s[(i+1)%4],10],[...p,10]])).join('')
  const rim=[sq(20,32,20,21),sq(20,32,31,32),sq(20,21,21,31),sq(31,32,21,31)].map(r=>face(up(r,30))).join('')
  const doc='<core:cityObjectMember><bldg:measuredHeight uom="m">60</bldg:measuredHeight>'+face(base)+face(up(sq(0,40,0,40),10))+
    spire+rim+face(up(sq(35,36,35,36),60))+'</core:cityObjectMember>'
  const blocks=(await indexBuildings(Readable.from([doc]),E,N)).get('0,0')
  assert.deepEqual(blocks.map(b=>b.h),[10,40])
  assert.deepEqual(blocks[1].line,[[2,2],[8,2],[8,8],[2,8],[2,2]])
})
test('a tower on a podium stands as two steps that share their seam (B1413)',async()=>{
  const face=pts=>'<gml:posList>'+[...pts,pts[0]].map(([x,z,y])=>[N-z,E+x,y].join(' ')).join(' ')+'</gml:posList>'
  const up=(ring,y)=>ring.map(([x,z])=>[x,z,y]).reverse(),sq=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]]
  const doc='<core:cityObjectMember><bldg:measuredHeight uom="m">50</bldg:measuredHeight>'+face(sq(0,40,0,40).map(([x,z])=>[x,z,0]))+
    face(up(sq(0,40,0,40),10))+face(up(sq(10,30,10,30),50))+'</core:cityObjectMember>'
  const blocks=(await indexBuildings(Readable.from([doc]),E,N)).get('0,0')
  const ring=pts=>[...pts,pts[0]]
  assert.deepEqual(blocks,[
    {line:ring(sq(0,40,0,40)),h:10,holes:[ring([[10,10],[10,30],[30,30],[30,10]])],cover:[4,4,50],step:1},
    {line:ring(sq(10,30,10,30)),h:50,cover:[0,4,10],step:1}])
})
test('LoD2 landmarks stand in height steps: Estonia, Lennusadam, Viru, Kultuurikatel (B1413)',async()=>{
  const doc=gunzipSync(readFileSync(new URL('./fixtures/lod2-landmarks.gml.gz',import.meta.url))).toString()
  const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2
  const houses=[]
  for(const m of doc.split('</core:cityObjectMember>').slice(0,-1))houses.push([...(await indexBuildings(Readable.from([m+'</core:cityObjectMember>']),E,N)).values()].flat().filter(b=>!b.beyond))
  const [estonia,lennusadam,hotel,viru,katel,t1,oleviste,tv]=houses
  const levels=bs=>[...new Set(bs.filter(b=>b.step).map(b=>b.h))].sort((p,q)=>p-q)
  const towers=bs=>bs.filter(b=>!b.step).map(b=>b.h)
  // Estonia: the entrance wing, the side wings, the foyers, the two halls under the 30.8 m stage roofs.
  assert.deepEqual(levels(estonia),[6.33,19.08,22.09,26.5,30.8])
  // Lennusadam: the low end, the side bays and the domes of the seaplane hangar.
  assert.deepEqual(levels(lennusadam),[6.59,16.31,21.97])
  // Hotel Viru stands 69.5 m on a 12–31 m podium; Viru keskus reaches 39 m over a 17–21 m mall.
  assert.deepEqual(levels(hotel),[12.26,17.94,30.59,69.5])
  assert.deepEqual(levels(viru),[6.3,17.32,21.27,29.53,39.07])
  const tower=hotel.filter(b=>b.h===69.5).reduce((s,b)=>s+area(b.line),0),all=hotel.reduce((s,b)=>s+area(b.line)+(b.holes||[]).reduce((t,h)=>t+area(h),0),0)
  assert.ok(tower>1200&&tower<1400&&all>9000&&all<9800,tower+' '+all)
  // Kultuurikatel: the boiler hall in steps, the chimney its own block (B1412).
  assert.deepEqual(levels(katel),[8.92,17.27,21.54,26.08])
  assert.deepEqual(towers(katel),[91.82])
  // B1412 stays: T1 35.4 m (its wheel no block), Oleviste's spire 144.7 m, the TV tower 277.8 m.
  assert.equal(Math.max(...levels(t1)),35.41);assert.deepEqual(towers(t1),[])
  assert.deepEqual(towers(oleviste),[144.68]);assert.equal(Math.max(...levels(oleviste)),57.86)
  assert.deepEqual(towers(tv),[277.79]);assert.equal(Math.max(...levels(tv)),174.56)
  // The steps do not overlap: a podium's hole is where a higher step stands.
  for(const bs of houses)for(const b of bs.filter(b=>b.step))for(const o of bs.filter(o=>o.step&&o!==b)){
    const [x,z]=o.line[0],[u,v]=o.line[1],[px,pz]=[(x+u)/2-(v-z)*.01,(z+v)/2+(u-x)*.01]
    assert.ok(!(within(b.line,px,pz)&&!(b.holes||[]).some(h=>within(h,px,pz))))
  }
})
test('WCS elevation, street names and WMS image forwarding with local fixtures',async t=>{
  const buf=Buffer.alloc(128+17*17*4)
  buf.write('II');buf.writeUInt16LE(42,2);buf.writeUInt32LE(8,4)
  const tags=[[256,17],[257,17],[258,32],[259,1],[273,128],[279,17*17*4],[339,3]]
  buf.writeUInt16LE(tags.length,8)
  tags.forEach(([tag,value],i)=>{
    const p=10+12*i
    buf.writeUInt16LE(tag,p);buf.writeUInt16LE(4,p+2);buf.writeUInt32LE(1,p+4);buf.writeUInt32LE(value,p+8)
  })
  for(let i=0;i<289;i++)buf.writeFloatLE(8+i/10,128+i*4)
  assert.equal(decode(buf)[288],36.8)
  const prev=process.env.OFFLINE
  delete process.env.OFFLINE
  t.after(()=>{if(prev)process.env.OFFLINE=prev})
  t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('Capabilities'))return new Response('<CoverageOfferingBrief><name>dtm-5m</name></CoverageOfferingBrief>')
    if(url.includes('GetCoverage')&&new URL(url).searchParams.get('FORMAT')==='GTiff')return new Response(buf)
    if(url.includes('/wms/fotokaart?')&&url.includes('GetMap'))return new Response(Buffer.from([255,216,255,217]))
    return Response.json({elements:[{tags:{highway:'footway',name:'Test path'},geometry:[{lon:24.734286,lat:59.43847},{lon:24.7344,lat:59.43847}]}]})
  })
  const live=await data('live',0,0)
  assert.equal(live.ways[0].name,'Test path')
  assert.equal(live.grid.length,289)
  assert.equal((await data('photo',0,0)).length,4)
})
test('a house across a tile seam is known in both tiles and drawn by one (B1791)',async()=>{
  const face=(x0,x1)=>'<gml:posList>'+[[x0,0],[x1,0],[x1,9],[x0,9],[x0,0]].map(([x,z])=>[N-z,E+x,5].join(' ')).join(' ')+'</gml:posList>'
  const tiles=await indexBuildings(Readable.from(['<core:cityObjectMember><bldg:measuredHeight uom="m">27</bldg:measuredHeight>'+face(120,190)+'</core:cityObjectMember>']),E,N)
  assert.deepEqual([...tiles.keys()].sort(),['0,0','1,0'])
  assert.equal(tiles.get('0,0').length,1);assert.equal(tiles.get('0,0')[0].h,27)
  assert.deepEqual(tiles.get('1,0'),[{line:tiles.get('0,0')[0].line,h:0,beyond:true}])
  assert.deepEqual(reaches([[10,10],[20,10],[20,20],[10,10]],'0,0'),[])
  assert.deepEqual(reaches([[140,10],[148,10],[148,20],[140,10]],'0,0'),['1,0'],'the maps differ by a little: 3 m to spare')
})
