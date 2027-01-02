import {board as hung} from './boards.js'
import {way} from './room-door.js'
import {T,box,cyl,orb,group,sign,batch,batching,parts,dispose,ink,white} from './art.js'
import {menuFor,meal,label,atCounter} from './eatery.js'
import {looks,lies} from './food-art.js'
import {gather} from './hand-model.js'
import {brandSign} from './brand-sign.js'
import {museum} from './raeapteek-rules.js'
import {serves as ermServes} from './erm-rules.js'
import {typeOf,sizes} from './shop-room-rules.js'
import {shopRooming} from './shop-room-art.js'
import {begin,finish,late} from './build-steps.js'
import {sharer} from './picture-share.js'
import {steps,fault} from './tile-guard.js'
import {place as stand} from './furniture-model.js'
import {counter,shelves,tone} from './furniture-set.js'
import {cells} from './near-cells.js'
import {rehang} from './door-parts.js'
import {plates,lines,sidesOf,board} from './door-plates-rules.js'
import {REACH,boxOf,sourcesOf,current,bare,turn,doorTime,sameDoor,samePlan} from './door-build-rules.js'
import {OnKey} from './on-key.js'
import {serves as castleServes,museum as castleMuseum} from './castle-rules.js'
import {doorOf as kardlaDoor} from './kardla-place.js' // B2378
import {doorOf as hiiuDoor} from './hiiu-place.js'

// Choose an exterior edge of the containing building, or the nearest
// footprint when the registry point is on the pavement. B1737: near(x,z), when given, answers those of the walls that
// may lie within 24 m of a point, in their own order.
export function frontageFor(place,walls,inside,near=null){
  let score=Infinity,door
  for(const b of near?near(place.x,place.z):walls){
    if(!b.line||place.x<b.minX-24||place.x>b.maxX+24||place.z<b.minZ-24||place.z>b.maxZ+24)continue
    const contains=inside(b,place.x,place.z,0)
    for(let i=1;i<b.line.length;i++){
      const x=b.line[i-1][0],z=b.line[i-1][1],dx=b.line[i][0]-x,dz=b.line[i][1]-z,len=Math.hypot(dx,dz)
      if(len<1.6)continue
      const f=Math.max(.8/len,Math.min(1-.8/len,((place.x-x)*dx+(place.z-z)*dz)/(len*len)))
      const X=x+dx*f,Z=z+dz*f,d=Math.hypot(X-place.x,Z-place.z)
      const rank=contains?d:d+100
      if(rank>=score||(!contains&&d>24))continue
      for(let side=-1;side<2;side+=2){
        const nx=side*dz/len,nz=-side*dx/len
        const a=X+nx*1.1,c=Z+nz*1.1
        if(inside(b,X+.1*nx,Z+.1*nz,0)||(near?near(a,c):walls).some(o=>inside(o,a,c,.65)))continue
        door={x:a,z:c,a:Math.atan2(nx,nz)};score=rank;break
      }
    }
  }
  return door
}

// B1737: the walls that may lie within 24 m of a point, of all the tiles. Each tile's are kept by squares as long as
// its list of them is the same one, as long as it was.
const kept=new OnKey(),wide=24.5
const boxAt=b=>{
  if(b.line)return [b.minX-wide,b.maxX+wide,b.minZ-wide,b.maxZ+wide]
  const r=(Math.abs(b.w)+Math.abs(b.d))/2+wide
  return [b.x-r,b.x+r,b.z-r,b.z+r]
}
function wallsAt(solids,x,z){
  let k=kept.get(solids)
  if(!k||k.n!==solids.length)kept.set(solids,k={n:solids.length,near:cells(solids,boxAt)})
  return k.near(x,z)
}
export const nearWalls=tiles=>(x,z)=>{
  const out=[]
  for(const t of tiles)if(t.solids.length)for(const b of wallsAt(t.solids,x,z))out.push(b)
  return out
}
// Where the doors of a tile's places are: {x,z,a,y,places}, or {x,y,z,places,info} for a point without a mapped
// building. One place a step.
export function* planDoors(town,places,near,inside){
  const plan=[]
  for(const place of places){
    if(place.id===museum)continue // B1473: Raeapteek's own door (shop-art.js) serves this house
    if(ermServes(place))continue // B1613: Eesti Rahva Muuseum's own doors (erm.js) serve it and its theatre
    const door=castleServes(place)?{...castleMuseum}:kardlaDoor(place)||hiiuDoor(place)||frontageFor(place,null,inside,near) // B2276: in the castle's yard
    const same=door&&plan.find(o=>!o.info&&Math.hypot(o.x-door.x,o.z-door.z)<2.2)
    if(same)same.places.push(place)
    else if(door)plan.push({...door,y:town.height(door.x,door.z),places:[place]})
    // A point without a mapped building still has a source card.
    else plan.push({x:place.x,y:town.height(place.x,place.z),z:place.z,places:[place],info:true})
    yield
  }
  // B1969: on which sides of a shared door its places' name plates have room.
  for(const d of plan)if(d.places.length>1){
    d.sides=sidesOf(d,(x,z)=>near(x,z).some(b=>inside(b,x,z,.1))||plan.some(o=>o!==d&&Math.hypot(o.x-x,o.z-z)<1.5))
    yield
  }
  return plan
}
// The shut door's frame, leaf, window and knob, and an information post: [shape, colour, x,y,z, w,h,d] from the door's
// point, its front to +z.
const leaf=[['box',0x125967,0,1.22,-.97,1.56,2.44,.19],['box',0x56cabb,0,1.25,-.86,1.26,2.23,.064],
  ['box',0x173b4d,0,1.73,-.81,1.06,.98,.06],['orb',0xffd57a,.41,.92,-.78,.17,.17,.17]]
