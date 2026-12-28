import {way} from '../../room-door.js'
import {box,group,figure,sign,batch,white,ink} from '../../art.js'
import {aside} from '../../city.js'
import {along,spot} from '../../venues.js'
import {place} from '../../furniture-model.js'

export const manifest={name:'Riidepood',at:along(1205,305),icon:'✂',color:0xf45086,peaceful:true}
export const canDress=()=>true
let w,clerk
const pink=manifest.color,oak=0xc98350
function rail(g){
  for(const x of [-1,1])box(g,ink,x,.93,0,.06,1.8,.07)
  box(g,oak,0,.07,0,2.24,.14,.67)
  box(g,ink,0,1.8,0,2.08,.06,.06)
  for(const [i,c] of [pink,0xf6c244,0x4ab4ac,0x25439c,white,0x5b327b].entries()){
    const x=(i-2.5)*.31
    box(g,ink,x,1.69,0,.025,.21,.03)
    box(g,c,x,1.19,0,.23,.8,.44)
    for(const d of [-1,1]){
      box(g,c,x,1.38,d*.271,.254,.293,.165).rotation.x=d*.429
      box(g,i%2?ink:white,x,1.207,d*.321,.258,.047,.168).rotation.x=d*.429
      box(g,oak,x,1.576,d*.128,.048,.035,.288).rotation.x=d*.235
    }
    box(g,ink,x,1.567,0,.242,.041,.134)
    box(g,i%2?ink:white,x,.852,0,.236,.062,.45)
    box(g,white,x,1.535,.092,.259,.135,.076).rotation.x=.317
    box(g,pink,x,1.555,.134,.264,.026,.023)
  }
}
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  rail(g)
  sign(g,'PISTE',0,2.05,0,2.1,.48,'#ec387b','#ffffff')
  t.keep.push([g.position.x,g.position.z,1.2])
}
export function enter(world){
  w=world
  w.warp(0,3.8,0)
  const g=group(w.root)
  box(g,0xecc298,0,-.08,0,12,.16,12)
  for(let i=-5;i<=5;i++)box(g,0xc58b66,i,.002,0,.014,.003,12)
  box(g,white,0,4.2,0,12,.2,12)
  for(const d of [-1,1]){
    w.wall(0,6*d,12,.3,4.2,d<0?0x263249:0xf8ddd0)
    w.wall(6*d,0,.3,12,4.2,0xf8ddd0)
    box(g,white,d*2,4,0,.5,.1,9)
    for(const z of [-3,.6]){
      w.wall(d*4.6,z,1,2.4,.15,oak)
      const r=group(g,d*4.6,.15,z,Math.PI/2);place(r,'rack',{scale:[1.2,1.02,1]})
      for(let i=0;i<11;i++){const c=[pink,0xf6c244,0x4ab4ac,0x25439c,0xf4efe2,0x5b327b][(i*5+(z>0?2:0)+d+6)%6];place(r,'garment',{x:(i-5)*.17,y:1.72,a:(i%3-1)*.05,scale:[1,.92+i%4*.04,.92],colours:{cloth:c,trim:i%2?0x2b2f38:0xf4efe2}})}
    }
    w.wall(d*2.7,-4.5,1.8,1.5,.36,oak)
    figure(group(g,d*2.7,.36,-4.5,-d*.29),d<0?1:3,{model:d<0?1:0,outfit:d<0?1:5})
    box(g,pink,d*1.25,1.56,-5.7,.68,3.12,.15)
  }
  box(g,0x9bdde3,0,1.55,-5.76,2,3.1,.1)
  box(g,0xb24667,0,.015,-3,3.8,.03,3)
  sign(g,'PISTE  /  PROOVIKABIIN',0,3.45,-5.65,5,.56,'#ec387b','#ffffff')
  batch(g)
  way(w,0,5.85,Math.PI,{label:'TÄNAVALE'})
  // B1524: a shop assistant by the fitting room and now and then a customer at the rails.
  clerk=w.hire?.(w,{id:'boutique',role:'stylist',staff:{x:2.2,z:-2.7,a:Math.PI-.5},look:1,profile:{model:1,hair:4,hairColor:1,skin:1,fit:[8,9,3,9,1,2]},
    spots:[{x:-3.75,z:-3,a:-Math.PI/2},{x:3.75,z:.6,a:Math.PI/2},{x:-3.75,z:.9,a:-Math.PI/2}],shelf:true})
}
export function tick(){
  clerk?.tick()
  w.prompt('E','Proovi riideid',w.changeOutfit)
  return 'Piste · C riietus · uks viib välja · X lahku'
}
export function exit(){clerk?.exit();w=clerk=null}
