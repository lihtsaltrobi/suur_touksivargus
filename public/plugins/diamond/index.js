import {group,box,cyl,spire,sign,batch,ink,white} from '../../art.js'
import {along,spot} from '../../venues.js'
import {ping} from '../../sound.js'
import {gates,roles,stones,finish,live,role,target,near,prize} from './rules.js'
import {earn} from '../../earn.js'

export const manifest={name:'Teemandirööv',at:along(490,240),icon:'◆',color:0x42ebdb,peaceful:true}
const gold=0xffc246,mint=manifest.color,trim=[gold,mint]
let w,display,previous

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
  sign(g,'KAHEKESI   ·   75 s   ·   €'+prize+' MÕLEMALE',0,3,-9.24,8,.78,'#141b31','#ffcf59')
  sign(g,'VÄLJAPÄÄS',0,3.8,12.85,5,1).rotation.y=Math.PI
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
        sign(g,n+' · '+pad.name,side,.66,pad.z+.7,2.07,.42,'#131d33','#ffffff')
        if(!i)cyl(g,pad.color,side,1.49,pad.z,.7,.76,.7)
      }
      pads.push({x,z:pad.z,step:n?(n-1)*2+i:null,i})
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
  w=world;previous=null
  w.warp((w.net.id%3-1)*.64,8.9)
  w.net.onDiamondWin=()=>{
    earn(world.stats,prize,'diamond')
    world.toast('Teemandirööv õnnestus · +€'+prize)
    ping()
  }
  display=gallery()
}
function act(label,action){
  w.prompt('E',label,()=>{
    w.net.update()
    w.change({action},null,()=>{
      if(w&&!w.state.won)w.toast('Kontrolli oma ringi ja käigujärge')
    })
  })
}
export function tick(){
  const now=w.now(),g=live(w.state,now),mine=role(g,w.net.id),team=!!g.crew?.every(Boolean)
  const left=Math.ceil((g.until-now)/1000),back=g.step===finish
  if(previous?.crew&&!previous.won&&!g.crew)w.toast(previous.until<=now?'Aeg läbi · vali uuesti roll':'Paariline lahkus · vali uuesti roll')
  previous=g
  for(const [i,jewel] of display.jewels.entries()){
    jewel.visible=!(g.step>i*2+1)
    jewel.rotation.y=now*.0015
    display.lights[i].visible=g.step>i*2
  }
  for(const {arrow,i,step} of display.markers){
    arrow.visible=!g.won&&(step===null?(back||(!g.crew?.[i]&&mine<0)):team&&step===g.step)
    arrow.position.y=2.35+.19*Math.sin(now*.005)
  }
  if(!w.net.online)return 'Ootan ühendust · X lahku'
  if(g.won)return 'Teemandirööv õnnestus · uus mäng '+left+' s pärast · X lahku'
  if(!team){
    if(mine>=0)return roles[mine]+' · oota paarilist · '+left+' s · X lahku'
    gates.forEach((q,i)=>{if(!g.crew?.[i]&&near(w.p,q))act('Vali roll · '+roles[i],'join'+i)})
    return 'Vali roll ringis E-ga · vasakul valgustaja, paremal koguja · X lahku'
  }
  const clock=left+' s · '
  if(mine<0)return clock+'Mängivad '+w.name(g.crew[0])+' ja '+w.name(g.crew[1])+' · X lahku'
  if(back){
    const partner=w.others.find(q=>q.id===g.crew[1-mine])
    const ready=partner&&near(partner,gates[1-mine])
    if(near(w.p,gates[mine])&&ready)act('Põgenege koos','exit')
    return clock+roles[mine]+' · mõlemad tagasi oma stardiringi · E põgene · X lahku'
  }
  const i=g.step%2,n=Math.floor(g.step/2),stone=stones[n]
  if(mine===i&&near(w.p,target(g.step)))act((i?'Võta kristall':'Süüta tuli')+' · '+stone.name,'pad'+g.step)
  const goal=(n+1)+'/3 '+stone.name
  return clock+roles[mine]+' · '+goal+' · '+(mine!==i?'oota paarilist':i?'E võta kristall':'E süüta tuli')+' · X lahku'
}
export function exit(){w=display=previous=null}
