// B2263: what a road of a given speed may do in height, for the tool that measures the highways (tools/highway-audit.mjs) and the
// one that lays their profiles (tools/smooth-highways.mjs).
// "Tee projekteerimise normid", annex of the minister's regulation (2015 no. 106 as changed by 2021 no. 89), tables 2.11 (steepest
// slope), 2.15 (crest) and 2.16 (sag), the lowest design level (E, "erandlik"), between junctions:
// [km/h, least radius over a crest, in a sag (m), steepest slope]
export const norm=[[40,260,200,.1],[50,460,200,.09],[60,1000,300,.08],[70,1700,400,.075],[80,2600,500,.07],[90,4500,650,.065],[100,8000,1000,.06],[120,18000,1500,.06]]
export function allowed(kmh){
  const v=Math.max(norm[0][0],Math.min(norm.at(-1)[0],kmh))
  let k=1;while(k<norm.length-1&&norm[k][0]<v)k++
  const [a,b]=[norm[k-1],norm[k]],f=(v-a[0])/(b[0]-a[0]),at=n=>a[n]+(b[n]-a[n])*f
  return {crest:at(1),sag:at(2),slope:at(3)}
}
// The highest speed for a bend in plan of radius r: 2.5 m/s² sideways, what a car takes without skidding on a wet road.
export const bendSpeed=r=>3.6*Math.sqrt(2.5*r)
// The speed at each point of a road driven end to end, points [x,z] a metre or more apart at s metres along it: its limit, less in a
// bend; a car slows down to it at 1.5 m/s² and gets up speed as slowly.
export function speeds(pts,s,limit){
  const n=pts.length,out=new Float64Array(n)
  for(let k=0,a=0,b=0;k<n;k++){
    while(a<k&&s[k]-s[a]>15)a++
    while(b<n-1&&s[b]-s[k]<15)b++
    let v=limit(k)
    if(k-a&&b-k){
      const [p,q,r]=[pts[a],pts[k],pts[b]],u=Math.atan2(q[1]-p[1],q[0]-p[0]),w=Math.atan2(r[1]-q[1],r[0]-q[0]),turn=Math.abs(Math.atan2(Math.sin(w-u),Math.cos(w-u)))
      if(turn>.02)v=Math.min(v,bendSpeed((s[b]-s[a])/2/turn))
    }
    out[k]=v
  }
  for(const d of [1,-1])for(let k=d>0?1:n-2;k>=0&&k<n;k+=d)out[k]=Math.min(out[k],3.6*Math.sqrt((out[k-d]/3.6)**2+3*Math.abs(s[k]-s[k-d])))
  return out
}
