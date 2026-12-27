// B1516: Maestro Mart rides round the ruupor on Rakvere keskväljak with a boombox on his rack (maestro-rules.js).
// Everyone sees him at the same spot of the loop and hears the same bar: both come from the shared clock. Built
// within 200 m of the ruupor, heard within 80 m; out of earshot, muted, hidden or in a room his sound nodes are let
// go. The music goes through the game's master gain (the sound switch) and the music volume, from the bike's place
// through an HRTF panner like the other placed sounds (sound.js, B1320), duller behind houses (hush.js) and from
// inside a closed vehicle (as the ambience, B1331). E near him: he names the piece and asks for your verdict. A car,
// a blow or a shot knocks him off (local-npcs.js, B1504); after a while he gets up and calls you a barbarian.
import {group,box,cyl,spire,sign,pedestrian,vehicle,dispose} from './art.js'
import {roll} from './cycle-pose.js'
import {hold} from './hand-place.js'
import {riders} from './parts.js'
import {ruupor,who,speed,out,reach,at,catchUp,conducting,pieces,playing,current,due,loudness,verdicts,complaint,fallen} from './maestro-rules.js'
import {play} from './tunes.js'
import {musicVolume} from './music.js'
import {shade,tone} from './cabin-rules.js'
import {locals} from './local-npcs.js'
import {heard as through} from './hush.js'
import * as sound from './sound.js'
import {awayFrom} from './falls.js' // B1810
import {G,onFrame,onPrompt,testApi,ask,p,w,ui,net,outside,floor,down,distance,afar} from './game.js'
import {releaseMouse} from './input.js'

let c=null,bus=null,last=''
riders.push(()=>c&&!c.down&&c.rider.visible?[{id:'maestro',type:'Bike',o:c.actor,pos:c.rider.position,a:c.rider.rotation.y,base:1.06}]:[]) // B1822: his wheels, cranks and bar
const now=()=>net.now()/1000
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!ui.modal&&!down()

// Grey hair, a black beret, a dark suit with a red bow tie; a green city bicycle with the boombox on its rack.
function build(){
  const g=group(outside)
  const pole=group(g,ruupor.x,floor(ruupor.x,ruupor.z),ruupor.z,Math.PI*.6)
  cyl(pole,0x3b4046,0,2.6,0,.12,5.2,.12);box(pole,0x3b4046,0,5.05,.22,.08,.08,.5)
  // The ruupor: a horn loudspeaker on its arm, its mouth to the square.
  const horn=spire(pole,0xa3abb0,0,4.85,.62,.62,.8,.62);horn.rotation.x=-Math.PI/2
  cyl(pole,0x2a2e33,0,4.85,1.03,.6,.04,.6).rotation.x=Math.PI/2
  const rider=group(g),actor=pedestrian(rider,1,{model:0,hair:0,hairColor:6,skin:0,gear:5,fit:[5,2,1,2,1,2],bag:3,jewel:0},true)
  vehicle(actor,'Bike',0x1f7a5c)
  const body=actor.userData.joints.body
  box(body,0xc0262d,0,1.47,-.13,.16,.06,.04) // the bow tie
  const boom=group(rider,0,.82,.5) // B1822: on the bicycle's own carrier
  box(boom,0x23252b,0,0,0,.44,.25,.2);box(boom,0xb8bec8,0,.16,0,.3,.03,.03)
  for(const d of [-1,1]){cyl(boom,0x55585f,d*.224,0,0,.17,.02,.17).rotation.z=Math.PI/2;cyl(boom,0x111111,d*.23,0,0,.09,.02,.09).rotation.z=Math.PI/2}
  // Bubbles and the name stay upright over him even when he lies on the ground.
  const over=group(g),tag=sign(over,who,0,2.25,0,1.3,.3,'#1f3a5f','#ffe9a8',true)
  c={g,pole,rider,actor,over,tag,bubble:null,quiet:0,lag:0,lag0:0,since:null,hold:0,down:false,side:1,fell:0,upAt:0,falls:0}
  c.local={actor:rider,name:who,hit:(kind,from)=>knock(kind,from)}
  locals.add(c.local)
}
function drop(){if(c){locals.delete(c.local);dispose(c.g);c=null}}
function say(text){
  if(!c)return
  if(c.bubble)dispose(c.bubble)
  c.bubble=sign(c.over,text,0,2.7,0,Math.min(4.6,.15*text.length+.6),.34,'#ffffff','#172537',true)
  c.quiet=net.now()+4000;last=text
}
function knock(kind,from){
  if(!c||c.down)return
  // B1810: he keels over in six tenths of a second, bicycle and all, to the side away from the blow.
  const way=awayFrom(from,c.rider.position);c.side=way!=null&&Math.sin(way-c.rider.rotation.y)<0?-1:1;c.fell=net.now()
  c.down=c.local.down=true;c.upAt=net.now()+fallen*1000;c.falls++
  sound.thud(3)
  if(c.bubble){dispose(c.bubble);c.bubble=null}
}
function talk(){
  if(!c||c.down)return
  const piece=pieces[current(now())]
  c.hold=net.now()+12000;say(piece.line)
  releaseMouse()
  ui.choose(who+' · melomaan','Ta pidurdab, keerab boomboxi veel valjemaks ja hüüab: '+piece.line+' ('+piece.composer+') Siis vaatab sind ootavalt. Kuidas meeldib?',
    verdicts.map(([label,,reply])=>[label,()=>{if(c){say(reply);c.hold=net.now()+3500}}]),{who:c.g,tale:true})
}

