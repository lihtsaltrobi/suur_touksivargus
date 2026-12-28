// B2162: the big map's ground as square pictures (map-ground.js draws them, big-map.js lays them out). Pure.
// SIZE: a picture's side in the screen's own pixels. A picture is known by its level and its place: 'n/i/j' shows
// SIZE/scaleOf(n) metres a side.
export const SIZE=512
export const scaleOf=level=>2**level
// The level whose pictures are shown at a scale (screen pixels a metre): drawn at 0.6 to 1.2 times their size.
export const levelOf=scale=>Math.ceil(Math.log2(scale)-.25)
// CSS pixels a metre below which the map is the country's (its shapes and main roads), not the streets of /plan.
export const COUNTRY=.25
// Streets by width: paths, streets, wider ones, the big ones.
export const wayClass=width=>width<4?0:width<7?1:width<10?2:3
// The pictures that cover w × h screen pixels round x,z, the middle first.
export function wanted(x,z,scale,w,h,level=levelOf(scale)){
  const side=SIZE/scaleOf(level),out=[],[a,b,c,d]=[x-w/2/scale,x+w/2/scale,z-h/2/scale,z+h/2/scale].map(v=>Math.floor(v/side))
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)out.push({key:level+'/'+i+'/'+j,level,i,j,far:Math.hypot((i+.5)*side-x,(j+.5)*side-z)})
  return out.sort((p,q)=>p.far-q.far)
}
export const boxOf=({level,i,j})=>{const side=SIZE/scaleOf(level);return [i*side,j*side,side]}
// The squares of 2.1 km (/plan/i/j) that a box of metres touches; more: the walls of houses stand over the edge.
export function plansOf(x,z,side,more=20){
  const out=[],k=v=>7*Math.floor((v+1050)/2100)
  for(let i=k(x-more);i<=k(x+side+more);i+=7)for(let j=k(z-more);j<=k(z+side+more);j+=7)out.push([i,j])
  return out
}
// The outlines of the cells that are on, as rings [x,z,x,z…] through the middles of the cells' edges, so that a staircase of cells
// is a slanting line. on(c,r) for c,r in 0…n-1; cell: metres; x,z: the corner of the first.
export function outlines(on,n,cell,x,z){
  const next=new Map(),is=(c,r)=>c>=0&&r>=0&&c<n&&r<n&&on(c,r),add=(a,b,c,d)=>{const k=b*(n+1)+a,to=d*(n+1)+c,had=next.get(k);had===undefined?next.set(k,[to]):had.push(to)},out=[]
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(is(c,r)){if(!is(c,r-1))add(c,r,c+1,r);if(!is(c+1,r))add(c+1,r,c+1,r+1);if(!is(c,r+1))add(c+1,r+1,c,r+1);if(!is(c-1,r))add(c,r+1,c,r)}
  const at=k=>[k%(n+1),Math.floor(k/(n+1))]
  for(const [start,list] of next)while(list.length){
    const ring=[];let k=start
    for(;;){const l=next.get(k);if(!l?.length)break;const to=l.pop(),[a,b]=at(k),[c,d]=at(to);ring.push(x+(a+c)/2*cell,z+(b+d)/2*cell);k=to;if(k===start)break}
    // Straight runs need only their ends.
    const p=[];for(let i=0;i<ring.length;i+=2){const m=ring.length,[a,b,c,d,e,f]=[ring[(i-2+m)%m],ring[(i-1+m)%m],ring[i],ring[i+1],ring[(i+2)%m],ring[(i+3)%m]];if((c-a)*(f-d)!==(d-b)*(e-c))p.push(c,d)}
    if(p.length>5)out.push(p)
  }
  return out
}
// How far a house's roof stands up from its foot on the map, in metres.
export const lift=h=>Math.min(9,h*.3)
