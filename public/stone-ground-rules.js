// B1276: in the old towns the ground between the houses is stone, not lawn: cobbles from wall to wall like the cobbled
// streets' own (B1646, the same stones on the same places of the world, so no seam shows between street and yard), a
// band of dressed flags along the walls and an edging of granite where the stone ends at a lawn. What is green on the
// map stays green: parks, the bastions, churchyards, the larger gardens (kept()). Pure, a function of the tile's data
// alone: the tile worker paints it into the ground's map (ground-paint-rules.js), the ground shader (winter.js) draws
// it, and the game reads the same map (stoneAt: steps, grip, puddles, what grows), so what is seen is what is known.
import {OLD_TOWNS,PARNU} from './ground-detail-rules.js'
import {CELL,SIDE,FOREST,SCRUB,MEADOW,OPEN,FIELD,WETLAND,PARK} from './landcover-rules.js'
import {ring,toompea} from './oldtown-rules.js'

// size: texels a side of a tile's map with stone in it (1.17 m apart; others keep PAINT.size); reach: metres either way
// of the stone's edge that the map tells apart, inside + and outside -; verge: metres of the road distance kept beside
// it (PAINT.reach on other tiles); near: ground no further than this from a house is stone (bare: while the land cover is
// not known), further off, up to far, only where a house is nearer than the green; wide: a green patch stays green where
// it holds a square of so many 10 m cells a side;
// wall: metres from a wall told apart, for the flags; flags: how wide their band is, how long and how deep a flag, its
// joint and their linear colour; edge: the granite edging's width and colour; soil: the round open ground at a tree's
// foot, its radius (no less than a texel) and its colour (sRGB).
export const STONE={size:257,reach:4,verge:7,near:14,far:60,bare:8,wide:2,wall:{from:-1.7,to:3.2},
  flags:{band:1.3,long:.95,deep:.65,joint:.012,color:[.235,.222,.2]},edge:{width:.16,color:[.24,.23,.215]},
  soil:{r:1.05,color:[106,90,68]}}
// What a stone texel's red and green say in linear light: the wall's distance and the way it runs. At their fullest and
// middle they are the cobbles' own mean colour, so where a small mip mixes them into a lawn's edge they look like stone.
export const CODE={wall:.16,turn:.276,mean:[.16,.138,.118]}

// ---- which towns, and where in a tile
const flat=l=>l.flatMap((p,i)=>{const q=l[(i+1)%l.length];return [p[0],p[1],q[0],q[1]]})
const TALLINN=[flat(ring),flat(toompea)],PARNU_OLD=[flat(PARNU)]
const touches=(e,x0,z0,m=STONE.reach)=>{
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(let k=0;k<e.length;k+=4){a=Math.min(a,e[k],e[k+2]);b=Math.max(b,e[k],e[k+2]);c=Math.min(c,e[k+1],e[k+3]);d=Math.max(d,e[k+1],e[k+3])}
  return b>x0-m&&a<x0+300+m&&d>z0-m&&c<z0+300+m
}
const holds=(e,x,z)=>{
  let hit=false
  for(let k=0;k<e.length;k+=4)if((e[k+1]>z)!==(e[k+3]>z)&&x<e[k]+(e[k+2]-e[k])*(z-e[k+1])/(e[k+3]-e[k+1]))hit=!hit
  return hit
}
// The outlines of the old towns on the tile at x0,z0 (its west/north edge), each a flat list of edges a,b,c,d; none on
// a tile without. areas: the tile's named areas (areas.js), which hold Tartu's and Viljandi's: of an outline only the
// edges in the tile's rows and east of it (server/areas.mjs), so a tile in the middle has none near and is inside.
export function townEdges(areas,x0,z0){
  if(TALLINN.some(e=>touches(e,x0,z0)))return TALLINN.filter(e=>touches(e,x0,z0))
  if(touches(PARNU_OLD[0],x0,z0))return PARNU_OLD
  const towns=new Set((areas||[]).map(([names])=>names[1]).filter(Boolean))
  return (areas||[]).filter(([names,e])=>OLD_TOWNS.some(o=>o.stone&&!o.at&&towns.has(o.town)&&
    (o.quarter?names[3]===o.quarter:names[2]===o.district))&&(touches(e,x0,z0)||holds(e,x0+150,z0+150))).map(([,e])=>e)
}

