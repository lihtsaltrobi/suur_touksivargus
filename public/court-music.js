// B1522: a quiet song by a small place's basketball court (court-music-rules.js), louder on the court and gone a
// little way off. The file is not in git: the server has it in its media folder (server/media.mjs). A missing file is
// asked for once and then left alone, and the court stays quiet. Through the game's master gain, so V mutes it and the
// music volume scales it.
import {song,nearest,loudness,towards,fetchAt} from './court-music-rules.js'
import {musicVolume} from './music.js'
import * as sound from './sound.js'
import {onFrame,testApi,p,w,afar} from './game.js'

const music={state:'idle',buffer:null,ctx:null,src:null,gain:null,level:0}
function load(ctx){
  music.state='loading'
  fetch(song.url).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&ctx.decodeAudioData(b))
    .then(buf=>{music.buffer=buf||null;music.state=buf?'ready':'missing'}).catch(()=>{music.state='missing'})
}
function stop(){
  if(!music.src)return
  const {src,gain}=music;music.src=null
  try{src.stop()}catch{}
  src.disconnect();gain.disconnect()
}
onFrame(642,dt=>{
  const d=p.room==='city'&&!w.game?nearest(p.x,p.z):Infinity
  if(d>fetchAt&&!music.level){stop();return afar(d,fetchAt)}
  const live=sound.outside()
  if(!live){stop();music.level=0;return}
  if(music.state==='idle')load(live.ctx)
  if(music.state!=='ready')return
  music.level=towards(music.level,loudness(d),Math.min(dt,.5))
  if(music.level<=0||music.src&&music.ctx!==live.ctx)stop()
  if(music.level<=0)return
  if(!music.src){
    const {ctx,master}=live,src=ctx.createBufferSource(),gain=ctx.createGain()
    src.buffer=music.buffer;src.loop=true;gain.gain.value=0;src.connect(gain).connect(master);src.start()
    Object.assign(music,{ctx,src,gain})
  }
  music.gain.gain.setTargetAtTime(music.level*musicVolume(),music.ctx.currentTime,.1)
})
testApi({courtMusic:{get state(){return music.state},get playing(){return !!music.src},get level(){return music.level}}})
