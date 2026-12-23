// B872: tyres that can be shot flat. Wheels are numbered front left, front
// right, rear left, rear right; a mask keeps one bit per flat tyre.
// Wheel centres in the model frame (facing -z, +x to the right), as art.js and
// buses.js draw them: half track, front and rear axle z, tyre diameter, and the
// body's roof height, which shields the tyres on the far side.
export const wheelSpots={
  Car:[.775,-1.29,1.29,.66,1.5],Sport:[.845,-1.34,1.34,.69,1.17],SUV:[.835,-1.43,1.43,.74,1.8],
  Coupe:[.735,-1.15,1.15,.66,1.36],Crossover:[.805,-1.38,1.38,.74,1.63],
  Estate:[.79,-1.39,1.39,.65,1.48],Wagon:[.775,-1.29,1.29,.64,1.48],Saloon:[.79,-1.36,1.36,.67,1.45],Van:[.88,-1.52,1.52,.76,2],
  Pemm:[.795,-1.42,1.42,.67,1.46],Laada:[.69,-1.21,1.21,.61,1.46],Aiksamm:[.64,-.93,.93,.52,1.52], // B1884
  Aukude:[.795,-1.42,1.42,.67,1.43],Toidujota:[.815,-1.36,1.36,.72,1.69],Tosla:[.795,-1.42,1.42,.67,1.45],
  Hiiluks:[.815,-1.48,1.48,.79,1.8],Fantoom:[.86,-1.65,1.65,.78,1.65],
  Hatch:[.765,-1.3,1.3,.636,1.48],Touring:[.765,-1.3,1.3,.636,1.48], // B1616: how the ride-hailing cars look; they ride as a Car
  Patrol:[.79,-1.35,1.35,.65,1.46],Mupo:[.79,-1.35,1.35,.65,1.46], // B1820: the police estate, which rides as a Car
  Bus:[1.06,-4.6,4.8,.96,3],
  Truck:[1.06,-2.95,2.35,.96,3.3],Rig:[1.06,-2,1.75,1,3.6],Timber:[1.06,-3.5,2.4,1,3.4],Dozer:[1.18,-1.3,1.3,.9,2.9],
  Tractor:[.83,-1.25,.95,1.2,2.8] // B1563: the big rear wheels set the size
}
export const validTyres=m=>Number.isInteger(m)&&m>=0&&m<16
export const flatCount=m=>[0,1,2,3].filter(i=>m>>i&1).length
const left=i=>!(i&1)
// Centre and radius of one wheel of a vehicle {type,x,y,z,a} in the world.
export function wheelAt(v,i){
  const [track,front,rear,size]=wheelSpots[v.type],lx=left(i)?-track:track,lz=i<2?front:rear
  const c=Math.cos(v.a),s=Math.sin(v.a)
  return {x:v.x+lx*c+lz*s,y:(v.y||0)+size/2,z:v.z-lx*s+lz*c,r:size/2}
}
// The first tyre a shot ray [x,y,z,X,Y,Z] passes through, with how far along
// the ray (0 to 1) it is, or null. A little slack makes up for the thin disc.
// A ray that crosses the body first is stopped there, so a shot over the near
// tyre does not flatten the far one.
export function wheelHit(v,ray,slack=.1){
  const spot=wheelSpots[v.type]
  if(!spot)return null
  const [x,y,z,X,Y,Z]=ray,dx=X-x,dy=Y-y,dz=Z-z,len=dx*dx+dy*dy+dz*dz
  if(!len)return null
  let best=null
  for(let i=0;i<4;i++){
    const w=wheelAt(v,i),t=Math.max(0,Math.min(1,((w.x-x)*dx+(w.y-y)*dy+(w.z-z)*dz)/len))
    if(Math.hypot(x+dx*t-w.x,y+dy*t-w.y,z+dz*t-w.z)<w.r+slack&&!(best?.t<=t))best={wheel:i,t}
  }
  return best&&!(body(v,ray)<best.t)?best:null
}
// Where along the ray (0 to 1) it first enters the body box between the
// wheels, from the sills to the roof, or Infinity.
export function body(v,[x,y,z,X,Y,Z]){
  const [track,front,rear,size,roof]=wheelSpots[v.type],c=Math.cos(v.a),s=Math.sin(v.a),base=v.y||0
  const local=(u,w)=>[(u-v.x)*c-(w-v.z)*s,(u-v.x)*s+(w-v.z)*c]
  const [ax,az]=local(x,z),[bx,bz]=local(X,Z)
  let t0=0,t1=1
  for(const [from,to,min,max] of [[ax,bx,-track+.15,track-.15],[az,bz,front-size/2,rear+size/2],[y-base,Y-base,.25,roof]]){
    const d=to-from
    if(Math.abs(d)<1e-9){if(from<min||from>max)return Infinity;continue}
    let a=(min-from)/d,b=(max-from)/d
    if(a>b)[a,b]=[b,a]
    t0=Math.max(t0,a);t1=Math.min(t1,b)
    if(t0>t1)return Infinity
  }
  return t0
}
// What the flat tyres do to a car: less top speed and power, more rolling drag,
// less grip on each flat corner, a steady pull towards the flat side (radians
// of steering, positive to the left like the steering input) and a wobble.
// Four flats leave a crawl on the rims.
export function tyreEffect(mask=0){
  const n=flatCount(mask&15)
  let pull=0
  for(let i=0;i<4;i++)if(mask>>i&1)pull+=(left(i)?1:-1)*(i<2?.022:.011)
  return {n,speed:[1,.8,.62,.45,.2][n],power:[1,.8,.62,.45,.25][n],drag:n*.03,
    grip:[0,1,2,3].map(i=>mask>>i&1?.55:1),pull,wobble:n*.01}
}
