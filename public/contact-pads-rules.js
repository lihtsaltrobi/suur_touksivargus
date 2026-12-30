// B1618: a soft dark pad on the ground under everything that stands on the street, so nothing floats: the shade a
// post, a bench, a bin or a shelter casts right at its foot, which the sun's shadow map leaves out far off and in the
// shade. One pad a solid of a thing (thing-rules.js: posts and slabs, props-rules.js), and one for each pole that is
// not a thing (traffic lights, crossing signs). A pad is dark at its foot and fades out over `fade` metres; all of a
// tile's pads are one mesh (contact-pads.js), one draw call a tile. Pure, for contact-pads.js and the tests.
// B1284, B1212: and one round each street tree's trunk. How dark and how wide a pad shows follows the light
// (contact-rules.js lightOf, profile): each point carries how far out it lies (0 at the foot, 1 at the end of the
// fade), how near a street lamp it is, how dark its kind is and whether it is round (a post's or trunk's foot ring).
import {KINDS,FADE,MOST,lampNear,nearestLamp} from './contact-rules.js'
import {late} from './build-steps.js'

// How dark a pad is at its foot (alpha) by what stands there, and how far it fades out at most (metres).
export const PADS={dark:Object.fromEntries(Object.entries(KINDS).map(([k,v])=>[k,v.dark])),fallback:.34,fade:FADE,most:MOST,segments:10}
// Trees a tile pads at most, the trunk's radius for a tree of width 1 (grove.js) and how far past it the ground is
// fully dark (the root flare and the litter round it).
export const TREES={most:900,trunk:.16,flare:.14}
// The pads of a list of things ({kind, solids:[{x,z,w,d,a}]}), loose poles ([x,z,r]) and trees ([x,z,width]):
// [{x,z,w,d,a,round,dark}] w,d the footprint the pad is darkest over (a round one: w its diameter).
// B1279: boxes [{x,z,w,d,a,kind}] the street's utilities (street-utilities.js: cabinets, transformer houses).
export function padsOf(things=[],poles=[],trees=[],boxes=[]){
  const out=[]
  for(const q of things){
    const dark=PADS.dark[q.kind]
    if(dark==null||q.kind==='person'||q.kind==='body'||q.kind==='wheel')continue // loose things (cones, boxes) are moved about
    for(const b of q.solids||[]){
      const w=Math.min(b.w||0,8),d=Math.min(b.d||0,8)
      if(!(w>0&&d>0))continue
      const round=Math.abs(w-d)<.05&&w<.9
      out.push({x:b.x,z:b.z,w,d,a:b.a||0,round,dark})
    }
  }
  for(const b of boxes)if(b.w>0&&b.d>0)out.push({x:b.x,z:b.z,w:Math.min(b.w,8),d:Math.min(b.d,8),a:b.a||0,round:false,dark:PADS.dark[b.kind]??PADS.fallback})
  for(const [x,z,r=.12] of poles)out.push({x,z,w:2*r,d:2*r,a:0,round:true,dark:PADS.dark.pole})
  for(const [x,z,width=1] of trees.slice(0,TREES.most)){const r=TREES.trunk*Math.sqrt(width)+TREES.flare;out.push({x,z,w:2*r,d:2*r,a:0,round:true,dark:PADS.dark.tree})}
  return out
}
// The triangles of one pad in its own frame: points [x,z,alpha,out,dark] and faces; alpha is the pad's dark at its
// foot and 0 faded out, out 0 at the foot to 1 at the end of the fade, dark the pad's own.
// A round pad: a ring at its foot (the post's edge) at full dark round its middle, then a ring PADS.fade further out
// at none. A box: the footprint at full dark and a frame round it fading out.
export function padShape(p){
  const flat=[],n=padPoints(p,flat)
  return {points:Array.from({length:n},(_,i)=>flat.slice(i*5,i*5+5)),faces:padFaces(!!p.round)}
}
// The faces are the same for all pads of a kind.
const made=[null,null]
export const padFaces=round=>made[+round]??=facesOf(round)
function facesOf(round){
  const faces=[]
  if(round){
    const n=PADS.segments
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      faces.push(0,1+i,1+j)
      faces.push(1+i,1+n+i,1+n+j,1+i,1+n+j,1+j)
    }
  }else{
    faces.push(0,1,2,0,2,3)
    for(let i=0;i<4;i++){const j=(i+1)%4;faces.push(i,4+i,4+j,i,4+j,j)}
  }
  // B1284: each triangle wound counter-clockwise seen from above (x east, z south), so it faces up: wound the other
  // way, as B1618 laid them, they faced down and the renderer culled every pad as a back face.
  for(let k=0;k<faces.length;k+=3){const t=faces[k+1];faces[k+1]=faces[k+2];faces[k+2]=t}
  return faces
}
// B1982: a pad's points one after another into out, five numbers each; how many there are. A tile has hundreds of pads.
export const padCount=p=>p.round?2*PADS.segments+1:8
export function padPoints(p,out){
  const {fade,segments}=PADS,dark=Math.min(PADS.most,p.dark),round=p.round,n=padCount(p),c=Math.cos(p.a),s=Math.sin(p.a)
  for(let i=0;i<n;i++){
    const k=round?i>segments?1:0:i>3?1:0,more=k?fade:0
    let u=0,v=0
    if(round){if(i){const t=((i-1)%segments)/segments*Math.PI*2,r=p.w/2+more;u=Math.cos(t)*r;v=Math.sin(t)*r}}
    else{const q=i&3;u=(q===1||q===2?1:-1)*(p.w/2+more);v=(q>1?1:-1)*(p.d/2+more)}
    // Turned as a three.js group turned by a: local (u,v) to world (x+u cos a+v sin a, z-u sin a+v cos a).
    const j=i*5;out[j]=p.x+u*c+v*s;out[j+1]=p.z-u*s+v*c;out[j+2]=k?0:dark;out[j+3]=k;out[j+4]=dark
  }
  return n
}
// How near a street lamp a pad is, 0..1 (once a pad, from its middle). lamps: the tile's [[x,y,z]] lamp heads.
export const padLamp=(p,lamps)=>lampNear(nearestLamp(lamps,p.x,p.z))
// B2302: all of a tile's pads as rows of numbers (x, z, w, d, a, round, dark, how near a lamp), and their mesh from those: the page and the
// tile worker that has laid the streets (tile-worker.js) make it by the same steps. height(x,z): what one stands on there.
export const ROW=8
export function rowsOf(pads,lamps){
  const rows=new Float64Array(pads.length*ROW)
  for(let i=0,k=0;i<pads.length;i++,k+=ROW){
    const p=pads[i]
    rows[k]=p.x;rows[k+1]=p.z;rows[k+2]=p.w;rows[k+3]=p.d;rows[k+4]=p.a;rows[k+5]=p.round?1:0;rows[k+6]=p.dark;rows[k+7]=padLamp(p,lamps)
  }
  return rows
}
const one={x:.5,z:.5,w:.5,d:.5,a:.5,round:false,dark:.5},five=new Float64Array(256)
function read(rows,k){one.x=rows[k];one.z=rows[k+1];one.w=rows[k+2];one.d=rows[k+3];one.a=rows[k+4];one.round=rows[k+5]>0;one.dark=rows[k+6];return one}
export function* layPads(rows,height){
  let points=0,corners=0
  for(let k=0;k<rows.length;k+=ROW){const round=rows[k+5]>0;points+=round?2*PADS.segments+1:8;corners+=padFaces(round).length}
  const pos=new Float32Array(points*3),col=new Float32Array(points*3),index=new (points>65535?Uint32Array:Uint16Array)(corners)
  for(let k=0,base=0,at=0;k<rows.length;k+=ROW){
    if(late())yield
    const p=read(rows,k),faces=padFaces(p.round)
    layPad(p,rows[k+7],height,pos,col,index,base,at,faces);base+=padCount(p);at+=faces.length
  }
  return {pos,col,index}
}
function layPad(p,lamp,height,pos,col,index,base,at,faces){
  const n=padPoints(p,five),sign=p.round?-1:1
  for(let i=0,k=base*3;i<n*5;i+=5,k+=3){
    // Over the pavement's top (.061 over the ground and the kerb's lift the height has) and the asphalt (.074).
    pos[k]=five[i];pos[k+1]=height(five[i],five[i+1])+.078;pos[k+2]=five[i+1]
    col[k]=five[i+3];col[k+1]=lamp;col[k+2]=five[i+4]*sign // padColour()
  }
  for(let i=0;i<faces.length;i++)index[at+i]=base+faces[i]
}
// What a pad's point carries to the shader (contact-pads.js colour): [out, near a lit lamp 0..1, dark], the dark
// negative for a round pad, whose foot gets the occlusion ring.
export const padColour=(point,lamp,round)=>[point[3],lamp,point[4]*(round?-1:1)]
