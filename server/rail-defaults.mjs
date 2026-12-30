// B1415: a rail bridge OSM maps over a car road (tools/extract-rails.py) that no measured crossing in
// grades.json covers gets a default rail line in the grades format: the deck 6.5 m over the highest road
// under it, easing down to the ground over the embankment approach on either side. The ground under the
// deck stays where it was (open), so the road under it keeps its height; rail-bridge.js draws the deck.
import {nearest} from '../public/grades.js'

export const lift=6.5,room=5,bank=3,approach=90,ease=80,width=8
const step=300/16,key=([x,z])=>x.toFixed(1)+','+z.toFixed(1)
const len=line=>line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)

// Follow the rails on from `from` (the end of a bridge, heading away along dir) for up to `want` metres,
// taking the straightest way at each joint. Returns the points past `from`.
function walk(ends,ways,self,from,dir,want){
  const out=[],used=new Set([self])
  let at=from,d=dir,left=want
  while(left>0){
    let best=null
    for(const [w,end] of ends.get(key(at))||[]){
      if(used.has(w))continue
      const line=end?ways[w].slice().reverse():ways[w],[x,z]=line[1],l=Math.hypot(x-at[0],z-at[1])||1
      const c=((x-at[0])*d[0]+(z-at[1])*d[1])/l
      if(!best||c>best.c)best={c,w,line}
    }
    if(!best||best.c<.5)break // no way on, or only a branch turning off sharply
    used.add(best.w)
    for(const p of best.line.slice(1)){
      const l=Math.hypot(p[0]-at[0],p[1]-at[1])
      if(l<1e-3)continue
      if(l>=left){out.push([at[0]+(p[0]-at[0])*left/l,at[1]+(p[1]-at[1])*left/l]);return out}
      d=[(p[0]-at[0])/l,(p[1]-at[1])/l];left-=l;at=p;out.push(p)
    }
  }
  return out
}

// rails: the shipped list (lines or {line,bridge,tunnel,layer,under}), measured: the grades.json rail lines in
// game [x,z,H] (as gradeTiles sends them). Each default: its rail line, bridge ends, the roads under it,
// and the group of defaults (parallel tracks over the same road) that share one deck height.
export function candidates(rails,measured,project){
  const ways=rails.map(w=>(w.line||w).map(project)),ends=new Map()
  rails.forEach((w,i)=>{
    if(w.tunnel==='yes')return
    for(const end of [0,1]){const k=key(end?ways[i].at(-1):ways[i][0]);if(!ends.has(k))ends.set(k,[]);ends.get(k).push([i,end])}
  })
  const out=[]
  rails.forEach((w,i)=>{
    if(!w.under)return
    const under=w.under.map(([lon,lat,name])=>[...project([lon,lat]),name])
    // A measured crossing wins.
    if(measured.some(g=>under.some(([x,z])=>nearest(g.line,x,z)?.d<=g.width/2+15)))return
    const line=ways[i],a=line[0],b=line.at(-1)
    const dir=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l,(q[1]-p[1])/l]}
    const back=walk(ends,ways,i,a,dir(line[1],a),approach),on=walk(ends,ways,i,b,dir(line.at(-2),b),approach)
    out.push({id:'rail-default-'+i,line:[...back.reverse(),...line,...on],bridge:[a,b],under,before:len([...back,a]),after:len([b,...on])})
  })
  // Parallel tracks over the same road share a deck.
  const root=out.map((_,k)=>k),find=k=>root[k]===k?k:(root[k]=find(root[k]))
  for(let p=0;p<out.length;p++)for(let q=p+1;q<out.length;q++)
    if(out[p].under.some(([x,z])=>out[q].under.some(([u,v])=>Math.hypot(x-u,z-v)<40)))root[find(p)]=find(q)
  out.forEach((c,k)=>c.group=find(k))
  return out
}

// The elevation model at a point from a 300 m tile's 17×17 grid, as streets.js model() (metres above sea).
export function gridHeight(grid,tx,tz,x,z){
  const u=Math.max(0,Math.min(16,(x-tx+150)/step)),v=Math.max(0,Math.min(16,(z-tz+150)/step))
  const i=Math.min(15,Math.floor(u)),j=Math.min(15,Math.floor(v)),a=u-i,b=v-j,h=(dx,dz)=>grid[(j+dz)*17+i+dx]
  return a+b<=1?h(0,0)*(1-a-b)+h(1,0)*a+h(0,1)*b:h(1,1)*(a+b-1)+h(1,0)*(1-b)+h(0,1)*(1-a)
}

