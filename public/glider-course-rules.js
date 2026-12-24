// B1944: the points flight from Patkuli: six gates down to a mark on the meadow in Toompark, two of them with a second
// ring off the easy way, rising air on the line and a gust over the pond. Pure numbers and steps for the page
// (glider-course.js), the server that judges the flight (server/glider-course.mjs) and the tests.

export const GAME='tiibvari'
// Where the pilot is put into the air, the wing full: over the slope below the platform, heading for the first ring.
export const start={x:366,y:34.5,z:-21,a:1.09,speed:8.5,vy:-1}
// Where a flight may be asked for: by the rental box, or where the last one ended, for a while; the rent holds that long.
export const box={x:377,z:-6.5,reach:6},again={reach:80,ms:90000}
// The mark: the open meadow in the bend of Šnelli tiik, the nearest tree 14 m from its middle. y: the ground there.
export const mark={x:203.5,z:-11,y:3,r:12,high:2.5}
// The gates in the order they are flown: [x, y, z] of a ring's middle; the second ring of a gate counts for the gate too
// and is worth more.
const easy=4.6,hard=3.4
export const worth={easy:50,hard:120,clean:50,mark:200,soft:100,out:50,water:100}
export const gates=[
  [[341,31,-34]],
  [[315,27,-45],[327,27,-58]],
  [[290,23.2,-56]],
  [[264,21,-52],[273,22.5,-66]],
  [[239,15.5,-57]],
  [[212,9.8,-52]]
].map((ways,i,all)=>{
  const mid=k=>k<0?[start.x,0,start.z]:k>=all.length?[mark.x,0,mark.z]:all[k][0]
  // A ring stands across the way from the gate before to the gate after it.
  const turn=([x,,z],k)=>{
    const a=mid(i-1),b=mid(i+1),u=[x-a[0],z-a[2]],v=[b[0]-x,b[2]-z],l=Math.hypot(...u),m=Math.hypot(...v)
    const nx=u[0]/l+v[0]/m,nz=u[1]/l+v[1]/m,n=Math.hypot(nx,nz)
    return {nx:nx/n,nz:nz/n,k}
  }
  return ways.map((w,k)=>({...turn(w,k),x:w[0],y:w[1],z:w[2],r:k?hard:easy,points:k?worth.hard:worth.easy,hard:!!k}))
})
export const most=gates.reduce((n,g)=>n+Math.max(...g.map(q=>q.points)),0)+worth.clean+worth.mark+worth.soft

// ---- The air of the way: a column that rises and a gust that blows across. Metres a second.
export const column={x:276,z:-61,r:11,up:3.2,top:38}
export const gust={x0:244,x1:258,z0:-80,z1:-34,top:34,x:0,z:-4}
export function airAt(x,y,z){
  const o={x:0,y:0,z:0},d=Math.hypot(x-column.x,z-column.z)
  // Strongest in the middle, and gone at the rim and the top.
  if(d<column.r&&y<column.top)o.y=column.up*Math.min(1,2*(1-d/column.r))*Math.min(1,(column.top-y)/4)
  if(x>gust.x0&&x<gust.x1&&z>gust.z0&&z<gust.z1&&y<gust.top)o.z=gust.z*Math.min(1,Math.min(x-gust.x0,gust.x1-x)/2)
  return o
}
// The day's wind in a points flight: never more than this, so that a storm does not decide the table.
export const calm=1
export function lee(w,most=calm){const l=Math.hypot(w.x,w.z);return l>most?{x:w.x*most/l,z:w.z*most/l}:w}

// ---- The way through the gates. A run: next is the gate ahead, got[i] the points of gate i (0 missed).
export const fresh=()=>({next:0,got:[]})
const body=1 // the pilot's middle over his feet
const along=(q,p)=>(p.x-q.x)*q.nx+(p.z-q.z)*q.nz
// Whether the way a→b goes through the ring q, the right way round. slack: metres allowed beyond the rim.
export function through(q,a,b,slack=.4){
  const u=along(q,a),v=along(q,b)
  if(u>0||v<=0)return false
  const f=u/(u-v),x=a.x+(b.x-a.x)*f-q.x,y=a.y+(b.y-a.y)*f+body-q.y,z=a.z+(b.z-a.z)*f-q.z
  return Math.hypot(x,y,z)<=q.r+slack
}
export const passed=5 // metres behind a gate when it counts as missed
// One step of the flight from a to b. Changes run; returns [{gate, way, points}], points 0 for a missed gate.
export function advance(run,a,b,slack){
  const out=[]
  while(run.next<gates.length){
    const ways=gates[run.next],k=ways.findIndex(q=>through(q,a,b,slack))
    if(k<0&&!ways.every(q=>along(q,b)>passed))break
    const points=k<0?0:ways[k].points
    out.push({gate:run.next,way:k,points});run.got.push(points);run.next++
  }
  return out
}

// ---- The landing. down: metres a second down at the ground, speed: along it.
export const soft={best:.5,hard:2,speed:11.5}
export const softness=(down,speed=0)=>speed>soft.speed?0:Math.max(0,Math.min(1,(soft.hard-down)/(soft.hard-soft.best)))
export const feel=(down,speed)=>{const s=softness(down,speed);return s>=.8?'pehme':s>=.3?'tavaline':s>0?'järsk':'kõva'}
export const offMark=at=>Math.hypot(at.x-mark.x,at.z-mark.z)
// The whole result of a flight. at: where it ended {x,y,z}; water: in the pond.
export function result(run,{at,down=0,speed=0,water=false}){
  const got=Array.from(gates,(_,i)=>run.got[i]||0),d=offMark(at),on=!water&&d<=mark.r&&Math.abs(at.y-mark.y)<=mark.high
  const r={rings:got.filter(Boolean).length,ringPoints:got.reduce((a,b)=>a+b,0),clean:got.every(Boolean)?worth.clean:0,
    d:Math.round(d*10)/10,kind:water?'water':on?'mark':'out',near:on?Math.round(worth.mark*(1-d/mark.r)):0,
    soft:on?Math.round(worth.soft*softness(down,speed)):0,feel:feel(down,speed),cost:water?worth.water:on?0:worth.out}
  r.score=Math.max(0,r.ringPoints+r.clean+r.near+r.soft-r.cost)
  return r
}
// The small pay for a flight, whole euros; the caps of 'glider' (earn-rules.js) hold over it.
export const payFor=score=>Math.floor(score/100)

// ---- What a wing can do, for the server: a flight beyond it does not count. along: the fastest over the ground with the
// wind and the gust; climb: the most it may win of height outside and inside the column; spare: for lag.
export const can={along:18,spare:12,rise:2.5,lift:16,least:9000,longest:120000}
