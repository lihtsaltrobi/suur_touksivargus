// B2050: writes map.json for the mockups' map: Tallinn's streets, houses, sea and greens as the game's own server gives them.
//   node dev/ui-mock/map.mjs http://127.0.0.1:8940      (© OpenStreetMap contributors, Maa- ja Ruumiamet; docs/sources of the game)
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const url=process.argv[2]||'http://127.0.0.1:8940',X=[-1500,3300],Z=[-2100,1700],CELL=10,HALF=150,at=p=>new URL(p,import.meta.url)
const get=async p=>{const r=await fetch(url+p);return r.ok?r.json().catch(()=>null):null}
const far=(a,b,p)=>Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/(Math.hypot(b[0]-a[0],b[1]-a[1])||1)
// Douglas and Peucker: only the corners that move the line by more than `by` metres stay.
function thin(p,by){
  if(p.length<3)return p;let m=0,k=0;for(let i=1;i<p.length-1;i++){const d=p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1]?Math.hypot(p[i][0]-p[0][0],p[i][1]-p[0][1]):far(p[0],p.at(-1),p[i]);if(d>m){m=d;k=i}}
  return m>by?[...thin(p.slice(0,k+1),by).slice(0,-1),...thin(p.slice(k),by)]:[p[0],p.at(-1)]
}
const area=p=>{let a=0;for(let i=0;i<p.length;i++){const [x,z]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*z}return Math.abs(a/2)}
const seen=new Set(),roads=[],houses=[],once=k=>!seen.has(k)&&seen.add(k)
for(let i=-7;i<=14;i+=7)for(let j=-7;j<=7;j+=7)for(const [w,,...f] of await get(`/roads/${i}/${j}`)||[]){
  const p=[];for(let k=0;k<f.length;k+=2)p.push([Math.round(f[k]),Math.round(f[k+1])])
  if(!p.some(([x,z])=>x>X[0]&&x<X[1]&&z>Z[0]&&z<Z[1]))continue
  let len=0;for(let k=1;k<p.length;k++)len+=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);if(w<5&&len<45)continue
  const q=thin(p,2.2).flat();if(once(q.join()))roads.push([w<5?0:w<8?1:2,...q])
}
const near=[];for(let i=-5;i<=9;i++)for(let j=-6;j<=4;j++)near.push([i,j])
await Promise.all(Array.from({length:8},async()=>{while(near.length){const [i,j]=near.pop();for(const b of (await get(`/live/${i}/${j}`))?.blocks||[]){
  const p=b.line.map(([x,z])=>[Math.round(x),Math.round(z)]);if(area(p)<170)continue
  const q=thin(p,2).slice(0,-1);if(q.length>2&&once('h'+p[0]+area(p)))houses.push([Math.round(b.h||8),...q.flat()])
}}}))
// Sea strips and land cover on one grid of 10 m, and the line round every patch of it.
const i0=Math.floor(X[0]/300),i1=Math.ceil(X[1]/300),j0=Math.floor(Z[0]/300),j1=Math.ceil(Z[1]/300),n=300/CELL,W=(i1-i0+1)*n,H=(j1-j0+1)*n,x0=i0*300-HALF,z0=j0*300-HALF
const coast=JSON.parse(gunzipSync(readFileSync(at('../../server/coast.json.gz')))),sea=new Uint8Array(W*H),green=new Uint8Array(W*H)
for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
  for(const [a,b,u,v] of coast[i+','+j]||[])for(let r=Math.round((u-z0)/CELL);r<Math.round((v-z0)/CELL);r++)for(let c=Math.round((i*300+a-x0)/CELL);c<Math.round((i*300+b-x0)/CELL);c++)if(r>=0&&r<H&&c>=0&&c<W)sea[r*W+c]=1
  const g=(await get(`/cover/${i}/${j}`))?.grid||'';for(let k=0;k<g.length;k++)if('1238'.includes(g[k]))green[((j-j0)*n+Math.floor(k/n))*W+(i-i0)*n+k%n]=1
}
function rings(m,least,by){
  const on=(c,r)=>c>=0&&r>=0&&c<W&&r<H&&m[r*W+c],next=new Map(),add=(a,b,c,d)=>{const k=a+','+b;(next.get(k)||next.set(k,[]).get(k)).push([c,d])},out=[]
  for(let r=0;r<H;r++)for(let c=0;c<W;c++)if(on(c,r)){if(!on(c,r-1))add(c,r,c+1,r);if(!on(c+1,r))add(c+1,r,c+1,r+1);if(!on(c,r+1))add(c+1,r+1,c,r+1);if(!on(c-1,r))add(c,r+1,c,r)}
  for(const [k,list] of next)while(list.length){
    const start=k.split(',').map(Number),p=[start];let q=list.pop();while(q){p.push(q);if(q[0]===start[0]&&q[1]===start[1])break;q=next.get(q+'')?.pop()}
    const s=p.map(([c,r])=>[c*CELL+x0,r*CELL+z0]);if(area(s)>least)out.push(thin(s,by).flat())
  }
  return out
}
const map={roads,houses,sea:rings(sea,3000,14),green:rings(green,9000,13)}
writeFileSync(at('map.json'),JSON.stringify(map));console.log(Object.entries(map).map(([k,v])=>k+' '+v.length+' '+Math.round(JSON.stringify(v).length/1024)+' kB').join(', '))
