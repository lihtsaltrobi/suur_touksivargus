// B1518: push-to-talk voice chat with nearby players. Hold ˇ (Backquote, left of 1) or the 🎙 touch chip:
// the browser asks for the microphone on the first press only. While the key is held this player's snapshot
// says talk, others see a 🎙 over the head, and a WebRTC line opens to every player within 30 m in the same
// room (voicechat-rules.js decides whom and when; the server only relays the signalling, server/msg/voicechat.mjs).
// A listener hears the voice from the talker's figure, fading to nothing at 30 m, through the game's master
// gain, so the mute key (V) and a suspended sound silence it too. Lines close 10 s after letting go or beyond
// 40 m; the microphone is released with them. Nothing is recorded or stored.
import {T} from './art.js'
import {talk,iceServers,apart,voiceGain,outgoing,incoming,accepts} from './voicechat-rules.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,onSetup,onKey,onFrame,onUi,testApi,p,w,net} from './game.js'

const outs=new Map(),ins=new Map(),failed=new Map() // id → line; id → when its last line failed
const st={talking:false,mic:null,asking:null,let:-1e9}
const BOOST=2.5 // the master gain is .35 and a voice is quieter than the game's own sounds
let badge=null,micMaterial=null
const clock=()=>performance.now()
const send=o=>net.send({voice:o})
const rows=()=>net?.players||[]
const row=id=>rows().find(q=>q.id===id)

// The microphone, asked for on the first press; a refusal says so and the key does nothing until the next press.
function mic(){
  if(st.mic)return Promise.resolve(st.mic)
  if(!navigator.mediaDevices?.getUserMedia){toast('Hääljutt vajab mikrofoni ja turvalist (https) ühendust');return Promise.resolve(null)}
  st.asking??=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
    .then(s=>{st.mic=s;return s},()=>{toast('Mikrofoni ei lubatud · hääljutuks luba see brauseri aadressiribalt');return null})
    .finally(()=>{st.asking=null})
  return st.asking
}
const tracks=on=>{for(const t of st.mic?.getAudioTracks()||[])t.enabled=on}
function press(){
  if(st.talking||!net?.online)return
  st.talking=true
  mic().then(s=>{
    if(!s||!st.talking){st.talking=false;return}
    tracks(true);p.talk=true;net.update();show()
  })
}
function release(){
  if(!st.talking)return
  st.talking=false;st.let=clock()
  tracks(false);p.talk=undefined;net.update?.();show()
}
const speaking=()=>st.talking&&!!st.mic

// Candidates that come before the other side's description wait for it.
function remote(line,desc){
  return line.pc.setRemoteDescription(desc).then(()=>{line.ready=true;for(const c of line.pending.splice(0))line.pc.addIceCandidate(c).catch(()=>{})})
}
function candidate(line,c){if(line.ready)line.pc.addIceCandidate(c).catch(()=>{});else line.pending.push(c)}
function watch(line,close){
  line.pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(line.pc.connectionState)){failed.set(line.id,clock());close(line.id,true)}}
}

// The talker's line to one listener: it carries the microphone; silent (track disabled) between presses.
function openOut(id){
  const pc=new RTCPeerConnection({iceServers}),line={id,pc,pending:[],ready:false}
  outs.set(id,line)
  for(const t of st.mic.getAudioTracks())pc.addTrack(t,st.mic)
  pc.onicecandidate=e=>{if(e.candidate)send({to:id,talk:true,ice:e.candidate.toJSON()})}
  watch(line,closeOut)
  pc.createOffer().then(o=>pc.setLocalDescription(o))
    .then(()=>{if(outs.get(id)===line)send({to:id,talk:true,sdp:{type:'offer',sdp:pc.localDescription.sdp}})})
    .catch(()=>closeOut(id,true))
}
function closeOut(id,tell){
  const line=outs.get(id);if(!line)return
  outs.delete(id);line.pc.onconnectionstatechange=null;line.pc.close()
  if(tell)send({to:id,talk:true,bye:true})
}

// The listener's line from one talker: receive only, played from the talker's figure.
function openIn(id,offer){
  closeIn(id,false)
  const pc=new RTCPeerConnection({iceServers}),line={id,pc,pending:[],ready:false,stream:null,el:null,nodes:null,gain:0,d:Infinity}
  ins.set(id,line)
  pc.ontrack=e=>{
    line.stream=e.streams[0]||new MediaStream([e.track])
    // Chrome plays a remote stream into WebAudio only while a media element also holds it; this one stays muted.
    line.el=new Audio();line.el.muted=true;line.el.srcObject=line.stream;line.el.play?.().catch(()=>{})
  }
  pc.onicecandidate=e=>{if(e.candidate)send({to:id,talk:false,ice:e.candidate.toJSON()})}
  watch(line,closeIn)
  remote(line,offer).then(()=>pc.createAnswer()).then(a=>pc.setLocalDescription(a))
    .then(()=>{if(ins.get(id)===line)send({to:id,talk:false,sdp:{type:'answer',sdp:pc.localDescription.sdp}})})
    .catch(()=>closeIn(id,true))
}
function closeIn(id,tell){
  const line=ins.get(id);if(!line)return
  ins.delete(id);line.pc.onconnectionstatechange=null;line.pc.close()
  if(line.nodes){try{line.nodes.src.disconnect();line.nodes.gain.disconnect();line.nodes.pan.disconnect()}catch{}}
  if(line.el){line.el.srcObject=null;line.el=null}
  if(tell)send({to:id,talk:false,bye:true})
}