const post=[['box',ink,0,1,0,.09,2,.09]]
const piece=new T.Object3D(),whole=new T.Matrix4(),tint=new T.Color()
// B1969: the name plates of a door that several places share, on a board beside it (door-plates.js).
function* nameplates(at,d){
  const list=plates(d.places.length,d.sides),rows=new Map()
  for(const q of list)rows.set(q.side,(rows.get(q.side)||0)+1)
  for(const [side,n] of rows){
    const o=group(at,side*board.x,0,board.z,-side*board.turn),low=board.top-(n-1)*board.gap-.23
    box(o,0x2a2f35,0,(low+board.top+.23)/2,-.05,board.w+.12,board.top+.23-low,.06)
    for(const x of [-.5,.5])box(o,0x2a2f35,x,low/2,-.05,.06,low,.06)
  }
  for(const [i,q] of list.entries()){
    const o=group(at,q.x,q.y,q.z,q.a),text=lines(d.places[i].name)
    box(o,0x103b45,0,0,0,board.w,board.h,.03)
    for(const [k,t] of text.entries()){
      yield // B1982: a sign a step
      sign(o,t,0,text.length>1?.075-k*.15:0,.018,Math.min(board.w-.06,.3+t.length*.085),text.length>1?.145:.2,'#103b45','#b8fff0')
    }
  }
}
function* signed(at,d){
  const place=d.places[0]
  if(d.info)hung(at,'i',1.05,2.35,-.5,.6,.6,'#125967','#ffffff',{a:Math.PI/2,post:'',wood:0x103b45})
  else brandSign(at,place,0,place.sign?2.86:2.75,-.81,3.8,place.sign?.74:.53,'#103b45','#b8fff0')
  if(d.places.length>1)yield* nameplates(at,d)
}
// The still doors of a plan in one group, not in the scene yet, and for each its shut parts: a door a step, then the
// signs' merging. The parts go straight into the two meshes batch() would make of them.
export function* hangDoors(g,plan){
  const n={box:0,orb:0},shuts=[]
  for(const d of plan)for(const [shape] of d.info?post:leaf)n[shape]++
  const meshes={}
  for(const shape of ['box','orb'])if(n[shape]){g.add(meshes[shape]=parts(shape,n[shape]));n[shape]=0}
  for(const d of plan){
    const at=group(g,d.x,d.y,d.z,d.a||0)
    at.updateMatrix()
    // B1529: the shut door's parts, so a room built behind it (interiors.js) can take them away for its open one.
    const shut={parts:[]}
    for(const [shape,colour,x,y,z,w,h,deep] of d.info?post:leaf){
      piece.position.set(x,y,z);piece.scale.set(w,h,deep);piece.updateMatrix()
      const mesh=meshes[shape],i=n[shape]++
      mesh.setMatrixAt(i,whole.multiplyMatrices(at.matrix,piece.matrix));mesh.setColorAt(i,tint.set(colour))
      shut.parts.push({mesh,i})
    }
    shuts.push(d.info?null:shut)
    yield* steps({g:at},'ukse silt '+d.places[0].name,signed(at,d),{where:d})
    yield
  }
  yield* batching(g)
  // What is left stands still: its matrices are made once. The holders of the merged signs go.
  for(const o of [...g.children])if(o.isGroup&&!o.children.length)o.removeFromParent()
  g.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false})
  return shuts
}

