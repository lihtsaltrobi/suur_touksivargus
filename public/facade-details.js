// B960: where the 3D parts of a house go (facade-kits-rules.js has the kits). facades.js and oldtown.js call these
// with the walls they draw; kits is a collector with frame(), slab(), solid() (facade-kits.js draws them, the tests
// pass a counting one). Points are [x, z]; n is a wall's outward normal [nx, nz]; heights are world heights.
import {openings,paintedBalconies,STRIP_WINDOWS,OLD_WINDOWS,FINS,KITS,PAINT,BAY,heightAt,stairBays,hash,landings,ventSpots,stairOut,stepDepth,stepTop} from './facade-kits-rules.js'
import {ROOM,LAMP} from './lit-rules.js'
import {post} from './props-rules.js'

const shade=(tint,k)=>tint.map(v=>Math.min(1,v*k))
export const colourOf=(kit,tint)=>{const K=KITS[kit];return K.colour==='wall'?shade(tint,K.shade||1):K.colour}
const UP=[0,1,0]
// The long walls of a plan, as facades.js extras() finds them: {i (edge of outer), a, b ({x,y} like its Vector2s),
// len, tx, tz, nx, nz}. outer: [[x,z]] without the closing point; side -1 when it runs clockwise.
export function sidesOf(outer,side){
  const out=[]
  for(let i=0;i<outer.length;i++){
    const [ax,az]=outer[i],[bx,bz]=outer[(i+1)%outer.length],len=Math.hypot(bx-ax,bz-az)
    if(len<.01)continue
    const tx=(bx-ax)/len,tz=(bz-az)/len
    out.push({i,a:{x:ax,y:az},b:{x:bx,y:bz},len,tx,tz,nx:tz*side,nz:-tx*side})
  }
  return out
}
// The street wall (the long wall nearest a street by score, as extras() does) and the long wall facing away from it.
export function fronts(sides,score){
  const longest=sides.reduce((m,s)=>s.len>m.len?s:m,sides[0])
  if(!longest)return {}
  const along=sides.filter(s=>s.len>=longest.len*.7&&Math.abs(s.tx*longest.tx+s.tz*longest.tz)>.95)
  const front=score?along.reduce((m,s)=>score(s)<score(m)?s:m,longest):longest
  const back=along.filter(s=>s.nx*front.nx+s.nz*front.nz<-.9).reduce((m,s)=>!m||s.len>m.len?s:m,null)
  return {longest,along,front,back}
}
const none=[],LOW={low:true},HIGH={low:false}
const point=(s,u,out=0)=>[s.a.x+s.tx*u+s.nx*out,s.a.y+s.tz*u+s.nz*out]

