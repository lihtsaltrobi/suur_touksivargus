// B2139: the lines trams and trains drive in the timetable, against the mapped tracks (geo.mjs drivenAt). Many lines share a
// street: each stretch once.
const LEAD=14 // metres of a shared stretch before and after a new one, for the swing of a car's end (public/track-way-rules.js)
const long=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
export function newRuns(lines){
  const seen=new Set(),out=[]
  for(const line of lines){
    const fresh=[]
    for(let i=1;i<line.length;i++){
      const a=line[i-1].join(),b=line[i].join(),k=a<b?a+'|'+b:b+'|'+a
      fresh.push(!seen.has(k));seen.add(k)
    }
    for(let i=0;i<fresh.length;i++){
      if(!fresh[i])continue
      let from=i,to=i;while(fresh[to+1])to++
      const next=to
      for(let d=0;from>0&&d<LEAD;from--)d+=long(line[from],line[from-1])
      for(let d=0;to<fresh.length-1&&d<LEAD;to++)d+=long(line[to+1],line[to+2])
      out.push(line.slice(from,to+2));i=next
    }
  }
  return out
}
// Those of the lines that lie further than `near` metres from every track somewhere.
export function offTracks(lines,tracks,near=.35){
  const by=(x,z)=>tracks.some(l=>{
    for(let i=1;i<l.length;i++){
      const [a,b]=l[i-1],dx=l[i][0]-a,dz=l[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
      if((x-a-dx*f)**2+(z-b-dz*f)**2<near*near)return true
    }
    return false
  })
  return lines.filter(l=>{
    for(let i=1;i<l.length;i++){
      const [a,b]=l[i-1],[u,v]=l[i],n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/5))
      for(let k=0;k<=n;k++)if(!by(a+(u-a)*k/n,b+(v-b)*k/n))return true
    }
    return false
  })
}
