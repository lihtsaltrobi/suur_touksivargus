// B1467, B1468: server/patkuli.json from the ways tools/extract-patkuli.py wrote and the Land Board's 1 m terrain
// model (Maa- ja Ruumiamet, WCS dtm-1). The elevation model the game uses has 25 m cells, so the bank of Toompea
// lies some 20 m too far north and the stairs ran on the plateau. Here the ground round the stairs comes from the
// 1 m model in 2 m cells, every flight is a straight run between its ends, and the passage under the house on to
// Rahukohtu is kept as a gap. node tools/pack-patkuli.mjs patkuli.jsonl
import {readFileSync,writeFileSync} from 'node:fs'
import {project,E,N} from '../public/projection.js'
import {raster} from '../server/land.mjs'

// The heights come from box; the ground patch is a little smaller, east of the Toompark pond, whose ice keeps the
// level of the elevation model.
const box={x:[280,400],z:[-70,40]},ground={x:[304,400],z:[-60,40]},step=2
const rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(l=>JSON.parse(l))
const url='https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-1&CRS=EPSG:3301&FORMAT=GTiff'
  +`&BBOX=${[E+box.x[0],N-box.z[1],E+box.x[1],N-box.z[0]].map(v=>v.toFixed(2))}&WIDTH=${box.x[1]-box.x[0]}&HEIGHT=${box.z[1]-box.z[0]}`
