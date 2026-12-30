// B1071: the player's legs on a hill. movement.js multiplies the speed on foot by G.pace; the bar by the
// health shows only while the legs are not fresh. Rules: uphill-rules.js.
import {slope,climbed,rested,pace,weary,stride} from './uphill-rules.js'
import {toast} from './hud.js'
import {show} from './screen.js'
import {G,onFrame,onUi,onSetup,testApi,p,w,pad,floor,down} from './game.js'

let legs=1,from=null,told=false,bar=null,way='flat'
const onFoot=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.swimming&&!p.climb&&!G.passenger&&!G.heli&&!G.boat&&!down()
onFrame(223,dt=>{
  // Only the ground counts: a stairwell, a roof or an upper floor is not a hill.
  const y=onFoot()?floor(p.x,p.z):NaN,walking=p.moving&&p.y-y<1
  if(!walking){
    from=null;way='flat'
    legs=rested(legs,dt,p.bench?'bench':'still')
  }else{
    const sprint=w.keys.has('ShiftLeft')||w.keys.has('ShiftRight')||pad.on&&pad.sprint
    const ds=from?Math.hypot(p.x-from.x,p.z-from.z):0
    if(!from||ds>8)from={x:p.x,y,z:p.z} // a warp is no climb
    else if(ds>=stride){
      way=slope(ds,y-from.y)
      if(way==='up')legs=climbed(legs,y-from.y,sprint,performance.now()<w.boostUntil)
      from={x:p.x,y,z:p.z}
    }
    if(way!=='up')legs=rested(legs,dt,sprint?'sprint':'walk')
  }
  if(p.dead>0)legs=1
  if(weary(legs)&&!told&&way==='up'){told=true;toast('Tõus võtab võhmale · hinge saad tagasi tasasel, allamäge või puhates')}
  if(legs>.8)told=false
  G.pace=pace(legs)
})
onSetup(()=>{
  bar=document.createElement('div');bar.id='legs';bar.hidden=true;bar.title='Jalgade jõud: ülesmäge kulub, tasasel ja puhates taastub'
  bar.innerHTML='<span>Jalad</span><i><b></b></i>'
  show(bar,'breath',{home:'state'})
})
onUi(313,()=>{
  if(!bar)return
  const on=legs<.6&&!w.game // B2272: while they are fresh enough nobody has to think of them
  if(bar.hidden===on)bar.hidden=!on
  if(on){bar.lastChild.firstChild.style.width=Math.round(legs*100)+'%';bar.classList.toggle('weary',weary(legs))}
})
testApi({uphill:{get legs(){return legs},set legs(v){legs=v},get way(){return way}}})
