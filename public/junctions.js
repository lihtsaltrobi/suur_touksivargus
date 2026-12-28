// B957: where carriageways cross. Their strips lie in one plane there, so winter ruts and kerb banks
// of each road fought through the other's. A junction is a point where three or more carriageway
// arms meet; r is how far from it the strips overlap, so the winter look can fade to plain slush there,
// and ways the carriageways that meet in it.
import {late,finish} from './build-steps.js'
import {into} from './small-lists.js'
const cell=12
// ways: [{line:[[x,z]...],width}], only carriageways (width > 3) count. within(x,z) limits the search.
// B1734: junctionSteps() is the same with pauses, for the tile build (streets.js kerbs).
export const junctions=(ways,within)=>finish(junctionSteps(ways,within))
// B1964: how far a way runs straight from its point `at` towards its start (step -1) or end (+1): to the last point no more
// than a hand's breadth off the line of its first piece. A road's line is often cut in pieces of a metre or two.
function straight(line,at,step){
  const [x,z]=line[at],[u,v]=line[at+step],l=Math.hypot(u-x,v-z)||1,dx=(u-x)/l,dz=(v-z)/l
  let far=l
  for(let i=at+2*step;i>=0&&i<line.length;i+=step){const f=(line[i][0]-x)*dx+(line[i][1]-z)*dz;if(f<=far||f>30&&far>12||Math.abs((line[i][0]-x)*dz-(line[i][1]-z)*dx)>.25)break;far=f}
  return far
}
export function* junctionSteps(ways,within=()=>true){
  const roads=ways.filter(w=>w.width>3&&w.line.length>1),grid=new Map()
  // B1982: a piece in one number, n * PIECES + k: a list for each was 8 kB of garbage a picture on a drive.
  const PIECES=16384
  roads.forEach((w,n)=>{
    for(let k=1;k<w.line.length;k++){
      const x=w.line[k-1][0],z=w.line[k-1][1],u=w.line[k][0],v=w.line[k][1]
      for(let i=Math.floor(Math.min(x,u)/cell-.1);i<=Math.floor(Math.max(x,u)/cell+.1);i++)
        for(let j=Math.floor(Math.min(z,v)/cell-.1);j<=Math.floor(Math.max(z,v)/cell+.1);j++)
          into(grid,i*65536+j,n*PIECES+k)
    }
  })
  const out=[],done=new Set()
  for(const w of roads)for(const point of w.line){
    const px=point[0],pz=point[1]
    if(!within(px,pz))continue
    const key=Math.round(px)*1e7+Math.round(pz)
    if(done.has(key))continue
    done.add(key)
    if(late())yield
    // The pieces lie by way and along it. One way alone has two arms at the most: nearly all the points there are.
    const here=grid.get(Math.floor(px/cell)*65536+Math.floor(pz/cell))
    if(!here||Math.floor(here[0]/PIECES)===Math.floor(here[here.length-1]/PIECES))continue
    const arms=[],meet=new Set(),add=(dx,dz,width,way,run=Math.hypot(dx,dz))=>{
      const len=Math.hypot(dx,dz)
      if(len<.05)return
      dx/=len;dz/=len
      // Two OSM ways drawn on top of each other are one arm.
      const same=arms.find(a=>a.dx*dx+a.dz*dz>.98)
      if(!same)arms.push({dx,dz,width,len:run,way});else{if(width>same.width){same.width=width;same.way=way}same.len=Math.max(same.len,run)}
    }
    for(let h=0;h<here.length;){
      const n=Math.floor(here[h]/PIECES),from=h
      while(h<here.length&&Math.floor(here[h]/PIECES)===n)h++
      const {line,width}=roads[n]
      // The arms of one way at the point: towards both neighbours of a vertex, or both ways along a segment.
      let at=line.length-1;for(let i=0;i<line.length;i++)if(Math.hypot(line[i][0]-px,line[i][1]-pz)<.5){at=i;break}else if(i===line.length-1)at=-1
      if(at>=0){
        if(at>0)add(line[at-1][0]-px,line[at-1][1]-pz,width,roads[n],straight(line,at,-1))
        if(at<line.length-1)add(line[at+1][0]-px,line[at+1][1]-pz,width,roads[n],straight(line,at,1))
        meet.add(roads[n]);continue
      }
      for(let q=from;q<h;q++){
        const k=here[q]%PIECES,[x,z]=line[k-1],[u,v]=line[k],dx=u-x,dz=v-z,len2=dx*dx+dz*dz
        const f=((px-x)*dx+(pz-z)*dz)/len2
        if(f<=0||f>=1||Math.hypot(x+dx*f-px,z+dz*f-pz)>.5)continue
        add(u-px,v-pz,width,roads[n]);add(x-px,z-pz,width,roads[n]);meet.add(roads[n]);break
      }
    }
    if(arms.length<3)continue
    // Each arm fades as far as another, non-opposite arm still overlaps it: where the two kerbs part,
    // half the other's width over the sine plus, on an acute fork, its own half width over the tangent.
    // The junction is drawn as one round patch out to the furthest such reach.
    let r=0
    for(const a of arms)for(const b of arms){
      const dot=a.dx*b.dx+a.dz*b.dz,sin=Math.max(Math.abs(a.dx*b.dz-a.dz*b.dx),.4)
      if(a!==b&&dot>-.9)r=Math.max(r,b.width/2/sin+(dot>0?a.width/2*dot/sin:0))
    }
    out.push({x:px,z:pz,r:Math.min(r+.5,9),ways:meet,arms})
  }
  // A way that carries on from a member inside the patch belongs to it too, or its ruts end in a hard line.
  const ends=new Map(),end=([x,z])=>Math.round(x*2)+','+Math.round(z*2)
  for(const w of roads)for(const p of [w.line[0],w.line.at(-1)]){if(!ends.has(end(p)))ends.set(end(p),[]);ends.get(end(p)).push(w)}
  for(const j of out)for(const w of [...j.ways])for(const p of [w.line[0],w.line.at(-1)])
    if(Math.hypot(p[0]-j.x,p[1]-j.z)<j.r*1.9)for(const o of ends.get(end(p))||[])j.ways.add(o)
  return out
}
// The two junctions nearest (x,z) whose patch (with the kerb banks' wider fade) reaches within `reach` of it, as [x,z,r];
// only those `way` runs through, unless way is null.
export function around(list,way,x,z,reach){
  return list.filter(j=>(!way||j.ways.has(way))&&Math.hypot(j.x-x,j.z-z)<j.r*1.9+reach)
    .sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)).slice(0,2).map(j=>[j.x,j.z,j.r])
}
