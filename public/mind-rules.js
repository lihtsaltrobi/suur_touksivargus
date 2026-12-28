// B2012: what the characters of the missions have in common, companions (server/minds.mjs) and opponents (mission-foes.js).
// Pure. A body: {x,z,a, st: what it does (states), px,pz: where it was half a round ago}. env, from the engine
// (server/mission.mjs): {now, dt, ground: server/mind-ground.mjs or null, say(id, text)}.
// The pages hear rows [id, state, x, z, a, px, pz, more?] four times a second and draw them BEHIND ms late, by the server's
// clock, so everybody sees them in the same place (mission-cast.js).
import {headingOf,headingTo} from './facing.js'
import {gap} from './crew-job-common.js'
export const BEHIND=450 // ms: a round, the way of the message and some to spare
export const FIRST=101  // the number of the first companion: players are 1 to 6, opponents 0 and up
export const HALVES=2   // steps in one round
export const states=['stand','walk','run','swing','back','aim','down','look','search','chase','lift','carry','work','seat','bus','air','gone']
export const stateNo=name=>states.indexOf(name)
export const free={free:()=>true,clear:()=>true,ready:()=>true,open:(x,z)=>({x,z}),way:(a,b)=>[[b.x,b.z]],drive:(a,b)=>[[a.x,a.z],[b.x,b.z]]}
export const turned=a=>Math.atan2(Math.sin(a),Math.cos(a))
const r2=n=>Math.round(n*100)/100
export const row=(id,f,more)=>{const l=[id,stateNo(f.st),r2(f.x),r2(f.z),r2(f.a||0),r2(f.px??f.x),r2(f.pz??f.z)];if(more!==undefined)l.push(more);return l}

// One step of f towards `to`, round the houses; near: how close will do. The metres that are left as the crow flies.
// Never into something shut: without a way it stands where it is and asks again a little later.
export function go(f,to,speed,dt,env,near=.1){
  const g=env.ground||free,left=gap(f,to)
  if(left<=near){f.way=null;return left}
  if(g.clear(f.x,f.z,to.x,to.z))f.way=[[to.x,to.z]]
  else if(!f.way||(f.plan||0)<=env.now&&(!f.goal||gap(f.goal,to)>1.5||!f.way.length)){
    const w=g.way(f,to)
    if(w){f.way=w;f.goal={x:to.x,z:to.z};f.plan=env.now+900}
    else if(!f.way?.length){f.lost??=env.now;return left}
  }
  f.lost=null
  let go=Math.min(speed*dt,Math.max(0,left-near))
  const x=f.x,z=f.z
  while(go>1e-6&&f.way.length){
    const [u,v]=f.way[0],l=Math.hypot(u-f.x,v-f.z)
    if(l>go){f.x+=(u-f.x)/l*go;f.z+=(v-f.z)/l*go;break}
    f.x=u;f.z=v;go-=l;f.way.shift()
  }
  if(Math.hypot(f.x-x,f.z-z)>.01)f.a=headingOf(f.x-x,f.z-z)
  return gap(f,to)
}
// Bodies do not stand in one another: each gives way a little, never into something shut.
export function apart(list,least,env){
  const g=env.ground||free
  for(let i=0;i<list.length;i++)for(let k=i+1;k<list.length;k++){
    const a=list[i],b=list[k],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
    if(d>=least)continue
    const u=d>.01?dx/d:Math.cos(i*2.4+k),v=d>.01?dz/d:Math.sin(i*2.4+k),by=(least-d)*.35
    if(g.free(a.x-u*by,a.z-v*by)){a.x-=u*by;a.z-=v*by}
    if(g.free(b.x+u*by,b.z+v*by)){b.x+=u*by;b.z+=v*by}
  }
}
// Whether one at f, facing f.a, sees q: within range, within half (radians to either side; all round when next to them) and
// nothing in between.
export function sees(f,q,range,half,g=free){
  const d=gap(f,q)
  if(d>range||d>1.8&&Math.abs(turned(headingTo(f,q)-f.a))>half)return false
  return g.clear(f.x,f.z,q.x,q.z)
}
// Whether nobody of `eyes` ({x,z,a,room}) can be looking at the place: behind them or far away.
export const unseen=(o,eyes,far=90)=>eyes.every(q=>q.room!==(o.room||'city')||gap(q,o)>far||gap(q,o)>3.5&&Math.abs(turned(headingTo(q,o)-(q.a||0)))>1.25)
