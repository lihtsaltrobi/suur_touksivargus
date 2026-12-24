// B1801: Vargamäe drawn: each tile puts what stands on it into one mesh of the shared painted material (old-farm-kit.js makes the shapes,
// vargamae-place.js says where), a draw call a tile and one for its birches; the walls that stop one are the tile's solids. Water, the panels of
// the fence that move and the people are vargamae.js's, as each player's own Vargamäe differs in them.
import {T,box,group,sign,lit,painted} from './art.js'
import {floors} from './clearings.js'
import {solid} from './shapes.js'
import {grove} from './grove.js'
import {post} from './props-rules.js'
import {now} from './season.js'
import {addHerd} from './herds.js'
import {ROOM} from './lit-rules.js'
import * as K from './old-farm-kit.js'
import * as V from './vargamae-place.js'

// A sheet of the kit as a mesh; about its own middle, so that what is out of sight is not drawn.
export function sheetMesh(s,parent,name=''){
  const at=new Float32Array(s.at),n=at.length/3,normal=new Float32Array(at.length),mid=[0,1,2].map(k=>{let a=Infinity,b=-Infinity;for(let i=k;i<at.length;i+=3){a=Math.min(a,s.at[i]);b=Math.max(b,s.at[i])}return (a+b)/2})
  for(let i=0;i<at.length;i++)at[i]=s.at[i]-mid[i%3]
  for(let i=0;i<at.length;i+=9){
    const ax=at[i+3]-at[i],ay=at[i+4]-at[i+1],az=at[i+5]-at[i+2],bx=at[i+6]-at[i],by=at[i+7]-at[i+1],bz=at[i+8]-at[i+2]
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=Math.hypot(x,y,z)||1
    for(let k=0;k<9;k+=3){normal[i+k]=x/l;normal[i+k+1]=y/l;normal[i+k+2]=z/l}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));geo.setAttribute('color',new T.BufferAttribute(new Float32Array(s.colours),3))
  const mesh=new T.Mesh(geo,painted);mesh.position.set(...mid);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.tileGeometry=true;mesh.name=name;mesh.userData.corners=n
  parent.add(mesh);return mesh
}
for(const h of V.herds)addHerd(h)
export const built=new Map() // tile key -> triangles, for the checks