// B1737: a tile's doors used to be made all in one frame, some 70 with their signs (100 ms and more in the Old Town),
// and again each time a tile near by came, went or was rebuilt. Now they are made a few steps a frame, one tile at a
// time, and what stands stays until the new is complete. Worked out again and found the same, nothing is made; if some
// changed, the others go on being the same doors, so that whoever holds one (a room, a shutter, a leaf) need not start
// over. Only a door's seam (interiors.js) is measured again whenever the walls round it are new.
const mine=sharer(2) // B1982: their part of what the rare jobs may take of a picture
let job=null,last=0,hurry=false // hurry: a tile without its doors is by the player
export const doorStats={planned:0,made:0,kept:0,steps:0,longest:0}
let usual=0 // B1982: the ms a long step takes here, most of them a sign to paint: one more is not begun where it would not fit
function* work(town,t,inside){
  const plan=yield* planDoors(town,t.places,nearWalls([...town.tiles.values()]),inside)
  doorStats.planned++
  if(samePlan(plan,t.doors)){
    doorStats.kept++
    t.doors.forEach((d,i)=>{d.places=plan[i].places})
    return null
  }
  const g=job.g=new T.Group(),shuts=yield* hangDoors(g,plan)
  doorStats.made++
  return {g,plan,shuts}
}
const drop=()=>{if(job.g)dispose(job.g);job=null}
// A few steps of the work, every frame after the tiles' builder has had its time.
export function makeDoors(town){
  const building=town.sharing?.(!!job&&!job.done)
  const start=performance.now(),gap=start-last
  last=start
  if(!job||job.done)return
  let time=doorTime({near:hurry,building,gap})
  if(!hurry&&!(time=mine.part(time)))return // B1982
  let at=start
  try{
    do{
      begin();const {done,value}=job.work.next(),now=performance.now()
      const took=now-at;doorStats.steps++;doorStats.longest=Math.max(doorStats.longest,took);at=now;usual=Math.max(took,usual*.9)
      if(done){job.done=true;job.made=value}
    }while(!job.done&&at-start+(hurry?0:Math.min(usual,time*.75))<time)
    mine.done(at-start)
  }catch(e){fault(job.t,'uksed',e);job.t.doorSources=job.sources;drop()}
}
// The new doors take the place of the old in the step that rooms, leaves and shutters look at them in (main.js onUi).
function swap({t,made,sources}){
  t.doorSources=sources
  if(!made)return
  const old=new Map((t.doors||[]).map(d=>[d.x+','+d.z,d])),before=t.entryGroup
  t.doors=made.plan.map((d,i)=>{
    const was=old.get(d.x+','+d.z),shut=made.shuts[i]
    if(!was||!sameDoor(d,was))return d.info?d:{...d,shut}
    was.places=d.places;was.sides=d.sides
    if(shut)rehang(was,shut)
    return was
  })
  t.entryGroup=made.g;t.dynamic.add(made.g)
  if(before)dispose(before)
}

export function entrances(town,p,inside){
  let closest,range=2.4,next=null,best=Infinity,alive=false
  const tiles=town.tiles
  for(const t of tiles.values())if(t===job?.t)alive=true
  if(job&&(!alive||job.t.places!==job.places))drop()
  if(job?.done){swap(job);job=null}
  hurry=false
  for(const t of tiles.values()){
    if(!t.built||!t.places?.length){
      if(t.entryGroup){dispose(t.entryGroup);t.entryGroup=null;t.doors=[];t.doorSources=null}
      continue
    }
    if(Math.abs(t.x-p.x)>REACH||Math.abs(t.z-p.z)>REACH)continue
    // B1385: again only when the houses near its places have changed, and one tile at a time.
    if(t.placeBox?.places!==t.places){t.placeBox=boxOf(t.places);t.doorSources=null}
    if(!current(t,tiles.values(),t.doorSources)){
      if(!current(t,tiles.values(),t.seamSources)){
        t.seamSources=sourcesOf(t,tiles.values())
        if(t.doors)for(const d of t.doors)d.seam=undefined
      }
      hurry||=bare(t,p.x,p.z)
      const soon=turn(t,p.x,p.z)
      if(!job&&soon<best){best=soon;next=t}
    }
    if(!t.doors)continue
    for(const door of t.doors){
      const d=Math.hypot(door.x-p.x,door.z-p.z)
      if(d<range&&Math.abs(door.y-p.y)<2){range=d;closest=door}
    }
  }
  if(next){job={t:next,places:next.places,sources:sourcesOf(next,tiles.values()),work:null,g:null,done:false,made:null};job.work=work(town,next,inside)}
  return closest
}
// B1453: what E does at a door from entrances(). One place is entered at once, a door that
// several places share has their name plates to look at (door-plates.js), and an information post shows its record.
export const doorway=door=>door.info?'info':door.places.length>1?'choose':'enter'

