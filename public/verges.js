import {grove,species,quarter} from './grove.js'
import {plantings,roadside} from './landcover-rules.js'
import {box,cyl,orb,spire,group,sign} from './art.js'
import {waterbed} from './sea.js'
import {post,slab,toWorld} from './props-rules.js'
import {seat} from './bench-rules.js'
import {thing,stand,keep,chance} from './thing-rules.js'
import {strewn} from './breakables-rules.js'
import {benchLooks,binLooks,bushLooks,furnitureLook,furnitureReach,nudge,apart} from './repeat-rules.js'
import {levelOn,benchFeet,FOOT} from './contact-rules.js'

// An even share of a list, so a full tile thins out instead of leaving its last areas bare.
export const thin=(list,cap)=>list.length<=cap?list:Array.from({length:cap},(_,i)=>list[Math.floor(i*list.length/cap)])

// 0 lamp (head towards +z), 1 bench (back at +x), 2 bin; also the Jõgeva square's (B1431). B1287: look picks the
// paint of a bench or bin (repeat-rules.js), 0 the one of before.
// B1284: drops, how far the ground lies below each foot on a slope (contact-rules.js levelOn: a bench's four feet in
// benchFeet order, a bin's one), so the foot reaches down to it.
export function furnish(g,kind,look=0,drops=[]){
  const frame=0x304353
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
  // A white plastic café chair, its back at +z.
  const white=0xe9e5da
  for(const u of [-.18,.18])for(const v of [-.18,.18])cyl(g,white,u,.22,v,.04,.44,.04)
  box(g,white,0,.45,0,.44,.04,.44)
  box(g,white,0,.7,.2,.44,.42,.035)
  return slab(x,z,.46,.46,y+.9,a)
}

