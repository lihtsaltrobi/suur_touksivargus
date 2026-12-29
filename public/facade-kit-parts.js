// B1982: the 3D parts of the walls of a tile (facade-kits.js) as lists of numbers, which need neither the page nor a material:
// a tile worker hangs them on its houses (house-job-rules.js), the page adds the street's own and draws them.
import {late,finish} from './build-steps.js'
import {Color} from './vendor/three.core.min.js'
import {cellOf,MOST,KITS} from './facade-kits-rules.js'
import {Pile} from './piles.js'

// Reference sizes of the window surround: frame face F, depth D (facade-kits.js draws the shape).
export const F=.1,D=.1,SURROUND=0,BOX=1,STRIDE=27
const colours=new Map(),tone=new Color()
function linear(c){
  if(Array.isArray(c))return c
  if(!colours.has(c))colours.set(c,tone.set(c).toArray())
  return colours.get(c)
}
// B1982: the inner loops of a tile's kits stand here, not in the functions made anew for each tile: those began every time as code
// not yet compiled, with an object for every fraction.
// Part i of the list l into the squares of 8 m it lies in.
function sortPart(map,grounds,ground,l,i,kind){
  // High over the street: the ground, taken once for each square.
  const at=Math.floor(l[i+12]/8)*65536+Math.floor(l[i+14]/8)
  let g=grounds.get(at)
  if(g===undefined)grounds.set(at,g=ground(l[i+12],l[i+14]))
  if(l[i+13]-Math.abs(l[i+5])/2>g+8)return
  const wide=Math.hypot(l[i],l[i+2])/2,k=Math.max(1,Math.ceil(wide/4))
  // A long part (an awning, a pipe) lies in several squares.
  for(let q=-k,was;q<=k;q++){
    const key=Math.floor((l[i+12]+l[i]*q/k/2)/8)*65536+Math.floor((l[i+14]+l[i+2]*q/k/2)/8)
    if(key===was)continue
    was=key
    const had=map.get(key)
    if(had)had.push(l,i,kind);else map.set(key,[l,i,kind])
  }
}
const halfOf=(l,i,p,r)=>(Math.abs(l[i]*p+l[i+2]*r)+Math.abs(l[i+4]*p+l[i+6]*r)+Math.abs(l[i+8]*p+l[i+10]*r))/2
// The parts of one square on a stretch of wall, into out (onWall() below).
function onStretch(list,{a,tx,tz,nx,nz,len},low,high,out){
  const ax=a[0],az=a[1]
  for(let q=0;q<list.length;q+=3){
    const l=list[q],i=list[q+1],sill=list[q+2]===SURROUND?.07:0
    const x=l[i+12]+l[i+8]/2-ax,y=l[i+13]+l[i+9]/2,z=l[i+14]+l[i+10]/2-az
    const hy=(Math.abs(l[i+1])+Math.abs(l[i+5])+Math.abs(l[i+9]))/2
    if(y+hy<low||y-hy-sill>high)continue
    const off=x*nx+z*nz,ho=halfOf(l,i,nx,nz)
    if(off+ho<-.3||off-ho>1.6)continue
    const s=x*tx+z*tz,hs=halfOf(l,i,tx,tz)+sill
    if(s+hs>0&&s-hs<len)out.push([s-hs,s+hs,y-hy-sill,y+hy])
  }
}
// The parts of one tile.
export function kits(){
  const cells=new Map()
  let count=0,foot=0,grime=0,seed=0,squares=null
  const counts=[0,0]
  function put(kind,o,X,Y,Z,sx,sy,sz,colour,k,{lit=-1,low=false,first=false,far=1}={}){
    if(count>=MOST&&!first)return false
    if(gone&&hits(o,X,Y,Z,sx,sy,sz))return true
    const key=cellOf(o[0],o[2])
    let two=cells.get(key)
    if(!two)cells.set(key,two=[new Pile(),new Pile()])
    // B1982: straight into the kept lists (piles.js), STRIDE numbers a part: the matrix, the colour, the scale, the grime, the rest.
    const list=two[kind],i=list.length,rgb=linear(colour)
    if(i+STRIDE>list.a.length)list.grow(i+STRIDE)
    const a=list.a
    a[i]=X[0]*sx;a[i+1]=X[1]*sx;a[i+2]=X[2]*sx;a[i+3]=0;a[i+4]=Y[0]*sy;a[i+5]=Y[1]*sy;a[i+6]=Y[2]*sy;a[i+7]=0
    a[i+8]=Z[0]*sz;a[i+9]=Z[1]*sz;a[i+10]=Z[2]*sz;a[i+11]=0;a[i+12]=o[0];a[i+13]=o[1];a[i+14]=o[2];a[i+15]=1
    a[i+16]=lit>=0?rgb[0]+2*(lit+1):rgb[0];a[i+17]=rgb[1];a[i+18]=rgb[2];a[i+19]=k[0];a[i+20]=k[1];a[i+21]=k[2]
    a[i+22]=foot;a[i+23]=grime;a[i+24]=low?1:0;a[i+25]=seed;a[i+26]=far
    list.length=i+STRIDE
    count++;counts[kind]++
    return true
  }
  // B1751: where nothing may hang on the house drawn now (a street's opening, a garage door): {top, at(x,z)}. A part that
  // reaches below top there is left out whole.
  let gone=null
  function hits(o,X,Y,Z,sx,sy,sz){
    if(o[1]-(Math.abs(X[1])*sx+Math.abs(Y[1])*sy)/2+Math.min(0,Z[1]*sz)>=gone.top)return false
    const n=Math.max(1,Math.ceil(sx))
    for(let i=0;i<=n;i++){const f=(i/n-.5)*sx;if(gone.at(o[0]+X[0]*f+Z[0]*sz/2,o[2]+X[2]*f+Z[2]*sz/2))return true}
    return false
  }
  // The tile's low parts by squares of 8 m, for onWall(); B1837: as steps of the build (build-steps.js).
  function* sorting(ground){
    const grounds=new Map(),sorted={n:count,map:new Map()}
    for(const lists of cells.values())for(let kind=0;kind<lists.length;kind++){
      const l=lists[kind].a,size=lists[kind].length
      for(let i=0,n=0;i<size;i+=STRIDE,n++){
        if((n&15)===15&&late())yield // B1982: the clock costs more than a part
        sortPart(sorted.map,grounds,ground,l,i,kind)
      }
    }
    squares=sorted
  }
  const up=[0,1,0]
  return {
    clear(q){gone=q},
    sorting,
    get count(){return count},
    // B1763: the parts on the stretch of wall from a along [tx, tz], len metres, facing [nx, nz], between the heights low
    // and high (house-signs.js keeps the street names off them), as [u0, u1, y0, y1]. The first call sorts the tile's
    // low parts (ground(x, z): the ground's height) into squares of 8 m, so it is asked once the houses are drawn.
    onWall(e,low,high,ground){
      const {a,tx,tz,nx,nz,len}=e
      if(squares?.n!==count)finish(sorting(ground))
      const seen=new Set(),out=[]
      for(let u=0;u<=len+4;u+=4)for(const o of [-4,0,4]){
        const x=a[0]+tx*Math.min(u,len)+nx*o,z=a[1]+tz*Math.min(u,len)+nz*o
        for(const i of [0,-4,4])seen.add(Math.floor((x+i)/8)*65536+Math.floor(z/8)).add(Math.floor(x/8)*65536+Math.floor((z+i)/8))
      }
      for(const key of seen){
        const list=squares.map.get(key)
        if(list)onStretch(list,e,low,high,out)
      }
      return out
    },
    counts,
    // B1279: the utilities on the walls [{x, z, w, y0, y1}], so the tags (decals.js) keep clear of them.
    wall:[],
    // B1283: the houses' entrances [{x, z}], so the yards' and the street's stories (street-stories.js) keep clear of them,
    // and the tags of a place (ads-rules.js tagsOf, city.js sets it) for the stories' district.
    entrances:[],
    tags:null,
    // The tile's places (city.js): their doors are the game's own (places.js entrances), ours keep clear of them.
    places:[],
    // The house the next parts belong to: the world height of its ground and its walls' grime (grime-rules.js);
    // B1238: and its seed (material-variety-rules.js), so its frames and doors share its tone, not their own.
    house(y,g,s=seed){foot=y;grime=g;seed=s},
    // A window surround on the wall at x, z (its middle) facing n=[nx,nz]: outside w × h metres round an opening,
    // centred at height y, in kit (facade-kits-rules.js KITS) and colour.
    frame(x,y,z,n,w,h,kit,colour,opts){
      const K=KITS[kit]||kit,t=[n[1],0,-n[0]],s=[K.f/F,K.f/F,K.d/D]
      return put(SURROUND,[x,y,z],t,up,[n[0],0,n[1]],w,h,1,colour,s,opts)
    },
    // A box against the wall at x, z (the middle of its back face, `out` metres off the wall) facing n: w along the
    // wall, h high (centred at y), d deep.
    slab(x,y,z,n,w,h,d,colour,opts={}){
      // A few millimetres off the wall, so its back is never in the wall's plane.
      const t=[n[1],0,-n[0]],out=opts.out||.006
      return put(BOX,[x+n[0]*out,y,z+n[1]*out],t,up,[n[0],0,n[1]],w,h,d,colour,opts.chamfer?[opts.chamfer,opts.chamfer,opts.chamfer]:[1,1,1],opts)
    },
    // A box from its middle and its own axes X (w), Y (h) and Z (d); X × Y must be Z.
    solid(c,X,Y,Z,w,h,d,colour,opts={}){
      const o=[c[0]-Z[0]*d/2,c[1]-Z[1]*d/2,c[2]-Z[2]*d/2],ch=opts.chamfer||1
      return put(BOX,o,X,Y,Z,w,h,d,colour,[ch,ch,ch],opts)
    },
    // B1982: the lists of all the parts so far, to be handed over; they are empty here from then on.
    give(){
      const out={cells:[...cells].map(([key,lists])=>[key,...lists.map(l=>l.length?{a:l.a,length:l.length}:null)]),count,counts:[...counts],house:[foot,grime,seed],wall:this.wall,entrances:this.entrances}
      cells.clear();squares=null
      return out
    },
    // The parts a worker has hung, before any of the page's own; what the page adds without a house() goes on as the last one's.
    take(given){
      for(const [key,...lists] of given.cells)cells.set(key,lists.map(l=>Object.assign(new Pile(),l)))
      count=given.count;[foot,grime,seed]=given.house;counts.splice(0,2,...given.counts);squares=null
      this.wall.push(...given.wall);this.entrances.push(...given.entrances)
    },
    // B1982: more parts, made in a worker after those here (street-side.js); count and counts are of these alone.
    add(given){
      for(const [key,...lists] of given.cells){
        let two=cells.get(key)
        if(!two)cells.set(key,two=[new Pile(),new Pile()])
        lists.forEach((l,k)=>{
          if(!l)return
          const p=two[k]
          if(!p.length){Object.assign(p,l);return}
          if(p.length+l.length>p.a.length)p.grow(p.length+l.length)
          p.a.set(l.a.subarray(0,l.length),p.length);p.length+=l.length
        })
      }
      count+=given.count;counts[0]+=given.counts[0];counts[1]+=given.counts[1];squares=null
      this.wall.push(...given.wall);this.entrances.push(...given.entrances)
    },
    cells
  }
}
