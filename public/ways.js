// B1394, B1395: smooth ways for ships and planes, and how far along one is after some seconds. Pure rules.

// A smooth line through the points, as [x,z] every two metres or so.
export function smooth(points){
  const line=[points[0]]
  for(let i=1;i<points.length;i++){
    const p0=points[i-2]||points[i-1],p1=points[i-1],p2=points[i],p3=points[i+1]||p2,n=Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/2)
    // Centripetal tangents: no loops where a long stretch meets a short one.
    const d1=Math.max(1,Math.hypot(p1[0]-p0[0],p1[1]-p0[1])**.5),d2=Math.hypot(p2[0]-p1[0],p2[1]-p1[1])**.5,d3=Math.max(1,Math.hypot(p3[0]-p2[0],p3[1]-p2[1])**.5)
    const m=k=>{
      const a=(p1[k]-p0[k])/d1-(p2[k]-p0[k])/(d1+d2)+(p2[k]-p1[k])/d2,b=(p2[k]-p1[k])/d2-(p3[k]-p1[k])/(d2+d3)+(p3[k]-p2[k])/d3
      return [p0===p1?p2[k]-p1[k]:a*d2,p3===p2?p2[k]-p1[k]:b*d2]
    }
    const [ax,bx]=m(0),[az,bz]=m(1)
    for(let k=1;k<=n;k++){
      const t=k/n,h=t*t*(3-2*t),g=t*(1-t)*(1-t),f=-t*t*(1-t)
      line.push([p1[0]+(p2[0]-p1[0])*h+ax*g+bx*f,p1[1]+(p2[1]-p1[1])*h+az*g+bz*f])
    }
  }
  return line
}
export function measured(line){
  const at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  return {line,at,length:at.at(-1)}
}
// The place s metres along a way and its heading.
export function along({line,at},s){
  let a=1,b=at.length-1
  while(a<b){const m=a+b>>1;if(at[m]<s)a=m+1;else b=m}
  const f=Math.max(0,Math.min(1,(s-at[a-1])/(at[a]-at[a-1]||1))),[x,z]=line[a-1],[u,v]=line[a]
  return [x+f*(u-x),z+f*(v-z)]
}
// The time table of a run over a way: gathers speed at `up`, keeps to the limit there and slows down at `down` in
// time, from the speed `from` at its start to `to` at its end (m/s, m/s²).
export function runs(way,limit,{up=.09,down=up,from=0,to=0}={}){
  const n=Math.ceil(way.length/2),d=way.length/n,v=new Float64Array(n+1);v[0]=from
  for(let i=1;i<=n;i++)v[i]=Math.min(limit(i*d),Math.sqrt(v[i-1]**2+2*up*d))
  v[n]=Math.min(v[n],to);for(let i=n-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*down*d))
  const t=new Float64Array(n+1);for(let i=1;i<=n;i++)t[i]=t[i-1]+2*d/(v[i]+v[i-1])
  return {t,v,d,time:t[n]}
}
export function reached({t,v,d},time){
  let a=1,b=t.length-1
  while(a<b){const m=a+b>>1;if(t[m]<time)a=m+1;else b=m}
  // Between two marks the speed changes evenly.
  const q=Math.max(0,Math.min(1,(time-t[a-1])/(t[a]-t[a-1]))),span=t[a]-t[a-1]
  return {s:(a-1)*d+(v[a-1]*q+(v[a]-v[a-1])*q*q/2)*span,speed:v[a-1]+(v[a]-v[a-1])*q}
}
