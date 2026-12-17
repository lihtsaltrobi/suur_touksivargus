// Officer data that modules below police-play.js read, and the hook for a downed officer (B984): wounds.js asks who
// shot, pickups.js drops the gear, neither importing police-play.js, which imports them.
import {G,distance} from './game.js'

export const nearestOfficer=()=>G.officers.reduce((best,o)=>!best||distance(o.position)<distance(best.position)?o:best,null)
let down=()=>{}
// police-play.js calls officerDown(o) for each officer it takes out; pickups.js sets what happens.
export const officerDown=o=>down(o)
export const onOfficerDown=fn=>{down=fn}