// The window frames, heads, painted balconies made real, office fins and Old Town doors of one storey of a wall.
// skip(k, low): a bay left for a stairwell or gate; free(x, z, n): a door may stand there (not on a place's
// door, nor against another house).
export function wallDetails(kits,{a,b,low,high,strip,bays,n,tint=[1,1,1],foot=low,skip,free,old=false}){
  const width=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(width<1.6||!n)return
  const dx=(b[0]-a[0])/width,dz=(b[1]-a[1])/width,at=u=>[a[0]+dx*u,a[1]+dz*u]
  const table=old?OLD_WINDOWS:STRIP_WINDOWS,step=width/bays,px=step/BAY
  const real=!old&&low>foot+.5?paintedBalconies(strip,width,bays,low,high).filter(p=>!skip?.(p.k,low)):none
  for(const o of openings(table,strip,width,bays,low,high)){
    if(skip?.(o.k,low)||real.length&&real.some(p=>p.k===o.k))continue
    const K=KITS[o.kit],colour=colourOf(o.kit,tint),x=a[0]+dx*o.u,z=a[1]+dz*o.u
    if(!kits.frame(x,o.y+o.h/2,z,n,o.w+2*K.f,o.h+2*K.f,o.kit,colour,o.y<foot+3?LOW:HIGH))return
    if(o.head){const u=o.head.u;kits.slab(a[0]+dx*u,o.head.y+Math.max(.08,o.head.h)/2,a[1]+dz*u,n,o.head.w,Math.max(.08,o.head.h),K.d+.05,colour)}
  }
  for(const p of real)balcony(kits,at(p.u),n,p.w,p.y,p.rail,p.colour,tint)
  const fin=!old&&FINS[strip]
  if(fin&&high-low>=2.4){
    const [mx,mz]=at(width/2),ly=heightAt(fin.ledge,low,high)
    kits.slab(mx,ly-.06,mz,n,width-.06,.12,fin.fin*.6,PAINT.coping)
    // B1713: a fin every other bay, so a tower reads as larger units (the office strip's piers follow them).
    for(let k=2;k<bays;k+=2){const [fx,fz]=at(k*step);kits.slab(fx,(low+high)/2,fz,n,.1,high-low-.02,fin.fin,'#dfe4ea')}
  }
  // B1012: the Old Town's vaulted doors: stone jambs up to where the arch springs, a recessed oak leaf with iron
  // straps and a stone step.
  const door=old&&table[strip]?.door
  if(door&&low<foot+.5&&step>=1.8)for(let k=0;k<bays;k++){
    if(!(door.mask>>(k%4)&1))continue
    const u=(k*BAY+door.x+door.w/2)*px,[x,z]=at(u)
    if(free&&!free(x,z,n))continue
    const lw=door.w*px,spring=heightAt(door.spring,low,high),jw=.24
    for(const s of [-1,1]){const [jx,jz]=at(u+s*(lw/2+jw/2-.04));kits.slab(jx,(low+spring)/2,jz,n,jw,spring-low,.26,PAINT.stone,{low:true,first:true})}
    kits.slab(x,(low+spring+.15)/2,z,n,lw,spring+.15-low,.08,PAINT.oak,{low:true,first:true})
    for(const h of [.55,1.65])kits.slab(x,low+h,z,n,lw-.12,.06,.1,PAINT.iron,{low:true,first:true})
    kits.slab(x,low+.08,z,n,lw+.7,.16,.5,PAINT.stone,{low:true,first:true})
  }
}
// A balcony slab with its front and side panels and a rail cap, w wide and depth deep, its floor at y.
function balcony(kits,[x,z],n,w,y,rail,colour,tint,depth=1){
  const t=[n[1],-n[0]],side=s=>[x+t[0]*s*(w/2-.03),z+t[1]*s*(w/2-.03)]
  kits.slab(x,y-.08,z,n,w+.1,.16,depth+.05,shade(tint,.9))
  kits.slab(x,y+rail/2,z,n,w,rail,.05,colour,{out:depth-.05})
  for(const s of [-1,1]){const [sx,sz]=side(s);kits.slab(sx,y+rail/2,sz,n,.06,rail,depth-.05,colour)}
  kits.slab(x,y+rail+.03,z,n,w+.06,.06,.1,PAINT.cap,{out:depth-.08})
}
// The coping along the top of a flat roof's parapet from a to b, its top at y.
export function coping(kits,a,b,n,y){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(len<.8)return
  kits.slab((a[0]+b[0])/2,y+.035,(a[1]+b[1])/2,n,len+.08,.07,.34,PAINT.coping,{out:-.28})
}
// A door in a frame with its leaf, a canopy and a lamp over it and a landing in front, on a wall `out` metres off
// the plan (a stairwell's or a tower's face). y: the house's foot; B1964: the landing goes down to the ground (low) before
// it, and a landing of no depth is left out.
function entrance(kits,[x,z],n,y,{out=0,dw=1.2,dh=2.15,leaf=PAINT.door,glass=true,canopy={w:2.4,d:1.2,h:.16},landing={w:2.2,d:1.2},lamp=true,frameKit='door',sill=.063,low=y}){
  const K=KITS[frameKit]||frameKit,f=K.f,o={low:true,first:true},X=x+n[0]*out,Z=z+n[1]*out
  kits.frame(X,y+sill+(dh+2*f)/2,Z,n,dw+2*f,dh+2*f,frameKit,K.colour,o)
  kits.slab(x,y+sill+f+dh/2,z,n,dw,dh,.035,leaf,{...o,out})
  if(glass)kits.slab(x,y+sill+f+dh*.7,z,n,dw*.5,dh*.3,.05,PAINT.glass,{...o,out})
  const top=y+sill+dh+2*f
  if(canopy){
    const cy=top+.3+canopy.h/2
    kits.slab(x,cy,z,n,canopy.w,canopy.h,out+canopy.d,PAINT.concrete,{first:true})
    if(lamp)kits.slab(x,cy-canopy.h/2-.1,z,n,.28,.13,.12,PAINT.lamp,{...o,out,lit:LAMP})
  }else if(lamp)kits.slab(x,top+.25,z,n,.24,.12,.12,PAINT.lamp,{...o,out,lit:LAMP})
  const h=stepTop(y,low)
  if(landing?.d)landingSlab(kits,x,z,n,landing.w,h,Math.min(y,low-.03),landing.d+out,o)
  // A high one gets a tread before it, where the pavement has the room.
  if(landing?.d&&h-low>.36&&landing.room>landing.d+.55)landingSlab(kits,x,z,n,landing.w,(h+low)/2,Math.min(y,low-.03),landing.d+out+.32,o)
  return h-y
}

