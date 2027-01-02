// B2432: snow that drifts low over open roads when it blows (snow-drift.js, weather-paint.js driftMaterial). Every CELL of the ground has one wisp at a
// time: it lies along the wind and the blown snow runs through it. Where, when and how strong follows from the place and the shared clock alone, so
// everyone sees the same. Pure, no three.js.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
// SIDE cells of CELL metres round the eye, each in the slot of its place, so walking on changes only the ones at the edge.
export const CELL=8,SIDE=8,SLOTS=SIDE*SIDE,ROWS=8
// One wisp's seconds, its length and its width in metres.
export const LASTS=3.4,LONG=10,WIDE=1.5
// How much drifts, 0-1, by the wind's strength (wind-rules.js) and how hard it snows: some after a snowfall too, for what lies loose.
export const drifts=(wind,snow,winter=true)=>winter?smooth(.6,1.9,wind)*(.35+.65*smooth(.02,.5,snow)):0
// How fast it runs, metres a second.
export const pace=wind=>3.5+3.5*clamp(wind,0,2.2)
export function some(a,b,c){let t=Math.imul(a*73856093^b*19349663^c*83492791,0x5bd1e995);t^=t>>>15;t=Math.imul(t,0x2c1b3c6d);t^=t>>>12;t=Math.imul(t,0x297a2d39);return((t^t>>>15)>>>0)/4294967296}
// The cell a slot holds: the one nearest to the eye of those SIDE apart.
export const cellOf=(k,at)=>k+SIDE*Math.round((at/CELL-.5-k)/SIDE)
// The turn a cell is in at a moment: which one and when it began.
export function turnOf(i,j,seconds,out={}){
  const late=some(i,j,1)*LASTS,n=Math.floor((seconds+late)/LASTS)
  out.n=n;out.from=n*LASTS-late;return out
}
// Where a cell's wisp begins in that turn: {x, z, seed}; a quiet one (seed over the amount) is not there.
export function wisp(i,j,n,out={}){
  out.x=(i+.15+.7*some(i,j,n*4+2))*CELL;out.z=(j+.15+.7*some(i,j,n*4+3))*CELL;out.seed=some(i,j,n*4+4)
  return out
}
// How much of it one sees at share t of its time and a along it (weather-paint.js has the same).
export const band=(a,t)=>{const c=-.3+1.6*t;return smooth(-.34,-.02,a-c)*(1-smooth(0,.26,a-c))*smooth(0,.12,a)*(1-smooth(.8,1,a))}