// ---- The sound: notes → the boombox's thin speaker (high- and low-pass) → loudness → walls and windows → panner.
function open(live){
  const {ctx,master}=live,input=ctx.createGain(),low=ctx.createBiquadFilter(),high=ctx.createBiquadFilter()
  const gain=ctx.createGain(),muffle=ctx.createBiquadFilter(),pan=ctx.createPanner()
  low.type='highpass';low.frequency.value=140;high.type='lowpass';high.frequency.value=5200
  gain.gain.value=0;muffle.type='lowpass';muffle.frequency.value=16000
  pan.panningModel='HRTF';pan.distanceModel='linear';pan.rolloffFactor=0;pan.refDistance=1;pan.maxDistance=1e4
  input.connect(low);low.connect(high);high.connect(gain);gain.connect(muffle);muffle.connect(pan);pan.connect(master)
  bus={ctx,input,low,high,gain,muffle,pan,heard:now(),notes:0}
}
function close(){
  if(!bus)return
  const old=bus;bus=null
  old.gain.gain.setTargetAtTime(0,old.ctx.currentTime,.1)
  setTimeout(()=>{for(const n of [old.input,old.low,old.high,old.gain,old.muffle,old.pan])n.disconnect()},800)
}
function music(t,metres,x,y,z){
  const live=sound.audio()
  if(!live||p.room!=='city'||w.game||metres>reach.quiet||!out(G.minutes??720)){close();return}
  if(metres>reach.hear&&!bus)return
  if(bus?.ctx!==live.ctx){close();open(live)}
  const clock=bus.ctx.currentTime,wall=through('maestro',x,z),cab=sound.heardFrom().amount
  const level=loudness(metres)*musicVolume()*wall.level*shade(cab,1,.4)
  bus.gain.gain.setTargetAtTime(level,clock,.12)
  bus.muffle.frequency.setTargetAtTime(Math.min(wall.hz,tone(cab,16000,700)),clock,.15)
  const q=bus.pan
  if(q.positionX){q.positionX.value=x;q.positionY.value=y;q.positionZ.value=z}else q.setPosition(x,y,z)
  // Notes are booked a quarter of a second ahead on the shared clock, as the accordion player's.
  const from=Math.max(bus.heard,t),to=t+.25
  if(to-from>2){bus.heard=to;return} // back from a long stall: skip, do not pile up notes
  if(level>0)for(const n of due(from,to)){play(live,bus.input,n.voice,n.n,n.when-t,n.seconds,n.level);bus.notes++}
  bus.heard=to
}

onFrame(345,dt=>{
  const city=p.room==='city'&&!w.game,metres=distance(ruupor),t=now(),ms=net.now()
  if(city&&metres<reach.build&&!c)build()
  if(c&&(!city||metres>reach.drop))drop()
  if(!c){music(t,Infinity,0,0,0);return afar(metres,reach.drop)}
  // The ruupor stands on the ground of the tile, which may load after it.
  c.pole.position.y=floor(ruupor.x,ruupor.z)
  const day=out(G.minutes??720)
  c.rider.visible=c.over.visible=day;c.local.down=!day||c.down
  if(!day){c.lag=0;music(t,Infinity,0,0,0);return}
  if(c.down&&ms>=c.upAt){c.down=c.local.down=false;say(complaint(c.falls-1))}
  const held=c.down||ms<c.hold
  // Held (a talk, a fall) he stays put on the clock: the lag grows with the time held, however slow the frames.
  if(held){if(c.since==null){c.since=t;c.lag0=c.lag}c.lag=c.lag0+speed*(t-c.since)}
  else{c.since=null;c.lag=catchUp(c.lag,Math.min(1,dt))} // B1636: a linear step with a capped dt, already alike at any frame rate
  const q=at(t,c.lag),y=floor(q.x,q.z),v=held?0:speed*(1+.6*Math.sign(c.lag))
  c.rider.position.set(q.x,y,q.z);const over=c.down?Math.min(1,(ms-c.fell)/600)**2:0;c.rider.rotation.set(0,q.a,.15+(c.side*1.42-.15)*over)
  c.over.position.set(q.x,y-1.4*over,q.z)
  if(c.bubble&&ms>c.quiet){dispose(c.bubble);c.bubble=null}
  if(metres<120){
    roll(c.actor,c.actor,'Bike',v,G.elapsed);hold(c.actor,c.actor,c.actor.userData.joints,'Bike') // B1822
    // The right hand off the handlebar, beating time to the piece that plays.
    const k=c.down?0:conducting(t),part=playing(t).part,j=c.actor.userData.joints
    if(k>0&&part.tune){
      const b=Math.PI*part.tune.bpm/60*t
      j.arms[1].rotation.set(1.22+(.9+.3*Math.sin(b))*k,0,.12+(.38+.1*Math.sin(b*.5))*k)
      j.forearms[1].rotation.x=.06+(.25+.25*Math.sin(b+1))*k
    }
  }
  music(t,Math.hypot(q.x-p.x,q.z-p.z),q.x,y+.9,q.z)
})
onPrompt(158.6,()=>c&&c.rider.visible&&!c.down&&free()&&distance(c.rider.position)<reach.talk&&ask('E',who+' · räägi',talk))

testApi({maestro:{ruupor,at,get built(){return !!c},said:()=>last,talk,hit:(kind='car')=>c?.local.hit(kind,p),
  get rider(){return c&&{x:c.rider.position.x,z:c.rider.position.z,a:c.rider.rotation.y,visible:c.rider.visible,down:c.down,lag:c.lag,bubble:!!c.bubble}},
  get audio(){return bus&&{level:bus.gain.gain.value,muffle:bus.muffle.frequency.value,at:[bus.pan.positionX?.value,bus.pan.positionZ?.value],
    model:bus.pan.panningModel,notes:bus.notes,state:bus.ctx.state,toMaster:true}},
  get piece(){return current(now())}}})
