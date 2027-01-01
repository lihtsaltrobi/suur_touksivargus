// B1714: the tile's ground painted from its land cover and its roads, in place of the aerial photo (docs/art-direction.md:
// "No photographic textures"). Broad masses in the palette's grass colours (landcover-rules.js ground), soft and wavy
// where one kind of cover meets another, so the 10 m cells never read as squares or stairs; and a mown verge along
// every carriageway with a hard, clean edge (a pavement covers its first metres), drawn by the ground shader (winter.js) from a distance
// field in the map's alpha. Pure, a function of the tile's data alone (a tile worker makes it, B1672: ground-job-rules.js).
// localStorage.groundPhoto = '1' brings the photo back, for an A/B.
import {CELL,SIDE,LAWN,WOODLAND,DRY,BOG,ground as coverColor} from './landcover-rules.js'
import {BOG_PAINT,bogTint} from './hike-paint-rules.js'
import {bareTint} from './bare-ground-rules.js'
import {shoreAt,softAt} from './shore-rules.js'
import {STONE,greens,stoneField,alphaOf,codeOf} from './stone-ground-rules.js'

// size: texels a side, the first and last on the tile's edges, so two tiles agree on their seam (2.34 m apart);
// soft: half the share of a cell over which two covers blend (.32: some 6 m); warp: how far (metres) and over what
// length a slow noise moves the covers' borders, so they wave; tone: how much lighter or darker (share) the masses
// grow over some scale metres, a calm variation well under the guide's 8 %; B1775: lush: how far the grass goes towards
// the woodland's deeper green and dry: towards dry grass, each at its fullest, in soft masses some scale metres across
// (broken by ones a third as big), so an open field is neither flat nor one tone to the horizon; reach: metres of the road distance kept in the alpha,
// from -inside (under the road) to reach, in 5 cm steps; verge: the mown strip's width out from the
// carriageway's edge and its colour (lawn, a little lighter and yellower: mown and sunlit, 41 % saturated).
// B1728: shore: a strip of sand (the palette's Old Town stone, docs/art-direction.md) along a natural sea shore, its
// width waving between width[0] and width[1] metres over some scale metres, darker (wet) at the water; none on a quay.
export const PAINT={size:129,soft:.32,warp:{amp:3.2,scale:17},tone:{amount:.05,scale:45},
  lush:{amount:.27,scale:85},dry:{amount:.33,scale:130},reach:12.75,inside:1,
  verge:{width:3,color:0x8aa964},shore:{color:0xc9b89b,wet:0xa8987e,width:[2.6,5],scale:11}}
// The photo, for an A/B (city.js, tile-stream.js, winter.js read it as the page loads; tests set it).
// Only in a page: node 26 has a localStorage of its own that warns on every server start (tests/shutdown.test.mjs).
export const groundLook={photo:typeof window!=='undefined'&&window.localStorage?.getItem('groundPhoto')==='1'}

const step=300/(PAINT.size-1)
const hash=(i,j)=>{
  let h=Math.imul(i|0,0x27d4eb2d)^Math.imul(j|0,0x165667b1)
  h=Math.imul(h^h>>>15,0x85ebca6b);h^=h>>>13
  return (h>>>0)/4294967296
}
// Smooth value noise in [0,1), on a 1 m lattice of p.
export function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz)
  const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1)
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v
}
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const rgb=hex=>[hex>>16&255,hex>>8&255,hex&255]
const colours=coverColor.map(rgb)
const toLush=rgb(WOODLAND).map((v,k)=>v-rgb(LAWN)[k]),toDry=rgb(DRY).map((v,k)=>v-rgb(LAWN)[k]),GREEN=rgb(LAWN)[1]-rgb(LAWN)[0]
// B1775: how much of a slow mass lies at x,z (0..1, none over about half the ground), its noise off the world's axes.
function mass(x,z,scale,seed){
  const u=(x*.8+z*.6)/scale+seed,v=(z*.8-x*.6)/scale-seed
  return smooth(.42,.82,noise(u,v)*.78+noise(u*2.9+5.1,v*2.9+8.3)*.22)
}

