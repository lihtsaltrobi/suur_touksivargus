// B1457: advert boards beside town streets. A main road gets a big board on two legs, a side street a pavement
// board, the Old Town only pavement boards. Both stand turned mostly across the street, so that traffic either way
// and the pavement see a face. Which advert a board shows depends on its 30 m square and the district
// (ads-rules.js), so neighbours never repeat. Both faces of every board of a tile are one mesh on the one shared atlas
// (ads-art.js). B1550: every board is a thing of the street (things.js): a car that drives into one knocks it over
// and drives on, by the weight and strength of mass-rules.js (adBig, adSmall).
// B1617: the other sites of ad-sites-rules.js (city-light boxes, shelter panels, columns, the big screen, gable ends
// and blade signs) go into the same mesh, so a tile's adverts stay one draw call. Its material is lit like the
// street, and each face glows by its own day and night share (litLevel, prims-art.js): the lit boxes and the screen
// at dusk, the screen also by day. A screen's face takes its advert of the moment from adClock (night.js) in the
// shader, so all screens change in step with the shared clock.
import {T,group,box,cyl,orb,litLevel} from './art.js'
import {labelsAt} from './areas.js'
import {ads,adAt,squareOf,tagsOf,hash,FRAMES} from './ads-rules.js'
import {cellUv,tallUv,paintAtlas,atlasPainting,cols,cw,ch,side,high,pad} from './ads-art.js'
import {post,slab,toWorld} from './props-rules.js'
import {place} from './street-model.js' // B1825
import {thing,stand} from './thing-rules.js'
import {siteSteps,kinds} from './ad-sites-rules.js'
import {crownsOf,hidden,viewsAlong} from './ad-view-rules.js'
import {quadsOf,heat,density,shelterShare,panel,formats as posterFormats} from './posters-rules.js'
import {paper,brief,lettered} from './paper.js'
import {hanger} from './hung.js'
import {late} from './build-steps.js'
import {bendsOn} from './curve-rules.js'
import {nearer,thingBy,rowBy} from './shapes.js'
import {inTheWay,onTrack} from './track-way.js' // B2139
import {waysBy} from './squares-rules.js'
import {advertsAt,byGravel} from './place-rules.js' // B2264