// ---- what stays green
const GREEN=new Set([FOREST,SCRUB,MEADOW,OPEN,FIELD,WETLAND,PARK])
// 1 for each cell of the land cover that stays green: a green one in a square of STONE.wide green cells a side. A strip
// of grass by a wall and a yard with a tree or two are stone; a park, a slope, a churchyard are not. The square may
// stand half off the tile, so a park cut by the tile's edge counts on both sides.
export function kept(cells){
  const n=STONE.wide,out=new Uint8Array(SIDE*SIDE),green=(r,c)=>r<0||c<0||r>=SIDE||c>=SIDE||GREEN.has(cells[r*SIDE+c])
  for(let r=1-n;r<SIDE;r++)for(let c=1-n;c<SIDE;c++){
    let all=true
    for(let k=0;k<n*n&&all;k++)all=green(r+Math.floor(k/n),c+k%n)
    if(all)for(let k=0;k<n*n;k++){const a=r+Math.floor(k/n),b=c+k%n;if(a>=0&&b>=0&&a<SIDE&&b<SIDE)out[a*SIDE+b]=1}
  }
  return out
}

// 1 for each cell that is not stone: the kept ones and, away from the houses, what the land cover leaves blank in or by a
// park: its paths, a pond, a playground. A square lies further from any green than from its houses, so it is stone whole.
// x0,z0: the tile's west/north edge; houses as in stoneField().
export function greens(cells,x0,z0,houses){
  const stay=kept(cells),out=Uint8Array.from(stay),edges=[]
  for(const rings of houses)for(const line of rings)for(let k=1;k<line.length;k++)edges.push(line[k-1][0]-x0,line[k-1][1]-z0,line[k][0]-x0,line[k][1]-z0)
  for(let r=0;r<SIDE;r++)for(let c=0;c<SIDE;c++){
    if(stay[r*SIDE+c])continue
    const x=(c+.5)*CELL,z=(r+.5)*CELL
    let house=STONE.far**2,green=Infinity
    for(let k=0;k<edges.length&&house>STONE.near**2;k+=4){
      const a=edges[k],b=edges[k+1],dx=edges[k+2]-a,dz=edges[k+3]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1e-9)))
      house=Math.min(house,(x-a-dx*f)**2+(z-b-dz*f)**2)
    }
    if(house<=STONE.near**2)continue
    for(let a=0;a<SIDE;a++)for(let b=0;b<SIDE;b++)if(stay[a*SIDE+b])green=Math.min(green,((a-r)*CELL)**2+((b-c)*CELL)**2)
    if(house>=STONE.far**2||green<house)out[r*SIDE+c]=1
  }
  return out
}

// ---- the fields over a tile's N × N points, step metres apart
// The distance to the nearest edge up to reach metres, into gap; way: the direction it runs, 0..1 for half a turn.
function nearest(edges,x0,z0,N,step,reach,gap,way=null){
  for(let k=0;k<edges.length;k+=4){
    const a=edges[k],b=edges[k+1],dx=edges[k+2]-a,dz=edges[k+3]-b,len2=dx*dx+dz*dz
    if(!(len2>1e-6))continue
    const i0=Math.max(0,Math.ceil((Math.min(a,a+dx)-reach-x0)/step)),i1=Math.min(N-1,Math.floor((Math.max(a,a+dx)+reach-x0)/step))
    const j0=Math.max(0,Math.ceil((Math.min(b,b+dz)-reach-z0)/step)),j1=Math.min(N-1,Math.floor((Math.max(b,b+dz)+reach-z0)/step))
    const turn=way&&((Math.atan2(dz,dx)/Math.PI)%1+1)%1
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=x0+i*step-a,z=z0+j*step-b,f=Math.max(0,Math.min(1,(x*dx+z*dz)/len2)),ex=x-dx*f,ez=z-dz*f,n=j*N+i
      if(ex*ex+ez*ez<gap[n]*gap[n]){gap[n]=Math.sqrt(ex*ex+ez*ez);if(way)way[n]=turn}
    }
  }
}
// Marks the points inside the edges, even-odd, row by row, counted from the east: a town's outline may come without its
// edges to the west (townEdges).
function within(edges,x0,z0,N,step,mark){
  const rows=Array.from({length:N},()=>[])
  for(let k=0;k<edges.length;k+=4){
    const a=edges[k],b=edges[k+1],c=edges[k+2],d=edges[k+3]
    const from=Math.max(0,Math.floor((Math.min(b,d)-z0)/step)),to=Math.min(N-1,Math.ceil((Math.max(b,d)-z0)/step))
    for(let j=from;j<=to;j++){const z=z0+j*step;if((b>z)!==(d>z))rows[j].push(a+(c-a)*(z-b)/(d-b))}
  }
  rows.forEach((xs,j)=>{
    xs.sort((a,b)=>a-b)
    for(let k=xs.length-2;k>=-1;k-=2)for(let i=k<0?0:Math.max(0,Math.ceil((xs[k]-x0)/step)),to=Math.min(N-1,Math.floor((xs[k+1]-x0)/step));i<=to;i++)mark(j*N+i)
  })
}
const outline=line=>{const out=[];for(let k=1;k<line.length;k++)out.push(line[k-1][0],line[k-1][1],line[k][0],line[k][1]);return out}

