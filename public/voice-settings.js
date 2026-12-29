// B2205: the microphone in the settings (tab Heli): which one, and a try of it. The try takes the way a voice takes through the
// server: packed, unpacked and played as another player would hear it from beside. The microphone is open only while it is on, and nothing of it leaves the
// computer. Leaving the tab, shutting the window, hiding the page or pressing the key to talk ends it.
import {ask,shut,capture,player,microphone,pickMicrophone,microphones} from './voice-sound.js'
import {coder,encode,DATA} from './voice-codec.js'
import {whys} from './voicechat-rules.js'
import {choice,toggle,meter,note} from './window-ui.js'
import {setting} from './settings-list.js'
import * as sound from './sound.js'
import {G,testApi} from './game.js'

let run=null,turn=0,before=null,list=[],seen=false,ui=null // ui: the lines on the screen now
export const testing=()=>!!run
export const beforeTest=fn=>{before=fn}
// A name as it fits its place: no brackets, no word longer than the line, at most 24 letters.
export const short=label=>String(label||'').replace(/\([^)]*\)/g,'').trim().split(/\s+/).map(w=>w.length>11?w.slice(0,10)+'…':w).join(' ').slice(0,24).trim()
export const words=v=>v<.12?'Vait':v<.4?'Vaikne':v<.93?'Hea':'Liiga vali'
export function itemsFrom(list,now){
  const items=[['','Vaikimisi'],...list.map(([id,label],i)=>[id,short(label)||'Mikrofon '+(i+1)])]
  if(now&&!list.some(([id])=>id===now))items.push([now,'Pole ühendatud'])
  return items
}
const tell=text=>{if(ui){ui.note.textContent=text;ui.note.hidden=!text}}

export async function startTest(){
  stopTest();before?.()
  const mine=run={turn:++turn,stream:null,cap:null,voice:null,level:0,peak:0}
  tell('');ui?.toggle.set(true)
  const {stream,why}=await ask()
  if(run!==mine){if(stream&&!run&&!G.voiceHeld)shut(stream);return} // a key pressed meanwhile has it now
  if(!stream){stopTest();return tell(whys[why])}
  mine.stream=stream
  for(const t of stream.getAudioTracks())t.onended=()=>{stopTest();tell(whys.gone)}
  const c=coder(),bytes=new Uint8Array(DATA)
  mine.cap=capture(stream,(frame,level)=>{
    // The bar falls slower than it rises, so that it can be read.
    mine.level=Math.max(level,mine.level-.04);mine.peak=Math.max(mine.peak,level);ui?.meter.set(mine.level,words(mine.level))
    if(mine.voice){bytes.fill(0);encode(c,frame,bytes);mine.voice.play(bytes,0)}
  })
  look()
  const a=sound.audio()
  if(!a)return tell('Mängu heli on väljas: riba liigub, aga ennast sa ei kuule.')
  const voice=await player(a.ctx).catch(()=>null)
  if(!voice)return
  if(run!==mine)return voice.close()
  const gain=a.ctx.createGain();gain.gain.value=2.5;voice.out.connect(gain);gain.connect(a.speech);mine.voice=voice;mine.gain=gain
}
export function stopTest(){
  const r=run;if(!r)return
  run=null;r.cap?.stop();shut(r.stream);r.voice?.close();r.gain?.disconnect()
  ui?.toggle.set(false);ui?.meter.set(0,'Väljas')
}

// Which microphones there are: asked when the lines are drawn, when one is plugged in and when the try has begun (the names come
// with the leave). Only the line itself is made anew: the window drawn again would end the try.
async function look(){
  const now=await microphones()
  if(now.join('|')===list.join('|'))return
  list=now;if(!ui)return
  const e=which(),had=ui.which.contains(document.activeElement)
  ui.which.replaceWith(e);ui.which=e;if(had)e.control.focus({preventScroll:true})
}
const which=()=>choice('Mikrofon',itemsFrom(list,microphone()),microphone(),id=>{pickMicrophone(id);if(run)startTest()},
  {help:list.some(([,label])=>label)?'Kehtib hääljutus teiste mängijatega.':'Kehtib hääljutus. Mikrofonide nimed tulevad siia, kui oled ühe korra lubanud.'})
function lines(){
  if(!seen){seen=true;navigator.mediaDevices?.addEventListener?.('devicechange',look)}
  ui={which:which(),toggle:toggle('Proovi mikrofoni',false,on=>on?startTest():stopTest(),{help:'Räägi ja kuula ennast nii, nagu teised sind kuulevad. Kõrvaklappidega on selgem. Salvestust ei jää.'}),
    meter:meter('Tugevus','Väljas'),note:note('')}
  ui.note.hidden=true;ui.note.setAttribute('role','status')
  look()
  return [ui.which,ui.toggle,ui.meter,ui.note]
}
setting({id:'microphone',tab:'heli',order:60,title:'Hääljutt',lines,leave(){stopTest();ui=null},reset(){pickMicrophone('')}})
if(typeof window!=='undefined'){
  addEventListener('pagehide',stopTest)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTest()})
}
testApi({mic:{start:startTest,stop:stopTest,get on(){return !!run?.stream},get level(){return run?.level||0},get peak(){return run?.peak||0},get voice(){return run?.voice}}})
