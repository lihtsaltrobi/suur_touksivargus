// B1787 (Kristiina): the player's own umbrella. The key - (or the chip on a phone) opens and closes it while it rains or
// snows; held down it opens the choice of eight, which this browser remembers. It goes away by itself wherever the hand
// or the sky is not free and comes back after (umbrella-rules.js). p.umbrella, the id while it is up, goes with the
// player's snapshot; the server lets a known one through (server/msg/position.mjs). Everybody's is drawn here: the palm
// held before the shoulder on foot and on a scooter or bicycle, the stick upright from it whatever the body does, and
// now and then a strong wind turns it, for all at the same moment (weather-npc-rules.js flip).
import {T,group} from './art.js'
import {kinds,known,stored,fits,fresh,step,press,HOLD,falling,opacity,levelOf,patter} from './umbrella-rules.js'
import {geometry,material,portrait,top} from './umbrella-art.js'
import {lay} from './hand-place-rules.js'
import {hand as palm} from './guns.js'
import {flip,live} from './weather-npc-rules.js'
import {walled} from './shelter-rules.js'
import {inside} from './city.js'
import {audio} from './sound.js'
import {physical,scheme} from './key-scheme-rules.js'
import {keyName} from './controls-data.js'
import {G,onKey,onFrame,onUi,onSetup,testApi,p,w,net,ui,cab,copter,camera,scene,touch,down} from './game.js'
import {releaseMouse} from './pointer.js'

const KEY='Slash',me=fresh()
let kind=1,hints=0
const save=(k,v)=>{try{localStorage.setItem(k,String(v))}catch{}}
try{kind=stored(localStorage.getItem('umbrella'));hints=+localStorage.getItem('umbrellaHint')||0}catch{}

// ---- Whether it is up.
const fall=()=>Math.max(live.mood.rain,live.mood.snowfall)
// Out of doors, with nothing else in the hands. walled: under the floor above, not under an open canopy.
const outdoors=()=>!w.game&&p.room==='city'&&!G.indoor&&!G.cabin&&!G.passenger&&!cab.riding&&!G.heli&&!G.boat&&!G.flight&&!G.rescue
let roofed=false,looked=0
function under(){
  if(G.elapsed-looked>.25||G.elapsed<looked){looked=G.elapsed;roofed=walled(G.solids||G.walls,p.x,p.y+1.7,p.z,inside)}
  return roofed
}
const busy=()=>copter.flying||G.bino||G.holding||G.rifle||down()
onFrame(465,dt=>{
  // A blow given or taken, a shot, a gun in the hand: a fight, and the hand stays free a little longer after it.
  const hot=!!p.act||!!p.aim||p.weapon>0
  const place=outdoors(),free=place&&!under()&&!busy()&&fits(p,net.clock())
  const up=step(me,{fall:fall(),free,fight:hot},dt)
  p.umbrella=up?kind:undefined
  G.umbrella=place&&fall()>falling&&!p.seat&&(!p.ride||fits({room:'city',ride:p.ride},0))?me.open?'open':'shut':null
})

// ---- The key: short opens and closes, held opens the choice.
let held=0,pressed=-1
function toggle(){
  const rides=!p.ride||fits({room:'city',ride:p.ride},0),what=press(me,{fall:fall(),place:outdoors()&&rides&&!p.seat&&!p.swimming&&!under()})
  if(what==='dry')return w.toast('Praegu ei saja, vihmavarju pole vaja')
  if(what==='inside')return w.toast('Siin pole vihmavarju vaja')
  me.open=what==='open'
  if(me.open){
    me.dry=me.wait=0;hints=9;save('umbrellaHint',hints)
    if(p.weapon>0){w.fists=true;G.aimHeld=G.fireHeld=false} // the gun goes away, the hand is needed
  }
}
onKey(158,e=>{
  if(e.code!==KEY||w.game)return
  clearTimeout(held);pressed=e.timeStamp
  held=setTimeout(()=>{held=0;choose()},HOLD*1000)
  return true
})
onSetup(()=>{
  addEventListener('keyup',e=>{
    if(e.code!==KEY||pressed<0)return
    const brief=e.timeStamp-pressed<HOLD*1000;pressed=-1;clearTimeout(held);held=0
    if(!brief)return
    // On a page that hung for a moment the choice came up before the key was seen to go: it was a short press all the same.
    if(sheet?.open)sheet.close()
    if(!ui.modal)toggle()
  })
  addEventListener('blur',()=>{clearTimeout(held);held=0;pressed=-1})
})

