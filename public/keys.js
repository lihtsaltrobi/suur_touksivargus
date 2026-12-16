// The keyboard: cheat codes, then the game keys.

import {weapons,buyRounds} from './weapons.js'
import {watchCheats,applyCheat,applyMotherlode} from './cheat.js'
import {recharge} from './pop-rules.js'
import {toast} from './hud.js'
import {skiing} from './ski.js'
import {G,p,stats,w,net,ui,cab,help,jobs,fares,phoneApp,slope,talk,copter,down} from './game.js'
import {armed,gun,throwGrenade} from './weapons-play.js'
import {exit} from './rooms.js'
import {dismount,pickup} from './rides.js'
import {blow} from './melee.js'
import {locked,releaseMouse} from './input.js'
const {keys}=G

let takeCheat
export function setupKeys(){
  takeCheat=watchCheats({
    hesoyam:()=>{applyCheat(stats,p);toast('HESOYAM · +€250 000')},
    motherlode:()=>{applyMotherlode(stats);toast('MOTHERLODE · +€100 000')}
  })
  window.onkeydown=e=>{
    if(e.repeat)return
    if(e.code==='Escape'&&locked()){releaseMouse();return}
    const plain=!ui.modal&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches?.('input,textarea,select')
    if(plain&&takeCheat(e.key.toLowerCase(),()=>pressKey(e)))return
    pressKey(e)
  }
  window.onkeyup=e=>{keys.delete(e.code);w.game?.release?.(e.code)}
}
let popReady=0
export function pressKey(e){
  if(phoneApp.key(e))return
  ui.key(e.code)
  if(ui.modal){releaseMouse();return}
  if(down())return
  if(copter.flying){
    if(e.code==='Digit6'||e.code==='KeyX')return copter.stop('Droon tuli tagasi')
    if(e.code==='KeyQ')return copter.drop()
    if(e.code==='Space')e.preventDefault()
    keys.add(e.code)
    return
  }
  if(!w.game&&!G.rescue){
    if(e.code==='KeyX'&&skiing(p.ride))return void slope.off()
    if(e.code==='KeyJ')return jobs.press()
    if(e.code==='KeyL')return fares.press()
    if(e.code==='KeyY'&&!p.ride&&!p.seat&&!p.carry&&!G.passenger&&!p.swimming)return help.call()
    if(e.code==='KeyX'&&!cab.riding)jobs.cancel()
    if(e.code==='KeyE'&&p.ride&&G.action?.key==='U')return dismount()
  }
  if(e.code==='KeyP'&&!w.game){
    if(!net.online)return toast('Ühendus puudub')
    if(!p.changing)net.send({toggleChill:true})
    return
  }
  if(e.code==='KeyG'&&!w.game&&!p.carry&&!p.ride&&!p.seat&&G.grounded){p.fall=net.now();net.update();return}
  keys.add(e.code)
  if(e.code==='KeyX')cab.riding?cab.leave():exit()
  if(e.code==='Space'&&!p.ride&&!p.swimming){
    e.preventDefault()
    if(G.grounded||G.air<.1&&G.vy<=0)G.vy=7.6
    else if(G.wall){G.vy=8;G.kick=9}
  }
  if(e.code==='KeyR'&&!w.game?.manifest.peaceful)buyRounds(stats,armed())
  if(!w.game&&!talk.busy&&/^Digit[1-4]$/.test(e.code)){
    const i=e.code[5]-1
    if(stats.owned.includes(i)){G.selected=i;w.fists=false}
    else toast(weapons[i].name+' · osta relvapoest')
  }
  if(!w.game&&e.code==='Digit5'&&!e.repeat&&!p.ride&&!p.seat&&!G.passenger&&!p.carry&&!G.rescue&&!talk.busy){
    if(p.chill)return toast('Rahulik režiim · P')
    if(!net.online)return toast('Ühendus puudub')
    const left=popReady-net.now()
    if(left>0)return toast('Mullibazooka · '+Math.ceil(left/1000)+' s')
    popReady=net.now()+recharge
    net.send({pos:p,pop:true});toast('Mullibazooka!');return
  }
  if(!w.game&&e.code==='KeyQ')throwGrenade()
  if(!w.game&&e.code==='Digit6'){
    // Movement keys held at launch belong to the walk, not to the drone.
    if(copter.launch()){keys.clear();G.aimHeld=G.fireHeld=false}
  }
  if((e.code==='KeyB'||e.code==='Digit0')&&!w.game){
    w.fists=e.code==='Digit0'||!w.fists;G.aimHeld=G.fireHeld=false
    toast(w.fists?'Fists · click punch · right click or K kick · hold Z guard':gun().name)
  }
  if(e.code==='KeyK'&&w.fists)blow('kick')
  if(G.action&&e.code==='Key'+G.action.key){e.preventDefault();G.action.fn()}
  else if(!w.game&&e.code==='KeyF')pickup()
  else w.game?.key?.(e.code)
}
