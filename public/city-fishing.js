// B892: casting, waiting for a bite and pulling at the jetty. Others see the rod and good catches.
import {T,group,cyl,form,bake,ink,white,dispose} from './art.js'
import {catchFish} from './animals.js'
import {G,p,w,net,town,stats,outside,distance,onFrame,onPrompt,onEvent,ask,testApi} from './game.js'
import {toast} from './hud.js'
import {progress} from './progress.js'
import {now as season} from './season.js'
import * as sound from './sound.js'
import {ring} from './water-rings.js'
import {jetty,stand,float,cast,biting,pull,weight,known} from './fish-rules.js'
import {score} from './scores.js'
import {earn} from './earn.js'
import {track} from './job-registry.js'

const time=()=>net.now()/1000,rods=new Map(),catches=new Map()
let s=null,rest=0
// B1622: the biggest own catch, per identity on the server (progress.js; this browser's copy was 'kala:'+name).
const record=()=>{try{return +progress.get('kala',p.name)||0}catch{return 0}}
// The rod, the line and the float of one player. Drawn in the city's own frame.
function rod(){
  const g=group(outside),pole=group(g),bob=group(g)
  // The pole's local endpoints stay at ±.5 as the cast stretches and dips.
  form(pole,0x296872,[[-.5,.053,.053],[.5,.021,.021]],6)
  cyl(pole,0xbf8144,0,-.416,0,.076,.168,.076)
  for(const y of [-.492,-.347,-.186,.155,.48])cyl(pole,0xffc448,0,y,0,y<-.3?.08:.055,.016,y<-.3?.08:.055)
  cyl(pole,ink,.06,-.362,0,.121,.092,.063).rotation.z=Math.PI/2
  cyl(pole,0xffc448,.112,-.362,0,.089,.017,.046).rotation.z=Math.PI/2
  bake(pole,'fishing-pole')
  form(bob,0xe64232,[[-.087,.049,.049],[0,.148,.148],[.074,.063,.063]])
  cyl(bob,white,0,0,0,.15,.035,.15)
  cyl(bob,ink,0,.108,0,.018,.118,.018)
  cyl(bob,0xffc448,0,.162,0,.026,.057,.026)
  bake(bob,'fishing-float')
  const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xf2f6fa}));line.userData.own=true;line.frustumCulled=false;g.add(line)
  return {g,pole,bob,line}
}
function drop(id){const r=rods.get(id);if(!r)return;dispose(r.g);rods.delete(id)}
const up=new T.Vector3(0,1,0),hand=new T.Vector3(),tip=new T.Vector3(),end=new T.Vector3(),way=new T.Vector3()
function show(id,at,dip){
  if(!rods.has(id))rods.set(id,{...rod(),until:0})
  const r=rods.get(id),lie=town.waterAt?.(float.x,float.z)??null,surface=lie===null?w.ground(float)+(season.season==='winter'?.06:.2):lie+(season.season==='winter'?.06:0)
  hand.set(at.x,at.y+1.05,at.z);way.set(float.x-at.x,0,float.z-at.z).normalize();hand.addScaledVector(way,.3)
  tip.copy(hand).addScaledVector(way,1.9);tip.y+=1.1-(dip?.35:0)
  end.set(float.x,surface-(dip?.14+.05*Math.sin(time()*25):.02*Math.sin(time()*2)),float.z)
  const l=hand.distanceTo(tip);r.pole.position.copy(hand).lerp(tip,.5);r.pole.scale.y=l;r.pole.quaternion.setFromUnitVectors(up,way.copy(tip).sub(hand).normalize())
  r.bob.position.copy(end);if(dip&&time()-(r.rung||0)>.5){r.rung=time();ring(float.x,float.z,.4)} // B1264
  r.line.geometry.setFromPoints([tip,end]);return r
}
function stop(text){if(s)net.emit({fish:{over:1}});s=null;drop('me');if(text)toast(text)}
function go(){s=cast(time());ring(float.x,float.z,.45);net.emit({fish:{bite:+s.bite.toFixed(2)}});sound.thud(3);toast('Oota, kuni kork vajub, ja tõmba kohe')}
// Briefly show the catch beside the angler. Draw only known fish from a
// nearby player, at most one per angler, without changing the fishing rules.
function showCatch(id,at,name,kg){
  const species=known(name)
  if(!species?.kg||!Number.isFinite(kg)||kg<species.kg[0]||kg>species.kg[1])return
  if(!at||Math.hypot(at.x-stand.x,at.z-stand.z)>2.5||distance(stand)>80)return
  const o=catchFish(outside,name,kg)
  if(!o)return
  if(catches.has(id))dispose(catches.get(id).o)
  o.rotation.y=jetty.a+Math.PI/2
  o.position.set(at.x+.46*Math.cos(jetty.a),at.y+1.26,at.z-.46*Math.sin(jetty.a))
  catches.set(id,{o,start:G.elapsed,y:o.position.y})
}
function tug(){
  const c=pull(s,time(),season.season);rest=G.elapsed+.8
  if(c.early)return stop('Liiga vara · kala ujus minema')
  if(c.late)return stop('Kala sõi sööda ära')
  earn(stats,c.pay,'fishing');sound.ping()
  const best=record(),top=c.kg>best
  if(top)progress.set('kala',p.name,c.kg)
  showCatch('me',p,c.name,c.kg)
  net.emit({fish:{got:c.name,kg:c.kg}})
  if(c.kg>0)score('kala',c.kg) // B966: the biggest fish on the shared board
  stop(c.kg?'Püüdsid '+c.whom+' · '+weight(c.kg)+' · +€'+c.pay+(top&&best?' · sinu rekord!':''):'Õnge otsa jäi '+c.name+' · koristustasu +€'+c.pay)
}
onFrame(331,()=>{
  for(const [id,{o,start,y}] of catches){
    const age=G.elapsed-start
    if(age>=1.8||w.game||distance(stand)>80){dispose(o);catches.delete(id);continue}
    o.position.y=y+.21*Math.sin(age*Math.PI/1.8)
    o.userData.animate(age)
  }
  for(const [id,r] of rods)if(id!=='me'){
    const q=w.others.find(q=>q.id===id);if(!q||w.game||time()>r.until)drop(id);else show(id,q,time()>=r.bite)
  }
  if(!s)return
  if(w.game||p.ride||p.seat||p.swimming||distance(stand)>1.9)return stop('Õng on sees')
  if(time()>s.bite+5)return stop('Kala sõi sööda ära')
  show('me',p,biting(s,time()));G.objective=biting(s,time())?'TÕMBA! · E':'Õng on vees · oota, kuni kork vajub'
})
onPrompt(212,()=>{
  if(w.game||p.ride||p.seat||p.carry||distance(stand)>1.9||Math.abs(p.y-w.ground(stand))>1.6)return
  if(s)return ask('E',biting(s,time())?'Tõmba!':'Tõmba välja',tug)
  return G.elapsed>rest&&ask('E','Püüa kala'+(record()?' · rekord '+weight(record()):''),go)
})
onEvent(331,(e,by)=>{
  const f=e.fish;if(!f||typeof f!=='object'||w.game||by===net.id)return
  if(Number.isFinite(f.bite)&&f.bite-time()<15){const q=w.others.find(q=>q.id===by);if(q)Object.assign(show(by,q,false),{bite:f.bite,until:f.bite+5})}
  if(f.over)drop(by)
  if(f.got)showCatch(by,w.others.find(q=>q.id===by),f.got,f.kg)
  const c=known(f.got);if(c&&c.kg&&f.kg>=1&&f.kg<=c.kg[1]&&distance(stand)<80)toast(w.name(by)+' püüdis '+c.whom+' · '+weight(f.kg))
})
// B1881: the steps for the phone's Tööotsad.
track('fishing',{step:()=>s?{i:biting(s,time())?3:2,at:null}:distance(stand)<=1.9?{i:1,at:null}:{i:0,at:{x:stand.x,z:stand.z,label:'Šnelli tiik'}}})
testApi({fishing:{get state(){return s},rods}})
