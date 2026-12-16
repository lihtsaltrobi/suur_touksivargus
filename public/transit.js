// Pure route following for buses, trolleybuses and trams, so node tests can import it.
// A route is a polyline in world metres with stops as distances along it.
export const modes={1:'bus',2:'trolleybus',4:'tram'}
export function unpack(flat){
  const line=[];let x=0,z=0
  for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]])
  return line
}
export function route([mode,ref,to,flat,stops]){
  const line=unpack(flat),lengths=[0]
  for(let i=1;i<line.length;i++)lengths.push(lengths[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  return {mode,ref,to,line,lengths,length:lengths.at(-1),stops}
}
// The point d metres along, side metres to the right of travel, with the travel direction.
export function point(r,d,side=0){
  const {line,lengths}=r
  d=Math.max(0,Math.min(r.length,d))
  let lo=1,hi=line.length-1
  while(lo<hi){const m=lo+hi>>1;if(lengths[m]<d)lo=m+1;else hi=m}
  const [a,b]=line[lo-1],[u,v]=line[lo],len=lengths[lo]-lengths[lo-1]||1,f=(d-lengths[lo-1])/len
  const dx=(u-a)/len,dz=(v-b)/len
  return {x:a+(u-a)*f-dz*side,z:b+(v-b)*f+dx*side,dx,dz}
}
// A body of the given length whose front is at d: centred between both axles, facing from rear to front.
// The yaw follows the game's convention, where a vehicle faces -z at zero.
export function pose(r,d,length,side=0){
  const f=point(r,d,side),b=point(r,d-length,side)
  const dx=f.x-b.x,dz=f.z-b.z
  return {x:(f.x+b.x)/2,z:(f.z+b.z)/2,a:Math.atan2(-dx,-dz)}
}
// The nearest point of the route to (x,z): distance along and distance off.
export function nearest(r,x,z){
  const {line,lengths}=r
  let best=Infinity,at=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,l2=dx*dx+dz*dz||1
    const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l2))
    const d=(x-a-dx*f)**2+(z-b-dz*f)**2
    if(d<best){best=d;at=lengths[i-1]+f*Math.sqrt(l2)}
  }
  return {d:at,off:Math.sqrt(best)}
}
// One step of a vehicle: it pulls away, brakes for the next stop, waits there for dwell seconds and
// keeps gap metres to whatever is ahead. v is {d,speed,wait,next}; returns 'stop' on arrival.
export function advance(v,r,dt,gap=Infinity,top=8,dwell=7){
  if(v.wait>0){v.wait=Math.max(0,v.wait-dt);v.speed=0;return v.wait?'wait':'go'}
  const stop=r.stops[v.next]??r.length
  const brake=Math.sqrt(2.4*Math.max(0,stop-v.d))+.4
  v.speed=Math.max(0,Math.min(top,v.speed+1.6*dt,brake,Math.sqrt(8*Math.max(0,gap)),gap/Math.max(dt,1e-3)))
  v.d=Math.min(stop,v.d+v.speed*dt)
  if(stop-v.d<.05){
    v.d=stop;v.speed=0
    if(v.next>=r.stops.length)return 'end'
    v.next++;v.wait=dwell
    return 'stop'
  }
  return 'drive'
}
// Index of the first stop past d.
export function nextStop(r,d){
  let i=0
  while(i<r.stops.length&&r.stops[i]<=d+.05)i++
  return i
}
