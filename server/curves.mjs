// B2425: every street of the archives as public/curve-rules.js curve() bends it, and the height lines laid on its map line bent with it.
// What a way does depends on the map round it alone, never on the tile that asks: two tiles that hold the same way get the same numbers
// (they are told apart by them, server/far-streets.mjs). docs/roads.md.
import {curve,PAST,FREE,STRAIGHT} from '../public/curve-rules.js'
import {thin} from '../public/lane-path.js'

const size=300,CENTRE=1100 // the middle of Tallinn is measured place by place, its streets and their heights: nothing moves there
const home=([x,z])=>[Math.round(x/size),Math.round(z/size)]
const key=([x,z])=>x.toFixed(1)+','+z.toFixed(1)
const road=w=>w.width>=5&&w.line.length>1
// A bridge, a passage and a tunnel stay as they are mapped, for decks, walls and portals stand there; the road beside them bends up to them.
export const bends=w=>road(w)&&!w.bridge&&!w.passage&&!w.off&&!w.under&&!w.line.some(([x,z])=>Math.hypot(x,z)<CENTRE)
const COS=v=>Math.cos(v*Math.PI/180),MOST=COS(80),FORK=COS(35),EVEN=COS(2.5),BESIDE=6*Math.PI/180
const angle=(u,v)=>Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])
const same=(a,b)=>a.name===b.name&&a.width===b.width

// How the ends of the roads that meet at a node go on into each other: for each of `ends` the other one, FREE or STRAIGHT. arms: the
// directions of the roads that run on through it.
export function pairs(ends,arms=[]){
  const open=ends.map((e,k)=>k),out=ends.map(()=>null)
  for(;;){
    let best=null,dot=-MOST
    for(let i=0;i<open.length;i++)for(let j=i+1;j<open.length;j++){
      const a=ends[open[i]].out,b=ends[open[j]].out,d=a[0]*b[0]+a[1]*b[1]
      if(d<dot){dot=d;best=[i,j]}
    }
    if(!best)break
    const [i,j]=best;out[open[i]]=ends[open[j]];out[open[j]]=ends[open[i]];open.splice(j,1);open.splice(i,1)
  }
  return ends.map((e,k)=>{
    const o=out[k],near=v=>v!==e&&v!==o&&v.out[0]*e.out[0]+v.out[1]*e.out[1]>FORK,all=[...ends,...arms]
    if(!o)return all.some(near)?STRAIGHT:FREE // a slip road leaves as it is mapped
    // Where a road forks neither branch is its own going on, unless one of them runs straight on or is the same road.
    if(-(o.out[0]*e.out[0]+o.out[1]*e.out[1])>EVEN)return o
    const fork=(a,b)=>{const on=a.out.map(v=>-v),t=Math.abs(angle(on,b.out));return all.some(x=>x!==a&&x!==b&&x.out[0]*b.out[0]+x.out[1]*b.out[1]>FORK&&Math.abs(angle(on,x.out))<t+BESIDE&&!(same(a.way,b.way)&&!same(a.way,x.way)))}
    return fork(e,o)||fork(o,e)?STRAIGHT:o
  })
}

