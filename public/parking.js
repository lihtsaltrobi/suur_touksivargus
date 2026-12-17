import {cycles} from './cycle-rules.js'
// Where the shared scooters may stand along the streets of a tile.

function near(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b
    const f=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,(x-a-dx*f)**2+(z-b-dz*f)**2)
  }
  return Math.sqrt(best)
}

// A circle through the points of one way, by least squares.
function circle(line){
  const n=line.length,mx=line.reduce((s,p)=>s+p[0],0)/n,mz=line.reduce((s,p)=>s+p[1],0)/n
  let suu=0,svv=0,suv=0,suuu=0,svvv=0,suvv=0,svuu=0
  for(const [x,z] of line){
    const u=x-mx,v=z-mz
    suu+=u*u;svv+=v*v;suv+=u*v;suuu+=u*u*u;svvv+=v*v*v;suvv+=u*v*v;svuu+=v*u*u
  }
  const det=suu*svv-suv*suv
  if(Math.abs(det)<1e-9)return null
  const b1=(suuu+suvv)/2,b2=(svvv+svuu)/2
  const uc=(b1*svv-b2*suv)/det,vc=(suu*b2-suv*b1)/det
  const x=mx+uc,z=mz+vc
  return {x,z,r:line.reduce((s,p)=>s+Math.hypot(p[0]-x,p[1]-z),0)/n}
}

// Roundabouts and turning loops: a closed way, or arcs of several ways that
// share one centre and together go most of the way round it. OpenStreetMap
// often splits a roundabout into pieces between the streets that join it.
export function rings(ways){
  const arcs=[]
  for(const {line,width} of ways){
    if(width<4||line.length<3)continue
    const c=circle(line)
    if(!c||c.r<4||c.r>45||line.some(([x,z])=>Math.abs(Math.hypot(x-c.x,z-c.z)-c.r)>Math.max(1.2,c.r*.15)))continue
    arcs.push({...c,width,line})
  }
  const found=[]
  for(const arc of arcs){
    const group=arcs.filter(o=>Math.hypot(o.x-arc.x,o.z-arc.z)<Math.max(3,arc.r*.25)&&Math.abs(o.r-arc.r)<arc.r*.25)
    const x=group.reduce((s,o)=>s+o.x,0)/group.length,z=group.reduce((s,o)=>s+o.z,0)/group.length
    if(found.some(f=>Math.hypot(f.x-x,f.z-z)<f.r*.5))continue
    // Mark which parts of the circle the arcs run along, in 5° bins.
    const bins=new Uint8Array(72)
    for(const o of group)for(let i=1;i<o.line.length;i++){
      const a=Math.atan2(o.line[i-1][1]-z,o.line[i-1][0]-x),b=Math.atan2(o.line[i][1]-z,o.line[i][0]-x)
      let turn=b-a
      while(turn>Math.PI)turn-=2*Math.PI
      while(turn<-Math.PI)turn+=2*Math.PI
      for(let k=0;k<=24;k++)bins[((Math.floor((a+turn*k/24)/(Math.PI/36))%72)+72)%72]=1
    }
    if(bins.reduce((s,v)=>s+v,0)<60)continue
    const r=group.reduce((s,o)=>s+o.r,0)/group.length
    found.push({x,z,r,width:Math.max(...group.map(o=>o.width))})
  }
  return found
}

// A parked scooter stands on the outer pavement of an ordinary street: never
// on a roundabout or its island, never on a carriageway, never on a strip of
// pavement squeezed between two roads, and never crowding another scooter.
// (x,z) is the spot and (nx,nz) points away from the street it belongs to.
export function parkable(x,z,nx,nz,{ways,loops,rides}){
  if(rides.some(v=>(v.type==='Bolt'||cycles.includes(v.type))&&Math.hypot(v.x-x,v.z-z)<20))return false
  if(loops.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+o.width/2+4))return false
  const close=ways.filter(w=>{
    const [a,b,c,d]=bounds(w.line)
    return x>a-25&&x<c+25&&z>b-25&&z<d+25
  })
  if(close.some(w=>near(w.line,x,z)<w.width/2+1.2))return false
  for(let d=2;d<=14;d+=2){
    const u=x+nx*d,v=z+nz*d
    if(close.some(w=>w.width>=4&&near(w.line,u,v)<w.width/2))return false
  }
  return true
}
const boxes=new WeakMap()
function bounds(line){
  if(!boxes.has(line)){
    const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
    boxes.set(line,[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)])
  }
  return boxes.get(line)
}
