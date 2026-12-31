// B2343: the hall of the car salon as it is built: the same walls, glass, turntable and stages for the room one walks about in (room.js) and for
// the house in the street (salon-street.js), so that one sees through the glass what is inside. Its own frame: the door at +z.
import {T,box,cyl,sign,group} from '../../art.js'
import {glossy} from '../../furniture-model.js'
import {X,Z,H,table,stages} from './room-rules.js'

export const dark=0x22262e,frameColour=0x2b2f38,mustard=0xf2b632,wall=0xe9e4d8
export const R=Math.PI/2
export const front=[[-14,-1.6],[1.6,14]],top=5.3,sill=.35
// Lamps as one mesh of bright boxes: [colour, x, y, z, w, h, d, turn].
export function lamps(g,list){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),list.length),q=new T.Matrix4(),s=new T.Matrix4(),c=new T.Color()
  list.forEach(([k,x,y,z,w,h,d,a=0],i)=>{m.setMatrixAt(i,q.makeRotationY(a).setPosition(x,y,z).multiply(s.makeScale(w,h,d)));m.setColorAt(i,c.setHex(k))})
  m.userData.own=true;g.add(m);return m
}
export function panes(g,list,color=0xcfe8ea,opacity=.14){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}),list.length),q=new T.Matrix4()
  list.forEach(([x,y,z,w,h,d],i)=>m.setMatrixAt(i,q.makeScale(w,h,d).setPosition(x,y,z)))
  m.userData.own=true;g.add(m);return m
}
// The house: floor, ceiling, walls with the glass front. Returns {lamp, glass}: what lamps() and panes() take. far: as it is seen from the street:
// without what only the room needs.
export function shell(g){
  const lamp=[],glass=[],flat=(c,...a)=>box(g,c,...a)
  glossy(flat(0xcfc9bc,0,-.1,0,X*2+.4,.2,Z*2+.4),'tile');flat(0x4a5058,0,H+.1,0,X*2+.6,.2,Z*2+.6)
  flat(wall,0,H/2,-Z-.15,X*2+.6,H,.3);for(const d of [-1,1])flat(wall,d*(X+.15),H/2,0,.3,H,Z*2)
  const cuts=[...front,[-1.1,1.1]].sort((a,b)=>a[0]-b[0]);let at=-X-.3
  for(const [a,b] of cuts){if(a>at)flat(wall,(a+at)/2,H/2,Z+.15,a-at,H,.3);at=b}
  flat(wall,(at+X+.3)/2,H/2,Z+.15,X+.3-at,H,.3)
  for(const [a,b] of front){
    const m=(a+b)/2,n=Math.round((b-a)/2.5)
    flat(wall,m,sill/2,Z+.15,b-a,sill,.3);flat(wall,m,(top+H)/2,Z+.15,b-a,H-top,.3);glass.push([m,(sill+top)/2,Z+.12,b-a,top-sill,.02])
    for(let i=0;i<=n;i++)flat(frameColour,a+(b-a)*i/n,(sill+top)/2,Z+.12,.1,top-sill,.14)
    for(const y of [sill,top])flat(frameColour,m,y,Z+.12,b-a,.1,.16)
  }
  flat(wall,0,(2.9+H)/2,Z+.15,2.4,H-2.9,.3)
  // The back wall: mustard between two dark strips, for the name and the price of the car before it.
  flat(mustard,0,H/2,-Z+.06,13,H,.1);for(const d of [-1,1])flat(dark,d*6.55,H/2,-Z+.1,.1,H,.14)
  // The turntable's base with a ring of light, and a ring of lamps over it.
  cyl(g,0x3a3f47,table.x,.12,table.z,table.r*2+.5,.24,table.r*2+.5)
  for(let i=0;i<40;i++){const a=i/40*Math.PI*2;lamp.push([0xffe2ae,table.x+Math.sin(a)*(table.r+.28),.2,table.z+Math.cos(a)*(table.r+.28),.52,.07,.05,a])}
  for(let i=0;i<30;i++){const a=i/30*Math.PI*2;lamp.push([0xfff6e4,table.x+Math.sin(a)*3,5.5,table.z+Math.cos(a)*3,.66,.08,.18,a])}
  for(const {x,z,a} of stages){
    const o=group(g,x,0,z,a);glossy(box(o,0x3a3f47,0,.09,0,3.2,.18,6),'tile')
    for(const d of [-1,1])lamp.push([0xffe2ae,x+Math.cos(a)*d*1.62,.12,z-Math.sin(a)*d*1.62,.04,.06,5.8,a])
  }
  // Beams under the dark ceiling, strips of light between them.
  for(let z=-9;z<=9;z+=4.5){flat(0x3a3f47,0,H-.18,z,X*2,.36,.3);for(const x of [-11,-5.5,5.5,11])lamp.push([0xfff6e4,x,H-.3,z+2.2,2.6,.06,.22])}
  return {lamp,glass}
}
export const title=g=>sign(g,'NELI RATAST',0,5.3,-Z+.16,7.6,1,'#00000000','#22262e',false,{own:true})
