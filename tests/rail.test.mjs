import test from 'node:test'
import assert from 'node:assert/strict'
import {data,inverse,project,tracksAt,archiveWays} from '../server/geo.mjs'
import {nearby,stops,arrival} from '../public/rail.js'

test('city streets and footprints load beyond the station without external services',async()=>{
  for(const coords of [[26.7237,58.3801],[26.768,58.375],[28.191,59.379],[25.595,58.363]]){
    const [x,z]=project(coords)
    const area=await data('tile',Math.round(x/300),Math.round(z/300))
    assert.ok(area.ways.some(w=>w.name),'street names near '+coords)
    assert.ok(area.blocks.length,'buildings near '+coords)
  }
})

test('all stations stream their surrounding tiles and allow return from each arrival slot',async()=>{
  assert.equal(new Set(stops.filter(s=>!s.halt).map(s=>s.name)).size,18)
  assert.equal(new Set(stops.map(s=>s.name)).size,18+33+69,'B2160: the halts of the commuter lines, B2161: and of the others')
  for(const stop of stops){
    const {x,z}=stop
    // B2161: of the 102 halts only the ways and tracks are asked for: their whole tiles took minutes.
    const area=stop.halt?{ways:await archiveWays(Math.round(x/300),Math.round(z/300))}:await data('tile',Math.round(x/300),Math.round(z/300))
    assert.ok(area.ways.length,stop.name+' roads')
    if(stop.name!=='Tallinn'&&!stop.halt)assert.ok(area.blocks,stop.name+' buildings')
    if(!stop.halt)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      assert.ok(await data('tile',Math.round(x/300)+i,Math.round(z/300)+j),stop.name)
    }
    for(let id=0;id<5;id++){
      const p=arrival(stop,id)
      assert.equal(nearby(p.x,p.z,5),stop)
    }
    const tx=x-3.6*Math.sin(stop.a),tz=z-3.6*Math.cos(stop.a)
    const tracks=stop.halt?{rails:tracksAt(Math.round(tx/300),Math.round(tz/300))}:await data('tile',Math.round(tx/300),Math.round(tz/300))
    assert.ok(tracks.rails.some(line=>line.slice(1).some(([u,v],k)=>{
      const [x,z]=line[k],dx=u-x,dz=v-z
      const f=((tx-x)*dx+(tz-z)*dz)/(dx*dx+dz*dz)
      return f>=0&&f<=1&&Math.hypot(x+f*dx-tx,z+f*dz-tz)<.05
    })),stop.name+' is aligned with OSM track')
  }
  assert.equal(nearby(0,0,5),undefined)
  assert.equal(nearby(0,0,850).label,'Balti jaam')
  const tartu=stops.find(s=>s.name==='Tartu')
  assert.deepEqual(inverse(tartu.x,tartu.z).map(x=>x.toFixed(5)),['26.70662','58.37369'])
})
