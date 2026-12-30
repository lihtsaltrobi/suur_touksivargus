// B2198: what stands or runs where the coast says sea. node --max-old-space-size=3000 tools/pack-shore-land.mjs writes server/shore-land.json:
// dry: by tile, rings of land to add (flat [x,z,…], decimetres from the tile's middle) under houses and streets that the coast's line cuts into:
// a quay, a pier, a causeway, a house over the water; ford: the ways that lie mostly in open water (an ice road, a wading path to an islet), which
// the game leaves out. Bridges stay over the water. Run it again after tools/pack-shore.mjs or a new street archive.
import {readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const file=new URL('../server/shore-land.json',import.meta.url);if(existsSync(file))rmSync(file)
const {archiveBlocks,archiveWays}=await import('../server/geo.mjs'),{seaThere,own}=await import('../server/shore.mjs'),{band}=await import('../server/water.mjs')
const shore=JSON.parse(gunzipSync(readFileSync(new URL('../server/shore.json.gz',import.meta.url))))
const dry={},ford={},count={streets:0,fords:0,houses:0}
// A ring goes to every tile it reaches into.
const add=ring=>{
  let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of ring){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
  for(let i=Math.round((a-2)/300);i<=Math.round((c+2)/300);i++)for(let j=Math.round((b-2)/300);j<=Math.round((d+2)/300);j++)(dry[i+','+j]??=[]).push(ring.flatMap(([x,z])=>[Math.round((x-i*300)*10),Math.round((z-j*300)*10)]))
}
for(const key of Object.keys(shore.tiles)){
  const [i,j]=key.split(',').map(Number);if(own(i,j))continue
  for(const w of await archiveWays(i,j)||[]){
    if(w.bridge&&w.bridge!=='no'||w.tunnel&&w.tunnel!=='no')continue
    // Its wet stretches, a step of a metre or two, looked at over its whole width.
    const l=w.line,h=w.width/2,runs=[];let run=null,all=0,wet=0
    for(let n=1;n<l.length;n++){
      const [x,z]=l[n-1],[u,v]=l[n],d=Math.hypot(u-x,v-z);if(d<.01)continue
      const m=Math.max(1,Math.ceil(d/1.5)),ex=-(v-z)/d*h,ez=(u-x)/d*h
      for(let q=0;q<=m;q++){
        const X=x+(u-x)*q/m,Z=z+(v-z)*q/m,mid=seaThere(X,Z),any=mid||seaThere(X+ex,Z+ez)||seaThere(X-ex,Z-ez)
        all+=d/m;if(mid)wet+=d/m
        if(any){if(run)run.push([X,Z]);else runs.push(run=[[X,Z]])}else run=null
      }
    }
    if(!runs.length)continue
    if(wet>20&&wet>all*.5){(ford[key]??=[]).push(l[0].join()+';'+l.at(-1).join());count.fords++;continue}
    for(const r of runs){
      if(r.length<2)continue
      // Straight on a metre and a half past both ends, a metre and a half of shoulder on both sides, few points.
      const e=(p,q)=>{const d=Math.hypot(p[0]-q[0],p[1]-q[1])||1;return [p[0]+(p[0]-q[0])/d*1.5,p[1]+(p[1]-q[1])/d*1.5]}
      const line=[e(r[0],r[1]),...r.filter((_,k)=>k%4===2),e(r.at(-1),r.at(-2))],[ring]=band(line,w.width+3)||[]
      if(ring){add(ring);count.streets++}
    }
  }
  for(const b of await archiveBlocks(i,j)||[]){
    const l=b.line,cx=l.reduce((s,q)=>s+q[0],0)/l.length,cz=l.reduce((s,q)=>s+q[1],0)/l.length
    if(!seaThere(cx,cz)&&!l.some(([x,z])=>seaThere(x,z)))continue
    add(l.map(([x,z])=>{const d=Math.hypot(x-cx,z-cz)||1;return [x+(x-cx)/d*2,z+(z-cz)/d*2]}));count.houses++
  }
}
writeFileSync(file,JSON.stringify({dry,ford}));console.log(count,Object.keys(dry).length,'tiles',Object.keys(ford).length)
process.exit(0)
