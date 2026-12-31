// B883: the spring bonfire on Stroomi rand in play (rules kevadtuli-rules.js, shapes kevadtuli-art.js). The clock says
// what goes on and where each guest is; the server (server/kevadtuli.mjs) says how much wood lies on the stack, who lit
// it, who carries what and who dances, so everybody near sees the same fire. The page only asks. A sausage is bought
// and roasted here, as other food. Nothing runs while the player is far off but one comparison a frame.
import {pedestrian,box,cyl,lit,group,sign,dispose,orb} from './art.js'
import {LAMP} from './lit-rules.js'
import * as K from './kevadtuli-rules.js'
import {pit,build,pose,kindle,out,burn,load,ring} from './kevadtuli-art.js'
import {accordionist,squeeze} from './accordion.js'
import {wardrobe} from './crowd.js'
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {setBenches,seat} from './bench-rules.js'
import {chats} from './shops.js'
import {give} from './snack.js'
import {puff} from './puffs.js'
import {share} from './puffs-rules.js'
import {headingOf} from './facing.js'
import {hulls} from './thing-rules.js'
import {simple} from './lamps.js'
import {tune,due,play,waltz} from './tunes.js'
import {musicVolume} from './music.js'
import {loudness} from './busker-rules.js'
import {heard as through} from './hush.js'
import {daylightAt} from './clock.js'
import {releaseMouse} from './input.js'
import * as sound from './sound.js'
import {toast,mapMarks} from './hud.js'
import {track} from './job-registry.js'
import {G,onSetup,onFrame,onPrompt,testApi,ask,deed,p,w,stats,net,ui,town,outside,camera,floor,down,distance,seldom,afar} from './game.js'

// A polka in G written for this fire, eight bars played twice.
const polka=tune(126,[
  ['accordion',.15,`d5:.5 b4:.5 g4:.5 b4:.5 d5:1 d5:1 | e5:.5 c5:.5 a4:.5 c5:.5 e5:2 | f#5:.5 e5:.5 d5:.5 c5:.5 b4:.5 c5:.5 a4:1 | b4:.5 d5:.5 g5:1 d5:2 |
    d5:.5 b4:.5 g4:.5 b4:.5 d5:1 g5:1 | e5:.5 g5:.5 e5:.5 c5:.5 a4:2 | c5:.5 b4:.5 a4:.5 b4:.5 c5:.5 e5:.5 d5:.5 f#4:.5 | g4:1 b4:.5 d5:.5 g5:1 -:1`],
  ['accordion',.06,`g2:1 b3+d4:1 d3:1 b3+d4:1 | a2:1 c4+e4:1 e3:1 c4+e4:1 | d3:1 c4+f#4:1 a2:1 c4+f#4:1 | g2:1 b3+d4:1 d3:1 b3+d4:1 |
    g2:1 b3+d4:1 d3:1 b3+d4:1 | c3:1 c4+e4:1 a2:1 c4+e4:1 | d3:1 c4+f#4:1 d3:1 c4+f#4:1 | g2:1 b3+d4:1 g2:1 -:1`],
  ['drums',.05,'kick:1 hat:1 kick:1 hat:1 | '.repeat(7)+'kick:1 hat:1 kick:1 kick:1'],
])
const shop={x:-2509.5,z:-1179.3,name:'Kadaka Naelakamber'} // the hardware shop nearest to the beach
const c={},q={x:0,z:0,a:0},now=()=>held??net.now()+(view?.shift||0)+skew
let view=null,you=null,skew=0,held=null,asked=0,looked='',show=null,fest=null,marked=false,told=0,phase='',phaseId=0,secs=0,clock=0
let since=0,turned=0,leaving=0,roast=0,held0=0,bus=null,heard=0,text='',notedId=0,notedPhase='',board=null,drift=0,last=''
const loads=new Map(),mark={id:'kevadtuli',x:K.site.x,z:K.site.z,color:0xff8b1f,icon:'🔥',label:K.name}
// Not whether a list is open: the action list (actions.js) runs its choice only while the choice is still offered.
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!down()&&!G.boat&&!G.heli
const mine=()=>view?view.ring.indexOf(net.id):-1
const wood=()=>view&&view.id===c.id?view.wood:0
function send(o){
  if(!net.online)return toast('Levi pole')
  if(performance.now()-asked<300)return
  asked=performance.now();net.send({kevadtuli:o})
}

