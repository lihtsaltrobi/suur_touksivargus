// B1518: push-to-talk voice chat with nearby players. Hold ˇ (Backquote, left of 1) or the 🎙 touch chip. While the key is held
// this player's snapshot says talk, others see a 🎙 over the head, and a WebRTC line opens to every player within 30 m in the same
// room (voicechat-rules.js decides whom and when; the server only relays the signalling, server/msg/voicechat.mjs).
// B2205: a listener whose direct line does not come up, or falls, gets the voice through the server (route() in the rules,
// voice-codec.js, voice-sound.js); each listener by one way at a time, so nobody hears a word twice. The microphone is open only
// while the key is down: letting go, leaving the window, a hidden or closed page and the longest press all shut it. The lines stay
// 10 s after that without it, for the next press. The badge counts those who can hear, and says why when nobody can.
// A listener hears the voice from the talker's figure, fading to nothing at 30 m, through the game's master
// gain, so the mute key (V) and a suspended sound silence it too. Nothing is recorded or stored.
import {T} from './art.js'
import {talk,iceServers,apart,voiceGain,outgoing,incoming,accepts,route,hears,told,whys} from './voicechat-rules.js'
import {coder,encode,pack,heard,DATA,HEAD,LAST} from './voice-codec.js'
import {ask,shut,capture,player} from './voice-sound.js'
import {testing,stopTest,beforeTest} from './voice-settings.js'
import * as sound from './sound.js'
import {loading} from './loading.js'
import {active as inScene} from './cutscene.js'
import {G,onSetup,onKey,onFrame,onUi,testApi,p,w,net} from './game.js'
import {show as onScreen} from './screen.js'

const outs=new Map(),ins=new Map() // id → line
const failed=new Map(),slow=new Map() // id → when its last line failed; when one last did not come up in time
const ways=new Map(),fed=new Set() // of this press: id → {path, at}; who got anything through the server
const voices=new Map() // id → a voice that comes through the server
// held: the key is down; talking: and the microphone is open; turn: which press; note: a line on the screen till `until`.
const st={held:false,talking:false,mic:null,cap:null,turn:0,since:0,let:-1e9,level:0,any:false,number:0,near:0,nearAt:0,deaf:0,note:'',until:0,ids:[],got:[]}
export const BOOST=2.5 // the master gain is .35 and a voice is quieter than the game's own sounds
let badge=null,words=null,bar=null,micMaterial=null,a=null // a: the game's running sound, asked for 11 times a second
const clock=()=>performance.now()
const send=o=>net.send({voice:o})
const rows=()=>net?.players||[]
function row(id){const l=rows();for(let i=0;i<l.length;i++)if(l[i].id===id)return l[i]}
// This player where they stand now, in the home the server says they are in.
const me={id:0,room:'',x:0,z:0,home:undefined,flat:undefined,col:undefined,ride:undefined}
function self(){const q=row(net.id);me.id=net.id;me.room=p.room;me.x=p.x;me.z=p.z;me.home=q?.home;me.flat=q?.flat;me.col=q?.col;me.ride=p.ride;return me}

// ---- The key.
const mac=/Mac/.test(globalThis.navigator?.platform||'')
// The key left of 1 on a Mac with a European keyboard says IntlBackslash, and Backquote is the one beside the left Shift.
const isKey=e=>e.code===talk.key||mac&&e.code==='IntlBackslash'
function say(why){st.note=whys[why];st.until=clock()+4500;show();setTimeout(show,4600)}
function press(){
  if(st.held)return
  if(!net?.online)return say('offline')
  stopTest()
  const turn=++st.turn
  st.held=G.voiceHeld=true;st.since=clock();st.note='';show()
  setTimeout(()=>{if(turn===st.turn&&!st.talking)show()},350)
  ask().then(({stream,why})=>{
    if(turn!==st.turn){ // let go before it opened, most often to answer the browser's question
      if(stream&&!st.held&&!testing()){shut(stream);say('ready')}
      return
    }
    if(!stream){release();return say(why)}
    st.mic=stream;st.talking=true;st.since=st.nearAt=clock();st.level=0;st.any=false;st.number=0;Object.assign(voiceCoder,coder())
    for(const t of stream.getAudioTracks())t.onended=()=>{release();say('gone')}
    st.cap=capture(stream,frame)
    p.talk=true;net.update();plan()
  })
}
function release(){
  if(!st.held)return
  const spoke=st.talking
  st.turn++;st.held=st.talking=G.voiceHeld=false;st.let=clock()
  st.cap?.stop();st.cap=null;shut(st.mic);st.mic=null
  for(const line of outs.values())carry(line,null)
  if(fed.size)net.sendVoice?.(pack([...fed],LAST,st.number))
  ways.clear();fed.clear();st.ids=[];st.got=[]
  if(spoke){p.press=Math.round(net.clock());p.talk=undefined;net.update?.()}
  show()
}
beforeTest(release)
// Forty milliseconds of the microphone: to the server for those without a line of their own.
const voiceCoder=coder(),bytes=new Uint8Array(DATA)
function frame(pcm,level){
  st.level=level;if(level>.02)st.any=true
  if(!st.talking||!st.ids.length)return
  bytes.fill(0);encode(voiceCoder,pcm,bytes)
  if(net.sendVoice(pack(st.ids,0,st.number++,bytes)))for(const id of st.ids)fed.add(id)
}

