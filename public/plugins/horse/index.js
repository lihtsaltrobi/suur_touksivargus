import {way} from '../../room-door.js'
import {T,box,cyl,group,batch,figure,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along,frame} from '../../venues.js'
import {reach,power,maxPower,msPerMetre,toHoop,judge,after,offSpot,arc,flightMs,slackAt,worth,winner,outAt,win,BOT,court as match} from './rules.js'
import {walk} from '../../bot-rules.js'
import {earn} from '../../earn.js'
// The basketball court at Vana-Kalamaja 9 in Kalamaja, OSM way 26904027 (leisure=pitch,
// sport=basketball, two hoops; © OpenStreetMap contributors, ODbL 1.0, retrieved 2026-12-16).
// It is 30 × 18.5 m. The room uses the court's own frame: the west hoop's rim at (0,-6), its
// baseline at z −7.6, the centre line at z 7.4 and the east hoop mirrored at z 20.8.
export const court=frame(133.1,-577.86,1.378)
// The marker stands in the gap of the west side fence, on the footpath beside the court.
const door=court.world(-11.2,7.4)
export const manifest={name:'Viis miinust',at:along(door.x,door.z),icon:'●',color:0xff993a,peaceful:true}
let w,ball,charging,shot,seen,spot,ground,bot,bar,last,alone,sent
// The loose ball waits on the court just inside the side gap, within reach of a player who walks in.
const rest=[-7.8,.37,7.4]
const hoop={x:0,z:-6} // the west rim, where every throw goes
// B968: alone one plays the computer, on the rules of Varbola's and Võsu's courts: these are the spots it throws from.
const {spotFor,botThrow,botChance}=match({rim:hoop,bot:BOT,spots:[{x:2,z:-.5},{x:-3.6,z:-1.6},{x:.5,z:1.6},{x:4.4,z:-2.4},{x:-1.6,z:-2.2},{x:-5.2,z:-.6}]})
const waitAt={x:7.4,z:2.5},paces=3
const players=()=>w.members.length===1?[w.net.id,BOT]:w.members
const name=id=>id===BOT?'Arvuti':id===w.net.id?'Sina':w.name(id)
function ring(g,r,y,z,c,arc=Math.PI*2,turn=0){
  const ring=new T.Mesh(new T.TorusGeometry(r,.05,8,56,arc).rotateZ(turn),new T.MeshStandardMaterial({color:c}))
  ring.userData.own=true;ring.rotation.x=Math.PI/2;ring.position.set(0,y,z);g.add(ring)
}
// One half of the court: key, free-throw line, three-point arc and the hoop on its post.
function half(g){
  box(g,0xcd6a51,0,.055,-4.7,4.9,.02,5.8)
  box(g,white,0,.065,-1.8,4.9,.02,.08)
  const cut=Math.asin(1.6/6.75)
  ring(g,6.75,.065,-6,white,Math.PI+2*cut,-cut)
  cyl(g,ink,0,1.7,-8.1,.18,3.4,.18)
  box(g,ink,0,3.3,-7.3,.12,.12,1.6)
  box(g,white,0,3.5,-6.52,1.8,1.05,.08)
  box(g,ink,0,3.35,-6.47,.6,.45,.03)
  box(g,white,0,3.35,-6.443,.51,.363,.031)
  box(g,0xff5522,0,3.052,-6.448,.251,.086,.165)
  box(g,0x246177,0,.785,-8.1,.378,1.49,.372)
  for(const d of [-1,1])box(g,ink,d*.418,3.503,-6.947,.087,.089,1.181).rotation.y=d*.755
  ring(g,.42,3.05,-6,0xff5522)
  // Two runs of crossed cords, open below the basket.
  for(let i=0;i<10;i++)for(const d of [-1,1]){
    const a=i*Math.PI/5,b=a+d*.53
    const x=.41*Math.cos(a),z=.41*Math.sin(a),u=.247*Math.cos(b),v=.247*Math.sin(b)
    const net=box(g,white,(x+u)/2,2.803,-6+(z+v)/2,.022,.022,Math.hypot(u-x,.494,v-z))
    net.lookAt(g.localToWorld(new T.Vector3(u,2.556,-6+v)))
  }
}
// The court as it stands in the city, drawn in court coordinates.
function draw(g){
  box(g,0x4f5d63,0,-.18,7.4,21,.42,33)
  box(g,0x418c88,0,-.17,7.4,18.5,.44,30)
  for(const d of [-1,1]){
    box(g,white,d*9.25,.065,7.4,.08,.02,30)
    box(g,white,0,.065,7.4+d*15,18.5,.02,.08)
  }
  box(g,white,0,.065,7.4,18.5,.02,.08)
  ring(g,1.8,.065,7.4,white)
  half(g);half(group(g,0,0,14.8,Math.PI))
  // A ball-stop fence behind each hoop and a low rail along the sides, open at the centre line.
  for(const z of [-8.6,23.4]){
    for(let x=-10.25;x<=10.3;x+=4.1)cyl(g,ink,x,1.6,z,.1,3.2,.1)
    for(const y of [1,2.1,3.2])box(g,0x2c3a44,0,y,z,20.5,.06,.06)
  }
  for(const d of [-1,1])for(const [a,b] of [[-8.6,5.4],[9.4,23.4]]){
    for(let z=a;z<=b+.05;z+=(b-a)/4)cyl(g,ink,d*10.25,.6,z,.1,1.2,.1)
    for(const y of [.55,1.15])box(g,0x2c3a44,d*10.25,y,(a+b)/2,.06,.06,b-a)
  }
  batch(g)
}
// The city tile under the marker draws the court and keeps trees and benches off it.
export function scenery(t){
  const {x,z}=court.world(0,7.4)
  ground=t.height(x,z)
  draw(group(t.g,court.x,ground,court.z,court.a))
  t.keep.push([x,z,18])
}
function basketball(root){
  const ball=new T.Mesh(new T.SphereGeometry(.28,32,24),new T.MeshStandardMaterial({color:0xff7923}))
  ball.userData.own=true
  root.add(ball)
  function seam(point){
    const points=Array.from({length:48},(_,i)=>point(i*Math.PI/24).multiplyScalar(.28))
    const path=new T.CatmullRomCurve3(points,true)
    const line=new T.Mesh(new T.TubeGeometry(path,64,.006,5,true),new T.MeshStandardMaterial({color:ink}))
    line.userData.own=true
    ball.add(line)
  }
  seam(a=>new T.Vector3(0,Math.sin(a),Math.cos(a)))
  seam(a=>new T.Vector3(Math.sin(a),0,Math.cos(a)))
  for(const d of [-1,1])seam(a=>{
    const x=.26+.43*Math.cos(a)**2,r=Math.sqrt(1-x*x)
    return new T.Vector3(d*x,r*Math.sin(a),r*Math.cos(a))
  })
  ball.position.set(...rest)
  ball.rotation.z=.38
  return ball
}
export function enter(world){
  w=world;charging=shot=seen=null;alone=false;sent=null;last=w.now()
  // Play starts where the player stood: the city turns so the court lines up with the room.
  const at=court.local(w.back.x,w.back.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  w.warp(clamp(at.x,-9.4,9.4),clamp(at.z,-8,22.8),w.back.a-court.a)
  if(ground==null)draw(group(w.root,0,-.05,0))
  else{
    const o=court.local(0,0)
    w.outside.visible=true;w.outside.rotation.y=-court.a;w.outside.position.set(o.x,-ground-.05,o.z);w.outside.updateMatrix() // B1703: the city root is frozen
  }
  spot=cyl(w.root,0xffd24b,0,.075,0,2.4,.035,2.4);spot.visible=false
  // The fence posts stand in the city; the room keeps the matching colliders.
  for(const d of [-1,1])w.solids.push(solid(d*10.25,7.4,.2,32,1.2),solid(0,7.4+d*16,20.5,.2,3.2))
  way(w,-10.15,7.4,Math.PI/2,{half:1,draw:false}) // the gap in the side fence, where the marker is
  ball=basketball(w.root)
  bot=Object.assign(figure(w.root,3),{at:{...waitAt,a:0},path:[],t:0,up:0});bot.visible=false
  bar=powerBar()
}
// The power bar: the green zone lies where the hoop is and narrows with the distance. No numbers (B968).
function powerBar(){
  const o=document.createElement('div'),zone=document.createElement('i'),fill=document.createElement('i'),hint=document.createElement('span')
  o.id='throwBar';o.hidden=true
  o.style.cssText='position:fixed;left:50%;bottom:112px;transform:translateX(-50%);width:min(340px,70vw);padding:10px 12px;border-radius:12px;background:#182232e6;color:#fff;font:600 14px DM,Arial;text-align:center;pointer-events:none;z-index:5'
  const rail=document.createElement('div')
  rail.style.cssText='position:relative;height:18px;border-radius:9px;background:#34435c;overflow:hidden;margin-bottom:7px'
  zone.style.cssText='position:absolute;top:0;bottom:0;background:#3bb56a'
  fill.style.cssText='position:absolute;top:5px;bottom:5px;left:0;width:0;background:#fff;border-radius:4px'
  rail.append(zone,fill);o.append(rail,hint);document.body.append(o)
  return {o,zone,fill,hint}
}
function showBar(on,d){
  bar.o.hidden=!on
  if(!on)return
  const s=slackAt(d),pc=m=>Math.max(0,Math.min(100,m/maxPower*100))
  bar.zone.style.left=pc(d-s)+'%';bar.zone.style.width=pc(d+s)-pc(d-s)+'%'
  bar.fill.style.width=charging?pc(power(w.now()-charging))+'%':'0'
  const text=worth(d)>1?'Kaugvise · kes seda ei korda, saab kaks miinust':'Lähivise · kes seda ei korda, saab ühe miinuse'
  if(bar.hint.textContent!==text)bar.hint.textContent=text
}
function turn(){const ps=players();return ps.includes(w.state.turn)?w.state.turn:ps[0]}
// Where the loose ball waits: on the gold spot when it must be matched, else by the free-throw line after a throw.
const looseAt=s=>s.challenge?[s.attempt.x,.37,s.attempt.z]:s.attempt?[1.2,.37,-1.4]:rest
function take(){
  if(w.distance(ball.position)>reach)return w.toast('Mine pallile lähemale')
  w.change({owner:w.net.id,turn:w.net.id})
}
export function key(k){
  if(k==='KeyF'&&w.state.owner===w.net.id&&turn()===w.net.id&&!charging)charging=w.now()
}
export function release(k){
  if(k!=='KeyF'||!charging||turn()!==w.net.id)return
  const pw=power(w.now()-charging);charging=null
  if(w.state.challenge&&offSpot(w.p,w.state.attempt))return w.toast('Mine tagasi kuldsesse ringi')
  throwBy(w.net.id,w.p,pw)
}
// One throw by `by` from q {x,z,a}: the room hears it, and every page shows the flight and its result.
function throwBy(by,q,pw){
  const {x,z}=q,d=toHoop(q,hoop),{hit,X,Z}=judge(q,pw,hoop,slackAt(d)),ps=players()
  const {scores,out,challenge,next}=after(w.state,ps,by,hit)
  const attempt={t:w.now(),x,z,X,Z,hit,out,by,worth:worth(d)}
  if(out)attempt.win=winner(scores,ps,by)
  sent=attempt.t
  w.change({owner:null,turn:next,scores:out?{}:scores,challenge,attempt},null,()=>{sent=null})
}
// The computer's turn: it walks to its spot (or the gold one), looks up and throws.
function botTurn(dt,mine,flying){
  const at=bot.at,s=w.state
  if(bot.goal!==(mine?waitAt:s.attempt?.t||0)){
    bot.goal=mine?waitAt:s.attempt?.t||0;bot.t=0
    bot.path=[mine?{...waitAt}:{...spotFor({challenge:s.challenge,attempt:s.attempt,round:bot.round=(bot.round||0)+1},w.p)}]
  }
  const there=flying&&!mine?false:walk(at,bot.path,paces,dt)
  if(there){at.a=Math.atan2(at.x-hoop.x,at.z-hoop.z);bot.t+=dt}
  bot.position.set(at.x,.07,at.z);bot.rotation.y=at.a
  bot.userData.animate(w.now()/1000,!there&&bot.path.length>0)
  bot.up=Math.max(0,bot.up-dt)
  if(!mine&&there&&!flying&&bot.t>.55||bot.up)bot.userData.joints.arms.forEach(q=>q.rotation.set(2.5,0,0))
  if(mine||flying||!there||bot.t<1.1||sent!=null)return
  const d=toHoop(at,hoop),q=botThrow(at,Math.random()<botChance(d),Math.random())
  bot.up=.5;throwBy(BOT,q,q.pw)
}
export function tick(){
  const now=w.now(),dt=Math.min(.1,(now-last)/1000);last=now
  // Alone at first: a fresh game against the computer, not the minuses somebody left behind.
  if((w.members.length===1)!==alone){
    alone=!alone;bot.visible=alone;charging=null
    if(alone){bot.at={...waitAt,a:0};bot.goal=null;w.change({owner:null,turn:w.net.id,scores:{},challenge:false,attempt:null});w.toast('Arvuti mängib vastu · viis miinust kaotab, võit +'+win+' €')}
  }
  const s=w.state,t=turn(),mine=t===w.net.id,held=s.owner===t
  if(sent!=null&&s.attempt?.t===sent)sent=null
  spot.visible=!!s.challenge
  if(s.challenge)spot.position.set(s.attempt.x,.075,s.attempt.z)
  if(s.attempt&&s.attempt.t!==seen){
    // One who walks in sees no old throw.
    const old=seen==null&&now-s.attempt.t>flightMs
    seen=s.attempt.t
    if(!old){shot={...s.attempt,told:false}}
  }
  const f=shot?(now-shot.t)/flightMs:2
  if(shot&&f>=1&&!shot.told){shot.told=true;told(shot)}
  if(f<1){
    const u=Math.max(0,f),q=arc(shot,u)
    ball.rotation.x=u*Math.PI*4
    ball.position.set(q.x,q.y,q.z)
  }else if(held){
    const owner=mine?w.p:t===BOT?null:w.others.find(p=>p.id===t)
    if(owner)ball.position.set(owner.x+.52,owner.y+1.22,owner.z)
  }else if(t===BOT)ball.position.set(bot.at.x+.35,1.25,bot.at.z)
  else{
    ball.position.set(...looseAt(s))
    if(mine&&w.distance(ball.position)<reach)w.prompt('E','Võta pall',take)
  }
  if(alone)botTurn(dt,mine,f<1)
  showBar(mine&&held&&f>=1,toHoop(w.p,hoop))
  const goal=!mine?name(t)+(t===BOT?' viskab':' viskab · oota'):held?'Sihi korvi · hoia F, lase lahti rohelisel':'Võta pall'
  const row='miinuseid: '+players().map(id=>name(id)+' '+(s.scores?.[id]||0)).join(', ')
  return goal+(s.challenge?mine?' · korda viset kuldsest ringist':' · peab viset kordama':'')+' · '+row+' · X lahku'
}
// What a throw did, once the ball is down.
function told(s){
  const who=name(s.by)
  if(s.out){
    if(s.win===w.net.id){earn(w.stats,win,'horse');return w.toast('Võit! '+who+' sai viis miinust · +'+win+' €')}
    return w.toast((s.by===w.net.id?'Said viis miinust':who+' sai viis miinust')+' · võitis '+name(s.win)+' · uus mäng')
  }
  w.toast(who+(s.hit?s.worth>1?' · korv kaugelt!':' · korv!':' · mööda'))
}
export function exit(){w.outside.position.set(0,0,0);w.outside.rotation.y=0;w.outside.updateMatrix();bar.o.remove();w=ball=spot=bot=bar=null;charging=null}
