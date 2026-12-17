import {audio} from './sound.js'
import {musicVolume} from './music.js'
import {play} from './tunes.js'

// Each venue has its own output. A quick return must not reuse a fading gain.
export function rhythmAudio(source=audio,voice=play){
  let bus
  function close(){
    if(!bus)return
    const {ctx,gain}=bus
    bus=null
    try{gain.gain.setTargetAtTime(0,ctx.currentTime,.05)}catch{} // already closed
    setTimeout(()=>gain.disconnect(),600)
  }
  function ring(instrument,n,when,seconds,level){
    const live=source()
    if(!live)return
    if(bus?.ctx!==live.ctx){
      close()
      bus={ctx:live.ctx,gain:live.ctx.createGain()}
      bus.gain.connect(live.master)
    }
    bus.gain.gain.value=.9*musicVolume()
    voice(live,bus.gain,instrument,n,when,seconds,level)
  }
  return {ring,close}
}
