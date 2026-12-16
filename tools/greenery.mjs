// Pure helpers for tools/fetch-greenery.mjs (B931): fill mapped green areas with trees.
const hash=(i,j,s)=>{const v=Math.sin(i*127.1+j*311.7+s*74.7)*43758.5453;return v-Math.floor(v)}
// Even-odd over the outline and its holes, so clearings and ponds inside a park stay open.
export function within(poly,x,z){
  let odd=false
  for(const ring of poly)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[u,v]=ring[j]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))odd=!odd
  }
  return odd
}
// A world-aligned grid, each point nudged up to a third of the spacing so it reads as
// grown, not planted. The same cell gets the same tree whichever tile asks for it.
export function fill(poly,spacing){
  const xs=poly[0].map(p=>p[0]),zs=poly[0].map(p=>p[1]),out=[]
  for(let i=Math.floor(Math.min(...xs)/spacing);i<=Math.ceil(Math.max(...xs)/spacing);i++)
    for(let j=Math.floor(Math.min(...zs)/spacing);j<=Math.ceil(Math.max(...zs)/spacing);j++){
      const x=(i+.5+(hash(i,j,1)-.5)*.66)*spacing,z=(j+.5+(hash(i,j,2)-.5)*.66)*spacing
      if(within(poly,x,z))out.push([x,z])
    }
  return out
}
// Points spaced along a tree row, ends included.
export function row(line,step=9){
  const out=[line[0]]
  for(let k=1;k<line.length;k++){
    const [x,z]=line[k-1],[u,v]=line[k],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/step))
    for(let s=1;s<=n;s++)out.push([x+(u-x)*s/n,z+(v-z)*s/n])
  }
  return out
}
