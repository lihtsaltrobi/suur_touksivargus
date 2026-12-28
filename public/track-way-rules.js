// B2139: the room a tram or a train needs beside its track, and which place is in it. Pure, from the tile's own lines, so every
// player and the tile workers get the same (track-way.js asks it for a tile).
// clear: metres from the track's middle that nothing may stand in: half a car's width and half a metre more. body: a
// car's length, chord: between the two points of the line a section stands on (buses.js place()): in a curve its middle
// cuts the corner and its ends swing out by the bow of that chord, which is added to `clear`.
// low, high: metres over the rail between which something is in the way (a tram's roof with its pantograph, a train's).
export const KINDS={
  tram:{clear:1.8,body:9.6,chord:7,step:4,low:.3,high:4.6},
  rail:{clear:1.8,body:26.4,chord:18,step:8,low:.3,high:4.8}
}
export const MOST=7 // how far past the strip one may ask, metres
const CELL=12,PAST=36,SIDE=Math.ceil((300+2*PAST)/CELL) // cells of a tile, and as much round it
const key=([x,z])=>Math.round(x*10)+','+Math.round(z*10)

// Each line with what goes on past its ends, up to `far` metres of it: the server cuts long lines in pieces, and a car's
// swing at a piece's end needs what comes after it. {line, from, to}: which of its points are the line's own.
export function joined(lines,far=30){
  const ends=new Map()
  for(const line of lines)if(line.length>1)for(const l of [line,[...line].reverse()]){
    const k=key(l[0]);if(!ends.has(k))ends.set(k,[]);ends.get(k).push(l)
  }
  // The straightest line on from the end of l (its last point), as points past it.
  const on=l=>{
    const p=l.at(-2),q=l.at(-1),n=Math.hypot(q[0]-p[0],q[1]-p[1])||1
    let best=null,most=.7
    for(const o of ends.get(key(q))||[]){
      const m=Math.hypot(o[1][0]-q[0],o[1][1]-q[1])||1,dot=((o[1][0]-q[0])*(q[0]-p[0])+(o[1][1]-q[1])*(q[1]-p[1]))/n/m
      if(dot>most){most=dot;best=o}
    }
    const out=[];let run=0
    for(let i=1;best&&i<best.length&&run<far;i++){out.push(best[i]);run+=Math.hypot(best[i][0]-best[i-1][0],best[i][1]-best[i-1][1])}
    return out
  }
  return lines.filter(l=>l.length>1).map(line=>{
    const before=on([...line].reverse()).reverse()
    return {line:[...before,...line,...on(line)],from:before.length,to:before.length+line.length-1}
  })
}
// The strip of one line: [ax,az,bx,bz,r, …] pieces, r metres to keep free on both sides of each.
export function strip({line,from=0,to=line.length-1},kind){
  const {clear,body,chord,step}=KINDS[kind],at=[],own=[];let run=0
  for(let i=0;i<line.length;i++){
    if(i){
      const [a,b]=line[i-1],[u,v]=line[i],len=Math.hypot(u-a,v-b),n=Math.ceil(len/step)
      for(let k=1;k<n;k++){at.push([a+(u-a)*k/n,b+(v-b)*k/n,run+len*k/n]);own.push(i>from&&i<=to)}
      run+=len
    }
    at.push([...line[i],run]);own.push(i>=from&&i<=to)
  }
  // The bow of the chord over each point: how far the line lies from the straight between the bogies.
  let lo=0,hi=0
  const point=(s,i)=>{while(i<at.length-2&&at[i+1][2]<s)i++;const p=at[i],q=at[i+1]||p,f=Math.max(0,Math.min(1,(s-p[2])/(q[2]-p[2]||1)));return [i,p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]}
  const bow=at.map(([x,z,s])=>{
    const a=point(s-chord/2,lo),b=point(s+chord/2,hi);lo=a[0];hi=b[0]
    const dx=b[1]-a[1],dz=b[2]-a[2],n=Math.hypot(dx,dz)
    return n<1?0:Math.abs((x-a[1])*dz-(z-a[2])*dx)/n
  })
  const wide=at.map(([,,s],i)=>{
    let most=bow[i]
    for(let k=i-1;k>=0&&s-at[k][2]<=body/2;k--)if(bow[k]>most)most=bow[k]
    for(let k=i+1;k<at.length&&at[k][2]-s<=body/2;k++)if(bow[k]>most)most=bow[k]
    return clear+most
  })
  const out=[]
  for(let i=1;i<at.length;i++)if(own[i-1]&&own[i])out.push(at[i-1][0],at[i-1][1],at[i][0],at[i][1],Math.max(wide[i-1],wide[i]))
  return out
}
// The strips of a tile's lines in cells: rails, trams and what the timetable's trams and trains drive off those
// (driven, server/geo.mjs). null where no track is. A generator, one line at a time (build-steps.js).
export function* laying({x,z,rails=[],trams=[],driven=null}){
  if(!rails.length&&!trams.length&&!driven)return null
  const x0=x-150-PAST,z0=z-150-PAST,cells=Array(SIDE*SIDE).fill(null),pieces=[]
  for(const [kind,lines] of [['rail',rails],['tram',trams],['rail',driven?.rails||[]],['tram',driven?.trams||[]]]){
    if(!lines.length)continue
    const all=joined(lines);yield
    for(const l of all){
      const s=strip(l,kind)
      for(let k=0;k<s.length;k+=5){
        const [a,b,u,v,r]=[s[k],s[k+1],s[k+2],s[k+3],s[k+4]],m=r+MOST
        const i0=Math.max(0,Math.floor((Math.min(a,u)-m-x0)/CELL)),i1=Math.min(SIDE-1,Math.floor((Math.max(a,u)+m-x0)/CELL))
        const j0=Math.max(0,Math.floor((Math.min(b,v)-m-z0)/CELL)),j1=Math.min(SIDE-1,Math.floor((Math.max(b,v)+m-z0)/CELL))
        if(i0>i1||j0>j1)continue
        const n=pieces.push({a,b,u,v,r,kind})-1
        for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)(cells[j*SIDE+i]??=[]).push(n)
      }
      yield
    }
  }
  return pieces.length?{x0,z0,cells,pieces}:null
}
// The piece whose strip x,z is deepest in or nearest to, less than `most` metres from its edge: {gap (metres from the edge,
// below 0 in the strip), piece, nx, nz (straight out from the track there)}; null: no track near. fits(piece): which count.
export function nearest(way,x,z,most=MOST,fits=null){
  if(!way)return null
  const i=Math.floor((x-way.x0)/CELL),j=Math.floor((z-way.z0)/CELL)
  if(i<0||j<0||i>=SIDE||j>=SIDE)return null
  const list=way.cells[j*SIDE+i]
  if(!list)return null
  let gap=most,best=null,X=0,Z=0
  for(let k=0;k<list.length;k++){
    const q=way.pieces[list[k]],dx=q.u-q.a,dz=q.v-q.b,f=Math.max(0,Math.min(1,((x-q.a)*dx+(z-q.b)*dz)/(dx*dx+dz*dz||1)))
    const ex=x-q.a-dx*f,ez=z-q.b-dz*f,d=Math.sqrt(ex*ex+ez*ez)-q.r
    if(d<gap&&(!fits||fits(q))){gap=d;best=q;X=ex;Z=ez}
  }
  if(!best)return null
  const n=Math.hypot(X,Z),l=Math.hypot(best.u-best.a,best.v-best.b)||1
  return {gap,piece:best,nx:n>.01?X/n:(best.v-best.b)/l,nz:n>.01?Z/n:-(best.u-best.a)/l}
}