// The cover's colour (sRGB 0..255) at world x,z of a tile whose west/north edge is x0,z0: its cells blended over
// PAINT.soft, the borders moved by the warp. Cells past the tile's edge take the edge's.
const classes=grid=>{const out=new Uint8Array(SIDE*SIDE);if(typeof grid==='string')for(let n=0;n<out.length;n++)out[n]=+grid[n]||0;return out}
export function coverAt(grid,x0,z0,x,z,out=[0,0,0],cells=classes(grid)){
  const {amp,scale}=PAINT.warp,wx=x+amp*(2*noise(x/scale,z/scale)-1),wz=z+amp*(2*noise(x/scale+31.7,z/scale+17.3)-1)
  const fx=Math.max(0,Math.min(SIDE-1,(wx-x0)/CELL-.5)),fz=Math.max(0,Math.min(SIDE-1,(wz-z0)/CELL-.5))
  const c=Math.min(SIDE-2,Math.floor(fx)),r=Math.min(SIDE-2,Math.floor(fz))
  const u=smooth(.5-PAINT.soft,.5+PAINT.soft,fx-c),v=smooth(.5-PAINT.soft,.5+PAINT.soft,fz-r)
  const n=r*SIDE+c,a=colours[cells[n]]||colours[0],b=colours[cells[n+1]]||colours[0],d=colours[cells[n+SIDE]]||colours[0],e=colours[cells[n+SIDE+1]]||colours[0]
  const tone=1+PAINT.tone.amount*(2*noise(x/PAINT.tone.scale+7.1,z/PAINT.tone.scale+3.9)-1)
  const lush=PAINT.lush.amount*mass(x,z,PAINT.lush.scale,13.7),dry=PAINT.dry.amount*mass(x,z,PAINT.dry.scale,41.3)
  for(let k=0;k<3;k++)out[k]=(a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+e[k]*u)*v
  // Only green ground dries: a field and a wetland are the dry colour already.
  const thirst=dry*Math.max(0,Math.min(1,(out[1]-out[0])/GREEN))
  for(let k=0;k<3;k++)out[k]=Math.min(255,tone*(out[k]+toLush[k]*lush+toDry[k]*thirst))
  return out
}