// ---- The direct lines.
// Candidates that come before the other side's description wait for it.
function remote(line,desc){
  return line.pc.setRemoteDescription(desc).then(()=>{line.ready=true;for(const c of line.pending.splice(0))line.pc.addIceCandidate(c).catch(()=>{})})
}
function candidate(line,c){if(line.ready)line.pc.addIceCandidate(c).catch(()=>{});else line.pending.push(c)}
const up=line=>!!line&&line.pc.connectionState==='connected'
function watch(line,close){
  line.pc.onconnectionstatechange=()=>{
    if(['failed','closed'].includes(line.pc.connectionState)){failed.set(line.id,clock());close(line.id,true)}
    aim()
  }
}
// The microphone on a line, or nothing: only while the listener is in earshot and this is the way the voice goes to them.
function carry(line,track){
  if(line.track===track)return
  line.track=track;line.sender.replaceTrack(track).catch(()=>{line.track=undefined})
}

// The talker's line to one listener.
function openOut(id){
  const pc=new RTCPeerConnection({iceServers}),line={id,pc,pending:[],ready:false,track:null,sender:null}
  outs.set(id,line)
  line.sender=pc.addTransceiver('audio',{direction:'sendonly'}).sender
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
  const pc=new RTCPeerConnection({iceServers}),line={id,pc,pending:[],ready:false,stream:null,el:null,nodes:null,gain:0,d:Infinity,source:null}
  ins.set(id,line)
  pc.ontrack=e=>{
    line.stream=e.streams[0]||new MediaStream([e.track])
    line.source=ctx=>ctx.createMediaStreamSource(line.stream)
    // Chrome plays a remote stream into WebAudio only while a media element also holds it; this one stays muted.
    line.el=new Audio();line.el.muted=true;line.el.srcObject=line.stream;line.el.play?.().catch(()=>{})
  }
  pc.onicecandidate=e=>{if(e.candidate)send({to:id,talk:false,ice:e.candidate.toJSON()})}
  watch(line,closeIn)
  remote(line,offer).then(()=>pc.createAnswer()).then(a=>pc.setLocalDescription(a))
    .then(()=>{if(ins.get(id)===line)send({to:id,talk:false,sdp:{type:'answer',sdp:pc.localDescription.sdp}})})
    .catch(()=>closeIn(id,true))
}
function silence(line){
  if(line.nodes)try{line.nodes.src.disconnect();line.nodes.gain.disconnect();line.nodes.pan.disconnect()}catch{}
  line.nodes=null
}
function closeIn(id,tell){
  const line=ins.get(id);if(!line)return
  ins.delete(id);line.pc.onconnectionstatechange=null;line.pc.close()
  silence(line)
  if(line.el){line.el.srcObject=null;line.el=null}
  if(tell)send({to:id,talk:false,bye:true})
}

// Signalling from the server: talk true comes from a talker (to a line in ins), false from a listener (outs).
function receive(v){
  if(Array.isArray(v?.heard)){st.got=v.heard;return} // B2205: who gets this voice through the server
  const id=v?.from;if(!Number.isSafeInteger(id))return
  if(v.talk){
    if(v.bye)return closeIn(id,false)
    if(v.sdp?.type==='offer'){
      if(!globalThis.RTCPeerConnection||!accepts(self(),row(id)))return send({to:id,talk:false,bye:true})
      return openIn(id,v.sdp)
    }
    const line=ins.get(id);if(line&&v.ice)candidate(line,v.ice)
  }else{
    if(v.bye){failed.set(id,clock());closeOut(id,false);return aim()} // refused or gone: not again for 5 s
    const line=outs.get(id);if(!line)return
    if(v.sdp?.type==='answer')remote(line,v.sdp).catch(()=>closeOut(id,true))
    else if(v.ice)candidate(line,v.ice)
  }
}