// ---- What the server says.
const answers={
  take:()=>{sound.thud(.6);toast('Sületäis käes · vii lõkke juurde')},
  buy:()=>{sound.clang();w.destination={x:K.site.x,z:K.site.z};toast('Alused seljas! Auto katusele mahuvad ka · vii Stroomi randa, tee on kaardil')},
  bring:m=>{sound.thud(1.2);toast(m.n>1?'Terve koorem! Riit kasvas mühinal · +'+m.n:'Riit kasvas · +'+m.n)},
  light:()=>{sound.ping();toast('Panid tule otsa! Astu nüüd paar sammu tagasi.')},
  dance:()=>{toast('Käest kinni! Astu eemale, kui jalg väsib')},
  leave:()=>{},
}
function receive(m){
  const was=view
  if(m.id!==undefined)view={id:m.id,wood:m.wood,by:m.by,ring:m.ring||[],carry:m.carry||{},shift:m.shift||0}
  if(m.you)you=m.you
  if(m.error){last=m.error;toast(m.error)}
  if(m.did){last=m.did;answers[m.did]?.(m)}
  if(m.did==='dance'){since=0;turned=0;leaving=0}
  if(m.paid){
    last='paid';deed('kevadtuli')
    toast('🔥 Aitäh abi eest! '+(m.paid.points?'Puid '+m.paid.points+(m.paid.dance?' ja ':''):'')+(m.paid.dance?'ringtants':'')+(m.paid.pay?' · +€'+m.paid.pay:' · tänaseks on kõik tasutud, au jääb'));sound.ping()
  }
  if(fest&&was&&view.by&&!was.by&&view.id===c.id&&distance(K.site)<200)toast('🔥 '+K.litBy(view.by))
}
onSetup(()=>{
  net.onKevadtuli=receive;if(net.kevadtuli)receive(net.kevadtuli)
  kindle(outside)
  track('kevadtuli',{note:()=>{const q=K.at(now());return q.phase==='rest'||q.phase==='embers'?'Järgmine kogunemine kell '+K.wall(K.upcoming(now())):''}})
  // Every hardware shop of the map sells the big load over its counter.
  chats.push(s=>s.id==='raud'&&['🔥 Alused ja kuivad lauad kevadtulele · €'+K.kinds.big.price,()=>send({buy:true})])
})

