// B1336: how tense the game is, once a frame, for the music style 'auto' (music.js): the wanted level, a shot, a
// blast or a clang heard near by, a blow, a knock-down or a crime of the player's, the speed in a vehicle and low
// health. mood-rules.js turns that into a tension that rises fast and settles slowly.
import {tension,follow} from './mood-rules.js'
import * as sound from './sound.js'
import {feel} from './music.js'
import {onFrame,onSetup,testApi,p,stats,w,net} from './game.js'

let now=NaN,heardAt=-Infinity,count=-1,last={}
// Weapons heard (sound.js counts only those loud enough to hear) and blows, knock-downs and crimes of the player.
const fights=s=>s.shots+s.pops+s.clangs+s.booms
const rough=new Set(['crime','npc','officer','down','floored'])
onSetup(()=>w.events.addEventListener('deed',e=>{if(rough.has(e.detail.kind))heardAt=net.now()/1000}))
onFrame(507,dt=>{
  const s=sound.status(),n=fights(s),t=net.now()/1000
  if(count>=0&&n>count)heardAt=t
  count=n
  const moving=p.room==='city'&&(p.ride||p.seat)
  last={wanted:w.wanted||0,fight:t-heardAt,speed:moving?p.speed||0:null,health:stats.health??100}
  now=follow(now,tension(last),dt)
  feel(now)
},{turn:true})
testApi({mood:{get tension(){return now},get inputs(){return last}}})
