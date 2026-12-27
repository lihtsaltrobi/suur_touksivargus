// B1585: the cutscene player. A script (cutscene-rules.js) plays for this player only: black bars slide in, the
// camera follows the scripted shots in the anchor's frame, the lines show as subtitles with the speaker's name and play
// their voice clip when one exists (voice.js; no clip, no sound), the characters the scene brings stand there and
// gesture while they talk. The player's keys, mouse and touch do nothing meanwhile; Esc or Space held (or a finger
// held on the screen) skips. A scene starts only on foot in the city (canPlay) and ends early if the player is knocked
// down or put in a vehicle. Per frame: one sample, the camera, at most a few figures; the subtitle is redrawn only when
// the line changes. Scenes not marked fixed keep the camera out of houses: from what a shot looks at to where it wants
// the camera, the first wall stops it (or the other side, or higher up: guardShot), and the people a scene brings round
// the player stand where there is room (pickHeading).
import {group,figure,dispose} from './art.js'
import {sample,length,timeline,lineAt,toWorld,facing,canPlay,broken,skipKeys,skipProgress,guardShot,pickHeading} from './cutscene-rules.js'
import {inside} from './city.js'
import {nearby} from './shoulder.js'
import {speak} from './voice-rules.js'
import {say} from './face-art.js'
import {releaseMouse} from './pointer.js'
import {loading} from './loading.js'
import {pad as gamepad,glyph} from './rumble.js'
import {G,onFrame,onSetup,testApi,p,w,ui,cab,copter,pad,camera,outside,down,floor,roof,seldom} from './game.js'

let run=null,el=null,held=null,played=0
const ears={x:0,y:0,z:0}
const now=()=>performance.now()/1000
// The flags canPlay() and broken() read.
export function situation(){
  return {room:p.room,game:!!w.game,ride:!!p.ride,seat:!!p.seat,passenger:!!G.passenger,heli:!!G.heli,boat:!!G.boat,
    flying:!!copter?.flying,cab:!!cab?.riding,flight:!!(G.flight||G.sailing),down:!!down(),loading:loading(),modal:!!ui?.modal,swimming:!!p.swimming}
}
export const active=()=>!!run
// Whether a point is in a house (the walls within r of the centre) or under the ground.
function solidAround(c,r){
  const close=nearby(G.walls||[],c.x,c.z,r)
  return (x,y,z)=>y<floor(x,z,y)+.25||close.some(b=>inside(b,x,z,.2)&&y<roof(b,x,z))
}
// A scene round the player turns so that its people and the way to them are in the open.
function roomFor(script,anchor){
  if(script.fixed||script.anchor!=='player'||!script.actors?.length)return anchor
  const blocked=solidAround(anchor,12)
  const a=pickHeading(anchor.a,a=>script.actors.every(({at})=>[1,.5].every(k=>{
    const q=toWorld({...anchor,a},[at[0]*k,1,at[1]*k]);return !blocked(q.x,q.y,q.z)&&!blocked(q.x,q.y+.7,q.z)})))
  return {...anchor,a}
}

function screen(){
  if(el)return el
  el=document.createElement('div');el.id='cutscene';el.lang='et';el.hidden=true
  el.innerHTML='<i class="bar top"></i><i class="bar bottom"></i><p class="sub" aria-live="polite"><b></b><span></span></p>'+
    '<div class="skip"><span>Hoia Esc või tühikut: jäta vahele</span><i></i></div>'
  document.body.append(el)
  // A finger or the mouse held anywhere skips too; nothing reaches the game under it.
  el.addEventListener('pointerdown',e=>{e.preventDefault();held??=now()})
  for(const k of ['pointerup','pointercancel','pointerleave'])el.addEventListener(k,()=>{held=null})
  el.addEventListener('contextmenu',e=>e.preventDefault())
  return el
}
// The figures a scene brings, standing in the anchor's frame.
function cast(script,anchor,characters){
  return (script.actors||[]).map(a=>{
    const q=toWorld(anchor,[a.at[0],0,a.at[1]]),to=a.face==='anchor'||!a.face?anchor:toWorld(anchor,[a.face[0],0,a.face[1]])
    const g=group(outside,q.x,anchor.y||0,q.z,facing(q,to)),look=characters[a.who].look
    return {who:a.who,g,body:figure(g,look.index,look.profile)}
  })
}
function pose(o,t,talking){
  o.body.userData.animate(t,false);if(talking)say(o.body,.15) // B1293
  const {arms,forearms}=o.body.userData.joints
  arms.forEach((a,i)=>{a.rotation.x=talking?(i?.55+.35*Math.sin(t*4.3):.25+.2*Math.sin(t*3.1+1)):(i?.12:.08)+.04*Math.sin(t*1.2+i)})
  forearms.forEach((f,i)=>{f.rotation.x=talking&&i?.7+.25*Math.sin(t*4.3):.3})
}