export function vergeDetails(...all){for(const _ of growVerge(...all));}
// B1385: the same, stopping at every yield so that the work can be spread over several frames.
export function* growVerge(t,sites,inside,distance,clearVerge){
  const used=[],looks=[],posts=t.posts||[],ground=(x,z)=>t.height(x,z)
  t.schools=[];t.lamps??=[]
  for(const [kind,x,z,u,v] of t.details){
    if(kind==='school'||kind==='wire')yield
    if(kind==='school'){
      // Map a school or campus boundary to an accessible wall in this tile.
      let nearest=45,door
      for(const b of t.solids)if(b.line&&b.h>ground(x,z)+3){
        const line=b.line
        for(let i=1;i<line.length;i++){
          const [a,c]=line[i-1],[d,e]=line[i],len=Math.hypot(d-a,e-c)
          if(len<3)continue
          const X=(a+d)/2,Z=(c+e)/2,range=Math.hypot(X-x,Z-z)
          if(range>nearest)continue
          for(const side of [1,-1]){
            const nx=side*(e-c)/len,nz=side*(a-d)/len
            const px=X+nx,pz=Z+nz
            if(t.solids.some(o=>inside(o,px,pz,.52)))continue
            if(t.ways.some(w=>w.width>=4&&distance(w.line,px,pz,w.width/2)<w.width/2))continue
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
        if(t.solids.some(o=>inside(o,X,Z,.4))||t.ways.some(w=>w.width>=3&&distance(w.line,X,Z,w.width/2+.7)<w.width/2+.7))continue
        const pole=group(t.g,X,h,Z,g.rotation.y)
        cyl(pole,0x47535d,0,3.05,0,.16,6.1,.16)
        box(pole,0x47535d,-d/2,5.98,0,Math.abs(d)+1,.09,.085)
        break
      }
    }
  }
  for(const [x,z,road] of sites){
    if(used.length>=24)break
    yield
    if(used.some(([u,v])=>Math.hypot(x-u,z-v)<12)||posts.some(([u,v])=>Math.hypot(x-u,z-v)<2))continue
    if(!clearVerge(t,x,z)||t.rails.some(l=>distance(l,x,z,3)<3))continue
    const kind=used.length%3
    // B1287: a bench or bin not in the paint of the nearest of its kind, and not quite square to the street.
    const taken=looks.filter(([k,u,v])=>k===kind&&Math.hypot(x-u,z-v)<furnitureReach).map(l=>l[3])
    const {look,turn}=furnitureLook(kind,x,z,taken),a=road+turn
    // B1284: a bench or bin on a slope stands level on its highest foot; the others reach down to the ground.
    const feet=kind===1?benchFeet:kind===2?[[.27,0],[-.27,0],[0,.27],[0,-.27]]:[[0,0]]
    const level=levelOn(feet.map(([u,v])=>{const q=toWorld(x,z,a,u,v);return ground(q.x,q.z)}))
    const y=level.y,drops=kind===2?[Math.max(...level.drops)]:level.drops
    const g=group(t.g,x,y,z,a)
    furnish(g,kind,look,drops);used.push([x,z]);looks.push([kind,x,z,look])
    // B936: the lamp post, bench and bin are solid. B1384: for a car only until it hits them.
    const q=stand(t,thing(['lamp','bench','bin'][kind],x,y,z),[g],kind===0?post(x,z,.12,y+5.5):kind===1?slab(x,z,.62,1.9,y+.9,a):post(x,z,.3,y+1))
    if(kind===0)keep(q,t.lamps,[x+Math.sin(a),y+5.13,z+Math.cos(a)]) // B1223: the head of the lamp
    if(kind===1)keep(q,t.benches??=[],seat(x,z,a,0,0,y+.555,1.82,Math.PI/2)) // the back is at +x
    // B1200: cones left by a lamp post, a café chair by a bench, a box or a crate by a bin (breakables-rules.js).
    for(const [k,u,v] of strewn(kind,x,z)){
      const at=toWorld(x,z,a,u,v)
      if(t.solids.some(o=>inside(o,at.x,at.z,.4))||t.ways.some(w=>distance(w.line,at.x,at.z,w.width/2+.4)<w.width/2+.4)||t.rails.some(l=>distance(l,at.x,at.z,1.5)<1.5))continue
      const h=ground(at.x,at.z),turn=a+(chance(at.x,at.z,74)-.5)*1.2,o=group(t.g,at.x,h,at.z,turn)
      stand(t,thing(k,at.x,h,at.z),[o],strew(o,k,at.x,h,at.z,turn))
    }
  }
  t.furniture=used.length
  // B931: verges.bin and greenery.json.gz (parks, woods) can map the same tree; keep one a 3 m cell.
  const cells=new Set(),plants={tree:[],shrub:[]}
  const open=(x,z)=>!(Math.hypot(x,z)<29||used.some(([u,v])=>Math.hypot(x-u,z-v)<1.9)||
    t.keep?.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)||waterbed(t,x,z)||
    t.solids.some(o=>inside(o,x,z,.5))||t.ways.some(w=>distance(w.line,x,z,w.width/2+.25)<w.width/2+.25)||
    t.rails.some(l=>distance(l,x,z,2.6)<2.6))
  for(const [kind,X,Z,size] of t.details){
    if(kind!=='tree'&&kind!=='shrub')continue
    const cell=Math.floor(X/3)+','+Math.floor(Z/3)
    if(cells.size%16===0)yield
    if(cells.has(cell))continue
    // B1287: a mapped tree a little off its spot (a measured crown stays put), where that is open ground too.
    let [x,z]=size?[X,Z]:nudge(X,Z)
    if(!open(x,z)){if(x===X&&z===Z||!open(X,Z))continue;x=X;z=Z}
    cells.add(cell);plants[kind].push(size?[x,z,undefined,size]:[x,z]) // B1549: a measured crown has its size
  }
  yield
  // B1401: woods, scrub and lone verge trees from the land cover, where no mapped tree stands within a cell
  // and clear of the carriageway and its shoulder.
  const mapped=new Set([...cells].map(k=>k.split(',').map(n=>Math.floor(n*3/10)).join(','))),grown=[]
  for(const p of plantings(t.cover,t.x-150,t.z-150)){
    const [x,z,kind]=p,a=Math.floor(x/10),b=Math.floor(z/10)
    if(grown.length%32===0)yield
    if(mapped.has(a+','+b)||mapped.has(a+1+','+b)||mapped.has(a+','+(b+1))||mapped.has(a-1+','+b)||mapped.has(a+','+(b-1)))continue
    if(Math.hypot(x,z)<29||used.some(([u,v])=>Math.hypot(x-u,z-v)<2.5))continue
    if(t.keep?.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)||waterbed(t,x,z))continue
    if(t.solids.some(o=>inside(o,x,z,1.5))||t.ways.some(w=>{const r=w.width/2+roadside(kind,w.width);return distance(w.line,x,z,r)<r}))continue
    if(t.rails.some(l=>distance(l,x,z,4)<4))continue
    grown.push(p)
  }
  const trees=[...thin(plants.tree,450),...thin(grown,1100)],bushes=thin(plants.shrub,60)
  // B1538: and the few in the hedge strips of the car parks (car-parks.js), of a kind with a high crown that already
  // grows in that quarter of the tile, so they add no wood of their own to draw.
  const grows=new Set(trees.map(([x,z,k])=>species(x,z,k)+','+quarter(x,z)))
  for(const [x,z] of t.lotTrees||[]){const k=['broadleaf','birch'].find(k=>grows.has(k+','+quarter(x,z)));if(k)trees.push([x,z,k])}
  grove(t.g,trees,ground,(x,z,top)=>t.props?.push(post(x,z,.3,top)))
  const shades=apart(bushes,bushLooks.length,8,41) // B1287
  bushes.forEach(([x,z],i)=>{
    const y=ground(x,z),[low,high]=bushLooks[shades[i]]
    orb(t.g,low,x,y+.51,z,1.87,1.33,1.88)
    orb(t.g,high,x+.54,y+.64,z-.15,1.1,.96,1.2)
  })
  t.greens={trees:trees.length,bushes:bushes.length,cover:grown.length,at:trees}
}