// ---- The guests.
function person(g,role){
  const o=group(g),body=stand(pedestrian(o,role.seed%4,wardrobe(role.seed),true),true)
  folk(o,{name:K.people[role.role],model:body,lines:K.lines[role.role]}) // B1920
  if(role.role==='müüja'){box(body,0xefe6d2,0,1.12,-.14,.44,.62,.06);cyl(body,0xefe6d2,0,1.86,0,.3,.16,.3)}
  let torch=null
  if(role.role==='tulehoidja'){
    box(body,0xe8c04a,0,1.22,0,.52,.46,.32)
    torch=group(body.userData.joints.forearms[1],0,-.38,-.05);torch.rotation.x=-1.6
    cyl(torch,0x5c3d2b,0,.2,0,.05,.7,.05);lit(torch,0xff8b1f,LAMP,0,.62,0,.16,.24,.16);orb(torch,0xffc93d,0,.68,0,.18,.26,.18)
  }
  return {role,o,body,torch}
}
function open(){
  fest=build(outside,(x,z)=>floor(x,z))
  fest.crowd=group(outside);fest.crowd.name=K.name+' · rahvas';fest.count='';fest.bubble=null
  fest.people=K.guests.map(role=>{
    if(role.role!=='mängija')return person(fest.crowd,role)
    const o=group(fest.crowd);return {role,o,man:accordionist(o)}
  })
}
function close(){
  if(!fest)return
  dispose(fest.g);dispose(fest.crowd);fest=null;out();setBenches('kevadtuli',[]);sat=0
  if(pit.solid)pit.solid.h=pit.y+.3
}
const beatOf=t=>(t-K.from.burn)*polka.bpm/60
function people(dt){
  const t=c.t,beat=beatOf(t)
  for(const g of fest.people){
    const {role,o,body}=g;K.guestAt(role,t,q);o.visible=q.shown
    if(!q.shown){g.off=null;continue}
    // Knocked down: they lie where they fell, and hurry back to their place once they are up.
    if(isDown(body?o:g.man.body)){g.off??={x:0,z:0};g.off.x=o.position.x;g.off.z=o.position.z;continue}
    if(g.off){
      const dx=q.x-g.off.x,dz=q.z-g.off.z,d=Math.hypot(dx,dz)
      if(d<.3)g.off=null
      else{
        const k=Math.min(1,2.6*dt/d);g.off.x+=dx*k;g.off.z+=dz*k
        o.position.set(g.off.x,floor(g.off.x,g.off.z),g.off.z);o.rotation.y=headingOf(dx,dz);step(g,body||g.man.body);continue
      }
    }
    o.position.set(q.x,floor(q.x,q.z)+(g.man&&!q.walking?.18:0),q.z);o.rotation.y=q.a
    if(g.man){
      if(q.walking){step(g,g.man.body)}else squeeze(g.man,playing()?t:null)
      continue
    }
    if(q.dance>.02){ring(body.userData.joints,beat+role.deg,q.dance);g.gait=null;continue}
    step(g,body)
    const j=body.userData.joints
    if(!q.walking){
      // Tiiu holds the torch up; the others clap a little while they wait for the fire.
      if(g.torch){g.torch.visible=t<K.from.burn;if(g.torch.visible){j.arms[1].rotation.x=1.5;j.forearms[1].rotation.x=.5}}
      else if(role.role==='tantsija'&&(t+role.seed)%23<5&&playing()){const k=.12*Math.abs(Math.sin(t*6));j.arms.forEach((a,i)=>{a.rotation.set(1.05,0,(i?-1:1)*(.18+k));j.forearms[i].rotation.x=.7})}
    }
  }
  // Tiiu counts the last seconds aloud.
  const says=c.phase==='light'&&c.left<=10?K.countdown(c.left):c.phase==='light'?'Kohe süütame!':''
  if(says!==fest.count){
    fest.count=says;if(fest.bubble)dispose(fest.bubble)
    fest.bubble=says?sign(fest.people[8].o,says,0,2.55,0,Math.max(1,.17*says.length+.5),.5,'#ffffff','#8f2f1c',true):null
  }
}
// The walk of a figure whose place is its holder's: stepNpc measures the metres by the position it is given.
function step(g,body){
  g.at??={position:g.o.position,userData:body.userData}
  stepNpc(g.at,clock,g.role.deg)
}

