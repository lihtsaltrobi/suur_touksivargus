import {T,cyl} from './art.js'
import {post} from './props-rules.js'
import {thing,stand} from './thing-rules.js'
import {late} from './build-steps.js'
import {underDeck} from './grades.js'
import {walkWidth} from './kerb-rules.js'
import {POST,PICTURE,pack,keyOf,sizeOf,junctionsOf,unnamed,cornersOf,boardsAt,byCrossing} from './street-name-rules.js'
import {paper,brief,sending} from './paper.js'
import {hanger} from './hung.js'
import {anyAt,thingBy,rowBy} from './shapes.js'
import {inTheWay,onTrack} from './track-way.js' // B2139
import {waysBy} from './squares-rules.js'
import {harbourGround} from './ferry-harbour-rules.js'

// The small map's label widths: measuring them was most of the time its names took.
const widths=new Map(),offers=[]
export function mapNames(c,tiles,X,Y,large){
  const {width:w,height:h}=c.canvas,used=new Set(),boxes=[],choices=[]
  // B1982: the records are kept from one drawing to the next; most names are off the map.
  let n=0
  function offer(p,name){
    if(!name)return
    const x=X(p[0],p[1]),y=Y(p[0],p[1])
    if(!(x>0&&x<w&&y>16&&y<h-16))return
    const r=Math.hypot(x-w/2,y-h/2)
    if(large||r<w/2-20){const o=offers[n++]??={x:.5,y:.5,r:.5,name:''};o.x=x;o.y=y;o.r=r;o.name=name;choices.push(o)}
  }
  for(const t of tiles.values()){
    for(let i=0;i<t.names.length;i++)offer(t.names[i],t.names[i][2])
    if(!t.names.length)for(let i=0;i<t.ways.length;i++)if(t.ways[i].name)offer(t.ways[i].line[0],t.ways[i].name)
  }
  c.save()
  c.font=large?'700 14px DM':'800 21px DM';c.textAlign='center';c.textBaseline='middle'
  c.lineWidth=large?4:6;c.lineJoin='round';c.strokeStyle='#1a2a3a';c.fillStyle='#fffbeb'
  for(const {x,y,name} of choices.sort((a,b)=>a.r-b.r)){
    if(used.has(name))continue
    let wide=large?undefined:widths.get(name)
    if(wide===undefined){
      wide=c.measureText(name).width
      if(!large&&globalThis.document?.fonts?.status==='loaded'){if(widths.size>2000)widths.clear();widths.set(name,wide)}
    }
    const half=wide/2+6
    if(x<half||x>w-half)continue
    if(!large&&Math.hypot(Math.abs(x-w/2)+half,y-h/2)>w/2-17)continue
    if(Math.abs(x-w/2)<half+24&&Math.abs(y-h/2)<(large?28:43))continue
    if(boxes.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<(large?21:34)))continue
    c.strokeText(name,x,y);c.fillText(name,x,y)
    boxes.push({x,y,half});used.add(name)
    if(used.size>=(large?32:3))break
  }
  c.restore()
}

// walk(way): how far past a carriageway's edge its pavement runs: with it the post stands behind the pavement (B1771).
export function safePost(t,x,z,inside,distance,walk=null,verge=2.25){
  if(Math.abs(x-t.x)>145||Math.abs(z-t.z)>145||Math.hypot(x,z)<35)return false
  if(anyAt(t.solids,x,z,1.3)||inTheWay(t,x,z,.7))return false
  let curb=false
  for(let i=0;i<t.ways.length;i++){
    const way=t.ways[i],line=way.line,width=way.width
    if(width<3)continue
    const past=walk?walk(way):0
    const clearance=distance(line,x,z,width/2+past+Math.max(1.05,verge)+.01)-width/2 // B1982: of one further off no more is asked
    if(clearance<1.05+past)return false
    if(clearance<=verge+past)curb=true
  }
  return curb
}

