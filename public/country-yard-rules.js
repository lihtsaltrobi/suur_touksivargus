// B2262: the yard of a home outside the big cities (country-house-rules.js): a drive from the road to a place for the car beside the house,
// a hedge of spruce or a board fence towards the road, a potato patch, apple trees and currant bushes, a glasshouse, a pile of firewood, a
// well, and on a farm in the open a few big trees or a row of spruces against the wind. Pure: everything comes from where the house stands
// and what is round it, so every player sees the same yard. country-yard.js lays it on a tile.
import {OPEN,VILLAGE,SMALL} from './place-rules.js'

export const hash=(x,z,n)=>{let h=Math.imul(Math.round(x*10)^Math.imul(n,0x9e3779b9),0x85ebca6b)^Math.imul(Math.round(z*10)+0x3c6ef372,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296}

// Metres. reach: the longest drive that is made up (a farther house has its track on the map); side and back: how far a plot goes past the
// house; front, sides: the share of homes with a hedge or fence towards the road and along one side, by the kind of place.
export const YARD={
  reach:{[OPEN]:70,[VILLAGE]:50,[SMALL]:35,3:35},side:{[OPEN]:16,[VILLAGE]:11,[SMALL]:8,3:8},back:{[OPEN]:24,[VILLAGE]:18,[SMALL]:14,3:14},
  front:{[OPEN]:.15,[VILLAGE]:.5,[SMALL]:.85,3:.85},sides:{[OPEN]:.05,[VILLAGE]:.3,[SMALL]:.6,3:.6},
  garden:{[OPEN]:.75,[VILLAGE]:.7,[SMALL]:.6,3:.5},glass:{[OPEN]:.35,[VILLAGE]:.45,[SMALL]:.45,3:.35},
  apples:{[OPEN]:[3,8],[VILLAGE]:[2,6],[SMALL]:[1,4],3:[1,3]},wide:2.7,rut:.65,piece:4.5}
const SHELTER=[.16,.24] // B2434: the share of homes with a garage and with a roof on posts, where there is room
const COLORS={roof:[0x4c4f54,0x6b3f36,0x5a5046,0x3f4a44],spruce:0x2f5230,leafy:0x3f7034,fence:[0x7d7263,0x8a4a34,0x5b6f58,0xb9ae98,0x6b4a32],post:0x6a6257,glass:0xb4c8c4,frame:0x9db3ae,snow:0xe9edf1,wood:0xa07a4e,lid:0x6e6a63,stone:0xa3a099,rows:[0x4f7a35,0x5d8a3a,0x476e33]}

// The box round a plan along its longest wall: middle, u along it, half its length and width.
export function boxOf(line){
  let best=0,u=[1,0]
  for(let i=1;i<line.length;i++){const dx=line[i][0]-line[i-1][0],dz=line[i][1]-line[i-1][1],l=Math.hypot(dx,dz);if(l>best+1e-6){best=l;u=[dx/l,dz/l]}}
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9
  for(const [x,z] of line){const a=x*u[0]+z*u[1],b=x*-u[1]+z*u[0];a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
  const a=(a0+a1)/2,b=(b0+b1)/2
  return {x:a*u[0]-b*u[1],z:a*u[1]+b*u[0],u,half:[(a1-a0)/2,(b1-b0)/2]}
}
// The nearest point of the ways: {x, z, d, dx, dz (along the way), way, last: it is one of its two ends}.
export function nearestWay(ways,x,z,most){
  let best=null
  for(const w of ways)for(let i=1;i<w.line.length;i++){
    const [a,b]=w.line[i-1],dx=w.line[i][0]-a,dz=w.line[i][1]-b,l=Math.hypot(dx,dz);if(l<.1)continue
    const s=Math.max(0,Math.min(l,((x-a)*dx+(z-b)*dz)/l)),X=a+dx*s/l,Z=b+dz*s/l,d=Math.hypot(X-x,Z-z)
    if(d<(best?best.d-1e-6:most))best={x:X,z:Z,d,dx:dx/l,dz:dz/l,way:w,last:i===1&&s===0||i===w.line.length-1&&s===l}
  }
  return best
}

// line: the home's plan; place: the kind of place; ways: those near it that a car or a cart uses; others: the middles of the homes round it;
// streets(way): whether the way has a pavement (its houses get their front gardens with it, streets.js garden()); free(x,z,r,walls): nothing stands
// or runs there, with `walls` metres to a house. season: no beans in winter.
// {fields:[{ring, kind}], blocks:[{x, z, up, w, h, d, a, color, taper, solid}], trees:[[x, z, kind, size]], keep:[[x, z, r]]}
// only: nothing but the drive and what stands on it (B2434: a one-family house in a big city, whose garden the map's trees and the street's
// front gardens make). cars: where a car can stand, [x, z, heading], the first beside the house; garage: '' none, 'open' posts and a roof,
// 'walls' a garage whose door is up.
export function yardOf({line,place,ways,others=[],paved=()=>false,free,season='summer',only=false}){
  const box=boxOf(line),{x,z}=box,r=n=>hash(x,z,n),out={fields:[],blocks:[],trees:[],keep:[],drive:null}
  out.cars=[]
  const mine=[],clear=(X,Z,R,walls=.6)=>!mine.some(m=>Math.hypot(m[0]-X,m[1]-Z)<m[2]+R)&&free(X,Z,R,walls)
  const take=(X,Z,R)=>mine.push([X,Z,R])
  const road=nearestWay(ways,x,z,YARD.reach[place]+box.half[0])
  // f: from the house to the road, along whichever wall faces it; s: across.
  const to=road?[road.x-x,road.z-z]:[box.u[1],-box.u[0]],along=to[0]*box.u[0]+to[1]*box.u[1],over=to[1]*box.u[0]-to[0]*box.u[1]
  const end=Math.abs(along)/Math.max(box.half[0],1)>Math.abs(over)/Math.max(box.half[1],1)*1.6
  const f=end?box.u.map(v=>v*Math.sign(along)):[-box.u[1]*Math.sign(over||1),box.u[0]*Math.sign(over||1)],s=[-f[1],f[0]]
  const [hf,hs]=end?box.half:[box.half[1],box.half[0]],at=(a,b)=>[x+s[0]*a+f[0]*b,z+s[1]*a+f[1]*b],turn=Math.atan2(f[0],f[1]),across=Math.atan2(s[0],s[1])
  // The plot ends halfway to the next home.
  const edge=k=>{let w=hs+YARD.side[place];for(const [X,Z] of others){const a=((X-x)*s[0]+(Z-z)*s[1])*k,b=Math.abs((X-x)*f[0]+(Z-z)*f[1]);if(a>hs&&b<a+12)w=Math.min(w,a/2)}return Math.max(hs+1.5,w)}
  const w=[edge(-1),edge(1)],back=hf+YARD.back[place]
  const white=season==='winter',lid=c=>white?COLORS.snow:c // the lids and the hedges carry snow
  const block=(X,Z,up,W,h,d,a,color,taper=1,solid=false)=>out.blocks.push({x:X,z:Z,up,w:W,h,d,a,color,taper,solid})

  // B2434: a roof over the car, open towards the road. p(d, o): from the car's middle towards the road and across.
  const under=(kind,p,a)=>{
    const paint=COLORS.fence[Math.floor(r(32)*COLORS.fence.length)],roof=lid(COLORS.roof[Math.floor(r(33)*COLORS.roof.length)])
    if(kind==='open')for(const d of [-2.75,2.6])for(const o of [-1.7,1.7])block(...p(d,o),-.05,.14,2.35,.14,a,COLORS.post,1,true)
    else{for(const o of [-1.75,1.75])block(...p(0,o),-.05,.16,2.35,5.7,a,paint,1,true);block(...p(-2.8,0),-.05,3.5,2.35,.16,a,paint,1,true);block(...p(2.72,0),2.02,3.36,.28,.14,a,paint)}
    block(...p(0,0),2.28,4,.16,6.3,a,roof)
  }
  // ---- The drive: to a place beside the house, the side that is nearer to the road first; none where a way reaches the house already.
  let side=r(1)<.5?-1:1
  if(road){
    const half=road.way.width/2,sides=[side,-side]
    const spots=[...sides.map(k=>[k*(hs+3.3),Math.max(0,hf-3)]),[0,hf+5],...sides.map(k=>[k*(hs+3.3),-hf+2])]
    if(road.d-half>hf+2.5||w.some(v=>v>hs+4))for(const [a,b] of spots){
      const [X,Z]=at(a,b)
      if(!clear(X,Z,2.4,.5))continue
      const q=nearestWay([road.way],X,Z,1e3),dx=q.x-X,dz=q.z-Z,l=Math.hypot(dx,dz)
      if(l<half+3||l>YARD.reach[place]+6)continue
      const ux=dx/l,uz=dz/l,len=q.last?l+.5:l-half+.5 // up to the asphalt
      let ok=true
      for(let d=2;ok&&d<l-half-1;d+=2)ok=clear(X+ux*d,Z+uz*d,1.5,.2)
      if(!ok)continue
      const p=(d,o)=>[X+ux*d-uz*o,Z+uz*d+ux*o],band=(d0,d1,o,W)=>[p(d0,o-W/2),p(d0,o+W/2),p(d1,o+W/2),p(d1,o-W/2)]
      // On a farm two ruts with grass between, elsewhere gravel.
      const kind=place===OPEN&&r(2)<.6?'dirt':'gravel'
      if(kind==='dirt')for(const o of [-.75,.75])out.fields.push({ring:band(2.4,len,o,YARD.rut),kind})
      else out.fields.push({ring:band(2.4,len,0,YARD.wide),kind})
      // B2434: a second car stands beside the first where there is room, else behind it on a long drive.
      const nose=Math.atan2(ux,uz)+(r(31)<.75?0:Math.PI),beside=[2.75,-2.75].find(o=>clear(...p(0,o),2.3,.5)),behind=l-half>9.5&&[4.4,5.9,7.4].every(d=>clear(...p(d,0),2,.2))
      const stand=o=>{for(const d of [-1.3,1.3]){take(...p(d,o),1.7);out.keep.push([...p(d,o),2])}}
      out.cars.push([X,Z,nose])
      const shelter=[-2.4,0,2.4].every(d=>[-1,1].every(o=>clear(...p(d,o),1.05,.15)))?r(30)<SHELTER[0]?'walls':r(30)<SHELTER[0]+SHELTER[1]?'open':'':''
      if(beside!==undefined&&!shelter)out.cars.push([...p(0,beside),nose]);else if(behind)out.cars.push([...p(5.9,0),Math.atan2(ux,uz)])
      if(beside!==undefined&&!shelter){out.fields.push({ring:band(-2.8,2.5,beside/2,7.3),kind});take(...p(0,beside),2.5);out.keep.push([...p(0,beside),2.9]);stand(beside)}
      else out.fields.push({ring:band(-2.8,2.5,0,4.6),kind})
      if(shelter)under(shelter,p,Math.atan2(ux,uz))
      out.garage=shelter
      take(X,Z,2.8);out.keep.push([X,Z,shelter?3.6:3.2]);stand(0)
      for(let d=3.5;d<l-half;d+=3){const [u,v]=p(d,0);take(u,v,1.7);out.keep.push([u,v,2])}
      out.drive={x:X,z:Z,to:[q.x,q.z],len:l-half,kind}
      if(Math.abs(a)>1)side=Math.sign(a)
      break
    }
  }
  if(only)return out
  // ---- Hedges and fences: pieces of at most YARD.piece metres, left out where the drive, a path or a tree needs the ground.
  const hedge=place===OPEN?r(3)<.8:r(3)<.5,board=COLORS.fence[Math.floor(r(4)*COLORS.fence.length)],high=hedge?1.25+.5*r(5):1.05,green=r(6)<.7?COLORS.spruce:COLORS.leafy
  const run=(A,B)=>{
    const L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.ceil(L/YARD.piece)),l=L/n,ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L,a=Math.atan2(ux,uz)
    for(let i=0;i<n;i++){
      const d=(i+.5)*l,X=A[0]+ux*d,Z=A[1]+uz*d
      if(![-.4,0,.4].every(k=>clear(X+ux*l*k,Z+uz*l*k,.55,1)))continue
      const top=high+.14*(hash(X,Z,10)-.5)
      if(hedge){block(X,Z,-.05,.95,top,l*1.05,a,green,.95,true);if(white)block(X,Z,top-.1,.97,.13,l*1.03,a,COLORS.snow,.94)}
      else{block(X,Z,.12,.045,high-.12,l,a,board,1,true);block(X-ux*l/2,Z-uz*l/2,-.05,.11,high+.12,.11,a,COLORS.post)}
      for(const k of [-.33,0,.33])out.keep.push([X+ux*l*k,Z+uz*l*k,.9]) // all along, for the next yard's drive
    }
  }
  const ends=[]
  if(road&&!paved(road.way)&&r(7)<YARD.front[place]){
    // Along the road, not along the house.
    const off=road.way.width/2+1.9,gap=road.d-hf-off
    if(gap>1.5&&gap<30){
      const k=Math.sign(road.dx*s[0]+road.dz*s[1])||1,n=[(x-road.x)/road.d,(z-road.z)/road.d]
      const p=d=>[road.x+road.dx*k*d+n[0]*off,road.z+road.dz*k*d+n[1]*off]
      run(p(-w[0]),p(w[1]));ends.push(gap+hf)
    }
  }
  if(r(8)<YARD.sides[place])run(at(w[1]-.2,Math.min(ends[0]??hf,hf+12)),at(w[1]-.2,-hf-4))
  // ---- Behind the house: the potato patch, the glasshouse, currant bushes, apple trees.
  const spot=(R,walls,list)=>{for(const [a,b] of list){const [X,Z]=at(a,b);if(clear(X,Z,R,walls))return [X,Z]}return null}
  const K=-side,behind=-hf-6
  if(r(9)<YARD.garden[place]){
    const W=place===OPEN?7:4.6,D=place===OPEN?9:6.5,q=spot(Math.max(W,D)/2,1.5,[[K*(hs-1),behind-1],[0,behind-2],[K*(hs+6),-2],[-K*(hs-1),behind-2],[K*(hs+7),hf+4]])
    if(q){
      const [X,Z]=q,p=(a,b)=>[X+s[0]*a+f[0]*b,Z+s[1]*a+f[1]*b]
      out.fields.push({ring:[p(-W/2,-D/2),p(-W/2,D/2),p(W/2,D/2),p(W/2,-D/2)],kind:'dirt'})
      const rows=Math.floor(W/1.15)
      if(season!=='winter')for(let i=0;i<rows;i++){const [u,v]=p((i+.5-rows/2)*1.15,0);block(u,v,.02,.5,season==='spring'?.14:.24+.22*hash(u,v,11),D-.8,turn,COLORS.rows[(i+Math.floor(r(12)*3))%3],.6)}
      take(X,Z,Math.max(W,D)/2);out.keep.push([X,Z,Math.max(W,D)/2])
    }
  }
  if(r(13)<YARD.glass[place]){
    const q=spot(2.5,1.2,[[-K*(hs-2),behind],[K*(hs+4),-hf],[0,behind-9],[K*hs,behind-9],[-K*(hs+4),-hf-3]])
    if(q){block(...q,-.05,2.5,1.65,4.2,turn,COLORS.glass,.96,true);block(...q,1.6,2.4,.75,4.05,turn,lid(COLORS.frame),.45);take(...q,2.5);out.keep.push([...q,2.8])}
  }
  if(r(14)<.5){
    const q=[K*(hs+.75),-K*(hs+.75)].map(a=>at(a,-hf*.3)).find(([X,Z])=>clear(X,Z,.5,.1)&&clear(X,Z,1.2,0))
    if(q){block(...q,-.05,.7,1.25,Math.min(3,hf*1.1),turn,COLORS.wood,1,true);block(...q,1.2,.95,.07,Math.min(3,hf*1.1)+.2,turn,lid(COLORS.lid));take(...q,1.5)}
  }
  if(place!==3&&r(15)<(place===OPEN?.4:.25)){
    const q=spot(1,2,[[-side*(hs*.4),hf+5.5],[K*(hs+4),hf+2],[K*(hs+4),-hf]])
    if(q){block(...q,-.05,1.15,.85,1.15,turn,COLORS.stone,.98,true);block(...q,.8,1.3,.1,1.3,turn,lid(COLORS.wood));take(...q,1);out.keep.push([...q,1.2])}
  }
  const plant=(a,b,kind,size,R=1.6,walls=2.4)=>{const [X,Z]=at(a,b);if(!clear(X,Z,R,walls))return false;take(X,Z,R);out.trees.push([X,Z,kind,size]);return true}
  const [least,most]=YARD.apples[place];let apples=least+Math.floor(r(16)*(most-least+1))
  // An orchard of rows some five metres apart on the side away from the drive, then behind.
  for(const [a0,b0] of [[K*(hs+4.5),hf],[-K*(hs-2),-hf-7],[K*(hs+4.5),-hf-8]])for(let j=0;j<3&&apples>0;j++)for(let i=0;i<2&&apples>0;i++){
    const a=a0+Math.sign(a0||1)*i*5,b=b0-j*5
    if(a<-w[0]+1||a>w[1]-1||b<-back)continue
    if(plant(a+(hash(x+i,z+j,17)-.5),b+(hash(x+i,z+j,18)-.5),'broadleaf',.52+.16*hash(x+i,z+j,19)))apples--
  }
  if(r(20)<.6)for(let i=0,n=2+Math.floor(r(21)*3);i<n;i++)plant(K*(hs+2.6),-hf+i*1.9,'bush',.6,.7,1.2)
  // The big ones: birch, linden, maple, a spruce.
  const big=['birch','linden','birch','maple','spruce'],many=place===OPEN?2+Math.floor(r(22)*3):place===VILLAGE?1+Math.floor(r(22)*2):r(22)<.6?1:0
  let stood=0
  for(const [a,b] of [[side*(hs+9),hf+4],[K*(hs+10),hf+7],[side*(hs+7),-hf-8],[0,-back+3],[K*(hs+12),-hf-6]]){
    if(stood>=many)break
    if((a<0?-a>w[0]+2:a>w[1]+2))continue
    if(plant(a+2*(hash(x+a,z,23)-.5),b+2*(hash(x,z+b,24)-.5),big[Math.floor(hash(x+a,z+b,place===OPEN?25:26)*(big.length))],.95+.35*hash(x+a,z+b,27),2.4,3.2))stood++
  }
  if(place===OPEN&&r(28)<.3)for(let i=0,k=r(29)<.5?-1:1;i<7;i++)plant(k*(hs+YARD.side[OPEN]),hf-i*3.4,'spruce',.8+.25*hash(x+i,z,30),1.4,2)
  return out
}
// Behind a block of flats: two or three birches or lindens, planted when it was built.
export function blockTrees({line,free}){
  const box=boxOf(line),out=[],k=hash(box.x,box.z,40)<.5?-1:1
  for(let i=0,n=2+Math.floor(hash(box.x,box.z,41)*2);i<n;i++){
    const a=((i+.5)/n*2-1)*box.half[0],q=[k,-k].map(m=>[box.x+box.u[0]*a-box.u[1]*m*(box.half[1]+7),box.z+box.u[1]*a+box.u[0]*m*(box.half[1]+7)]).find(p=>free(...p,2,4.5))
    if(q)out.push([...q,hash(box.x,box.z,42)<.65?'birch':'linden',1.1+.4*hash(...q,43)])
  }
  return out
}
