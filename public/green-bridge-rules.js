// B2284: the numbers of a green bridge (green-bridge.js), pure: where its tunnels open and how high, and what grows on it.
const datum=14.8
export const CELL=3,RAISED=.35 // metres a side of a piece of the earth; an edge lower than this over the ground has no wall
const SIDE=6,WALL=.7,HIGH=5.6,SPRING=1.5,COVER=.9
// Its own frame: s metres along the deck's line (over the road), u along the road, 0 in the middle.
export function frame(g){
  const a=g.line[0],b=g.line.at(-1),l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,ux=-dz,uz=dx
  return {dx,dz,ux,uz,half:g.width/2,length:l,at:(s,u)=>[a[0]+dx*s+ux*u,a[1]+dz*s+uz*u]}
}
// One opening a carriageway, {a, b (metres along the line), road, crown, spring}: its lane and a shoulder on both sides, to a wall
// halfway to the next one. The crown is as high as a lorry needs, with the earth's `COVER` over it.
export function openings(g){
  const {lanes,road}=g.green,y=s=>{let i=1;while(i<g.line.length-1&&g.line[i][3]<s)i++;const p=g.line[i-1],q=g.line[i];return p[2]+(q[2]-p[2])*Math.min(1,Math.max(0,(s-p[3])/((q[3]-p[3])||1)))}
  return lanes.map((s,k)=>{
    const a=Math.max(s-SIDE,k?(lanes[k-1]+s+WALL)/2:-Infinity),b=Math.min(s+SIDE,k<lanes.length-1?(lanes[k+1]+s-WALL)/2:Infinity)
    const crown=Math.min(road-datum+HIGH,...[a,(a+b)/2,b].map(v=>y(v)-COVER))
    return {a,b,road:road-datum,crown,spring:crown-SPRING}
  })
}
// The height of an opening's vault s metres along the line.
export const vault=(o,s)=>{const e=Math.min(1,Math.abs(2*(s-o.a)/(o.b-o.a)-1));return o.spring+(o.crown-o.spring)*Math.sqrt(1-e*e*.96)}
const unit=(a,b)=>{let h=Math.imul(a|0,0x27d4eb2d)^Math.imul(b|0,0x165667b1);h=Math.imul(h^h>>>15,0x85ebca6b);h^=h>>>13;return (h>>>0)/4294967296}
// What grows on it: [s, u, kind, size], bushes and a young tree here and there, in clumps, none by the edges.
export function bushes(g){
  const out=[],{half,length}=frame(g),seed=Math.round(g.line[0][0])
  for(let i=0;i*4<length-8;i++)for(let k=0;k*4<2*half-5;k++){
    const r=n=>unit(seed+i*7+n*131,k*13+n),clump=unit(seed+(i>>2),(k>>2)+77)
    if(r(1)>.2+.5*clump)continue
    const young=r(5)<.12;out.push([4+i*4+r(2)*3,-half+2.5+k*4+r(3)*3*(k*4+3<2*half-5?1:0),young?(r(6)<.5?'birch':'pine'):'bush',young?.28+.2*r(4):.5+.55*r(4)])
  }
  return out
}