floors.push(t=>{
  if(!V.near(t))return
  t.keep.push(...V.clear.filter(([x,z,r])=>Math.abs(x-t.x)<150+r&&Math.abs(z-t.z)<150+r))
  const s=new K.Sheet(),ground=(x,z)=>t.height(x,z),own=(x,z)=>V.owns(t,x,z),snow=now.season==='winter'
  const add=(x,z,w,d,top,a=0)=>t.solids.push(solid(x,z,w,d,top,a))
  for(const h of V.houses){
    if(!own(h.x,h.z))continue
    const c=Math.cos(h.a),q=Math.sin(h.a),y=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([e,f])=>ground(h.x+e*h.l/2*c+f*h.d/2*q,h.z-e*h.l/2*q+f*h.d/2*c)),up=Math.max(...y)+.14
    K.house(s.frame(h.x,up,h.z,h.a),h,up-Math.min(...y)+.3,snow)
    add(h.x,h.z,h.l+.2,h.d+.2,up+h.h+h.rise*.5,h.a)
    // The windows of who lives here glow in the evening.
    if(h.open.some(o=>o[2]==='window')){
      const g=group(t.g,h.x,up,h.z,h.a)
      for(const [side,d,kind] of h.open)if(kind==='window'){const [a,b]=K.corners(h.l,h.d)[side],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,z=(b[1]-a[1])/l;for(const e of [-.17,.17])for(const f of [-.17,.17])lit(g,0x2d3b44,ROOM,a[0]+x*(d+e)-z*.17,1.15+f,a[1]+z*(d+e)+x*.17,.29,.29,.02).rotation.y=Math.atan2(-z,x)}
    }
  }
  // Lines are cut where they pass from tile to tile.
  const cut=(line,step,draw)=>{const p=[];for(const q of K.along(line,step))p.push([q.x,q.z]);p.push(line.at(-1));for(let i=1;i<p.length;i++)if(own((p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2))draw([p[i-1],p[i]])}
  const runs=(line,step,draw)=>{let run=null;cut(line,step,([a,b])=>{if(run&&run.at(-1)[0]===a[0]&&run.at(-1)[1]===a[1])run.push(b);else{if(run)draw(run);run=[a,b]}});if(run)draw(run)}
  const stop=(line,high,thick)=>cut(line,4,([a,b])=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(l>.3)add(x,z,l,thick,ground(x,z)+high,Math.atan2(a[1]-b[1],b[0]-a[0]))})
  runs(V.ditch,2,l=>K.ditch(s,l,ground,snow))
  for(const [a,b] of V.fences){const line=V.stretch(V.ditch,a,b,V.panels.home);runs(line,3.1,l=>K.poleFence(s,l,ground));stop(line,1.1,.2)}
  for(const line of V.poleFences){runs(line,3.1,l=>K.poleFence(s,l,ground));stop(line,1.1,.2)}
  for(const line of V.stoneWalls){runs(line,4,l=>K.stoneFence(s,l,ground));stop(line,.85,.7)}
  const low=ground(V.flood.low.x,V.flood.low.z)+V.flood.deep+.22
  if(own(V.sluice.x,V.sluice.z)){
    for(const l of [V.bank,V.bank2])K.bank(s,l,()=>low,ground,snow)
    // The posts of the sluice, the boards between them come and go.
    const q=V.sluice,a=Math.atan2(-q.dz,q.dx),y=ground(q.x,q.z);s.frame(q.x,y,q.z,a);for(const e of [-1,1]){s.box(K.colours.oldLog,0,.45,e*1.05,.24,1.7,.24);s.box(K.colours.field,.1,.2,e*1.7,.9,.9,1,0,0,.8,.3)}s.box(K.colours.oldLog,0,1.28,0,.2,.18,2.6)
  }
  {const q=V.at(V.ditch,(V.gap[0]+V.gap[1])/2);if(own(q.x,q.z)){s.frame(q.x,ground(q.x,q.z)+.44,q.z,Math.atan2(-q.dz,q.dx));for(const e of [-.17,.17])s.box(K.colours.board,e,0,0,.3,.07,4.6,.03*e,0,1+e)}}
  if(own(V.potatoes[0]+10,V.potatoes[1]+10))K.field(s,V.potatoes,ground,'potato',snow)
  if(own(V.rye[0]+10,V.rye[1]+10))K.field(s,V.rye,ground,'rye',snow)
  const each=(list,draw)=>{for(const q of list){const x=q.x??q[0],z=q.z??q[1];if(own(x,z)){s.frame(x,ground(x,z),z,q.a||0);draw(q,x,z)}}}
  each(V.wells,(q,x,z)=>{K.well(s);add(x,z,1.4,1.4,ground(x,z)+.95,q.a)})
  each(V.carts,(q,x,z)=>{K.cart(s);add(x,z,2.9,1.5,ground(x,z)+1.1,q.a)});each(V.woods,(q,x,z)=>{K.wood(s,q.l);add(x,z,q.l,1,ground(x,z)+1.3,q.a)})
  each(V.troughs,()=>K.trough(s));each(V.ploughs,()=>K.plough(s));each([V.seat],()=>K.bench(s))
  each(V.stacks,(q,x,z)=>{K.stack(s,q[2]);add(x,z,2.2,2.2,ground(x,z)+q[2]*.8)})
  each(V.piles,(q,x,z)=>K.stonePile(s,x,z,ground))
  for(const l of V.paths)runs(l,1.6,l=>K.path(s,l,ground,.7,snow))
  runs(V.walk,2.1,l=>K.boardwalk(s,l,ground))
  for(const [x,z,r] of V.pools)if(own(x,z)){
    // A bog pool lies in the lowest ground it covers: a dark flat with moss round it.
    let y=-Infinity;for(let i=0;i<8;i++)y=Math.max(y,ground(x+Math.cos(i*.785)*r,z+Math.sin(i*.785)*r));s.frame(x,y+.05,z)
    const e=Array.from({length:14},(_,i)=>{const a=i*Math.PI/7,q=r*(.8+.3*s.r());return [Math.cos(a)*q,0,Math.sin(a)*q]})
    for(let i=0;i<14;i++){const p=e[i],o=e[(i+1)%14],m=v=>[v[0]*1.18,-.5,v[2]*1.18],c=snow?K.colours.snow:s.r()<.4?0x4c4a2c:0x4d5e2c;s.tri([0,0,0],o,p,snow?0xc9dbe4:0x1b2a2e);const lip=v=>[v[0]*1.05,.09,v[2]*1.05];s.quad(p,o,lip(o),lip(p),c);s.quad(lip(p),lip(o),m(o),m(p),c)}
  }
  if(s.at.length)built.set(t.x+','+t.z,s.triangles),sheetMesh(s,t.g,'Vargamäe')
  const trees=V.birches.filter(([x,z])=>own(x,z)).map(([x,z,k])=>[x,z,'birch',k])
  if(trees.length)grove(t.g,trees,ground,(x,z,top)=>t.props?.push(post(x,z,.3,top)))
  for(const q of V.signs)if(own(q.x,q.z)){
    const g=group(t.g,q.x,ground(q.x,q.z),q.z,q.a),w=q.text.length*.2+.5
    for(const e of [-1,1])box(g,0x6b6e70,e*w*.36,1.15,-.04,.07,2.3,.07)
    box(g,0x6e4426,0,2,0,w,.56,.05);sign(g,q.text,0,2,.035,w-.1,.46,'#6e4426','#ffffff')
  }
})
