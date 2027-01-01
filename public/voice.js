// B1517: the spoken lines, voiced by Chatterbox Estonian (tools/voice-gen.py → voice/<id>.ogg). Whatever shows words in
// someone's mouth (talk bubble, sprite bubbles over heads, toasts quoting someone, dialogue boxes) calls speak() in
// voice-rules.js; this plays the clip from where the speaker stands: quiet, fading with distance, three at most. Only
// ids in voice/ids.json are asked for (the server lists the clips it has, server/voice.mjs), and a clip not made yet is a silent no. Muted (V): sound.audio() is null.
import {voicePlayer,voiceSink,voiceGain} from './voice-rules.js'
import * as sound from './sound.js'
import {T} from './art.js'
import {entryOf} from './folk.js'
import {onSetup,onFrame,seldom,testApi,camera} from './game.js'

const browser=typeof window!=='undefined'&&typeof fetch==='function'
let player=null
// Who says it: a bubble's speaker is what it floats over, and somebody of folk.js is one, whichever part of the figure is named.
function speaker(o){
  if(o?.userData?.voice)return o.userData.voice // B2365: figures with one voice object never speak at once: the later line cuts the other's
  if(o?.isSprite)o=o.parent
  for(let q=o;q?.isObject3D;q=q.parent){const e=entryOf.get(q);if(e)return e}
  return o||null
}
// Where it is heard from. B2308: three.js needs a vector of its own here; a plain {x,y,z} threw, and whatever a figure said was silent.
const where=new T.Vector3()
export function placeOf(o){
  if(o?.getWorldPosition){o.getWorldPosition(where);return {x:where.x,y:where.y,z:where.z}}
  return o&&Number.isFinite(o.x)?{x:o.x,y:Number.isFinite(o.y)?o.y:undefined,z:o.z}:null
}
// The clips there are, also for the pairs' talks (chats.js); empty until the list has come.
export const recorded=new Set()
function setup(){
  if(!browser||player)return
  const ids=recorded,ears={x:0,y:0,z:0}
  fetch('voice/ids.json').then(r=>r.ok?r.json():[]).then(list=>{for(const i of list)ids.add(i)}).catch(()=>{})
  player=voicePlayer({
    ids,
    audio:sound.audio,
    ears:()=>{if(camera)Object.assign(ears,{x:camera.position.x,y:camera.position.y,z:camera.position.z});return ears},
    async load(id){
      const a=sound.audio()
      if(!a)return null
      const r=await fetch('voice/'+id+'.ogg')
      return r.ok?await a.ctx.decodeAudioData(await r.arrayBuffer()):null
    },
    play(buffer,gain,at,{ctx,speech},wait=0){
      const src=ctx.createBufferSource(),g=ctx.createGain()
      src.buffer=buffer;g.gain.value=gain;src.connect(g)
      let pan=null
      if(at){
        pan=ctx.createPanner()
        pan.panningModel='HRTF';pan.distanceModel='linear';pan.rolloffFactor=0 // voiceGain says how loud
        if(pan.positionX){pan.positionX.value=at.x;pan.positionY.value=at.y??0;pan.positionZ.value=at.z}else pan.setPosition(at.x,at.y??0,at.z)
        g.connect(pan);pan.connect(speech)
      }else g.connect(speech)
      let over=false;src.onended=()=>{over=true}
      src.start(wait?ctx.currentTime+wait:0)
      return {stop(){try{src.stop()}catch{}over=true},done:()=>over,pan,g}
    }
  })
  voiceSink((text,o,who)=>{player.say(text,placeOf(o),who||speaker(o),o?.getWorldPosition?o:null)})
}
onSetup(setup)
// B2352: who walks or drives while speaking is heard from where they are now, not from where they began.
const live=(a,v)=>{if(a)a.value=v}
onFrame(512.3,()=>{
  const l=player?.playing;if(!l?.length)return seldom
  for(let i=0;i<l.length;i++){
    const q=l[i];if(!q.of||!q.of.parent||!camera)continue
    q.of.getWorldPosition(where);const gain=voiceGain(Math.hypot(where.x-camera.position.x,where.y-camera.position.y,where.z-camera.position.z))
    for(let k=0;k<q.run.length;k++){const r=q.run[k];if(!r.pan)continue;live(r.pan.positionX,where.x);live(r.pan.positionY,where.y);live(r.pan.positionZ,where.z);r.g.gain.value=gain}
  }
})
testApi({clips:{stats:()=>player?.stats,playing:()=>player?.playing.filter(q=>!q.done()).map(q=>q.key),say:(t,at)=>player?.say(t,at)}})
