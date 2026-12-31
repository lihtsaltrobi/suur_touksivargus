import {way} from '../../room-door.js'
import {group,box,cyl,spire,sign,batch,figure,ink,white} from '../../art.js'
import {along,spot} from '../../venues.js'
import {ping} from '../../sound.js'
import {gates,roles,stones,finish,live,role,target,near,prize,botPrize,runTime,fine,pace,wait,BOT,stoneAt,waited,withBot,botAt} from './rules.js'
import {earn} from '../../earn.js'

export const manifest={name:'Teemandirööv',at:along(490,240),icon:'◆',color:0x42ebdb,peaceful:true}
const gold=0xffc246,mint=manifest.color,trim=[gold,mint]
let w,display,previous,mate,asked

function gem(root,x,y,z,color){
  const g=group(root,x,y,z)
  spire(g,color,0,0,0,1.1,.82,1.1).rotation.z=Math.PI
  spire(g,color,0,.54,0,1.1,.26,1.1)
  box(g,white,.23,.47,.39,.07,.29,.07)
  box(g,white,.23,.47,.39,.22,.07,.07)
  return g
}

// Floating marker ornament only, keeping the pavement open.
export function scenery(t){
  const {x,z}=spot(manifest.at),g=group(t.g,x,t.height(x,z)+4.2,z)
  t.keep.push([x,z,6.5])
  gem(g,0,0,0,mint).scale.setScalar(1.35)
  batch(g)
}

function gallery(){
  const g=w.root,slate=0x344163
  box(g,ink,0,-.12,1.8,16,.24,22.6)
  for(const d of [-1,1]){
    w.wall(d*8,1.8,.3,22.6,6,slate)
    w.wall(0,1.8+d*11.3,16,.3,6,ink)
    for(let i=-3;i<=4;i++){
      box(g,ink,d*7.7,3,i*2.7,.4,6,.45)
      box(g,gold,d*7.48,3,i*2.7,.05,5,.075)
    }
    for(const y of [.24,5.6])box(g,gold,0,y,1.8+11.1*d,16,.08,.08)
  }
  box(g,ink,0,6.1,1.8,16,.2,22.6)
  for(let i=-4;i<=6;i++)box(g,slate,0,.007,i*2,16,.014,.026)
  sign(g,'◆   TEEMANDIRÖÖV   ◆',0,4.35,-9.25,10,1.2,'#141b31','#64fff1')
  sign(g,'KAHEKESI   ·   '+runTime/1000+' s   ·   '+prize+' € MÕLEMALE',0,3,-9.24,8,.78,'#141b31','#ffcf59')
  sign(g,'VÄLJAPÄÄS',0,3.8,12.85,5,1).rotation.y=Math.PI
  way(w,0,12.95,Math.PI,{half:.9,high:2.6,frame:gold,leaf:0x2a3350,label:''})
  const pads=[]
  for(const [i,{x,z}] of gates.entries()){
    const color=trim[i]
    for(const d of [-1,1])box(g,color,x+d*1.35,.025,0,.055,.02,13)
    for(const [n,pad] of [{z,color},...stones].entries()){
      cyl(g,pad.color,x,.04,pad.z,2.38,.05,2.38)
      cyl(g,slate,x,.07,pad.z,2.16,.045,2.16)
      const side=x*1.92
      cyl(g,ink,side,.53,pad.z,1.34,1.06,1.34)
      cyl(g,pad.color,side,1.08,pad.z,1.4,.08,1.4)
      if(!n){
        sign(g,roles[i].toUpperCase(),x,1.23,z-1.08,2.5,.51,'#131d33',i?'#62fff3':'#ffce54',true)
      }else{
        sign(g,pad.name,side,.66,pad.z+.7,2.07,.42,'#131d33','#ffffff')
        if(!i)cyl(g,pad.color,side,1.49,pad.z,.7,.76,.7)
      }
      pads.push({x,z:pad.z,stone:n?n-1:null,i})
    }
  }
  batch(g)
  // Only the moving pieces and the links that light up stay outside the batch.
  const jewels=stones.map(pad=>gem(g,gates[1].x*1.92,1.8,pad.z,pad.color))
  const lights=stones.map(pad=>box(g,pad.color,0,.028,pad.z,3.3,.02,.14))
  const markers=pads.map(pad=>{
    const arrow=spire(g,white,pad.x,2,pad.z,.56,.58,.56)
    arrow.rotation.z=Math.PI
    return {...pad,arrow}
  })
  return {markers,jewels,lights}
}

