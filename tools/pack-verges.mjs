import {readFileSync,writeFileSync} from 'node:fs'
import {deflateRawSync} from 'node:zlib'
import {E,N,project} from '../public/projection.js'
import {fromTags} from '../public/tree-rules.js'

const read=f=>JSON.parse(readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const {index:covered}=read('server/cities.json')
const tiles=new Map(),seen=new Set(),counts={}
const round=x=>Math.round(x*10)/10
function add(kind,x,z,...more){
  const key=Math.round(x/300)+','+Math.round(z/300)
  if(!covered[key]&&Math.hypot(x,z)>14000)return
  if(kind==='tree'||kind==='shrub'){
    const cell=Math.floor(x/3)+','+Math.floor(z/3)
    if(seen.has(cell))return
    seen.add(cell)
  }
  if(!tiles.has(key))tiles.set(key,[])
  tiles.get(key).push([kind,round(x),round(z),...more])
  counts[kind]=(counts[kind]||0)+1
}
// Fill mapped vegetation boundaries with sparse, evenly spaced rows.
function area(kind,points,spacing){
  let count=0
  const zs=points.map(p=>p[1]),end=Math.max(...zs)
  for(let z=Math.min(...zs)+spacing/2;z<end;z+=spacing){
    const cuts=[]
    for(let i=1;i<points.length;i++){
      const [x,a]=points[i-1],[u,b]=points[i]
      if((a>z)!==(b>z))cuts.push(x+(u-x)*(z-a)/(b-a))
    }
    cuts.sort((a,b)=>a-b)
    for(let i=1;i<cuts.length;i+=2)for(let x=cuts[i-1]+spacing/2;x<cuts[i];x+=spacing){
      add(kind,x,z);count++
    }
  }
  if(!count)add(kind,...points[0])
}
const [source,trees,shrubs]=process.argv.slice(2)
for(const file of [trees,shrubs])for(const entry of Object.values(read(file).Objektid)){
  if(entry['Objekti staatus']==='Raiutud/känd')continue
  const raw=entry['Asukoht (geoandmed)']||''
  const points=[...raw.matchAll(/([0-9.]+)\s+([0-9.]+)/g)].map(([,x,y])=>[Number(x)-E,N-Number(y)])
  if(!points.length)continue
  // B1277: the register's species (a key with 'liik' in it, Latin or Estonian) as a fifth: ['tree',x,z,0,kind].
  const name=file===trees&&Object.entries(entry).find(([k])=>/liik/i.test(k))?.[1],kind=name&&fromTags({species:name,'species:et':name})
  if(file===trees)add('tree',...points[0],...kind?[0,kind]:[])
  else area('shrub',points,5)
}
const rows=read(source)
for(const [kind,path,taxa] of rows){
  const points=path.map(project),species=taxa&&fromTags(taxa),also=species?[0,species]:[]
  if(kind==='school'){
    const [x,z]=points[0]
    add(kind,x,z)
  }else if(kind==='tree'||kind==='shrub')add(kind,...points[0],...kind==='tree'?also:[])
  else if(kind==='wire'||kind==='tree_row'){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z)
      const n=Math.ceil(len/(kind==='wire'?28:9))
      for(let j=0;j<n;j++){
        const a=x+(u-x)*j/n,b=z+(v-z)*j/n
        if(kind==='wire')add(kind,a,b,round(a+(u-x)/n),round(b+(v-z)/n))
        else add('tree',a,b,...also)
      }
    }
  }
}
for(const [kind,path] of rows)if(kind==='scrub'||kind==='wood'){
  area(kind==='wood'?'tree':'shrub',path.map(project),kind==='wood'?24:10)
}
const chunks=[],index={}
let offset=0
for(const [key,items] of tiles){
  const data=deflateRawSync(JSON.stringify(items),{level:9})
  index[key]=[offset,data.length];chunks.push(data);offset+=data.length
}
writeFileSync('server/verges.json',JSON.stringify(index)+'\n')
writeFileSync('server/verges.bin',Buffer.concat(chunks))
console.log(counts,tiles.size,offset)