const landingSlab=(kits,x,z,n,w,top,low,d,o)=>kits.slab(x,(top+low)/2,z,n,w,top-low,d,PAINT.concrete,o)

// The house's entrances, stairwells, balcony stacks and roof things, and the bays its walls leave to them.
// h: {house (its housing type's look or null), kit (kitFor), outer, side, line (closed), y, rise, floors, roof,
// parapet, tint, score (a wall's distance to the street, lower is nearer), free(x,z,n), flat}. Returns
// skip(i) → (k, low) => whether the frames of bay k leave room, for edge i of outer. B1279: skip.doors lists the
// entrances drawn, [{i (edge), u (metres along it), w (what stands out of the wall there), top (its height over y)}],
// for the utilities (utilities.js) to keep clear of. B1283: and for the stories at the doors (story-props.js), kind
// (stair, tower, porch, lobby; stack, gate and none have no door to stand at), out (the door's face off the wall), dw
// (its leaf), sw (the stairwell's or tower's face) and step (the top of its landing or deck over y). B1964: space(x, z)
// are the metres from a point to the nearest carriageway, floorAt(x, z) what a walker stands on there: the landings and
// stairwells stay on the pavement. A door's landing is how far its landing reaches before its face (0: none); skip.out is the tower's depth.
// B2260: a post one walks into, for the tile's props (city.js).
const stand=(kits,x,z,top)=>kits.posts?.push(post(x,z,.07,top))
export function houseDetails(kits,h){
  const {house,kit,outer,side,y,rise,floors,roof,tint=[1,1,1],free=()=>true,space=()=>Infinity,floorAt=()=>y}=h
  const reserved=new Map(),doors=[]
  const reserve=(i,k,ground)=>{if(!reserved.has(i))reserved.set(i,{all:new Set(),ground:new Set()});reserved.get(i)[ground?'ground':'all'].add(k)}
  const sides=sidesOf(outer,side),{front,back}=h.front?{front:sides.find(s=>s.i===h.front.i)}:fronts(sides,h.score)
  if(!front)return Object.assign(()=>null,{doors})
  const baysOf=s=>Math.max(1,Math.round(s.len/3.3))
  // The room before u on wall s over a width w, from out metres off it.
  const before=(s,u,w,out=0)=>Math.min(...[-w/2,0,w/2].map(v=>space(...point(s,u+v,out))))
  // Stairwells: a shaft a little out of the wall up to over the parapet, its landing windows (or one tall band) and
  // the door at its foot.
  const wall=kit.stairs==='back'?back:kit.stairs==='front'?front:null
  if(wall&&h.flat&&floors>=3){
    const bays=baysOf(wall),step=wall.len/bays,b=house?.balconies
    const every=b&&(b.both||wall===front)&&floors>=2?b.every:null
    const ow=(STRIP_WINDOWS[house?.wall]?.open[0][2]||80)*step/BAY
    const sw=Math.min(step-.25,Math.max(kit.stairWidth,ow+.24)),n=[wall.nx,wall.nz]
    const top=roof+(h.parapet||0)+.25,shaft=shade(tint,.9)
    for(const k of stairBays(bays,step,kit.section,every)){
      const u=(k+.5)*step,[x,z]=point(wall,u)
      if(!free(x,z,n))continue
      const wide=before(wall,u,sw),P=Math.min(kit.out,stairOut(wide,kit.out)),left=wide-P
      reserve(wall.i,k,false);doors.push({i:wall.i,u,w:Math.max(sw,Math.min(sw+.3,2.8)),top:roof+(h.parapet||0)+.4-y,kind:'stair',out:P,dw:1.2,sw,step:.1,landing:stepDepth(left,1.3)})
      kits.slab(x,(y-.3+top)/2,z,n,sw,top-y+.3,P,shaft,{first:true})
      kits.slab(x,top+.04,z,n,sw+.08,.08,P+.06,PAINT.coping,{first:true})
      const fk=KITS.stair,X=x+n[0]*P,Z=z+n[1]*P
      if(kit.band){
        const b0=y+rise*1.2,b1=roof-.5,w=.95
        if(b1-b0>2){
          kits.frame(X,(b0+b1)/2,Z,n,w,b1-b0,'stair',fk.colour,{first:true})
          kits.slab(x,(b0+b1)/2,z,n,w-2*fk.f,b1-b0-2*fk.f,.02,PAINT.glass,{out:P,lit:ROOM,first:true})
          for(let j=2;y+j*rise<b1-.3;j++)kits.slab(x,y+j*rise,z,n,w-2*fk.f,.06,.05,fk.colour,{out:P,first:true})
        }
      }else for(const hy of landings(y,rise,floors)){
        const w=Math.min(1.3,sw-.6),ht=rise*.36
        kits.frame(X,hy,Z,n,w,ht,'stair',fk.colour,{first:true})
        kits.slab(x,hy,z,n,w-2*fk.f,ht-2*fk.f,.02,PAINT.glass,{out:P,lit:hash(x,hy,z)<.7?ROOM:-1,first:true})
      }
      entrance(kits,[x,z],n,y,{out:P,dw:1.2,leaf:hash(x,z,3)<.5?PAINT.steel:PAINT.door,canopy:{w:Math.min(sw+.3,2.8),d:Math.min(1.35,Math.max(.3,left-.3)),h:.2},landing:{w:sw+.2,d:doors.at(-1).landing,room:left},low:floorAt(...point(wall,u,P+.6))})
    }
  }
  // A Tallinna maja's door at the foot of its stone stair tower (facades.js extras() builds the tower).
  const tw=house?.tower,towered=tw&&front.len>=tw.w+3?before(front,front.len/2,tw.w):Infinity,twOut=tw?stairOut(towered,tw.out):0
  if(kit.towerDoor&&tw&&front.len>=tw.w+3){
    const [x,z]=point(front,front.len/2)
    const landing=stepDepth(towered-twOut,.8)
    let step=.1
    if(free(x,z,[front.nx,front.nz]))step=entrance(kits,[x,z],[front.nx,front.nz],y,{out:twOut,dw:.95,dh:2.05,leaf:PAINT.oak,canopy:{w:1.5,d:.6,h:.1},landing:{w:1.6,d:landing,room:towered-twOut},
      low:floorAt(...point(front,front.len/2,twOut+.4))})
    doors.push({i:front.i,u:front.len/2,w:tw.w,top:Infinity,kind:free(x,z,[front.nx,front.nz])?'tower':'none',out:twOut,dw:.95,sw:tw.w,step,landing})
  }
  // Wooden balcony stacks on a Tallinna maja's yard side: posts from the ground up to their roof (B1965: they ended at the
  // top rail and the roof hung loose), a deck, boarded rail and cap a floor.
  if(kit.woodStack&&back&&back.len>=9&&floors>=2){
    const n=[back.nx,back.nz],t=[n[1],-n[0]],bw=2.6,bd=1.25
    for(const u of back.len>=17?[back.len*.27,back.len*.73]:[back.len/2]){
      const [x,z]=point(back,u),top=roof-.1
      doors.push({i:back.i,u,w:bw,top:Infinity,kind:'stack'})
      for(const s of [-1,1])kits.slab(x+t[0]*s*(bw/2-.07),(y+top)/2,z+t[1]*s*(bw/2-.07),n,.12,top-y,.12,PAINT.wood,{out:bd-.13})
      for(const s of [-1,1])stand(kits,x+t[0]*s*(bw/2-.07)+n[0]*(bd-.07),z+t[1]*s*(bw/2-.07)+n[1]*(bd-.07),top)
      for(let j=1;j<floors;j++){
        const f=y+j*rise
        kits.slab(x,f-.05,z,n,bw,.1,bd,PAINT.deck)
        kits.slab(x,f+.45,z,n,bw-.26,.9,.04,tint,{out:bd-.09})
        for(const s of [-1,1])kits.slab(x+t[0]*s*(bw/2-.04),f+.45,z+t[1]*s*(bw/2-.04),n,.04,.9,bd-.14,tint)
        kits.slab(x,f+.93,z,n,bw,.06,.12,PAINT.wood,{out:bd-.15})
      }
      kits.slab(x,roof-.06,z,n,bw+.2,.08,bd+.15,PAINT.felt)
    }
  }
  // A wooden house's porch: a deck with a step, a door between two windows, two posts and a little gable roof.
  if(kit.porch&&floors>=1){
    const bays=baysOf(front),step=front.len/bays
    if(bays>=2&&step>=2.4){
      const u=Math.round(bays/2)*step,[x,z]=point(front,u),n=[front.nx,front.nz],t=[n[1],0,-n[0]],N=[n[0],0,n[1]]
      const left=before(front,u,1.9)
      // B1964: right at a street there is no room for a deck: a door with a step.
      if(left<2&&free(x,z,n)){
        doors.push({i:front.i,u,w:1.7,top:3.4,kind:'porch',out:0,dw:.9,step:.1,landing:stepDepth(left,.6)})
        doors.at(-1).step=entrance(kits,[x,z],n,y,{dw:.9,dh:2,leaf:hash(x,z)<.5?'#6d4a3a':'#3f5b4e',canopy:{w:1.5,d:.5,h:.1},landing:{w:1.5,d:doors.at(-1).landing,room:left},low:floorAt(...point(front,u,.4))})
      }else if(free(x,z,n)){
        doors.push({i:front.i,u,w:2.1,top:3.4,kind:'porch',out:0,dw:.9,step:.22,landing:1.4})
        const deck=.22,dw=.9,dh=2,f=KITS.boards.f
        const under=Math.min(y-.1,floorAt(...point(front,u,1.4))-.03),tread=Math.min(y,floorAt(...point(front,u,1.6))-.03)
        kits.slab(x,(y+deck+under)/2,z,n,1.9,y+deck-under,1.4,PAINT.deck,{low:true,first:true})
        kits.slab(x,(y+deck/2+tread)/2,z,n,1.1,y+deck/2-tread,.35,PAINT.deck,{out:1.4,low:true,first:true})
        kits.frame(x,y+deck+.063+(dh+2*f)/2,z,n,dw+2*f,dh+2*f,'boards',KITS.boards.colour,{low:true,first:true})
        kits.slab(x,y+deck+.063+f+dh/2,z,n,dw,dh,.035,hash(x,z)<.5?'#6d4a3a':'#3f5b4e',{low:true,first:true})
        const eave=y+deck+dh+2*f+.35,rise=.42,hw=1.05,L=Math.hypot(hw,rise),ca=hw/L,sa=rise/L
        for(const s of [-1,1])kits.slab(x+t[0]*s*.85,(y+deck+eave)/2,z+t[2]*s*.85,n,.1,eave-y-deck,.1,PAINT.wood,{out:1.2})
        for(const s of [-1,1])stand(kits,x+t[0]*s*.85+n[0]*1.25,z+t[2]*s*.85+n[1]*1.25,eave)
        const r=[x+n[0]*.78,eave+rise,z+n[1]*.78]
        for(const s of [-1,1]){
          // Each half of the roof: X out of the wall, Y its upper side's normal, Z = X × Y down or up its slope.
          const D=[t[0]*s*ca,-sa,t[2]*s*ca],Y=[t[0]*s*sa,ca,t[2]*s*sa],Z=[N[1]*Y[2]-N[2]*Y[1],N[2]*Y[0]-N[0]*Y[2],N[0]*Y[1]-N[1]*Y[0]]
          kits.solid([r[0]+D[0]*L/2,r[1]+D[1]*L/2,r[2]+D[2]*L/2],N,Y,Z,1.62,.07,L+.08,PAINT.felt,{first:true})
        }
        kits.slab(x,eave-.1,z,n,1.9,.1,.08,PAINT.wood,{out:1.5})
        kits.slab(x+t[0]*.75,y+deck+dh*.8,z+t[2]*.75,n,.16,.22,.12,PAINT.lamp,{lit:LAMP,low:true,first:true})
      }
    }
  }
  // A hall's gate: a steel surround and a ribbed door in the middle of its street wall; the frames beside it give way.
  if(kit.gate&&rise>=3){
    const bays=baysOf(front),step=front.len/bays,k=Math.floor(bays/2),u=(k+.5)*step,[x,z]=point(front,u),n=[front.nx,front.nz]
    // As wide as its bay allows and as high as the painted window it stands over, so no window is cut by it.
    const gw=Math.min(4.2,step-.3),gh=Math.min(rise*.9,4.2),f=KITS.gate.f
    if(front.len>=6&&gw>=2.4&&free(x,z,n)){
      reserve(front.i,k,true);doors.push({i:front.i,u,w:gw+2*f,top:gh+.5,kind:'gate'})
      kits.frame(x,y+gh/2,z,n,gw+2*f,gh+2*f,'gate',KITS.gate.colour,{low:true,first:true})
      kits.slab(x,y+gh/2,z,n,gw,gh,.05,PAINT.gate,{low:true,first:true})
      for(let r=1;r<6;r++)kits.slab(x,y+gh*r/6,z,n,gw-.1,.06,.08,'#6c777f',{low:true,first:true})
      kits.slab(x,y+gh+f+.25,z,n,.36,.14,.14,PAINT.lamp,{lit:LAMP,first:true})
    }
  }
  // An office's or a new block's lobby: glass doors in a dark frame under a deep canopy with two lamps.
  if(kit.lobby&&rise>=3){
    const bays=baysOf(front),step=front.len/bays,u=(Math.floor(bays/2)+.5)*step,[x,z]=point(front,u),n=[front.nx,front.nz],t=[n[1],-n[0]]
    if(front.len>=8&&free(x,z,n)){
      doors.push({i:front.i,u,w:Math.min(step+1.2,4.6),top:3.4,kind:'lobby',out:0,dw:2.1,step:.08,landing:stepDepth(before(front,u,3),1.6)})
      const deep=doors.at(-1).landing
      const dw=2.1,dh=2.5,K={f:.1,d:.12,colour:'#3a3f45'},o={low:true,first:true}
      kits.frame(x,y+.07+(dh+.2)/2,z,n,dw+.2,dh+.2,K,K.colour,o)
      for(const s of [-1,1])kits.slab(x+t[0]*s*dw/4,y+.07+.1+dh/2,z+t[1]*s*dw/4,n,dw/2-.04,dh,.03,PAINT.glass,{...o,lit:ROOM})
      kits.slab(x,y+.07+.1+dh/2,z,n,.07,dh,.06,K.colour,o)
      const cw=Math.min(step+1.2,4.6),cy=y+dh+.65
      kits.slab(x,cy,z,n,cw,.24,deep<1.6?1.55:1.9,'#3a3f45',{first:true})
      for(const s of [-1,1])kits.slab(x+t[0]*s*cw/3,cy-.15,z+t[1]*s*cw/3,n,.3,.05,.3,PAINT.lamp,{out:1.2,lit:LAMP,first:true})
      if(deep)landingSlab(kits,x,z,n,3,y+.08,Math.min(y,floorAt(...point(front,u,deep))-.03),deep,o)
    }
  }
  const skip=i=>{
    const r=reserved.get(i)
    return r?(k,low)=>r.all.has(k)||low<y+.5&&r.ground.has(k):null
  }
  skip.doors=doors;skip.out=twOut
  return skip
}
// The slabs, caps and loggia walls of one column of a type's balconies (facades.js extras() draws their sheet
// fronts): q the middle of the column on the wall, w its half width, depth, rail; floors from 1 to floors-1.
export function balconyColumn(kits,{at,n,w,depth,rail,y,rise,floors,tint,fins}){
  const t=[n[1],-n[0]],[x,z]=at,wall=shade(tint,.97)
  for(let j=1;j<floors;j++){
    const f=y+j*rise
    kits.slab(x,f-.12,z,n,2*w+(fins?.3:.12),.2,depth+.06,shade(tint,.9))
    kits.slab(x,f+rail+.03,z,n,2*w+.06,.06,.1,PAINT.cap,{out:depth-.06})
    // The side caps a hair lower and the loggia walls a little proud of the slab: no two faces share a plane.
    if(!fins)for(const s of [-1,1])kits.slab(x+t[0]*s*w,f+rail+.025,z+t[1]*s*w,n,.1,.05,depth,PAINT.cap)
  }
  if(fins)for(const s of [-1,1]){
    const low=y+rise-.22,high=y+(floors-1)*rise+rail+.2
    kits.slab(x+t[0]*s*(w+.09),(low+high)/2,z+t[1]*s*(w+.09),n,.14,high-low,depth+.1,wall)
  }
}
// Vent stacks along the middle of a flat roof at height roof (two parts each), clear of its lift rooms; the plan
// test inside(line,x,z) keeps them on it. longest: its longest wall {tx,tz,len}; c its middle [x,z].
export function roofVents(kits,{c,longest,roof,line,inside,width}){
  if(!longest||width<6)return
  const off=Math.min(2.8,width*.22)
  ventSpots(longest.len-6).forEach((v,k)=>{
    const s=k%2?1:-1,x=c[0]+longest.tx*v-longest.tz*off*s,z=c[1]+longest.tz*v+longest.tx*off*s
    if(![[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]].every(([u,w])=>inside(line,x+u,z+w)))return
    const n=[longest.tx,longest.tz]
    kits.slab(x,roof+.45,z,n,.7,.9,.5,PAINT.vent,{out:-.25})
    kits.slab(x,roof+.94,z,n,.9,.08,.7,PAINT.coping,{out:-.35})
  })
}
// A chimney on a pitched roof: through the roof at x, z, from below the slope to over the ridge, with a cap.
export function chimney(kits,{x,z,n,roofAt,ridge}){
  let low=Infinity
  for(const [u,w] of [[.3,.3],[-.3,.3],[.3,-.3],[-.3,-.3]]){const r=roofAt(x+u,z+w);if(r===undefined)return;low=Math.min(low,r)}
  const top=Math.max(ridge+.65,low+1.1)
  kits.slab(x,(low-.2+top)/2,z,n,.56,top-low+.2,.56,PAINT.chimney,{out:-.28})
  kits.slab(x,top+.05,z,n,.72,.1,.72,PAINT.coping,{out:-.36})
}
export {UP}