export function enter(world){
  w=world;previous=null;asked=0
  w.warp((w.net.id%3-1)*.64,8.9)
  w.net.onDiamondWin=n=>{
    earn(world.stats,n,'diamond')
    world.toast('Teemandirööv õnnestus · +'+n+' €'+(n<prize?' · päris paarilisega '+prize+' €':''))
    ping()
  }
  display=gallery()
  mate=figure(w.root,2);mate.visible=false
  sign(mate,'ARVUTI',0,2.6,0,1.6,.45,'#141b31','#64fff1',true)
}
function act(label,action){
  w.prompt('E',label,()=>{
    w.net.update()
    w.change({action},null,()=>{
      if(w&&!w.state.won)w.toast('Kontrolli oma ringi ja käigujärge')
    })
  })
}
// B968: the computer partner. The server decides; the page of the player it helps asks for its turns.
function partner(g,mine,team,now){
  mate.visible=withBot(g)
  if(mate.visible){
    const q=botAt(g,now)
    mate.position.set(q.x,0,q.z)
    if(q.moving)mate.rotation.y=Math.atan2(q.fx-q.tx,q.fz-q.tz)
    mate.userData.animate(now/1000,q.moving)
  }
  if(mine<0||now-asked<700||g.won)return
  const turn=team?mate.visible&&g.step<finish&&g.step%2!==mine&&now-g.at>=pace:waited(g,now)>=wait&&w.members.length===1
  if(turn){asked=now;w.change({action:'bot'})}
}
export function tick(){
  const now=w.now(),g=live(w.state,now),mine=role(g,w.net.id),team=!!g.crew?.every(Boolean)
  const left=Math.ceil((g.until-now)/1000),back=g.step===finish
  partner(g,mine,team,now)
  if(previous?.crew&&!previous.won&&!g.crew)w.toast(previous.until<=now?'Aeg läbi · vali uuesti roll':'Paariline lahkus · vali uuesti roll')
  if(mine>=0&&previous?.crew){
    if(g.wrong>(previous.wrong||0))w.toast('Vale kivi · −'+fine/1000+' s')
    if(!withBot(previous)&&withBot(g))w.toast('Arvuti tuli paariliseks')
    if(withBot(previous)&&!withBot(g)&&team)w.toast(w.name(g.crew[1-mine])+' tuli paariliseks')
  }
  previous=g
  for(const [i,jewel] of display.jewels.entries()){
    const turn=g.order?.indexOf(i)??-1
    jewel.visible=turn<0||g.step<=turn*2+1
    jewel.rotation.y=now*.0015
    display.lights[i].visible=turn>=0&&g.step>turn*2
  }
  for(const {arrow,i,stone} of display.markers){
    // Only the light holder is shown which lamp is next; the collector goes by the burning one.
    arrow.visible=!g.won&&(stone===null?(back||(!g.crew?.[i]&&mine<0)):team&&mine===0&&i===0&&g.step%2===0&&g.step<finish&&stone===stoneAt(g))
    arrow.position.y=2.35+.19*Math.sin(now*.005)
  }
  if(!w.net.online)return 'Oota ühendust · X lahku'
  if(g.won)return 'Oota uut mängu '+left+' s · rööv õnnestus · X lahku'
  if(!team){
    if(mine>=0)return 'Oota paarilist, oled '+roles[mine].toLowerCase()+(w.members.length===1?' · arvuti tuleb '+Math.max(1,Math.ceil((wait-waited(g,now))/1000))+' s pärast':' · '+left+' s')+' · X lahku'
    choose(g)
    return 'Vali roll: vasak ring on valgustaja, parem koguja · X lahku'
  }
  if(mine<0){
    if(withBot(g))choose(g)
    return (withBot(g)?'Mine arvuti ringi, seal on vaba roll: '+roles[g.crew.indexOf(BOT)].toLowerCase():'Oota, praegu mängivad '+w.name(g.crew[0])+' ja '+w.name(g.crew[1]))+' · '+left+' s · X lahku'
  }
  if(back){
    const partner=w.others.find(q=>q.id===g.crew[1-mine])
    const ready=withBot(g)?now-g.at>=pace:partner&&near(partner,gates[1-mine])
    if(near(w.p,gates[mine])&&ready)act('Põgenege koos','exit')
    return 'Jookse tagasi oma stardiringi, paariline ka · aega '+left+' s · X lahku'
  }
  const i=g.step%2,n=Math.floor(g.step/2)
  if(mine===i)for(const [k,q] of stones.entries())if(near(w.p,{x:gates[i].x,z:q.z}))act((i?'Võta kristall':'Süüta tuli')+' · '+q.name,'stone'+k)
  const what=mine===i?i?'Võta kristall, mille tuli põleb':'Süüta '+stones[stoneAt(g)].name.toLowerCase():i?'Oota, paariline läheb kristalli järele':'Oota, kuni paariline süütab tule'
  return what+' · '+(n+1)+'/3 · aega '+left+' s · X lahku'
}
const choose=g=>gates.forEach((q,i)=>{if((!g.crew?.[i]||g.crew[i]===BOT)&&near(w.p,q))act('Vali roll · '+roles[i],'join'+i)})
export const busy=()=>{const g=live(w.state,w.now());return !g.won&&!!g.crew?.every(Boolean)&&role(g,w.net.id)>=0}
export function exit(){w=display=previous=mate=null}
