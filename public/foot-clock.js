import {step} from './motion.js'

// B1341: the same 120 Hz tick as the tyre model. Carry fractions between
// frames. A quick tap can borrow one tick so it survives even at 144 Hz.
export function footClock(){
  let left=0
  return {
    reset(){left=0},
    ticks(dt,tap=false){
      left+=Math.min(.075,Math.max(0,dt))
      let n=Math.max(0,Math.floor(left/step+1e-9))
      if(!n&&tap&&left>1e-10)n=1
      left-=n*step
      return n
    }
  }
}