// Signalling from the server: talk true comes from a talker (to a line in ins), false from a listener (outs).
function receive(v){
  const id=v?.from;if(!Number.isSafeInteger(id))return
  if(v.talk){
    if(v.bye)return closeIn(id,false)
    if(v.sdp?.type==='offer'){
      if(!accepts(p,row(id)))return send({to:id,talk:false,bye:true})
      return openIn(id,v.sdp)
    }
    const line=ins.get(id);if(line&&v.ice)candidate(line,v.ice)
  }else{
    if(v.bye){failed.set(id,clock());return closeOut(id,false)} // refused or gone: not again for 5 s
    const line=outs.get(id);if(!line)return
    if(v.sdp?.type==='answer')remote(line,v.sdp).catch(()=>closeOut(id,true))
    else if(v.ice)candidate(line,v.ice)
  }
}

// Every frame: each heard voice comes from the talker's figure (its interpolated actor), at the loudness of
// voiceGain by the distance from this player. Built once sound runs; while muted or suspended it is silent.
const head=new T.Vector3()
function place(){
  const a=sound.audio()
  for(const line of ins.values()){
    const q=row(line.id),o=G.actors.get(line.id)
    if(o)o.getWorldPosition(head);else if(q)head.set(q.x,q.y,q.z)
    line.d=q?apart(p,{room:q.room,x:head.x,z:head.z}):Infinity
    line.gain=voiceGain(line.d)
    if(!a||!line.stream)continue
    if(line.nodes?.ctx!==a.ctx){
      const {ctx,speech}=a,src=ctx.createMediaStreamSource(line.stream),gain=ctx.createGain(),pan=ctx.createPanner()
      // The panner turns the voice to its direction; the gain above already holds its distance, as in sound.js.
      pan.panningModel='HRTF';pan.distanceModel='linear';pan.refDistance=talk.near;pan.maxDistance=talk.hear;pan.rolloffFactor=0
      gain.gain.value=0;src.connect(gain);gain.connect(pan);pan.connect(speech)
      line.nodes={ctx,src,gain,pan}
    }
    const {ctx,gain,pan}=line.nodes,y=head.y+1.6
    if(pan.positionX){pan.positionX.value=head.x;pan.positionY.value=y;pan.positionZ.value=head.z}else pan.setPosition(head.x,y,head.z)
    gain.gain.setTargetAtTime(line.gain*BOOST,ctx.currentTime,.05)
  }
}

// ~11 times a second: open and close lines, let the microphone go when idle, the HUD badge and touch chip.
function plan(){
  const now=clock(),others=rows().filter(q=>!(now-(failed.get(q.id)??-1e9)<5000))
  const {connect,close}=outgoing({me:{...p,id:net.id},others,open:outs.keys(),talking:speaking(),idleFor:now-st.let})
  for(const id of close)closeOut(id,true)
  for(const id of connect)openOut(id)
  for(const id of incoming({me:p,others:rows(),open:ins.keys()}))closeIn(id,true)
  if(!st.talking&&st.mic&&!outs.size&&now-st.let>=talk.idle){for(const t of st.mic.getTracks())t.stop();st.mic=null}
  G.voiceNear=rows().some(q=>q.id!==net.id&&apart(p,q)<=talk.connect)
  show()
}
function show(){
  if(!badge)return
  badge.hidden=!speaking()
  if(speaking()){const n=outs.size;badge.textContent='🎙 Räägid'+(n?' · '+n+(n===1?' kuulaja':' kuulajat'):' · keegi ei kuule')}
}

// A pulsing 🎙 over each talking player's name tag.
function icon(){
  if(!micMaterial){
    const c=document.createElement('canvas');c.width=c.height=128
    const x=c.getContext('2d')
    x.fillStyle='#122c43';x.beginPath();x.arc(64,64,60,0,Math.PI*2);x.fill()
    x.strokeStyle='#75ffec';x.lineWidth=6;x.stroke()
    x.font='76px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('🎙',64,70)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
    micMaterial=new T.SpriteMaterial({map,depthTest:false})
  }
  const s=new T.Sprite(micMaterial);s.name='talking';s.renderOrder=10
  return s
}
function icons(){
  for(const q of w.others){
    const o=G.actors.get(q.id);if(!o)continue
    if(q.talk&&!o.mic){o.mic=icon();o.add(o.mic)}
    if(!o.mic)continue
    o.mic.visible=!!q.talk
    if(q.talk){const k=.55+.07*Math.sin(G.elapsed*9);o.mic.scale.set(k,k,1);o.mic.position.y=2.98+(o.lift||0)}
  }
}

onSetup(()=>{
  badge=document.createElement('div');badge.id='talking';badge.hidden=true;badge.setAttribute('aria-live','polite')
  document.body.append(badge)
  net.onVoice=receive
  addEventListener('keyup',e=>{if(e.code===talk.key)release()},true)
  addEventListener('blur',release)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
})
onKey(12,e=>{if(e.code!==talk.key)return;e.preventDefault?.();press();return true})
onFrame(480,()=>{place();icons()})
onUi(420,plan)
testApi({voice:{press,release,
  get talking(){return speaking()},
  outbound:()=>[...outs.values()].map(l=>({id:l.id,state:l.pc.connectionState})),
  inbound:()=>[...ins.values()].map(l=>({id:l.id,state:l.pc.connectionState,track:!!l.stream,live:l.stream?.getAudioTracks()[0]?.readyState==='live',
    played:!!l.nodes,gain:l.gain,metres:l.d})),
  icons:()=>[...G.actors].filter(([id,o])=>id!=='me'&&o.mic?.visible).map(([id])=>id)}})