// The grades entries of one group: one deck height, lift over the highest road under any of its tracks, or
// the ground at a bridge end where that is higher (a bridge over a valley). ground(x,z) gives the model height.
// B2060: roads(c): the road under each crossing as cutLine() (road-defaults.mjs) lays it, or none. The model fills the gap
// under a bridge, so the deck stood `lift` over the embankment and not over the road: a hill twice as high as the real one.
// The road is cut to its real depth, and where the model has the embankment at both ends (`bank` over the road or more) the
// deck lies on it, as long as `room` is left under it.
export async function deckLines(group,ground,roads=async()=>[]){
  let road=-Infinity
  const cuts=[],at=[],ends=[],banks=[]
  for(const c of group){
    const found=await roads(c)
    for(const [x,z] of c.under){
      const own=found.find(q=>Math.hypot(q.at[0]-x,q.at[1]-z)<4),h=own?own.h:await ground(x,z)
      road=Math.max(road,h)
      if(own&&own.model-own.h>.3)at.push({...own,id:c.id})
    }
    for(const [x,z] of c.bridge)ends.push(await ground(x,z))
    // B2097: the coarse model sags at the abutment itself; past it the bank has its full height.
    const l=[];let s=0;c.line.forEach((p,k)=>{if(k)s+=len([c.line[k-1],p]);l.push([p[0],p[1],0,s])})
    const past=[c.before-15,s-c.after+15].filter(d=>d>=0&&d<=s).map(d=>{const k=Math.max(1,l.findIndex(p=>p[3]>=d)),a=l[k-1],b=l[k],f=(d-a[3])/(b[3]-a[3]||1);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]})
    if(past.length===2)banks.push(Math.min(...await Promise.all(past.map(p=>ground(...p)))))
  }
  const need=road+(Math.min(...ends)>=road+bank?room:lift)
  const deck=Math.max(need,...ends,...banks)
  // Each road once; its shoulder ends short of the nearest abutment, as under a road bridge.
  for(const o of at){
    if(cuts.some(q=>q.at&&Math.hypot(q.at[0]-o.at[0],q.at[1]-o.at[1])<2))continue
    const half=(o.width+1)/2,end=Math.min(...group.flatMap(c=>c.bridge).map(e=>nearest(o.line.map(p=>[...p,0]),...e)?.d??Infinity))
    cuts.push({at:o.at,line:{kind:'road',name:'cut',width:o.width+1,shoulder:+Math.max(.5,Math.min(4.5,end-half-1)).toFixed(1),blend:10,line:o.line,default:true,id:o.id}})
  }
  const blend=s=>Math.max(5,Math.min(ease,s-10))
  return [...group.map(c=>({kind:'rail',width,open:true,default:true,id:c.id,blend:[blend(c.before),blend(c.after)],
    line:c.line.map(([x,z])=>[x,z,+deck.toFixed(2)]),bridge:c.bridge})),...cuts.map(c=>c.line)]
}

// Per-tile lookup. grid(i,j) resolves to a tile's elevation grid or null; a group whose ground is unknown
// is left out (the track stays on the ground) and asked again next time.
// roads(c,ground): see deckLines().
export function defaultTiles(list,grid,size=300,margin=30,roads=undefined){
  const tiles=new Map(),groups=new Map(),done=new Map()
  for(const c of list){
    if(!groups.has(c.group))groups.set(c.group,[])
    groups.get(c.group).push(c)
    const r=width/2+margin
    // Every 50 m along the line, so a long segment reaches each tile it passes.
    const points=c.line.flatMap(([x,z],k)=>{
      if(!k)return [[x,z]]
      const [u,v]=c.line[k-1],n=Math.ceil(Math.hypot(x-u,z-v)/50)
      return Array.from({length:n},(_,m)=>[u+(x-u)*(m+1)/n,v+(z-v)*(m+1)/n])
    })
    for(const [x,z] of points)for(let i=Math.round((x-r)/size);i<=Math.round((x+r)/size);i++)
      for(let j=Math.round((z-r)/size);j<=Math.round((z+r)/size);j++){
        const k=i+','+j
        if(!tiles.has(k))tiles.set(k,new Set())
        tiles.get(k).add(c.group)
      }
  }
  const ground=async(x,z)=>{
    const i=Math.round(x/size),j=Math.round(z/size),g=await grid(i,j)
    if(!g)throw Error('no ground')
    return gridHeight(g,i*size,j*size,x,z)
  }
  const resolve=id=>{
    if(!done.has(id))done.set(id,deckLines(groups.get(id),ground,roads&&(c=>roads(c,ground))).catch(()=>{done.delete(id);return []}))
    return done.get(id)
  }
  return async(i,j)=>{
    const want=[...tiles.get(i+','+j)||[]]
    return want.length?(await Promise.all(want.map(resolve))).flat():[]
  }
}
