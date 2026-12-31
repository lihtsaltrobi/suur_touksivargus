// B2232: the car workshop in the street: the owner's name over the front, the cars that wait in the lane for a lift, and another player's own car:
// before the gate, at the wheel of a car of one's own that has something wrong with it, E has it mended there. The front itself is plugins/velg/room.js.
import {vehicle,dispose} from './art.js'
import {remont,guestPrice,isOpen,atGate} from './repair-rules.js'
import {isOwn} from './own-id-rules.js'
import {cardPays} from './business.js'
import {firm as page} from './repair.js'
import {firmStreet} from './firm-street.js'
import {fascia} from './plugins/velg/room.js'
import {setExtras,slab} from './props-rules.js'
import {mapMarks} from './hud.js'
import {releaseMouse} from './input.js'
import {G,testApi,onPrompt,ask,net,p,w,ui,town,scene} from './game.js'

const A=remont.a,C=Math.cos(A),S=Math.sin(A),at=(u,v)=>({x:remont.x+u*C+v*S,z:remont.z-u*S+v*C})
mapMarks.push({x:remont.x,z:remont.z,color:0xe2852a,icon:'V',label:remont.name+' · oma äri'})
// Along the wall, clear of the gate and of the lane.
export const waits=[[-5.2,.35],[-10.2,.35],[10.6,.35],[15.6,.35]]
const street=firmStreet({at:remont,F:page,fascia,back:'#2b2f38',trim:'#e2852a',ink:'#f0e6d2',blank:'TÖÖKODA VILTUNE VELG',order:304.57,look,tick(){},drop(set){clear(set)}}),{metres,firm}=street
function clear(set){for(const o of set.cars||[])dispose(o);set.cars=[];set.carKey='';setExtras('velg',[])}
function look(set,b){
  const l=(b?.cars||[]).filter(c=>c.step==='gate').slice(0,waits.length),key=l.map(c=>c.i+c.t).join()+'|'+set.y;if(key===(set.carKey||''))return
  clear(set);set.carKey=key;const solids=[]
  l.forEach((c,i)=>{const q=at(...waits[i]),y=town.height(q.x,q.z),o=vehicle(scene,c.t,c.col);o.position.set(q.x,y,q.z);o.rotation.y=A+Math.PI/2;set.cars.push(o);solids.push(slab(q.x,q.z,1.85,4.4,y+1.45,A+Math.PI/2))})
  setExtras('velg',solids)
}
// ---- Another player's own car. Whose workshop: the one whose name hangs there.
const hurt=()=>p.wear>0||p.tyres||p.glass||p.lamps||p.crush
onPrompt(29.6,()=>{
  if(!p.ride||p.room!=='city'||w.game||page.view&&page.of==null||!isOwn(G.rideId)||!atGate(p)||Math.abs(p.speed)>1||!hurt())return
  const b=page.front;if(!b||page.of==null)return
  if(!isOpen(b,net.now()))return ask('U','Töökojas ei ole praegu kedagi · '+b.name,()=>{},true)
  const price=guestPrice(b,p.wear||0);return ask('U','Lase auto korda teha · €'+price,()=>{releaseMouse();ui.choose(b.name,'Mõlgid välja, klaasid ette, rehvid terveks. Oota autos, see käib ruttu.',[['Tehke korda · €'+price,()=>page.send('fix',{of:page.of,price,card:cardPays(price)||undefined})],['Sõidan veel nii',()=>{}]],{here:true})})
})
testApi({velgTanav:{get set(){const {set}=street;return set&&{key:set.key,cars:set.cars?.length||0}},at,firm,metres}})
