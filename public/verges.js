import {roadGround} from './ice-road-rules.js' // B2379
import {growing,species,quarter} from './grove.js'
import {plantings,roadside,classAt,FOREST,PARK} from './landcover-rules.js'
import {KINDS,CLEAR,ROW,REACH,SHORE,LOT,CAP,sapling,choose,settingOf,placeOf,streetSpot,rowSeed,isFill,parkShare,limit,shrubs} from './tree-rules.js'
import {tagsOf} from './ads-rules.js'
import {labelsAt} from './areas.js'
import {walkWidth} from './kerb-rules.js'
import {late} from './build-steps.js'
import {halfAt} from './street-edge-rules.js' // B1745
import {now} from './season.js'
import {box,cyl,spire,group,sign} from './art.js'
import {waterbed} from './sea.js'
import {post,slab,toWorld} from './props-rules.js'
import {seat} from './bench-rules.js'
import {thing,stand,keep,chance} from './thing-rules.js'
import {strewn} from './breakables-rules.js'
import {benchLooks,binLooks,furnitureLook,furnitureReach,nudge} from './repeat-rules.js'
import {levelOn,benchFeet,FOOT} from './contact-rules.js'
import {place,shaft,modelled} from './street-model.js' // B1825
import {stoneAt,pit} from './stone-ground-rules.js'
import {among} from './roadway.js'
import {anyAt,nearer,rowBy} from './shapes.js'
import {inTheWay,trackAt} from './track-way.js' // B2139
import {solidsBy,waysBy} from './squares-rules.js'

// An even share of a list, so a full tile thins out instead of leaving its last areas bare.
export const thin=(list,cap)=>list.length<=cap?list:Array.from({length:cap},(_,i)=>list[Math.floor(i*list.length/cap)])

// 0 lamp (head towards +z), 1 bench (back at +x), 2 bin; also the Jõgeva square's (B1431). B1287: look picks the
// paint of a bench or bin (repeat-rules.js), 0 the one of before.
// B1284: drops, how far the ground lies below each foot on a slope (contact-rules.js levelOn: a bench's four feet in
// benchFeet order, a bin's one), so the foot reaches down to it.
export function furnish(g,kind,look=0,drops=[]){
  const frame=0x304353,down=k=>drops[k]>FOOT?drops[k]:0
  // B1825: the models of Blender; without their file the boxes and posts below.
  if(kind===0&&place(g,'lamp',{foot:drops[0]&&(()=>down(0))}))return
  if(kind===1){
    const [seat,back,top]=benchLooks[look]||benchLooks[0]
    if(place(g,'bench',{colours:{seat,back,top},foot:drops.length&&((x,z)=>down((z>0?2:0)+(x>0?1:0)))}))return
  }
  if(kind===2){
    const [body,rib,lid,timber]=binLooks[look]||binLooks[0]
    if(place(g,timber?'bintimber':'binround',{colours:timber?{slat:rib,lid,frame:body}:{shell:body,rib,lid},foot:drops[0]&&(()=>down(0))}))return
  }
  if(kind===0){
    cyl(g,frame,0,2.7,0,.115,5.4,.115)
    cyl(g,frame,0,.37,0,.22,.74,.22)
    cyl(g,0x697582,0,.1,0,.32,.2,.32)
    box(g,frame,0,5.41,.2,.118,.12,.58).rotation.x=-.48
    box(g,frame,0,5.53,.61,.12,.12,.47)
    box(g,frame,0,5.41,.89,.12,.12,.34).rotation.x=.74
    cyl(g,frame,0,5.26,1,.54,.15,.54)
    cyl(g,0xffe68c,0,5.17,1,.43,.06,.43)
  }else if(kind===1){
    for(const z of [-.68,.68]){
      box(g,frame,0,.43,z,.54,.07,.095)
      for(const d of [-1,1]){
        box(g,frame,d*.18,.22,z,.07,.44,.09).rotation.z=d*.22
        box(g,frame,d*.22,.05,z,.13,.1,.14)
        const drop=drops[(z>0?2:0)+(d>0?1:0)]||0
        if(drop>FOOT)box(g,frame,d*.22,.01-drop/2,z,.11,drop+.02,.12)
      }
      box(g,frame,.24,.63,z,.08,.68,.09)
    }
    const [seat,back,top]=benchLooks[look]||benchLooks[0]
    for(let i=0;i<3;i++)box(g,seat,i*.18-.18,.51,0,.16,.09,1.82)
    for(let i=0;i<3;i++){
      const y=.67+i*.13
      box(g,i===2?top:back,.21,y,0,.08,.113,1.82)
      for(const z of [-.68,.68])box(g,frame,.167,y,z,.014,.028,.028)
    }
  }else{
    const [body,rib,lid]=binLooks[look]||binLooks[0]
    cyl(g,body,0,.4,0,.54,.8,.54)
    cyl(g,frame,0,.085,0,.59,.17,.59)
    if(drops[0]>FOOT)cyl(g,frame,0,.01-drops[0]/2,0,.57,drops[0]+.02,.57)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      box(g,rib,.27*Math.sin(a),.44,.27*Math.cos(a),.07,.59,.037).rotation.y=a
    }
    cyl(g,0x172b32,0,.81,0,.51,.12,.51)
    for(const z of [-.23,.23])box(g,frame,0,.86,z,.06,.23,.05)
    cyl(g,lid,0,.96,0,.62,.08,.62)
  }
}