const within=(l,x,z)=>{let h=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const a=l[i],b=l[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])h=!h}return h}
// ways(i,j): the archived ways of a tile, houses(i,j): the outlines of its houses and whatever else a road keeps off; keep(size, make): a cache of the latest (far-streets.mjs
// latest()).
export function curves(ways,keep,{tiles=600,houses=async()=>[]}={}){
  const walls=keep(100,async(i,j)=>(await houses(i,j)).map(l=>({l,x0:Math.min(...l.map(p=>p[0])),x1:Math.max(...l.map(p=>p[0])),z0:Math.min(...l.map(p=>p[1])),z1:Math.max(...l.map(p=>p[1]))})))
  // The houses about a road's lines, the map's and the curve: gathered once for both, so that the same ones are looked at.
  async function about(lines,half){
    const all=lines.flat(),xs=all.map(p=>p[0]),zs=all.map(p=>p[1]),x0=Math.min(...xs)-half,x1=Math.max(...xs)+half,z0=Math.min(...zs)-half,z1=Math.max(...zs)+half
    const [i0,j0]=home([x0,z0]),[i1,j1]=home([x1,z1]),out=[]
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const b of await walls(i,j))if(b.x1>x0&&b.x0<x1&&b.z1>z0&&b.z0<z1)out.push(b)
    return out
  }
  // Those of them that a road's edge runs into somewhere.
  function hits(line,half,near){
    const met=new Set()
    for(let k=1;k<line.length;k++){
      const [x,z]=line[k-1],dx=line[k][0]-x,dz=line[k][1]-z,l=Math.hypot(dx,dz)
      for(let s=0;s<l;s+=3)for(const o of [half,-half]){
        const X=x+(dx*s-dz*o)/l,Z=z+(dz*s+dx*o)/l
        for(const b of near)if(X>b.x0&&X<b.x1&&Z>b.z0&&Z<b.z1&&!met.has(b)&&within(b.l,X,Z))met.add(b)
      }
    }
    return met
  }
  const nodesOf=keep(tiles,async(i,j)=>{
    const nodes=new Map()
    for(const way of await ways(i,j)){
      const {line}=way,n=line.length,car=road(way)
      for(let k=0;k<n;k++){
        if(home(line[k])[0]!==i||home(line[k])[1]!==j)continue
        const id=key(line[k]);let e=nodes.get(id);if(!e)nodes.set(id,e={count:0,ends:[],arms:[]})
        e.count++
        if(!car)continue
        for(const m of [k-1,k+1])if(line[m]){
          const l=Math.hypot(line[m][0]-line[k][0],line[m][1]-line[k][1])||1,v={way,start:!k,out:[(line[m][0]-line[k][0])/l,(line[m][1]-line[k][1])/l]}
          ;(k&&k<n-1?e.arms:e.ends).push(v)
        }
      }
    }
    for(const e of nodes.values())if(e.ends.length)e.next=pairs(e.ends,e.arms)
    return nodes
  })
  const nodeAt=async p=>(await nodesOf(...home(p))).get(key(p))
  // What the way runs on as past one of its ends: [x, z, fixed] outwards, or FREE or STRAIGHT; on: whether it is bent there too.
  async function past(way,start){
    const out=[];let on=true
    for(let hop=0;out.length<PAST&&hop<PAST;hop++){
      const p=start?way.line[0]:way.line.at(-1),q=start?way.line[1]:way.line.at(-2),node=await nodeAt(p)
      const k=node?node.ends.findIndex(e=>e.start===start&&same(e.way,way)&&key(e.start?e.way.line[1]:e.way.line.at(-2))===key(q)):-1,next=k<0?FREE:node.next[k]
      if(typeof next==='number')return out.length?{out,on}:{out:next,on}
      way=next.way;start=!next.start;if(!hop)on=bends(way)
      const line=start?[...way.line].reverse():way.line // away from the node
      for(let m=1;m<line.length&&out.length<PAST;m++)out.push([line[m][0],line[m][1],m===line.length-1||!bends(way)||(await nodeAt(line[m]))?.count!==1])
    }
    return {out,on}
  }
  async function bent(way){
    if(!bends(way))return null
    const fixed=[];for(const p of way.line)fixed.push((await nodeAt(p))?.count!==1)
    const a=await past(way,true),b=await past(way,false)
    const how={before:Array.isArray(a.out)?a.out.reverse():a.out,after:b.out,straight:(a.on?0:1)|(b.on?0:2),fixed:k=>fixed[k]},c=curve(way.line,how)
    if(!c.at)return null
    // Nothing of a road comes onto a house that the map has beside it: there it keeps closer to the map's line.
    const half=way.width/2+.5,near=await about([way.line,c.line],half),met=hits(c.line,half,near);if(!met.size)return c
    const had=hits(way.line,half,near)
    return [...met].some(b=>!had.has(b))?curve(way.line,{...how,give:.15}):c
  }
  // {line, at} of each way of a tile in its order, null for one that stays.
  const at=keep(tiles,async(i,j)=>{const out=[];for(const w of await ways(i,j))out.push(await bent(w));return out})
  // The ways themselves with the lines they are drawn on.
  const drawn=async(i,j)=>{const list=await ways(i,j),c=await at(i,j);return list.map((w,k)=>c[k]?{...w,line:c[k].line.map(p=>p.slice())}:w)}
  // The map's pieces of a tile's bent ways, for shift().
  const pieces=keep(tiles,async(i,j)=>{
    const list=await ways(i,j),c=await at(i,j),out=[]
    list.forEach((w,n)=>{if(c[n])for(let k=1;k<w.line.length;k++){const [x,z]=w.line[k-1],dx=w.line[k][0]-x,dz=w.line[k][1]-z,l=Math.hypot(dx,dz);if(l>.05)out.push({x,z,dx:dx/l,dz:dz/l,l,c:c[n],k})}})
    return out
  })
  // Where a point of the map's line of a road that runs along (ux,uz) lies on its curve, as a step from it.
  const LIE=.4
  async function shift(x,z,ux,uz){
    let best=LIE,hit=null,f=0
    for(const p of await pieces(...home([x,z]))){
      const s=(x-p.x)*p.dx+(z-p.z)*p.dz;if(s<-.1||s>p.l+.1)continue
      const d=Math.abs((x-p.x)*p.dz-(z-p.z)*p.dx);if(d>=best||Math.abs(ux*p.dx+uz*p.dz)<.9)continue
      best=d;hit=p;f=Math.max(0,Math.min(1,s/p.l))
    }
    if(!hit)return [0,0]
    const {line,at}=hit.c,from=at[hit.k-1],to=at[hit.k];let all=0
    for(let k=from+1;k<=to;k++)all+=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])
    let left=f*all
    for(let k=from+1;k<=to;k++){
      const [a,b]=line[k-1],[u,v]=line[k],l=Math.hypot(u-a,v-b)
      if(left<=l||k===to){const g=l?Math.min(1,left/l):0;return [a+(u-a)*g-hit.x-hit.dx*hit.l*f,b+(v-b)*g-hit.z-hit.dz*hit.l*f]}
      left-=l
    }
    return [0,0]
  }
  // The height lines [x, z, H] of a tile that lie on the map's lines, bent as the roads are: a point each EVERY metres where they bend,
  // and the height of each stays with its place along the road. Past NEAR metres from the tile they are left as they are.
  const EVERY=8,NEAR=size/2+60,LEAST=.02
  async function bend(lines,i,j){
    const inside=(x,z)=>Math.abs(x-i*size)<NEAR&&Math.abs(z-j*size)<NEAR,out=[]
    for(const g of lines){
      if(!g.line||g.kind==='rail'||g.kind==='bed'){out.push(g);continue}
      const all=[] // [x, z, H, step x, step z, one of the line's own points]
      for(let k=0;k<g.line.length;k++){
        const p=g.line[k],q=g.line[k+1]||g.line[k-1],o=g.line[k+1]?1:-1,l=q?Math.hypot(q[0]-p[0],q[1]-p[1])||1:1,ux=q?(q[0]-p[0])/l*o:0,uz=q?(q[1]-p[1])/l*o:0
        const put=async(x,z,h,own)=>{const [a,b]=inside(x,z)?await shift(x,z,ux,uz):[0,0];all.push([x,z,h,a,b,own])}
        await put(p[0],p[1],p[2],true)
        if(o>0)for(let s=EVERY;s<l-EVERY/2;s+=EVERY)if(inside(p[0]+ux*s,p[1]+uz*s))await put(p[0]+ux*s,p[1]+uz*s,p[2]+(q[2]-p[2])*s/l,false)
      }
      const moved=all.map(p=>Math.hypot(p[3],p[4])>=LEAST)
      if(!moved.includes(true)){out.push(g);continue}
      const cm=v=>Math.round(v*100)/100,own=new Set()
      const line=all.map(([x,z,h,a,b,mine])=>{const p=[cm(x+a),cm(z+b),mine?h:Math.round(h*1000)/1000];if(mine)own.add(p);return p})
      // As few as keep to the curve: thinned between the line's own points, so in the same way for every tile.
      out.push({...g,line:thin(line,p=>own.has(p),.06)})
    }
    return out
  }
  return {at,drawn,shift,bend}
}