// ---- A voice through the server.
function receiveData(b){
  const h=heard(b);if(!h||!a)return
  let v=voices.get(h.from)
  if(!v){
    if(h.last||voices.size>=16)return
    voices.set(h.from,v={id:h.from,sound:null,early:[],source:null,nodes:null,gain:0,d:Infinity,at:0,frames:0})
    player(a.ctx).then(s=>{
      if(voices.get(v.id)!==v)return s.close()
      v.sound=s;v.source=()=>s.out;for(const b of v.early)feed(v,b);v.early=null
    }).catch(e=>{console.warn('voice: cannot play one from the server',e?.message);if(voices.get(v.id)===v)voices.delete(v.id)})
  }
  v.at=clock()
  if(v.sound)feed(v,b);else if(v.early.length<8)v.early.push(b)
}
function feed(v,b){if(b[1]===LAST)v.sound.last();else{v.frames++;v.sound.play(b,HEAD)}}
function closeVoice(id){const v=voices.get(id);voices.delete(id);silence(v);v.sound?.close()}

// Every frame: each heard voice comes from the talker's figure (its interpolated actor), at the loudness of
// voiceGain by the distance from this player. Built once sound runs; while muted or suspended it is silent.
const head=new T.Vector3(),there={room:'',x:0,z:0,home:undefined,flat:undefined}
function place(line){
  const q=row(line.id),o=G.actors.get(line.id)
  if(o)o.getWorldPosition(head);else if(q)head.set(q.x,q.y,q.z)
  if(q){there.room=q.room;there.x=head.x;there.z=head.z;there.home=q.home;there.flat=q.flat;there.col=q.col;there.ride=q.ride;line.d=apart(me,there)}else line.d=Infinity
  line.gain=voiceGain(line.d)
  if(!a||!line.source)return
  if(line.nodes?.ctx!==a.ctx){
    const {ctx,speech}=a,src=line.source(ctx),gain=ctx.createGain(),pan=ctx.createPanner()
    // The panner turns the voice to its direction; the gain above already holds its distance, as in sound.js.
    pan.panningModel='HRTF';pan.distanceModel='linear';pan.refDistance=talk.near;pan.maxDistance=talk.hear;pan.rolloffFactor=0
    gain.gain.value=0;src.connect(gain);gain.connect(pan);pan.connect(speech)
    line.nodes={ctx,src,gain,pan}
  }
  const {ctx,gain,pan}=line.nodes,y=head.y+1.6
  if(pan.positionX){pan.positionX.value=head.x;pan.positionY.value=y;pan.positionZ.value=head.z}else pan.setPosition(head.x,y,head.z)
  gain.gain.setTargetAtTime(line.gain*BOOST,ctx.currentTime,.05)
}

// ---- Whom, by which way.
const track=()=>st.mic?.getAudioTracks()[0]||null
function aim(){
  if(!st.talking)return
  const now=clock(),from=self(),all=rows(),near=[]
  let deaf=0
  for(const q of all)if(q.id!==from.id&&apart(from,q)<talk.hear){if(q.deaf)deaf++;else if(hears(from,q))near.push(q)}
  near.sort((q,r)=>apart(from,q)-apart(from,r)).length=Math.min(near.length,talk.most)
  const ids=[],t=track()
  for(const q of near){
    const line=outs.get(q.id),isUp=up(line)
    let way=ways.get(q.id);if(!way)ways.set(q.id,way={path:'',at:now})
    if(isUp)slow.delete(q.id)
    const was=way.path
    way.path=route({was,up:isUp,waited:now-way.at,slow:now-(slow.get(q.id)??-1e9)<talk.recall})
    if(way.path==='server'){if(was!=='server'&&!isUp)slow.set(q.id,now);ids.push(q.id)}
  }
  for(const line of outs.values())carry(line,ways.get(line.id)?.path==='direct'&&near.some(q=>q.id===line.id)?t:null)
  if(!st.near&&near.length+deaf)st.nearAt=now
  st.ids=ids;st.near=near.length+deaf;st.deaf=deaf
}
// How many hear it now: a direct line that is up, or the server's word.
function count(){let n=0;for(const line of outs.values())if(line.track&&up(line))n++;for(const id of st.got)if(st.ids.includes(id))n++;return n}

