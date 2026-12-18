// B1457: advert boards beside town streets. A main road gets a big board on two legs, a side street a pavement
// board, the Old Town only pavement boards. Both stand turned mostly across the street, so that traffic either way
// and the pavement see a face. Which advert a board shows depends on its 30 m square and the district
// (ads-rules.js), so neighbours never repeat. Both faces of every board of a tile are one mesh on the one shared atlas
// (ads-art.js). B1550: every board is a thing of the street (things.js): a car that drives into one knocks it over
// and drives on, by the weight and strength of mass-rules.js (adBig, adSmall).
import {T,group,box} from './art.js'
import {labelsAt} from './areas.js'
import {adAt,squareOf,tagsOf,hash} from './ads-rules.js'
import {cellUv,paintAtlas} from './ads-art.js'
import {post,slab,toWorld} from './props-rules.js'
import {thing,stand} from './thing-rules.js'

let material=null
function shared(){
  if(material)return material
  const canvas=paintAtlas(document.createElement('canvas'))
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  // Painted at once with whatever font there is, again when the bundled one is ready.
  document.fonts?.ready.then(()=>{paintAtlas(canvas);map.needsUpdate=true})
  material=new T.MeshBasicMaterial({map,color:0xe8e8e8})
  return material
}
// w, h: the picture in metres; y: its middle above the ground; legs: their offsets; gap: the verge between the
// street's edge (its shoulder on a wide street) and the board; turn: from along the street towards across it, in
// radians; apart: metres from the next board; over: high enough to walk under; kind: the thing it is (thing-rules.js).
export const formats={
  big:{w:6,h:2.5,y:4.45,legs:[-1.9,1.9],leg:.24,frame:.22,gap:4.4,turn:1.15,apart:50,over:true,kind:'adBig'},
  small:{w:2.4,h:1,y:1.75,legs:[-1.05,1.05],leg:.08,frame:.12,gap:2.6,turn:1.1,apart:30,kind:'adSmall'}
}
// Of the squares beside a main road and beside a side street, boards a tile, metres along a street between tries.
const share={main:.6,side:.35},most=10,step=8
// A main road: loud on the national noise maps (busy-rules.js), or with four lanes or a wide carriageway where unmapped.
export const main=way=>way.noise!=null?way.noise>=65:way.lanes>=4||way.width>=10
// B1550: how far every point of a board keeps from a street's middle line: half its width, the shoulder of a wide
// one and a margin, as clearVerge (clearings.js) asks of a lamp post.
export const reach=(width,margin=1.35)=>width/2+(width>=6?2:0)+margin
// Points along the whole face, frame included, at most half a metre apart.
export function footprint(f,x,z,a){
  const half=(f.w+f.frame)/2,n=Math.ceil(half*4),out=[]
  for(let k=-n;k<=n;k++)out.push(toWorld(x,z,a,half*k/n,0))
  return out
}
// What a car, a walker or a bullet meets of a board: the legs of a big one, which one walks under, and the whole of
// a pavement board.
export function solidsOf(f,x,y,z,a){
  const bottom=f.y-f.h/2-f.frame/2
  if(!f.over)return [slab(x,z,f.w+f.frame,f.frame,y+f.y+f.h/2,a)]
  return f.legs.map(u=>{const p=toWorld(x,z,a,u,0);return post(p.x,p.z,f.leg/2,y+bottom)})
}

