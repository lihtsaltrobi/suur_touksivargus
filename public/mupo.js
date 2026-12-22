// B1463: Tallinn's municipal police (MUPO). A white estate with a dark navy band of blue and white squares
// along the sides and MUPO in white, and officers in dark navy with the word on chest and back. Unlike the
// state police (patrol.js) they never chase: their cars drive with the traffic and their lamps stay off.
import {T,vehicle,bodies,flats,box,twoSided} from './art.js'
import {estate,letters,patrolPaint} from './patrol.js'
import {dentTrim} from './dents.js'

export const navy=0x1c2850,sky=0x4ea4e0
export const mupoPaint=patrolPaint
bodies.Mupo=(o,color)=>estate(o,color,color)
const css=n=>'#'+n.toString(16).padStart(6,'0')
// The same plates as the patrol estate's: top half a flank (the word over the squares), bottom half the word.
let paint=null
function picture(){
  const c=document.createElement('canvas');c.width=1024;c.height=512
  const x=c.getContext('2d')
  x.fillStyle=css(navy);x.fillRect(0,0,1024,512)
  for(let i=0;i<16;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?css(sky):'#ffffff';x.fillRect(i*64,136+j*58,64,58)}
  x.fillStyle='#ffffff';x.textAlign='center';x.textBaseline='middle'
  x.font='900 112px DM, Arial';x.fillText('MUPO',512,70,620)
  x.font='900 200px DM, Arial';x.fillText('MUPO',512,392,760)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshStandardMaterial({map})
}
export function mupoCar(g,wear=0,tyres=0,crush){
  const o=vehicle(g,'Car',mupoPaint,wear,0,'Mupo',crush)
  o.add(letters('Patrol',paint??=picture()));dentTrim(o)
  return tyres?flats(o,'Car',tyres):o
}
// The officer's jacket over the uniform (mupo-rules.js uniform): navy with a band of the squares, the word on
// a plate on chest and back. One picture and one plate for every officer in the city.
let badge=null,plate=null
function word(){
  const c=document.createElement('canvas');c.width=256;c.height=96
  const x=c.getContext('2d')
  x.fillStyle=css(navy);x.fillRect(0,0,256,96)
  for(let i=0;i<8;i++){x.fillStyle=i%2?css(sky):'#ffffff';x.fillRect(i*32,74,32,22)}
  x.fillStyle='#ffffff';x.textAlign='center';x.textBaseline='middle';x.font='900 66px DM, Arial';x.fillText('MUPO',128,38,236)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map})
}
export function uniform(o){
  const body=o.userData.joints?.body??o // B1810: on the body, so the vest goes down with it
  box(body,navy,0,1.31,0,.55,.5,.35)
  badge??=word();plate??=twoSided(.42,.16,.181)
  const m=new T.Mesh(plate,badge);m.position.set(0,1.38,0);body.add(m)
  return o
}
