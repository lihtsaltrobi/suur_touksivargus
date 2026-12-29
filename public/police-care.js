// B2238: the chasing police car of this page and the people on the road before it (police-care-rules.js). The page that drives the car
// decides, the others get its place as before; whoever it runs over is told to everybody like any other blow (server/msg/hits.mjs).
import {G,p,w,net,town,testApi} from './game.js'
import {inside} from './shapes.js'
import {layBy,ahead as onWay} from './transit-halt-rules.js'
import {danger,manners,paceBy,careless,aside,seen,SIGHT,WIDE,STAND} from './police-care-rules.js'
import {bystanders} from './bystanders.js'
import {companions} from './mission-cast.js'
import * as sound from './sound.js'

export const care={met:0,braked:0,round:0,hits:0,roll:Math.random}
let hitAt=-Infinity
const at={ahead:0,right:0,on:Infinity,wild:false},beside=[]
export const chaser=()=>({v:0,off:0,to:0,stood:0,look:0,gap:Infinity,met:new Map()})
// The step (m) of car q facing a, half as long, that would go `metres` towards `to` in dt s; s: its own state (chaser()), drive: who
// steers it (callout.js driver), so that it looks round a corner before it takes it.
export function careful(s,q,a,half,metres,dt,drive,to){
  if(!(dt>0))return metres
  const stars=danger(w.wanted,w.armed),want=metres/dt
  if(G.elapsed>=s.look){s.look=G.elapsed+.08;look(s,q,a,half,stars,drive,to)}
  else s.gap-=s.v*dt
  s.v=paceBy(stars,want,Math.min(s.v,want),s.gap,dt)
  s.stood=s.gap<8&&s.v<.6&&want>1?s.stood+dt:s.gap===Infinity?0:s.stood
  if(s.gap<Infinity)care.braked++
  return Math.min(metres,s.v*dt)
}
function look(s,q,a,half,stars,drive,to){
  s.gap=Infinity;beside.length=0;let one=0,home=true
  layBy((m,out)=>drive.ahead(to,m+half,s.off,out),SIGHT)
  const block=(x,y,z,id)=>{
    at.on=Infinity;at.wild=false;if(Math.abs(x-q.x)>SIGHT+half||Math.abs(z-q.z)>SIGHT+half||Math.abs(y-q.y)>2)return
    const {ahead,right:r}=seen(q,a,half,x,z,at)
    const on=onWay(x,z,WIDE)
    if(on===Infinity&&(ahead<-half*2||ahead>9))return
    if(ahead<9){beside.push(r);if(Math.abs(r+s.off)<WIDE)home=false}
    if(on===Infinity&&(Math.abs(r)>WIDE||ahead<-.6||ahead>2))return
    const m=Math.min(on,Math.abs(r)<=WIDE&&ahead>-.6?Math.max(0,ahead):Infinity);at.on=m
    if(id!==undefined){
      let k=s.met.get(id)
      if(!k||G.elapsed-k.at>20){care.met++;s.met.set(id,k={at:G.elapsed,careless:careless(stars,G.elapsed-hitAt,care.roll())})}
      if(k.careless){at.wild=true;if(ahead<.25&&s.v>3&&Math.abs(r)<1.2)strike(s,q,a,x,y,z,id);return}
    }
    if(m<s.gap){s.gap=m;one=r}
  }
  for(const o of town.about.walkers){
    const c=o.actor.position;if(Math.abs(c.x-q.x)>SIGHT+half||Math.abs(c.z-q.z)>SIGHT+half||!o.actor.visible||G.reactions.has(o.id))continue
    block(c.x,c.y,c.z,o.mount?undefined:o.id)
    // They jump aside: off the way they are on, as from a shot (startle.js). The one it does not brake for stands there with fright.
    if(stars>=4&&at.on<Infinity&&!o.talking&&o.route){if(at.wild){if(!o.fright?.look)o.fright={x:q.x,z:q.z,look:3}}else if(at.on<16&&!o.fright)o.fright={x:q.x,z:q.z}}
  }
  // Those of a mission and the people a story placed on the street are never run over, however dangerous the player is.
  for(const o of bystanders){const c=o.actor.position;block(c.x,c.y,c.z)}
  for(const o of companions())if(o.seen)block(o.x,o.y,o.z)
  for(const o of w.others)if(o.room==='city'&&!o.ride&&!o.seat&&!o.bus&&!o.heli)block(o.x,o.y,o.z)
  if(s.met.size>60)s.met.clear()
  // Round one who does not go away: over to the free side, and back once nobody is there.
  if(!manners[stars]?.round||s.to&&home&&s.gap===Infinity)s.to=0
  else if(s.stood>STAND){const to=aside(one,s.off,beside,by=>free(q,a,by));s.stood=0;if(to!==null&&Math.abs(to-s.to)>.2){s.to=to;care.round++}}
}
const free=(q,a,to)=>{for(const m of [-1,2,5]){const x=q.x-Math.sin(a)*m+Math.cos(a)*to,z=q.z-Math.cos(a)*m-Math.sin(a)*to;for(const b of G.walls)if(b.h>q.y+.6&&!(b.base>q.y+1.6)&&inside(b,x,z,.9))return false}return true}
function strike(s,q,a,x,y,z,id){
  if(!net.online&&!care.test)return
  hitAt=G.elapsed;care.hits++;s.met.delete(id)
  sound.thud(s.v);net.send({pos:p,contact:{id,x,y,z,police:{x:q.x,y:q.y,z:q.z,a,v:Math.round(s.v*10)/10}}})
}
// Off its line by s.off metres to the right for the time of a look: taken away before the car takes its step, put back after.
export function lineUp(s,q,a,way){q.x+=Math.cos(a)*s.off*way;q.z-=Math.sin(a)*s.off*way}
export function shift(s,dt){s.off+=Math.max(-2.2*dt,Math.min(2.2*dt,s.to-s.off))}
testApi({policeCare:care})
