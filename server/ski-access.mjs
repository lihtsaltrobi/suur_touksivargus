// B1889: the access roads and car parks of the ski slopes (public/ski-access.js) in the tiles they touch.
import {roads,lots} from '../public/ski-access.js'
import {along} from '../public/ski.js'

const near=(line,x,z,r=152)=>line.some(([u,v],k)=>{
  const [s,t]=line[k+1]||[u,v]
  return Math.max(u,s)>=x-r&&Math.min(u,s)<=x+r&&Math.max(v,t)>=z-r&&Math.min(v,t)<=z+r
})
// The tile's mapped ways with the access roads after them. A mapped footpath that a road follows gives way to it: only
// what lies off the road stays, so two strips never lie on each other.
export function withAccess(i,j,ways=[]){
  const own=roads.filter(r=>near(r.line,i*300,j*300))
  if(!own.length)return ways
  const covered=p=>own.some(r=>along(r.line,...p).d<1.2),out=[]
  for(const w of ways){
    if(w.width>=4||!w.line.some(covered)){out.push(w);continue}
    let run=[]
    const close=()=>{if(run.length>1)out.push({...w,line:run});run=[]}
    w.line.forEach((p,k)=>{
      if(!covered(p)){if(!run.length&&k)run.push(w.line[k-1]);run.push(p)}
      else if(run.length){run.push(p);close()}
    })
    close()
  }
  return [...out,...own.map(({line,width})=>({line:line.map(p=>p.slice()),width,name:'',surface:'gravel',passage:false}))]
}
// The country's roads (server/country.json.gz: [class, one way, from, to, ...flat line]) end 0.4 to 1.6 km before three of
// the huts, so the way to a slope on the map would too. The last stretch of each bus line joins them, where it leaves them.
export function linked(roads,lines){
  const out=roads.slice();let id=out.reduce((m,r)=>Math.max(m,r[2],r[3]),0)+1
  const open=r=>{const l=[];let x=0,z=0;for(let k=4;k<r.length;k+=2)l.push([x+=r[k],z+=r[k+1]]);return l}
  const close=(head,l)=>[...head,...l.flatMap(([x,z],k)=>k?[x-l[k-1][0],z-l[k-1][1]]:[x,z]).map(v=>Math.round(v*10)/10)]
  for(const line of lines){
    const [ex,ez]=line.at(-1),near=out.flatMap((r,n)=>{
      if(r[0]===4||Math.hypot(r[4]-ex,r[5]-ez)>40000)return []
      return [{n,r,l:open(r)}]
    })
    // Back from the hut to the first point on a country road.
    let k=line.length-1,hit
    for(;k>=0&&!(hit=near.find(q=>along(q.l,...line[k]).d<6));k--);
    if(!hit||line.length-1-k<1||Math.hypot(line[k][0]-ex,line[k][1]-ez)<60)continue
    const {n,r,l}=hit,{at}=along(l,...line[k]),mid=id++,end=id++
    let run=0,m=1
    for(;m<l.length-1;m++){const d=Math.hypot(l[m][0]-l[m-1][0],l[m][1]-l[m-1][1]);if(run+d>=at)break;run+=d}
    out[n]=close([r[0],r[1],r[2],mid],[...l.slice(0,m),line[k]]);out.push(close([r[0],r[1],mid,r[3]],[line[k],...l.slice(m)]),close([3,0,mid,end],line.slice(k)))
  }
  return out
}
// The car parks by tile, in the form of server/parking.json.gz (public/car-parks-rules.js).
export const accessLots={}
for(const {l,row:[x,z,deg,n]} of lots){
  const i=Math.round(l[0][0]/300),j=Math.round(l[0][1]/300),dm=(u,v)=>[Math.round((u-i*300)*10),Math.round((v-j*300)*10)]
  accessLots[i+','+j]={l:[l.flatMap(p=>dm(...p))],b:[...dm(x,z),deg*10,n,260,0]}
}
