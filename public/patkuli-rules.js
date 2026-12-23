// B1467, B1468: pure shapes for the Patkuli stairs (patkuli.js) and the tests.
// The point and heading at s metres along a prepared walk line ([x,z,h,s] points, grades.js prepare()).
export function along(line,s){
  for(let k=1;k<line.length;k++){
    const [ax,az,ah,as]=line[k-1],[bx,bz,bh,bs]=line[k]
    if(s<=bs||k===line.length-1){const f=bs>as?Math.max(0,Math.min(1,(s-as)/(bs-as))):0,l=Math.hypot(bx-ax,bz-az)||1;return {x:ax+(bx-ax)*f,z:az+(bz-az)*f,h:ah+(bh-ah)*f,dx:(bx-ax)/l,dz:(bz-az)/l}}
  }
}
// The treads of a flight of n steps over a walk line of length metres from h0 to h1: the middle of each along the
// line, its depth and the height of its top, the upper edge of the climb.
export function treads(n,length,h0,h1){
  const rise=(h1-h0)/n,depth=length/n
  return Array.from({length:n},(_,k)=>({s:(k+.5)*depth,depth,top:h0+rise*(rise>0?k+1:k),rise:Math.abs(rise)}))
}
// B1901: the same for a line of several pieces: the steps shared out over those that climb by how high they do, a slab
// (flat) on a level one, and `mid` on the step half way down a flight.
export function flights(line,steps){
  const climbs=line.slice(1).map((b,k)=>b[2]-line[k][2]),all=climbs.reduce((n,c)=>n+Math.abs(c),0)
  return climbs.flatMap((c,k)=>{
    const from=line[k][3],long=line[k+1][3]-from
    if(Math.abs(c)<.05)return long>.05?[{s:from+long/2,depth:long,top:line[k][2],rise:0,flat:true}]:[]
    const n=Math.max(1,Math.round(steps*Math.abs(c)/all))
    return treads(n,long,line[k][2],line[k+1][2]).map((q,i)=>({...q,s:q.s+from,mid:n>12&&i===n>>1}))
  })
}
// Where a line crosses the outline of a house: [{x,z,dx,dz}] with the wall's direction.
export function crossings(line,ring){
  const out=[]
  for(let i=1;i<line.length;i++)for(let k=1;k<ring.length;k++){
    const [a,b]=line[i-1],[c,d]=line[i],[e,f]=ring[k-1],[g,h]=ring[k]
    const den=(c-a)*(h-f)-(d-b)*(g-e);if(Math.abs(den)<1e-9)continue
    const t=((e-a)*(h-f)-(f-b)*(g-e))/den,u=((e-a)*(d-b)-(f-b)*(c-a))/den
    if(t>=0&&t<=1&&u>=0&&u<=1){const l=Math.hypot(g-e,h-f);out.push({x:a+(c-a)*t,z:b+(d-b)*t,dx:(g-e)/l,dz:(h-f)/l})}
  }
  return out
}
// A passage's line drawn on past both its ends, so that it reaches through the walls of a house mapped a little
// larger or smaller than the way.
export function reach(line,metres=3){
  const [a,b]=[line[0],line[1]],[c,d]=[line.at(-2),line.at(-1)],u=Math.hypot(b[0]-a[0],b[1]-a[1])||1,v=Math.hypot(d[0]-c[0],d[1]-c[1])||1
  return [[a[0]-(b[0]-a[0])/u*metres,a[1]-(b[1]-a[1])/u*metres],...line.slice(1,-1),[d[0]+(d[0]-c[0])/v*metres,d[1]+(d[1]-c[1])/v*metres]]
}