// ---- The fire and what stands round it.
let sat=0,puffed=0
function things(dt,metres){
  const t=c.t,size=K.sizeOf(wood(),t),by=view?.id===c.id&&view.by
  // The stack grows log by log, not in jumps of a load.
  drift+=(size-drift)*(held==null?Math.min(1,dt*1.5):1)
  const power=K.strength(t,by),left=K.standing(t),dark=t<K.from.burn?0:Math.min(1,(t-K.from.burn)/160)
  pose(fest,drift,left,dark)
  let ready=0
  for(let k=0;k<fest.things.length;k++){
    const o=fest.things[k],s=K.up(k,t),flat=k===7?1:s;o.visible=s>.01
    if(o.visible)o.scale.set(flat,s,flat)
    if(k<4&&s>.98)ready|=1<<k
  }
  if(pit.solid)pit.solid.h=pit.y+Math.max(.3,left*3*drift)
  if(ready!==sat){sat=ready;setBenches('kevadtuli',K.benches.filter((_,k)=>ready>>k&1).map(b=>{return seat(b.x,b.z,b.a,0,0,floor(b.x,b.z)+.49,2.4,0,{r:1.1,view:'kevadtule ääres'})}))}
  burn(power,drift,K.heat(t),Math.min(1,1.5*(1-daylightAt(G.minutes))),secs,camera)
  if(power>.05||t>K.from.embers&&t<K.total-30){
    puffed+=dt*share(Math.min(70,metres*.6),simple())*(power>.05?3.2*power:.8)
    while(puffed>=1){puffed--;puff(t>K.from.burn+8?'fume':'steam',K.site.x,pit.y+1+3.4*power*drift,K.site.z,0,0,1+1.1*power*drift)}
  }
}
function notice(){
  if(board?.parent&&notedId===c.id&&notedPhase===c.phase)return
  if(board)dispose(board)
  const s=text=K.notice(now(),c);notedId=c.id;notedPhase=c.phase;const g=group(outside,K.board.x,floor(K.board.x,K.board.z),K.board.z,K.board.a)
  g.name=K.name+' · teade';sign(g,s,0,1.38,.04,2.8,.36,'#efe6d2','#5c3d2b');board=g
}
// What the players carry, on their arms, or on the roof of what they drive.
function carried(){
  const list=view?.carry||{}
  for(const [id,l] of loads)if(list[id]!==l.kind||!G.actors.has(id===String(net.id)?'me':+id)){dispose(l.g);loads.delete(id)}
  for(const id in list){
    const me=+id===net.id,o=G.actors.get(me?'me':+id),u=me?p:w.others.find(v=>v.id===+id)
    if(!o||!u||u.room!=='city'||w.game||Math.hypot(o.position.x-camera.position.x,o.position.z-camera.position.z)>120){const l=loads.get(id);if(l)l.g.visible=false;continue}
    let l=loads.get(id)
    if(!l)loads.set(id,l={kind:list[id],g:load(outside,list[id])})
    // On the roof of a car, on the back of who walks or cycles; an armful before the chest.
    const big=l.kind==='big',car=u.ride&&hulls[u.ride]?.size[0]>=1&&hulls[u.ride],a=o.rotation.y
    const ahead=car?0:big?-.24:.36,up=car?car.high+.06:big?1.12:1.02
    l.g.visible=true;l.g.position.set(o.position.x-Math.sin(a)*ahead,o.position.y+up,o.position.z-Math.cos(a)*ahead)
    l.g.rotation.set(big&&!car?Math.PI/2-.12:0,a,0,'YXZ');l.g.scale.setScalar(big&&!car?.68:1)
    if(!u.ride&&!big&&o.body&&!o.pose&&!o.act)o.body.userData.joints.arms.forEach((h,i)=>{h.rotation.set(.75,0,(i?1:-1)*.12);o.body.userData.joints.forearms[i].rotation.x=.75})
  }
}

// ---- The music: a waltz while the people gather, the polka in the ring.
const playing=()=>c.phase==='burn'||c.phase==='gather'&&c.t>50
function music(metres){
  const live=sound.outside(),level=playing()&&p.room==='city'&&!w.game&&fest&&!isDown(fest.people[9].man.body)?loudness(metres)*musicVolume():0
  if(!live||level<=0){if(bus){const b=bus;bus=null;b.gain.gain.setTargetAtTime(0,b.ctx.currentTime,.1);setTimeout(()=>{b.gain.disconnect();b.air.disconnect()},800)}return}
  if(bus?.ctx!==live.ctx){
    bus={ctx:live.ctx,gain:live.ctx.createGain(),air:live.ctx.createBiquadFilter()};bus.gain.gain.value=0;bus.air.type='lowpass';bus.air.frequency.value=20000
    bus.gain.connect(bus.air);bus.air.connect(live.master);heard=0
  }
  const wall=through('kevadtuli',K.stage.x,K.stage.z),song=c.phase==='burn'?polka:waltz,zero=c.id+(c.phase==='burn'?K.from.burn:50),t=now()/1000
  bus.gain.gain.setTargetAtTime(level*wall.level,live.ctx.currentTime,.12);bus.air.frequency.setTargetAtTime(wall.hz,live.ctx.currentTime,.12)
  // Notes are booked a quarter of a second ahead on the clock everybody shares, none past the phase's end.
  const start=Math.max(heard,t),to=Math.min(t+.25,t+c.left)
  if(to>start){for(const n of due(song,start-zero,to-zero))play(live,bus.gain,n.voice,n.n,n.when+zero-t,n.seconds,n.level);heard=to}
}

