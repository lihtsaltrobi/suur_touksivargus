// B1488: Geiro, a lad on the bench under the kaarealune's roof in Varbola. Come close and he asks whether the boys
// come to Varbola at the weekend; E by him gives three answers and he replies to each. Local like the other street
// people; the house in kaarealune-art.js, the lines and places in kaarealune-rules.js.
import {built} from './kaarealune-art.js'
import {group,sign,figure} from './art.js'
import {frame,seat,talkSpot,reach,talk,answer,greet,seatH} from './kaarealune-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,testApi,ask,p,w,ui,outside,distance,floor,afar} from './game.js'
import {releaseMouse} from './input.js'

// Made up: a teenage boy in a dark hoodie, a little smaller than the grown-ups.
const look={look:3,profile:{model:0,skin:1,hair:2,hairColor:2,gear:0,bag:0,jewel:0}}
let geiro=null,body=null,near=false,said=''
const ahead=frame.a // the figure's -z to the frame's -v: from the south end bench towards the door end
function build(){
  geiro=group(outside);geiro.name='Geiro';geiro.scale.setScalar(.93)
  body=figure(geiro,look.look,look.profile)
  sign(geiro,talk.name,0,1.5,0,1.2,.3,'#152033','#ffffff',true)
}
function sit(t){
  const {body:b,arms,forearms,legs,shins}=body.userData.joints
  body.userData.animate(t,false)
  body.position.y=-.4
  b.rotation.x=.12+.03*Math.sin(t*.5);b.rotation.y=.15*Math.sin(t*.21)
  legs.forEach((l,i)=>{l.rotation.x=1.45;l.rotation.z=(i?1:-1)*.2;shins[i].rotation.x=-1.35})
  // Elbows on the knees, phone-scrolling slouch.
  arms.forEach((a,i)=>{a.rotation.x=.9;a.rotation.z=(i?1:-1)*.1;forearms[i].rotation.x=.9})
}
function chat(){
  releaseMouse();sound.blip()
  ui.choose(talk.name,talk.name+': „'+talk.ask+'“',talk.replies.map(([label],i)=>[label,()=>reply(i)]),{who:geiro})
}
function reply(i){
  said=talk.replies[i][0]
  ui.choose(talk.name,talk.name+': „'+answer(i)+'“',[['Okei',()=>{}]],{who:geiro})
}
onFrame(208,()=>{
  if(p.room!=='city'||distance(seat)>140){if(geiro)geiro.visible=false;near=false;return afar(distance(seat),140)}
  if(!geiro)build()
  geiro.visible=true
  // The bench stands on the floor slab, which is level with the house's highest corner, not on the ground.
  geiro.position.set(seat.x,(built.y??floor(seat.x,seat.z))+seatH-.04,seat.z);geiro.rotation.y=ahead
  sit(G.elapsed)
  const s=greet(near,distance(seat));near=s.near
  if(s.ask&&!w.game&&!p.ride)toast(talk.name+': „'+talk.ask+'“')
})
onPrompt(173,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||distance(talkSpot)>reach)return false
  return ask('E','Räägi Geiroga',chat)
})
testApi({kaarealune:{seat,talkSpot,talk,chat,reply,get said(){return said},get near(){return near},
  get geiro(){return geiro&&{visible:geiro.visible,x:geiro.position.x,y:geiro.position.y,z:geiro.position.z}}}})