// The map: RGBA, row j at z0 + j·step, texel i at x0 + i·step. RGB the cover's colour, A the distance (metres) out from
// the nearest road's edge, (d + inside) / (reach + inside). roads: [{line:[[x,z],...], half}] with half the metres from
// the middle line to the carriageway's edge. shore: the tile's sea shore (shore-rules.js shoreField), for the sand.
// B1276: stone: a tile of an old town: its outline and houses (stone-ground-rules.js stoneField); its map is finer
// and says in the alpha where the ground is stone as well, and in the colour of the stone how far a wall is.
// B2321: bog: the pools of a tile with a bog by a trail (hike-paint-rules.js): {pools, rings: the water's edges [x,z,...]}; its map is finer too.
// B2378: bare: the tile's patches of shingle, needles or gravel (bare-ground-rules.js); finer as well.
export function groundPaint(grid,x0,z0,roads=[],shore=null,stone=null,bog=null,bare=null){
  const N=stone?STONE.size:bog||bare?BOG_PAINT.size:PAINT.size,step=300/(N-1),data=new Uint8Array(N*N*4),far=PAINT.reach,span=PAINT.reach+PAINT.inside
  const gap=new Float32Array(N*N).fill(far),c=[0,0,0],cells=classes(grid)
  for(const {line,half} of roads)for(let k=1;k<line.length;k++){
    const [ax,az]=line[k-1],[bx,bz]=line[k],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz||1e-9,r=half+far
    const i0=Math.max(0,Math.ceil((Math.min(ax,bx)-r-x0)/step)),i1=Math.min(N-1,Math.floor((Math.max(ax,bx)+r-x0)/step))
    const j0=Math.max(0,Math.ceil((Math.min(az,bz)-r-z0)/step)),j1=Math.min(N-1,Math.floor((Math.max(az,bz)+r-z0)/step))
    for(let j=j0;j<=j1;j++){
      const z=z0+j*step
      for(let i=i0;i<=i1;i++){
        const x=x0+i*step,f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2))
        const ex=x-ax-dx*f,ez=z-az-dz*f,n=j*N+i,lim=gap[n]+half
        if(lim>0&&ex*ex+ez*ez<lim*lim)gap[n]=Math.sqrt(ex*ex+ez*ez)-half
      }
    }
  }
  let paved=null
  if(stone){
    const known=typeof grid==='string',green=known?greens(cells,x0,z0,stone.houses):null
    paved=stoneField(stone,x0,z0,(x,z)=>shareAt(green,x0,z0,x,z),known,N)
  }
  const moss=bog&&cells.map(c=>c===BOG?1:0),edge=bog&&edges(bog.rings,x0,z0,N,step),c2=[0,0,0]
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const n=j*N+i
    if(paved){
      data[n*4+3]=Math.round(255*alphaOf(gap[n],paved.deep[n]))
      // The stone's own texels past the first at its edge, whose colour a lawn's edge still mixes in.
      if(paved.deep[n]>1.7){data.set(codeOf(paved.wall[n],paved.way[n]),n*4);continue}
    }
    coverAt(grid,x0,z0,x0+i*step,z0+j*step,c,cells)
    if(bog){const x=x0+i*step,z=z0+j*step,w=shareAt(moss,x0,z0,x,z);if(w>0){bogTint(x,z,bog.pools,edge[n],noise,c2);for(let k=0;k<3;k++)c[k]+=(c2[k]-c[k])*w}}
    if(shore)sand(shore,x0+i*step,z0+j*step,c)
    if(bare)bareTint(bare,x0+i*step,z0+j*step,c,noise,shore&&shoreAt(shore,x0+i*step,z0+j*step))
    data[n*4]=Math.round(c[0]);data[n*4+1]=Math.round(c[1]);data[n*4+2]=Math.round(c[2])
    if(!paved)data[n*4+3]=Math.round(255*Math.max(0,Math.min(1,(gap[n]+PAINT.inside)/span)))
  }
  return {size:N,data}
}
// B2321: metres from the nearest edge of a pool for each texel, 8 where none is near. The server cuts water 2 m past the tile's border
// (water.mjs cut): an edge along that line is a cut, no shore.
function edges(rings,x0,z0,N,step){
  const out=new Float32Array(N*N).fill(8),past=(a,b,o)=>a<o-1.8&&b<o-1.8||a>o+301.8&&b>o+301.8
  for(const ring of rings)for(let k=0;k<ring.length;k+=2){
    const ax=ring[k],az=ring[k+1],m=(k+2)%ring.length,bx=ring[m],bz=ring[m+1],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz||1e-9
    if(past(ax,bx,x0)||past(az,bz,z0))continue
    const i0=Math.max(0,Math.ceil((Math.min(ax,bx)-8-x0)/step)),i1=Math.min(N-1,Math.floor((Math.max(ax,bx)+8-x0)/step)),j0=Math.max(0,Math.ceil((Math.min(az,bz)-8-z0)/step)),j1=Math.min(N-1,Math.floor((Math.max(az,bz)+8-z0)/step))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=x0+i*step,z=z0+j*step,f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)),d=Math.hypot(x-ax-dx*f,z-az-dz*f),n=j*N+i;if(d<out[n])out[n]=d
    }
  }
  return out
}
// B1276: the share (0..1) of the marked cells at world x,z, blended and waved like the colours of coverAt().
function shareAt(marks,x0,z0,x,z){
  const {amp,scale}=PAINT.warp,wx=x+amp*(2*noise(x/scale,z/scale)-1),wz=z+amp*(2*noise(x/scale+31.7,z/scale+17.3)-1)
  const fx=Math.max(0,Math.min(SIDE-1,(wx-x0)/CELL-.5)),fz=Math.max(0,Math.min(SIDE-1,(wz-z0)/CELL-.5))
  const c=Math.min(SIDE-2,Math.floor(fx)),r=Math.min(SIDE-2,Math.floor(fz)),u=smooth(.5-PAINT.soft,.5+PAINT.soft,fx-c),v=smooth(.5-PAINT.soft,.5+PAINT.soft,fz-r),n=r*SIDE+c
  return (marks[n]*(1-u)+marks[n+1]*u)*(1-v)+(marks[n+SIDE]*(1-u)+marks[n+SIDE+1]*u)*v
}
// B1728: the sand along the sea's shore laid over the colour c at x,z, as far as the shore is natural (shore-rules.js).
const sandDry=rgb(PAINT.shore.color),sandWet=rgb(PAINT.shore.wet)
function sand(shore,x,z,c){
  const d=shoreAt(shore,x,z),[w0,w1]=PAINT.shore.width
  if(d==null||d>w1+1.5)return
  const width=w0+(w1-w0)*noise(x/PAINT.shore.scale+5.3,z/PAINT.shore.scale+1.7)
  const k=(1-smooth(width-1.2,width+1.2,d))*softAt(x,z)
  if(k<=0)return
  const dry=smooth(-.5,1.8,d)
  for(let n=0;n<3;n++)c[n]+=(sandWet[n]+(sandDry[n]-sandWet[n])*dry-c[n])*k
}
// The map's u,v at world x,z, so each texel's middle falls on its own point (the tile's edges on the first and last).
export const uvAt=(x0,z0,x,z)=>[((x-x0)/step+.5)/PAINT.size,((z-z0)/step+.5)/PAINT.size]
// The road distance (metres) from the map's alpha (0..1), as the shader decodes it.
export const gapOf=a=>a*(PAINT.reach+PAINT.inside)-PAINT.inside
