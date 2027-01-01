// B2422: a square of the far country level (docs/far-country.md) from a block of the packed country (far-rules.js): the same numbers a square of the
// middle level's file holds (middle-rules.js decode), so middle.js draws it with the same shaders. Made in a tile worker, pure.
//
// Level 0 is a quarter of a block (1200 m: as much ground as a file of the middle level), level 1 the whole (2400 m). A wood is a closed mass: a lid
// over its crowns with walls where it ends, dark, in the ground's own mesh; out of it stand single crowns (instances, as in the city), all
// of those at its edge and a few inside. So its edge against the sky is one of trees, and no sky shows through it.
import {CELL as FINE,SIDE,FOREST,PARK,MEADOW,WOODLAND,plantings} from './landcover-rules.js'
import {coverAt,noise} from './ground-paint-rules.js'
import {surfaces,classes} from './road-surface.js'
import {curve} from './curve-rules.js'
import {thin} from './lane-path.js'
import {TILE,REACH,WIDE,ROOMS,KINDS,TURNS,FLAT,PLAIN} from './middle-rules.js'
import {CELL,CELLS,POINTS,SIZE,STEP,TREES,WATER,TILES,ROOF} from './far-rules.js'

// size: a square, in metres; ground: metres between its points of height; wood: a cell of the woods' lid; picture: points along the ground's picture;
// road: the narrowest that is a band of its own (at level 1 the others are in the picture); house: the smallest, m2; stretch: metres to a packed 1; twice
// the city's at both levels, by which middle.js knows a square of the country: it is twice as wide as the city's of that level.
export const MAKE=[
  {size:SIZE/2,ground:50,wood:20,picture:120,road:0,house:0,stretch:REACH*2},
  {size:SIZE,ground:100,wood:40,picture:120,road:7,house:90,stretch:REACH*2},
]
// The wood: metres its lid is high, where it ends and inside, and by how much it goes up and down; the crowns over it.
export const WOOD={high:10.5,edge:.38,rough:.38,ever:.55}
const linear=Float32Array.from({length:256},(_,v)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})
const srgb=v=>{v=Math.max(0,Math.min(1,v));return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)}
const hex=h=>[linear[h>>16],linear[h>>8&255],linear[h&255]]
// The mean colours (light, not sRGB) of the near trees' crowns, read from the city's middle files: one that sheds its leaves, one that keeps its needles.
export const LEAFY=[.19,.36,.047],NEEDLE=[.02,.086,.035]
const SEA=[0x6f,0x9d,0xb0],ROAD=classes.map(k=>hex(surfaces[k].color).map((v,i)=>(v+hex(surfaces[k].worn??surfaces[k].color)[i])/2)),TAR=ROAD.map(c=>c.map(srgb))
const LIES={water:0,road:70,ground:255} // tools/middle-reduce.mjs
// What the last number of a corner's colour says in the ground's mesh (middle.js): its picture, a road, or a thing of its own colour that stands on it, from
// one that sheds its leaves (LEAVES) to one that never changes (STAYS).
export const PICTURE=255,BAND=0,LEAVES=64,STAYS=128
const hash=(a,b,k)=>{let h=Math.imul(a|0,0x27d4eb2d)^Math.imul(b|0,0x165667b1)^Math.imul(k,0x9e3779b1);h=Math.imul(h^h>>>15,0x85ebca6b);h^=h>>>13;return (h>>>0)/4294967296}
const light=v=>Math.round(255*Math.max(0,Math.min(1,v))),snorm=(v,most)=>Math.max(-most,Math.min(most,Math.round(v*most)))

