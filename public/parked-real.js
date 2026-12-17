// B1459: the standing cars (parked-cars.js) close to the player turn into real ones that can be driven off, shot and
// rammed, and turn back when the player has gone. One that somebody has taken stays gone from its bay for everybody.
import {G,net,town,p,w,onFrame,testApi} from './game.js'
import {show} from './parked-cars.js'
import {swap} from './parked-rules.js'

const gone=(t,q)=>{const i=t.rides.indexOf(q.ride);if(i>=0)t.rides.splice(i,1)}
function turn(t,q,to){
  if(q.ride)gone(t,q)
  if((q.is==='still')!==(to==='still')){
    show(q,to==='still')
    const i=t.props.indexOf(q.slab);if(to==='still'&&i<0)t.props.push(q.slab);else if(to!=='still'&&i>=0)t.props.splice(i,1)
    t.props.version=(t.props.version||0)+1
  }
  q.ride=to==='real'?{id:q.id,type:q.type,color:q.color,x:q.x,z:q.z,a:q.a}:null;if(q.ride)t.rides.push(q.ride)
  q.is=to
}
let next=0
onFrame(199.7,()=>{
  if(G.elapsed<next&&next-G.elapsed<1||w.game||p.room!=='city'||!town)return
  next=G.elapsed+.2
  for(const t of town.tiles.values()){
    if(!t.standing)continue
    const near=Math.abs(t.x-p.x)<200&&Math.abs(t.z-p.z)<200
    for(const q of t.standing){
      q.is||='still'
      const to=swap(q.is,near?Math.hypot(q.x-p.x,q.z-p.z):1e9,!!net.state['ride:'+q.id]||G.rideId===q.id)
      if(to!==q.is)turn(t,q,to)
    }
  }
})
testApi({standing:()=>[...town.tiles.values()].flatMap(t=>t.standing||[]).map(({id,type,color,x,y,z,a,is})=>({id,type,color,x,y,z,a,is}))})
