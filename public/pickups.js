// B906: items to pick up in the city: seeded cash, ammo, food, first aid and
// vests every client sees in the same place, and gear downed officers drop.
// The server decides who got each one (server/state.mjs pickupLedger).
import {box,orb,cyl,group,sign,dispose} from './art.js'
import {inside} from './city.js'
import {toast} from './hud.js'
import {items,cityPickups,officerLoot,apply,reach,respawn,stepReach,useful,afoot} from './pickup-rules.js'
import * as sound from './sound.js'
import {weapons,grenade} from './weapons.js'
import {gear as kit} from './gear.js'
import {G,p,w,net,stats,town,copter,outside,down,onSetup,onFrame,onUi,onPrompt,ask,testApi,distance,inTime} from './game.js'
import {spawnSquad,hitOfficer} from './police-play.js'
import {onOfficerDown} from './officers.js'

const taken=new Map(),drops=new Map(),shown=new Map(),spots=new Map()
let near=[],scan=0,luck
// A seeded point inside a wall or the sea moves out along a fixed spiral, so
// every client with the same tile lands on the same spot.
function placed(t,q){
  for(let n=0;n<28;n++){
    const a=n*2.4,r=n&&2+n,x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r
    if(!t.solids.some(b=>inside(b,x,z,1))&&!town.water(x,z))return {...q,x,z}
  }
}
function cityList(){
  const out=[]
  for(const [key,t] of town.tiles){
    if(!t.ways?.length)continue
    let s=spots.get(key)
    if(!s||s.n!==t.solids.length){s={n:t.solids.length,list:cityPickups(t.x/300,t.z/300).map(q=>placed(t,q)).filter(Boolean)};spots.set(key,s)}
    out.push(...s.list)
  }
  for(const key of spots.keys())if(!town.tiles.has(key))spots.delete(key)
  return out
}
// What the label says: a gun already owned only brings rounds, a full vest is spare.
function label(q){
  const it=items[q.kind]
  if(q.kind==='cash')return '€'+(q.cash||10)
  if(it.gun&&stats.owned.includes(it.gun))return it.name+' · padrunid'
  return it.name
}
function model(q){
  const o=group(outside,q.x,0,q.z),spin=group(o,0,.55,0),c=items[q.kind].color
  if(q.kind==='cash'){box(spin,c,0,0,0,.5,.05,.26);box(spin,0x3fbf7f,.03,.06,.02,.5,.05,.26)}
  else if(q.kind==='ammo'){box(spin,0x3b4a2a,0,0,0,.42,.26,.26);for(const x of [-.12,0,.12])cyl(spin,c,x,.2,0,.06,.16,.06)}
  else if(q.kind==='snack'){orb(spin,c,0,0,0,.42,.24,.3);orb(spin,0xc9783a,0,.08,0,.3,.1,.22)}
  else if(q.kind==='medkit'){box(spin,c,0,0,0,.44,.3,.22);box(spin,0xd5262b,0,0,.12,.26,.07,.02);box(spin,0xd5262b,0,0,.12,.07,.22,.02)}
  else if(q.kind==='vest'){box(spin,c,0,0,0,.5,.56,.2);box(spin,0x1a2230,0,.32,0,.3,.1,.2);box(spin,0xd9f24a,0,.05,.11,.36,.06,.02)}
  else{box(spin,c,0,0,0,.95,.1,.1);box(spin,0x1d1f24,-.22,-.12,0,.08,.22,.08);box(spin,0x1d1f24,.3,-.08,0,.2,.16,.08)}
  o.userData.tag=sign(o,label(q),0,1.25,0,1.1,.26,'#152032','#ffffff',true)
  o.userData.text=label(q)
  return o
}
const live=q=>!(taken.get(q.id)>net.now())
function refresh(){
  if(w.game||p.room!=='city'){for(const [id,o] of shown)if(!o.userData.gone){dispose(o);shown.delete(id)};near=[];return}
  const list=[...cityList(),...drops.values()].filter(q=>live(q)&&distance(q)<90)
  near=list
  const keep=new Set(list.map(q=>q.id))
  for(const [id,o] of shown)if(!keep.has(id)&&!o.userData.gone){dispose(o);shown.delete(id)}
  for(const q of list){
    let o=shown.get(q.id)
    if(o&&o.userData.text!==label(q)){dispose(o);o=null}
    if(!o)shown.set(q.id,o=model(q))
    o.userData.q=q
  }
}
// Another player's pickup shows who took it for a moment before it goes.
function gone(id,by){
  const o=shown.get(id)
  if(!o)return
  if(by===net.id){dispose(o);shown.delete(id);return}
  dispose(o.userData.tag)
  o.userData.tag=sign(o,'Võetud · '+w.name(by),0,1.25,0,1.4,.26,'#5a6070','#ffffff',true)
  o.userData.gone=G.elapsed+1.2
}
function receive({state,taken:id,by,until,item,fail,error,dropped}){
  if(state){
    taken.clear();drops.clear()
    for(const [k,v] of Object.entries(state.taken||{}))taken.set(k,v)
    for(const d of state.drops||[])drops.set(d.id,d)
  }
  if(id){
    taken.set(id,until);drops.delete(id);gone(id,by)
    if(by===net.id&&item&&items[item.kind]){toast(apply(stats,item,G.selected,weapons));sound.blip()}
  }
  if(fail){
    if(error==='taken'||error==='gone'){taken.set(fail,net.now()+respawn);drops.delete(fail)}
    toast(error==='far'?'Liiga kaugel':'Juba võetud')
  }
  if(dropped&&items[dropped.kind])drops.set(dropped.id,dropped)
  scan=0
}
function claim(q){
  if(!live(q))return toast('Juba võetud')
  if(!net.online)return toast('Pole ühendust')
  net.send({pos:p,gear:kit.wire(G.selected),pickup:{take:q.id}}) // B1623: the server adds the pack to this gear
}
// The chased player's client reports a downed officer's gear to the server.
export function officerDrop(o){
  if(!net.online||w.game)return
  const kind=officerLoot(o.userData.lives>3,luck??Math.random(),Math.random())
  luck=undefined
  const {x,y,z}=o.position
  if(kind)net.send({pos:p,pickup:{drop:{kind,x,y,z}}})
}
onOfficerDown(officerDrop)
// The HUD line under the weapon: armour, the guns owned with the one in hand marked.
function gear(){
  const el=document.getElementById('gear')
  if(!el)return
  const parts=[]
  p.vest=stats.armour>0&&(!w.game||p.room.startsWith('shop-')) // B1014: everyone sees it on the body (sync.js)
  if(stats.armour>0)parts.push('<b>Vest '+stats.armour+'</b>')
  for(const i of stats.owned)parts.push('<span'+(i===G.selected&&!w.fists?' class="on"':'')+'>'+weapons[i].name+'</span>')
  if(stats.grenades)parts.push('<span>Granaat ×'+stats.grenades+'/'+grenade.max+'</span>')
  if(stats.drone)parts.push('<span>Droon</span>')
  const html=w.game?'':parts.join('')
  if(el.innerHTML!==html)el.innerHTML=html
}
onSetup(()=>{
  stats.armour??=0
  const el=document.createElement('div');el.id='gear'
  document.getElementById('weapon')?.after(el)
  net.onPickup=receive
  for(const m of net.early||[])receive(m)
  net.early=[]
})
onFrame(310,dt=>{
  if(G.elapsed>=scan){scan=G.elapsed+.5;refresh()}
  if(!shown.size)return inTime(scan-G.elapsed)
  for(const [id,o] of shown){
    if(o.userData.gone&&G.elapsed>o.userData.gone){dispose(o);shown.delete(id);continue}
    const q=o.userData.q
    if(q)o.position.y=(q.y??town.height(q.x,q.z))+Math.sin(G.elapsed*2+q.x)*.08
    o.children[0].rotation.y+=dt*1.6
  }
})
// B1006: an item underfoot is taken without E. Each is asked for once; a lost answer is asked again.
const asked=new Map()
onFrame(311,()=>{
  if(w.game||p.room!=='city'||!net.online||!afoot(p,G.passenger||G.heli||G.boat||copter.flying||down()))return
  for(const q of near){
    if(distance(q)>stepReach||Math.abs((q.y??town.height(q.x,q.z))-p.y)>1.2||!live(q)||!useful(stats,q)||G.elapsed-(asked.get(q.id)??-9)<4)continue
    asked.set(q.id,G.elapsed);claim(q)
  }
})
onUi(310,gear)
onPrompt(76,()=>{
  if(p.ride||p.carry||w.game)return false
  const q=near.filter(q=>live(q)&&Math.abs((q.y??town.height(q.x,q.z))-p.y)<2.5).reduce((a,b)=>!a||distance(b)<distance(a)?b:a,null)
  return q&&distance(q)<reach&&ask('E','Võta üles · '+label(q),()=>claim(q))
})
testApi({pickups:{
  near:()=>{refresh();return near.map(({id,kind,x,y,z})=>({id,kind,x,y,z,shown:shown.has(id)}))},
  taken:id=>!live({id}),
  claim:id=>claim(near.find(q=>q.id===id)||{id}),
  drops:()=>[...drops.values()],
  // Downs an armoured officer next to the player with a guaranteed drop.
  downOfficer(){
    w.wanted=40;spawnSquad(p.x+3,p.z)
    const o=G.officers.at(-1);luck=0
    hitOfficer(o,true,null,99)
    w.wanted=0
  }
}})