// ~11 times a second: open and close lines, choose the ways, the HUD badge and touch chip.
function plan(){
  const now=clock(),from=self(),all=rows()
  a=sound.audio()
  p.deaf=a&&a.speech.gain.value>.001?undefined:true
  if(st.held&&now-st.since>talk.longest&&st.talking){release();say('long')}
  const can=globalThis.RTCPeerConnection?all.filter(q=>!q.deaf&&!(now-(failed.get(q.id)??-1e9)<(slow.has(q.id)?30000:5000))||outs.has(q.id)):[]
  const {connect,close}=outgoing({me:from,others:can,open:outs.keys(),talking:st.talking,idleFor:now-st.let})
  for(const id of close)closeOut(id,true)
  for(const id of connect)try{openOut(id)}catch{failed.set(id,now);closeOut(id,false)}
  for(const id of incoming({me:from,others:all,open:ins.keys()}))closeIn(id,true)
  for(const v of voices.values())if(now-v.at>talk.idle)closeVoice(v.id)
  aim()
  G.voiceNear=all.some(q=>q.id!==net.id&&apart(from,q)<=talk.connect)
  show()
}
function show(){
  if(!badge)return
  const now=clock()
  let text='',on=false
  if(st.talking){
    const heard=count()
    text=net.online?told({near:st.near,deaf:st.deaf,heard,waited:now-st.nearAt,level:st.any||now-st.since<3000}):whys.offline;on=heard>0
  }else if(st.held){if(now-st.since>300)text=whys.opening}
  else if(now<st.until)text=st.note
  if(badge.hidden!==!text)badge.hidden=!text
  if(!text)return
  if(words.textContent!==text)words.textContent=text
  badge.classList.toggle('on',on);bar.hidden=!st.talking
  if(st.talking)bar.firstChild.style.transform='scaleX('+st.level.toFixed(2)+')'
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

// While the city loads or a scene plays the key does not reach the game: say so. This listener stands before cutscene.js's.
if(typeof window!=='undefined')window.addEventListener('keydown',e=>{
  if(!isKey(e)||e.repeat||e.target?.matches?.('input,textarea,select')||document.body.classList.contains('joining'))return
  if(loading())say('loading');else if(inScene())say('scene')
},true)
onSetup(()=>{
  badge=document.createElement('div');badge.id='talking';badge.hidden=true;badge.lang='et';badge.setAttribute('role','status')
  bar=document.createElement('i');bar.append(document.createElement('b'));words=document.createElement('span');badge.append(bar,words)
  onScreen(badge,'talking')
  net.onVoice=receive;net.onVoiceData=receiveData
  addEventListener('keyup',e=>{if(isKey(e))release()},true)
  addEventListener('blur',release);addEventListener('pagehide',release)
  document.addEventListener('visibilitychange',()=>{if(document.hidden){release();p.deaf=true;net.update?.()}})
})
onKey(12,e=>{if(!isKey(e))return;e.preventDefault?.();press();return true})
onFrame(480,()=>{if(ins.size||voices.size){self();ins.forEach(place);voices.forEach(place)}icons()})
onUi(420,plan)
// Both ways from one talker, for dev/voice-check.mjs: [the direct one, the server's].
export const sources=()=>[[...ins.values()][0],[...voices.values()][0]]
testApi({voice:{press,release,forget(){failed.clear();slow.clear()},
  get talking(){return st.talking},get open(){return !!st.mic?.getTracks().some(t=>t.readyState==='live')},
  get badge(){return badge&&!badge.hidden?words.textContent:''},
  get sound(){return a},nodes:id=>(voices.get(id)||ins.get(id))?.nodes,state:id=>voices.get(id)?.sound?.state(),
  ways:()=>[...ways].map(([id,q])=>({id,path:q.path})),heard:()=>[...st.got],
  outbound:()=>[...outs.values()].map(l=>({id:l.id,state:l.pc.connectionState,carries:!!l.track})),
  inbound:()=>[...ins.values()].map(l=>({id:l.id,state:l.pc.connectionState,track:!!l.stream,live:l.stream?.getAudioTracks()[0]?.readyState==='live',
    played:!!l.nodes,gain:l.gain,metres:l.d})),
  served:()=>[...voices.values()].map(v=>({id:v.id,frames:v.frames,played:!!v.nodes,gain:v.gain,metres:v.d})),
  icons:()=>[...G.actors].filter(([id,o])=>id!=='me'&&o.mic?.visible).map(([id])=>id)}})
