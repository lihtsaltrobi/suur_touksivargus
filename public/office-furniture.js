// B1828: the furniture of Toompuiestee 35, lobby, salon and the office on the 3rd floor, from the shared collection
// (furniture-model.js). The house stands where most games start, so its rooms are furnished only once the loading screen has
// lifted and somebody is near enough to look in; the colliders are office-art.js's and office-lot.js's and there from the
// start. One mesh for the three rooms, without a shadow of its own, hidden from afar.
import {group,batch} from './art.js'
import {place} from './furniture-model.js'
import {counter} from './furniture-set.js'
import {fridge} from './errand-rules.js'
import {level} from './office-rules.js'
import {loading} from './loading.js'
import {onFrame,town,p,afar} from './game.js'

export const NEAR=45,SHOWN=110 // metres from the middle of the house: when it is furnished, how far it is drawn
const quarter=Math.PI/2,pink=0xc2457f
// g: the office's frame (u to the street, v along it).
export function furnish(g){
  const f=group(g),up=group(f,0,level,0);f.name='Kontori mööbel'
  // The lobby: letter boxes, benches, a plant.
  place(f,'mailboxes',{x:-6.8,y:1.4,z:12.5,a:quarter})
  for(const i of [-1,0,1])place(f,'bench',{x:-1+i*1.2,z:10,scale:[.99,1.36,1.3],colours:{seat:0x6e8aa3,seam:0x56708a,wood:0x3d4b5c}})
  place(f,'bigplant',{x:3.5,z:15.5,scale:1.35,colours:{pot:0x6b4a33}})
  // The salon: its two chairs, the basin, the reception and the sofa to wait on.
  place(f,'salonchair',{x:-5.3,z:-6});place(f,'salonchair',{x:-5.3,z:-10.6,colours:{seat:pink}})
  place(f,'counter',{x:-6.3,z:-14.6,a:quarter,scale:[1.2,1,1.7],colours:{top:0xf4efe2,body:0xf4efe2}})
  counter(f,1.8,-15.4,2.7,.94,1.13,{body:0x7a1f4d,top:0xfff9e9,trim:0xe9a5c4,till:-.8})
  place(f,'sofa',{x:4.6,z:-17.2,scale:[1.56,1,.95],colours:{frame:0x9c6b8a,seam:0x865a76,soft:0xb583a2,pillow:0xf2c14a}})
  // Upstairs: eight desks, each with its screen, keyboard, mug and chair (Kadri's, the last, has papers and a plant).
  for(const d of [-1,1])for(let i=4;i<17;i+=4){
    const o=group(up,-1,0,d*i,d>0?Math.PI:0),hers=d>0&&i===16
    place(o,'officedesk');place(o,'monitor',{y:.86,z:.02});place(o,'officechair',{z:1.02,a:Math.PI+(hers?0:(i%3-1)*.25)})
    place(o,'mug',{x:hers?-.58:-.72,y:.86,z:.23,colours:{mug:hers?0xc0392b:i%8?0xffbc18:0xd85446}})
    if(hers||i===8)place(o,'pile',{x:hers?.78:1.1,y:.86,z:.2,a:.2,colours:{paper:0xfff9e9,band:0xe9e3d2}})
    if(hers||i===12)place(o,'potted',{x:1.2,y:.86,z:-.15,colours:{pot:0xb5643c}})
  }
  // The coffee corner and the fridge of the shopping list (errand.js).
  const bar=counter(up,-6.5,-3,1.6,.9,.955,{a:quarter,n:2});place(bar,'coffee',{x:.36,y:.955,z:-.05})
  for(let i=0;i<3;i++)place(bar,'mug',{x:-.2-i*.14,y:.955,z:.1-i%2*.12,a:i,colours:{mug:[0xffbc18,0x2f6f8c,0xfff9e9][i]}})
  place(up,'fridge',{x:fridge.u,z:fridge.v,a:quarter,scale:[1.38,1.11,1.55]})
  batch(f)
  f.traverse(o=>{if(o.isMesh)o.castShadow=false})
  return f
}
onFrame(490,()=>{
  const t=p.room==='city'&&!loading()&&town.current(0,0),r=t?.officeRooms
  const far=Math.hypot(p.x,p.z)
  if(!r)return afar(far,SHOWN)
  if(!r.furniture&&far<NEAR)r.furniture=furnish(r.g)
  if(r.furniture)r.furniture.visible=far<SHOWN
  return afar(far,SHOWN)
},{turn:true})
