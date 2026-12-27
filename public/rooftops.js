// B1026: climb the roofs of the old town and a song (B1935: Smilers, by permission) plays quietly under the other
// sounds, fading away on the street; the game's own tune fills in when the file does not load. The H panel swaps it for a song from the player's own computer, kept in this browser only.
import {onRoof,fade,hold,step,events,refuse,tune} from './rooftops-rules.js'
import {stageBus} from './stage-audio.js'
import {musicVolume} from './music.js'
import {audio} from './sound.js'
import {toast} from './hud.js'
import {G,onSetup,onFrame,testApi,p,w,net,town,down,seldom} from './game.js'

const bus=stageBus('rooftops',.5),song={key:'rooftops',from:0,step,events}
const loud=.4 // a recorded song is mastered far louder than the game's own sounds
let level=0,since=hold,own=null,given=null,told=false

// The one file sits in the browser's own database.
const store=mode=>new Promise((ok,no)=>{
  const r=indexedDB.open('rooftops',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('song');r.onerror=()=>no(r.error)
  r.onsuccess=()=>ok(r.result.transaction('song',mode).objectStore('song'))
})
const done=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
function load(file){
  if(own){own.el.pause();own.gain?.disconnect();URL.revokeObjectURL(own.el.src);own=null}
  if(!file)return
  const el=new Audio(URL.createObjectURL(file));el.loop=true
  own={el,name:file.name||'Oma lugu',gain:null,ctx:null}
}
async function keep(file){
  const why=refuse(file);if(why){toast(why);return false}
  load(file)
  try{await done((await store('readwrite')).put(file,'own'))}catch{toast('Lugu mängib kuni lehe sulgemiseni, brauser ei luba seda salvestada');return true}
  toast('Katuselugu · '+own.name);return true
}
async function drop(){load(null);try{await done((await store('readwrite')).delete('own'))}catch{}}

// B1935: the song of the roofs, asked for the first time somebody stands on one; a failed load leaves the tune.
function gift(){
  if(given)return given
  const el=new Audio();el.loop=true;el.preload='auto'
  given={el,name:tune.name,gain:null,ctx:null,ready:false,failed:false}
  el.addEventListener('canplay',()=>{given.ready=true})
  el.addEventListener('error',()=>{given.ready=false;given.failed=true})
  el.src=tune.file
  return given
}
// Through the game's master gain, so V mutes it and the music volume scales it.
function playFile(own){
  const a=audio(),{el}=own
  if(!a||level<=0){if(!el.paused)el.pause();return}
  if(own.ctx!==a.ctx){
    own.ctx=a.ctx;own.gain=a.ctx.createGain();own.gain.gain.value=0
    a.ctx.createMediaElementSource(el).connect(own.gain).connect(a.master)
  }
  own.gain.gain.setTargetAtTime(level*loud*musicVolume(),a.ctx.currentTime,.1)
  if(el.paused)el.play().catch(()=>{})
}
onFrame(640,dt=>{
  const afoot=p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.bus&&!G.passenger&&!G.heli&&!G.boat&&!down()
  if(afoot&&onRoof({x:p.x,y:p.y,z:p.z,grounded:G.grounded,street:town.height(p.x,p.z)}))since=0
  else since=afoot?since+dt:hold
  level=fade(level,since,dt)
  if(level>.5&&!told&&!own){told=true;toast('Vanalinna katused · oma loo saad valida ☰ → Juhtimine')}
  const file=own||(level>0||given)&&gift()
  if(own&&given&&!given.el.paused)given.el.pause()
  if(file&&(file===own||file.ready)){if(bus.gain)bus.quiet();playFile(file)}
  else if(level>0)bus.play(song,level,net.now()/1000)
  else if(bus.gain)bus.quiet()
  if(level<=0&&!afoot)return seldom
})
// The row in the H panel: pick a file, or go back to the game's tune.
export function chooser(box){
  if(!box)return
  const draw=()=>{
    box.replaceChildren('Vanalinna katustel mängib: '+(own?own.name:tune.name)+' ')
    const pick=document.createElement('input'),b=document.createElement('button')
    pick.type='file';pick.accept='audio/*';pick.hidden=true;pick.id='roofSongFile'
    pick.onchange=async()=>{await keep(pick.files[0]);draw()}
    b.type='button';b.textContent=own?'Vali teine lugu':'Vali oma lugu';b.onclick=()=>pick.click();box.append(pick,b)
    if(own){const x=document.createElement('button');x.type='button';x.textContent='Tagasi katuste loo juurde';x.onclick=async()=>{await drop();draw()};box.append(' ',x)}
    const note=document.createElement('small');note.textContent=' Fail jääb ainult sinu brauserisse.';box.append(note)
  }
  draw()
}
onSetup(async()=>{
  w.roofSong=chooser
  try{load(await done((await store('readonly')).get('own')))}catch{}
})
testApi({rooftops:{get level(){return level},get own(){return own&&{name:own.name,playing:!own.el.paused,at:own.el.currentTime,gain:own.gain?.gain.value??0}},get given(){return given&&{ready:given.ready,failed:given.failed,playing:!given.el.paused,at:given.el.currentTime,gain:given.gain?.gain.value??0}},get gain(){return bus.gain},keep,drop}})
