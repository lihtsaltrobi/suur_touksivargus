// B1065: on skis or a snowboard (ski.js skiing) a song plays quietly under the other sounds and fades away when the
// run ends (andres #19912). The file is not in git: the server serves it from its media folder (/media/ski.mp3, B1522's
// way for files that may not be in the public repository). A missing file is asked for once and then left alone, and
// the slope stays quiet. Through the game's master gain, so V mutes it and the music volume scales it.
import {skiing,song as tune,songLevel as fadeTo} from './ski.js'
import {musicVolume} from './music.js'
import * as sound from './sound.js'
import {onFrame,testApi,p,w,seldom} from './game.js'

const music={state:'idle',buffer:null,ctx:null,src:null,gain:null,level:0}
function load(ctx){
  music.state='loading'
  fetch(tune.url).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&ctx.decodeAudioData(b))
    .then(buf=>{music.buffer=buf||null;music.state=buf?'ready':'missing'}).catch(()=>{music.state='missing'})
}
function stop(){
  if(!music.src)return
  const {src,gain}=music;music.src=null
  try{src.stop()}catch{}
  src.disconnect();gain.disconnect()
}
onFrame(641,dt=>{
  const on=p.room==='city'&&!w.game&&skiing(p.ride)
  music.level=fadeTo(music.level,on,Math.min(dt,.5))
  const live=sound.outside()
  if(!live||music.level<=0){stop();return on?undefined:seldom}
  if(music.state==='idle')load(live.ctx)
  if(music.state!=='ready')return
  if(music.src&&music.ctx!==live.ctx)stop()
  if(!music.src){
    // Each run starts the song from its beginning.
    const {ctx,master}=live,src=ctx.createBufferSource(),gain=ctx.createGain()
    src.buffer=music.buffer;src.loop=true;gain.gain.value=0;src.connect(gain).connect(master);src.start()
    Object.assign(music,{ctx,src,gain})
  }
  music.gain.gain.setTargetAtTime(music.level*musicVolume(),music.ctx.currentTime,.1)
})
testApi({skiMusic:{get state(){return music.state},get playing(){return !!music.src},get level(){return music.level}}})
