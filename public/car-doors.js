// B2449: the doors of a car, cut out of its own baked body (car-pieces-rules.js): the leaf that swings is the car's own flank with its glass, mirror, handle,
// paint, dirt and dents, and where it was one sees in. A body whose doors open is another shape on the same mesh, as a bus's is (doorway.js): one
// draw as before, and two for each open door (the leaf, its clear pane). The cut is made once for a body in its paint and its dents, in steps
// (foresee), and shared. What lies on the flank (a taxi's checks, a wordmark) is parted by the same seams.
import {T,group} from './prims-art.js'
import {seaming,parting,furnished,part,names,sideOf,sitOf} from './car-pieces-rules.js'
import {begin,late,finish} from './build-steps.js'
import {split} from './pieces.js'
import {lampRow} from './car-shine.js'
import {clearGlass,ORDER} from './clear-glass.js'
import {sizeOf,knownSize,bentShape} from './dents.js'
import {bend} from './dent-rules.js'
import {cars} from './car-types.js'

export const SWING=1.15
// The ones without: open cabs and what is no car. They keep the plain panel (acts.js door()).
const plain=new Set(['Tractor','Dozer','Tank'])
const rows=new Map(cars.map(c=>[c.type,c])),lorry=new Set(['Van','PatrolVan','Truck','Rig','Timber','BinLorry'])
const two=type=>lorry.has(type)||rows.get(type)?.doors===2||rows.get(type)?.doors===3
export const hasDoors=type=>!plain.has(type)
const MOST=10 // cuts kept
const made=new Map(),jobs=new Map(),trims=new WeakMap()
const key=(geo,dents)=>geo.uuid+(dents?':'+dents.crush+(dents.burnt?'w':''):'')
const V=T.Float32BufferAttribute
const geometryOf=list=>{const g=new T.BufferGeometry();for(const [k,a,n] of list)g.setAttribute(k,a.isBufferAttribute?a:new V(a,n));return g}
function* bentOf(geo,dents){return dents?yield* bentShape(geo,dents.size,dents.crush,dents.burnt):geo}

