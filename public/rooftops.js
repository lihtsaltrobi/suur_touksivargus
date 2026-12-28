// B1026: climb the roofs of the old town and a song (B1935: Smilers, by permission) plays quietly under the other
// sounds, fading away on the street; the game's own tune fills in when the file does not load. The settings (H, Heli) swap it for a song from the player's own computer, kept in this browser only.
import {onRoof,fade,hold,step,events,refuse,tune} from './rooftops-rules.js'
import {stageBus} from './stage-audio.js'
import {musicVolume} from './music.js'
import {audio} from './sound.js'
import {toast} from './hud.js'
import {setting} from './settings-list.js' // B2040
import {fact,note,actions,action} from './window-ui.js'
import {G,onFrame,testApi,p,w,net,town,down,seldom} from './game.js'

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
  const why=refuse(file);if(why){toast(why);return why}
  load(file)
  try{await done((await store('readwrite')).put(file,'own'))}catch{toast('Lugu mängib kuni lehe sulgemiseni, brauser ei luba seda salvestada');return ''}
  toast('Katuselugu · '+own.name);return ''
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
  if(level>.5&&!told&&!own){told=true;toast('Vanalinna katused · oma loo saad valida ☰ → Seaded → Heli')}
  const file=own||(level>0||given)&&gift()
  if(own&&given&&!given.el.paused)given.el.pause()
  if(file&&(file===own||file.ready)){if(bus.gain)bus.quiet();playFile(file)}
  else if(level>0)bus.play(song,level,net.now()/1000)
  else if(bus.gain)bus.quiet()
  if(level<=0&&!afoot)return seldom
})
// B2040: its lines in the settings: what plays, and a file of the player's own instead.
const input=()=>{const i=document.createElement('input');i.type='file';i.accept='audio/*';i.hidden=true;i.id='roofSongFile';return i}
setting({id:'roofSong',tab:'heli',order:50,kept:'Oma lugu katustel jäi alles.',lines(win){
  const file=input(),again=async work=>{const why=await work;if(win.body.contains(file)){win.draw();if(why)win.help(why)}}
  file.onchange=()=>again(keep(file.files[0]))
  return [fact('Lugu katustel',own?own.name:tune.name),
    note('Mängib vanalinna katustel. Oma fail jääb ainult sinu brauserisse.'),file,
    actions(action(own?'Vali teine lugu':'Vali oma lugu',()=>file.click()),own&&action('Tagasi katuste loo juurde',()=>again(drop())))]
}})
// Before the welcome screen, so that its settings know the player's own song too.
async function kept(){try{load(await done((await store('readonly')).get('own')))}catch{}}
if(typeof indexedDB!=='undefined')kept()
testApi({rooftops:{get level(){return level},get own(){return own&&{name:own.name,playing:!own.el.paused,at:own.el.currentTime,gain:own.gain?.gain.value??0}},get given(){return given&&{ready:given.ready,failed:given.failed,playing:!given.el.paused,at:given.el.currentTime,gain:given.gain?.gain.value??0}},get gain(){return bus.gain},keep,drop}})
