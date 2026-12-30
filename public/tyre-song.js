// B2291: the song of a car that has had its tyres changed (tyre-song-rules.js, server/msg/tyres.mjs): in the car itself through the
// game's own sound, from others' cars through the street's (duller in a cabin, sound.js), all at the same bar by the shared clock.
// The server says once that a song began or stopped, on the car's ride entry; nothing else is sent. The file is fetched the first time
// it is needed, and a file that does not load is left alone.
import {song,placeOf,drift,slack,loud,outsideLevel,highs,choose} from './tyre-song-rules.js'
import {audio,outside} from './sound.js'
import {musicVolume} from './music.js'
import {quietBus} from './stage-audio.js'
import {pan,behind} from './tourists-rules.js'
import {shut} from './cabin-rules.js'
import {sharedList} from './shared-list.js'
import {setting} from './settings-list.js'
import {offer} from './pad-extras.js'
import {toast} from './hud.js'
import {T} from './art.js'
import {G,onFrame,onKey,testApi,p,w,net,camera} from './game.js'

const kept='carSongs',read=()=>{try{return localStorage.getItem(kept)!=='off'}catch{return true}}
let others=read(),next=0,told=0
const voices=new Map(),near=[],look=new T.Vector3(),rides=sharedList('ride:')
const track={state:'idle',buffer:null}
export const fetchSong=()=>{
  const a=audio();if(!a||track.state!=='idle')return
  track.state='loading'
  fetch(song.file).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&a.ctx.decodeAudioData(b)).then(b=>{track.buffer=b||null;track.state=b?'ready':'missing'}).catch(()=>{track.state='missing'})
}
const long=()=>Math.min(song.to??Infinity,track.buffer.duration)-song.from
// The song on the player's own car: undefined none, 0 off, else when it began.
export const mine=()=>p.ride&&G.rideId&&p.room==='city'&&!w.game?net.state['ride:'+G.rideId]?.song:undefined

function stop(id){
  const v=voices.get(id);if(!v)return
  voices.delete(id)
  try{v.gain.gain.setTargetAtTime(0,v.ctx.currentTime,.06)}catch{}
  setTimeout(()=>{try{v.src.stop()}catch{};for(const n of [v.src,v.low,v.gain,v.side])n.disconnect()},400)
}
function play(id,start,out,inside){
  const {ctx,master}=out,now=net.now(),src=ctx.createBufferSource(),low=ctx.createBiquadFilter(),gain=ctx.createGain(),side=ctx.createStereoPanner()
  src.buffer=track.buffer;src.loop=true;src.loopStart=song.from;src.loopEnd=song.from+long()
  low.type='lowpass';low.frequency.value=20000;gain.gain.value=0
  src.connect(low);low.connect(gain);gain.connect(side);side.connect(master)
  const at=ctx.currentTime+Math.max(0,start-now)/1000,from=placeOf(now,start,song,track.buffer.duration)
  src.start(at,from)
  const v={src,low,gain,side,ctx,start,inside,at,from};voices.set(id,v);return v
}
const heardAt=v=>song.from+(v.from-song.from+Math.max(0,v.ctx.currentTime-v.at))%long()
function sound(id,start,level,{inside=true,cabin=false,x=0,z=0}={}){
  const out=inside?audio():outside()
  if(!out||!(level>0))return stop(id)
  let v=voices.get(id)
  // Another beginning, another way in, or a clock that has moved: again at the right place.
  if(v&&(v.start!==start||v.inside!==inside||v.ctx!==out.ctx||Math.abs(drift(heardAt(v),placeOf(net.now(),start,song,track.buffer.duration),long()))>slack)){stop(id);v=null}
  v||=play(id,start,out,inside)
  const t=v.ctx.currentTime
  v.low.frequency.setTargetAtTime(inside?20000:highs(cabin),t,.1)
  let turn=0
  if(!inside){camera.getWorldDirection(look);turn=pan(look.x,look.z,x-p.x,z-p.z);level*=behind(look.x,look.z,x-p.x,z-p.z)}
  v.gain.gain.setTargetAtTime(level,t,.12);v.side.pan.setTargetAtTime(turn,t,.1)
}
const driver=id=>{for(const q of net.players)if(q.id===id)return q;return null}
const heard=new Set()
onFrame(641,()=>{
  if(G.elapsed<next&&G.elapsed>next-1)return
  next=G.elapsed+.1
  const own=mine(),city=p.room==='city'&&!w.game
  G.carSong=own===undefined?'':own?'on':'off'
  if(own>0&&own!==told&&net.now()>=own){told=own;if(net.now()-own<3000)toast('♪ '+song.title+' · lugu sisse ja välja: '+(document.body.classList.contains('touch')?'nupp „Lugu“':'Y'))}
  heard.clear()
  if(city&&!(own>0&&p.wear!==3)&&others)choose(rides(net.state),driver,p,{seat:p.seat?.with??null,shut},near);else near.length=0
  const playing=own>0&&p.wear!==3
  if((playing||near.length)&&track.state==='idle')fetchSong()
  if(track.state==='ready'){
    const volume=musicVolume()
    if(playing){heard.add(G.rideId);sound(G.rideId,own,loud*volume)}
    for(const c of near){heard.add(c.id);sound(c.id,c.start,(c.inside?loud:outsideLevel(c.d,c.shut))*volume,{inside:c.inside,cabin:c.shut,x:c.x,z:c.z})}
  }
  for(const id of voices.keys())if(!heard.has(id))stop(id)
  quietBus('car-song',voices.size>0&&(playing||!!near[0]?.inside)) // the game's own music waits
})
export function turn(on=!(mine()>0)){
  if(mine()===undefined)return false
  if(!net.online)toast('Ühendus puudub');else{net.send({tyres:{song:on}});if(!on)toast('Lugu on väljas')}
  return true
}
// Y in a car; on foot it calls the rescue helicopter (keys.js).
onKey(49.5,e=>{if(e.code==='KeyY'&&mine()!==undefined)return e.repeat||turn()})
offer('KeyY',()=>G.carSong&&(G.carSong==='on'?'Lugu autos välja':'Lugu autos sisse'))
setting({id:'carSongs',tab:'heli',order:45,name:'Teiste autode lood',help:'Lugu, mis kostab teiste mängijate autodest. Oma autos lülitab loo sisse ja välja Y.',
  now:()=>others,pick:on=>{others=on;try{localStorage.setItem(kept,on?'on':'off')}catch{}},reset:()=>{others=true;try{localStorage.removeItem('carSongs')}catch{}}})
testApi({tyreSong:{song,track,get others(){return others},turn,get mine(){return mine()},
  get playing(){return [...voices].map(([id,v])=>({id,at:heardAt(v),want:placeOf(net.now(),v.start,song,track.buffer.duration),gain:v.gain.gain.value,highs:v.low.frequency.value,inside:v.inside}))}}})