// B1200: a loose thing on the ground of group g, and the box of it that is in the way of a car (things.js knock()).
export function strew(g,kind,x,y,z,a){
  if(kind==='cone'){
    box(g,0xf05a19,0,.02,0,.4,.04,.4)
    spire(g,0xf05a19,0,.34,0,.3,.62,.3)
    cyl(g,0xf2f1ea,0,.4,0,.2,.1,.2)
    return post(x,z,.18,y+.65)
  }
  if(kind==='box'){
    box(g,0xb38552,0,.2,0,.5,.4,.42)
    box(g,0xd9c08e,0,.402,0,.5,.012,.09)
    // In the way up to .55 m: a car climbs no more than a kerb (physics.js), so a lower box would pass under it.
    return slab(x,z,.5,.42,y+.55,a)
  }
  if(kind==='crate'){
    box(g,0x8e6034,0,.21,0,.6,.42,.4)
    for(const h of [.1,.24,.38])box(g,0x6a4424,0,h,0,.615,.035,.415)
    return slab(x,z,.6,.4,y+.55,a)
  }
  if(kind==='barrier'){ // B2388: two boards on two feet, across its own z
    for(const u of [-.95,.95]){box(g,0x2b2b2e,u,.04,0,.09,.08,.5);box(g,0x3a3a3e,u,.5,0,.05,.92,.05)}
    box(g,0xffffff,0,.86,0,2.1,.24,.045);box(g,0xffffff,0,.42,0,2.1,.14,.045)
    for(const u of [-.84,-.42,0,.42,.84])box(g,0xd42a1e,u,.42,0,.2,.142,.05)
    for(const turn of [0,Math.PI])sign(g,'REMONT',0,.86,turn?-.026:.026,2.04,.22,'#d42a1e','#ffffff').rotation.y=turn
    return slab(x,z,2.1,.3,y+.98,a)
  }
  // A white plastic café chair, its back at +z.
  const white=0xe9e5da
  for(const u of [-.18,.18])for(const v of [-.18,.18])cyl(g,white,u,.22,v,.04,.44,.04)
  box(g,white,0,.45,0,.44,.04,.44)
  box(g,white,0,.7,.2,.44,.42,.035)
  return slab(x,z,.46,.46,y+.9,a)
}