const response=await fetch(url,{headers:{'User-Agent':'map-build/1.0'}})
if(!response.ok)throw Error('dtm-1 '+response.status)
const dtm=raster(Buffer.from(await response.arrayBuffer()))
// Height in metres above sea level at a game point: cell centres are half a metre in, row 0 is the north edge.
const at=(x,z)=>{
  const u=Math.max(0,Math.min(dtm.width-1.001,x-box.x[0]-.5)),v=Math.max(0,Math.min(dtm.height-1.001,z-box.z[0]-.5))
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h=(di,dj)=>dtm.read(i+di,j+dj)
  return h(0,0)*(1-a)*(1-b)+h(1,0)*a*(1-b)+h(0,1)*(1-a)*b+h(1,1)*a*b
}
// A point of a way: the model's mean over a 3 m square, so a wall or a handrail beside the path does not count.
const mean=(x,z)=>{let s=0;for(const u of [-1.5,0,1.5])for(const v of [-1.5,0,1.5])s+=at(x+u,z+v);return s/9}
const r1=v=>Math.round(v*10)/10
const cols=(ground.x[1]-ground.x[0])/step+1,lines=(ground.z[1]-ground.z[0])/step+1
const patch={x:ground.x[0],z:ground.z[0],step,cols,rows:lines,h:Array.from({length:cols*lines},(_,k)=>r1(at(ground.x[0]+k%cols*step,ground.z[0]+Math.floor(k/cols)*step)))}
const inBox=([x,z])=>x>box.x[0]+6&&x<box.x[1]-6&&z>box.z[0]+6&&z<box.z[1]-6
const ways=[],gates=[],nodes=new Map(),node=p=>{const k=p.join();if(!nodes.has(k))nodes.set(k,{p,i:nodes.size});return nodes.get(k).i}
const gap=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
for(const [id,tags,points] of rows){
  const line=points.map(p=>project(p))
  if(tags.tunnel==='building_passage'){gates.push({id,line,half:1.3});continue}
  if(!line.every(inBox))continue
  const total=line.reduce((s,p,k)=>k?s+gap(line[k-1],p):0,0),steps=tags.highway==='steps'?+tags.step_count||Math.round(total/.3):0
  // incline=down: the way runs down its steps.
  ways.push({id,name:tags.name||'',steps,up:tags.incline==='down'?-1:1,total,rail:tags.handrail==='yes',line,at:line.map(node)})
}
// The model is metres off on a narrow flight between walls and at the edge of the bank. The heights of the points
// are solved together instead, least squares: every flight rises by its steps times one rise for all of them,
// a path keeps level where nothing else says otherwise, and every point stays near the model, lightly on a flight.
const n=nodes.size+1,A=Array.from({length:n},()=>new Float64Array(n)),b=new Float64Array(n)
const row=(terms,value,w)=>{for(const [i,a] of terms){for(const [j,c] of terms)A[i][j]+=w*a*c;b[i]+=w*a*value}}
const onFlight=new Set(ways.filter(w=>w.steps).flatMap(w=>w.at))
for(const {p,i} of nodes.values())row([[i,1]],mean(...p),onFlight.has(i)?.05:1)
for(const w of ways)for(let k=1;k<w.line.length;k++){
  const d=gap(w.line[k-1],w.line[k])
  if(w.steps)row([[w.at[k],1],[w.at[k-1],-1],[n-1,-w.up*w.steps*d/w.total]],0,40)
  else row([[w.at[k],1],[w.at[k-1],-1]],0,.6/Math.max(1,d/4))
}
for(let c=0;c<n;c++){
  let best=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[best][c]))best=r
  ;[A[c],A[best]]=[A[best],A[c]];[b[c],b[best]]=[b[best],b[c]]
  for(let r=0;r<n;r++)if(r!==c&&A[r][c]){const f=A[r][c]/A[c][c];for(let k=c;k<n;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c]}
}
const solved=Array.from(b,(v,i)=>v/A[i][i]),rise=solved[n-1]
// Where a switchback is mapped with its flights a metre apart, one over the other's landing, the points of the higher
// and the lower are pushed apart to 2.6 m, so that someone on one never stands on the other.
const spot=[...nodes.values()].map(({p})=>[...p]),pieces=ways.flatMap(w=>w.at.slice(1).map((j,k)=>[w.at[k],j]))
for(let round=0;round<30;round++)for(const [a,c] of pieces)for(let i=0;i<spot.length;i++){
  if(i===a||i===c)continue
  const [ax,az]=spot[a],[cx,cz]=spot[c],dx=cx-ax,dz=cz-az,l2=dx*dx+dz*dz||1,f=Math.max(0,Math.min(1,((spot[i][0]-ax)*dx+(spot[i][1]-az)*dz)/l2))
  const px=ax+dx*f,pz=az+dz*f,d=Math.hypot(spot[i][0]-px,spot[i][1]-pz),h=solved[a]+(solved[c]-solved[a])*f
  if(d>=2.6||Math.abs(solved[i]-h)<1.5||f<=0||f>=1)continue
  const ux=d?(spot[i][0]-px)/d:-dz/Math.sqrt(l2),uz=d?(spot[i][1]-pz)/d:dx/Math.sqrt(l2),push=(2.6-d)/2
  spot[i][0]+=ux*push;spot[i][1]+=uz*push;for(const j of [a,c]){spot[j][0]-=ux*push*(1-Math.abs(f-(j===a?0:1)));spot[j][1]-=uz*push*(1-Math.abs(f-(j===a?0:1)))}
}
for(const w of ways){w.line=w.at.map(i=>[...spot[i].map(v=>+v.toFixed(2)),r1(solved[i])]);delete w.at;delete w.total;if(w.up>0)delete w.up}
const source=`Maa- ja Ruumiamet, digitaalne maapinnamudel 1 m (WCS dtm-1), ${new Date().toISOString().slice(0,10)}; © OpenStreetMap contributors`
writeFileSync(new URL('../server/patkuli.json',import.meta.url),JSON.stringify({source,patch,ways,gates})+'\n')
console.log('rise',rise.toFixed(3),ways.length,'ways',ways.filter(w=>w.steps).reduce((s,w)=>s+w.steps,0),'steps',gates.length,'passages',
  'lowest',Math.min(...ways.flatMap(w=>w.line.map(p=>p[2]))),'highest',Math.max(...ways.flatMap(w=>w.line.map(p=>p[2]))))
