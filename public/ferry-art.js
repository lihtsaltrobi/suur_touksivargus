// B1512: the double-ended island ferries of Praamipraam AS. B2320: high coloured hulls drawn in to the ramps, a white house over the car
// deck and the bridge on top in the middle, as the real ones have them, in liveries, patterns and names of our own.
// Model space: y=0 is the sea, the island end points to -z (u = -z), the right side is +x (v = x).
// B1827: made in Blender (tools/blender/ships.py praam() and visor(), which follow layout() of ferry-rules.js); the solids of hull() are
// what is drawn when that file cannot be had.
import {T,box,cyl} from './art.js'
import {joining,paint} from './weld.js'
import {finish} from './build-steps.js'
import {sizes,layout} from './ferry-rules.js'
import {has,put,lights} from './vessel-model.js'

const white=0xf2f3ef,pane=0x24323f,steel=0x8d949c,rust=0x8a2d27,asphalt=0x51565c,yellow=0xf2c230,dark=0x1c2430,inner=0xb9c0c4,grey=0x9aa3a6
// hull; band: the pattern on the white side; funnel; roof: of the bridge. The first four are the big ferries', the others the small ones'.
export const liveries=[
  {hull:0x1c62ad,band:0xf2c230,funnel:0x16305c,roof:0x16305c},
  {hull:0xdb5a1c,band:0x1d3a6e,funnel:0x1d3a6e,roof:0x1d3a6e},
  {hull:0x2f8f4e,band:0xc2402f,funnel:0x1d4a35,roof:0x1d4a35},
  {hull:0xb3203a,band:0x24508f,funnel:0x3c1a24,roof:0x3c1a24},
  {hull:0x2a62a8,band:0x2a62a8,funnel:0xf2c230,roof:0x24457c},
  {hull:0x1f7f78,band:0xe07a25,funnel:0xe07a25,roof:0x18534f},
  {hull:0x8c1c2c,band:0xc9342f,funnel:0xf2c230,roof:0x2c2230}
]
// The hull seen from above, [v, u]: straight sides and both ends drawn in to the ramp.
export function outline(L,B,taper,open,grow=0){
  const b=B/2+grow,e=L/2+grow,n=open/2+.5+grow
  return [[b,-e+taper],[b,e-taper],[n,e],[-n,e],[-b,e-taper],[-b,-e+taper],[-n,-e],[n,-e]]
}
function prism(g,c,pts,y0,y1){
  const shape=new T.Shape(pts.map(([v,u])=>new T.Vector2(v,u)))
  const geo=new T.ExtrudeGeometry(shape,{depth:y1-y0,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y0,0)
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c}));g.add(m);return m
}
// A row of windows along u on both sides of a level.
function windows(g,lit,x,y,to,step,w=1.6,h=1.1){
  for(const s of [-1,1])for(let z=-to;z<=to+.01;z+=step){box(g,pane,s*x,y,z,.1,h,w);if((Math.round(z*3+y*7)%4+4)%4)box(lit,0xffffff,s*(x+.04),y,z,.1,h*.8,w*.85)}
}
function meshes(g){
  const list=[];g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)list.push({m:o,matrix:o.matrixWorld})})
  return joining(list)
}
const made=new Map()
// The ship's body and its lit windows, one mesh each, shared by every ferry of that size and livery.
export const hull=(size,look)=>finish(shaping(size,look))
export function* shaping(size,look){ // B1982: in steps
  const name='praam'+size,key=size+look+has(name)
  if(made.has(key))return made.get(key)
  const g=new T.Group(),lit=new T.Group(),k=liveries[look],{length:L,beam:B,deck:D}=sizes[size],o=layout(size),e=L/2,b=B/2
  if(has(name)){
    put(g,name,{...k,asphalt,rust,pane,yellow,inner,grey});lights(lit,name,{out:.04})
    yield;const out={skin:yield* meshes(g),lit:yield* meshes(lit)};made.set(key,out);return out
  }
  prism(g,rust,outline(L,B,o.taper,o.open,.04),-2.6,.35)
  prism(g,k.hull,outline(L,B,o.taper,o.open),.35,D)
  box(g,asphalt,0,D+.04,0,B-1.1,.08,L-1.2)
  // Bulwarks along the sides and the drawn-in ends, open across the ramp.
  for(const s of [-1,1]){
    box(g,k.hull,s*(b-.2),D+o.wall/2,0,.4,o.wall,L-2*o.taper)
    for(const end of [-1,1]){
      const x0=s*(b-.25),z0=end*(e-o.taper),x1=s*(o.open/2+.25),z1=end*(e-.3),l=Math.hypot(x1-x0,z1-z0),m=box(g,k.hull,(x0+x1)/2,D+o.bow/2,(z0+z1)/2,.4,o.bow,l)
      m.rotation.y=Math.atan2(x1-x0,z1-z0)
    }
    // The casing that holds the house up.
    box(g,white,s*(o.casing.v0+o.casing.v1)/2,D+o.casing.h/2,0,o.casing.v1-o.casing.v0,o.casing.h,2*o.casing.u)
  }
  const r=o.roof,q=o.bridge,by=(q.base+q.top)/2+D,bh=q.top-q.base,W=b*.66
  box(g,white,0,D+(r.base+r.top)/2,0,B-.1,r.top-r.base,2*r.u-2)
  if(r.top-r.base>2)windows(g,lit,b,D+r.base+1.6,r.u-3,3.3,2.6,1.3)
  box(g,white,0,by,0,2*W,bh,2*q.u)
  windows(g,lit,W,by+.3,q.u-1.4,2.2,1.9)
  for(const s of [-1,1]){box(g,pane,0,by+.3,s*(q.u+.05),2*W-.6,1.1,.1);box(lit,0xffffff,0,by+.3,s*(q.u+.1),W,.8,.1)
    for(const z of [-1,1]){cyl(g,k.funnel,s*W*.7,D+r.top+1.6,z*(q.u+4),1.6,3.2,1.6);cyl(g,dark,s*W*.7,D+r.top+3.4,z*(q.u+4),1.65,.4,1.65)}}
  box(g,k.roof,0,D+q.top+.12,0,2*W+1.4,.24,2*q.u+1.4)
  box(g,k.band,0,D+r.base+.3,r.u-1,B*.8,.5,.1);box(g,k.band,0,D+r.base+.3,1-r.u,B*.8,.5,.1)
  cyl(g,steel,0,D+q.top+2.4,0,.3,4.6,.3)
  yield;const out={skin:yield* meshes(g),lit:yield* meshes(lit)}
  made.set(key,out);return out
}
// The ramp of one end, hinged at the deck's edge: a steel plate as long as the ramp, reaching out along +z.
export function plate(size){
  const g=new T.Group(),o=layout(size)
  box(g,steel,0,-.15,o.ramp/2,o.open-1.6,.3,o.ramp)
  for(let z=.8;z<o.ramp;z+=.9)box(g,0x6d747b,0,.02,z,o.open-2,.05,.12)
  for(const s of [-1,1])box(g,yellow,s*(o.open/2-.95),.08,o.ramp/2,.3,.22,o.ramp)
  return finish(meshes(g))
}
// The hood over one end, hinged at the top of the bulwark and closing the end below it, out along +z.
export function hood(size,look){
  const name='praam'+size+'visor',g=new T.Group(),k=liveries[look]
  if(!put(g,name,{...k,white:0xa9afb2})){const o=layout(size);box(g,k.hull,0,-o.bow*.4,.8,o.open+1.6,o.bow*.8,.5)}
  return finish(meshes(g))
}
export const visorAt=size=>({up:layout(size).bow+.05,back:size==='big'?.6:.5}) // its hinge: over the deck, and in from the deck's end
// The words on a ship, all on one mesh with a picture of its own: the company amidships, the ferry's name and its home port by each end.
const ports={VK:'VIRTSU',RH:'ROHUKÜLA',RS:'SVIBY',MK:'MUNALAID'}
export function letters(s,company){
  const {length:L,beam:B,deck:D}=sizes[s.size],o=layout(s.size),big=s.size==='big',k=liveries[s.look],c=document.createElement('canvas');c.width=1024;c.height=384
  const x=c.getContext('2d'),hex='#'+k.hull.toString(16).padStart(6,'0')
  x.fillStyle=hex;x.fillRect(0,0,1024,384);x.fillStyle='#ffffff';x.textBaseline='middle';x.textAlign='center'
  x.font='900 118px DM, Arial';x.fillText(s.name,512,66,990)
  x.font='700 78px DM, Arial';x.fillText(ports[s.id.slice(0,2)],512,190,990)
  x.font='900 104px DM, Arial';x.fillText(company.toUpperCase(),512,318,990)
  const pos=[],uv=[],idx=[]
  // One line of the picture (its top and bottom, 0…1 from above) on a plate w x h at x, y, z that looks along +x, -x (side) or an end (dir).
  const put=(v0,v1,px,py,pz,w,h,dx,dz)=>{const n=pos.length/3;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(px+dz*a*w/2,py+b*h/2,pz-dx*a*w/2);uv.push((a+1)/2,1-(b>0?v0:v1))}idx.push(n,n+1,n+2,n,n+2,n+3)}
  const w=big?12:7,z=big?26:13.6,y=big?D+1.2:D+.5
  for(const e of [-1,1]){
    put(.66,1,e*(B/2+.05),big?D-.75:D+.35,0,big?26:12,big?1.7:.75,e,0)
    for(const f of [-1,1]){put(.02,.33,e*(B/2+.05),y,f*(z+(big?8:0)),w,big?1.35:.75,e,0);if(big)put(.36,.64,e*(B/2+.05),y-1.25,f*(z+8),w*.75,.8,e,0)}
    // Over the mouth of the car deck.
    put(.02,.33,0,D+o.casing.h+(big?-.12:.42),e*(o.roof.u+(big?.1:.05)),big?13:8,big?1.1:.8,0,e)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.9}));m.userData.own=true;m.name='Laeva nimi';return m
}
export {paint}
