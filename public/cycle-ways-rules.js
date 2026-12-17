// B1447: how cycle paths and cycle lanes look. Pure shapes and measures for streets.js; where they run comes with the
// ways of a tile (server/cycle.mjs): way.bike [kind, red] on a path, way.cycle [right, left] on a street.
export const kinds={own:1,shared:2,split:3},lanes={none:0,plain:1,red:2,symbols:3}
export const red=0xa9473a,grey=0x666c7a,white=0xfff7df
// Metres: a lane with its line, and how far its outer edge is from the edge of the carriageway.
export const lane={width:1.4,line:.12,kerb:.34,every:55}
// The middle of the lane on one side (1 right, -1 left of the way's line), in metres right of the line.
export const laneAt=(width,side)=>side*(width/2-lane.kerb-lane.width/2)
export const lineAt=(width,side)=>side*(width/2-lane.kerb-lane.width-lane.line/2)
// Whether a street is wide enough for lanes beside its cars.
export const fits=(width,[right,left])=>width-(right===1||right===2?lane.width+lane.kerb:0)-(left===1||left===2?lane.width+lane.kerb:0)>=2.8
// How much of a street the painted lanes take on each side, as [right, left], for the cars to keep off.
export const taken=(width,cycle)=>cycle&&fits(width,cycle)?cycle.map(code=>code===1||code===2?lane.width+lane.kerb:0):[0,0]
// The lanes of a street as a car sees them that drives an edge of network() (traffic.js) from one end.
export const seen=(edge,from)=>{const c=edge.way?.cycle;return c&&(from[0]===edge.a[0]&&from[1]===edge.a[1]?c:[c[1],c[0]])}
// Where the symbols stand between two distances along a way: every 55 m, from 14 m on.
export function marks(from,to,every=lane.every,first=14){
  const out=[];for(let k=Math.max(0,Math.ceil((from-first)/every));first+k*every<to;k++)out.push(first+k*every)
  return out
}
// The painted bicycle, seen upright by whoever rides towards it: convex pieces of [metres ahead, metres right].
export function bicycle(){
  const out=[],bar=([x,y],[u,v],w=.07)=>{
    const dx=u-x,dy=v-y,l=Math.hypot(dx,dy),nx=-dy/l*w/2,ny=dx/l*w/2
    out.push([[x+nx,y+ny],[u+nx,v+ny],[u-nx,v-ny],[x-nx,y-ny]].map(([r,a])=>[a,r]))
  }
  const rear=[-.31,-.35],front=[.31,-.35],crank=[-.04,-.35],seat=[-.15,.3],head=[.2,.34]
  for(const [x,y] of [rear,front])for(let i=0;i<8;i++){
    const p=k=>{const a=k*Math.PI/4;return [x+.2*Math.cos(a),y+.42*Math.sin(a)]};bar(p(i),p(i+1),.06)
  }
  bar(rear,crank);bar(rear,seat);bar(crank,seat);bar(crank,head);bar(seat,head);bar(head,front);bar(head,[.15,.66]);bar([.13,.66],[.29,.66]);bar([-.25,.36],[-.06,.36],.09)
  return out
}