// ---- The choice.
let sheet=null
function choose(){
  if(ui.modal||w.game)return
  releaseMouse()
  if(!sheet){
    sheet=document.createElement('dialog');sheet.id='umbrellas';sheet.lang='et';sheet.setAttribute('aria-labelledby','umbrellasTitle')
    sheet.innerHTML='<h2 id="umbrellasTitle">Vali vihmavari</h2><div role="group"></div><button class="close" aria-label="Sulge">×</button>'
    sheet.querySelector('.close').onclick=()=>sheet.close()
    const box=sheet.querySelector('div')
    for(const {id,name} of kinds){
      const b=document.createElement('button'),c=document.createElement('canvas'),s=document.createElement('span')
      c.width=c.height=176;c.setAttribute('aria-hidden','true');s.textContent=name;b.type='button';b.dataset.id=id;b.append(c,s);portrait(c,id)
      b.onclick=()=>pick(id);box.append(b)
    }
    sheet.onkeydown=e=>{
      e.stopPropagation()
      const list=[...box.children],i=list.indexOf(document.activeElement),n=Number(/^Digit([1-9])$/.exec(e.code)?.[1])
      const wide=Math.max(1,Math.round(box.clientWidth/(list[0].offsetWidth||1))),by={ArrowRight:1,ArrowLeft:-1,ArrowDown:wide,ArrowUp:-wide}[e.code]
      if(n&&list[n-1]){e.preventDefault();list[n-1].click()}
      else if(by){e.preventDefault();list[(Math.max(0,i)+by+list.length)%list.length].focus()}
      else if(e.code===KEY&&!e.repeat){e.preventDefault();sheet.close()}
      else if(e.code==='KeyE'&&!e.repeat){e.preventDefault();e.target.closest('div button')?.click()}
    }
    sheet.addEventListener('pointerdown',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()}})
    document.body.append(sheet)
  }
  for(const b of sheet.querySelectorAll('div button'))b.setAttribute('aria-pressed',String(+b.dataset.id===kind))
  sheet.showModal();sheet.querySelector('[aria-pressed=true]')?.focus()
}
// Whoever chooses one in the rain wants it over their head.
function pick(id){
  if(!known(id))return
  kind=id;save('umbrella',id);sheet?.close()
  if(!me.open&&fall()>falling)toggle()
}

// ---- A short word the first times it rains, until it has been opened once.
let told=false,since=0
onUi(430,()=>{
  if(!(fall()>falling)){told=false;since=0;return}
  if(told||hints>=3||me.open||G.umbrella!=='shut'||ui.modal||p.ride)return
  if(!since)since=G.elapsed
  if(G.elapsed-since<4)return
  told=true;save('umbrellaHint',++hints)
  const what=fall()===live.mood.snowfall?'Lund sajab':'Sajab'
  w.toast(touch.on?what+'! Nupp ☂ avab vihmavarju, hoia all ja vali':what+'! Klahv '+keyName(physical(scheme.map,KEY)||KEY)+' (parema Shifti kõrval) avab vihmavarju, hoia all ja vali')
})