// The stone of a tile: {deep: metres into the stone (below 0 out of it) up to STONE.reach, wall: metres from the
// nearest wall (below 0 in the house), way: how that wall runs, 0..1 for half a turn}, each over the N × N points.
// town: townEdges(); houses: [[ring, ...holes], ...]; greenAt(x, z): how green the land is there, 0..1; known: whether the
// land cover is (else only what lies by a house is stone).
export function stoneField({town,houses},x0,z0,greenAt,known=true,N=STONE.size){
  const step=300/(N-1),R=STONE.reach,total=N*N
  const deep=new Float32Array(total).fill(-R),wall=new Float32Array(total).fill(STONE.bare),way=new Float32Array(total).fill(.5)
  for(const e of town){
    const rim=new Float32Array(total).fill(R),inside=new Uint8Array(total)
    nearest(e,x0,z0,N,step,R,rim);within(e,x0,z0,N,step,n=>{inside[n]=1})
    for(let n=0;n<total;n++)deep[n]=Math.max(deep[n],inside[n]?rim[n]:-rim[n])
  }
  for(const rings of houses){
    const e=rings.flatMap(outline)
    nearest(e,x0,z0,N,step,STONE.bare,wall,way)
  }
  const indoors=new Uint8Array(total)
  for(const rings of houses)within(rings.flatMap(outline),x0,z0,N,step,n=>{indoors[n]=1})
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const n=j*N+i
    if(indoors[n])wall[n]=-wall[n]
    if(deep[n]<=-R)continue
    // Green ground is out of the stone; its share crosses a half where the two meet, some 4 m from all to none.
    deep[n]=Math.max(-R,Math.min(deep[n],known?(.5-greenAt(x0+i*step,z0+j*step))*2*R:STONE.bare-wall[n],R))
  }
  return {deep,wall,way}
}

// ---- the map's alpha on such a tile
// Its lower half is the road's distance for the mown verge (gap, metres, -1 .. STONE.verge), its upper half the stone's
// edge (deep, -reach .. reach). The verge fades out over the reach before the stone, where nothing is mown.
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export function alphaOf(gap,deep){
  const verge=.5*Math.max(0,Math.min(1,(gap+1)/(STONE.verge+1)))
  if(deep<=-STONE.reach)return verge
  return verge+(.5+.5*(deep+STONE.reach)/(2*STONE.reach)-verge)*smooth(-STONE.reach,-.5*STONE.reach,deep)
}
export const deepOf=a=>(a-.75)*4*STONE.reach
export const vergeOf=a=>a*2*(STONE.verge+1)-1
// The bytes (sRGB) of a stone texel's colour: the wall's distance and way near one, else the cobbles' mean.
const byte=c=>Math.round(255*(c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055))
const plain=CODE.mean.map(byte)
export function codeOf(wall,way){
  const {from,to}=STONE.wall
  if(!(wall<to))return plain
  return [byte(CODE.wall*Math.max(0,(wall-from)/(to-from))),byte(CODE.turn*way),plain[2]]
}

// Opens the stone round a tree at x,z in the painted map {x0, z0, size, data}: a round of soil in the granite edging.
export function pit(map,x,z){
  const {r,color}=STONE.soil,step=300/(map.size-1),far=r+STONE.reach,N=map.size,d=map.data
  for(let j=Math.max(0,Math.ceil((z-far-map.z0)/step));j<N&&map.z0+j*step<=z+far;j++)for(let i=Math.max(0,Math.ceil((x-far-map.x0)/step));i<N&&map.x0+i*step<=x+far;i++){
    const o=(j*N+i)*4,deep=Math.hypot(map.x0+i*step-x,map.z0+j*step-z)-r,was=deepOf(d[o+3]/255)
    if(!(deep<was))continue // out of the stone already, or as near to another edge
    d[o+3]=Math.round(255*(.75+deep/(4*STONE.reach)))
    if(deep<1.7){d[o]=color[0];d[o+1]=color[1];d[o+2]=color[2]}
  }
}

// ---- for the game
// Whether the ground at x,z is stone, from the tile's painted map {x0, z0, size, data}, as the shader reads it.
export function stoneAt(map,x,z){
  if(!map)return false
  const step=300/(map.size-1),u=(x-map.x0)/step,v=(z-map.z0)/step
  if(!(u>=0&&v>=0&&u<=map.size-1&&v<=map.size-1))return false
  const i=Math.min(map.size-2,Math.floor(u)),j=Math.min(map.size-2,Math.floor(v)),f=u-i,g=v-j,o=(j*map.size+i)*4+3,d=map.data,w=map.size*4
  return ((d[o]*(1-f)+d[o+4]*f)*(1-g)+(d[o+w]*(1-f)+d[o+w+4]*f)*g)/255>.75
}
