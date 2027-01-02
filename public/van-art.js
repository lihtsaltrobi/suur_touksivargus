// B1820: the ambulance: the panel van (van-rules.js) in white with a red band, neon blocks, blue stars and lamps on the
// roof, KIIRABI on both sides, over the rear doors and, for the mirror of the driver ahead, on the bonnet.
import {T,vehicle,bodies,box,sign} from './art.js'
import {blenderVan} from './vehicles-art.js'
import {blender} from './sport-model.js'
import {letters} from './patrol.js'

export const ambulancePaint=0xf4f4f4
bodies.Ambulance=(o,color)=>blenderVan(o,color,'ambulance')
let paint=null
function picture(){
  const c=document.createElement('canvas');c.width=1024;c.height=512
  const x=c.getContext('2d')
  x.fillStyle='#d5262b';x.textAlign='center';x.textBaseline='middle';x.font='900 220px DM, Arial'
  x.fillText('KIIRABI',512,136,980)
  x.translate(1024,0);x.scale(-1,1);x.fillText('KIIRABI',512,392,980)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.55,polygonOffset:true,polygonOffsetUnits:-4})
}
export function ambulanceCar(g){
  if(blender.Van){const o=vehicle(g,'Van',ambulancePaint,0,0,'Ambulance');o.add(letters('Ambulance',paint??=picture()));return o}
  const o=vehicle(g,'Van',ambulancePaint)
  box(o,0xd5262b,0,1.55,-.3,.9,.22,.08);box(o,0xd5262b,0,1.55,-.3,.22,.9,.08);for(const d of [-1,1])sign(o,'KIIRABI',d*1.01,1.5,.5,1.9,.4,'#ffffff','#d5262b').rotation.y=d*Math.PI/2
  return o
}
