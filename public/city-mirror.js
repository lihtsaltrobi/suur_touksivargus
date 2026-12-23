// B1814: the panorama of the houses round the player (mirror-rules.js) as the materials of glass read it. skylight.js
// draws it and sets the light; car-shine.js and lit-windows.js give it to their materials.
import * as T from './vendor/three.module.min.js'
import {WIDE,HIGH} from './mirror-rules.js'
const plate=()=>{
  const t=new T.DataTexture(new Uint8Array(WIDE*HIGH*4),WIDE,HIGH)
  t.wrapS=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  return t
}
export const cityMirror={cityWas:{value:plate()},cityNow:{value:plate()},cityMix:{value:1},cityOn:{value:0},cityLight:{value:new T.Color()},cityLamp:{value:new T.Color()}}
