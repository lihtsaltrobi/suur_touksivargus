// B2320: the cars of the clock's own that wait in the lanes of the ferry harbours, drive on board, stand on the deck across the sea and
// drive ashore (where each is when: ferry-harbour-rules.js carAt). Drawn as the parked cars are, one mesh a body for all of them; only
// those within SEE of the camera, and nothing runs far from every harbour and ferry.
import {closeUps,styles} from './parked-cars.js'
import {hulls} from './thing-rules.js'
import {solid} from './shapes.js'
import {yards,tripOf,tripTimes,carAt,deckFrame,quayFrame} from './ferry-harbour-rules.js'
import {toWorld,ramp} from './ferry-rules.js'
import {ships,seaLevel} from './ferry.js'
import {raised} from './ferry-harbour.js'
import {G,p,w,net,town,outside,camera,floor,onFrame,onSetup,seldom,testApi} from './game.js'

const SEE=300,SOLID=45,trips=new Map(),shown=[]
let mesh=null,solids=[],moving=[],idle=true,still=false,at=0 // still: none of them is on its way, nor a ferry with them on it
const trip=(y,time)=>{const key=y.i+'@'+Math.round(time);let q=trips.get(key);if(!q)trips.set(key,q=tripOf(y,time));q.seen=G.elapsed;return q}
const yardOf=(line,end)=>yards.find(y=>y.berth.line===line&&y.berth.end===end)
// The height of a car at x, z that is on its way over the ramp of yard y, whose ferry's deck stands at `deck`.
function rampHeight(y,x,z,deck){
  const {u,v}=quayFrame(y,x,z);if(Math.abs(v)>12||u>ramp+2)return floor(x,z)+.09
  if(u<=0)return deck+.05
  const a=y.berth.x-y.berth.d[0]*ramp,b=y.berth.z-y.berth.d[1]*ramp,f=Math.min(1,u/ramp);return deck+.05+(floor(a,b)+.12-deck-.05)*f
}
function gather(t){
  const cx=camera.position.x,cz=camera.position.z,sea=seaLevel(),list=ships(),todo=new Map()
  const add=(y,time)=>todo.set(y.i+'@'+Math.round(time),trip(y,time))
  for(const {y} of raised())for(const time of tripTimes(y,t).slice(0,2))add(y,time)
  for(const s of list){
    if(Math.hypot(s.x-cx,s.z-cz)>SEE+s.length)continue
    const q=yards.find(y=>y.berth.line===s.line).q
    if(s.doing==='merel')add(yardOf(s.line,s.from),s.departs)
    else{add(yardOf(s.line,s.at),s.departs);add(yardOf(s.line,1-s.at),s.departs-q.dock-q.sail)}
  }
  shown.length=solids.length=moving.length=0;still=true
  for(const o of todo.values()){
    const s=list.find(s=>s.line===o.q.i&&s.k===o.k),deck=sea+o.q.deck
    for(const c of o.cars){
      const at=carAt(o,c,t);if(!at)continue
      const m=c.draw??={type:styles.includes(c.type)?c.type:'Car',color:c.color,tilt:0,roll:0}
      let y,aboard=null
      if(at.u!==undefined){
        // On the deck, which may be at sea: its place there in the ferry's own frame.
        if(!s)continue
        const f=deckFrame(o.end,at.u,at.v),q=toWorld(s,f.u,f.v);m.x=q.x;m.z=q.z;m.a=s.a+(o.end?0:Math.PI)+Math.PI;y=deck+.05;aboard=s;if(s.doing==='merel')still=false
      }else{m.x=at.x;m.z=at.z;m.a=at.a}
      const d=Math.hypot(m.x-cx,m.z-cz);if(d>SEE)continue
      if(!aboard){const on=t>o.time?o.other:o.y;y=rampHeight(on,m.x,m.z,deck)}
      if(!at.rests)still=false
      m.y=y;m.share=at.fade<1?-Math.max(.02,at.fade):0;shown.push(m)
      if(Math.abs(m.x-p.x)<SOLID&&Math.abs(m.z-p.z)<SOLID){
        const {size:[wide,long],high}=hulls[m.type]
        if(at.rests)solids.push({...solid(m.x,m.z,wide-.1,long-.2,y+high,m.a),queue:true})
        else moving.push({x:m.x,z:m.z,y,a:m.a,ride:true,length:long})
      }
    }
  }
  for(const [k,o] of trips)if(G.elapsed-o.seen>5)trips.delete(k)
}
onFrame(206.3,()=>{
  const on=p.room==='city'&&!w.game&&(raised().length||ships().some(s=>Math.hypot(s.x-camera.position.x,s.z-camera.position.z)<SEE+s.length))
  if(!on){if(!idle){idle=true;mesh?.fill([]);shown.length=solids.length=moving.length=0}return seldom}
  // While all of them stand they are looked at four times a second only.
  if(!idle&&still&&G.elapsed-at<.25&&G.elapsed>=at){if(solids.length)G.walls.push(...solids);return}
  at=G.elapsed;idle=false;mesh??=closeUps(outside,70,undefined,'Autod praami järjekorras')
  gather(net.now()/1000);mesh.fill(shown,m=>m.share)
  if(solids.length)G.walls.push(...solids)
})
onSetup(()=>town.movers.push(()=>moving))
testApi({ferryQueue:{shown,trips,get solids(){return solids},get moving(){return moving},meshes:()=>mesh?.meshes}})