const turnTo=a=>a-2*Math.PI*Math.round(a/(2*Math.PI)) // the short way round
// ---- In the ring: the player is carried along by its sway, may look about, and walks out of it by walking.
function dancing(dt){
  const n=mine()
  if(n<0||performance.now()<leaving)return
  if(c.phase!=='burn'||!free()||p.moving||p.jump||distance(K.site)>K.near.ring+2){leaving=performance.now()+1500;asked=0;send({dance:false});return}
  since+=dt;K.slot(n,c.t,q)
  const k=Math.min(1,since/.8),e=k>=1?1:Math.min(1,dt*7)
  p.x+=(q.x-p.x)*e;p.z+=(q.z-p.z)*e
  const s=K.swing(c.t)
  if(k<1)p.a+=turnTo(q.a-p.a)*e;else p.a-=s-turned // the camera goes round with the ring
  turned=s;p.y=floor(p.x,p.z);G.vy=0;G.grounded=true
}

// The sausage browns while its holder stands by the fire; a step away or a bite takes it off.
function roasting(){
  const s=stats.snack,d=K.doneness((net.now()-roast)/1000),mine=/^vorst:/.test(s?.k||'')
  if(!mine||s.left<held0||p.moving||!free()||c.phase!=='burn'||distance(K.site)>K.near.light){
    roast=0;if(mine)toast(K.roasts[s.k.slice(6)].say+' · F amps')
  }else if(s.k!=='vorst:'+d){give('vorst:'+d);held0=stats.snack.left;if(d==='kuldne')sound.ping()}
}

onFrame(226,dt=>{ // after the benches (225): before the camera and the others hear where the player is
  if(!view?.ring.length)return seldom
  dancing(dt)
})
onFrame(343,dt=>{
  secs+=dt;clock=now()/1000;K.at(now(),c)
  const city=p.room==='city'&&!w.game,metres=city?distance(K.site):1e9
  if(c.phase!=='rest'!==marked){marked=!marked;const i=mapMarks.indexOf(mark);if(marked)mapMarks.push(mark);else if(i>=0)mapMarks.splice(i,1)}
  if(c.phase!==phase||c.id!==phaseId){
    const known=phase&&(phaseId===c.id||c.phase==='gather');phase=c.phase;phaseId=c.id
    if(known&&K.says[phase]&&metres<(phase==='gather'?K.reach.call:400))toast(K.says[phase])
  }
  if(c.phase==='rest'&&metres<K.reach.call){
    const call=K.calls.find(s=>c.left<=s&&c.left>s-8)
    if(call&&told!==c.id+call){told=c.id+call;toast(K.callText(call))}
  }
  if(net.uid&&looked!==net.uid+':'+net.id&&metres<K.reach.seen){looked=net.uid+':'+net.id;net.send({kevadtuli:{look:true}})}
  const built=metres<K.reach.seen&&!!town.current?.(K.site.x,K.site.z)?.built
  if(built){if(metres<120)notice()}else if(board&&metres>K.reach.gone){dispose(board);board=null}
  if(c.phase==='rest'||metres>K.reach.gone||!city){if(fest)close();music(1e9);return board?undefined:afar(metres,K.reach.gone)}
  if(!fest){if(!built)return;drift=K.sizeOf(wood(),c.t);open()}
  things(dt,metres);people(dt);music(Math.hypot(K.stage.x-p.x,K.stage.z-p.z))
  if(roast)roasting()
  if(metres<60&&!G.objective){
    const n=K.crowdWood(c.t)+wood()
    if(c.phase==='gather')G.goal('kevadtuli','Too riidast lõkkele puid · '+n+'/'+K.full+' · süütame '+Math.floor((K.from.light-c.t)/60)+':'+String(Math.floor((K.from.light-c.t)%60)).padStart(2,'0')+' pärast')
    else if(c.phase==='light')G.goal('kevadtuli','Oota, lõke süttib '+Math.ceil(c.left)+' s pärast')
    else if(c.phase==='burn')G.goal('kevadtuli','Tantsi lõkke ümber · see põleb veel '+Math.floor(c.left/60)+':'+String(Math.floor(c.left%60)).padStart(2,'0'))
  }
})
// The figures of the players: the ring's step over the walk (470) and the hands (475); what is carried goes along.
onFrame(476,()=>{
  if(p.room!=='city'||w.game||!view)return seldom
  if(view.ring.length&&c.phase==='burn'&&distance(K.site)<120)for(let i=0;i<view.ring.length;i++){
    const id=view.ring[i];if(!id||id===net.id&&performance.now()<leaving)continue
    const o=G.actors.get(id===net.id?'me':id);if(o?.body&&!o.pose&&!o.act)ring(o.body.userData.joints,beatOf(c.t)+i)
  }
  if(loads.size||Object.keys(view.carry).length)carried()
  else if(!view.ring.length)return seldom
})