// B1763: the posts at the junctions where no wall says the names (street-name-rules.js), then by the t.names samples of a
// street that has its name nowhere near, and the houses' signs (t.plates, house-signs.js), all in one mesh. streets: the
// network of the tile's streets with those beyond it (traffic.js); t.signed gets every sign's place for the checks.
export function* streetSigns(t,inside,distance,streets=null){
  const signs=[],posts=[]
  t.posts=posts
  // B1771: by a viaduct (within 40 m) no name stands under the deck or against its ramp's wall, nor on the asphalt of the
  // pavement at the road's edge: behind the pavement, or, where that is taken, nowhere.
  const grades=t.grid&&t.grades?.length?t.grades:null,behind=w=>w.width>=6?walkWidth(w)-.8:0
  const lights=(t.signals||[]).flatMap(s=>[...(s.arms||[]).map(a=>a.pole).filter(Boolean),...s.walks||[]])
  const byProp=(l,x,z)=>{if(l)for(let i=0;i<l.length;i++)if(Math.abs(l[i].x-x)<1.2&&Math.abs(l[i].z-z)<1.2)return true;return false}
  const onPath=(l,x,z)=>{for(let i=0;i<l.length;i++)if(l[i].width<3&&distance(l[i].line,x,z,3)<l[i].width/2+.25)return true;return false}
  const busy=(x,z)=>thingBy(lights,x,z,1.2)||byProp(t.props,x,z)||byCrossing(t.crossWalks,x,z)||onPath(waysBy(t.ways,x,z),x,z)||harbourGround(x,z) // B2320: a post stood in the way to the ferry
  // A post at x, z with its boards.
  const stake=(x,z,boards,top)=>{
    const y=t.height(x,z)
    const q=stand(t,thing('sign',x,y,z),[cyl(t.g,0x38435a,x,y+top/2-.06,z,.088,top,.088)],post(x,z,.1,y+top+.1)) // B936, B1384
    boards.forEach((b,k)=>signs.push({...b,kind:'post',y:y+b.y,post:true,thing:q,first:!k,boards:boards.length}))
    posts.push([x,z])
  }
  if(streets){
    const walls=t.plates.filter(p=>p.street)
    yield
    for(const j of junctionsOf(streets)){
      if(late())yield
      if(posts.length>=POST.most)break
      if(Math.round(j.x/300)*300!==t.x||Math.round(j.z/300)*300!==t.z||!unnamed(j,walls).length)continue
      if(posts.some(([x,z])=>Math.hypot(x-j.x,z-j.z)<POST.apart+j.r))continue
      const viaduct=!!grades&&underDeck(grades,j.x,j.z,40)
      for(const spot of cornersOf(j)){
        if(late())yield
        if(Math.max(Math.abs(spot.x-t.x),Math.abs(spot.z-t.z))>POST.edge||viaduct&&underDeck(grades,spot.x,spot.z,2.5)||!safePost(t,spot.x,spot.z,inside,distance,viaduct?behind:null,POST.verge)||busy(spot.x,spot.z))continue
        const boards=boardsAt(j,spot)
        // Their far ends clear of the walls and not out over a carriageway.
        if(!boards.length||boards.some(b=>[[2*b.x-spot.x,2*b.z-spot.z]].some(([x,z])=>anyAt(t.solids,x,z,.25)||onTrack(t,x,z)||t.ways.some(w=>w.width>=3&&distance(w.line,x,z,w.width)<w.width/2+.2))))continue
        stake(spot.x,spot.z,boards,POST.top);break
      }
    }
  }
  next:for(const [a,b,text,angle] of t.names){
    if(late())yield
    if(posts.length>=POST.most||rowBy(posts,a,b,39))continue
    // B1763: not where its name is on a post or a wall nearby.
    if(signs.some(s=>s.text===text&&Math.hypot(a-s.x,b-s.z)<70)||t.plates.some(s=>s.street===text&&Math.hypot(a-s.x,b-s.z)<45))continue
    const nx=Math.sin(angle),nz=Math.cos(angle)
    const viaduct=!!grades&&underDeck(grades,a,b,40)
    for(const offset of viaduct?[7,8,6,9,10,11,12]:[5,4,6,7,8,9])for(const side of [1,-1]){
      const x=a+side*nx*offset,z=b+side*nz*offset
      if(viaduct&&underDeck(grades,x,z,2.5)||!safePost(t,x,z,inside,distance,viaduct?behind:null)||busy(x,z))continue
      const s=sizeOf('post',text)
      stake(x,z,[{text,w:s.w,h:s.h,rows:s.rows,x,z,y:2.64,nx,nz}],2.85);continue next
    }
  }
  for(const p of t.plates)signs.push(p)
  if(!signs.length)return
  yield* drawNames(t,signs)
}
// B1982: that picture, painted in steps on the page, and the mesh over it.
function* painting(canvas,{W,H,cells}){
  const c=canvas.getContext('2d'),px=PICTURE.px
  c.fillStyle='#185190';c.fillRect(0,0,W,H) // the gaps too: no other colour bleeds in from afar
  c.textAlign='center';c.textBaseline='alphabetic'
  for(const {x,y,w,h,rows} of cells){
    if(late())yield
    const line=Math.max(2,Math.round(h*.045)),off=line*1.6
    c.lineWidth=line;c.strokeStyle='#fef8e4';c.strokeRect(x+off,y+off,w-2*off,h-2*off)
    c.fillStyle='#fff'
    for(const r of rows){c.font='bold '+Math.round(r.em*px)+'px Arial, Helvetica, sans-serif';c.fillText(r.t,x+w/2,y+h/2-r.y*px+r.em*px*.36,w-off*3)}
  }
}
const hang=hanger('names',(t,geo,more)=>{
  const map=new T.CanvasTexture(more.canvas),again=()=>{for(const _ of painting(more.canvas,more));}
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  brief([map],again) // B1982
  // A sign lies close on its wall: drawn as if a little nearer, so the wall never shows through from afar.
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8}))
  mesh.name='street-signs';mesh.userData.own=true;t.g.add(mesh);return mesh
},function*(more){more.canvas=paper(more.W,more.H);yield* painting(more.canvas,more);yield},mesh=>sending(mesh.material.map))
// All the signs of a tile as one mesh over one picture: each different sign once in it, sharp at arm's length (PICTURE.px).
// Front and back of a post's board use opposite tangents so text reads correctly from both pavements.
function signFace({x,y,z,nx,nz,w,h,post},cell,side,f,W,H,xyz,uv,indices){
  const n=f*4,out=post?.055:0
  for(let j=0;j<4;j++){
    const u=j&1?1:-1,v=j&2?1:-1,p=(n+j)*3,q=(n+j)*2
    xyz[p]=x+side*(nx*out+u*nz*w/2);xyz[p+1]=y+v*h/2;xyz[p+2]=z+side*(nz*out-u*nx*w/2)
    uv[q]=(cell.x+cell.w/2+u*(cell.w/2-.5))/W;uv[q+1]=1-(cell.y+cell.h/2-v*(cell.h/2-.5))/H
  }
  const i=f*6;indices[i]=n;indices[i+1]=n+1;indices[i+2]=n+2;indices[i+3]=n+2;indices[i+4]=n+1;indices[i+5]=n+3
}
function* drawNames(t,signs){
  const {at,w:W,h:H}=pack(signs)
  // B2302: written straight into lists of the right length.
  let faces=0;for(let i=0;i<signs.length;i++)faces+=signs[i].post?2:1
  const xyz=new Float32Array(faces*12),uv=new Float32Array(faces*8),indices=new (faces*4>65535?Uint32Array:Uint16Array)(faces*6)
  for(let i=0,f=0;i<signs.length;i++){
    if(late())yield
    const s=signs[i],cell=at.get(keyOf(s))
    if(s.first)s.thing.plate={from:f*4,count:8*s.boards}
    signFace(s,cell,1,f++,W,H,xyz,uv,indices)
    if(s.post)signFace(s,cell,-1,f++,W,H,xyz,uv,indices)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(indices,1));geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  const mesh=yield* hang(t,geo,{W,H,cells:[...at.values()].map(({x,y,w,h,s})=>({x,y,w,h,rows:s.rows}))})
  for(const s of signs)if(s.first)s.thing.plate.mesh=mesh
  t.signed=signs.map(({x,y,z,nx,nz,w,h,text,street,post,kind})=>({x,y,z,nx,nz,w,h,text,street:post?text:street,post:!!post,kind}))
}