// Everything about one body: whole: its geometry with the doors on and the inside in it, by parts: [from, to) of what is there only while a door is shut;
// leaves: what swings.
function* making(base,type,d,dents){
  const A=n=>base.attributes[n].array,own=base.userData.pieces||[],body={position:[],normal:[],color:[]},out={position:[],normal:[],color:[]},pieces=[]
  const add=function*(to,k,from,until){const a=A(k),l=to[k];for(let i=from*3;i<until*3;i++){if(i%9000===0&&late())yield;l.push(a[i])}}
  for(const k in body){
    let done=0;for(const q of own){yield* add(body,k,done,q.from);if(k==='position')pieces.push({...q,from:out.position.length/3});yield* add(out,k,q.from,q.from+q.count);done=q.from+q.count}
    yield* add(body,k,done,A(k).length/3)
  }
  const row=rows.get(type),seats=row?.seats.seats,q=yield* seaming(A('position'),A('color'),own,d,!two(type))
  const {rest,doors}=yield* parting(body.position,body.normal,body.color,q,d)
  const flat=type==='Van'||type==='PatrolVan'||lorry.has(type)
  const room=yield* furnished(rest,d,{x:seats?.[0]?.[0]??(flat?.5:.42),back:seats?.[1]?.[1]??(two(type)?null:.85),look:type.charCodeAt(0)%4,rear:Math.max(...(q.rear||q.front).r),skin:[body.position]})
  const put=function*(heap){const from=out.position.length/3;for(const [k,l] of [['position',heap.at],['normal',heap.normal],['color',heap.tint]])for(let i=0;i<l.length;i++){if(i%9000===0&&late())yield;out[k].push(l[i])}return [from,out.position.length/3]}
  yield* put(rest);yield* put(room)
  for(const o of doors)if(o)yield* put(o.jamb)
  yield
  const size=dents?.size||knownSize(base)
  let main=geometryOf([['position',out.position,3],['normal',out.normal,3],['color',out.color,3]]);main.userData={...base.userData,pieces};delete main.userData.lite
  yield;main=yield* bentOf(main,dents)
  // Each shut door is bent by itself: bending parts the triangles, and where each begins has to stay known.
  const all=[main],parts=[];let n=main.attributes.position.count
  for(const o of doors){
    if(!o){parts.push(null);continue}
    const of=k=>[...o.skin[k],...o.glass[k],...o.back[k]];if(late())yield
    let g=geometryOf([['position',of('at'),3],['normal',of('normal'),3],['color',of('tint'),3]]);yield;g=yield* bentOf(g,dents);all.push(g);parts.push([n,n+=g.attributes.position.count])
  }
  yield
  const whole=geometryOf(['position','normal','color'].map(k=>{const a=new Float32Array(n*3);let i=0;for(const g of all){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}return [k,new T.BufferAttribute(a,3),3]}))
  whole.userData={...main.userData};if(size)sizeOf(whole,size)
  yield
  const leaves=[]
  for(const o of doors){
    if(!o){leaves.push(null);continue}
    const all=k=>[...o.skin[k],...o.back[k]];if(late())yield
    let leaf=geometryOf([['position',all('at'),3],['normal',all('normal'),3],['color',all('tint'),3]]);yield;leaf=yield* bentOf(leaf,dents);leaf.computeBoundingSphere()
    let pane=null
    if(o.glass.at.length){pane=geometryOf([['position',o.glass.at,3],['normal',o.glass.normal,3]]);yield;pane=yield* bentOf(pane,dents);pane.computeBoundingSphere()}
    const at=[o.hinge.x,d.sill+.5,o.hinge.z];if(dents)bend(...at.slice(),size,dents.crush,at)
    leaves.push({leaf,pane,x:at[0],z:at[2],side:o.side,q:o.q});yield
  }
  return {whole,parts,leaves,shapes:new Map(),d,base}
}
function kept(k,o){
  made.set(k,o)
  for(const [n,q] of made){if(made.size<=MOST)break;if(q===o||q.used>performance.now()-2e4)continue;made.delete(n);for(const g of [q.whole,...q.shapes.values(),...q.leaves.flatMap(l=>l?[l.leaf,l.pane]:[])])g?.dispose()}
  return o
}
// The whole with some doors away: the same numbers but for the corners of those, which all lie in one point.
function shapeOf(cut,mask){
  let g=cut.shapes.get(mask);if(g)return g
  const {position,normal,color}=cut.whole.attributes,at=position.array.slice()
  cut.parts.forEach((p,i)=>{if(p&&mask>>i&1)at.fill(0,p[0]*3,p[1]*3)})
  g=geometryOf([['position',new T.BufferAttribute(at,3)],['normal',normal],['color',color]]);g.userData=cut.whole.userData
  g.boundingSphere=cut.sphere??=(cut.whole.computeBoundingSphere(),cut.whole.boundingSphere.clone())
  cut.shapes.set(mask,g);return g
}
// ---- What lies on the flank: {rest, doors}: its shape by mask, and the part of it on each leaf.
function trimOf(geo,cut,dents){
  let by=trims.get(geo);if(!by)trims.set(geo,by=new Map())
  const k=cut.base.uuid+(dents?dents.crush:'');if(by.has(k))return by.get(k)
  const src=geo.index?geo.toNonIndexed():geo,keys=Object.keys(src.attributes),n=keys.map(k=>src.attributes[k].itemSize),pos=keys.indexOf('position');keys.unshift(...keys.splice(pos,1));n.unshift(...n.splice(pos,1))
  const count=src.attributes.position.count,corner=i=>keys.flatMap((k,j)=>{const a=src.attributes[k],o=[];for(let c=0;c<n[j];c++)o.push(a.getComponent(i,c));return o})
  const rest=[],own=[[],[],[],[]];let met=false
  for(let i=0;i<count;i+=3){
    let polys=[[corner(i),corner(i+1),corner(i+2)]];const x=(polys[0][0][0]+polys[0][1][0]+polys[0][2][0])/3
    cut.leaves.forEach((l,k)=>{
      if(!l||x*l.side<cut.d.half-cut.d.inset-.12)return
      polys=polys.flatMap(p=>{const c=part(p,l.q);if(!c)return [p];met=true;own[k].push(...c.beyond.length?c.within:[p]);return c.beyond})
    })
    rest.push(...polys)
  }
  let out=null
  if(met){
    const shape=(list)=>{const cols=keys.map(()=>[]),put=v=>{let o=0;n.forEach((m,j)=>{for(let c=0;c<m;c++)cols[j].push(v[o++])})};for(const p of list)for(let i=2;i<p.length;i++){put(p[0]);put(p[i-1]);put(p[i])}return finish(bentOf(geometryOf(keys.map((k,j)=>[k,cols[j],n[j]])),dents))}
    out={shapes:new Map(),of(mask){if(!this.shapes.has(mask))this.shapes.set(mask,shape([...rest,...own.flatMap((l,i)=>mask>>i&1?[]:l)]));return this.shapes.get(mask)},leaves:own.map(l=>l.length?shape(l):null)}
  }
  by.set(k,out);return out
}

