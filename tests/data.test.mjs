import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {data,E,N,project,inverse} from '../server/geo.mjs'
import {indexBuildings,decode} from '../server/land.mjs'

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