// B2175: lays the timetable's tram lines onto the mapped tracks. The city's own shapes (GTFS) run up to some metres beside
// the rails, cut their bends and take the wrong one of two tracks, and the tracks of OSM's route relations lack loops that
// the trams drive round. Pure: ways are OSM's railway=tram ways as {id, nodes, line: [[x, z] in metres, …], oneway, tags}.
const long=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const TOL=.12 // how far the drawn track may stay from the mapped one, metres
const dm=v=>Math.round(v*10)
// The tracks of the streets, loops and sidings, without the yards of the depots and pieces that hang on nothing.
export function streetTracks(ways){
  const own=ways.filter(w=>w.tags.railway==='tram'&&w.tags.service!=='yard'),seen=new Map()
  for(const w of own)for(const n of new Set(w.nodes))seen.set(n,(seen.get(n)||0)+1)
  return own.filter(w=>w.nodes.some(n=>seen.get(n)>1))
}
function simplify(l,tol=TOL){
  if(l.length<3)return l
  const a=l[0],b=l.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);let worst=0,at=0
  for(let i=1;i<l.length-1;i++){const d=len>.01?Math.abs((l[i][0]-a[0])*dz-(l[i][1]-a[1])*dx)/len:long(l[i],a);if(d>worst){worst=d;at=i}}
  return worst<tol?[a,b]:[...simplify(l.slice(0,at+1),tol).slice(0,-1),...simplify(l.slice(at),tol)]
}
// In tenths of a metre, each point from the last, as the game's unpack() reads it.
export function packTenths(line){
  const out=[];let x=0,z=0
  for(const [u,v] of line){const X=dm(u),Z=dm(v);if(out.length&&X===x&&Z===z)continue;out.push((X-x)/10,(Z-z)/10);x=X;z=Z}
  return out
}
// {tracks: the ways' lines, edges: the pieces between switches}. A node that two ways share stays a point of both.
export function network(ways){
  const seen=new Map(),tracks=[],edges=[]
  for(const w of ways)for(const n of new Set(w.nodes))seen.set(n,(seen.get(n)||0)+1)
  for(const w of ways){
    const line=w.line.map(p=>p.map(v=>dm(v)/10)),out=[line[0]];let from=0
    for(let i=1;i<line.length;i++){
      if(i<line.length-1&&seen.get(w.nodes[i])<2)continue
      const pts=simplify(w.line.slice(from,i+1)).map(p=>p.map(v=>dm(v)/10)).filter((p,k,l)=>!k||long(p,l[k-1])>0)
      if(pts.length>1){
        out.push(...pts.slice(1))
        edges.push(edge(w.nodes[from],w.nodes[i],pts,w));if(!w.oneway)edges.push(edge(w.nodes[i],w.nodes[from],[...pts].reverse(),w))
      }
      from=i
    }
    tracks.push(out)
  }
  const starts=new Map();for(const e of edges){if(!starts.has(e.a))starts.set(e.a,[]);starts.get(e.a).push(e)}
  // On at a switch: no tram turns back on the spot.
  for(const e of edges){const p=e.pts.at(-1),q=e.pts.at(-2);e.next=(starts.get(e.b)||[]).filter(f=>{const o=f.pts[1],u=[p[0]-q[0],p[1]-q[1]],v=[o[0]-p[0],o[1]-p[1]];return u[0]*v[0]+u[1]*v[1]>.5*Math.hypot(...u)*Math.hypot(...v)})}
  return {tracks,edges}
}
function edge(a,b,pts,w){const at=[0];for(let i=1;i<pts.length;i++)at.push(at[i-1]+long(pts[i-1],pts[i]));return {a,b,pts,at,len:at.at(-1),way:w.id}}
// The point of a line nearest to p: {d, s: metres along, dir}.
function foot(pts,at,p,lo=0,hi=Infinity){
  let best={d:Infinity}
  for(let i=1;i<pts.length;i++){
    if(at[i]<lo||at[i-1]>hi)continue
    const [a,b]=pts[i-1],l=at[i]-at[i-1],dx=(pts[i][0]-a)/l,dz=(pts[i][1]-b)/l,t=Math.max(Math.max(0,lo-at[i-1]),Math.min(Math.min(l,hi-at[i-1]),(p[0]-a)*dx+(p[1]-b)*dz)),d=Math.hypot(p[0]-a-dx*t,p[1]-b-dz*t)
    if(d<best.d)best={d,s:at[i-1]+t,dir:[dx,dz]}
  }
  return best
}
const measure=line=>{const at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+long(line[i-1],line[i]));return at}
const place=(line,at,d)=>{d=Math.max(0,Math.min(at.at(-1),d));let i=1;while(i<at.length-1&&at[i]<d)i++;const l=at[i]-at[i-1]||1,f=(d-at[i-1])/l,p=line[i-1],q=line[i];return {p:[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f],dir:[(q[0]-p[0])/l,(q[1]-p[1])/l]}}
const STEP=8,REACH=25
// The way over the edges that fits the line best (the most likely one, point by point): {line, stops, off: the furthest it moved},
// with the stops (metres along the line) at the same places. Throws where no track leads on.
export function lay(line,stops,edges){
  const at=measure(line),total=at.at(-1),n=Math.ceil(total/STEP),marks=[]
  for(let k=0;k<=n;k++){
    const d=Math.min(total,k*total/n),{p}=place(line,at,d),a=place(line,at,d-6).p,b=place(line,at,d+6).p,h=long(a,b)||1,dir=[(b[0]-a[0])/h,(b[1]-a[1])/h],on=[]
    for(const e of edges){
      const q=foot(e.pts,e.at,p);if(q.d>REACH)continue
      const cos=q.dir[0]*dir[0]+q.dir[1]*dir[1]
      on.push({e,s:q.s,cost:(q.d/3)**2+(cos>.9?0:(1-cos)*6)})
    }
    marks.push({d,on})
  }
  let last=marks[0].on.map(c=>({...c,sum:c.cost,from:null}))
  for(let k=1;k<marks.length;k++){
    const step=marks[k].d-marks[k-1].d,most=step+45,now=marks[k].on.map(c=>({...c,sum:Infinity,from:null}))
    const by=new Map();for(const c of now){if(!by.has(c.e))by.set(c.e,[]);by.get(c.e).push(c)}
    for(const o of last){
      if(!Number.isFinite(o.sum))continue
      const walk=(e,run,path)=>{ // run: metres from o to the start of e
        for(const c of by.get(e)||[]){const go=run+c.s;if(go<-.01||go>most)continue;const sum=o.sum+c.cost+Math.abs(go-step)/2;if(sum<c.sum){c.sum=sum;c.from=o;c.path=path}}
        if(run+e.len<most)for(const f of e.next)if(path.length<12)walk(f,run+e.len,[...path,f])
      }
      walk(o.e,-o.s,[])
    }
    if(!now.some(c=>Number.isFinite(c.sum)))throw Error('no track leads on at '+marks[k].d.toFixed(0)+' m, '+place(line,at,marks[k].d).p.map(Math.round))
    last=now
  }
  const chain=[];for(let c=last.reduce((a,b)=>b.sum<a.sum?b:a);c;c=c.from)chain.unshift(c)
  // Its edges one after another, from where it starts to where it ends.
  const parts=[{e:chain[0].e,from:chain[0].s}];for(const c of chain.slice(1))for(const e of c.path)parts.push({e,from:0})
  const out=[],put=p=>{const q=out.at(-1);if(!q||long(p,q)>.05)out.push(p)}
  parts.forEach(({e,from},i)=>{
    const to=i===parts.length-1?chain.at(-1).s:e.len
    put(place(e.pts,e.at,from).p);e.pts.forEach((p,j)=>{if(e.at[j]>from&&e.at[j]<to)put(p)});put(place(e.pts,e.at,to).p)
  })
  // Where each mark came to lie on it.
  let run=-chain[0].s
  const trail=chain.map((c,k)=>{if(k){let e=chain[k-1].e;for(const f of c.path){run+=e.len;e=f}}return run+c.s})
  const laid=out.map(p=>p.map(v=>dm(v)/10)),along=measure(laid);let off=0
  for(const m of marks)off=Math.max(off,foot(laid,along,place(line,at,m.d).p).d)
  let before=0
  const moved=stops.map(d=>{
    const f=d/total*n,i=Math.min(n-1,Math.floor(f)),s=trail[i]+(trail[i+1]-trail[i])*(f-i),q=foot(laid,along,place(line,at,d).p,Math.max(before,s-20),s+20)
    return before=Math.round(Math.min(along.at(-1),q.s)*10)/10
  })
  return {line:laid,stops:moved,off,ways:[...new Set(parts.map(p=>p.e.way))]}
}
