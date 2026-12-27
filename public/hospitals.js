// B1079: the entrances of the real hospitals in hospital-rules.js, a canopy with the red cross and
// HAIGLA sign on their mapped house, built only while the tile under the door is loaded. B1306: a health centre's
// says TERVISEKESKUS.
import {box,group,sign,batch,dispose} from './art.js'
import {hospitals} from './hospital-rules.js'
import {onFrame,testApi,p,town,outside,seldom,distance} from './game.js'

const red=0xd5262b,doors=hospitals.filter(h=>h.door),built=new Map()
const keyOf=({x,z})=>Math.round(x/300)+','+Math.round(z/300)
// Local +z points out of the house: the heading a looks away from the door, so the group turns by a+π.
function entrance(h,t){
  const {x,z}=h.door,g=group(outside,x,t.height(x,z),z,h.a+Math.PI)
  box(g,0x4a5668,0,.98,.06,1.5,1.96,.12);box(g,0xbfe3f2,0,1.1,.13,1.2,1.5,.02)
  box(g,0xe9e6de,0,2.48,.85,3.4,.16,1.7)
  box(g,red,0,3.35,.08,1.1,.3,.08);box(g,red,0,3.35,.08,.3,1.1,.08)
  if(h.kind==='centre')sign(g,'TERVISEKESKUS',0,2.48,1.71,3.3,.42,'#ffffff','#d5262b')
  else sign(g,'HAIGLA',0,2.48,1.71,2.6,.5,'#ffffff','#d5262b')
  sign(g,h.name,1.75,1.55,.13,1.6,.3,'#ffffff','#1d2436')
  batch(g)
  return g
}
onFrame(487,()=>{
  if(p.room!=='city')return
  for(const h of doors){
    const t=town.tiles.get(keyOf(h.door)),b=built.get(h)
    if(b&&b.built===t?.built)continue
    if(b){dispose(b.g);built.delete(h)}
    if(t?.built)built.set(h,{built:t.built,g:entrance(h,t)})
  }
  if(!doors.some(h=>distance(h.door)<500))return seldom
},{turn:true})
testApi({hospitals:{list:hospitals,built:()=>[...built.keys()].map(h=>h.name)}})
