// B1080: the accordion player before the waiting pavilion of Balti jaam. Everyone there hears the same
// bar of the same waltz, and E puts €2 into a hat whose sum everyone sees.
import {group,box,sign,dispose} from './art.js'
import {accordionist,hat,squeeze} from './accordion.js'
import {spot,hatAt,board,who,tune,key,goal,gift,collected,thanks,reached,playing,onStage,loudness,sumOf,filled,notice} from './busker-rules.js'
import {due,play} from './tunes.js'
import {musicVolume} from './music.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {heard as through} from './hush.js'
import {onFrame,onPrompt,onEvent,testApi,ask,p,w,stats,net,outside,distance,floor,afar} from './game.js'

let man=null,bus=null,heard=0,giving=false
const now=()=>net.now()/1000,jar=()=>net.state[key]
function build(){
  const g=group(outside),body=group(g,spot.x,0,spot.z,spot.a),stand=group(g,board.x,0,board.z,board.a)
  man={g,body,stand,...accordionist(body),hat:hat(g,hatAt.x,0,hatAt.z),shown:'',notice:null}
  for(const d of [-1,1])box(stand,0x6b4a33,d*1.1,.55,0,.08,1.1,.08)
  box(stand,0x6b4a33,0,1.05,0,2.5,.62,.06)
}
// He stands on the ground of the tile, which may load after him.
function settle(){
  const y=floor(spot.x,spot.z);man.body.position.y=y;man.stand.position.y=floor(board.x,board.z);man.hat.position.y=floor(hatAt.x,hatAt.z)
  const text=notice(jar())
  if(text===man.shown)return
  if(man.notice)dispose(man.notice)
  man.shown=text;man.notice=sign(man.stand,text,0,1.05,.05,2.36,.46,'#c99a5b','#2b1a0c')
}
function music(t,at,metres){
  const live=sound.outside(),level=p.room==='city'?loudness(metres)*musicVolume():0
  if(!live||level<=0){if(bus){const {gain:g,air}=bus;g.gain.setTargetAtTime(0,bus.ctx.currentTime,.1);setTimeout(()=>{g.disconnect();air.disconnect()},800)}bus=null;return}
  if(bus?.ctx!==live.ctx){bus={ctx:live.ctx,gain:live.ctx.createGain(),air:live.ctx.createBiquadFilter()};bus.gain.gain.value=0;bus.air.type='lowpass';bus.air.frequency.value=20000;bus.gain.connect(bus.air);bus.air.connect(live.master);heard=0}
  // B1322: from behind a house the waltz is quieter and dull.
  const wall=through('busker',spot.x,spot.z)
  bus.gain.gain.setTargetAtTime(level*wall.level,live.ctx.currentTime,.12);bus.air.frequency.setTargetAtTime(wall.hz,live.ctx.currentTime,.12)
  if(at<0)return
  // Notes are booked a quarter of a second ahead on the clock everybody shares.
  const from=Math.max(heard,t),to=t+.25,zero=t-at
  for(const n of due(tune,from-zero,Math.min(to-zero,playing-.1)))play(live,bus.gain,n.voice,n.n,n.when+zero-t,n.seconds,n.level)
  heard=to
}
function donate(){
  if(giving)return
  if(stats.money<gift)return toast('Annetamiseks on vaja €'+gift)
  const before=sumOf(jar());giving=true
  net.change({[key]:filled(jar())},()=>{
    giving=false;stats.money-=gift;sound.ping()
    const full=collected(before+gift,goal).times>collected(before,goal).times
    toast(full?reached:thanks);net.emit({hat:{full}})
  },()=>{giving=false;toast('Proovi uuesti')})
}
onFrame(341,()=>{
  const metres=distance(spot),t=now(),at=onStage(t),near=p.room==='city'&&metres<140
  if(near&&!man)build()
  if(man&&p.room==='city'&&metres>170){dispose(man.g);man=null}
  if(man&&near){settle();squeeze(man,at<0?null:at)}
  music(t,at,metres)
  return afar(metres,170)
})
onPrompt(158.5,()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&distance(hatAt)<2.3&&ask('E','Anneta €'+gift+' · '+who,donate))
onEvent(195,(e,by)=>{if(e.hat&&by!==net.id&&p.room==='city'&&distance(spot)<60)toast(e.hat.full===true?reached:w.name(by)+' annetas muusikule €'+gift)})
testApi({busker:{spot,hatAt,get on(){return onStage(now())},get man(){return man&&{y:man.body.position.y,text:man.shown}},get gain(){return bus?.gain.gain.value??0},get air(){return bus?.air.frequency.value??0},get sum(){return sumOf(jar())}}})
