import {place,benches} from './song-arch.js'
import {G,w,p,town,net,ask,onPrompt,onFrame,down,distance} from './game.js'

let seat
function free(){
  return !w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!down()&&
    !G.boat&&!G.heli&&!G.rescue&&G.grounded
}
function rise(){
  seat=null;delete p.bench;net.update()
}
onFrame(225,()=>{
  if(seat&&(!free()||p.moving||distance(seat)>.45))rise()
})
onPrompt(131,()=>{
  if(seat)return ask('E','Tõuse pingilt',rise)
  if(!free()||distance(place)>78)return false
  let best=1.38,spot
  for(const b of benches){
    if(distance(b)>4.4||!town.current(b.x,b.z)?.built)continue
    const c=Math.cos(b.a),s=Math.sin(b.a)
    const offset=Math.max(.31-b.w/2,Math.min(b.w/2-.31,(p.x-b.x)*c-(p.z-b.z)*s))
    const q={x:b.x+offset*c,z:b.z-offset*s,y:town.height(b.x,b.z)+.505,a:b.a}
    const d=distance(q)
    if(d>=best||Math.abs(p.y-q.y)>1||w.others.some(o=>o.bench&&distance(o,q)<.64))continue
    best=d;spot=q
  }
  if(!spot)return false
  return ask('E','Istu · vaade laulukaarele',()=>{
    seat=spot
    Object.assign(p,spot,{bench:true,moving:false})
    net.update()
  })
})
