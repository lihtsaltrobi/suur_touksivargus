// B882: cemeteries and remembrance, pure parts shared by the browser and the server.
// Outlines come from OpenStreetMap (cemetery-data.js); stones, fence and gate are generated.
// Fallen characters are only game names with a time, kept in server memory for the session.
import {cemeteries} from './cemetery-data.js'
export {cemeteries}

export const keep=20,candleLife=10*60000,maxCandles=40,reach=4

export function inRing(ring,x,z){
  let inside=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j],ax=a[0],az=a[1],bx=b[0],bz=b[1]
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside
  }
  return inside
}
const edgeGap=(ring,x,z)=>{
  let best=Infinity
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[j],[bx,bz]=ring[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l))
    best=Math.min(best,Math.hypot(ax+dx*t-x,az+dz*t-z))
  }
  return best
}
const area=r=>Math.abs(r.reduce((s,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return s+x*v-u*z},0))/2
function centroid(r){
  let a=0,x=0,z=0
  r.forEach(([x0,z0],i)=>{const [x1,z1]=r[(i+1)%r.length],c=x0*z1-x1*z0;a+=c;x+=(x0+x1)*c;z+=(z0+z1)*c})
  return [x/(3*a),z/(3*a)]
}
const longest=r=>r.reduce((b,p,i)=>{const q=r[(i+1)%r.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return l>b.l?{p,q,l}:b},{l:-1})
// The gate sits in the middle of each ring's longest side.
export const gates=c=>c.rings.map(r=>{const {p,q}=longest(r);return {x:(p[0]+q[0])/2,z:(p[1]+q[1])/2,a:Math.atan2(q[0]-p[0],q[1]-p[1])}})
// One memorial stone a cemetery: the mapped monument spot, else the middle of its largest part.
export const memorials=cemeteries.map(c=>{
  const big=c.rings.reduce((a,b)=>area(b)>area(a)?b:a)
  const [x,z]=c.memorial||centroid(big)
  return {place:c.name,x:Math.round(x),z:Math.round(z)}
})
export const within=(c,x,z)=>c.rings.some(r=>inRing(r,x,z))
export const nearMemorial=(q,r=reach)=>memorials.findIndex(m=>Math.hypot(m.x-q.x,m.z-q.z)<r)

// Headstones in rows along each ring's longest side: 3 m apart in a row, 5 m between rows.
// Every 5th row and 8th column is a path; the fence side, gates and memorial stay clear.
export function stones(c,o){const s=stoneSteps(c,o);for(;;){const r=s.next();if(r.done)return r.value}}
// B1982: the same in small steps: Rahumäe's 15 000 took 0.1 s at once, in the middle of a ride.
export function* stoneSteps(c,{gap=3,row=5,margin=3.5}={}){
  let n=0
  const out=[],clear=[...gates(c).map(g=>({...g,r:9})),...memorials.filter(m=>within(c,m.x,m.z)).map(m=>({...m,r:10}))]
  for(const ring of c.rings){
    const {p,q,l}=longest(ring),ux=(q[0]-p[0])/l,uz=(q[1]-p[1])/l,vx=-uz,vz=ux
    const us=ring.map(([x,z])=>(x-p[0])*ux+(z-p[1])*uz),vs=ring.map(([x,z])=>(x-p[0])*vx+(z-p[1])*vz)
    const a=Math.atan2(vx,vz)
    for(let j=Math.ceil(Math.min(...vs)/row);j<=Math.max(...vs)/row;j++){
      if(j%5===0)continue
      for(let i=Math.ceil(Math.min(...us)/gap);i<=Math.max(...us)/gap;i++){
        if(i%8===0)continue
        if(++n%40===0)yield
        const x=p[0]+ux*i*gap+vx*j*row,z=p[1]+uz*i*gap+vz*j*row
        if(!inRing(ring,x,z)||edgeGap(ring,x,z)<margin||clear.some(k=>Math.hypot(k.x-x,k.z-z)<k.r))continue
        out.push({x,z,a,k:(i*7+j*13)&3})
      }
    }
  }
  return out
}
// Fence pieces at most 3 m long along every ring, with a 5 m opening at its gate.
export function fence(c){
  const out=[],gs=gates(c)
  c.rings.forEach((ring,n)=>ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]),k=Math.max(1,Math.ceil(l/3))
    for(let s=0;s<k;s++){
      const x=p[0]+(q[0]-p[0])*(s+.5)/k,z=p[1]+(q[1]-p[1])*(s+.5)/k
      if(Math.hypot(gs[n].x-x,gs[n].z-z)<2.5+l/k/2)continue
      out.push({x,z,a:Math.atan2(q[0]-p[0],q[1]-p[1]),l:l/k})
    }
  }))
  return out
}

// The session's book of fallen characters: newest last, at most keep entries.
export function remember(book,name,at){
  if(typeof name!=='string'||!name)return book
  return [...book,{id:(book.at(-1)?.id||0)+1,name,at}].slice(-keep)
}
export const burning=(candles,now)=>candles.filter(c=>now-c.at<candleLife)
// One candle per person and fallen character at a time; the oldest goes out past maxCandles.
export function light(candles,book,{id,by,spot,at}){
  const f=book.find(e=>e.id===id)
  if(!f)return {candles,error:'Seda nime pole enam raamatus'}
  if(!memorials[spot])return {candles,error:'Mine mälestusmärgi juurde'}
  const live=burning(candles,at)
  if(live.some(c=>c.id===id&&c.by===by))return {candles:live,error:'Sinu küünal juba põleb'}
  return {candles:[...live,{id,name:f.name,by,spot,at}].slice(-maxCandles)}
}
// The book and the candles for a server, in plain data a client can draw.
export function memorialBook(){
  let book=[],candles=[]
  return {
    fall(name,now){book=remember(book,name,now)},
    candle(q,m,now){
      const spot=nearMemorial(q,reach+3)
      if(spot<0||m.spot!==spot)return 'Mine mälestusmärgi juurde'
      const r=light(candles,book,{id:m.id,by:q.id,spot,at:now})
      candles=r.candles;return r.error
    },
    view(now){return {book,candles:burning(candles,now).map(({id,name,spot,at})=>({id,name,spot,at}))}},
  }
}
