// B1512: the double-ended island ferries of Praamipraam AS, built of simple solids and joined into one mesh: a hull with
// an open car deck, the passenger house along the right side, the bridge across the middle and a ramp at each end.
// Model space: y=0 is the sea, the island end points to -z (u = -z), the right side is +x (v = x). Made-up livery.
// B1827: the hull is made in Blender now (tools/blender/ships.py praam(), which has the same layout()); the solids of hull() are
// what is drawn when that file cannot be had.
import {T,box,cyl,sign} from './art.js'
import {joining,paint} from './weld.js'
import {finish} from './build-steps.js'
import {sizes,layout} from './ferry-rules.js'
import {has,put,lights} from './vessel-model.js'

const white=0xf2f3ef,pane=0x24323f,steel=0x8d949c,rust=0x8a2d27,asphalt=0x51565c,yellow=0xf2c230,dark=0x1c2430
// One livery per line: hull, band, funnel.
export const liveries=[
  {hull:0x1d3a6e,band:yellow,funnel:yellow},
  {hull:0x1f6b4f,band:white,funnel:0xf07f2e},
  {hull:0x7a1f2b,band:0xf3e6c4,funnel:0xf3e6c4},
  {hull:0x24345c,band:0xf07f2e,funnel:0xf07f2e}
]
// The hull seen from above, [v, u]: straight sides and both ends drawn in to the ramp.
export function outline(L,B,taper,grow=0){
  const b=B/2+grow,e=L/2+grow,n=B*.29+grow
  return [[b,-e+taper],[b,e-taper],[n,e],[-n,e],[-b,e-taper],[-b,-e+taper],[-n,-e],[n,-e]]
}
function prism(g,c,pts,y0,y1){
  const shape=new T.Shape(pts.map(([v,u])=>new T.Vector2(v,u)))
  const geo=new T.ExtrudeGeometry(shape,{depth:y1-y0,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y0,0)
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c}));g.add(m);return m
}
// A row of windows along u on one side (x) of a level.
function windows(g,lit,x,y,from,to,step,w=1.6,h=1.1){
  for(let z=from;z<=to+.01;z+=step){box(g,pane,x,y,z,.1,h,w);if((Math.round(z*3+y*7)%4+4)%4)box(lit,0xffffff,x+Math.sign(x)*.04,y,z,.1,h*.8,w*.85)}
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
    put(g,name,{hull:k.hull,band:k.band,funnel:k.funnel,roof:k.hull,asphalt,rust,pane,yellow});lights(lit,name,{out:.04})
    yield;const out={skin:yield* meshes(g),lit:yield* meshes(lit)};made.set(key,out);return out
  }
  // Antifouling under the water, the hull up to the deck, a band of the line's colour and the grey car deck.
  prism(g,rust,outline(L,B,o.taper,.04),-2.6,.35)
  prism(g,k.hull,outline(L,B,o.taper),.35,D)
  prism(g,k.band,outline(L,B,o.taper,.05),D-1.05,D-.55)
  box(g,asphalt,0,D+.04,0,B-1.1,.08,L-1.2)
  // Lanes painted on the deck, left of the house.
  for(let x=-b+3.2;x<o.house.v0-1;x+=3.2)box(g,yellow,x,D+.09,0,.14,.02,L*.8)
  // Bulwarks along the sides and the drawn-in ends, open across the ramp.
  for(const s of [-1,1]){
    box(g,k.hull,s*(b-.25),D+.55,0,.5,1.1,L-2*o.taper)
    box(g,white,s*(b-.25),D+1.14,0,.56,.1,L-2*o.taper)
    for(const end of [-1,1]){
      const x0=s*(b-.25),z0=end*(e-o.taper),x1=s*(o.open/2+.25),z1=end*(e-.3),l=Math.hypot(x1-x0,z1-z0),m=box(g,k.hull,(x0+x1)/2,D+.55,(z0+z1)/2,.5,1.1,l)
      m.rotation.y=Math.atan2(x1-x0,z1-z0)
    }
  }
  // The passenger house on the right, two storeys with windows on both sides, and its roof with liferafts.
  const h=o.house,hx=(h.v0+h.v1)/2,hw=h.v1-h.v0,z0=-h.u1,z1=-h.u0,hz=(z0+z1)/2,hl=z1-z0
  box(g,white,hx,D+h.h/2,hz,hw,h.h,hl)
  box(g,k.hull,hx,D+h.h+.15,hz,hw+.3,.3,hl+.3)
  for(const x of [h.v0-.06,h.v1+.06])for(const y of [D+1.6,D+h.h-1.3])windows(g,lit,x,y,z0+2,z1-2,2.4)
  for(const z of [z0-.06,z1+.06])box(g,pane,hx,D+h.h-1.3,z,hw*.7,1.1,.1)
  for(let z=z0+3;z<z1-2;z+=4.5)cyl(g,white,h.v1-1,D+h.h+.75,z,.9,1.2,.9)
  // Two funnels in the line's colour with black tops.
  for(const s of [-1,1]){cyl(g,k.funnel,hx-.4,D+h.h+1.6,hz+s*hl*.3,1.3,2.6,1.3);cyl(g,dark,hx-.4,D+h.h+3,hz+s*hl*.3,1.35,.4,1.35)}
  // The bridge right across the ship, windows to both ends, on the house and one column on the left.
  const r=o.bridge,by=(r.base+r.top)/2+D,bh=r.top-r.base
  box(g,white,0,by,0,B+1.2,bh,r.u1-r.u0)
  for(const s of [-1,1]){box(g,pane,0,by+.3,s*((r.u1-r.u0)/2+.05),B,1.2,.1);box(lit,0xffffff,0,by+.3,s*((r.u1-r.u0)/2+.1),B*.6,.9,.1)}
  box(g,k.hull,0,D+r.top+.12,0,B+1.4,.24,r.u1-r.u0+.4)
  box(g,white,o.column.v,D+r.base/2,0,o.column.w,r.base,o.column.w*2)
  cyl(g,steel,0,D+r.top+2.4,0,.3,4.6,.3);box(g,steel,0,D+r.top+3.6,0,3,.16,.16);box(g,dark,0,D+r.top+4.8,0,.4,.4,.4)
  // Bollards and lamps at the ends.
  for(const end of [-1,1])for(const s of [-1,1])cyl(g,dark,s*(o.open/2+1.4),D+.4,end*(e-o.taper+1.5),.5,.8,.5)
  yield;const out={skin:yield* meshes(g),lit:yield* meshes(lit)}
  made.set(key,out);return out
}
// The ramp of one end, hinged at the deck's edge: a steel plate as long as the ramp, reaching out along +z.
export function plate(size){
  const g=new T.Group(),o=layout(size)
  box(g,steel,0,-.15,o.ramp/2,o.open,.3,o.ramp)
  for(let z=.8;z<o.ramp;z+=.9)box(g,0x6d747b,0,.02,z,o.open-.4,.05,.12)
  for(const s of [-1,1])box(g,yellow,s*(o.open/2-.15),.15,o.ramp/2,.3,.3,o.ramp)
  return g
}
// The names: PRAAMIPRAAM on both sides of the hull, the ferry's name on the house and over each ramp.
export function names(g,s,company,look){
  const k=liveries[look],{length:L,beam:B,deck:D}=sizes[s.size],o=layout(s.size),hex=c=>'#'+c.toString(16).padStart(6,'0')
  const pale=c=>(c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11>150
  for(const x of [-1,1]){
    const m=sign(g,company,x*(B/2+.06),D-1.9,0,Math.min(L*.5,30),Math.min(2.4,L*.045),hex(k.hull),pale(k.hull)?'#1d2f55':'#ffffff');m.rotation.y=x*Math.PI/2
  }
  const h=o.house,top=D+h.h-1.3
  const m=sign(g,s.name,h.v1+.12,top+1.15,0,Math.min(18,(h.u1-h.u0)*.9),.9,'#ffffff','#1d2f55');m.rotation.y=Math.PI/2
  for(const end of [-1,1]){const q=sign(g,s.name,0,D+o.bridge.top-.45,end*((o.bridge.u1-o.bridge.u0)/2+.16),B*.5,.8,hex(k.hull),'#ffffff');if(end<0)q.rotation.y=Math.PI}
}
