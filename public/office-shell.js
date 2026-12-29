// B947: the outside of Toompuiestee 35 after photos of the real house: a long curved glass body with
// a round head, green bands between the storeys, white fins, a set-back top storey with a terrace and
// steel columns over open parking. Office frame of city.js: u to the street, v along it.
import {T,group,box,cyl,sign} from './art.js'
import {level,pitch,under,outline,crown} from './office-rules.js'
import {late} from './build-steps.js'
import {core,well} from './office-core-rules.js' // B1968

const green=[0x9cf0c4,0x8fe6bb,0xaaf6d0],pane=[0x1f6a70,0x2a8086,0x1a545e,0x3a9a9a,0x267379,0x1c5c66],blind=[0xb4efdf,0xdcfff4,0x6cc4b8]
// The same look for everyone: a small hash of the bay and the storey.
const pick=(i,k)=>{let h=Math.imul(i+1,0x9E3779B1)^Math.imul(k+7,0x85EBCA77);h=Math.imul(h^h>>>15,0x2C1B3C6D);return (h^h>>>12)>>>0}
const tint=new T.Color()
// Quads with flat colours collected into one mesh.
function skin(){
  const at=[],colors=[]
  return {
    quad(a,b,c,d,color){
      tint.set(color)
      for(const p of [a,b,c,a,c,d]){at.push(...p);colors.push(tint.r,tint.g,tint.b)}
    },
    mesh(g,material){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
      const m=new T.Mesh(geo,material);m.castShadow=m.receiveShadow=true;m.userData.own=m.userData.tileGeometry=true;g.add(m);return m
    }
  }
}
// A flat slab of the given outline at height y.
// B1968: hole [u0,u1,v0,v1]: where the lift and the stairs go through.
function slab(g,line,y,color,[u0,u1,v0,v1]){
  const shape=new T.Shape(line.map(([u,v])=>new T.Vector2(u,-v)))
  shape.holes.push(new T.Path([[u0,v0],[u0,v1],[u1,v1],[u1,v0]].map(([u,v])=>new T.Vector2(u,-v))))
  const geo=new T.ShapeGeometry(shape)
  geo.rotateX(-Math.PI/2)
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.9}))
  m.position.y=y;m.receiveShadow=true;m.userData.own=m.userData.tileGeometry=true;g.add(m)
}
// The office storey stays see-through along the straight front, where office-art.js has its pane.
export const open=(a,b,y)=>y===level&&Math.min(a[0],b[0])>6.9&&Math.abs(a[1])<18.2&&Math.abs(b[1])<18.2

