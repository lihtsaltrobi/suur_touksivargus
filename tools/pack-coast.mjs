import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'

// Scan north from dry land south of Tallinn Bay. Crossing a shoreline
// alternates sea and land, including port walls, breakwaters and islands.
const cuts=new Map()
for(const path of JSON.parse(readFileSync(process.argv[2]))){
  const line=path.map(project)
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i]
    for(let k=Math.ceil(Math.min(x,u)/2-.5);k*2+1<Math.max(x,u);k++){
      const y=z+(v-z)*(2*k+1-x)/(u-x)
      if(y>1800||y< -9800)continue
      if(!cuts.has(k))cuts.set(k,[])
      cuts.get(k).push(Math.round(y))
    }
  }
}
const tiles={}
for(let k=-3800;k<4700;k++){
  const i=Math.round((2*k+1)/300),x=k*2-i*300
  const crossings=(cuts.get(k)||[]).sort((a,b)=>b-a)
  for(let m=0;m<crossings.length;m+=2){
    const end=crossings[m],start=Math.max(-9500,crossings[m+1]??-9500)
    for(let j=Math.round(start/300);j<=Math.round(end/300);j++){
      const a=Math.max(start,j*300-150),b=Math.min(end,j*300+150)
      if(a>=b)continue
      const spans=tiles[i+','+j]??=[]
      const last=spans.at(-1)
      if(last&&last[1]===x&&last[2]===a&&last[3]===b)last[1]+=2
      else spans.push([x,x+2,a,b])
    }
  }
}
writeFileSync('server/coast.json.gz',gzipSync(JSON.stringify(tiles)))
console.log(Object.keys(tiles).length,'sea tiles')