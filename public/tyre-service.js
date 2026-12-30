// B2291: other tyres for a car of one's own, in Jasper's bay: U at the wheel opens the choice (tyre-rules.js); the server takes the
// money and keeps the tyres (server/msg/tyres.mjs). Everybody near sees the wheels come off and the new ones go on (tyre-wheels.js).
import {order,about,cost,change} from './tyre-rules.js'
import {inBay,middle} from './jasper-rules.js'
import {isOwn} from './autod-rules.js'
import {fetchSong} from './tyre-song.js'
import {dressed} from './tyre-wheels.js'
import {sharedList} from './shared-list.js'
import {windowFrame,choice,fact,note,actions,action} from './window-ui.js'
import {over} from './screen.js'
import {releaseMouse} from './input.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,onSetup,testApi,ask,p,w,net,distance} from './game.js'

let has=null,pick='',d=null,waiting=0,done=0,next=0
const own=()=>isOwn(G.rideId)
const here=()=>p.room==='city'&&!w.game&&p.ride&&p.wear!==3&&inBay(p)&&Math.abs(p.speed)<1
const fitting=()=>net.now()<(net.state['ride:'+G.rideId]?.fitted||0)+change
function draw(){
  if(!has)return [note('Jasper vaatab su rehve…')]
  const price=cost(pick,has.sets),same=pick===has.kind
  return [ // window-ui.js leaves out what is false
    fact('Praegu all',about(has.kind).name),
    choice('Uued rehvid',order.map(k=>[k,about(k).name]),pick,k=>{pick=k;d.win.draw()}),
    note(about(pick).line),
    fact('Hind',same?'juba all':'€'+price),
    !same&&note(pick&&!has.sets.includes(pick)?'Komplekt jääb auto juurde. Edaspidi maksad ainult vahetuse eest: €'+cost('',[])+'.':'See komplekt on sul olemas. Maksad ainult vahetuse eest.'),
    actions(!same&&action('Vaheta · €'+price,()=>{
      if(net.now()<waiting)return
      waiting=net.now()+3000;net.send({tyres:{fit:pick,price}})
    },'go'),action('Sulge',()=>d.close()))
  ]
}
function open(){
  releaseMouse();sound.blip();fetchSong()
  has=null
  if(!d){d=windowFrame({id:'rehvid',title:'Rehvivahetus',small:true,draw});over(d)}
  d.win.draw();d.win.open();net.send({tyres:{view:true}})
}
function receive(m){
  waiting=0
  if(m.error)toast('Jasper: '+m.error)
  if(m.id){const first=!has;has={kind:m.kind,sets:m.sets};if(first)pick=m.kind||'winter'}
  else if(m.error&&d?.open)d.close()
  if(m.paid!==undefined){
    done++;p.tyres=0 // new ones are whole
    if(d?.open)d.close()
    toast(about(m.kind).name+' läheb alla · −€'+m.paid)
  }else if(d?.open)d.win.draw()
}
onPrompt(39,()=>{
  if(!here()||!own())return
  if(fitting())return ask('U','Jasper vahetab rehve…',()=>{},true)
  return ask('U','Vaheta rehvid · E välju',open)
})

// ---- Who has which tyres, from the city's state; and the noise of a change near by.
const rides=sharedList('ride:');let of=null
onFrame(470.5,()=>{
  const kind=p.ride&&own()?net.state['ride:'+G.rideId]?.rubber:undefined
  G.rubber=kind||undefined // rides.js: the grip
  if(fitting()&&p.ride&&Math.abs(p.speed)<1)p.speed=0
  const list=rides(net.state)
  if(list!==of||G.elapsed>=next){
    of=list;next=G.elapsed+.5
    const seen=new Set()
    for(const v of list){
      if(v.owner==null||!v.rubber&&!v.fitted)continue
      const id=v.id===G.rideId&&p.ride?'me':v.owner,e=dressed.get(id);seen.add(id)
      if(!e||e.car!==v.id)dressed.set(id,{car:v.id,rubber:v.rubber||'',was:'',fitted:v.fitted||0,heard:0})
      else if(e.fitted!==v.fitted){e.was=e.rubber;e.rubber=v.rubber||'';e.fitted=v.fitted||0}
    }
    for(const id of dressed.keys())if(!seen.has(id))dressed.delete(id)
  }
  const now=net.now()
  for(const e of dressed.values()){
    const t=now-e.fitted;if(!(t>=0)||t>change){if(e.heard)e.heard=0;continue}
    const beat=1+Math.floor(t/420);if(beat!==e.heard){e.heard=beat;const m=distance(middle);if(m<40&&beat<10)beat%2?sound.clang(m+6,middle):sound.tick(true)}
  }
})
onSetup(()=>{net.onTyres=receive})
testApi({tyres:{open,get has(){return has},get window(){return d},get done(){return done},dressed,pick:k=>{pick=k;d?.win.draw()}}})
