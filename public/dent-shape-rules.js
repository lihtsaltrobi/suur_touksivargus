// B1982: the bent copy of a car's baked body, on plain arrays: a tile worker makes it (tile-worker.js) while the car shows the dents it
// had, or the page where there is none (dents.js). Its 45 ms and the ten thousand little arrays of the cuts were the page's before.
import {PLAIN,PAINT,GLASS,HEAD,TAIL} from './car-shine-rules.js'
import {bend,reached,scraped,crooked,folds,proud,zoneOf,flank} from './dent-rules.js'
import {normalsOf} from './vertex-normals-rules.js'
import {late} from './build-steps.js'

// A list of numbers that grows, the corners of a mesh one after the other (every attribute of one side by side).
class Corners{
  constructor(n){this.v=new Float32Array(n);this.n=0}
  room(n){if(this.n+n>this.v.length){const w=new Float32Array((this.n+n)*2);w.set(this.v.subarray(0,this.n));this.v=w}}
  add(a){this.room(a.length);this.v.set(a,this.n);this.n+=a.length}
  one(a){this.room(a.length);const v=this.v;let n=this.n;for(let i=0;i<a.length;i++)v[n++]=a[i];this.n=n}
}
const lens=red=>{const kind=Math.floor(red/2);return kind===HEAD||kind===TAIL}
// Cuts the triangles of from..to (corners of v, wide numbers each) that a hit reaches along the folds and then until no
// edge is longer than size.edge. Whether and where an edge is cut depends on its two ends alone, so the triangles on both
// sides of it are cut at the same point and nothing tears. red: where in a corner the colour is, or -1.
function* cut(v,wide,red,from,to,size,crush,out){
  const lines=folds(size,crush),sides=[0,1,2,3].filter(e=>crush[e])
  const point=(p,q,t)=>{const m=new Array(wide);for(let k=0;k<wide;k++)m[k]=between(p,q,t,k);return m}
  const between=(p,q,t,k)=>{
    const a=p[k],b=q[k]
    // A lens keeps its place in whole steps of 2 in the green and blue (lensCorners).
    if(red>=0&&(k===red+1||k===red+2)&&lens(p[red])){const i=Math.floor(a/2),j=Math.floor(b/2);return a-2*i+2*Math.round(i+(j-i)*t)}
    return a+(b-a)*t
  }
  const before=(p,q)=>p[0]!==q[0]?p[0]<q[0]:p[1]!==q[1]?p[1]<q[1]:p[2]<q[2]
  const crossing=(p,q,[a,b,c,d,e])=>{
    if(before(q,p)){const o=p;p=q;q=o}
    const i=a*p[0]+b*p[1]+c*p[2]-d,j=a*q[0]+b*q[1]+c*q[2]-d
    if(Math.abs(i)<.004||Math.abs(j)<.004||i<0===j<0)return null
    const m=point(p,q,i/(i-j))
    return reached(m[0],m[1],m[2],m[0],m[1],m[2],size,e)?m:null
  }
  const long=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2>size.edge*size.edge&&sides.some(e=>reached(p[0],p[1],p[2],q[0],q[1],q[2],size,e))
  const half=(p,q)=>long(p,q)?before(p,q)?point(p,q,.5):point(q,p,.5):null
  // The triangle in up to four, its edges cut at x (a-b), y (b-c) and z (c-a).
  const split=(a,b,c,x,y,z,to)=>{
    if(x&&y&&z)to(a,x,z),to(x,b,y),to(z,y,c),to(x,y,z)
    else if(x&&y)to(x,b,y),to(a,x,y),to(a,y,c)
    else if(y&&z)to(y,c,z),to(b,y,z),to(b,z,a)
    else if(z&&x)to(z,a,x),to(c,z,x),to(c,x,b)
    else if(x)to(a,x,c),to(x,b,c)
    else if(y)to(b,y,a),to(y,c,a)
    else to(c,z,b),to(z,a,b)
  }
  const small=(a,b,c,n)=>{
    const x=n<7&&half(a,b),y=n<7&&half(b,c),z=n<7&&half(c,a)
    if(x||y||z)split(a,b,c,x,y,z,(p,q,r)=>small(p,q,r,n+1))
    else out.one(a),out.one(b),out.one(c)
  }
  const fold=(a,b,c,n)=>{
    for(;n<lines.length;n++){
      const x=crossing(a,b,lines[n]),y=crossing(b,c,lines[n]),z=crossing(c,a,lines[n])
      if(x||y||z){split(a,b,c,x,y,z,(p,q,r)=>fold(p,q,r,n+1));return}
    }
    small(a,b,c,0)
  }
  const corner=i=>{const m=new Array(wide);for(let k=0,j=i*wide;k<wide;k++)m[k]=v[j+k];return m}
  // Most triangles here are small and lie between the folds: they stay as they are.
  const flat=new Float64Array(lines.flatMap(l=>l.slice(0,4))),far=size.edge*size.edge
  const apart=(p,q)=>(v[p]-v[q])**2+(v[p+1]-v[q+1])**2+(v[p+2]-v[q+2])**2>far
  const cuts=(a,b,c)=>{
    if(apart(a,b)||apart(b,c)||apart(c,a))return true
    for(let i=0;i<flat.length;i+=4){
      const x=flat[i],y=flat[i+1],z=flat[i+2],d=flat[i+3],p=x*v[a]+y*v[a+1]+z*v[a+2]-d,q=x*v[b]+y*v[b+1]+z*v[b+2]-d,r=x*v[c]+y*v[c+1]+z*v[c+2]-d
      if((p<-.004||q<-.004||r<-.004)&&(p>.004||q>.004||r>.004))return true
    }
    return false
  }
  let whole=from
  for(let i=from;i<to;i+=3){
    if(late())yield
    const a=i*wide,b=a+wide,c=b+wide
    if(!sides.some(e=>reached(Math.min(v[a],v[b],v[c]),Math.min(v[a+1],v[b+1],v[c+1]),Math.min(v[a+2],v[b+2],v[c+2]),Math.max(v[a],v[b],v[c]),Math.max(v[a+1],v[b+1],v[c+1]),Math.max(v[a+2],v[b+2],v[c+2]),size,e)))continue
    if(!cuts(a,b,c))continue
    out.add(v.subarray(whole*wide,a));whole=i+3
    fold(corner(i),corner(i+1),corner(i+2),0)
  }
  out.add(v.subarray(whole*wide,to*wide))
}
const metal=[.33,.34,.36]
// job: {names, sizes, arrays: the attributes of a shape of its own corners (no index), the position first; pieces: [{from, count}] and
// moves: where each goes as one, 16 numbers or null; size, crush; burnt: a wreck's}. Answers {arrays, from: where each piece begins now},
// or {same: true} when nothing of it moves.
// B1732: in steps (build-steps.js), some 45 ms in all for a car.
export function* bentBody({names,sizes,arrays,pieces,moves:taken,size,crush,burnt}){
  const count=arrays[0].length/3
  const at={};let wide=0
  names.forEach((n,i)=>{at[n]=wide;wide+=sizes[i]})
  const all=new Float32Array(count*wide),out=new Corners(count*wide*1.4|0),red=at.color??-1
  for(let a=0;a<names.length;a++){if(late())yield;const n=names[a],array=arrays[a],k=sizes[a];for(let i=0,j=at[n],m=0;i<count;i++,j+=wide)for(let q=0;q<k;q++)all[j+q]=array[m++]}
  const kept=[],body=[]
  let next=0
  const solid=function*(to){if(to>next){const from=out.n/wide;yield* cut(all,wide,red,next,to,size,crush,out);body.push([from,out.n/wide])}}
  for(const q of pieces){
    yield* solid(q.from);next=q.from+q.count
    kept.push(out.n/wide);out.add(all.subarray(q.from*wide,next*wide))
  }
  yield* solid(count)
  const v=out.v,total=out.n/wide,p=[0,0,0],pos=new Float32Array(total*3)
  for(let i=0;i<total;i++)for(let k=0;k<3;k++)pos[i*3+k]=v[i*wide+k]
  let moved=false
  // Some six corners share a place: where it goes is worked out once (known: place + 1 by a hash of it, moves: there).
  const known=new Int32Array(1<<16),bits=new Int32Array(pos.buffer),moves=[],from3=[]
  const place=(at,i,over)=>{
    const a=bits[i],b=bits[i+1],c=bits[i+2]
    let h=Math.imul(a^Math.imul(b,0x9e3779b1)^Math.imul(c,0x85ebca6b),0xc2b2ae35)+(over?1:0);h=(h^h>>>15)&65535
    for(;known[h];h=h+1&65535){
      const n=(known[h]-1)*4
      if(from3[n]===a&&from3[n+1]===b&&from3[n+2]===c&&from3[n+3]===over){p[0]=moves[n];p[1]=moves[n+1];p[2]=moves[n+2];return}
    }
    from3.push(a,b,c,over)
    bend(at[i],at[i+1],at[i+2],size,crush,p);if(over)proud(at[i],at[i+1],at[i+2],size,crush,p)
    if(moves.push(p[0],p[1],p[2],0)<200000)known[h]=moves.length/4
  }
  // Along the car, what the dents leave alone.
  const nose=crush[0]?size.front+zoneOf(size,false).deep:-Infinity,tail=crush[1]?size.rear-zoneOf(size,true).deep:Infinity,{mid:door,half:reach}=flank(size)
  const calm=z=>z>=nose&&z<=tail&&(!crush[2]&&!crush[3]||Math.abs(z-door)>=reach)
  for(const [from,to] of body){
    if(red>=0)for(let i=from;i<to;i+=3){
      if(i%96===0&&late())yield
      if(!burnt&&calm(pos[i*3+2]))continue
      const mid=k=>(pos[i*3+k]+pos[i*3+3+k]+pos[i*3+6+k])/3,kind=Math.floor(v[i*wide+red]/2),paint=kind===PAINT
      if(!burnt&&!paint)continue
      const x=mid(0),y=mid(1),z=mid(2),bare=paint&&scraped(x,y,z,size,crush),black=burnt&&(kind<HEAD||paint)?.3+.25*Math.abs(Math.sin(x*3.1+z*2.3+y)):1
      if(bare||black<1)for(let k=0;k<3;k++)for(let c=0;c<3;c++){
        const j=(i+k)*wide+red+c,more=c?0:2*kind,own=v[j]-more;v[j]=(bare?own+(metal[c]-own)*.75:own)*black+more
      }
    }
    for(let i=from*3;i<to*3;i+=3){
      if(i%96===0&&late())yield
      if(calm(pos[i+2]))continue
      const kind=red>=0?Math.floor(v[i/3*wide+red]/2):PLAIN
      place(pos,i,kind!==PAINT)
      if(!moved&&(Math.abs(p[0]-pos[i])>1e-6||Math.abs(p[1]-pos[i+1])>1e-6||Math.abs(p[2]-pos[i+2])>1e-6))moved=true
      pos[i]=p[0];pos[i+1]=p[1];pos[i+2]=p[2]
    }
  }
  if(!moved&&!burnt)return {same:true}
  if(late())yield
  // A wheel or a wiper goes as one with the place it sits at.
  pieces.forEach((q,n)=>{
    const e=taken[n],from=kept[n];if(!e)return
    for(let i=from*3;i<(from+q.count)*3;i+=3){
      const x=pos[i],y=pos[i+1],z=pos[i+2],w=1/(e[3]*x+e[7]*y+e[11]*z+e[15])
      pos[i]=(e[0]*x+e[4]*y+e[8]*z+e[12])*w;pos[i+1]=(e[1]*x+e[5]*y+e[9]*z+e[13])*w;pos[i+2]=(e[2]*x+e[6]*y+e[10]*z+e[14])*w
    }
  })
  const made=[]
  for(let a=0;a<names.length;a++){
    const n=names[a],k=sizes[a],to=a?new Float32Array(total*k):pos
    if(a&&n!=='normal')for(let i=0,j=at[n],m=0;i<total;i++,j+=wide)for(let q=0;q<k;q++)to[m++]=v[j+q]
    made.push(to)
    if(late())yield
  }
  // The faces' new directions; a pane keeps its old one, by which a broken one is told (car-shine.js brokenVertex).
  let normal=names.indexOf('normal');if(normal<0){normal=made.length;made.push(new Float32Array(total*3))}
  yield* normalsOf(pos,null,made[normal])
  if(red>=0&&'normal' in at){const to=made[normal];for(let i=0;i<total;i++)if(Math.floor(v[i*wide+red]/2)===GLASS)for(let q=0;q<3;q++)to[i*3+q]=v[i*wide+at.normal+q]}
  return {arrays:made,from:kept}
}
export const buffersOf=out=>(out.arrays||[]).map(a=>a.buffer)
