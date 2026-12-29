// B2205: the microphone and the sound of a voice that came through the server, for voicechat.js and the settings' test
// (voice-settings.js). The microphone is open from ask() to shut(), and nothing else opens it; no sound is kept.
import {slower,decode,loudness,FRAME} from './voice-codec.js'

// Which one, by the browser's own id for this site; '' is the computer's default.
let chosen=''
try{chosen=localStorage.getItem('microphone')||''}catch{}
export const microphone=()=>chosen
export function pickMicrophone(id){chosen=id||'';try{chosen?localStorage.setItem('microphone',chosen):localStorage.removeItem('microphone')}catch{}}
// [[id,name]…]. A browser names them only after the microphone has been allowed once.
export async function microphones(){
  const list=await navigator.mediaDevices?.enumerateDevices?.().catch(()=>[])||[]
  return list.filter(d=>d.kind==='audioinput'&&d.deviceId&&!['default','communications'].includes(d.deviceId)).map(d=>[d.deviceId,d.label])
}

const whys={NotAllowedError:'refused',SecurityError:'refused',NotFoundError:'missing',OverconstrainedError:'missing',NotReadableError:'busy',AbortError:'busy'}
let asking=null
// {stream} or {why}: 'insecure', 'refused', 'missing' or 'busy'. Asked again before the first answer, it is the same question.
export function ask(){
  const m=navigator.mediaDevices
  if(!m?.getUserMedia)return Promise.resolve({why:'insecure'})
  const audio={echoCancellation:true,noiseSuppression:true,autoGainControl:true,...chosen&&{deviceId:{ideal:chosen}}}
  return asking??=m.getUserMedia({audio,video:false}).then(stream=>({stream}),e=>({why:whys[e?.name]||'busy'})).finally(()=>{asking=null})
}
export const shut=stream=>{for(const t of stream?.getTracks()||[]){t.onended=null;t.stop()}}

const loaded=new WeakMap()
const load=ctx=>{let l=loaded.get(ctx);if(!l){l=ctx.audioWorklet.addModule(new URL('./voice-worklet.js',import.meta.url));loaded.set(ctx,l);l.catch(()=>loaded.delete(ctx))}return l}
const soft=(ctx,hz)=>{const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=hz;f.Q.value=.6;return f}
// Where a page can play a voice from the server (net.js tells the server so).
export const canHear=()=>!!(globalThis.isSecureContext&&globalThis.AudioWorkletNode)

// The microphone's sound in frames of 40 ms: each(frame, level 0 to 1). It has a context of its own, for the game's is
// asleep while its sound is off, and one may talk then too. Returns {stop()}.
let own=null
export function capture(stream,each){
  let live=true,src,node
  const stop=()=>{
    if(!live)return
    live=false
    if(node){node.port.onmessage=null;node.port.postMessage(null);node.disconnect();src.disconnect()}
    own?.suspend().catch(()=>{})
  }
  const ready=(async()=>{
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext
    own??=new AC({latencyHint:'interactive'})
    own.resume().catch(()=>{}) // not waited for: Safari answers only once the microphone is open
    await load(own)
    if(!live)return
    own.resume().catch(()=>{})
    const down=slower(own.sampleRate),quiet=own.createGain()
    src=own.createMediaStreamSource(stream);quiet.gain.value=0
    node=new AudioWorkletNode(own,'voice-in',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'})
    const full=frame=>each(frame,loudness(frame))
    node.port.onmessage=({data})=>{if(live)down.push(data,full)}
    // Safari runs only what leads to the speakers: it does, in silence.
    src.connect(node);node.connect(quiet);quiet.connect(own.destination)
  })()
  ready.catch(e=>{console.warn('voice: no sound from the microphone for the server',e?.message);stop()})
  return {stop,ready}
}

// A voice out of frames: .out is what to connect on; play(bytes, at) takes one frame, last() says that the key is up.
export async function player(ctx){
  await load(ctx)
  const node=new AudioWorkletNode(ctx,'voice-out',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1]}),out=soft(ctx,7000)
  node.connect(out)
  return {ctx,out,
    play(bytes,at){const f=new Float32Array(FRAME);decode(bytes,at,f);node.port.postMessage(f,[f.buffer])},
    last(){node.port.postMessage('last')},
    state:()=>new Promise(r=>{node.port.onmessage=({data})=>r(data);node.port.postMessage('state')}), // for the checks
    close(){node.port.postMessage(null);node.disconnect();out.disconnect()}}
}
