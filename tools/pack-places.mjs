import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {E,N} from '../public/projection.js'

// Maa- ja Ruumiamet, huvipunktid. Keep only the public fields shown at doors.
// node tools/pack-places.mjs .test/b736-  (omit the prefix to download directly)
const layers=['ooklubi','kino','kontserdimaja','teater','muuseum','kultuurikeskus','raamatukogu','toitlustus','majutus']
const base='https://gsavalik.envir.ee/geoserver/huvipunkt/wfs?service=WFS&version=1.1.0&request=GetFeature&typeName=huvipunkt:'
function link(value){
  if(!value)return
  try{
    const url=new URL(/^www\./i.test(value)?'https://'+value:value)
    if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)return url.href
  }catch{}
}
const seen=new Set(),places=[]
for(const layer of layers){
  const data=process.argv[2]?JSON.parse(readFileSync(process.argv[2]+layer+'.json')):
    await (await fetch(base+layer+'&outputFormat=application/json&srsName=EPSG:3301')).json()
  if(!data.features.length||Number(data.totalFeatures)>data.features.length)throw Error('Incomplete '+layer)
  for(const f of data.features){
    if(f.geometry?.type!=='Point')continue
    const [east,north]=f.geometry.coordinates,x=Math.round(east-E),z=Math.round(N-north)
    const {nimi,tyypnimi,aadress,www,url,allikas,andmeseis,poi_id}=f.properties
    if(!nimi||!Number.isSafeInteger(poi_id))continue
    const key=[nimi,aadress].join('|')
    if(seen.has(key)||seen.has(poi_id))continue
    seen.add(key);seen.add(poi_id)
    places.push({id:poi_id,x,z,kind:layer,name:nimi,type:tyypnimi,address:aadress,site:link(www),url:link(url),source:allikas,date:andmeseis})
  }
}
writeFileSync('server/places.json.gz',gzipSync(JSON.stringify(places)))
console.log(places.length,'places')