export const adClock={value:0}
let material=null
const f1=v=>v.toFixed(1)
// B1982: the pictures, once a session: painted in steps before the first tile that shows them.
function* adPictures(){
  if(material)return
  const canvas=paper();yield* atlasPainting(canvas);yield
  shared(canvas);yield
}
function shared(canvas){
  if(material)return material
  canvas||=paintAtlas(paper())
  const again=()=>paintAtlas(canvas)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;brief([map],again) // B1982
  // Painted at once with whatever font there is, again when the bundled one is ready.
  lettered(()=>{again();map.needsUpdate=true})
  // B1748: the pictures lie a centimetre before their frames, less than a step of the depth buffer from some 90 m on:
  // pulled a few steps forward (as the shop signs are) they stay in front at any distance, and lie flat close by.
  material=new T.MeshStandardMaterial({map,roughness:.78,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})
  material.onBeforeCompile=s=>{
    s.uniforms.litLevel=litLevel;s.uniforms.adClock=adClock
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 adFx;attribute vec4 adCycle;uniform float litLevel,adClock;varying float vAdGlow;`)
      .replace('#include <uv_vertex>',`#include <uv_vertex>
vAdGlow=mix(adFx.x,adFx.y,litLevel);
if(adCycle.x>.5){
  float k=mod(adClock+adFx.z,${f1(FRAMES)}),id=(k<1.?adCycle.x:k<2.?adCycle.y:k<3.?adCycle.z:adCycle.w)-1.;
  float col=mod(id,${f1(cols)}),row=floor(id/${f1(cols)}+.001);
  vec2 lo=vec2((col*${f1(cw)}+${f1(pad)})/${f1(side)},1.-(row*${f1(ch)}+${f1(ch-pad)})/${f1(high)});
  vec2 hi=vec2((col*${f1(cw)}+${f1(cw-pad)})/${f1(side)},1.-(row*${f1(ch)}+${f1(pad)})/${f1(high)});
  vMapUv=mix(lo,hi,uv);
}`)
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAdGlow;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vAdGlow;')
  }
  material.customProgramCacheKey=()=>'b1617'
  return material
}
// w, h: the picture in metres; y: its middle above the ground; legs: their offsets; gap: the verge between the
// street's edge (its shoulder on a wide street) and the board; turn: from along the street towards across it, in
// radians; apart: metres from the next board; over: high enough to walk under; kind: the thing it is (thing-rules.js).
export const formats={
  big:{w:6,h:2.5,y:4.45,legs:[-1.9,1.9],leg:.24,frame:.22,gap:4.4,turn:1.15,apart:50,over:true,kind:'adBig',glow:[.18,.75]},
  small:{w:2.4,h:1,y:1.75,legs:[-1.05,1.05],leg:.08,frame:.12,gap:2.6,turn:1.1,apart:30,kind:'adSmall',glow:[.18,.35]}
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
  const trees=crownsOf(t),used=new Set(),boards=[],ground=(x,z)=>t.height(x,z),places=new Map(),streets=[...t.ways,...t.reach||[]]
  // B1909: no board between a cash machine and the street.
  const screens=(x,z)=>t.cash?.list.some(q=>Math.hypot(q.x+4*Math.sin(q.a)-x,q.z+4*Math.cos(q.a)-z)<3.5)
  const free=(x,z)=>clearVerge(t,x,z)&&!screens(x,z)&&!thingBy(t.things,x,z,3)&&!rowBy(t.posts,x,z,2)&&!rowBy(t.stops,x,z,9)&&!inTheWay(t,x,z,1)
  // B1550: the whole face clear of every carriageway, also of a street of the next tile and where a bend or a
  // crossing street comes between the ends.
  const clear=(x,z)=>!waysBy(streets,x,z).some(w=>nearer(w.line,x,z,reach(w.width)))&&!onTrack(t,x,z,.5)
  // One board where a street passes: the side from the square, the other side if that one is taken by something.
  // B2264: rate: 1 in a town, less beside a highway in the open (place-rules.js advertsAt), where only the big ones stand.
  function place(cx,cz,dx,dz,width,busy,rate){
    const f=busy?formats.big:formats.small,off=width/2+(width>=6?2:0)+f.gap,[i,j]=squareOf(cx,cz),first=hash(i+7,j-3)<.5?1:-1
    for(const side of [first,-first]){
      const x=cx+dz*side*off,z=cz-dx*side*off,[si,sj]=squareOf(x,z),key=si+','+sj
      // Whether a square has a board at all is its own: the same however the streets are listed.
      if(used.has(key)||hash(si*3+1,sj*5+2)>(rate<1?rate:busy?share.main:share.side)||Math.max(Math.abs(x-t.x),Math.abs(z-t.z))>=150)continue
      if(boards.some(b=>Math.hypot(b.x-x,b.z-z)<(b.big||busy?formats.big.apart:formats.small.apart)))continue
      if(!places.has(key))places.set(key,tagsOf(labelsAt(t.areas||[],x,z)))
      const tags=places.get(key)
      if(byGravel(t.ways,x,z,distance))continue
      const kind=f===formats.big&&tags.includes('vanalinn')?formats.small:f
      const a=Math.atan2(dx,dz)+Math.PI/2+side*kind.turn,ends=[-kind.w/2,0,kind.w/2].map(u=>toWorld(x,z,a,u,0))
      if(!ends.every(e=>free(e.x,e.z))||!footprint(kind,x,z,a).every(e=>clear(e.x,e.z)))continue
      if(hidden(trees,{x,z,a,w:kind.w+kind.frame,top:kind.y+kind.h/2},viewsAlong(cx,cz,dx,dz)))continue // B1924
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
      const p=line[k-1],q=line[k],x0=p[0],z0=p[1],x1=q[0],z1=q[1],len=Math.hypot(x1-x0,z1-z0)
      if(len<.1)continue
      const dx=(x1-x0)/len,dz=(z1-z0)/len
      for(;next<along+len&&boards.length<most;next+=step){
        const d=next-along
        if(d<2&&!bendsOn(line,k-1)||len-d<2&&!bendsOn(line,k))continue // not right at a corner or a crossing
        const rate=advertsAt(way,next)
        if(rate)place(x0+dx*d,z0+dz*d,dx,dz,width,busy||rate<1,rate)
      }
      along+=len
    }
  }
  return boards
}
// The geometry of a tile's adverts: positions (x, z relative to the tile), uv, glow and the screens' adverts.
function sheet(){
  const pos=[],uv=[],fx=[],cyc=[],index=[]
  // A quad from four corners [x,y,z] (low left, low right, high left, high right) with its uv box.
  const quad=(c,[u0,v0,u1,v1],glow,cycle=null,phase=0)=>{
    const n=pos.length/3
    for(const p of c)pos.push(...p)
    uv.push(u0,v0,u1,v0,u0,v1,u1,v1)
    for(let k=0;k<4;k++){fx.push(glow[0],glow[1],phase);cyc.push(...(cycle?cycle.map(id=>id+1):[0,0,0,0]))}
    index.push(n,n+1,n+2,n+2,n+1,n+3)
  }
  // An upright picture w by h, middle x, z (tile-relative), bottom y, facing out along v of turn a; both: and the back.
  const picture=(x,y,z,a,w,h,d,box,glow,both=true,cycle=null,phase=0)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
    for(const k of both?[1,-1]:[1]){
      const L=at(-k*w/2,k*d),R=at(k*w/2,k*d)
      quad([[L[0],y,L[1]],[R[0],y,R[1]],[L[0],y+h,L[1]],[R[0],y+h,R[1]]],box,glow,cycle,phase)
    }
  }
  return {pos,uv,fx,cyc,index,quad,picture,get count(){return pos.length/3}}
}
const hang=hanger('ads',(t,geo)=>{
  const mesh=new T.Mesh(geo,shared());mesh.name='Reklaamid'
  mesh.receiveShadow=true
  mesh.position.set(t.x,0,t.z);mesh.userData.tileGeometry=true;t.g.add(mesh);return mesh
},adPictures)
export function* adBoards(t,clearVerge,distance,inside){
  const boards=yield* sites(t,clearVerge,distance),g=sheet()
  for(const b of boards){
    const {f,x,y,z,a}=b
    b.thing=stand(t,thing(f.kind,x,y,z),[frame(t,f,x,y,z,a)],...solidsOf(f,x,y,z,a))
    // Its two faces in the tile's one mesh: things.js hides them when it breaks and flies them off with it.
    b.thing.plate={from:g.count,count:8}
    g.picture(x-t.x,y+f.y-f.h/2,z-t.z,a,f.w,f.h,f.frame*.45+.01,cellUv(b.id),f.glow)
  }
  t.ads=boards
  // B1617: the other sites, once the boards stand.
  if(inside){
    yield
    const places=new Map(),tagsAt=(x,z)=>{const k=squareOf(x,z).join();if(!places.has(k))places.set(k,tagsOf(labelsAt(t.areas||[],x,z)));return places.get(k)}
    const where=tagsAt(t.x,t.z),more=yield* siteSteps(t,{clearVerge,distance,inside,tagsAt,share:shelterShare(heat(Date.now()),density(where))})
    yield
    for(const s of more){if(late())yield;build(t,g,s)}
    t.ads=[...boards,...more]
  }
  if(!g.count)return
  if(late())yield
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(g.pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2))
  geo.setAttribute('adFx',new T.Float32BufferAttribute(g.fx,3))
  geo.setAttribute('adCycle',new T.Float32BufferAttribute(g.cyc,4))
  if(late())yield
  geo.setIndex(g.index);geo.computeVertexNormals();geo.computeBoundingSphere()
  const mesh=yield* hang(t,geo)
  for(const b of t.ads)if(b.thing?.plate&&!b.thing.plate.mesh&&b.thing.plate.count)b.thing.plate.mesh=mesh
}
const dark=0x2b3442,leg=0x39424f,drum=0x2f4a3c
// One site of ad-sites-rules.js: its frame (art.js shapes, batched with the tile), its solids and its faces.
function build(t,g,s){
  const K=kinds[s.kind],y=s.kind==='gable'||s.kind==='blade'?s.ground:t.height(s.x,s.z),x=s.x-t.x,z=s.z-t.z
  s.y0=y
  if(s.kind==='light'){
    const grp=group(t.g,s.x,y,s.z,s.a),top=K.y+K.h+K.frame
    if(!place(grp,'board',{foot:()=>.1})){
      box(grp,dark,0,K.y+K.h/2,0,K.w+K.frame*2,K.h+K.frame*2,K.depth)
      box(grp,leg,0,K.y/2,0,.18,K.y+.02,.12)
    }
    s.thing=stand(t,thing('adSmall',s.x,y,s.z),[grp],slab(s.x,s.z,K.w+K.frame*2,K.depth,y+top,s.a))
    s.thing.plate={from:g.count,count:8}
    g.picture(x,y+K.y,z,s.a,K.w,K.h,K.depth/2+.01,tallUv(s.tallId),K.glow)
  }else if(s.kind==='shelter'){
    const f=posterFormats.shelter,grp=group(t.g,s.stop.x,s.stop.y??y,s.stop.z,s.a)
    const frameBox=box(grp,dark,panel.u,f.y+f.h/2,panel.v,.06,f.h+.08,f.w+.08)
    if(s.thing){frameBox.userData.thing=s.thing;s.thing.meshes.push(frameBox);s.thing.plate={from:g.count,count:8}}
    for(const q of quadsOf({type:'shelter',x:s.x,z:s.z,a:s.a},s.stop.y??y)){
      const [cx,cy,cz]=q.c,[rx,rz]=q.r,hw=q.w/2,hh=q.h/2,X=cx-t.x,Z=cz-t.z
      g.quad([[X-rx*hw,cy-hh,Z-rz*hw],[X+rx*hw,cy-hh,Z+rz*hw],[X-rx*hw,cy+hh,Z-rz*hw],[X+rx*hw,cy+hh,Z+rz*hw]],tallUv(s.tallId),K.glow)
    }
  }else if(s.kind==='column'){
    // Base, drum, the cornice and a little dome; the posters on a band a hair outside the drum.
    const grp=group(t.g,s.x,y,s.z,s.a)
    if(!place(grp,'pillar',{scale:[s.r/.62,1,s.r/.62],foot:()=>.1})){
      cyl(grp,leg,0,.15,0,s.r*2+.16,.3,s.r*2+.16)
      cyl(grp,drum,0,K.body/2,0,s.r*2,K.body,s.r*2)
      cyl(grp,drum,0,K.body+.06,0,s.r*2+.2,.14,s.r*2+.2)
      orb(grp,drum,0,K.body+.22,0,s.r*1.6,.5,s.r*1.6)
    }
    t.props?.push(post(s.x,s.z,s.r,y+K.body))
    const n=6,r=s.r+.012
    s.ids.forEach((id,k)=>{
      const [u0,v0,u1,v1]=tallUv(adTall(id)),a0=s.a+k*Math.PI/2+.04,a1=s.a+(k+1)*Math.PI/2-.04
      for(let j=0;j<n;j++){
        // The angle grows to the right of one looking at the drum from outside, as the poster reads.
        const b0=a0+(a1-a0)*j/n,b1=a0+(a1-a0)*(j+1)/n,p0=[x+Math.cos(b0)*r,z-Math.sin(b0)*r],p1=[x+Math.cos(b1)*r,z-Math.sin(b1)*r]
        g.quad([[p0[0],y+K.y,p0[1]],[p1[0],y+K.y,p1[1]],[p0[0],y+K.y+K.h,p0[1]],[p1[0],y+K.y+K.h,p1[1]]],
          [u0+(u1-u0)*j/n,v0,u0+(u1-u0)*(j+1)/n,v1],K.glow)
      }
    })
  }else if(s.kind==='screen'){
    const grp=group(t.g,s.x,y,s.z,s.a)
    cyl(grp,leg,0,(K.y+.4)/2,0,K.mast*2,K.y+.4,K.mast*2)
    box(grp,0x1d2228,0,K.y+K.h/2,0,K.w+.3,K.h+.3,.5)
    box(grp,0x1d2228,0,K.y-.25,0,1.2,.5,.6)
    t.props?.push(post(s.x,s.z,K.mast,y+K.y+K.h))
    g.picture(x,y+K.y,z,s.a,K.w,K.h,.26,[0,0,1,1],K.glow,true,s.cycle,s.phase)
  }else if(s.kind==='gable'){
    g.picture(x,s.y,z,s.a,s.w,s.h,0,s.tall?tallUv(s.tallId):cellUv(s.id),K.glow,false)
  }else if(s.kind==='blade'){
    const grp=group(t.g,s.x,y,s.z,s.a)
    box(grp,dark,0,s.y+K.h/2,0,K.w+.06,K.h+.06,.05)
    box(grp,leg,-K.w/2-K.out/2,s.y+K.h-.05,0,K.out+.04,.05,.05)
    g.picture(x,y+s.y,z,s.a,K.w,K.h,.03,tallUv(s.tallId),K.glow)
  }
}
// The upright cell of an advert by its id.
const adTall=id=>ads[id].tallId
// The frame and legs (art.js boxes, batched with the tile).
function frame(t,f,x,y,z,a){
  const g=group(t.g,x,y,z,a),bottom=f.y-f.h/2-f.frame/2
  if(place(g,f.kind.toLowerCase(),{foot:()=>.5}))return g // B1825
  for(const u of f.legs)box(g,0x39424f,u,(bottom-.5)/2,0,f.leg,bottom+.5,f.leg)
  box(g,0x2b3442,0,f.y,0,f.w+f.frame,f.h+f.frame,f.frame*.9)
  return g
}
