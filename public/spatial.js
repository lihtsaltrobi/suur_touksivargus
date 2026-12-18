// B1320: the ears follow the camera. After view.js (500) has placed it, the listener of the audio context takes
// its position and the way it looks, so a one-shot sound with a place (sound.js) is heard from its direction:
// ahead or behind, left or right, above or below.
import {T} from './art.js'
import {where} from './spatial-rules.js'
import * as sound from './sound.js'
import {onFrame,testApi,camera} from './game.js'

const at=new T.Vector3(),look=new T.Vector3(),ears={x:0,y:0,z:0,fx:0,fy:0,fz:-1}
onFrame(505,()=>{
  camera.getWorldPosition(at);camera.getWorldDirection(look)
  Object.assign(ears,{x:at.x,y:at.y,z:at.z,fx:look.x,fy:look.y,fz:look.z})
  sound.listen(at.x,at.y,at.z,look.x,look.y,look.z)
})
testApi({spatial:{get ears(){return {...ears}},where:place=>where(place,ears)}})
