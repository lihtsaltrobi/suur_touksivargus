import {step} from './motion.js'

// B1341: the same 120 Hz tick as the tyre model. Carry fractions between
// frames. A quick tap can borrow one tick so it survives even at 144 Hz.
export function footClock(){
  let left=0,ready=false
  const from={},to={},drawn={}
  function copy(out,p){out.x=p.x;out.y=p.y;out.z=p.z;out.a=p.a}
  return {
    reset(){left=0;ready=false},
    // B1342: bracket the final tick, not the entire frame. Only the
    // model and camera read this pose. Input, collisions and snapshots
    // always use the current simulation state.
    before(p){copy(from,p)},
    after(p,tap){
      copy(to,p)
      ready=!tap&&left>=-1e-10&&Math.hypot(to.x-from.x,to.z-from.z)<.25&&Math.abs(to.y-from.y)<.5
    },
    pose(p){
      if(!ready||p.room!=='city'||p.aim||p.ride||p.seat||p.x!==to.x||p.y!==to.y||p.z!==to.z||p.a!==to.a)return p
      const t=Math.max(0,Math.min(1,left/step))
      drawn.x=from.x+(to.x-from.x)*t
      drawn.y=from.y+(to.y-from.y)*t
      drawn.z=from.z+(to.z-from.z)*t
      drawn.a=from.a+(to.a-from.a)*t
      return drawn
    },
    // B2079: the ground he walks on moved (yacht.js): f puts a pose where it is now.
    carry(f){f(from);f(to)},
    ticks(dt,tap=false){
      left+=Math.min(.1,Math.max(0,dt))
      let n=Math.max(0,Math.floor(left/step+1e-9))
      if(!n&&tap&&left>1e-10)n=1
      left-=n*step
      return n
    }
  }
}

export const feet=footClock()
