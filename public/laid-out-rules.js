// B1967: which of the things lying about one means, and when E takes it (laid-out.js). Pure, for the tests.
export const settings={
  hold:.08, // m the one meant already is favoured by, so that the choice does not flicker between two
  near:.25, // how much the way from the player counts beside the way from the line of sight
  arm:3500, // ms within which the second E pays
  tap:4000, // ms a tapped thing stays meant although one looks at another
  fresh:350 // ms before a thing that costs may be paid after it was first meant
}
// The thing meant: the one nearest to the line from the player the way the camera looks, so that a step along the counter
// counts as well as a turn; of two alike the nearer. list: {id,x,z}; eye: the player {x,z} and the level direction {fx,fz}
// of length 1; was: the id meant until now.
export function meant(list,eye,was=null){
  let best=null,least=Infinity
  for(const o of list){
    const dx=o.x-eye.x,dz=o.z-eye.z,ahead=dx*eye.fx+dz*eye.fz
    const aside=ahead>0?Math.abs(dx*eye.fz-dz*eye.fx):Math.hypot(dx,dz)
    const s=aside+settings.near*Math.hypot(dx,dz)-(o.id===was?settings.hold:0)
    if(s<least){least=s;best=o.id}
  }
  return best
}
// What E does on a thing: 'none' (it cannot be had), 'arm' (it costs: say so first) or 'take'.
// state: {id,at: since when it is meant, armed: when E was pressed on it, or 0}.
export function press(o,state,now){
  if(!o||o.off)return 'none'
  if(!o.costs)return 'take'
  if(state.armed&&state.id===o.id&&now-state.armed<settings.arm&&now-state.armed>=settings.fresh)return 'take'
  return 'arm'
}
// Which labels have room on the screen: the one meant first, then from it outwards; the rest show as dots.
// boxes: {id,x,w}, x: the middle; first may be left out of them. Returns the ids that keep their words.
export function roomy(boxes,first,gap=6){
  const kept=[],by=boxes.find(b=>b.id===first)||boxes[boxes.length>>1]
  const order=[...boxes].sort((a,b)=>a.id===first?-1:b.id===first?1:Math.abs(a.x-(by?.x??0))-Math.abs(b.x-(by?.x??0)))
  for(const b of order)if(kept.every(k=>Math.abs(k.x-b.x)>=(k.w+b.w)/2+gap))kept.push(b)
  return new Set(kept.map(b=>b.id))
}
// B1972: the same in rows one over the other, so that a counter full of goods keeps its names: Map id -> row, 0 the lowest.
// Whoever has no room in any row shows as a dot. Neighbours prefer different rows by their place, so that a name stays in
// its row while one walks along.
// B1983: first may be the x of the one meant as well: its neighbours get their names before the rest.
export function rowsOf(boxes,first,rows=3,gap=6){
  const line=[...boxes].sort((a,b)=>a.x-b.x),by=typeof first==='number'?{x:first}:boxes.find(b=>b.id===first)||line[line.length>>1],out=new Map(),kept=[]
  const free=(b,r)=>kept.every(k=>k.r!==r||Math.abs(k.b.x-b.x)>=(k.b.w+b.w)/2+gap)
  // All in one row when that is enough.
  if(line.every((b,i)=>!i||b.x-line[i-1].x>=(b.w+line[i-1].w)/2+gap)){for(const b of line)out.set(b.id,0);return out}
  for(const b of [...line].sort((a,b)=>Math.abs(a.x-by.x)-Math.abs(b.x-by.x))){
    const want=line.indexOf(b)%rows
    for(let i=0;i<rows;i++){const r=(want+i)%rows;if(free(b,r)){kept.push({b,r});out.set(b.id,r);break}}
  }
  return out
}
// B1983: the thing a finger is put on: points [{id,x,y}] on the screen; the nearest within far, sideways counting full and
// up and down half, as a thing is taller than it is wide apart (and the seller, who may be talked to, stands above the goods).
export function under(points,x,y,far=Infinity){
  let best=null,least=far
  for(const q of points){const d=Math.hypot(q.x-x,(q.y-y)/2);if(d<least){least=d;best=q.id}}
  return best
}
export const slides=8 // px a finger moves before it slides and is no tap
// Where n things stand on a length from a to b: evenly, no wider apart than most.
export function spread(n,a,b,most=.6){
  const step=Math.min(most,n>1?(b-a)/(n-1):0),from=(a+b)/2-step*(n-1)/2
  return Array.from({length:n},(_,i)=>from+i*step)
}
