// B1792: the near vehicles and players of this frame with where they were in the last (taa-movers-rules.js), as the
// matrices taa.js's resolve reads: from this picture into the thing's own frame, and from there into the last picture.
import {T} from './art.js'
import {driven,nightNow} from './lamps.js'
import {MOVERS,SIGNS,LIGHT,boxOf,nearest,leapt,moved} from './taa-movers-rules.js'
import {G,p,w,town,camera} from './game.js'

const most=MOVERS.most
export const uniforms={
  movers:{value:0},
  toLocal:{value:Array.from({length:most},()=>new T.Matrix4())},
  toPrev:{value:Array.from({length:most},()=>new T.Matrix4())},
  hull:{value:Array.from({length:most},()=>new T.Vector4())}, // half width, floor, half length, top
  signs:{value:new T.Vector2(SIGNS.half,SIGNS.top)},
  lit:{value:0}, // B2410: a bit for each that moves with its lamps on
  farthest:{value:1} // the depth past which no box reaches
}
const was=new WeakMap(),records=[],list=[],box={},v=new T.Vector3()
let frame=0
function add(o,kind,me){
  if(!o?.visible||!boxOf(kind,box))return
  const e=o.matrixWorld.elements,c=camera.position,x=e[12]-c.x,y=e[13]-c.y,z=e[14]-c.z,d=me?0:Math.sqrt(x*x+y*y+z*z)
  if(!(d<=MOVERS.reach))return
  const q=records[list.length]??={o:null,kind:'',d:.5}
  q.o=o;q.kind=kind;q.d=d
  list.push(q)
}
function gather(){
  list.length=0
  const own=G.actors.get('me')
  for(const q of driven())add(q.o,q.kind in ALIAS?ALIAS[q.kind]:q.kind,q.me||q.id===p.seat?.with)
  for(const q of town.transit.live)for(let i=1;i<q.parts.length;i++)add(q.parts[i],q.kind===4?'tram':q.k.build?'coach':'bus')
  for(const [id,o] of G.actors){
    const q=id==='me'?p:w.others.find(q=>q.id===id)
    if(q&&!q.ride&&!q.seat&&q.room==='city')add(o,'',o===own)
  }
  return nearest(list)
}
// B1982: the same for between.js, with their boxes: {o,d,box}. Read at once, as driven()'s.
const boxes=Array.from({length:most},()=>({o:null,d:0,box:{}})),given=[]
export function movers(){
  given.length=0
  for(const q of gather()){const b=boxes[given.length];b.o=q.o;b.d=q.d;boxOf(q.kind,b.box);given.push(b)}
  return given
}
// After the city is drawn (its matrices are this frame's). vp, last: the view-projections of this and the last picture.
// fresh: no history to read, only remember where everything is.
export function track(vp,inverse,last,fresh){
  frame++;list.length=0
  uniforms.movers.value=uniforms.lit.value=0
  if(p.room!=='city'||w.game)return
  const own=G.actors.get('me');let n=0,reach=0,lit=0
  for(const q of gather()){
    const now=q.o.matrixWorld,old=was.get(q.o)
    if(old&&old.frame===frame-1&&!fresh){
      const a=now.elements,b=old.m.elements
      if(!leapt(a[12]-b[12],a[13]-b[13],a[14]-b[14])){
        boxOf(q.kind,box)
        if(q.o===own&&G.cab?.on){box.x+=.25;box.z+=.6} // B2114: seen from its cab, the mirrors on their arms too
        uniforms.toLocal.value[n].copy(now).invert().multiply(inverse)
        uniforms.toPrev.value[n].multiplyMatrices(last,old.m)
        uniforms.hull.value[n].set(box.x,box.floor,box.z,box.high)
        const shines=q.kind&&nightNow()>.05&&moved(a,b);if(shines)lit|=1<<n
        reach=Math.max(reach,(q.d||Math.hypot(a[12]-camera.position.x,a[13]-camera.position.y,a[14]-camera.position.z))+(shines?LIGHT.front:0));n++
      }
    }
    if(old){old.m.copy(now);old.frame=frame}else was.set(q.o,{m:now.clone(),frame})
  }
  uniforms.movers.value=n;uniforms.lit.value=lit
  // The furthest box's end as a depth of the picture.
  if(n){camera.getWorldDirection(v).multiplyScalar(reach+8).add(camera.position).applyMatrix4(vp);uniforms.farthest.value=v.z*.5+.5}
  for(const q of records)q.o=null
}
// The police's own bodies are the plain ones (lamps.js kindOf()).
const ALIAS={Patrol:'Car',PatrolVan:'Van'}
