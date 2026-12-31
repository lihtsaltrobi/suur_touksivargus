// B2343: a test drive as its driver sees it (docs/salon.md): asked for in the hall, the car stands before the door and one is in it; a line says how long
// and how far; E ends it, and it ends by itself. The server has the car and says when it is over (server/salon.mjs); this page only drives.
import {siteBy,trial,room} from './salon-rules.js'
import {now as here} from './salon-state.js'
import {back,go} from './plugins/salong/lines.js'
import {exit,enter} from './rooms.js'
import {unseat} from './rides.js'
import {task} from './screen.js'
import {toast} from './hud.js'
import {G,p,w,net,plugins,distance,floor,onSetup,onUi,onPrompt,ask,testApi} from './game.js'

let on=null,line=null,far=false
export const driving=()=>!!on&&p.ride&&G.rideId===on.id
export const testDrive=q=>net.send({salong:{drive:q}})
const stop=()=>net.send({salong:{back:true}})
function start(t){
  on=t;far=false;if(w.game)exit()
  const v=t.car;Object.assign(p,{x:v.x,z:v.z,a:v.a})
  // Into the seat, as from one's garage (autod.js); the state may come a moment after the word.
  const sit=n=>{
    const u=net.state['ride:'+t.id];if(!u){if(n&&on===t)setTimeout(()=>sit(n-1),150);return}
    net.change({['ride:'+t.id]:{...u,owner:net.id}},()=>{p.ride=u.type;G.rideId=t.id;Object.assign(p,{x:u.x,z:u.z,a:u.a,wear:0,tyres:0,speed:0,dirt:0,color:u.color,turbo:false});toast('Müüja Rehvo: „'+go+'“')},()=>toast('Auto ootab ukse ees · istu sisse'))
  }
  sit(20)
}
function over(m){
  if(G.rideId===m.id)unseat()
  on=null
  if(!m.home)return toast('Salong võttis oma auto tagasi')
  if(p.dead||p.room!=='city'||w.game||p.seat)return toast('Proovisõit on läbi')
  // The ground before the door as the house was built on it (salon-street.js): from 900 m off its tile may not be here.
  const s=siteBy[m.site],g=plugins.find(q=>q.id===room),x=s.x+Math.sin(s.a)*4.6,z=s.z+Math.cos(s.a)*4.6;Object.assign(p,{x,z,y:s.y??floor(x,z),a:s.a,speed:0});here.site=m.site;here.say=back[m.over]||'';if(g)enter(g)
}
function got(m){
  if(m.error)return toast(m.error)
  if(m.trial)start(m.trial)
  else if(m.over)over(m)
}
const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
onSetup(()=>{
  line=document.createElement('div');line.id='salonLine';line.hidden=true;line.lang='et';line.setAttribute('role','status');task(line,'ride');net.onSalon=got
})
onUi(512,()=>{
  if(!on){if(line&&!line.hidden)line.hidden=true;return}
  const d=distance(siteBy[on.site]),text=!driving()?'Istu autosse tagasi, muidu viib salong selle ära':d>trial.warn?'Pööra ringi · auto ei käi salongist kaugemal kui '+trial.far+' m':'Proovisõit · '+clock(on.until-net.now())
  if(line.textContent!==text)line.textContent=text;line.hidden=false
  if(d>trial.warn!==far){far=!far;if(far)toast('Salong jääb kaugele · pööra ringi')}
})
// At the wheel of a test car E gives it back; nothing else is offered to its driver: it does no work and is nobody's to sell.
onPrompt(5.2,()=>driving()&&ask('E','Lõpeta proovisõit',stop,true))
testApi({salonDrive:{testDrive,stop,driving,get on(){return on}}})
