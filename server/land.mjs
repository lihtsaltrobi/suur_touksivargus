import {createInflateRaw,inflateSync} from 'node:zlib'
import {Readable} from 'node:stream'
import {existsSync,createReadStream} from 'node:fs'
import {within} from '../public/roadway.js'

const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2

// Stream CityGML members instead of decoding a municipal archive into one DOM.
export async function indexBuildings(input,E,N){
  const tiles=new Map()
  let text=''
  for await(const chunk of input.setEncoding('utf8')){
    text+=chunk
    const members=text.split('</core:cityObjectMember>')
    text=members.pop()
    for(const member of members){
      const h=Number(member.match(/<bldg:measuredHeight[^>]*>([\d.]+)/)?.[1])||9
      const rings=[...member.matchAll(/<gml:posList[^>]*>([^<]+)/g)].map(m=>m[1].trim().split(/\s+/).map(Number))
      if(!rings.length)continue
      const floor=Math.min(...rings.map(r=>Math.min(...r.filter((_,i)=>i%3===2))))
      const lines=[],seen=new Set()
      for(const coords of rings){
        if(!coords.every((v,i)=>i%3!==2||v<floor+.1))continue
        const line=[]
        for(let k=0;k<coords.length-2;k+=3)line.push([+(coords[k+1]-E).toFixed(2),+(N-coords[k]).toFixed(2)])
        // Some members repeat one bottom face hundreds of times; one copy is enough.
        const key=line.join(' ')
        if(line.length>=4&&!seen.has(key)){seen.add(key);lines.push(line)}
      }
      // B951: a bottom face wound the other way is a courtyard or light well inside the outline,
      // not a building of its own: it used to stand as a second solid filling the yard and its driveway.
      const outer=lines.filter(l=>area(l)>0),blocks=(outer.length?outer:lines).map(line=>({line,h}))
      if(outer.length)for(const hole of lines.filter(l=>area(l)<0)){
        const b=blocks.find(b=>within(b.line,...hole[0]))
        if(b)(b.holes||=[]).push(hole)
      }
      for(const b of blocks){
        const key=b.line[0].map(x=>Math.round(x/300)).join(',')
        if(!tiles.has(key))tiles.set(key,[])
        tiles.get(key).push(b)
      }
    }
  }
  return tiles
}

let index
async function load(E,N,get){
  if(existsSync('buildings.gml'))return indexBuildings(createReadStream('buildings.gml'),E,N)
  const url='https://geoportaal.maaruum.ee/index.php?andmetyyp=hooned_lod2&dl=1&f=hooned_lod2-Tallinn-citygml.zip&lang_id=2&page_id=837&plugin_act=otsing'
  const buf=Buffer.from(await (await get(url,90000)).arrayBuffer())
  let off=buf.lastIndexOf(Buffer.from([80,75,5,6]))
  if(off<0)throw Error('Missing zip directory')
  off=buf.readUInt32LE(off+16)
  while(buf.readUInt32LE(off)===0x02014b50){
    const len=buf.readUInt16LE(off+28)
    if(/\.gml$/i.test(buf.toString('utf8',off+46,off+46+len))){
      const local=buf.readUInt32LE(off+42)
      const start=local+30+buf.readUInt16LE(local+26)+buf.readUInt16LE(local+28)
      const src=Readable.from(buf.subarray(start,start+buf.readUInt32LE(off+20)))
      return indexBuildings(buf.readUInt16LE(off+10)===8?src.pipe(createInflateRaw()):src,E,N)
    }
    off+=46+len+buf.readUInt16LE(off+30)+buf.readUInt16LE(off+32)
  }
  throw Error('Missing CityGML')
}
export async function houses(i,j,E,N,get){
  if(!existsSync('buildings.gml')&&(Math.abs(i)>60||Math.abs(j)>40))return null
  index??=load(E,N,get).catch(()=>{setTimeout(()=>{index=null},120000).unref();return null})
  return (await index)?.get([i,j].join(','))||null
}

// Small single-band WCS GeoTIFF, strips, uncompressed or deflate.
export function decode(buf){
  const order=buf.toString('ascii',0,2)==='II'?'LE':'BE'
  const u16=i=>buf['readUInt16'+order](i),u32=i=>buf['readUInt32'+order](i)
  const pos=u32(4),tags={}
  for(let n=0;n<u16(pos);n++){
    const p=pos+2+n*12,k=u16(p),type=u16(p+2),count=u32(p+4)
    if(![256,257,258,259,273,279,317,339].includes(k)||count>1000)continue
    const size=type===3?2:4,base=count*size>4?u32(p+8):p+8
    tags[k]=Array.from({length:count},(_,i)=>(size===2?u16:u32)(base+size*i))
  }
  const format=tags[259][0],bits=tags[258][0]
  const width=tags[256][0],height=tags[257][0]
  if(width>1024||height>1024||![1,8,32946].includes(format)||tags[317]?.[0]>1)throw Error('Unexpected TIFF')
  const bytes=Buffer.concat(tags[273].map((p,i)=>{
    const part=buf.subarray(p,p+tags[279][i])
    return format===1?part:inflateSync(part)
  }))
  const method=tags[339]?.[0]===3?(bits===32?'Float':'Double'):(tags[339]?.[0]===2?'Int':'UInt')+bits
  return Array.from({length:289},(_,i)=>{
    const x=Math.round((i%17)*(width-1)/16),y=Math.round(Math.floor(i/17)*(height-1)/16)
    const h=bytes['read'+method+order]((y*width+x)*bits/8)
    return h>=-10&&h<400?Math.round(h*10)/10:0
  })
}
const wcs='https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST='
let coverage
export async function heights(bbox,get){
  coverage??=get(wcs+'GetCapabilities').then(r=>r.text()).then(xml=>{
    const names=[...xml.matchAll(/<(?:\w+:)?CoverageOfferingBrief\b[\s\S]*?<(?:\w+:)?name>([^<]+)/gi)].map(m=>m[1])
    return names.find(s=>/dtm-10$/i.test(s))||names[0]
  })
  const name=await coverage.catch(()=>null)
  const box=bbox.map((n,i)=>n+(i<2?-1:1)*300/32)
  if(name)try{
    const response=await get(wcs+'GetCoverage&COVERAGE='+encodeURIComponent(name)+'&CRS=EPSG:3301&BBOX='+box+'&WIDTH=17&HEIGHT=17&FORMAT=GTiff')
    return decode(Buffer.from(await response.arrayBuffer()))
  }catch{}
  const query='https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=dtm-25&FORMAT=image/tiff'
  const response=await get(query+'&SUBSET=E('+box[0]+','+box[2]+')&SUBSET=N('+box[1]+','+box[3]+')')
  return decode(Buffer.from(await response.arrayBuffer()))
}