// ---- On a car.
const apart=m=>m.userData.whole?.isBufferGeometry,shown=m=>apart(m)?m.userData.whole:m.geometry
function wear(m,geo){if(apart(m)){m.userData.whole=geo;m.geometry=geo.userData.pieces?split(geo,m.userData.dry).rest:geo}else m.geometry=geo}
const bodyOf=o=>{let b=null;o.traverse(m=>{if(!b&&m.isMesh&&!m.userData.leaf&&(m.userData.ajar||m.userData.dent||m.geometry.attributes.color&&(m.geometry.userData.pieces||apart(m))))b=m});return b}
const baseOf=m=>m.userData.ajar?.base||m.userData.dent?.base||shown(m)
function dentsOf(o,m){for(let q=m;q;q=q.parent){if(q.userData.dents)return q.userData.dents;if(q===o)break}return null}
// Its doors are about to open: the cut is made meanwhile, a step a picture (ahead).
export function foresee(o,type,d){
  const m=hasDoors(type)&&bodyOf(o);if(!m)return
  const base=baseOf(m),dents=dentsOf(o,m),k=key(base,dents);if(!made.has(k)&&!jobs.has(k))jobs.set(k,making(base,type,d,dents))
}
export const ready=(o,type)=>{const m=bodyOf(o);return !hasDoors(type)||!m||made.has(key(baseOf(m),dentsOf(o,m)))}
export function ahead(ms=3){
  const end=performance.now()+ms
  while(jobs.size&&performance.now()<end){const [k,job]=jobs.entries().next().value;begin();const {done,value}=job.next();if(done){jobs.delete(k);kept(k,value)}}
  return jobs.size
}
function cutOf(o,m,type,d){
  const base=baseOf(m),dents=dentsOf(o,m),k=key(base,dents)
  let cut=made.get(k);if(cut)made.delete(k);else{cut=finish(jobs.get(k)||making(base,type,d,dents));jobs.delete(k)}
  cut.used=performance.now();return kept(k,cut)
}
const laid=m=>m.isMesh&&!m.isInstancedMesh&&!m.isSkinnedMesh&&!m.userData.rolls&&!m.userData.leaf&&m.position.lengthSq()===0&&m.scale.x===1
// The state of a car's doors, kept on its body: u: how far each is open, leaves: the ones that hang on it now.
class Ajar{
  constructor(o,m,type,d){Object.assign(this,{o,m,type,d,base:baseOf(m),mask:0,u:[0,0,0,0],leaves:[],trims:[],before:null});m.userData.ajar=this}
  // Dented, or given another body: as it was, and cut again if it is still open.
  away(){
    for(const l of this.leaves)l?.pivot.removeFromParent();this.leaves=[]
    for(const {m,geo} of this.trims)m.geometry=geo;this.trims=[]
    if(this.before)wear(this.m,this.before)
    this.mask=0;this.before=null;delete this.m.userData.ajar
  }
  set(k,u){
    if(this.m.userData.ajar!==this)return
    const {m}=this;this.u[k]=u
    const want=this.u.reduce((n,u,i)=>n|(u>.002?1<<i:0),0)
    if(want!==this.mask){
      const cut=this.cut??=cutOf(this.o,m,this.type,this.d)
      if(!cut.leaves[k]&&want>>k&1)return
      if(!this.before)this.before=shown(m)
      if(!this.trims.length)for(const t of m.parent.children.flatMap(c=>c.isMesh?[c]:c.name.startsWith('uks')||c.position.lengthSq()||c.quaternion.w!==1?[]:c.children))if(t!==m&&laid(t)){const q=trimOf(t.userData.dent?.base||t.geometry,cut,dentsOf(this.o,m));if(q)this.trims.push({m:t,geo:t.geometry,q})}
      this.mask=want
      if(!want){this.away();return}
      wear(m,shapeOf(cut,want))
      for(const t of this.trims)t.m.geometry=t.q.of(want)
      cut.leaves.forEach((l,i)=>{
        if(!l)return
        if(want>>i&1)this.leaves[i]??=this.hang(l,i);else if(this.leaves[i]){this.leaves[i].pivot.removeFromParent();this.leaves[i]=null}
      })
    }
    const l=this.leaves[k];if(l){l.pivot.rotation.y=sideOf(k)*SWING*u;if(l.mesh.material!==m.material)l.mesh.material=m.material}
  }
  hang(l,i){
    const {m}=this,pivot=group(m.parent,l.x,0,l.z),mesh=new T.Mesh(l.leaf,m.material);pivot.name='uks '+names[i]
    mesh.position.set(-l.x,0,-l.z);mesh.castShadow=mesh.receiveShadow=true;mesh.onBeforeRender=lampRow;mesh.userData.leaf=true;pivot.add(mesh)
    if(l.pane&&!(this.broken>>(i&1)&1)){const p=new T.Mesh(l.pane,clearGlass(true));p.position.copy(mesh.position);p.renderOrder=ORDER;p.userData.leaf=true;pivot.add(p)}
    for(const t of this.trims)if(t.q.leaves[i]){const p=new T.Mesh(t.q.leaves[i],t.m.material);p.position.copy(mesh.position);p.receiveShadow=true;p.userData.leaf=true;pivot.add(p)}
    return {pivot,mesh}
  }
}
// The door of a car on its body: side -1 the left one, 1 the right one, rear: the one behind it. {swing(u), end()} or null for one that has none (the plain
// panel then). o: what the car hangs in, d: the row of its front door (acts.js doorFor). broken: its panes that are gone, 1 left, 2 right.
export function doorOn(o,type,d,side,rear=false,broken=0){
  const m=hasDoors(type)&&bodyOf(o);if(!m)return null
  const k=(rear?2:0)+(side>0?1:0);let q=m.userData.ajar
  if(!q||q.o!==o)q=new Ajar(o,m,type,d)
  q.broken=broken
  return {swing(u){if(!m.parent)return;if(m.userData.ajar!==q){const n=m.userData.ajar||new Ajar(o,m,type,d);n.broken=broken;q=n}q.set(k,u)},end(){if(m.userData.ajar===q)q.set(k,0)},has:()=>!!q.cut?.leaves[k]}
}
export const openDoors=o=>bodyOf(o)?.userData.ajar?.mask||0
export const forgetCuts=()=>{made.clear();jobs.clear()} // for the tests
export {sitOf}