// A cell as one number: 4194304 of them either way, more than any map has.
const keyOf=(i,j)=>i*4194304+j
export function vergeDetails(...all){for(const _ of growVerge(...all));}
// B1385: the same, stopping at every yield so that the work can be spread over several frames.
export function* growVerge(t,sites,inside,distance,clearVerge){
  if(t.yardKeep)for(let i=0;i<t.yardKeep.length;i+=3)t.keep.push([t.yardKeep[i],t.yardKeep[i+1],t.yardKeep[i+2]]) // B2262: nothing else stands or grows in a drive or a garden
  const used=[],looks=[],posts=t.posts||[],ground=(x,z)=>t.height(x,z)
  t.schools=[];t.lamps??=[]
  for(const [kind,x,z,u,v] of t.details){
    if(kind==='school'||kind==='wire')yield
    if(kind==='school'){
      // Map a school or campus boundary to an accessible wall in this tile.
      let nearest=45,door
      for(const b of t.solids)if(b.line&&!b.beyond&&!b.parkHouse&&b.h>ground(x,z)+3){
        const line=b.line
        for(let i=1;i<line.length;i++){
          const [a,c]=line[i-1],[d,e]=line[i],len=Math.hypot(d-a,e-c)
          if(len<3)continue
          const X=(a+d)/2,Z=(c+e)/2,range=Math.hypot(X-x,Z-z)
          if(range>nearest)continue
          for(const side of [1,-1]){
            const nx=side*(e-c)/len,nz=side*(a-d)/len
            const px=X+nx,pz=Z+nz
            if(anyAt(t.solids,px,pz,.52))continue
            if(waysBy(t.ways,px,pz).some(w=>{return w.width>=4&&nearer(w.line,px,pz,halfAt(w,px,pz))}))continue
            door={x:px,z:pz,y:ground(px,pz),a:Math.atan2(nx,nz)};nearest=range
            break
          }
        }
      }
      if(!door||t.schools.some(p=>Math.hypot(p.x-door.x,p.z-door.z)<24))continue
      const g=group(t.g,door.x,door.y,door.z,door.a)
      box(g,0x156676,0,1.26,-.8,1.8,2.52,.36)
      box(g,0x99dbdb,0,1.73,-.59,1.52,1.14,.08)
      box(g,0xfbd342,.53,1.06,-.53,.28,.1,.12)
      sign(g,'KOOL',0,2.85,-.6,2.3,.62,'#125361','#ffe588')
      t.schools.push(door)
    }
    if(kind==='wire'){
      const len=Math.hypot(u-x,v-z)
      if(len<.1)continue
      const h=ground(x,z),end=ground(u,v)
      const g=group(t.g,(x+u)/2,(h+end)/2+5.9,(z+v)/2,Math.atan2(u-x,v-z))
      for(const side of [-.32,.32]){
        const wire=box(g,0x232e39,side,0,0,.048,.048,Math.hypot(len,end-h)+.06)
        wire.rotation.x=-Math.atan2(end-h,len);wire.castShadow=false
      }
      if(len>=10)for(const d of [5.3,-5.3,6.6,-6.6]){
        const X=x+d*(v-z)/len,Z=z-d*(u-x)/len
        if(anyAt(t.solids,X,Z,.4)||inTheWay(t,X,Z,.6)||waysBy(t.ways,X,Z).some(w=>{return w.width>=3&&nearer(w.line,X,Z,halfAt(w,X,Z)+.7)}))continue
        const pole=group(t.g,X,h,Z,g.rotation.y)
        cyl(pole,0x47535d,0,3.05,0,.16,6.1,.16)
        box(pole,0x47535d,-d/2,5.98,0,Math.abs(d)+1,.09,.085)
        ;(t.wirePosts??=[]).push({x:X,y:h,z:Z,g:pole}) // B1808: solid (road-posts.js)
        break
      }
    }
  }
  const theirs=t.solids.filter(b=>b.beyond),mine=theirs.length?Object.create(t,{solids:{value:t.solids.filter(b=>!b.beyond)}}):t
  for(const [x,z,road] of sites){
    if(used.length>=24)break
    yield
    if(rowBy(used,x,z,12)||rowBy(posts,x,z,2))continue
    // B2009: a place taken by a house of the next tile still counts, so that the lamps, benches and bins after it stay
    // what and where they are.
    if(inTheWay(t,x,z,1.2))continue // B2139
    const lost=!clearVerge(t,x,z);if(lost&&!(anyAt(theirs,x,z,3)&&clearVerge(mine,x,z)))continue
    const kind=used.length%3
    // B1287: a bench or bin not in the paint of the nearest of its kind, and not quite square to the street.
    const taken=looks.filter(([k,u,v])=>k===kind&&Math.hypot(x-u,z-v)<furnitureReach).map(l=>l[3])
    const {look,turn}=furnitureLook(kind,x,z,taken),a=road+turn
    if(lost){used.push([x,z]);looks.push([kind,x,z,look]);continue}
    // B1284: a bench or bin on a slope stands level on its highest foot; the others reach down to the ground.
    const feet=kind===1?benchFeet:kind===2?[[.27,0],[-.27,0],[0,.27],[0,-.27]]:[[0,0]]
    const level=levelOn(feet.map(([u,v])=>{const q=toWorld(x,z,a,u,v);return ground(q.x,q.z)}))
    const y=level.y,drops=kind===2?[Math.max(...level.drops)]:level.drops
    const g=group(t.g,x,y,z,a)
    furnish(g,kind,look,drops);used.push([x,z]);looks.push([kind,x,z,look])
    // B936: the lamp post, bench and bin are solid. B1384: for a car only until it hits them.
    const q=stand(t,thing(['lamp','bench','bin'][kind],x,y,z),[g],kind===0?post(x,z,.12,y+5.5):kind===1?slab(x,z,.62,1.9,y+.9,a):post(x,z,.3,y+1))
    if(kind===0&&modelled())q.shaft=shaft.lamp
    if(kind===0)keep(q,t.lamps,[x+Math.sin(a),y+5.13,z+Math.cos(a)]) // B1223: the head of the lamp
    if(kind===1)keep(q,t.benches??=[],seat(x,z,a,0,0,y+.555,1.82,Math.PI/2)) // the back is at +x
    // B1200: cones left by a lamp post, a café chair by a bench, a box or a crate by a bin (breakables-rules.js).
    for(const [k,u,v] of strewn(kind,x,z)){
      const at=toWorld(x,z,a,u,v)
      if(anyAt(t.solids,at.x,at.z,.4)||waysBy(t.ways,at.x,at.z).some(w=>nearer(w.line,at.x,at.z,halfAt(w,at.x,at.z)+.4))||inTheWay(t,at.x,at.z,.7))continue
      const h=ground(at.x,at.z),turn=a+(chance(at.x,at.z,74)-.5)*1.2,o=group(t.g,at.x,h,at.z,turn)
      stand(t,thing(k,at.x,h,at.z),[o],strew(o,k,at.x,h,at.z,turn))
    }
  }
  t.furniture=used.length
  // B931: verges.bin and greenery.json.gz (parks, woods) can map the same tree; keep one a 3 m cell.
  // B1277: each tree of a species chosen by its place (tree-rules.js): a mapped one by a carriageway is the street's,
  // moved off the pavement into the street's even row, of the street's one species; a tree filled into a park
  // (tools/greenery.mjs) stands in its groves, not in its clearings. Roads, pavements, paths and the ground in front of a
  // house stay clear (CLEAR).
  // B2302: cells by one number (keyOf) and not by a text made for each question; mapped: the 10 m cells of the mapped trees (below).
  const cells=new Set(),mapped=new Set(),taken=(i,j)=>{cells.add(keyOf(i,j));mapped.add(keyOf(Math.floor(i*3/10),Math.floor(j*3/10)))},plants={tree:[],shrub:[]},x0=t.x-150,z0=t.z-150,areas=t.areas||[]
  const coverAt=(x,z)=>classAt(t.cover,x0,z0,x,z)
  const places=new Map(),placeAt=(x,z)=>{
    const k=keyOf(Math.floor(x/60),Math.floor(z/60));let p=places.get(k)
    if(p===undefined)places.set(k,p=placeOf(tagsOf(labelsAt(areas,x,z))))
    return p
  }
  const watery=t.sea?.length||t.ponds?.length,shore=(x,z)=>{
    if(!watery||waterbed(t,x,z))return false
    for(let i=0;i<SHORE.length;i++)if(waterbed(t,x+SHORE[i][0],z+SHORE[i][1]))return true
    return false
  }
  // The carriageways and their pavements' width (kerb-rules.js walkWidth).
  yield
  const roads=[]
  for(const w of t.ways){
    if(!(w.width>=4&&w.line?.length>1))continue
    if(late())yield
    const m=w.line[w.line.length>>1]
    roads.push({w,walk:walkWidth(w,areas.length?labelsAt(areas,m[0],m[1]):[])})
  }
  const walkOf=new Map(roads.map(r=>[r.w,r.walk])),roadOf=new Map(roads.map(r=>[r.w,r])),roadWays=roads.map(r=>r.w)
  const byRoad=(x,z)=>{
    let best=null,gap=ROW+REACH
    const list=waysBy(roadWays,x,z)
    for(let i=0;i<list.length;i++){const w=list[i],r=roadOf.get(w),half=halfAt(w,x,z),d=distance(r.w.line,x,z,half+r.walk+gap)-half-r.walk;if(d<gap){gap=d;best=r}}
    return best
  }
  const standing=(x,z,r=1.9)=>{for(let i=0;i<used.length;i++){const dx=x-used[i][0],dz=z-used[i][1];if(dx*dx+dz*dz<r*r)return true}return false}
  const onWay=(x,z,c,pave)=>{const ways=waysBy(t.ways,x,z);for(let i=0;i<ways.length;i++){const w=ways[i],r=halfAt(w,x,z)+(w.width>=4?(walkOf.get(w)??0)+pave:c.path);if(nearer(w.line,x,z,r))return true}return false}
  // Off every carriageway's pavement (plus `pave`), every path by c.path, a house by c.house, and by c.rail out of the way of
  // trams and trains, a crossing and a stop's platform.
  const open=(x,z,c=CLEAR.mapped,pave=.5)=>!(Math.hypot(x,z)<29||standing(x,z)||roadGround(x,z)||
    among(t.keep,x,z)||waterbed(t,x,z)||
    anyAt(solidsBy(t.solids,x,z),x,z,c.house)||onWay(x,z,c,pave)||
    inTheWay(t,x,z,c.rail))
  const tree=d=>{ // B1982: in functions of their own, which the browser makes fast; in one that pauses each number is an object
    const X=d[1],Z=d[2],size=d[3],tag=d[4],ci=Math.floor(X/3),cj=Math.floor(Z/3)
    if(cells.has(keyOf(ci,cj)))return
    const ours=d.toompark,road=ours?null:byRoad(X,Z),spot=road?streetSpot(X,Z,road.w.line,halfAt(road.w,X,Z),road.walk):{x:X,z:Z,street:false}
    if(!spot)return // on the carriageway
    // B1287: a mapped tree a little off its spot (a measured crown and a street's row stay put), where that is open too.
    let [x,z]=size||spot.street||ours?[spot.x,spot.z]:nudge(X,Z)
    // B2139: one by a track goes out from it as far as its crown needs.
    const by=ours?null:trackAt(t,x,z,CLEAR.mapped.rail)
    if(by){const far=CLEAR.mapped.rail+.05-by.gap;x+=by.nx*far;z+=by.nz*far}
    if(!open(x,z)){if(x===spot.x&&z===spot.z||!open(spot.x,spot.z))return;x=spot.x;z=spot.z}
    const cover=coverAt(x,z)
    if(cover===PARK&&!spot.street&&!ours&&isFill(X,Z)&&!parkShare(X,Z))return // a park's clearing
    taken(ci,cj)
    const base=species(x,z),osm=KINDS.includes(tag)||tag==='needle'||tag==='broad'?tag:null
    const setting=settingOf({cover,street:spot.street,shore:!spot.street&&shore(x,z)})
    const k=ours?base:choose(base,{setting,place:placeAt(x,z),osm,x,z,row:spot.street?rowSeed(road.w.line):0})
    plants.tree.push([x,z,k,size||undefined]) // B1549: a measured crown has its size
  }
  for(const d of t.details)if(d[0]==='tree'){if(late())yield;tree(d)}
  yield
  // B2006: the shrubs after them, scrub in thickets and not in the rows it was packed in (tree-rules.js shrubs).
  const shrub=([X,Z,kind,size])=>{
    const ci=Math.floor(X/3),cj=Math.floor(Z/3)
    if(cells.has(keyOf(ci,cj)))return
    const road=byRoad(X,Z),spot=road?streetSpot(X,Z,road.w.line,halfAt(road.w,X,Z),road.walk):{x:X,z:Z}
    if(!spot||!open(spot.x,spot.z,CLEAR.bush))return
    taken(ci,cj)
    if(!stoneAt(t.stone,spot.x,spot.z))plants.shrub.push([spot.x,spot.z,kind,size]) // B1276: nothing grows through the stone
  }
  const scrub=shrubs(t.details.filter(d=>d[0]==='shrub').map(d=>[d[1],d[2]]))
  for(const q of scrub){if(late())yield;shrub(q)}
  yield
  // B1401: woods, scrub and lone verge trees from the land cover, where no mapped tree stands within a cell
  // and clear of the carriageway and its shoulder. B1277: and a forest's understory, among the mapped trees too; off a
  // street's pavement, and away from a street outside the woods, so its row stays even.
  const grown=[],under=[]
  const byTrack=(kind,bush,cover,c,x,z)=>{
    const list=waysBy(t.ways,x,z)
    for(let i=0;i<list.length;i++){
      const w=list[i],pave=w.width>=4?(walkOf.get(w)??0)+(bush?.5:cover===FOREST?1.5:CLEAR.grown.street):0
      if(nearer(w.line,x,z,halfAt(w,x,z)+Math.max(roadside(kind,w.width),pave)))return true
    }
    return false
  }
  const wild=p=>{
    const x=p[0],z=p[1],kind=p[2],size=p[3],layer=p[4],a=Math.floor(x/10),b=Math.floor(z/10)
    if(layer?cells.has(keyOf(Math.floor(x/3),Math.floor(z/3))):
      mapped.has(keyOf(a,b))||mapped.has(keyOf(a+1,b))||mapped.has(keyOf(a,b+1))||mapped.has(keyOf(a-1,b))||mapped.has(keyOf(a,b-1)))return
    if(Math.hypot(x,z)<29||stoneAt(t.stone,x,z)||standing(x,z,2.5))return // B1276
    if(among(t.keep,x,z)||waterbed(t,x,z))return
    const bush=kind==='bush',c=bush?CLEAR.bush:CLEAR.grown,cover=coverAt(x,z)
    if(anyAt(solidsBy(t.solids,x,z),x,z,c.house)||byTrack(kind,bush,cover,c,x,z))return
    if(inTheWay(t,x,z,c.rail))return
    if(bush){(layer?under:grown).push(p);return}
    const place=placeAt(x,z),k=choose(kind,{setting:settingOf({cover,shore:shore(x,z)}),place,x,z})
    // The under-storey apart, so a full tile's cap never thins the canopy for it; no bare saplings in winter.
    if(!layer)grown.push([x,z,k,size])
    else{const young=sapling(k,now.season,place,x,z);if(young)under.push([x,z,young,size])}
  }
  if(late())yield
  for(const p of plantings(t.cover,x0,z0)){if(late())yield;wild(p)}
  yield
  // B2262: the trees of the yards (country-yard.js), but none beside one that grows there already.
  const yard=(t.yardTrees||[]).filter(([x,z])=>{const i=Math.floor(x/3),j=Math.floor(z/3);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(cells.has(keyOf(i+a,j+b)))return false;return true})
  const trees=limit([...yard,...thin(plants.tree,450),...thin(grown,CAP.canopy),...thin(under,CAP.under)],quarter),bushes=thin(plants.shrub,120)
  // B1538: and the few in the hedge strips of the car parks (car-parks.js), of a kind with a high crown that already
  // grows in that quarter of the tile, so they add no wood of their own to draw.
  const grows=new Set(trees.map(([x,z,k])=>species(x,z,k)+','+quarter(x,z)))
  for(const [x,z] of t.lotTrees||[]){const k=LOT.find(k=>grows.has(k+','+quarter(x,z)));if(k)trees.push([x,z,k])}
  if(late())yield
  // B1276: a tree in an old town's stone stands in a round of soil, in the ground's own map (city.js uploads it later).
  const pits=t.pits=[] // for the page's map, when a worker does this (street-side.js)
  for(const [x,z] of trees)if(stoneAt(t.stone,x,z)){pit(t.stone,x,z);pits.push([x,z])}
  if(late())yield
  yield* growing(t.g,[...trees,...bushes],ground,(x,z,top)=>t.props?.push(post(x,z,.3,top)))
  t.greens={trees:trees.length,bushes:bushes.length,cover:grown.length,at:trees}
}
