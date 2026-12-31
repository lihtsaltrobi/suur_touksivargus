// B1548: every mapped church of Estonia stands as a church (public/church.js) rather than a block as tall as its
// spire: server/churches.json.gz holds the outlines (tools/fetch-churches.mjs), public/church-plan.js makes the
// plan, and the tile carries it like a landmarks.json entry, so the OSM block and the LoD2 pieces under it give way.
// A hand-made landmarks.json entry wins, and Tallinn's old town keeps its own spires (oldtown.js).
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {churchFromFootprint,churchLook,churchForm,churchStyle} from '../public/church-plan.js'
import {inOldTown} from '../public/oldtown-rules.js'
import {entry} from '../public/landmark-rules.js'

const {churches}=JSON.parse(gunzipSync(readFileSync(new URL('./churches.json.gz',import.meta.url))))
// Looks the map does not tell: Tartu Peetri kirik is red brick (artur, B1548).
// B2217: and the known ones after public photos: walls, roof, and in church the helm, its colour and what the walls are of.
const looks={
  'osm:way/30229210':{wall:'#9a4b3a',roofColour:'#4a4f52',church:{form:'town',skin:'brick',helm:'pyramid',gothic:true}},
  'osm:way/27480252':{wall:'#8f5b48',roofColour:'#5a5653',church:{form:'town',skin:'brick',helm:'pyramid',gothic:true,spireColour:'#9aa3a8'}}, // Viljandi Pauluse
  'osm:way/30238167':{wall:'#a8583f',roofColour:'#8a4636',church:{form:'country',skin:'brick',helm:'pyramid',spireColour:'#4f5b4c'}}, // Tartu Pauluse
  'osm:way/77363314':{wall:'#d9d2c0',roofColour:'#4f5559',church:{skin:'plaster',helm:'gables',gothic:true,spireColour:'#3d4146',door:'#7c2a24'}}, // Keila
  'osm:way/115333798':{wall:'#ece8dd',roofColour:'#5e4238',church:{skin:'plaster',helm:'needle',gothic:true,spireColour:'#93402f'}}, // Türi
  'osm:way/62087198':{wall:'#ece8dd',roofColour:'#93452f',church:{skin:'plaster',helm:'needle',spireColour:'#6b332c'}}, // Jõhvi
  'osm:way/213319469':{wall:'#e6dcb8',roofColour:'#a04c30',church:{skin:'plaster',helm:'needle',spireColour:'#43363a'}}, // Paide
  'osm:way/50906028':{wall:'#eeeae0',roofColour:'#a34a34',church:{skin:'plaster',helm:'baroque',spireColour:'#8d3a30'}}, // Kuressaare
  'osm:way/211709231':{wall:'#e3cf96',roofColour:'#6b4a3c',church:{skin:'plaster',helm:'pyramid',spireColour:'#6b3a30'}}, // Kõpu
  'osm:way/725120564':{wall:'#dfd0a4',roofColour:'#7c8288',church:{skin:'plaster',helm:'baroque',spireColour:'#7c8a92'}}, // Vastseliina
  'osm:way/176337997':{wall:'#dcc07c',roofColour:'#6b5a50',church:{skin:'plaster',helm:'pyramid',spireColour:'#4a4541'}}, // Võru
  'osm:way/237153289':{wall:'#eeeae0',roofColour:'#5a4a42',church:{skin:'plaster',helm:'baroque',spireColour:'#8f989d'}}, // Valga Jaani
  'osm:way/249070307':{wall:'#eae3cf',roofColour:'#7c8288',church:{skin:'plaster',helm:'baroque',spireColour:'#8f989d'}}, // Otepää
  'osm:way/249139483':{wall:'#ece8dd',roofColour:'#93452f',church:{skin:'plaster',helm:'needle',spireColour:'#a03f33'}}, // Ambla
  'osm:way/241971947':{wall:'#dcd8cc',roofColour:'#7c868e',church:{skin:'plaster',helm:'needle',spireColour:'#a03f33'}}, // Lihula
  'osm:way/37299735':{wall:'#ddd8cc',roofColour:'#8f4436',church:{skin:'plaster',helm:'pyramid',gothic:true,spireColour:'#54514c'}}, // Nõo
  'osm:way/75783353':{wall:'#dedace',roofColour:'#8a3c34',church:{skin:'plaster',helm:'pyramid',spireColour:'#8f989d'}}, // Noarootsi
  'osm:way/93232876':{wall:'#cdc4a4',roofColour:'#9aa3a8',church:{form:'town',skin:'stone',helm:'pyramid',spireColour:'#9aa3a8',single:false,towers:[6.6,24,41]}}, // Rapla, two towers
  'osm:way/112303717':{wall:'#e2c98a',roofColour:'#4f7a5e',church:{skin:'plaster'}}, // Haapsalu Maria-Magdaleena
  'osm:way/249107689':{wall:'#a98a62',roofColour:'#5d6a62',church:{skin:'brick'}}, // Pärnu Issandamuutmise
  'osm:way/248018791':{wall:'#eeeae0',roofColour:'#4f7a5e',church:{skin:'plaster'}}, // Kihnu
  'osm:way/184529259':{wall:'#bccbb2',roofColour:'#8d9691',church:{skin:'wood'}}, // Obinitsa
  'osm:way/26916888':{wall:'#7c3f2f',roofColour:'#5fa393',church:{skin:'wood'}}, // Kopli Nikolai
  'osm:way/26867964':{wall:'#eceae4',roofColour:'#8f989d',church:{skin:'wood',helm:'baroque',spireColour:'#8f989d'}} // Nõmme Rahu
}
const box=line=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]}

// One church as a landmarks.json entry, or null when its outline makes no plan.
export function churchEntry(c){
  const look=looks[c.id]||{},form=look.church?.form||churchForm(c),church=churchFromFootprint(c.line,{h:c.h??(c.levels?c.levels*4:null),form})
  if(!church)return null
  const e={name:c.name||'Kirik',kind:'kirik',h:church.nave[2],outline:c.line,...churchLook({...c,form}),...look,church:{...church,form,...churchStyle(c.id,form,c),...look.church}}
  // The browser parses every landmark of a tile and gives up on the tile at one it cannot draw.
  try{entry(c.id,e);return e}catch{return null}
}
const byTile=new Map()
for(const c of churches){
  const b=box(c.line),key=Math.round((b[0]+b[2])/600)+','+Math.round((b[1]+b[3])/600)
  if(inOldTown((b[0]+b[2])/2,(b[1]+b[3])/2))continue
  ;(byTile.get(key)||byTile.set(key,[]).get(key)).push({...c,box:b})
}
const made=new Map()
// The church entries whose outline comes within 30 m of tile i,j (as landmark-rules.js near()), keyed by OSM id,
// without those a hand-made entry already draws (skip(church) is true).
export function churchesNear(i,j,skip=()=>false){
  const x=i*300,z=j*300,out={}
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const c of byTile.get(u+','+v)||[]){
    const [x0,z0,x1,z1]=c.box
    if(x1<x-180||x0>x+180||z1<z-180||z0>z+180)continue
    if(!made.has(c.id))made.set(c.id,skip(c)?null:churchEntry(c))
    const e=made.get(c.id)
    if(e)out[c.id]=e
  }
  return out
}
export const churchCount=churches.length
