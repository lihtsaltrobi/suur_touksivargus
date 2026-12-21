// The sums behind dev/frame-cpu.mjs, over the profiles Chrome's DevTools protocol gives.
export const file=url=>url.replace(/^https?:\/\/[^/]+\//,'').replace(/\?.*/,'')
export const place=c=>`${c.functionName||'(anon)'} ${file(c.url)}:${c.lineNumber+1}`

// Bytes by function from a sampling heap profile's tree. A builtin has no url: its bytes go to the nearest function
// above it that has one, "next < tick road-art.js:290".
export function byCaller(head){
  const sums=new Map()
  const walk=(node,owner)=>{
    const c=node.callFrame,own=c.url?place(c):owner
    const key=c.url?own:owner?`${c.functionName||'(anon)'} < ${owner}`:place(c)
    if(node.selfSize)sums.set(key,(sums.get(key)||0)+node.selfSize)
    for(const child of node.children)walk(child,own)
  }
  walk(head,'');return sums
}

// Ms of each function with everything it called, on average over the frames longer than `limit` ms. The page's clock
// (ms) is tied to the profile's (µs) by __clockMark, which was entered at `mark` on the page. `frames` are [start,ms,end].
export function slowFrames(cpu,mark,frames,limit,keep=8){
  const nodes=new Map(cpu.nodes.map(n=>[n.id,n])),up=new Map()
  for(const n of cpu.nodes)for(const c of n.children||[])up.set(c,n.id)
  const paths=new Map(),path=id=>{
    let p=paths.get(id);if(p)return p
    p=new Set();for(let i=id;i!==undefined;i=up.get(i)){const c=nodes.get(i).callFrame;if(c.url||c.functionName==='(garbage collector)')p.add(place(c))}
    paths.set(id,p);return p
  }
  let t=cpu.startTime,zero=null;const times=cpu.timeDeltas.map((d,i)=>{t+=d;if(zero===null&&nodes.get(cpu.samples[i]).callFrame.functionName.endsWith('__clockMark'))zero=t;return t})
  const late=frames.filter(f=>f[1]>limit).sort((a,b)=>a[0]-b[0]),slow=new Map(),each=late.map(()=>new Map())
  if(zero===null||!late.length)return {count:late.length,slow,worst:[]}
  let k=0
  for(let i=0;i<times.length-1;i++){
    const at=mark+(times[i]-zero)/1000;while(k<late.length&&late[k][2]<at)k++
    if(k===late.length)break
    if(at<late[k][0])continue
    const ms=cpu.timeDeltas[i+1]/1000
    for(const p of path(cpu.samples[i])){slow.set(p,(slow.get(p)||0)+ms/late.length);each[k].set(p,(each[k].get(p)||0)+ms)}
  }
  const worst=late.map((f,i)=>({ms:f[1],top:[...each[i]].sort((a,b)=>b[1]-a[1]).slice(0,12)})).sort((a,b)=>b.ms-a.ms).slice(0,keep)
  return {count:late.length,slow,worst}
}
