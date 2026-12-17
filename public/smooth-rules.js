// B1037: round the sharp corners of a street's centre line, so its carriageway, kerbs and
// edge lines curve instead of jutting out at every map node. Nodes shared with another way
// (junctions) and the ends of each way stay exactly where they are, so the street network
// keeps its joins and traffic still meets at the same points.
const MIN_TURN=6*Math.PI/180 // turns smaller than this are left alone
const MAX_TURN=110*Math.PI/180 // a hairpin or a real corner is left alone too
const STEP=10*Math.PI/180 // one inserted point per 10° of turn
const keyOf=([x,z])=>x.toFixed(1)+','+z.toFixed(1)
export function shared(ways){
  const seen=new Map()
  for(const {line} of ways)for(let k=0;k<line.length;k++){
    const key=keyOf(line[k]),end=k===0||k===line.length-1
    seen.set(key,(seen.get(key)||0)+(end?2:1))
  }
  return new Set([...seen].filter(([,n])=>n>1).map(([key])=>key))
}
// The rounded copy of one line; `fixed` holds the node keys that must not move.
export function rounded(line,width=6,fixed=new Set()){
  if(line.length<3)return line
  const out=[line[0]]
  for(let k=1;k<line.length-1;k++){
    const p=line[k],a=line[k-1],b=line[k+1]
    const l1=Math.hypot(p[0]-a[0],p[1]-a[1]),l2=Math.hypot(b[0]-p[0],b[1]-p[1])
    if(fixed.has(keyOf(p))||l1<.5||l2<.5){out.push(p);continue}
    const d1=[(p[0]-a[0])/l1,(p[1]-a[1])/l1],d2=[(b[0]-p[0])/l2,(b[1]-p[1])/l2]
    const turn=Math.acos(Math.max(-1,Math.min(1,d1[0]*d2[0]+d1[1]*d2[1])))
    if(turn<MIN_TURN||turn>MAX_TURN){out.push(p);continue}
    // A radius that grows with the street's width, cut short so neighbouring curves never overlap.
    const radius=Math.max(4,width*1.5),cut=Math.min(radius*Math.tan(turn/2),l1*.45,l2*.45)
    const s=[p[0]-d1[0]*cut,p[1]-d1[1]*cut],e=[p[0]+d2[0]*cut,p[1]+d2[1]*cut]
    const n=Math.max(2,Math.ceil(turn/STEP))
    for(let i=0;i<=n;i++){
      const t=i/n,u=1-t
      out.push([u*u*s[0]+2*u*t*p[0]+t*t*e[0],u*u*s[1]+2*u*t*p[1]+t*t*e[1]])
    }
  }
  out.push(line.at(-1))
  return out
}
export function smoothWays(ways){
  if(!Array.isArray(ways))return ways
  const fixed=shared(ways)
  return ways.map(w=>Array.isArray(w?.line)?{...w,line:rounded(w.line,w.width,fixed)}:w)
}
