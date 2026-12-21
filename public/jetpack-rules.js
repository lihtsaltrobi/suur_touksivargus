// B1653: the jetpack „Tõusik T-1“ (a fictional make) at the Ämari air base (camps-rules.js), beside the jet. Pure flight
// rules, shared by the game and the tests. Strapped on, it hovers on its own; Space climbs, Shift sinks, W/S fly
// forward and back, A/D turn. The tank lasts a minute of flight and fills again on the ground; an empty one lets the
// pilot down slowly, so the end of the fuel is a soft landing, never a fall.
export const jetpack={speed:15,back:6,climb:5.5,sink:4.5,glide:2.4,turn:1.7,ceiling:120,fuel:60,refill:20,land:7,hard:11,bump:9}
// Its stand: on the Ämari apron, nine metres to the left of the jet „Kiirkajakas K-9“ (plane-rules.js plane2).
const jet={x:-29560,z:20225,a:-.963}
export const stand={key:'jetpack',x:Math.round((jet.x-Math.cos(jet.a)*9)*100)/100,z:Math.round((jet.z+Math.sin(jet.a)*9)*100)/100,a:jet.a}
// The snapshot mark of a jetpack pilot in p.heli (heli-rules.js validHeli), beside 1 the plane and 2 the jet.
export const mark=3
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
export const pack=at=>({x:at.x,y:at.y??0,z:at.z,a:at.a??0,vx:0,vy:0,vz:0,fuel:jetpack.fuel,landed:true,turnRate:0,thrust:0})

// One step. input {forward,turn,rise} in -1…1, ground(x,z) the floor or roof under the pilot, blocked(x,y,z) whether a
// house fills that point. Returns 'lift', 'land', 'hard' (a landing too fast: it hurts), 'bump' (a wall), 'empty'
// (the tank ran dry this step) or ''.
export function stepJet(j,{forward=0,turn=0,rise=0},dt,ground,blocked,spec=jetpack){
  const floor=ground(j.x,j.z)
  if(j.landed){
    j.vx=j.vz=j.vy=0;j.y=floor;j.turnRate=0;j.thrust=0
    j.fuel=Math.min(spec.fuel,j.fuel+dt*spec.fuel/spec.refill)
    if(rise>0&&j.fuel>1){j.landed=false;j.vy=2;j.y=floor+.05;return 'lift'}
    return ''
  }
  const had=j.fuel>0
  j.fuel=Math.max(0,j.fuel-dt)
  const lit=j.fuel>0
  j.turnRate+=(turn*spec.turn-j.turnRate)*(1-Math.exp(-dt*4))
  j.a+=j.turnRate*dt
  const sin=Math.sin(j.a),cos=Math.cos(j.a),want=lit?forward>0?forward*spec.speed:forward*spec.back:0
  const ease=1-Math.exp(-dt*(lit?1.6:.5))
  j.vx+=(-sin*want-j.vx)*ease;j.vz+=(-cos*want-j.vz)*ease
  // With fuel it hovers when nothing is pressed; without, it lets the pilot down at a gentle glide.
  const vy=lit?rise>0?rise*spec.climb:rise<0?rise*spec.sink:0:-spec.glide
  j.vy+=(vy-j.vy)*(1-Math.exp(-dt*4))
  j.thrust=lit?clamp(.55+.45*rise+.2*Math.abs(forward),.2,1):0
  let event=had&&!lit?'empty':''
  for(const [axis,v] of [['x','vx'],['z','vz']]){
    const next={x:j.x,z:j.z,[axis]:j[axis]+j[v]*dt}
    if(!blocked(next.x,j.y,next.z)){j[axis]=next[axis];continue}
    if(Math.abs(j[v])>spec.bump)event='bump'
    j[v]*=-.2
  }
  j.y+=j.vy*dt
  if(j.y>floor+spec.ceiling){j.y=floor+spec.ceiling;j.vy=Math.min(0,j.vy)}
  const under=ground(j.x,j.z)
  if(j.y<=under){
    const down=Math.max(0,-j.vy)
    Object.assign(j,{y:under,vx:0,vy:0,vz:0,landed:true,turnRate:0,thrust:0})
    return down>spec.hard?'hard':'land'
  }
  return event
}
// The pilot's lean: forward when flying forward, a little into a turn; for the snapshot and the drawing.
export function lean(j,spec=jetpack){
  const sin=Math.sin(j.a),cos=Math.cos(j.a),ahead=-(j.vx*sin+j.vz*cos)
  return {p:clamp(-ahead/spec.speed*.35,-.35,.35),r:clamp(j.turnRate*.15,-.25,.25)}
}
export const canLeave=j=>!!j?.landed
// The share of fuel left, 0…100.
export const fuelLeft=(j,spec=jetpack)=>Math.round(clamp(j.fuel/spec.fuel,0,1)*100)
