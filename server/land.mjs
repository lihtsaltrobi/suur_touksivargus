import {createInflateRaw,inflateSync} from 'node:zlib'
import {Readable} from 'node:stream'
import {existsSync,createReadStream} from 'node:fs'
import {within} from '../public/roadway.js'

const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2

// B1412: a LoD2 member's footprint and height from its faces. The faces carry no semantics, so a face
// that looks down (positive area once projected, wall-steep faces aside) is the bottom, and the ground
// is the level of the biggest one: a stray vertex 30 m underground (Rocca al Mare), a ramp or a Ferris wheel post
// below the slab (T1) used to be "the floor" and left a sliver or nothing of the house.
export function bottom(rings,E,N,measured){
  const faces=rings.map(c=>{
    const line=[],zs=[]
    for(let k=0;k<c.length-2;k+=3){line.push([+(c[k+1]-E).toFixed(2),+(N-c[k]).toFixed(2)]);zs.push(c[k+2])}
    let nx=0,ny=0,nz=0
    for(let k=1;k<line.length;k++){
      const [x0,z0]=line[k-1],[x1,z1]=line[k],y0=zs[k-1],y1=zs[k]
      nx+=(z0-z1)*(y0+y1);ny+=(y0-y1)*(x0+x1);nz+=(x0-x1)*(z0+z1)
    }
    const a=area(line),flat=Math.abs(a)>=.7*Math.hypot(nx,ny,nz)/2
    return {line,a,flat,lo:Math.min(...zs),hi:Math.max(...zs)}
  }).filter(f=>f.line.length>=4)
  const down=faces.filter(f=>f.flat&&f.a>0),big=Math.max(0,...down.map(f=>f.a))
  // No face looks down: the old rule, every face at the lowest point.
  if(!down.length){const lo=Math.min(...faces.map(f=>f.lo));return {lines:faces.filter(f=>f.hi<lo+.1).map(f=>f.line),h:measured,parts:[]}}
  // The biggest of them is the slab (a ramp beside it can be big and low too), the lowest on a tie.
  const ground=Math.min(...down.filter(f=>f.a>=big*.9).map(f=>f.lo)),tol=1
  // Lower down faces (a ramp, a sunken entrance) belong to the footprint, overhangs above do not;
  // an up face right at ground level is a courtyard (B951), a step or slab top beside it is not.
  const lines=faces.filter(f=>f.flat&&(f.a>0?f.lo<=ground+tol:f.lo>ground-.1&&f.hi<ground+.1)).map(f=>f.line)
  // Height of the roof that covers 90% of the roof area: a mast, chimney or wheel on 5% of it is no house.
  const roofs=faces.filter(f=>f.a<-.01&&f.hi>ground+tol).sort((p,q)=>q.hi-p.hi)
  const total=roofs.reduce((s,f)=>s-f.a,0)
  let top=-Infinity,sum=0
  for(const f of roofs){sum-=f.a;if(sum>=total*.1){top=f.hi;break}}
  return {lines,h:roofs.length?Math.min(measured,+(top-ground).toFixed(2)):measured,parts:towers(roofs.filter(f=>f.hi>top+1),ground,top-ground)}
}
// Roof faces above the main roof, joined where they touch or overlap: a spire, a tower roof, a chimney top,
// a wheel rim. One stands as its own block to its own top when it rises well above the main roof and its
// outline is solid roof (10 m up, 15 m², 55% roof: T1's wheel is 48%, Kaarli's spires 57%); a wheel or a
// thin mast does not, and a roof lump 9 m up (Rocca) stays part of the main block.
function towers(tall,ground,h){
  const box=f=>f.box||=[Math.min(...f.line.map(p=>p[0])),Math.max(...f.line.map(p=>p[0])),Math.min(...f.line.map(p=>p[1])),Math.max(...f.line.map(p=>p[1]))]
  const near=(p,q)=>{const [a,b,c,d]=box(p),[e,f,g,k]=box(q);return a<f+.5&&e<b+.5&&c<k+.5&&g<d+.5}
  const root=i=>tall[i].g===i?i:(tall[i].g=root(tall[i].g))
  tall.forEach((f,i)=>{f.g=i;for(let j=0;j<i;j++)if(near(f,tall[j]))tall[root(j)].g=root(i)})
  const groups=new Map()
  tall.forEach((f,i)=>{const r=root(i);groups.has(r)?groups.get(r).push(f):groups.set(r,[f])})
  const parts=[]
  for(const fs of groups.values()){
    const line=hull(fs.flatMap(f=>f.line)),size=area(line),roof=fs.reduce((s,f)=>s-f.a,0),top=+(Math.max(...fs.map(f=>f.hi))-ground).toFixed(2)
    if(top>=h+10&&size>=15&&roof>=size*.55)parts.push({line,h:top})
  }
  return parts
}
// Convex hull, wound like a bottom face (positive area), closed.
function hull(pts){
  pts=[...new Map(pts.map(p=>[p.join(),p])).values()].sort((p,q)=>p[0]-q[0]||p[1]-q[1])
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=list=>{
    const out=[]
    for(const p of list){while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p)}
    return out.slice(0,-1)
  }
  const ring=[...half(pts),...half([...pts].reverse())]
  if(area([...ring,ring[0]])<0)ring.reverse()
  return [...ring,ring[0]]
}

// Stream CityGML members instead of decoding a municipal archive into one DOM.
export async function indexBuildings(input,E,N){
  const tiles=new Map()
  let text=''
  for await(const chunk of input.setEncoding('utf8')){
    text+=chunk
    const members=text.split('</core:cityObjectMember>')
    text=members.pop()
    for(const member of members){
      const measured=Number(member.match(/<bldg:measuredHeight[^>]*>([\d.]+)/)?.[1])||9
      const rings=[...member.matchAll(/<gml:posList[^>]*>([^<]+)/g)].map(m=>m[1].trim().split(/\s+/).map(Number))
      if(!rings.length)continue
      const found=bottom(rings,E,N,measured),h=found.h
      const lines=[],seen=new Set()
      for(const line of found.lines){
        // Some members repeat one bottom face hundreds of times; one copy is enough.
        const key=line.join(' ')
        if(!seen.has(key)){seen.add(key);lines.push(line)}
      }
      // B951: a bottom face wound the other way is a courtyard or light well inside the outline,
      // not a building of its own: it used to stand as a second solid filling the yard and its driveway.
      const outer=lines.filter(l=>area(l)>0),blocks=(outer.length?outer:lines).map(line=>({line,h}))
      if(outer.length)for(const hole of lines.filter(l=>area(l)<0)){
        const b=blocks.find(b=>within(b.line,...hole[0]))
        if(b)(b.holes||=[]).push(hole)
      }
      blocks.push(...found.parts||[])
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