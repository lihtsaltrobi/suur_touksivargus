// B1920: what folk.js promises: the fall of somebody on the street, who lies there and gets up again, and the few words
// of those without a role.
import {T,sign,dispose} from './art.js'
import {locals} from './local-npcs.js'
import {groundBy,placeBy,throwTo,throws,awayFrom} from './falls.js'
import {tumble,stance} from './physics.js'
import {all,shown,played} from './folk.js'
import {reach,lying,rising,lineOf,downNote,stageOf} from './folk-rules.js'
import * as sound from './sound.js'
import {onFrame,onPrompt,testApi,ask,p,w,net,floor,down as playerDown,seldom,inTime} from './game.js'

// On demand: modules that build the town (balta.js, mayors.js) make people too, and their tests have no page for the HUD.
const toast=text=>import('./hud.js').then(m=>m.toast(text)).catch(()=>{})
const fallen=new Set(),speaking=new Set()
const v=new T.Vector3(),q=new T.Quaternion(),euler=new T.Euler()
let serial=1000
const inScene=o=>{while(o.parent)o=o.parent;return !!o.isScene}
function fall(e,{how='shot',from=null,since=net.now(),stay,loud,way=e&&from&&awayFrom(from,e.body.getWorldPosition(v))}){
  if(!e||e.down||e.minor)return false
  if(loud)sound.thud(3)
  const {body,model}=e,j=model.userData.joints
  body.updateWorldMatrix(true,false);model.updateWorldMatrix(true,false)
  const m=model.matrixWorld.elements,yaw=Math.atan2(m[8],m[10]),scale=Math.hypot(m[0],m[1],m[2])
  // From the feet of the figure itself: one who sits is sunk into the seat, and slides off it forward.
  v.setFromMatrixPosition(body.matrixWorld)
  const start={x:v.x,y:m[13],z:v.z},flat=Math.abs(body.rotation.x)>1,sits=j.legs[0].rotation.x>1.1
  let to=start
  const off=e.off||(sits?[0,.75]:null)
  if(off){
    const [r,a]=off,x=start.x+Math.cos(yaw)*r-Math.sin(yaw)*a,z=start.z-Math.sin(yaw)*r-Math.cos(yaw)*a
    to={x,y:start.y,z}
  }else if(!flat&&way!=null&&throws[how])to=throwTo(start,way,throws[how])
  if(sits||e.drop||flat){const y=floor(to.x,to.z,v.y);to={...to,y:e.drop||Math.abs(y-v.y)<1.5?y:v.y}}
  since=Math.min(since,net.now())
  // What they hold or wear beside the figure (a cap, leaflets, a clipboard) goes down with the body; words over the
  // head do not, nor what is marked userData.stays (a trolley).
  const limbs=new Set([j.body,...j.legs,...j.arms,...j.flaps||[],...j.feet||[]])
  if(model!==body){let a=model;while(a.parent!==body)a=a.parent;limbs.add(a)}
  const held=body.children.filter(c=>!limbs.has(c)&&!c.isSprite&&!c.isSkinnedMesh&&!c.userData.cloth&&!c.userData.stays).map(c=>({c,position:c.position.clone(),turn:c.quaternion.clone(),scale:c.scale.clone()}))
  for(const {c} of held)j.body.attach(c)
  const joints=[j.body,...j.legs,...j.shins,...j.arms,...j.forearms]
  const f={e,since:flat?since-2000:since,at:since,start,to,yaw,wait:stay??e.back,noted:!e.role,hid:[],held,
    fall:to.y<start.y-.3?Math.sqrt((start.y-to.y)/7):.2,
    pose:tumble(since,way!=null,{shot:how==='shot',was:stance(model),turn:way==null?0:yaw-way,ground:groundBy(to,yaw,scale),place:placeBy(to,yaw,scale)}),
    // What the module had: put back when they are up, and followed meanwhile (home).
    joints:joints.map(o=>[o,o.position.clone(),o.quaternion.clone()]),
    own:model===body?null:[model.position.clone(),model.quaternion.clone()],
    home:body.position.clone(),turn:body.rotation.clone(),wrote:body.position.clone(),wroteTurn:body.rotation.y}
  e.down=true;e.hurt=net.now();body.userData.laid=model.userData.laid=true
  if(e.bubble)hush(e)
  fallen.add(f);awake();e.onDown?.(how,from);draw(f)
  return true
}
const ease=k=>1-(1-k)*(1-k)
function draw(f){
  const {e}=f,{body,model}=e,now=net.now(),age=(now-f.since)/1000
  if(!body.parent){fallen.delete(f);return}
  // Where the module has put them this frame, whatever of it differs from what was written here.
  const at=body.position
  if(at.x!==f.wrote.x||at.z!==f.wrote.z){f.home.x=at.x;f.home.z=at.z}
  if(at.y!==f.wrote.y)f.home.y=at.y
  if(body.rotation.y!==f.wroteTurn)f.turn.copy(body.rotation)
  if(f.own&&model.position.y!==0)f.own[0].copy(model.position)
  body.parent.updateWorldMatrix(true,false)
  const home=v.copy(f.home).applyMatrix4(body.parent.matrixWorld),far=Math.hypot(home.x-f.to.x,home.z-f.to.z)>3
  const {stage,r}=stageOf((now-f.at)/1000,f.wait,far)
  if(stage==='done')return rise(f)
  const k=ease(Math.min(1,Math.max(0,age/.62))),d=Math.min(1,Math.max(0,age/f.fall)),{start,to}=f,u=stage==='up'?r/rising:0
  const x=start.x+(to.x-start.x)*k,y=start.y+(to.y-start.y)*d*d,z=start.z+(to.z-start.z)*k
  at.set(x+(home.x-x)*u,y+(home.y-y)*u,z+(home.z-z)*u)
  body.parent.worldToLocal(at)
  euler.setFromQuaternion(body.parent.getWorldQuaternion(q),'YXZ')
  body.rotation.set(0,f.yaw-euler.y,0)
  if(f.own){model.position.set(0,0,0);model.quaternion.identity()}
  f.wrote.copy(at);f.wroteTurn=body.rotation.y
  if(body.matrixAutoUpdate===false)body.updateMatrix()
  f.pose(model,stage==='up'?lying+r:Math.min(lying,Math.max(0,age)))
  // The name and the words over the head do not hang over somebody on the ground.
  for(const o of model===body?[body]:[body,model])for(const c of o.children)if(c.isSprite&&c.visible){c.visible=false;f.hid.push(c)}
  if(!f.noted&&now-f.at>1200){f.noted=true;toast(downNote(e.name))} // after the "Hit" of the shot
}
function rise(f){
  const {e}=f,{body,model}=e
  fallen.delete(f)
  for(const [o,position,turn] of f.joints){o.position.copy(position);o.quaternion.copy(turn)}
  for(const {c,position,turn,scale} of f.held)if(c.parent){body.add(c);c.position.copy(position);c.quaternion.copy(turn);c.scale.copy(scale)}
  if(f.own){model.position.copy(f.own[0]);model.quaternion.copy(f.own[1])}
  body.position.copy(f.home);body.rotation.copy(f.turn)
  if(body.matrixAutoUpdate===false)body.updateMatrix()
  for(const c of f.hid)c.visible=true
  e.down=false;body.userData.laid=model.userData.laid=false;e.onUp?.()
}
// ---- A word with those who have no E of their own.
function hush(e){if(e.bubble){if(e.bubble.parent)dispose(e.bubble);e.bubble=null}speaking.delete(e)}
function say(e){
  hush(e);sound.blip()
  const text=lineOf(e.lines,e.seed??=serial++*7,e.n=(e.n??-1)+1,(net.now()-(e.hurt??-Infinity))/1000)
  e.bubble=sign(e.body||e.actor,text,0,2.7,0,Math.min(4.6,.15*text.length+.6),.34,'#ffffff','#172537',true)
  e.until=net.now()+4000;speaking.add(e);awake()
  return text
}
let near=null,look=0,tidy=0
const away=e=>{
  const q=e.actor.position
  if(e.seen&&e.body)q.setFromMatrixPosition(e.body.matrixWorld) // B1982: nobody else may have asked about them in this frame
  return Math.abs(q.y-p.y)<1.8?Math.hypot(q.x-p.x,q.z-p.z):Infinity
}
function nearest(){
  let best=reach;near=null
  for(const e of all){
    if(e.talk===false||e.down||e.away(p.x,p.z,reach)||!shown(e))continue
    const d=away(e)
    if(d<best){best=d;near=e}
  }
  // Those of modules that keep their own entry in local-npcs.js.
  for(const e of locals){
    if(e.body||e.talk===false||e.lawful||e.down||!e.actor.visible)continue
    const d=away(e)
    if(d<best){best=d;near=e}
  }
}
// After every module that places or poses people (the last at 505), before the picture.
const awake=onFrame(506,()=>{
  const now=net.now()
  for(const f of fallen)draw(f)
  for(const e of speaking)if(now>e.until||e.down)hush(e)
  const clock=performance.now()
  if(clock<tidy)return fallen.size||speaking.size?undefined:inTime((tidy-clock)/1000)
  tidy=clock+2000
  // Thrown away with their module's group; one whose tile is still being built has not been in the scene yet.
  for(const e of all)if(!inScene(e.body)&&(e.seen||clock-e.born>120e3)){all.delete(e);locals.delete(e);speaking.delete(e)}
})
// Last of all: whoever has a role, a door, a vehicle or a passer-by (230) by them comes first.
onPrompt(261,()=>{
  if(w.game||p.room!=='city'||p.ride||p.seat||p.carry||playerDown())return false
  const clock=performance.now()
  if(clock>=look){look=clock+150;nearest()}
  if(!near||near.down||away(near)>reach)return false
  const e=near
  return ask('E','Räägi',()=>say(e))
})
testApi({folk:{
  get people(){return [...all].filter(e=>e.down||shown(e)).map(e=>({name:e.name,x:e.actor.position.x,y:e.actor.position.y,z:e.actor.position.z,down:e.down,talk:e.talk,minor:!!e.minor,said:e.bubble?1:0}))},
  get size(){return all.size},
  word(name){const e=[...all].find(e=>e.name===name&&e.lines&&!e.down&&shown(e));return e?say(e):''}, // B2308: as with E
  hit(name,kind='shot'){const e=[...all].find(e=>e.name===name&&!e.down&&shown(e));e?.hit(kind,p);return !!e},
  // Everybody down is up at the next frame.
  up(){for(const f of fallen)f.wait=0}}})
played({fall})