// Plays script at anchor ({x, y, z, a}); characters: who → {name, look}. onEnd(reason): 'done', 'skip' or 'cut'.
// False when the player is not free to watch.
export function play(script,anchor,characters,onEnd=()=>{}){
  if(run||!canPlay(situation()))return false
  screen()
  el.querySelector('.skip span').textContent=gamepad.on?'Hoia '+glyph('Space')+': jäta vahele':'Hoia Esc või tühikut: jäta vahele'
  releaseMouse();G.keys.clear();G.fireHeld=G.aimHeld=false
  if(pad){pad.forward=pad.side=0}
  anchor=roomFor(script,anchor)
  run={script,anchor,characters,onEnd,t:0,total:length(script),lines:timeline(script.lines),line:-2,actors:cast(script,anchor,characters),
    shot:-1,cam:null,blocked:script.fixed?null:solidAround(anchor,40),fixedAt:0,guarded:0}
  held=null;played++;still();shows()
  el.querySelector('.sub b').textContent='';el.querySelector('.sub span').textContent=''
  el.hidden=false;document.body.classList.add('cutscene')
  void el.offsetWidth;el.classList.add('on') // laid out first, so the bars slide in
  return true
}
export function stop(reason='skip'){
  if(!run)return
  const r=run;run=null;held=null
  for(const a of r.actors)dispose(a.g)
  el.classList.remove('on');document.body.classList.remove('cutscene')
  setTimeout(()=>{if(!run)el.hidden=true},500)
  G.keys.clear()
  try{r.onEnd(reason)}catch(e){console.error(e)}
}

onSetup(()=>{
  // Every key goes here first while a scene plays and no further; Esc and Space held skip it.
  window.addEventListener('keydown',e=>{
    if(!run)return
    e.stopImmediatePropagation()
    if(skipKeys.has(e.code)){e.preventDefault();if(!e.repeat)held??=now()}
  },true)
  window.addEventListener('keyup',e=>{if(run&&skipKeys.has(e.code))held=null},true)
})
// Before the walk (220): nothing held moves the player.
const still=onFrame(219,()=>{if(!run)return seldom;G.keys.clear();G.fireHeld=G.aimHeld=false})
// After the game's camera (500) and the selfie (506).
const shows=onFrame(507,dt=>{
  if(!run)return seldom
  if(broken(situation()))return stop('cut')
  run.t+=dt
  const r=run,s=sample(r.script,r.t,r.total),look=toWorld(r.anchor,s.look)
  let pos=toWorld(r.anchor,s.pos)
  if(r.blocked){
    // The walls round the scene, again every few seconds as tiles come in.
    if(G.elapsed>=r.fixedAt){r.fixedAt=G.elapsed+2;r.blocked=solidAround(r.anchor,40)}
    const g=guardShot(look,pos,r.blocked);if(g.hit||g.tried)r.guarded++
    // Eased towards where the guard puts it, so a wall passing by does not jerk the view; a new shot starts there.
    if(r.cam&&s.shot===r.shot){const k=1-Math.exp(-dt*8);for(const c of ['x','y','z'])r.cam[c]+=(g.pos[c]-r.cam[c])*k}
    else r.cam={...g.pos}
    pos=r.cam
  }
  r.shot=s.shot
  camera.position.set(pos.x,pos.y,pos.z);camera.lookAt(look.x,look.y,look.z)
  if(camera.fov!==50){camera.fov=50;camera.updateProjectionMatrix()} // view.js puts its own back next frame
  ears.x=pos.x;ears.y=pos.y;ears.z=pos.z
  const me=G.actors.get('me');if(me)me.visible=true
  const i=lineAt(r.script,r.t,r.lines)
  if(i!==r.line){
    r.line=i
    const l=r.lines[i],sub=el.querySelector('.sub')
    sub.querySelector('b').textContent=l?r.characters[l.who]?.name||'':''
    sub.querySelector('span').textContent=l?l.text:''
    if(l)speak(l.text,ears) // the clip if there is one; one speaker object, so a new line cuts the last
  }
  const talking=i>=0?r.lines[i].who:''
  for(const a of r.actors)pose(a,G.elapsed,a.who===talking)
  const k=skipProgress(held,now())
  el.querySelector('.skip i').style.width=Math.round(k*100)+'%'
  if(k>=1)return stop('skip')
  if(r.t>=r.total)stop('done')
})
testApi({cutscene:{
  get active(){return !!run},get id(){return run?.script.id||''},get t(){return run?.t??0},get total(){return run?.total??0},
  get line(){return run&&run.line>=0?{...run.lines[run.line]}:null},get shot(){return run?sample(run.script,run.t,run.total).shot:-1},
  get camera(){return {x:camera.position.x,y:camera.position.y,z:camera.position.z}},get played(){return played},get guarded(){return run?.guarded??0},get anchor(){return run?{...run.anchor}:null},
  get held(){return held!=null},get player(){return {x:p.x,y:p.y,z:p.z,a:p.a}},situation,canPlay:()=>canPlay(situation()),stop}})