// Where the boards of a tile stand: [{x,y,z,a,f,id,brand,big}], no drawing.
export function* sites(t,clearVerge,distance){
  const used=new Set(),boards=[],ground=(x,z)=>t.height(x,z),places=new Map(),streets=[...t.ways,...t.reach||[]]
  const free=(x,z)=>clearVerge(t,x,z)&&!t.things?.some(q=>Math.hypot(q.x-x,q.z-z)<3)&&
    !(t.posts||[]).some(([u,v])=>Math.hypot(u-x,v-z)<2)&&!t.stops.some(([u,v])=>Math.hypot(u-x,v-z)<9)&&
    !t.rails.some(l=>distance(l,x,z,5)<5)
  // B1550: the whole face clear of every carriageway, also of a street of the next tile and where a bend or a
  // crossing street comes between the ends.
  const clear=(x,z)=>!streets.some(w=>{const r=reach(w.width);return distance(w.line,x,z,r)<r})
  // One board where a street passes: the side from the square, the other side if that one is taken by something.
  function place(cx,cz,dx,dz,width,busy){
    const f=busy?formats.big:formats.small,off=width/2+(width>=6?2:0)+f.gap,[i,j]=squareOf(cx,cz),first=hash(i+7,j-3)<.5?1:-1
    for(const side of [first,-first]){
      const x=cx+dz*side*off,z=cz-dx*side*off,[si,sj]=squareOf(x,z),key=si+','+sj
      // Whether a square has a board at all is its own: the same however the streets are listed.
      if(used.has(key)||hash(si*3+1,sj*5+2)>(busy?share.main:share.side)||Math.max(Math.abs(x-t.x),Math.abs(z-t.z))>=150)continue
      if(boards.some(b=>Math.hypot(b.x-x,b.z-z)<(b.big||busy?formats.big.apart:formats.small.apart)))continue
      if(!places.has(key))places.set(key,tagsOf(labelsAt(t.areas||[],x,z)))
      const tags=places.get(key)
      if(tags[0]==='country')continue
      const kind=f===formats.big&&tags.includes('vanalinn')?formats.small:f
      const a=Math.atan2(dx,dz)+Math.PI/2+side*kind.turn,ends=[-kind.w/2,0,kind.w/2].map(u=>toWorld(x,z,a,u,0))
      if(!ends.every(e=>free(e.x,e.z))||!footprint(kind,x,z,a).every(e=>clear(e.x,e.z)))continue
      const q=adAt(si,sj,tags)
      used.add(key);boards.push({x,y:ground(x,z),z,a,f:kind,id:q.id,brand:q.brand,big:kind===formats.big})
      return
    }
  }
  for(const way of t.ways){
    if(boards.length>=most)break
    if(way.width<5||way.bridge||way.passage)continue
    yield
    const {line,width}=way,busy=main(way)
    let next=step/2
    for(let k=1,along=0;k<line.length&&boards.length<most;k++){
      const [x0,z0]=line[k-1],[x1,z1]=line[k],len=Math.hypot(x1-x0,z1-z0)
      if(len<.1)continue
      const dx=(x1-x0)/len,dz=(z1-z0)/len
      for(;next<along+len&&boards.length<most;next+=step){
        const d=next-along
        if(Math.min(d,len-d)<2)continue // not right at a bend or a crossing
        place(x0+dx*d,z0+dz*d,dx,dz,width,busy)
      }
      along+=len
    }
  }
  return boards
}
export function* adBoards(t,clearVerge,distance){
  const boards=yield* sites(t,clearVerge,distance),pos=[],uv=[],index=[]
  for(const b of boards){
    const {f,x,y,z,a}=b
    b.thing=stand(t,thing(f.kind,x,y,z),[frame(t,f,x,y,z,a)],...solidsOf(f,x,y,z,a))
    // Its two faces in the tile's one mesh: things.js hides them when it breaks and flies them off with it.
    b.thing.plate={from:pos.length/3,count:8}
    face(pos,uv,index,f,x-t.x,y,z-t.z,a,cellUv(b.id))
  }
  t.ads=boards
  if(!boards.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index);geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,shared());mesh.name='Reklaamid'
  mesh.position.set(t.x,0,t.z);mesh.userData.tileGeometry=true;t.g.add(mesh)
  for(const b of boards)b.thing.plate.mesh=mesh
}
// The frame and legs (art.js boxes, batched with the tile).
function frame(t,f,x,y,z,a){
  const g=group(t.g,x,y,z,a),bottom=f.y-f.h/2-f.frame/2
  for(const u of f.legs)box(g,0x39424f,u,(bottom-.5)/2,0,f.leg,bottom+.5,f.leg)
  box(g,0x2b3442,0,f.y,0,f.w+f.frame,f.h+f.frame,f.frame*.9)
  return g
}
// The picture on both faces, so it reads the right way round from either side. Each face is four corners, low
// left, low right, high left, high right, the order things.js reads a plate in.
function face(pos,uv,index,f,x,y,z,a,[u0,v0,u1,v1]){
  const d=f.frame*.45+.01,lo=y+f.y-f.h/2,hi=y+f.y+f.h/2,c=Math.cos(a),s=Math.sin(a)
  const at=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
  for(const side of [1,-1]){
    const n=pos.length/3,L=at(-side*f.w/2,side*d),R=at(side*f.w/2,side*d)
    pos.push(L[0],lo,L[1],R[0],lo,R[1],L[0],hi,L[1],R[0],hi,R[1])
    uv.push(u0,v0,u1,v0,u0,v1,u1,v1)
    index.push(n,n+1,n+2,n+2,n+1,n+3)
  }
}
