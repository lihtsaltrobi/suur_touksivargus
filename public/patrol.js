// The patrol car's look, one for the traffic, the driver's seat and a parked one (B1005).
// B1038: dressed like the cars of the Estonian police: an estate or a van, white with a blue bonnet,
// blue doors and tailgate, neon yellow slanting stripes along the sills and POLITSEI in white.
import {plates as carPlates,bar as carBar} from './patrol-rules.js' // B1820
import {plates as vanPlates,bar as vanBar} from './van-rules.js'
import {blenderBody,blenderVan} from './vehicles-art.js'
import {blender,addParts} from './sport-model.js'
import {dentTrim} from './dents.js'
import {glassLamp,beacon} from './light-kit.js'
import {T,vehicle,bodies,wheels,wipers,form,box,group,bake,sign,flats,ink} from './art.js'

export const patrolPaint=0xf2f4f8,patrolBlue=0x1a5fb4
const blue=patrolBlue,neon=0xdcf01e,glass=0x23303f,silver=0xc9d3dc,lamp=0x3d8bff
// One patrol car in three is a van. The estate rides as a Car: same wheels, doors and handling.
export const patrolType=seed=>seed%24===5?'Van':'Car'
const looks={Car:'Patrol',Van:'PatrolVan'}

// Number plate, grille and lamps at one end.
function face(o,y,z,w){
  box(o,ink,0,y,-z,w,.17,.05);for(const dy of [-.045,0,.045])box(o,silver,0,y+dy,-z-.028,w*.94,.012,.012)
  for(const at of [-z-.06,z+.04]){box(o,0xf7f9fb,0,y-.2,at,.5,.11,.02);box(o,0x166ce6,-Math.sign(at)*.22,y-.2,at+Math.sign(at)*.006,.055,.11,.02)}
}
// The blue bar on the roof: two lamps with a dark middle.
function bar(o,y,z,w){
  box(o,ink,0,y-.07,z,w,.05,.22);box(o,0x2a3444,0,y,z,w*.3,.1,.24)
  for(const d of [-1,1])box(o,lamp,d*w*.325,y,z,w*.35,.11,.26)
}
// B1463: the estate body, with the trim of the bonnet, doors and tailgate in its own colour.
// B1820: made in Blender (tools/blender/patrol.py); the hand-built one below stands in, as narrow as that, its wheels under it.
const narrow=.86
export function estate(o,color,trim){
  if(blender.Patrol){
    blenderBody(o,'Patrol',color,[[.985,1.35,0,-1.02],[1.41,0,0,-.09]])
    if(trim===blue)addParts(o,blender.Patrol,'police_',color)
    return
  }
  o=group(o);o.scale.x=narrow
  form(o,color,[[.207,1.81,4.36],[.381,1.951,4.6],[.739,1.958,4.54],[.899,1.817,4.3]],-12)
  form(o,trim,[[.3,1.962,2.16,.17],[.739,1.972,2.16,.17],[.905,1.835,2.16,.17]],-12)
  form(o,glass,[[.884,1.796,3.3,.46],[1.4,1.5,2.62,.52]],-12)
  form(o,color,[[1.383,1.533,2.7,.54],[1.47,1.43,2.52,.54]],-12)
  box(o,trim,0,.906,-1.7,1.5,.018,.82);box(o,ink,0,.31,0,1.99,.1,2.1)
  box(o,trim,0,.72,2.262,1.5,.34,.03);box(o,glass,0,1.17,2.0,1.24,.4,.04).rotation.x=-.42
  face(o,.6,2.29,.78)
  for(const d of [-1,1]){
    // Blue frames round the door windows, white behind them.
    for(const [c,z] of [[trim,-.02],[trim,.92],[color,1.72]])box(o,c,d*.83,1.14,z,.05,.54,.1).rotation.z=d*.28
    box(o,ink,d*.63,1.505,.5,.045,.05,2.2);box(o,trim,d*.955,.965,-.7,.23,.13,.17)
    box(o,ink,d*.7,.7,-2.225,.46,.17,.1).rotation.y=d*.2;box(o,0xb9d3e6,d*.7,.7,-2.245,.4,.12,.1).rotation.y=d*.2;box(o,ink,d*.7,.43,-2.27,.3,.09,.06)
    box(o,0xd2262c,d*.8,.76,2.235,.2,.28,.09)
    for(const z of [.36,1.16])box(o,ink,d*.988,.8,z-.1,.02,.035,.17)
    for(const z of [-2.27,2.27])box(o,ink,0,.3,z,1.7,.09,.06)
  }
  bar(o,1.6,.02,1.1);wheels(o,.921,1.35,.733,5);wipers(o,[.884,1.796,3.3,.46],[1.4,1.5,2.62,.52])
}
bodies.Patrol=(o,color)=>estate(o,color,blue)
bodies.PatrolVan=(o,color)=>{
  if(blender.Van)return blenderVan(o,color,'police') // B1820
  form(o,color,[[.28,1.95,4.74],[.5,2.02,4.84],[.92,2.03,4.8],[1.1,1.99,4.56]],-8)
  form(o,blue,[[.6,2.036,3.5,-.2],[.92,2.046,3.5,-.2],[1.1,2.006,3.5,-.2]],-8)
  form(o,glass,[[1.08,1.95,4,.34],[1.76,1.82,3.3,.6]],-8)
  form(o,color,[[1.07,1.985,1.5,1.5],[1.79,1.86,1.42,1.48]],-8)
  form(o,color,[[1.73,1.86,3.4,.6],[1.95,1.74,3.2,.6]],-8)
  box(o,blue,0,1.105,-1.92,1.6,.02,.56);box(o,blue,0,1.1,2.34,1.72,1.16,.06)
  box(o,ink,0,.34,0,2.04,.15,4.86)
  face(o,.72,2.42,.9)
  for(const d of [-1,1]){
    for(const z of [-.62,.62])box(o,ink,d*.955,1.43,z,.05,.68,.08).rotation.z=d*.1
    box(o,ink,d*1.13,1.26,-1.5,.2,.24,.16)
    box(o,ink,d*.76,.84,-2.375,.42,.24,.1).rotation.y=d*.16;box(o,0xb9d3e6,d*.76,.84,-2.395,.36,.18,.1).rotation.y=d*.16;box(o,0xd2262c,d*.86,1.12,2.36,.14,.6,.08)
    for(const z of [-.78,.5])box(o,ink,d*1.026,.98,z,.02,.04,.2)
  }
  bar(o,2.06,-.5,1.3);wheels(o,.958,1.52,.76,5);wipers(o,[1.08,1.95,4,.34],[1.76,1.82,3.3,.6])
}
// The lettering: one picture and one mesh a body, shared by every patrol car in the city.
const decals=new Map();let paint=null
function picture(){
  const c=document.createElement('canvas');c.width=1024;c.height=512
  const x=c.getContext('2d'),css=n=>'#'+n.toString(16).padStart(6,'0')
  x.fillStyle=css(blue);x.fillRect(0,0,1024,512)
  // Top half: a flank, the word over the slanting stripes. Bottom half: the word alone.
  x.fillStyle=css(neon)
  for(let i=-1;i<9;i++){const a=i*124;x.beginPath();x.moveTo(a+62,256);x.lineTo(a+124,256);x.lineTo(a+62,128);x.lineTo(a,128);x.fill()}
  x.fillStyle='#ffffff';x.textAlign='center';x.textBaseline='middle'
  x.font='900 118px DM, Arial';x.fillText('POLITSEI',512,70,700)
  x.font='900 190px DM, Arial';x.fillText('POLITSEI',512,392,980)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshStandardMaterial({map})
}
// Each plate: its centre, half of its width as a vector, half of its height as a vector, and the part of the picture.
const parts=[[0,.5],[.5,1],[.5,.75]] // the word alone, the whole flank, the stripes alone
const plates={
  Patrol:[[[.99,.54,.17],[0,0,-.97],[0,.235,0],1],[[-.99,.54,.17],[0,0,.97],[0,.235,0],1],[[0,.917,-1.7],[-.68,0,0],[0,0,.22],0],[[0,.74,2.279],[.5,0,0],[0,.14,0],0]],
  PatrolVan:[[[1.037,.72,-.2],[0,0,-1.6],[0,.3,0],1],[[-1.037,.72,-.2],[0,0,1.6],[0,.3,0],1],[[0,1.117,-1.92],[-.66,0,0],[0,0,.2],0],[[0,1.38,2.372],[.72,0,0],[0,.2,0],0],[[0,.74,2.436],[.72,0,0],[0,.14,0],2]]
}
if(blender.Van)Object.assign(plates,vanPlates) // B1820
plates.Patrol=blender.Patrol?carPlates:plates.Patrol.map(([c,...q])=>[[c[0]*narrow,c[1],c[2]],...q])
// B1463: another picture on the same plates (the MUPO car).
export function letters(body,look=null){
  if(!decals.has(body)){
    const at=[],uv=[],normal=[]
    for(const [m,u,v,part] of plates[body]){
      const n=new T.Vector3(...u).cross(new T.Vector3(...v)).normalize()
      for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
        at.push(...m.map((c,i)=>c+s*u[i]+t*v[i]));normal.push(n.x,n.y,n.z);uv.push((s+1)/2,parts[part][t<0?0:1])
      }
    }
    const geo=new T.BufferGeometry()
    for(const [k,list,size] of [['position',at,3],['normal',normal,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(list,size))
    decals.set(body,geo)
  }
  const mesh=new T.Mesh(decals.get(body),look??(paint??=picture()))
  mesh.receiveShadow=true;return mesh // B1820: in the shade like the doors under it
}
export function patrolCar(g,wear=0,tyres=0,type='Car',crush){
  const o=vehicle(g,type,patrolPaint,wear,0,looks[type],crush)
  o.add(letters(looks[type]));dentTrim(o)
  return tyres?flats(o,type,tyres):o
}
// B1695: the radar of one patrol car in ten (speed-checks-rules.js hasRadar): a small grey unit with a dark lens on the
// roof, before the blue bar. Seen close by, and only then drawn apart from the car.
export function radarUnit(o,type){
  const [x,y,z]=type!=='Van'?blender.Patrol?carBar:[.36*narrow,1.6,.02]:blender.Van?vanBar:[.42,2.06,-.5],g=group(o.userData.tilt||o,x*.9,y-.02,z-.3)
  box(g,ink,0,-.055,0,.08,.05,.1);box(g,0x8d959c,0,.03,0,.24,.13,.2);box(g,ink,0,.03,-.105,.19,.09,.02);box(g,0x7b2f2a,.05,.03,-.118,.05,.05,.01)
  bake(g,'b1695-radar');return g
}
// The lamps on the roof flash left and right in a chase; t null turns them off.
// B2410: of the light kit: a glass with its lamp behind it, and its light on what stands round it (night.js).
const glow=glassLamp(new T.MeshBasicMaterial({color:0x5aa2ff}),'beacon'),bulb=new T.BoxGeometry(1,1,1)
export const bulbs=(g,x,y=0,z=0)=>{const two=[-1,1].map(d=>{const m=new T.Mesh(bulb,glow);m.scale.set(.4,.13,.28);m.position.set(d*x,y,z);g.add(m);return m});beacon(two);return two} // B1820: the fire engine's too
export function flash(o,type,t){
  let lamps=o.userData.lamps
  if(t==null){if(lamps){lamps.removeFromParent();o.userData.lamps=null}return}
  if(!lamps){
    const [x,y,z]=type!=='Van'?blender.Patrol?carBar:[.36*narrow,1.6,.02]:blender.Van?vanBar:[.42,2.06,-.5]
    lamps=o.userData.lamps=group(o.userData.tilt||o,0,y,z)
    bulbs(lamps,x)
  }
  const beat=Math.floor(t*6)%4;lamps.children[0].visible=beat===0||beat===1&&t*12%2<1;lamps.children[1].visible=beat===2||beat===3&&t*12%2<1
}
// B1014: the vest a player wears, bought or found. Dark body armour like the squads', without a unit's name.
export function vest(figure){
  const o=group(figure.userData.joints?.body??figure) // B1885: on the body, so it leans, turns and falls with it
  // Plates on chest and back over a thick jacket, a belt round the sides and straps over the shoulders.
  for(const d of [-1,1]){
    box(o,0x232a36,0,1.27,d*.26,.5,.5,.1);box(o,0x151a22,d*.17,1.52,0,.1,.07,.56)
    box(o,0x2f3948,d*.13,1.16,-.33,.2,.2,.06)
  }
  box(o,0x151a22,0,1.12,0,.62,.16,.52)
  for(const d of [-1,1])box(o,0xd9f24a,0,1.41,d*.315,.36,.05,.01)
  bake(o,'b1885-vest')
}
// Officers are known by their gear, not by a floating label: a hi-vis vest for
// the patrol, dark body armour for the squads, the unit's name on chest and back.
export function dress(figure,label,armour){
  const o=figure.userData.joints?.body??figure // B1810: on the body, so the vest goes down with it
  box(o,armour?0x1a1c22:0xd9f24a,0,1.32,0,.56,.5,.36)
  for(const side of [-1,1]){
    const patch=sign(o,label,0,1.36,side*.19,.44,.12,armour?'#15171c':'#1851a9','#fff')
    patch.rotation.y=side<0?Math.PI:0
  }
}
