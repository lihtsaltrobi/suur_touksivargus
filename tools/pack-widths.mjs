// Usage: node tools/pack-widths.mjs YYYY-MM-DD
// Carriageway widths from Maa- ja Ruumiamet ETAK road axes (e_501_tee_j,
// attribute laius) around Tallinn and the train destinations. Only roads of
// 6 m or more are kept, as the game widens mapped streets and never narrows them.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project,E,N} from '../public/projection.js'
const date=process.argv[2]
if(!/^\d{4}-\d\d-\d\d$/.test(date||''))throw Error('Pass the retrieval date')
const wfs='https://gsavalik.envir.ee/geoserver/etak/ows?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&typeNames=etak:e_501_tee_j&propertyName=shape,laius,liiklus&sortBy=fid'
// Same station areas as tools/extract-cities.py, with a margin.
const stations=[...readFileSync(new URL('../public/rail.js',import.meta.url),'utf8').matchAll(/\['([^']+)',([0-9.]+),([0-9.]+),[-0-9.]+\]/g)]
const radius=n=>n==='Tallinn'?5000:['Tartu','Narva'].includes(n)?6600:['Viljandi','Rakvere','Valga','Jõhvi','Põlva','Paldiski','Keila'].includes(n)?4600:3400
// Douglas-Peucker within 0.3 m: matching only needs the axis, not every vertex.
function simplify(line,tol=.3){
  if(line.length<3)return line
  const [a,b]=line[0],[c,d]=line.at(-1),len=Math.hypot(c-a,d-b)||1
  let far=0,at=0
  for(let k=1;k<line.length-1;k++){const off=Math.abs((line[k][0]-a)*(d-b)-(line[k][1]-b)*(c-a))/len;if(off>far){far=off;at=k}}
  return far<tol?[line[0],line.at(-1)]:[...simplify(line.slice(0,at+1),tol).slice(0,-1),...simplify(line.slice(at),tol)]
}
const roads=[],tiles={},seen=new Set()
for(const [,name,lon,lat] of stations){
  const [x,z]=project([+lon,+lat]),r=radius(name)+300
  // CQL BBOX takes northing first for EPSG:3301. Main roads, streets and other roads only, no paths.
  const cql=`laius>=6 AND tyyp IN (10,20,30,40,50,60) AND BBOX(shape,${N-z-r},${E+x-r},${N-z+r},${E+x+r})`
  for(let start=0;;start+=5000){
    const url=wfs+'&count=5000&startIndex='+start+'&cql_filter='+encodeURIComponent(cql)
    const {features}=await (await fetch(url,{headers:{'User-Agent':'SuurTouksivargus/1.0 Tallinn map game'}})).json()
    for(const f of features){
      if(seen.has(f.id))continue
      seen.add(f.id)
      // One-way pieces are often one carriageway of a divided road: at most two lanes each.
      const w=f.properties.liiklus===10?f.properties.laius:Math.min(f.properties.laius,8)
      const lines=f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates
      for(const coords of lines){
        const line=simplify(coords.map(([e,n])=>[e-E,N-n]))
        const keys=new Set()
        for(let k=1;k<line.length;k++){
          const [a,b]=line[k-1],[c,d]=line[k]
          for(let i=Math.round((Math.min(a,c)-4)/300);i<=Math.round((Math.max(a,c)+4)/300);i++)
            for(let j=Math.round((Math.min(b,d)-4)/300);j<=Math.round((Math.max(b,d)+4)/300);j++)keys.add(i+','+j)
        }
        // Decimetres, each point relative to the one before.
        const flat=[w];let px=0,pz=0
        for(const [a,b] of line){const u=Math.round(a*10),v=Math.round(b*10);flat.push(u-px,v-pz);px=u;pz=v}
        roads.push(flat)
        for(const key of keys)(tiles[key]??=[]).push(roads.length-1)
      }
    }
    console.log(name,start,features.length)
    if(features.length<5000)break
  }
}
const source='Maa- ja Ruumiamet, ETAK e_501_tee_j (laius), '+date+', https://geoportaal.maaamet.ee/avaandmete-litsents'
const out=gzipSync(JSON.stringify({source,roads,tiles}),{level:9})
writeFileSync(new URL('../server/widths.json.gz',import.meta.url),out)
console.log(seen.size+' roads, '+Object.keys(tiles).length+' tiles, '+out.length+' bytes')
