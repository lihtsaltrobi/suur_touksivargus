// B1480: election posters on a tile: strapped to lamp posts (both sides), in the side panel of bus shelters, on house
// walls between the ground-floor windows, and near the vote a banner across a main street. Which candidate a poster
// shows depends on its 30 m square and the district (posters-rules.js), so neighbours never repeat; how many there
// are follows the game's election week. All faces of a tile are one mesh on one shared atlas (posters-art.js); the
// straps, the panel frame and the banner poles are boxes batched with the tile. A poster on a lamp post or a shelter
// goes when a car knocks that over (things.js, its plate).
import {T,box,cyl,group} from './art.js'
import {labelsAt} from './areas.js'
import {tagsOf,heat,density,scribbled,assign,lampSpots,shelterSpots,wallSteps,bannerSpots,bannerAt,quadsOf,formats,panel,squareOf,shelterShare} from './posters-rules.js'
import {cellUv,bannerUv,paintPosters,postersPainting} from './posters-art.js'
import {post} from './props-rules.js'
import {main} from './ads.js'
import {onTrack} from './track-way.js' // B2139
import {waterbed} from './sea.js'
import {paper,brief,lettered} from './paper.js'
import {hanger} from './hung.js'
import {late} from './build-steps.js'
import {anyAt} from './shapes.js'
import {waysBy} from './squares-rules.js'

let material=null
// B1982: the pictures, once a session: painted in steps before the first tile that shows them.
function* posterPictures(){
  if(material)return
  const canvas=paper();yield* postersPainting(canvas);yield
  shared(canvas);yield
}
function shared(canvas){
  if(material)return material
  canvas||=paintPosters(paper())
  const again=()=>paintPosters(canvas)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;brief([map],again) // B1982
  // Painted at once with whatever font there is, again when the bundled one is ready.
  lettered(()=>{again();map.needsUpdate=true})
  material=new T.MeshBasicMaterial({map,color:0xe0e0e0})
  return material
}
const hang=hanger('posters',(t,geo)=>{
  const mesh=new T.Mesh(geo,shared());mesh.name='Plakatid'
  mesh.position.set(t.x,0,t.z);mesh.userData.tileGeometry=true;t.g.add(mesh);return mesh
},posterPictures)
// A drawn piece that belongs to a thing of the street: hidden and flown off with it (as stand() in thing-rules.js).
const own=(q,m)=>{if(q){m.userData.thing=q;q.meshes.push(m)}return m}

// now: the time of the election week (posters-rules.js heat), Date.now() in the game.
export function* posters(t,distance,inside,now=Date.now()){
  const where=tagsOf(labelsAt(t.areas||[],t.x,t.z)),h=heat(now),d=density(where),places=new Map()
  const tagsAt=(x,z)=>{const k=squareOf(x,z).join();if(!places.has(k))places.set(k,tagsOf(labelsAt(t.areas||[],x,z)));return places.get(k)}
  yield
  const spots=[...lampSpots(t,Math.min(.95,.6*h*d)),...shelterSpots(t,shelterShare(h,d))]
  yield
  for(const s of yield* wallSteps(t,inside,distance,[],Math.round(7*h*d)))if(!onTrack(t,s.x,s.z,.3))spots.push({...s,y:t.height(s.x+s.nx*.6,s.z+s.nz*.6)})
  yield
  const placed=assign(spots,tagsAt,scribbled(h))
  // Near the vote, one banner across a main street. Its poles may stand on a pavement (clearings.js clearVerge keeps
  // off every footway too), not on a carriageway, in a house, in water or by another thing of the street.
  const free=(x,z)=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<148&&Math.hypot(x,z)>31&&!waterbed(t,x,z)&&
    !waysBy(t.ways,x,z).some(w=>w.width>=4&&distance(w.line,x,z,w.width/2+.8)<w.width/2+.8)&&!t.rides?.some(v=>Math.hypot(v.x-x,v.z-z)<1.8)&&
    !t.things?.some(q=>Math.hypot(q.x-x,q.z-z)<3)&&
    !(t.posts||[]).some(([u,v])=>Math.hypot(u-x,v-z)<2)&&!t.stops.some(([u,v])=>Math.hypot(u-x,v-z)<9)&&
    !anyAt(t.solids,x,z,.6)&&!(t.ads||[]).some(b=>Math.hypot(b.x-x,b.z-z)<5)
  const banners=h>=.75&&where[0]!=='country'?bannerSpots(t,free,distance,main):[]
  for(const b of banners)b.banner=bannerAt(b.x,b.z,tagsAt(b.x,b.z))
  t.posters=[...placed,...banners]
  if(!t.posters.length)return
  const pos=[],uv=[],index=[]
  const quad=(q,[u0,v0,u1,v1])=>{
    const [cx,cy,cz]=q.c,[rx,rz]=q.r,hw=q.w/2,hh=q.h/2,n=pos.length/3,x=cx-t.x,z=cz-t.z
    pos.push(x-rx*hw,cy-hh,z-rz*hw,x+rx*hw,cy-hh,z+rz*hw,x-rx*hw,cy+hh,z-rz*hw,x+rx*hw,cy+hh,z+rz*hw)
    uv.push(u0,v0,u1,v0,u0,v1,u1,v1)
    index.push(n,n+1,n+2,n+2,n+1,n+3)
  }
  yield
  for(const s of placed){
    if(late())yield
    const from=pos.length/3
    for(const q of quadsOf(s))quad(q,cellUv(s.cell))
    if(s.thing&&!s.thing.plate)s.thing.plate={from,count:pos.length/3-from}
    if(s.type==='lamp'){
      // Two cable ties round the post and the boards, at the top and the bottom of the poster.
      const g=group(t.g,s.x,s.y,s.z,s.a),f=formats.lamp
      for(const y of [f.y+.1,f.y+f.h-.1])own(s.thing,box(g,0x1d2228,0,y,0,.3,.03,.06))
    }else if(s.type==='shelter'){
      // The panel's frame behind the poster, in the shelter's side pane.
      const g=group(t.g,s.stop.x,s.y,s.stop.z,s.a),f=formats.shelter
      own(s.thing,box(g,0x2b3442,panel.u,f.y+f.h/2,panel.v,.06,f.h+.08,f.w+.08))
    }
  }
  for(const b of banners){
    const y=t.height(b.x,b.z),f=formats.banner
    for(const q of quadsOf(b,y))quad(q,bannerUv(b.banner.id))
    // Two poles on the verges and the ropes from the banner's corners to them.
    for(const e of b.ends){
      const ey=t.height(e.x,e.z)
      cyl(t.g,0x59636b,e.x,ey+f.pole/2,e.z,.12,f.pole,.12)
      t.props?.push(post(e.x,e.z,.1,ey+f.pole))
    }
    const g=group(t.g,b.x,y,b.z,b.a),rope=b.span/2-f.w/2
    for(const k of [1,-1])for(const v of [f.y+.05,f.y+f.h-.05])box(g,0x2a2a2a,k*(f.w/2+rope/2),v,0,rope,.025,.025)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index);geo.computeBoundingSphere()
  const mesh=yield* hang(t,geo)
  for(const s of placed)if(s.thing?.plate&&!s.thing.plate.mesh&&s.thing.plate.count)s.thing.plate.mesh=mesh
}
