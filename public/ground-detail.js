// B1644: the ground's detail map (ground-detail-rules.js bake), one 256² texture for every tile's ground, mipmapped
// and filtered anisotropically by the quality tier. Read by the ground shader (winter.js) as uDetail.
import {T} from './art.js'
import {DETAIL,bake,anisotropy} from './ground-detail-rules.js'

const map=new T.DataTexture(bake(DETAIL.size),DETAIL.size,DETAIL.size,T.RGBAFormat)
map.wrapS=map.wrapT=T.RepeatWrapping
map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
map.anisotropy=anisotropy(0);map.needsUpdate=true
export const detail={value:map}
// The filtering a quality tier (G.quality) asks for; the detail map follows it (a 256² upload when the tier changes).
// city.js asks as it paints each tile's photo, for the photo too.
export function filtering(level){
  const a=anisotropy(level)
  if(map.anisotropy!==a){map.anisotropy=a;map.needsUpdate=true}
  return a
}