// B1529: open, the room stands in its house in the city (interiors.js): the front wall has the street door's opening
// instead of a painted door, the floor ends at the facade and the room is h metres tall, as low as the house allows.
// B1740: a kind of place whose whole room another module builds: kind -> fn(w,place,{open,h}) (crew-hideout.js).
export const rooms={}
export const furnish=(w,place,menu,how)=>finish(furnishing(w,place,menu,how))
// B1837: the same with pauses, for a room built behind its door in the city (interiors.js).
export function* furnishing(w,place,menu,{open=false,h=7,size}={}){
  if(rooms[place.kind])return rooms[place.kind](w,place,{open,h})
  // B1442: a shop from the map has a room of its own kind and size (shop-room-art.js).
  if(typeOf(place))return yield* shopRooming(w,place,{open,h,size})
  const g=w.root,kind=place.kind,club=kind==='ooklubi',dark=club||kind==='kino'
  const office=kind==='tootukassa' // B1698: pale walls and a blue-grey trim
  const color=dark?0x342551:office?0xe8ebe6:0xe9ba83,trim=dark?0xe362b0:office?0x23475c:0x157679
  box(g,dark?0x20203a:office?0x9aa3a6:0xbf865f,0,-.12,open?-.1:0,15,.24,open?15.7:16)
  for(const d of [-1,1]){
    w.wall(7*d,0,.4,15,h,color)
    if(open&&d>0){
      // Both sides of the opening, 1.6 m wide, and the wall over it; their solids are the room's (interior-rules.js front).
      for(const s of [-1,1])box(g,color,s*4,h/2,7.5,6.4,h,.4)
      box(g,color,0,(2.5+h)/2,7.5,1.6,h-2.5,.4)
    }else w.wall(0,7.5*d,14,.4,h,color)
    box(g,trim,7*d,Math.min(3.65,h-.6),0,.5,.22,14.8)
    for(let i=0;i<5;i++){
      const z=-5.4+i*2.7
      box(g,ink,6.76*d,2,z,.17,2.56,2.22)
      box(g,dark?0x975da2:0xbce7ed,6.65*d,2,z,.08,2.28,1.98)
      box(g,trim,6.56*d,2,z,.12,2.36,.1)
    }
  }
  box(g,color,0,h-.09,0,14,.2,15)
  for(let z=-5.8;z<6.8;z+=3)for(const x of [-3.4,3.4])box(g,0xfffbe8,x,h-.21,z,1.6,.05,.3) // B1222: its lamps, where near-light-rules.js has them
  if(!open)way(w,0,7.3,Math.PI,{half:1,high:2.6,frame:trim,leaf:0x56cabb,glass:0x173b4d,label:''})
  sign(g,'TÄNAVALE',0,3.25,7.06,3,.54,'#12565a').rotation.y=Math.PI
  if(late())yield // B1982: every new sign draws its letters and reads them back
  brandSign(g,place,0,Math.min(3.8,h-.7),-7.12,place.sign?6:8,place.sign?1.15:.95,'#14283b','#ffe6ab')
  if(late())yield
  if(club){
    const panels=[]
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)
      panels.push(box(g,[0x382365,0x9652ed,0xe34988,0x39bad8][(i+j+8)%4],i,.015,j,.96,.04,.96))
    w.wall(0,-5,6,1,1.2,ink)
    for(const x of [-4,4]){
      w.wall(x,-5,1.45,1.6,2.8,ink)
      for(const y of [.8,2])orb(g,trim,x,y,-4.18,1.03,1.03,.22)
    }
    const ball=orb(g,0xacf4ff,0,Math.min(4.7,h-.85),0,1.5,1.5,1.5)
    return t=>{ball.rotation.y=t;panels.forEach((m,i)=>m.visible=(Math.floor(t*2)+i)%5!==0)}
  }
  if(['kino','teater','kontserdimaja','kultuurikeskus'].includes(kind)){
    box(g,white,0,1.94,-7,8,2.54,.12)
    w.wall(0,-5,10,3,.3,trim)
    for(const side of [-1,1])for(let i=0;i<4;i++){
      w.wall(3*side,i*1.65-1,4.3,.73,.6,null)
      for(const u of [-1,0,1])stand(g,'booth',{x:3*side+u*1.434,z:i*1.65-.93,a:Math.PI,scale:[1.103,1.14,1.3],colours:{base:0x1d1a26,frame:0x5c2338,seat:0xb23c58,trim:0xd9a45f}})
    }
  }else if(kind==='muuseum'||kind==='raamatukogu'){
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=side*3.7,z=i*2.75-4.6
      w.wall(x,z,2.6,.94,1,kind==='muuseum'?trim:null)
      if(kind==='muuseum')orb(g,[0xf9725d,0xffd453,0x4654af,0x665253][i],x,1.82,z,1.4,1.7,.91)
      else shelves(g,x,z,2.6,1.8,1,{two:true,levels:[.36,.82,1.28],frame:0x7a4a2b,goods:(o,u,y,d,k)=>{
        const c=[0x721836,0xe89228,0x14283b,0x2f6f5c],n=Math.round(u*5)+i+k+99
        stand(o,'books',{x:u+.07,y,z:d,scale:[1,1.3+.1*(n%3),1.2],colours:{paper:c[n%4],band:c[(n+1)%4],paper2:c[(n+2)%4]}});return n%5?.21:.34
      }})
    }
  }else{
    w.wall(0,-4.8,8,1.3,1.1,null)
    const top=menu?0x905331:0xeae3d6,bar=counter(g,0,-4.8,8.06,1.4,1.12,{body:trim,top,trim:0xfac978,till:menu?1.3:3.1})
    // B908: OSM places by the stations get a counter of their own kind.
    if(menu){
      for(const s of [-1,1])stand(bar,s<0?'coffee':'bread',{x:s*3.62,y:1.12,z:-.05,a:s<0?0:1.57})
      for(const [i,key] of menu.entries()){
        if(late())yield
        const x=(i-1)*2.6,item=meal(key),sample=group(g,x,1.12,-4.57)
        cyl(g,white,x,1.14,-4.57,.82,.04,.82)
        sample.scale.setScalar(1.55)
        looks[item.look](sample,1);if(lies(item.look))sample.rotation.x=Math.PI/2
        const bounds=new T.Box3().setFromObject(sample)
        sample.position.y+=1.16-bounds.min.y
        sign(g,item.name,x,2.1,-5.18,2.52,.46,'#123b3a','#fff3c9')
        box(g,trim,x,1.61,-5.21,.04,.98,.04)
      }
      gather(g) // B1826: the dishes of the counter in one draw
    }else sign(g,{majutus:'VASTUVÕTT',pood:'KASSA',apteek:'APTEEK',pank:'KLIENDID',post:'PAKID',vald:'INFO',kool:'INFO',kirik:'KÜÜNLAD',tootukassa:'LETT 1'}[kind]||'KOHV',office?-1.9:0,1.6,-4.82,2.4,.58)
    for(const side of [-1,1])for(const z of [-1,3]){
      const x=side*3.7
      w.wall(x,z,1.9,1.2,.87,null);stand(g,'pubtable',{x,z})
      for(const d of [-1,1]){w.wall(x,z+d*1.1,1.2,.64,.5,null);stand(g,'bench',{x,z:z+d*1.1,colours:{seat:trim,seam:tone(trim,.75)}})}
      stand(g,'potted',{x,y:.94,z,a:x+z,scale:1.1})
    }
  }
  yield* batching(g)
}

// B893: features furnish a place's room further: fn(w,place) gives {tick(now)→text,exit()} or nothing.
export const extras=[]
export function visit(place){
  const menu=menuFor(place)
  let animate,world,more=[]
  return {id:'place-'+place.id,shell:{place,size:typeOf(place)&&(typeOf(place).sizes||sizes)[0]},manifest:{name:place.name,peaceful:true}, // B1222: shell for near-light.js
   canDress:()=>!!typeOf(place)?.dress,
    enter(w){world=w;w.warp((w.net.id%5-2)*.7,5.5);animate=furnish(w,place,menu);more=extras.map(f=>f(w,place)).filter(Boolean)},
    tick(){
      const now=world.now()/1000
      animate?.(now)
      const {x,z}=world.p,key=atCounter(menu,x,z),said=more.map(m=>m.tick?.(now)).filter(Boolean)
      if(key)world.prompt('E',label(key),()=>world.eat?.(key))
      return [place.type+(menu?' · vali leti ees liikudes · E telli · F söö või joo':''),...said,'uks viib tänavale','X lahku'].join(' · ')
    },
    exit(){more.forEach(m=>m.exit?.());more=[];world=animate=null}
  }
}
