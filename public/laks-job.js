// B2135 part 5: Laksuameti töö (laks-job-rules.js). Counter 4 of the Amet (plugins/laksuamet, through tax-state.js) gives a round: a
// made-up debtor stands somewhere round Liivalaia and is marked on the map. Beside them E opens the swing: the prompt shows a mark
// going to and fro, and E as it passes the middle gives the laks (a weak one a step off). A miss and they step away and argue: three
// tries. With the laks done, the receipt goes back to counter 4, where it is paid (earn, 'laksuamet'). Nobody is hurt: the debtor
// staggers, says sorry and pays up.
import {spots,pick,hit,bar,payFor,tries,reach,counter} from './laks-job-rules.js'
import {counters} from './amet-rules.js'
import {amet} from './tax-state.js'
import {pedestrian,group,sign,dispose} from './art.js'
import {stand} from './bystanders.js'
import {folk} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {earn} from './earn.js'
import {track} from './job-registry.js'
import {onFrame,onPrompt,ask as prompt,testApi,p,w,stats,outside,floor,distance,seldom} from './game.js'

let round=null,n=Math.floor(Math.random()*60),fig=null,bubble=null,quiet=0,done=0
const now=()=>performance.now()
function say(text,ms=4000){if(!fig)return;if(bubble)dispose(bubble);bubble=sign(fig.o,text,0,2.4,0,Math.min(5,.12*text.length+.7),.32,'#ffffff','#1c2a4a',true);quiet=now()+ms}
function build(){
  const s=round.spot,g=group(outside,s.x,floor(s.x,s.z),s.z,Math.PI)
  const o=folk(stand(pedestrian(g,n%4,{model:n%2,hair:n%5,hairColor:n%4,skin:n%3,gear:n%3,fit:[n%4,n%6,n%3,n%5,n%2,n%4]},true)),{name:round.name,role:true})
  fig={g,o}
}
function drop(){if(fig){if(bubble)dispose(bubble);dispose(fig.g);fig=null;bubble=null}}
// From counter 4: a new round, unless one is on.
export function begin(){
  if(round)return toast('Sul on juba võlglane otsida: '+round.name)
  n++;round={...pick(n),step:'find',tries:0,swing:0,how:null}
  w.destination={x:round.spot.x,z:round.spot.z}
  toast('Laksuameti töö · leia '+round.name+' · kaardil märgitud');sound.ping?.()
}
amet.job=begin
// At counter 4 with the receipt: paid.
export function receipt(){
  if(round?.step!=='back')return false
  const sum=payFor(round.tries,round.how)
  earn(stats,sum,'laksuamet');done++
  toast('Kviitung vastu võetud · €'+sum+' · aitäh, ametnik!');sound.ping?.()
  round=null;w.destination=null;return true
}
amet.receipt=receipt
amet.carrying=()=>round?.step==='back'

onPrompt(45,()=>{
  if(!round||round.step!=='find'||!fig||p.room!=='city'||p.ride||distance(round.spot)>reach+1)return false
  if(!round.swing)return prompt('E','Räägi võlglasega · '+round.name,()=>{round.swing=now();say(round.excuse)})
  return prompt('E','LAKS!  '+bar(now()-round.swing),()=>{
    const how=hit(now()-round.swing);round.tries++
    if(how==='miss'){
      sound.blip?.()
      if(round.tries>=tries){toast(round.name+' pääses seekord · võta leti juurest uus ring');drop();round=null;w.destination=null;return}
      say('Möödas! Proovige uuesti, kui julgete.');round.swing=now();return
    }
    round.how=how;round.step='back';sound.thud?.(1);w.slowmo?.('blast',0)
    say(how==='laks'?'Au! Hästi, hästi, ma maksan!':'Oi. Noh, olgu, maksan ära.',5000)
    w.destination={x:counter.door.x,z:counter.door.z}
    toast('Laks! Vii kviitung Laksu- ja Molliameti letti 4')
  })
})

onFrame(346.4,()=>{
  if(!round||p.room!=='city'){if(fig&&p.room!=='city')drop();return seldom}
  if(round.step==='find'&&!fig&&distance(round.spot)<250)build()
  if(round.step==='back'&&fig&&distance(round.spot)>80)drop()
  if(fig){stepNpc(fig.o,now()/1000,2137);if(bubble&&now()>quiet){dispose(bubble);bubble=null}}
})

track('laksuamet',{
  step:()=>round?(round.step==='find'?{i:1,at:{...round.spot,label:round.name},text:'Leia '+round.name+' ja anna õigel hetkel laks'}:{i:2,at:{...counter.door,label:'Laksu- ja Molliamet'},text:'Vii kviitung letti 4'}):null
})
testApi({laksjob:{get round(){return round},get done(){return done},begin,receipt,counters}})