export function* shell(g,{top,floors}){
  const solid=skin(),glass=skin(),last=floors.at(-1)
  const edge=function*(line,list,from,to,a,i){ // B1982: a storey at a time: the ten of one long side in one go held a console for 72 ms
    const b=line[(i+1)%line.length],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len<.05)return
    const nu=(b[1]-a[1])/len,nv=(a[0]-b[0])/len // outward: the outline runs with the house on its left
    const face=(s,y,h,color,out=0)=>s.quad([a[0]+nu*out,y,a[1]+nv*out],[b[0]+nu*out,y,b[1]+nv*out],[b[0]+nu*out,y+h,b[1]+nv*out],[a[0]+nu*out,y+h,a[1]+nv*out],color)
    for(const y of list){
      if(late())yield
      const n=pick(i,Math.round(y*10))
      face(solid,y-.45,1.15,green[n%3])
      if(!open(a,b,y))face(glass,y+.7,pitch-1.15,n%11===0?blind[(n>>>4)%3]:pane[(n>>>4)%6])
    }
    face(solid,to-.45,.45,green[0])
    // A fin on every bay, front and both sides.
    const du=(b[0]-a[0])/len*.045,dv=(b[1]-a[1])/len*.05,o=.24,q=(side,out,y)=>[a[0]+du*side+nu*out,y,a[1]+dv*side+nv*out]
    for(const [s1,o1,s2,o2] of [[-1,o,1,o],[-1,0,-1,o],[1,o,1,0]])solid.quad(q(s1,o1,from),q(s2,o2,from),q(s2,o2,to),q(s1,o1,to),0xffffff)
  }
  const wall=function*(line,list,from,to){for(const [i,a] of line.entries()){if(late())yield;yield* edge(line,list,from,to,a,i)}}
  const upper=crown()
  yield* wall(outline(),floors.slice(0,-1),under,last)
  yield* wall(upper,[last],last,top)
  // The light rim that runs around the roof edge.
  upper.forEach((a,i)=>{
    const b=upper[(i+1)%upper.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.05)return
    const nu=(b[1]-a[1])/len,nv=(a[0]-b[0])/len,p=(q,out)=>[q[0]+nu*out,top-.08,q[1]+nv*out]
    solid.quad(p(a,.1),p(b,.1),p(b,.75),p(a,.75),0xf4f7f5)
  })
  yield
  solid.mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.4}))
  if(late())yield
  glass.mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.16,metalness:.12}))
  const both=[core.u0,core.u1,core.v0,core.v1],lift=[core.u0,core.u1,core.v0,well.v0]
  yield;slab(g,outline(),under,0x6b7275,both);if(late())yield;slab(g,outline(),last+.02,0xb9b4a8,lift);if(late())yield;slab(g,upper,top-.06,0x8d9496,lift);yield
  // Terrace railing along the set-back front.
  for(const y of [.55,1.05])box(g,0xd5dbd9,6.8,last+y,-1.5,.06,.06,33)
  for(let v=-18;v<=15;v+=3)box(g,0xd5dbd9,6.8,last+.55,v,.07,1.1,.07)
  // Plant rooms and vents on the roof.
  box(g,0x9aa3a6,-3,top+.35,9.5,5,1.7,9);for(const v of [-14,-24,-19])cyl(g,0xa9b1b3,-3.5,top+.2,v,1.1,1.6,1.1)
}
// Steel columns and the granite wall of the parking level. wall(u,v,w,d,h,color) adds a collider.
export const columns=[[5.4,21.2],[2.6,31.6],[-2,33.1],[-7.2,32],[-11.2,28.8],[-13,24],[-12.8,17],[2.3,-33],[4.7,-25.5],[-1.6,-40.5],[-5.2,-47]]
export function* parking(g,wall){
  for(const [u,v] of columns){wall(u,v,.5,.5,under,0x7d6a52);cyl(g,0x9a8468,u,under/2,v,.78,under,.78)}
  wall(-5.2,-31,4.6,25,under,0x8b8d8c);wall(-8.2,23,.5,9.6,under,0x8b8d8c)
  for(let v=-42;v<-20;v+=4.4)box(g,0x5d6467,-2.86,1.5,v,.06,1.9,2.6)
  // B1758: the car park is under the round end, where the way in from the street is (office-rules.js carPark, stripes;
  // car-parks.js lays them): its sign is on the column by the way in.
  if(late())yield
  sign(g,'P',2.6,2.7,32.02,.9,.9,'#1767b1')
}
// The company name on the green band, like the lettering on the real house, and again to the railway.
export function* lettering(g){ // B1732: the pause is between the two
  const front=group(g,7.5,level+pitch+.1,-6.5,Math.PI/2);sign(front,'INDUSTRY62',0,0,0,11,1.1,'#0f3d40','#f4fbf7')
  yield
  const a=outline().reduce((p,q)=>Math.abs(q[1]+3)<Math.abs(p[1]+3)&&q[0]<0?q:p,[-9,99])
  const back=group(g,a[0]-.5,level+pitch+.1,-3,-Math.PI/2);sign(back,'INDUSTRY62',0,0,0,11,1.1,'#0f3d40','#f4fbf7')
}