// ---- E.
function read(){
  releaseMouse()
  const next=c.phase==='gather'||c.phase==='light'?'Lõke süüdatakse kell '+K.wall((c.id+K.from.burn)*1000):(c.phase==='burn'?'Lõke juba põleb, tule ringi! ':'')+'Järgmine kogunemine on kell '+K.wall(K.upcoming(now()))
  ui.choose(K.name,next+'. '+'Kes tahab kevadet, toob puid: sületäis riidast või alused rauapoest. Mida kõrgem riit, seda suurem tuli.'+
    (you?.fires?' Sina oled aidanud '+you.fires+' korda ja toonud '+you.wood+' puud.':''),
    [['Näita teed rauapoodi · '+shop.name,()=>{w.destination={x:shop.x,z:shop.z};toast('Tee: '+shop.name)}],['Sulge',()=>{}]],{here:true})
}
onPrompt(157.7,()=>{
  if(!free())return false
  const metres=distance(K.site)
  if(metres>32)return false
  if(mine()>=0&&performance.now()>leaving)return ask('E','Lahku ringist',()=>{leaving=performance.now()+1500;send({dance:false})})
  if(you?.load&&!K.mayBring(p,c,you))return ask('E','Lao riita · '+K.kinds[you.load].name,()=>send({bring:true}))
  if(you&&!K.mayLight(p,c,you,view?.by))return ask('E','Süüta kevadtuli!',()=>send({light:true}))
  if(you&&!K.mayTake(p,c,you))return ask('E','Võta sületäis puid · '+(K.kinds.small.most-you.small)+' veel',()=>send({take:true}))
  if(distance(K.board)<K.near.board)return ask('E','Loe teadet',read)
  if(!fest||c.phase==='rest')return false
  if(distance(K.stall)<K.near.stall&&K.up(4,c.t)>.9&&!stats.snack&&c.phase!=='embers'&&!isDown(fest.people[10].o))return ask('E','Vorst pulga otsa · €'+K.sausage.price,()=>{
    if(stats.money<K.sausage.price)return toast('Vorsti jaoks on vaja €'+K.sausage.price)
    stats.money-=K.sausage.price;give('vorst:toores');toast('Vorsti-Volli: „Toores veel! Tule kohal läheb kuldseks.“')
  })
  if(!roast&&stats.snack?.k==='vorst:toores'&&c.phase==='burn'&&metres<K.near.light)return ask('E','Küpseta vorsti',()=>{roast=net.now();held0=stats.snack.left;toast('Vorst on tule kohal · astu eemale, kui see on kuldpruun')})
  if(!K.mayDance(p,c,view?.ring.filter(Boolean).length||0))return ask('E','Tantsi ringis kaasa',()=>send({dance:true}))
  return false
})
testApi({kevadtuli:{K,send:o=>{asked=0;send(o)},get view(){return view},get you(){return you},get id(){return net.id},get last(){return last},get phase(){return {...c}},
  get objects(){return fest?{people:fest.people.map(g=>({role:g.role.role,x:g.o.position.x,z:g.o.position.z,shown:g.o.visible})),things:fest.things.filter(o=>o.visible).length}:null},
  get roast(){return roast},get loads(){return [...loads.values()].map(l=>({kind:l.kind,shown:l.g.visible,x:l.g.position.x,y:l.g.position.y,z:l.g.position.z}))},
  // Moves this page's festival clock so that t seconds of the running one have passed, for pictures (still: it stands
  // there); null: back.
  set(t,still){skew=0;held=null;if(t!=null)skew=((view?.id??K.at(now()).id)+t)*1000-now();if(still)held=now();return K.at(now())},
  // This page's own copy of the shared state, for pictures.
  show:o=>receive({...view,id:K.at(now()).id,...o}),
  board:()=>text}})
