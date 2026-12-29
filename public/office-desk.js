// B867: programming work at the office computers, as a hook. The panel is in desk.js.
import {desk} from './desk.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {p,distance,w,ui,net,onSetup,onPrompt,onKey,testApi} from './game.js'
import {releaseMouse} from './input.js'
import {gate} from './employ.js'
import {arcade} from './fps.js'
import {layer} from './pad-extras.js'
import {title} from './fps-rules.js'
import {skoorike} from './skoorike.js'
import {site} from './skoorike-rules.js'
import {score} from './scores.js'
import {track} from './job-registry.js'
import {office} from './job-list.js'
import {upstairs} from './office-rules.js'
import {desks} from './desk-rules.js'
import {spot} from './venues.js'

let work,retro,rating
// B2077: the same game on a machine at home (plugins/home/use.js).
export const arcadeMachine={open:()=>retro?.open(),close:()=>retro?.close(),get on(){return !!retro?.on}}
onSetup(()=>{
  retro=arcade({release:releaseMouse,score})
  rating=skoorike({ui,toast,sound,name:()=>w.p.name||''}) // B1589: a made-up 2005 rating site
  work=desk({w,toast,ui,sound,net,release:releaseMouse,gate,play:['Mängi · '+title,()=>retro.open()],apps:[['Sirvi · '+site,()=>rating.open()]]})
  net.onDesk=work.receive // B1566: answers from the server and Koodiabi 3000's news
  testApi({work,retro,skoorike:rating})
})
// B1881: the steps for the phone's Tööotsad.
track('desk',{step:()=>distance(office)>=25?{i:0,at:office}:upstairs(p.y)&&desks.some(q=>distance(spot(q))<2)?{i:2,at:null}:{i:1,at:null}})
// B1492: while Raudkoridor is on the screen it takes every key, before the bug report (5) and the phone (10),
// so WASD and the city's letters stay out of the city.
layer('retro',{walks:true,on:()=>!!retro?.on,el:()=>retro.menu,back:()=>retro.close(),turn:(x,y,dt)=>retro.turn(x*3*dt)})
onKey(3,e=>retro?.key(e))
// Before the wall spot (220), after the shopping errand (217).
onPrompt(218,()=>work.prompt())