// ---- Everybody's umbrellas, by player: {open 0..1, kind, group, mesh, out}.
const list=new Map(),far=110
const shoulder=new T.Vector3(),at=new T.Vector3(),was=[new T.Quaternion(),new T.Quaternion()],up=new T.Quaternion(),turn=new T.Quaternion(),size=new T.Vector3(),e=new T.Euler(0,0,0,'YXZ')
// Where the palm is held, from the right shoulder in the way the body faces, and how the stick leans back over the head.
const hold=[.2,-.235,-.31],over=[.2,.12]
function drop(id,u){u.g?.removeFromParent();list.delete(id)}
function draw(id,o,q,dt){
  let u=list.get(id)
  const want=q.umbrella&&!o.pose&&!o.act&&o.body?known(q.umbrella):undefined
  if(!u){if(!want)return;list.set(id,u={open:0,kind:want,g:group(scene),mesh:null,out:false,flip:0});u.g.name='umbrella'}
  if(want&&want!==u.kind)u.kind=want
  if(want&&!u.open)swish(id,o,.5)
  if(!want&&u.want)swish(id,o,.3)
  u.want=want
  // It opens in a third of a second, and is gone as fast when the hand is needed.
  u.open=want?Math.min(1,u.open+dt*3):Math.max(0,u.open-dt*5)
  const joints=o.body?.userData.joints,eye=camera.position,d=o.position.distanceTo(eye)
  if(!u.open||!joints||o.pose||o.act)return drop(id,u)
  u.g.visible=o.visible&&o.body.visible&&d<far
  if(!u.g.visible)return
  if(!u.mesh){u.mesh=new T.Mesh(geometry(u.kind),material(u.kind));u.mesh.name='umbrella';u.g.add(u.mesh)}
  // The arm: the palm goes before the shoulder, in the way the body faces, however the torso leans.
  const arm=joints.arms[1],fore=joints.forearms[1],k=u.open*u.open*(3-2*u.open),yaw=o.rotation.y,C=Math.cos(yaw),S=Math.sin(yaw)
  o.updateWorldMatrix(true,true);o.body.getWorldScale(size)
  was[0].copy(arm.quaternion);was[1].copy(fore.quaternion)
  shoulder.copy(arm.position);arm.parent.localToWorld(shoulder)
  // In a gust it is wrenched about and the hand shakes it right.
  const wind=live.mood.wind,f=wind>.45&&want?flip('player'+(id==='me'?net.id:id),live.seconds,wind):0,t=G.elapsed,shake=f*Math.sin(t*15)
  const x=(hold[0]+(q.ride?.07*k:0))*size.x+.04*shake,y=(hold[1]+.03*Math.abs(shake))*size.y,z=hold[2]*size.z
  at.set(shoulder.x+x*C+z*S,shoulder.y+y,shoulder.z-x*S+z*C);arm.parent.worldToLocal(at).sub(arm.position)
  lay(arm,fore,at)
  arm.quaternion.slerpQuaternions(was[0],turn.copy(arm.quaternion),k);fore.quaternion.slerpQuaternions(was[1],turn.copy(fore.quaternion),k)
  arm.updateWorldMatrix(false,true)
  // The stick stands up from the palm, leaning back over the head, forwards a little at speed and into the wind.
  const pace=q.ride?Math.min(1,Math.abs(q.speed||0)/6):Math.min(1,(o.pace||0)/6)
  e.set(over[1]-.2*pace+.02*Math.sin(t*1.9+yaw)*(1+wind*2)+.1*shake,yaw,over[0]+.015*Math.sin(t*1.3)*(1+wind*2)+.12*shake)
  up.setFromEuler(e)
  u.g.position.set(...palm);fore.localToWorld(u.g.position);u.g.quaternion.copy(up)
  const out=f>.5
  if(out!==u.out){u.out=out;if(want)gust(id,o,out)}
  const spread=(.12+.88*k)*(1-.55*Math.abs(Math.sin(Math.PI*f)))
  u.g.scale.set(size.y*spread,size.y*(.55+.45*k),size.y*spread)
  u.mesh.geometry=geometry(u.kind,out)
  // Near the camera, and between it and one's own back, it is see-through.
  const cx=u.g.position.x,cy=u.g.position.y+(top-.15)*size.y,cz=u.g.position.z,gap=Math.hypot(cx-eye.x,cy-eye.y,cz-eye.z)
  u.level=levelOf(opacity(id==='me',gap,(eye.y-cy)/(gap||1)));u.mesh.material=material(u.kind,u.level)
}
onFrame(476,dt=>{
  if(!w.game){
    for(const [id,o] of G.actors){
      const q=id==='me'?p:w.others.find(x=>x.id===id)
      if(q&&(q.umbrella||list.has(id)))draw(id,o,q,dt)
    }
  }
  for(const [id,u] of list)if(w.game||!G.actors.has(id))drop(id,u)
  drum(dt)
})

