// B1963: node tools/oldtown-ways.mjs http://127.0.0.1:PORT raw.json.gz writes tools/oldtown-ways.json: the mapped paths that run through or
// end by the old town's houses whose plan tidy-oldtown.mjs takes from their roof, for the arches over them (oldtown-arches.mjs).
// raw.json.gz: the old town as packed before the tidying (git show a7f633fb:server/oldtown.json.gz); a server with the map gives the paths.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {tidy} from './tidy-oldtown.mjs'
import {inside} from './oldtown-roofs.mjs'
const [,,url,raw]=process.argv,{tiles}=JSON.parse(gunzipSync(readFileSync(raw))),houses=Object.values(tiles).flat(),ways=new Map()
tidy(tiles,[])
const plans=houses.filter(h=>h.whole).map(h=>({x:h[2],z:h[4],plans:h.whole}))
for(let i=0;i<4;i++)for(let j=-2;j<3;j++)for(const w of await (await fetch(`${url}/walks/${i}/${j}`)).json())ways.set(JSON.stringify(w),w)
const near=(x,z,out)=>plans.some(h=>Math.hypot(h.x-x,h.z-z)<140&&h.plans.some(p=>inside(p,x-h.x,z-h.z)||out&&[0,1,2,3,4,5,6,7].some(k=>inside(p,x-h.x+Math.cos(k*.785)*out,z-h.z+Math.sin(k*.785)*out))))
const list=[]
for(const [width,,...f] of ways.values()){
  const line=[];for(let i=0;i<f.length;i+=2)line.push([f[i],f[i+1]]);if(!line.flat().every(Number.isFinite))continue
  // Only the stretch by the house.
  const on=line.slice(1).map((q,i)=>{const p=line[i],L=Math.hypot(q[0]-p[0],q[1]-p[1]);for(let s=0;s<=L;s+=.5)if(near(p[0]+(q[0]-p[0])*s/(L||1),p[1]+(q[1]-p[1])*s/(L||1),1))return true;return false})
  const a=on.indexOf(true),b=on.lastIndexOf(true);if(a>=0)list.push({width,line:line.slice(a,b+2)})
}
writeFileSync(new URL('./oldtown-ways.json',import.meta.url),JSON.stringify({source:'© OpenStreetMap contributors, ODbL 1.0; tools/oldtown-ways.mjs',ways:list}).replace(/\{"width/g,'\n{"width')+'\n')
console.log(list.length+' paths');process.exit(0)
