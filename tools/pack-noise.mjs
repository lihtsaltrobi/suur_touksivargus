// Usage: node tools/pack-noise.mjs <folder of myrakaart22_kokku_siser.shp and .dbf> YYYY-MM-DD
// B1445: road traffic noise over Tallinn, for how busy the streets are. From the national noise maps 2022 of
// Maa- ja Ruumiamet (https://geoportaal.maaamet.ee/docs/X-GIS/myra-2022-andmed-siser.zip, open data licence,
// attribution required): the layer of road traffic alone (MYRALIIK auto), the day level Ld at 2 m (MYRAINDEKS Ld),
// Tallinn (NIMETUS TLN), in 5 dB bands. Rail, tram, aircraft and industry have layers of their own, so they do not
// make a street beside the railway or the airport look busy. Written as a 10 m grid in game metres to
// server/noise.json.gz, a row as runs [value,count,…]: 0 outside Tallinn (no map), 1 inside it below 40 dB,
// 2…9 the bands 40–44 … 75+ dB. Tallinn's outline is that of its districts in server/areas.json.gz.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {E,N} from '../public/projection.js'
const [dir,date]=process.argv.slice(2)
if(!dir||!/^\d{4}-\d\d-\d\d$/.test(date||''))throw Error('Pass the folder of the unpacked noise data and the retrieval date')
const cell=10

// dBase: the fields of every record.
function table(buf){
  const n=buf.readUInt32LE(4),head=buf.readUInt16LE(8),size=buf.readUInt16LE(10),fields=[]
  for(let o=32;buf[o]!==0x0d;o+=32)fields.push({name:buf.toString('latin1',o,o+11).replace(/\0.*$/,''),len:buf[o+16]})
  return Array.from({length:n},(_,r)=>{
    const row={};let at=head+r*size+1
    for(const f of fields){row[f.name]=buf.toString('latin1',at,at+f.len).trim();at+=f.len}
    return row
  })
}
// Shapefile polygons (types 5 and 15) as rings of [easting,northing].
function shapes(buf){
  const out=[];let o=100
  while(o+8<=buf.length){
    const len=buf.readInt32BE(o+4)*2,c=o+8,type=buf.readInt32LE(c)
    if(type===5||type===15){
      const parts=buf.readInt32LE(c+36),points=buf.readInt32LE(c+40),first=c+44+parts*4,starts=[]
      for(let i=0;i<parts;i++)starts.push(buf.readInt32LE(c+44+i*4))
      starts.push(points)
      out.push(starts.slice(0,-1).map((s,i)=>{const ring=[];for(let k=s;k<starts[i+1];k++)ring.push([buf.readDoubleLE(first+k*16),buf.readDoubleLE(first+k*16+8)]);return ring}))
    }else out.push(null)
    o=c+len
  }
  return out
}
// Game metres: x east of the origin, z south of it.
const game=ring=>ring.map(([e,n])=>[e-E,N-n])

const areas=JSON.parse(gunzipSync(readFileSync(new URL('../server/areas.json.gz',import.meta.url))))
const town=areas.filter(([names])=>names[1]==='Tallinn').map(([,rings])=>rings.map(r=>{const ring=[];for(let k=0;k<r.length;k+=2)ring.push([r[k],r[k+1]]);return game(ring)}))
if(town.length<8)throw Error('Tallinn districts not found in server/areas.json.gz')
const xs=town.flat(2).map(p=>p[0]),zs=town.flat(2).map(p=>p[1])
const x0=Math.floor(Math.min(...xs)/cell)*cell,z0=Math.floor(Math.min(...zs)/cell)*cell
const w=Math.ceil((Math.max(...xs)-x0)/cell),h=Math.ceil((Math.max(...zs)-z0)/cell),grid=new Uint8Array(w*h)

// Paint one polygon (its rings even-odd) with value: every cell whose middle lies inside.
function paint(rings,value){
  const rows=new Map()
  for(const ring of rings)for(let k=0;k<ring.length;k++){
    const [ax,az]=ring[k],[bx,bz]=ring[(k+1)%ring.length]
    if(az===bz)continue
    const lo=Math.min(az,bz),hi=Math.max(az,bz)
    for(let r=Math.max(0,Math.ceil((lo-z0)/cell-.5));r<h;r++){
      const zc=z0+(r+.5)*cell
      if(zc>=hi)break
      if(zc<lo)continue
      if(!rows.has(r))rows.set(r,[])
      rows.get(r).push(ax+(zc-az)/(bz-az)*(bx-ax))
    }
  }
  let cells=0
  for(const [r,cuts] of rows){
    cuts.sort((a,b)=>a-b)
    for(let i=0;i+1<cuts.length;i+=2){
      const from=Math.max(0,Math.ceil((cuts[i]-x0)/cell-.5)),to=Math.min(w-1,Math.ceil((cuts[i+1]-x0)/cell-.5)-1)
      for(let c=from;c<=to;c++){grid[r*w+c]=value;cells++}
    }
  }
  return cells
}
for(const rings of town)paint(rings,1)
const base=dir.replace(/[\\/]$/,'')+'/myrakaart22_kokku_siser',rows=table(readFileSync(base+'.dbf')),polys=shapes(readFileSync(base+'.shp'))
if(rows.length!==polys.length)throw Error(`${rows.length} records but ${polys.length} shapes`)
const picked=rows.map((r,i)=>({r,rings:polys[i]})).filter(({r,rings})=>rings&&r.MYRALIIK==='auto'&&r.MYRAINDEKS==='Ld'&&r.NIMETUS==='TLN'&&+r.AEG===2022)
picked.sort((a,b)=>+a.r.MYRAKLASS - +b.r.MYRAKLASS)
const bands=new Map()
for(const {r,rings} of picked){
  const band=+r.MYRAKLASS
  if(!(band>=40&&band<=75&&band%5===0))throw Error('Unknown band '+r.MYRAKLASS)
  const inside=paint(rings.map(game).map(ring=>ring),2+(band-40)/5)
  bands.set(band,(bands.get(band)||0)+inside)
}
// Only within Tallinn: a band painted past its outline (the map reaches a little over) is no data there.
const outline=new Uint8Array(w*h);{const keep=grid.slice();grid.fill(0);for(const rings of town)paint(rings,1);outline.set(grid);grid.set(keep)}
for(let i=0;i<grid.length;i++)if(!outline[i])grid[i]=0
const runs=[]
for(let r=0;r<h;r++){
  const row=[];let v=grid[r*w],n=0
  for(let c=0;c<w;c++){const u=grid[r*w+c];if(u===v)n++;else{row.push(v,n);v=u;n=1}}
  row.push(v,n);runs.push(row)
}
const source=`Maa- ja Ruumiamet, müraandmed 2022 (siseriiklikud, maanteeliiklus, Ld), retrieved ${date}; open data licence`
const out=gzipSync(JSON.stringify({source,cell,x0,z0,w,h,runs}),{level:9})
writeFileSync(new URL('../server/noise.json.gz',import.meta.url),out)
const counts=new Array(10).fill(0);for(const v of grid)counts[v]++
console.log(`${picked.length} polygons, grid ${w}×${h} of ${cell} m, ${(out.length/1024).toFixed(0)} KB;`,
  'cells: no map',counts[0],'below 40',counts[1],[...counts.slice(2)].map((n,i)=>`${40+5*i}: ${n}`).join(', '))
