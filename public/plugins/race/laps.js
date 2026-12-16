// The Ringrada track and its lap rules, kept free of the scene so they can be
// tested. The centre line is a stadium: two straights at x = ±R between
// z = ±L, joined by half circles of radius R about (0, ±L).

export const R=30,L=40,width=12,lapsToWin=3
// Checkpoint gates around the centre line, in driving order. The first one is
// the start and finish line on the right-hand straight.
export const gates=[[R,0],[0,L+R],[-R,0],[0,-(L+R)]]
export const reach=width/2+3

// Where a car starts: staggered pairs down the right-hand straight, facing +z.
export function grid(index){
  return {x:R+(index%2?2.2:-2.2),z:-8-Math.floor(index/2)*6,a:Math.PI}
}

// One car's progress after a frame: the next gate it must pass and the laps
// done. A gate counts when the car comes within reach of it, in order only.
export function progress(state,car){
  const [gx,gz]=gates[state.next]
  if(Math.hypot(car.x-gx,car.z-gz)>reach)return state
  const next=(state.next+1)%gates.length
  return {next,lap:state.lap+(next===0?1:0),crossed:state.next}
}

// Points along the centre line at the given spacing, for drawing the track.
export function centreLine(spacing=4){
  const points=[]
  for(let z=-L;z<=L;z+=spacing)points.push([R,z])
  for(let i=1;i<Math.PI*R/spacing;i++){const q=Math.PI*i/(Math.PI*R/spacing);points.push([R*Math.cos(q),L+R*Math.sin(q)])}
  for(let z=L;z>=-L;z-=spacing)points.push([-R,z])
  for(let i=1;i<Math.PI*R/spacing;i++){const q=Math.PI+Math.PI*i/(Math.PI*R/spacing);points.push([R*Math.cos(q),-L+R*Math.sin(q)])}
  return points
}
