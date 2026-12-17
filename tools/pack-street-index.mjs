// B1460: the taxi's address search index, server/street-index.json.gz, from the bundled archives:
// every named street (cities.bin, belt.bin, rural.bin) with a point on it near the middle of its run
// and its town, and the house numbers of server/addresses.bin, each at the kerb in front of the house.
// node tools/pack-street-index.mjs (about a minute; rerun after the archives change).
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateRawSync,gunzipSync,gzipSync} from 'node:zlib'
import {decode} from '../server/rural-tiles.mjs'
import {townOf} from '../public/address-search.js'

const base=new URL('../server/',import.meta.url),read=f=>readFileSync(new URL(f,base))
const {towns}=JSON.parse(gunzipSync(read('country.json.gz')))
const tiles=function*(){
  for(const f of ['cities','belt']){
    const {index}=JSON.parse(read(f+'.json')),bin=read(f+'.bin')
    for(const [key,[o,n]] of Object.entries(index)){const [i,j]=key.split(',').map(Number);yield [i,j,JSON.parse(inflateRawSync(bin.subarray(o,o+n)))]}
  }
  const {names}=JSON.parse(read('rural.json')),bin=read('rural.bin'),n=bin.readUInt32LE(0)
  let at=4+n*8
  for(let k=0;k<n;k++){
    const i=bin.readInt16LE(4+k*8),j=bin.readInt16LE(6+k*8),size=bin.readUInt32LE(8+k*8)
    yield [i,j,decode(i,j,JSON.parse(inflateRawSync(bin.subarray(at,at+size))),names)];at+=size
  }
}
// Houses by 300 m tile and street, once each.
const houses=new Map(),seen=new Set()
{
  const index=JSON.parse(read('addresses.json')),bin=read('addresses.bin')
  for(const [o,n] of Object.values(index))for(const r of JSON.parse(inflateRawSync(bin.subarray(o,o+n)))){
    if(r.length!==6||!r[3])continue
    const key=r.slice(0,4).join('|');if(seen.has(key))continue;seen.add(key)
    const k=Math.round(r[0]/300)+','+Math.round(r[1]/300)
    if(!houses.has(k))houses.set(k,new Map())
    const m=houses.get(k);if(!m.has(r[2]))m.set(r[2],[])
    m.get(r[2]).push({x:r[0],z:r[1],no:r[3],d:Infinity,kx:r[0],kz:r[1]})
  }
}
// A street is one name in one town; outside towns one name in one 3 km cell.
const groups=new Map()
const group=(name,x,z)=>{
  const [t,km]=townOf(towns,x,z),key=name+'|'+t+'|'+(km?Math.round(x/3000)+','+Math.round(z/3000):'')
  if(!groups.has(key))groups.set(key,{name,t,km,sx:0,sz:0,w:0,n:0,samples:[],houses:[]})
  return groups.get(key)
}
let count=0
for(const [i,j,tile] of tiles()){
  if(++count%20000===0)console.log(count+' tiles')
  for(const {line,name,width} of tile.ways){
    if(!name||width<3||/ — | - /.test(name)||line.length<2)continue
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1],[c,d]=line[k],len=Math.hypot(c-a,d-b)
      if(!len)continue
      const g=group(name,(a+c)/2,(b+d)/2)
      g.sx+=(a+c)/2*len;g.sz+=(b+d)/2*len;g.w+=len
      // At most 400 points kept, later ones over earlier ones in turn, so the output is the same each run.
      g.samples[g.samples.length<400?g.samples.length:g.n++%400]=[(a+c)/2,(b+d)/2]
    }
    // The kerb in front of each house of this street nearby: the nearest point of its centre line,
    // half the street and a pavement step towards the house.
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const h of houses.get(u+','+v)?.get(name)||[]){
      for(let k=1;k<line.length;k++){
        const [a,b]=line[k-1],dx=line[k][0]-a,dz=line[k][1]-b,l=dx*dx+dz*dz||1
        const f=Math.max(0,Math.min(1,((h.x-a)*dx+(h.z-b)*dz)/l)),px=a+dx*f,pz=b+dz*f,dist=Math.hypot(h.x-px,h.z-pz)
        if(dist<h.d&&dist<80){
          const step=Math.min(dist,width/2+2)/(dist||1)
          Object.assign(h,{d:dist,kx:px+(h.x-px)*step,kz:pz+(h.z-pz)*step})
        }
      }
    }
  }
}
// Houses join the street group of their kerb point; a street known only from its houses gets one.
for(const [name,list] of [...houses.values()].flatMap(m=>[...m]))for(const h of list){
  const g=group(name,h.kx,h.kz)
  g.houses.push(h)
  if(!g.w&&g.samples.length<400){g.samples.push([h.kx,h.kz]);g.sx+=h.kx;g.sz+=h.kz;g.hw=(g.hw||0)+1}
}
const streets=[]
for(const g of groups.values()){
  if(!g.name||!g.samples.length)continue
  const cx=g.w?g.sx/g.w:g.sx/g.hw,cz=g.w?g.sz/g.w:g.sz/g.hw
  const [x,z]=g.samples.reduce((m,q)=>Math.hypot(q[0]-cx,q[1]-cz)<Math.hypot(m[0]-cx,m[1]-cz)?q:m)
  const list=g.houses.sort((a,b)=>a.no.localeCompare(b.no,'et',{numeric:true})).map(h=>h.no+' '+Math.round(h.kx)+' '+Math.round(h.kz))
  streets.push([g.name,g.t,g.km,Math.round(x),Math.round(z),...list.length?[list.join('|')]:[]])
}
streets.sort((a,b)=>a[0].localeCompare(b[0],'et')||a[1]-b[1])
const out=gzipSync(JSON.stringify({source:'Street names and house numbers © OpenStreetMap contributors via Geofabrik Estonia, ODbL 1.0 (server/cities.bin, belt.bin, rural.bin, addresses.bin)',streets}),{level:9})
writeFileSync(new URL('street-index.json.gz',base),out)
console.log(streets.length+' streets, '+streets.reduce((n,s)=>n+(s[5]?s[5].split('|').length:0),0)+' houses, '+out.length+' bytes')
