// B1548: which municipality's LoD2 archive covers a tile. Maa- ja Ruumiamet publishes the LoD2 houses as one
// CityGML zip per municipality (hooned_lod2-<Name>-citygml.zip); the server fetches the one a tile lies in on first
// use (server/lod2.mjs). This packs the municipality outlines (EHAK, baasandmed:ehak_omavalitsus, WFS), simplified
// to 60 m, in game metres, with the zip name each one has on the download page.
// node tools/pack-lod2-areas.mjs [omavalitsus.json] writes server/lod2-areas.json.
import {readFileSync,writeFileSync} from 'node:fs'
import {E,N} from '../public/projection.js'

const wfs='https://gsavalik.envir.ee/geoserver/baasandmed/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=baasandmed:ehak_omavalitsus&outputFormat=application/json'
const page='https://geoportaal.maaruum.ee/eng/spatial-data/geo3d/download-3d-data-p837.html'
const headers={'User-Agent':'map-build/1.0'}
const file=process.argv[2]
const json=file?JSON.parse(readFileSync(file,'utf8')):await (await fetch(wfs,{headers})).json()
const listed=new Set([...(await (await fetch(page,{headers})).text()).matchAll(/hooned_lod2-([^"&]+?)-citygml\.zip/g)].map(m=>decodeURIComponent(m[1])))

function simplify(line,tolerance){
  const keep=new Uint8Array(line.length),stack=[[0,line.length-1]];keep[0]=keep[line.length-1]=1
  while(stack.length){
    const [a,b]=stack.pop(),[x,z]=line[a],dx=line[b][0]-x,dz=line[b][1]-z,q=dx*dx+dz*dz
    let far=tolerance,at=0
    for(let i=a+1;i<b;i++){
      const u=line[i][0]-x,v=line[i][1]-z,f=q?Math.max(0,Math.min(1,(u*dx+v*dz)/q)):0,d=Math.hypot(u-f*dx,v-f*dz)
      if(d>far){far=d;at=i}
    }
    if(at){keep[at]=1;stack.push([a,at],[at,b])}
  }
  return line.filter((_,i)=>keep[i])
}
// EPSG:3301 from the WFS, either axis order (northing is the 6.x million one), to game metres.
const game=([a,b])=>a>b?[Math.round(b-E),Math.round(N-a)]:[Math.round(a-E),Math.round(N-b)]
const areas=[]
for(const f of json.features){
  const name=f.properties.nimi,zip=name.replace(/ /g,'_')
  if(!listed.has(zip)){console.warn('no LoD2 zip for',name);continue}
  const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates
  // Outer rings only: islands are rings of their own; holes (a town inside its parish) are left to the test order.
  const rings=polys.map(p=>simplify(p[0].map(game),60)).filter(r=>r.length>=4)
  const pts=rings.flat(),box=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))]
  areas.push({name,zip,box,rings:rings.map(r=>r.flat())})
}
// Smaller areas first: a town that its parish surrounds is found before the parish.
areas.sort((a,b)=>(a.box[2]-a.box[0])*(a.box[3]-a.box[1])-(b.box[2]-b.box[0])*(b.box[3]-b.box[1]))
const out={_about:'B1548: municipality outlines (Maa- ja Ruumiamet EHAK, baasandmed:ehak_omavalitsus, '+(json.features[0]?.properties.eksport||'').slice(0,10)+', open data licence), simplified to 60 m in game metres, with the name of each municipality\'s LoD2 CityGML zip. tools/pack-lod2-areas.mjs makes it.',areas}
writeFileSync(new URL('../server/lod2-areas.json',import.meta.url),JSON.stringify(out))
console.log(areas.length,'areas',JSON.stringify(out).length,'bytes')