// ---- Sounds, through the game's own master: its volume and mute hold for them too.
const loud=(id,o)=>id==='me'?1:Math.max(0,1-o.position.distanceTo(camera.position)/18)**2*.7
function burst(level,seconds,hz,to,q=.8){
  const a=audio();if(!a||level<=.01)return
  const {ctx,master}=a,t=ctx.currentTime,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  src.buffer=drops(ctx);f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(to,t+seconds)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+seconds)
  src.connect(f);f.connect(g);g.connect(master);src.start(t,2+Math.random()*.8,seconds+.05)
}
let sounds=0
const swish=(id,o,level)=>{sounds++;burst(level*loud(id,o),.22,500,1500)}
// The canvas claps over with a snap of the ribs; shaken right it claps back.
function gust(id,o,out){sounds++;const l=loud(id,o);burst(1.1*l,.3,out?320:520,out?900:260,.6);if(out)burst(.5*l,.05,2600,2200,3)}
// Three seconds of sound made once: two of drops on taut cloth, one of plain noise for the claps.
let made=null
function drops(ctx){
  if(made?.ctx===ctx)return made.buffer
  const n=ctx.sampleRate,buffer=ctx.createBuffer(1,3*n,n),d=buffer.getChannelData(0)
  for(let i=0;i<150;i++){
    const from=Math.floor(Math.random()*2*n),hz=260+Math.random()*620,loudness=.12+.5*Math.random()**3,long=Math.floor(n*(.012+.02*Math.random()))
    for(let k=0;k<long*4;k++)d[(from+k)%(2*n)]+=loudness*Math.exp(-k/long)*(Math.sin(k/n*hz*6.283)*.7+(Math.random()-.5)*.5)
  }
  for(let i=2*n;i<3*n;i++)d[i]=Math.random()*2-1
  made={ctx,buffer};return buffer
}
let rain=null,nextDrum=0,level=0
function drum(){
  const u=list.get('me');level=u?.want?patter(live.mood.rain,live.mood.snowfall,u.open):0
  const a=audio()
  if(!a||!rain&&!level||a.ctx.currentTime<nextDrum&&rain?.ctx===a.ctx)return
  const {ctx,master}=a,t=ctx.currentTime;nextDrum=t+.08
  if(rain?.ctx!==ctx){
    if(!level)return
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
    src.buffer=drops(ctx);src.loop=true;src.loopStart=0;src.loopEnd=2;f.type='lowpass';f.frequency.value=1900;g.gain.value=0
    src.connect(f);f.connect(g);g.connect(master);src.start();rain={ctx,g}
  }
  rain.g.gain.setTargetAtTime(.3*level,t,.15)
}
testApi({umbrella:{me,hold,over,choose,pick,toggle,KEY,get kind(){return kind},get patter(){return level},get sounds(){return sounds},get gain(){return rain?.g.gain.value??0}, get list(){return [...list].map(([id,u])=>({id,kind:u.kind,open:+u.open.toFixed(2),out:u.out,visible:!!u.g?.visible,level:u.level,y:u.g?.position.y,x:u.g?.position.x,z:u.g?.position.z}))},
  hint(){hints=0;told=false;since=0}}})