// The ground's height anywhere in a block: on the two triangles of each of its cells of `step` metres, as they are drawn.
export function heightOf(u,step=STEP){
  const by=step/STEP
  return (x,z)=>{
    const a=Math.max(0,Math.min(SIZE-.01,x-u.x0))/step,b=Math.max(0,Math.min(SIZE-.01,z-u.z0))/step,i=Math.floor(a),j=Math.floor(b),p=a-i,q=b-j,at=(i,j)=>u.heights[j*by*POINTS+i*by]
    const ne=at(i+1,j),sw=at(i,j+1)
    return p+q<1?(w=>w+(ne-w)*p+(sw-w)*q)(at(i,j)):(w=>w+(sw-w)*(1-p)+(ne-w)*(1-q))(at(i+1,j+1))
  }
}
// The cells of `size` metres that a road wide enough goes through with its edges, and which roads those are.
function crossed(u,size,least){
  const n=SIZE/size,out=new Map()
  for(const r of u.roads){
    if(r.width<least)continue
    for(let k=1;k<r.line.length;k++){
      const [ax,az]=r.line[k-1],[bx,bz]=r.line[k],len=Math.hypot(bx-ax,bz-az)||1,many=Math.ceil(len/(size/3)),nx=-(bz-az)/len*(r.width/2+1.5),nz=(bx-ax)/len*(r.width/2+1.5)
      for(let q=0;q<=many;q++)for(let side=-1;side<2;side++){const i=Math.floor((ax+(bx-ax)*q/many+nx*side-u.x0)/size),j=Math.floor((az+(bz-az)*q/many+nz*side-u.z0)/size);if(i<0||j<0||i>=n||j>=n)continue;const key=j*n+i,l=out.get(key);if(!l)out.set(key,[[r,k]]);else if(l.at(-1)[0]!==r||l.at(-1)[1]!==k)l.push([r,k])}
    }
  }
  return out
}
// Metres from x, z to the nearest edge of the roads in the cells round it.
function clear(cells,size,u){
  const n=SIZE/size
  return (x,z,least)=>{
    const i=Math.floor((x-u.x0)/size),j=Math.floor((z-u.z0)/size)
    for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++)if(a>=0&&b>=0&&a<n&&b<n)for(const [r,k] of cells.get(b*n+a)||[]){
      const [ax,az]=r.line[k-1],dx=r.line[k][0]-ax,dz=r.line[k][1]-az,f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
      if(Math.hypot(x-ax-dx*f,z-az-dz*f)<r.width/2+least)return false
    }
    return true
  }
}
// The land cover of one tile of the block as the near tile has it: 30 x 30 cells of 10 m.
function tileCover(u,p,q){
  const out=new Uint8Array(SIDE*SIDE)
  for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++)out[j*SIDE+i]=u.cover[(q*15+(j>>1))*CELLS+p*15+(i>>1)]
  return out
}

