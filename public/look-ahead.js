// B1118, B1119: the eased look-ahead (G.lookAhead {yaw, lift, pan}, added by view.js) and the tilt that settles back in a
// moving vehicle. Rules in look-ahead-rules.js.
import {travel,lift,sidestep,level,ease} from './look-ahead-rules.js'
import {aiming} from './weapons-play.js'
import {aboard,looking} from './input.js'
import {G,onFrame,p,testApi} from './game.js'

G.lookAhead={yaw:0,lift:0}
onFrame(112,dt=>{
  const drive=!!p.ride&&!aboard()&&!G.passenger
  const want={yaw:drive?travel(p.speed||0,p.side||0):0,lift:drive?lift(p.speed||0):0,
    pan:!p.ride&&!p.seat?sidestep(G.walkSide||0,!!p.moving,aiming()):0}
  const k=G.lookAhead
  G.lookAhead={yaw:ease(k.yaw,want.yaw,dt,2.5),lift:ease(k.lift,want.lift,dt,1.5),pan:ease(k.pan||0,want.pan,dt,aiming()?12:3)}
  if(drive&&!looking()&&!G.bino)G.pitch=level(G.pitch,G.elapsed-(G.lookedAt??-9),p.speed||0,dt)
})
testApi({lookAhead:()=>({...G.lookAhead,pitch:G.pitch})})
