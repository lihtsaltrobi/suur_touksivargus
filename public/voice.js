// B1517: the spoken lines, voiced by Chatterbox Estonian (tools/voice-gen.py → voice/<id>.ogg). Whatever shows words in
// someone's mouth (talk bubble, sprite bubbles over heads, toasts quoting someone, dialogue boxes) calls speak() in
// voice-rules.js; this plays the clip from where the speaker stands: quiet, fading with distance, three at most. Only
// ids in voice/ids.json are asked for (the server lists the clips it has, server/voice.mjs), and a clip not made yet is a silent no. Muted (V): sound.audio() is null.
import {voicePlayer,voiceSink} from './voice-rules.js'
import * as sound from './sound.js'
import {onSetup,testApi,camera} from './game.js'

const browser=typeof window!=='undefined'&&typeof fetch==='function'
let player=null
// The clips there are, also for the pairs' talks (chats.js); empty until the list has come.
export const recorded=new Set()
function setup(){
  if(!browser||player)return
  const ids=recorded,ears={x:0,y:0,z:0},where={x:0,y:0,z:0}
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
    play(buffer,gain,at,{ctx,speech}){
      const src=ctx.createBufferSource(),g=ctx.createGain()
      src.buffer=buffer;g.gain.value=gain;src.connect(g)
      if(at){
        const pan=ctx.createPanner()
        pan.panningModel='HRTF';pan.distanceModel='linear';pan.rolloffFactor=0 // voiceGain says how loud
        if(pan.positionX){pan.positionX.value=at.x;pan.positionY.value=at.y??0;pan.positionZ.value=at.z}else pan.setPosition(at.x,at.y??0,at.z)
        g.connect(pan);pan.connect(speech)
      }else g.connect(speech)
      let over=false;src.onended=()=>{over=true}
      src.start()
      return {stop(){try{src.stop()}catch{}over=true},done:()=>over}
    }
  })
  voiceSink((text,o)=>{
    let at=null
    if(o?.getWorldPosition){o.getWorldPosition(where);at={x:where.x,y:where.y,z:where.z}}
    else if(o&&Number.isFinite(o.x))at={x:o.x,y:Number.isFinite(o.y)?o.y:undefined,z:o.z}
    player.say(text,at,(o?.isSprite?o.parent:o)||null) // a bubble's speaker is what it floats over
  })
}
onSetup(setup)
testApi({voice:{stats:()=>player?.stats,say:(t,at)=>player?.say(t,at)}})
