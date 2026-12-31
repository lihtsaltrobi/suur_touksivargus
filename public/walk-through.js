// B2260: what is drawn as a solid thing at body height and yet stops nobody: found by comparing the triangles of the town's tiles with
// the walls, props and railings a walker meets (rides.js G.walls, props.js G.props). dev/tour.mjs asks it at every stop and fails for a new
// one; dev/walk-through.mjs lists them at a place. What to do then: docs/solids.md.
import {T} from './art.js'
import {G,town} from './game.js'
import {inside} from './shapes.js'
import {terrain} from './streets.js'
import {nearest} from './grades.js'
import {stairAt,topAt} from './stairs-rules.js'

const CELL=.25,LOW=.5,HIGH=1.5 // metres; the band over the ground that a chest and a hip pass through
// What gives way: people, leaves and needles (their trunks are props), grass, and whatever says so itself (userData.soft),
// in a mesh of many things its triangles of those colours (userData.softTones) and the plough's snow banks, which one wades through (their
// slush is 10 and more: streets.js).
const soft=o=>o.userData.soft||/^(bush|spruce|pine|birch|tree|leaves|grass|reed|hedge)|rahvas/i.test(o.name||o.parent?.name||'')
// B2157: on a mapped stair one stands on its steps; its sides, on the ground beside it, count from there.
const onStair=(x,z)=>{const g=stairAt(town.current?.(x,z)?.grades,x,z,-.12);return g?topAt(g,nearest(g.line,x,z).s):null}
// The cells of the ground under what a mesh has in the band, with the colour of its first corner to tell it by.
function cellsOf(root,{x,z,far,ground,under,earth},put){
  const v=[new T.Vector3(),new T.Vector3(),new T.Vector3()],m=new T.Matrix4(),one=new T.Matrix4(),c=new T.Color(),e1=new T.Vector3(),e2=new T.Vector3()
  root.updateWorldMatrix(true,true)
  root.traverseVisible(o=>{
    const pos=o.isMesh&&o.geometry?.attributes.position;if(!pos||o===earth||o.material?.transparent||soft(o))return
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
    const at=o.geometry.index,n=Math.min(at?at.count:pos.count,(o.geometry.drawRange.start||0)+o.geometry.drawRange.count),tint=o.geometry.attributes.color,slush=o.geometry.attributes.slush,tones=tint&&o.userData.softTones,s=new T.Sphere()
    for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
      if(o.isInstancedMesh){o.getMatrixAt(k,one);m.multiplyMatrices(o.matrixWorld,one)}else m.copy(o.matrixWorld)
      s.copy(o.geometry.boundingSphere).applyMatrix4(m);if(Math.hypot(s.center.x-x,s.center.z-z)>s.radius+far)continue
      for(let i=o.geometry.drawRange.start||0;i+2<n;i+=3){
        const a=at?at.getX(i):i
        if(slush&&slush.getX(a)>=9.5||tones?.some(([r,g,b])=>Math.abs(tint.getX(a)-r)+Math.abs(tint.getY(a)-g)+Math.abs(tint.getZ(a)-b)<.02))continue
        for(let j=0;j<3;j++)v[j].fromBufferAttribute(pos,at?at.getX(i+j):i+j).applyMatrix4(m)
        // A floor, a step or a table's top lies: one stands on it, and what holds it up has sides of its own.
        e1.subVectors(v[1],v[0]);e2.subVectors(v[2],v[0]);e1.cross(e2);if(Math.abs(e1.y)>.7*e1.length())continue
        const mx=(v[0].x+v[1].x+v[2].x)/3,mz=(v[0].z+v[1].z+v[2].z)/3
        if(Math.hypot(mx-x,mz-z)>far+20)continue
        // Points over the triangle no further apart than half a cell: enough to know the cells of it that are in the band.
        const l=Math.max(v[0].distanceTo(v[1]),v[1].distanceTo(v[2]),v[2].distanceTo(v[0])),p=Math.min(160,Math.max(1,Math.ceil(l/(CELL/2))))
        for(let e=0;e<=p;e++)for(let f=0;f<=p-e;f++){
          const g=1-(e+f)/p,X=v[0].x*g+v[1].x*e/p+v[2].x*f/p,Z=v[0].z*g+v[1].z*e/p+v[2].z*f/p
          if(Math.hypot(X-x,Z-z)>far)continue
          // B2275: over the ground one stands on here, and under a bridge over that below it as well.
          const y=v[0].y*g+v[1].y*e/p+v[2].y*f/p,U=y-(onStair(X,Z)??ground(X,Z)),below=!(U>LOW)&&under(X,Z),Y=below===false||below===null?U:y-below
          if(Y>LOW&&Y<HIGH)put(X,Z,Y,Y===U?null:below,()=>(o.name||o.parent?.name||'')+(tint?' #'+c.setRGB(tint.getX(a),tint.getY(a),tint.getZ(a)).getHexString():o.material?.color?' #'+o.material.color.getHexString():''))
        }
      }
    }
  })
}
// [{x, z, y, cells, wide, high, what}], the biggest first. slack: how far from a solid still counts as its own (a body's half is .32).
// How many cells make a thing the tour stops for: more than a thin post or a corner that stands out.
export const MOST=12
// also: what is drawn outside the tiles, {roots, solids} (B2090).
export function throughs({x,z},{far=30,slack=.45,least=3,also=null}={}){
  const heights=new Map(),key=(i,j)=>i*65536+j,cells=new Map()
  const ground=(X,Z)=>{const k=key(Math.round(X*2)+32768,Math.round(Z*2)+32768);let h=heights.get(k);if(h===undefined)heights.set(k,h=town.height(X,Z));return h}
  // The ground under a bridge, or null where there is none over it.
  const lows=new Map(),under=(X,Z)=>{const k=key(Math.round(X*2)+32768,Math.round(Z*2)+32768);let h=lows.get(k);if(h===undefined){const t=town.current?.(X,Z);h=t?.grid?town.height(X,Z,terrain(t,X,Z)+.3):null;lows.set(k,h=h!==null&&ground(X,Z)-h>2.2?h:null)}return h}
  const roots=[...town.tiles.values()].filter(t=>t.g&&Math.abs(t.x-x)<160+far&&Math.abs(t.z-z)<160+far);if(also)roots.push(...also.roots.map(g=>({g})))
  for(const {g,groundMesh:earth} of roots)cellsOf(g,{x,z,far,ground,under,earth},(X,Z,Y,foot,what)=>{
    const i=Math.floor(X/CELL),j=Math.floor(Z/CELL),k=i+','+j+(foot===null?'':',u'),q=cells.get(k)
    if(q){q.low=Math.min(q.low,Y);q.top=Math.max(q.top,Y)}else cells.set(k,{i,j,foot,low:Y,top:Y,what:what()})
  })
  const solids=[...G.solids,...G.props,...also?.solids||[]];for(const t of town.tiles.values())if(t.railings)solids.push(...t.railings) // G.props has only the nearest
  const stops=q=>{const X=(q.i+.5)*CELL,Z=(q.j+.5)*CELL,g=q.foot??ground(X,Z);return solids.some(b=>b.h>g+.32&&!(b.base>g+1.9)&&inside(b,X,Z,slack)&&(b.roofAt?.(X,Z)??b.h)>g+.32)}
  const open=new Map([...cells].filter(([,q])=>!stops(q))),out=[]
  while(open.size){
    const [k,first]=open.entries().next().value,list=[],todo=[first];open.delete(k)
    while(todo.length){const q=todo.pop();list.push(q);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const n=(q.i+a)+','+(q.j+b)+(q.foot===null?'':',u'),o=open.get(n);if(o){open.delete(n);todo.push(o)}}}
    const is=list.map(q=>q.i),js=list.map(q=>q.j),wide=(Math.max(Math.max(...is)-Math.min(...is),Math.max(...js)-Math.min(...js))+1)*CELL
    const high=Math.max(...list.map(q=>q.top))-Math.min(...list.map(q=>q.low)),names=new Map();for(const q of list)names.set(q.what,(names.get(q.what)||0)+1)
    // What hangs (clothes on a line, a sign, an awning) one goes under or brushes aside.
    if(Math.min(...list.map(q=>q.low))>.95)continue
    if(list.length>=least||high>.8)out.push({x:+(is.reduce((a,b)=>a+b)/is.length*CELL).toFixed(1),z:+(js.reduce((a,b)=>a+b)/js.length*CELL).toFixed(1),cells:list.length,wide,high:+high.toFixed(2),what:[...names].sort((a,b)=>b[1]-a[1]).slice(0,3).map(q=>q[0]).join(', ')})
  }
  return out.sort((a,b)=>b.cells-a.cells)
}