// B2425: the block's roads as the near tiles draw them: the curve through their nodes (curve-rules.js), to a hand's breadth or two. Once a block.
const bent=u=>{
  if(!u.bent){u.bent=true;u.roads=u.roads.map(r=>{const at=r.bridge||r.width<5?null:curve(r.line,{fixed:()=>true});return at?.at?{...r,line:thin(at.line,()=>false,.3)}:r})}
  return u
}
// level, which quarter of the block (level 0: 0 to 3, row by row), u: unpack(); skip: quarters that are not this level's (the city's files have them).
export function make(u,level,quarter=0,skip=[]){
  bent(u)
  const M=MAKE[level],{size}=M,half=size/2,x0=u.x0+(level?0:quarter%2*size),z0=u.z0+(level?0:(quarter>>1)*size),x=x0+half,z=z0+half
  const gone=(px,pz)=>skip.length>0&&skip.includes(Math.min(1,Math.max(0,Math.floor((px-u.x0)/(SIZE/2))))+2*Math.min(1,Math.max(0,Math.floor((pz-u.z0)/(SIZE/2)))))
  const height=heightOf(u,M.ground),n=size/M.ground,line=n+1,h=new Float32Array(line*line);let y=0
  for(let j=0;j<line;j++)for(let i=0;i<line;i++)y+=h[j*line+i]=height(x0+i*M.ground,z0+j*M.ground)
  y/=h.length
  const s={level,made:1,x,z,y,size:M.picture,stretch:M.stretch},S=M.stretch,g=lists()
  const at=(px,py,pz)=>[snorm((px-x)/S,32767),snorm((py-y)/S,32767),snorm((pz-z)/S,32767)]
  const put=(px,py,pz,nx,ny,nz,c,kind)=>{const k=g.position.length/4,l=Math.hypot(nx,ny,nz)||1;g.position.push(...at(px,py,pz),0);g.normal.push(snorm(nx/l,127),snorm(ny/l,127),snorm(nz/l,127),0);g.tint.push(light(c[0]),light(c[1]),light(c[2]),kind);return k}
  const quad=(a,b,c,d)=>g.index.push(a,c,b,b,c,d)
  // ---- The ground, with a hem under its edge (tools/middle-reduce.mjs ground) ----
  const WHITE=[1,1,1],get=(i,j)=>h[Math.max(0,Math.min(n,j))*line+Math.max(0,Math.min(n,i))]
  for(let j=0;j<line;j++)for(let i=0;i<line;i++)put(x0+i*M.ground,h[j*line+i],z0+j*M.ground,get(i-1,j)-get(i+1,j),2*M.ground,get(i,j-1)-get(i,j+1),WHITE,PICTURE)
  const open=(i,j)=>!gone(x0+(i+.5)*M.ground,z0+(j+.5)*M.ground)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(open(i,j))quad(j*line+i,j*line+i+1,(j+1)*line+i,(j+1)*line+i+1)
  const hem=(a,b)=>{const [c,d]=[a,b].map(k=>put(x0+k%line*M.ground,h[k]-6,z0+Math.floor(k/line)*M.ground,0,1,0,WHITE,PICTURE));g.index.push(a,b,c,c,b,d)}
  for(let k=1;k<line;k++){if(open(k-1,0))hem(k,k-1);if(open(k-1,n-1))hem(n*line+k-1,n*line+k);if(open(0,k-1))hem((k-1)*line,k*line);if(open(n-1,k-1))hem(k*line+n,(k-1)*line+n)}
  // ---- The woods' lid ----
  const W=M.wood,many=size/W,by=W/CELL,ci=Math.round((x0-u.x0)/CELL),cj=Math.round((z0-u.z0)/CELL),ways=crossed(u,W,level?M.road:4),wide=SIZE/W,oi=Math.round((x0-u.x0)/W),oj=Math.round((z0-u.z0)/W)
  const wood=new Uint8Array(many*many) // 1: under the lid; 2: a wood with a road through it, its trees only
  for(let j=0;j<many;j++)for(let i=0;i<many;i++){
    let trees=0;for(let q=0;q<by;q++)for(let p=0;p<by;p++)trees+=u.cover[(cj+j*by+q)*CELLS+ci+i*by+p]===FOREST
    if(trees*2<by*by||gone(x0+(i+.5)*W,z0+(j+.5)*W))continue
    wood[j*many+i]=ways.has((oj+j)*wide+oi+i)?2:1
  }
  const lid=(i,j)=>i<0||j<0||i>=many||j>=many?0:wood[j*many+i]===1,corner=new Int32Array((many+1)**2).fill(-1),up=new Float32Array((many+1)**2),px=new Float32Array((many+1)**2),pz=new Float32Array((many+1)**2)
  for(let j=0;j<=many;j++)for(let i=0;i<=many;i++){
    const round=lid(i-1,j-1)+lid(i,j-1)+lid(i-1,j)+lid(i,j);if(!round)continue
    const k=j*(many+1)+i,a=Math.round((x0+i*W)/W),b=Math.round((z0+j*W)/W),rim=i===0||j===0||i===many||j===many // the next square goes on from there
    const still=rim||[[i-1,j-1],[i,j-1],[i-1,j],[i,j]].some(([p,q])=>wood[q*many+p]===2) // and a road must not get under it
    px[k]=x0+i*W+(still?0:(hash(a,b,1+level)-.5)*W*.5);pz[k]=z0+j*W+(still?0:(hash(a,b,3+level)-.5)*W*.5)
    const patch=.85+.3*noise(px[k]/170,pz[k]/170)
    up[k]=WOOD.high*patch*(round<4&&!rim?WOOD.edge+.3*hash(a,b,5):1-WOOD.rough*hash(a,b,5))
  }
  const paint=(a,b)=>{const t=WOOD.ever+.5*(noise(a*W/120+9,b*W/120)-.5)+.5*(hash(a,b,7)-.5),e=Math.max(0,Math.min(1,t));return [LEAFY.map((v,q)=>(v+(NEEDLE[q]-v)*e)*.62),LEAVES+Math.round(e*(STAYS-LEAVES))]}
  for(let j=0;j<=many;j++)for(let i=0;i<=many;i++){
    const k=j*(many+1)+i;if(!up[k])continue
    const v=(p,q)=>{const o=Math.max(0,Math.min(many,q))*(many+1)+Math.max(0,Math.min(many,p));return up[o]||up[k]},[c,kind]=paint(Math.round(x0/W)+i,Math.round(z0/W)+j)
    corner[k]=put(px[k],height(px[k],pz[k])+up[k],pz[k],v(i-1,j)-v(i+1,j),W*.9,v(i,j-1)-v(i,j+1),c,kind)
  }
  const side=(k,l,nx,nz)=>{ // the wall under the lid's edge from k to l
    const foot=[k,l].map(o=>{const [c,kind]=paint(o,7);return put(px[o],height(px[o],pz[o])-1,pz[o],nx,.35,nz,c.map(v=>v*.62),kind)})
    const top=[k,l].map(o=>{const [c,kind]=paint(o,7);return put(px[o],height(px[o],pz[o])+up[o],pz[o],nx,.8,nz,c,kind)})
    g.index.push(foot[0],top[0],foot[1],foot[1],top[0],top[1])
  }
  const L=many+1
  for(let j=0;j<many;j++)for(let i=0;i<many;i++){
    if(!lid(i,j))continue
    const a=j*L+i,b=a+1,c=a+L,d=c+1
    if((i+j)%2)quad(corner[a],corner[b],corner[c],corner[d]);else g.index.push(corner[a],corner[c],corner[d],corner[a],corner[d],corner[b])
    if(!lid(i,j-1))side(a,b,0,-1)
    if(!lid(i+1,j))side(b,d,1,0)
    if(!lid(i,j+1))side(d,c,0,1)
    if(!lid(i-1,j))side(c,a,-1,0)
  }
  // ---- Single crowns: where the near tiles have theirs (landcover-rules.js plantings) ----
  const tree=[],crown=[],free=clear(ways,W,u);let top=0
  const plant=(px,pz,size,ever,more=1)=>{
    const high=size*(ever?7.3:5.8)*(more>1?1.12:1),round=size*(ever?1.5:1.75)*more,own=.8+.4*hash(px,pz,11),c=ever?NEEDLE:LEAFY,ground=height(px,pz)
    tree.push(...at(px,ground,pz),snorm(high/S,32767));crown.push(...c.map(v=>light(v*own)),Math.min(127,Math.round(round*REACH/S*255/2/WIDE))+(ever?128:0));top=Math.max(top,ground+high-y)
  }
  const inWood=(px,pz)=>{const i=Math.floor((px-x0)/W),j=Math.floor((pz-z0)/W);return i<0||j<0||i>=many||j>=many?1:wood[j*many+i]}
  const t0=level?0:quarter%2*4,t1=level?0:(quarter>>1)*4,tiles=size/TILE
  for(let q=t1;q<t1+tiles;q++)for(let p=t0;p<t0+tiles;p++){
    const tx=u.x0+p*TILE,tz=u.z0+q*TILE;if(gone(tx+150,tz+150))continue
    const grid=tileCover(u,p,q)
    for(let j=0;j<SIDE;j+=2)for(let i=0;i<SIDE;i+=2)if(grid[j*SIDE+i]===TREES){
      const a=tx+i*FINE,b=tz+j*FINE,r=hash(a,b,12);if(level&&r>.5)continue
      const u1=a+4+12*hash(a,b,13),v1=b+4+12*hash(a,b,14);if(free(u1,v1,3))plant(u1,v1,1.1+.7*hash(a,b,15),r<.1,level?1.5:1.15)
    }
    for(const [wx,wz,kind,grown,layer] of plantings(grid,tx,tz)){
      if(layer)continue
      if(kind==='bush'){if(!level&&hash(wx*10,wz*10,18)<.5&&free(wx,wz,2.5)&&!inWood(wx,wz))plant(wx,wz,.32*grown+.12,false,1.6);continue}
      const r=hash(wx*10,wz*10,16);let more=1
      const in0=inWood(wx,wz)
      if(grid[Math.floor((wz-tz)/FINE)*SIDE+Math.floor((wx-tx)/FINE)]===FOREST){
        // At the edge of the wood all of them (level 1: each fourth), inside each so many-th, wider: what stands out of the lid.
        const e=level?24:10,edge=in0===2||!(inWood(wx-e,wz)===1&&inWood(wx+e,wz)===1&&inWood(wx,wz-e)===1&&inWood(wx,wz+e)===1)
        if(r>(level?edge?.3:.03:edge?.9:.12))continue
        more=level?1.7:edge?1.35:1.5
      }else{if(level&&r>.3)continue;more=level?1.5:1.1}
      if(free(wx,wz,2+grown))plant(wx,wz,grown,kind==='spruce'||hash(wx*10,wz*10,17)<.25,more)
    }
  }
  // ---- Roads as bands that lie on the ground ----
  for(const r of u.roads){
    if(r.width<M.road||r.width<4)continue
    const c=ROAD[r.surface]||ROAD[0],ends=r.bridge&&[r.line[0],r.line.at(-1)].map(p=>height(...p));let long=0,all=0,was=null
    for(let k=1;k<r.line.length;k++)all+=Math.hypot(r.line[k][0]-r.line[k-1][0],r.line[k][1]-r.line[k-1][1])
    for(let k=1;k<r.line.length;k++){
      const [ax,az]=r.line[k-1],[bx,bz]=r.line[k],len=Math.hypot(bx-ax,bz-az)||1,pieces=Math.max(1,Math.ceil(len/25)),nx=-(bz-az)/len*r.width/2,nz=(bx-ax)/len*r.width/2
      if(Math.max(ax,bx)<x0-10||Math.min(ax,bx)>x0+size+10||Math.max(az,bz)<z0-10||Math.min(az,bz)>z0+size+10){long+=len;was=null;continue}
      for(let q=was?1:0;q<=pieces;q++){
        const cx=ax+(bx-ax)*q/pieces,cz=az+(bz-az)*q/pieces
        if(Math.abs(cx-x)>half+6||Math.abs(cz-z)>half+6||gone(cx,cz)){was=null;continue}
        let hy=height(cx,cz);if(ends)hy=Math.max(hy,ends[0]+(ends[1]-ends[0])*(long+len*q/pieces)/all)
        const now=[1,-1].map(v=>put(cx+nx*v,hy+.15,cz+nz*v,0,1,0,c,BAND))
        if(was)g.index.push(was[0],now[0],was[1],was[1],now[0],now[1])
        was=now
      }
      long+=len
    }
  }
  // ---- Houses: each a box with a roof ----
  const o={...lists(),wall:[],house:[]},list=u.houses.filter(q=>Math.abs(q.x-x)<half&&Math.abs(q.z-z)<half&&q.long*q.wide>=M.house&&!gone(q.x,q.z)),boxes=[]
  for(const q of list){
    const c=Math.cos(q.turn),e=Math.sin(q.turn),corner=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[q.x+(a*q.long*c-b*q.wide*e)/2,q.z+(a*q.long*e+b*q.wide*c)/2]),floor=Math.min(...corner.map(p=>height(...p)))
    const flat=!q.roof,eaves=flat?q.high:q.high-Math.min(Math.min(q.long,q.wide)*.2,2.7,q.high*.29)
    boxes.push({q,corner,floor,top:floor+eaves,ridge:floor+q.high,flat,wall:STRIP[q.wall]||STRIP[1],roof:flat?STRIP[6]:STRIP[ROOF[q.roof]],room:1+Math.floor(hash(q.x,q.z,23)*800)})
    top=Math.max(top,floor+q.high-y)
  }
  if(level)for(const b of boxes){ // in the ground's mesh: from here they are spots of colour
    const v=b.corner.map(([a,c],i)=>{const [p,q]=b.corner[(i+1)%4],nx=q-c,nz=a-p;return [put(a,b.floor-1,c,nx,0,nz,b.wall,STAYS),put(p,b.floor-1,q,nx,0,nz,b.wall,STAYS),put(a,b.top,c,nx,0,nz,b.wall,STAYS),put(p,b.top,q,nx,0,nz,b.wall,STAYS)]})
    for(const [a,c,d,e] of v)g.index.push(a,d,c,c,d,e)
    roofOf(b,(p,nx,ny,nz)=>put(...p,nx,ny,nz,b.roof,STAYS),(a,c,d)=>g.index.push(a,c,d))
  }else{
    const keep=(v,c)=>{const t=Math.round(c/TILE)*TILE;return Math.max(t-TILE/2+6,Math.min(t+TILE/2-6,v))}
    const corner=(p,kind,c,room,along,rise,mid)=>{o.position.push(...at(...p),0);o.tint.push(...c.map(light),255);o.wall.push(snorm(along/TURNS,32767),snorm(rise/TURNS,32767),snorm(room/ROOMS,32767),snorm(kind/KINDS,32767));o.house.push(...mid,0);return o.position.length/4-1}
    for(const b of boxes)b.mid=[snorm((keep(b.q.x,b.q.x)-x)/S,127),snorm((b.floor-y)/S,127),snorm((keep(b.q.z,b.q.z)-z)/S,127)]
    for(const b of boxes)b.corner.forEach((a,i)=>{const c=b.corner[(i+1)%4],long=Math.hypot(c[0]-a[0],c[1]-a[1]),rise=b.top-b.floor;for(const [p,f,q,v] of [[a,b.floor-1,0,0],[c,b.floor-1,long,0],[a,b.top,0,rise],[c,b.top,long,rise]])corner([p[0],f,p[1]],PLAIN,b.wall,b.room,q,v,b.mid)})
    for(const b of boxes)roofOf(b,(p,nx,ny,nz,wall)=>corner(p,FLAT,wall?b.wall:b.roof,0,0,0,b.mid),(a,c,d)=>o.index.push(a,c,d))
  }
  s.ground={...typed(g),pattern:0};s.houses={...typed(o),wall:Int16Array.from(o.wall),house:Int8Array.from(o.house),pattern:level?0:boxes.length*4};s.trees={tree:Int16Array.from(tree),crown:Uint8Array.from(crown),count:tree.length/4}
  for(const part of ['ground','houses'])s[part].count=s[part].position.length/4
  s.picture=picture(u,M,x0,z0,level)
  s.low=Math.min(...h)-6-y;s.high=Math.max(Math.max(...h)+WOOD.high*1.3-y,top)
  return s
}
// The mean colour (light) of each strip of the walls' picture, the first sixteen of tools/middle-reduce.mjs WALLS: walls, and roofs 7, 14 and 15.
export const STRIP=[[.484,.193,.151],[.665,.589,.416],[.28,.407,.378],[.642,.391,.14],[.248,.308,.388],[.439,.358,.307],[.233,.225,.246],[.083,.096,.155],[.26,.322,.287],[.485,.262,.178],[.751,.473,.289],[.687,.608,.365],[.29,.348,.39],[.341,.374,.36],[.465,.083,.043],[.112,.315,.224]]
function roofOf(b,put,face){
  const {corner:c,top,ridge,q}=b,p=(k,h=top)=>[c[k][0],h,c[k][1]]
  if(b.flat){const v=[0,1,2,3].map(k=>put(p(k),0,1,0));face(v[0],v[2],v[1]);face(v[0],v[3],v[2]);return}
  // The ridge along its longer side.
  const k=q.long>=q.wide?0:1,mid=(a,d)=>[(c[a][0]+c[d][0])/2,ridge,(c[a][1]+c[d][1])/2],[A,B,C,D]=[k,(k+1)%4,(k+2)%4,(k+3)%4],e=mid(D,A),f=mid(B,C)
  for(const [a,d,m,w] of [[A,B,f,e],[C,D,e,f]]){const nx=c[d][1]-c[a][1],nz=c[a][0]-c[d][0],l=Math.hypot(nx,nz)||1,v=[put(p(a),nx/l,1,nz/l),put(p(d),nx/l,1,nz/l),put(m,nx/l,1,nz/l),put(w,nx/l,1,nz/l)];face(v[0],v[2],v[1]);face(v[0],v[3],v[2])}
  for(const [a,d,m] of [[B,C,f],[D,A,e]]){const nx=c[d][1]-c[a][1],nz=c[a][0]-c[d][0],v=[put(p(a),nx,0,nz,true),put(p(d),nx,0,nz,true),put(m,nx,0,nz,true)];face(v[0],v[2],v[1])}
}
function lists(){return {position:[],normal:[],tint:[],index:[]}}
const typed=l=>({position:Int16Array.from(l.position),normal:Int8Array.from(l.normal),tint:Uint8Array.from(l.tint),index:l.position.length/4>65535?Uint32Array.from(l.index):Uint16Array.from(l.index)})
// The ground's picture: the near tiles' own paint (ground-paint-rules.js), dark under the woods, water by its last number.
const FLOOR=hex(WOODLAND).map(v=>srgb(v*.5))
function picture(u,M,x0,z0,level){
  const P=M.picture,step=M.size/P,out=new Uint8Array(P*P*4),covers=new Map(),c=[0,0,0],share=new Float32Array(P*P),kind=new Uint8Array(P*P)
  if(level)for(const r of u.roads)for(let k=1;k<r.line.length;k++){
    const [ax,az]=r.line[k-1],[bx,bz]=r.line[k],len=Math.hypot(bx-ax,bz-az),many=Math.ceil(len/5)||1
    for(let q=0;q<many;q++){const i=Math.floor((ax+(bx-ax)*(q+.5)/many-x0)/step),j=Math.floor((az+(bz-az)*(q+.5)/many-z0)/step);if(i<0||j<0||i>=P||j>=P)continue;share[j*P+i]+=len/many*r.width/step/step;kind[j*P+i]=r.surface}
  }
  for(let j=0;j<P;j++)for(let i=0;i<P;i++){
    const x=x0+(i+.5)*step,z=z0+(j+.5)*step,p=Math.min(TILES-1,Math.floor((x-u.x0)/TILE)),q=Math.min(TILES-1,Math.floor((z-u.z0)/TILE)),key=q*TILES+p,o=(j*P+i)*4
    let cells=covers.get(key);if(!cells)covers.set(key,cells=tileCover(u,p,q).map(v=>v===TREES?MEADOW:v))
    const own=u.cover[Math.floor((z-u.z0)/CELL)*CELLS+Math.floor((x-u.x0)/CELL)]
    if(own===WATER){out.set(SEA,o);out[o+3]=LIES.water;continue}
    coverAt(null,u.x0+p*TILE,u.z0+q*TILE,x,z,c,cells)
    if(own===FOREST)for(let k=0;k<3;k++)c[k]=FLOOR[k]
    const road=Math.min(.85,share[j*P+i])
    for(let k=0;k<3;k++)out[o+k]=c[k]+(TAR[kind[j*P+i]][k]-c[k])*road
    out[o+3]=LIES.ground+(LIES.road-LIES.ground)*road
  }
  return out
}
// The buffers a worker hands over uncopied.
export const buffersOf=s=>[s.picture,...[s.ground,s.houses,s.trees].flatMap(p=>Object.values(p).filter(ArrayBuffer.isView))].map(a=>a.buffer)
