// B2092: a submarine of one's own in the game (rules: sub-rules.js). It is bought, brought, boarded and left as the other boats of
// one's own (autod.js, own-craft.js, boats.js); here is what a boat does not do: diving, air and battery, the view behind it, through
// its window and through the periscope, its lamp, and how it and everybody else's are seen under water (deep.js).
import {T} from './art.js'
import {subs,isSub,fresh,plumb,paceAt,room,divable,scope,under,float,ahead,low,left,pack,validDive,covers,dent} from './sub-rules.js'
import {stepBoat,boats,surface,ride,quay} from './boat-rules.js'
import {craftKey,craftBy} from './autod-rules.js'
import {riseOf} from './pad-street-rules.js'
import {water,deckAt,embark,binocular,drop} from './boats.js'
import {underPier} from './boat-rules.js'
import {ships,waterline} from './yacht.js'
import {afloat} from './ships.js'
import {mineOf,pilotOf} from './own-craft-state.js'
import {prepare,rules,art,root,lamp,scare,near,bubble,probe,parts} from './deep.js'
import {crew,busy,toggleWindow,eye,draw as drawCrew,lampOf,material,line as crewLine,wayOf,aboard,again,places} from './sub-crew.js' // B2212
import {validBerth,lampPower} from './sub-crew-rules.js'
import {driverOf} from './seatkeep-rules.js'
import {daylightAt} from './clock.js'
import {toShip,besideHull} from './yacht-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onUi,testApi,p,w,net,town,camera,ui,pad,seats,seldom,distance} from './game.js'
import {show} from './screen.js'

const {keys,actors}=G
// ---- The shape: the yard's (sub-art.js), its upper hull in the owner's colour; one geometry for the town's picture and the deep one.
let shapes=null,coming=false
const made=new Map() // type+colour → {hull,glass}
function shapeOf(type,color){
  if(!shapes){if(!coming){coming=true;import('./sub-art.js').then(m=>{shapes=m},()=>{coming=false})}return null}
  const key=type+color;let s=made.get(key);if(s)return s
  const g=shapes.submarine(type,{hull:1,engine:1,fit:1}),[hull,glass]=g.children,top=new T.Color().setHex(shapes.looks[type].top),to=new T.Color().setHex(color??shapes.looks[type].top),c=hull.geometry.attributes.color
  for(let i=0;i<c.count;i++)if(Math.abs(c.getX(i)-top.r)+Math.abs(c.getY(i)-top.g)+Math.abs(c.getZ(i)-top.b)<.004)c.setXYZ(i,to.r,to.g,to.b)
  // Its bow is +z in the yard; everything in the game goes along −z.
  for(const m of g.children)m.geometry.rotateY(Math.PI)
  s={hull:hull.geometry,glass:glass?.geometry,paint:hull.material,pane:glass?.material};made.set(key,s);return s
}
// For boats.js boatModel: the thing is there at once, its shape when the file is.
export function subModel(o,type,color){
  o.name=boats[type].name
  const put=()=>{
    const s=shapeOf(type,color);if(!s)return false
    for(const [g,m] of [[s.hull,s.paint],[s.glass,s.pane]])if(g){const q=new T.Mesh(g,m);q.userData.tileGeometry=true;q.castShadow=q.receiveShadow=m===s.paint;if(m!==s.paint)q.renderOrder=2;o.add(q)}
    return true
  }
  if(!put()){let n=0;const t=setInterval(()=>{if(put()||++n>200||!o.parent)clearInterval(t)},100)}
}

// ---- Driving it. b is the boat of boats.js, b.dive what sub-rules.js keeps of it.
// Where the town is not loaded yet, far out on the bay, the sea is as high as everywhere: the ship does not jump.
const level=(x,z)=>town.waterAt(x,z)==null?waterline():deckAt(x,z)-ride+surface
export const heightOf=b=>level(b.x,b.z)+float(b.type)-b.dive.depth
let said={},floorNow=0,roofNow={t:-9,d:0},camUnder=false
const say=(k,text,every=6)=>{if(G.elapsed-(said[k]??-99)<every)return false;said[k]=G.elapsed;toast(text);return true}
// The depth of the sea under the whole hull; 0 where the bay has no floor to dive over: lakes, rivers, the edge of its map.
export function floorAt(b){
  const r=rules();if(!r||!r.inside(b.x,b.z)||town.waterAt(b.x,b.z)!=null)return 0
  const l=boats[b.type].length*.45,x=Math.sin(b.a)*l,z=Math.cos(b.a)*l,f=Math.sign(b.speed)*Math.min(8,Math.abs(b.speed)*1.2)
  return Math.min(r.clear(b.x,b.z),r.clear(b.x+x,b.z+z),r.clear(b.x-x,b.z-z),r.clear(b.x-x-Math.sin(b.a)*f,b.z-z-Math.cos(b.a)*f)) // B2212: over a wreck it goes as over the floor
}
// What floats over it and how deep it must stay for that: looked for four times a second.
function roofOver(b){
  if(b.dive.depth<.35)return 0
  if(Math.abs(G.elapsed-roofNow.t)<.25)return roofNow.d
  let d=0;const half=boats[b.type].length/2
  for(const s of ships.values())if(s.pose&&Math.hypot(s.pose.x-b.x,s.pose.z-b.z)<45){const l=toShip(s.pose,b.x,0,b.z);if(besideHull(l.x,l.z)<half*.6+2)d=ahead.ship}
  for(const l of afloat())for(const s of l)if(covers(s,b.x,b.z,half))d=ahead.ship
  if(!d){
    const close=q=>Math.hypot(q.x-b.x,q.z-b.z)<half+4
    if(w.others.some(q=>q.boat&&!(q.sub?.d>ahead.small+3)&&close(q))||quay.moored.some(close)||mineOf(net.state,'boat').some(v=>v.owner==null&&!(v.wear>=3)&&v.id!==b.own.id&&close(v)))d=ahead.small
  }
  roofNow={t:G.elapsed,d};return d
}
let dented=-9
const deepWater=(x,z)=>town.water(x,z)&&!underPier(x,z,.2)
export function steer(b,input,dt){
  const s=b.dive??=fresh(b.type),k=subs[b.type],key=c=>!ui.still&&keys.has(c)?1:0
  if(!held(b,dt))input={throttle:0,turn:0}
  const hands=!busy(),up=G.bino||!hands?0:riseOf(key,pad,ui.still);floorNow=floorAt(b)
  if(!hands)input={throttle:0,turn:0}
  const roof=roofOver(b),want=input.throttle>0?input.throttle*paceAt(b.type,s.depth):input.throttle*k.back
  const came=Math.abs(b.speed),bump=stepBoat(b,input,dt,s.depth>=ahead.ship-.7?deepWater:water,{want})
  const got=plumb(b.type,s,{up,pull:Math.abs(b.speed)/k.under,floor:floorNow,roof,speed:b.speed},dt)
  if(bump==='bump'&&say('bump',s.depth>1?'Kallas on ees · tagurda ja keera ära':'Laev puudutas kallast · tagurda S-iga',4)){G.shake=.3;sound.thud(2)}
  if(bump==='bump'&&b.own&&G.elapsed-dented>1.5){
    const d=dent(came,s.depth);if(d){dented=G.elapsed;const was=b.wear||0;b.wear=Math.min(3,was+d);if(b.wear>=3){p.y=level(b.x,b.z);return true} // boats.js: it is gone, one swims up
    if(b.wear>=1.8&&was<1.8)toast('Kere lekib · veel üks kõva löök ja laev läheb põhja')}
  }
  if(got==='shallow'&&up<0)say('shallow',floorNow?'Siin on liiga madal · sõida kaldast eemale, sügavust on vaja '+Math.ceil(k.round+.6+under(b.type)+1)+' m':town.waterAt(b.x,b.z)!=null?'Järves ja jões allveelaev ei sukeldu · too see merele':rules()?'Siin merepõhja kaart lõpeb · sukelduda ei saa':'Kohe saab sukelduda',4)
  if(got==='empty')say('empty','Õhk ja aku täituvad · sukelduda saab varsti',4)
  if(got==='floor'&&(up<0||Math.abs(b.speed)>3)&&say('floor',up<0?'Põhi · sügavamale ei saa':'Põhi tõuseb · laev läheb ise üle',14))sound.thud(1)
  if(got==='roof'&&(up>0||s.depth<ahead.small))say('roof','Sinu kohal on laev · sõida selle alt välja ja tõuse siis')
  if(got==='out'){sound.beep?.(false);toast((s.air<=0?'Õhk':'Aku')+' sai tühjaks · laev tõuseb ise pinnale')}
  if(got==='top')toast('Pinnal · õhk ja aku täituvad')
  const [share]=left(b.type,s);if(share<low&&s.depth>.35&&!s.warned){s.warned=true;sound.beep?.(false);toast((s.air<=s.power?'Õhku':'Akut')+' on vähe · tõuse varsti pinnale')}else if(share>.5)s.warned=false
  if(s.rise||s.sink<-.3)for(let i=0;i<2;i++)if(Math.random()<.5&&s.depth>1)bubble(b.x+(Math.random()-.5)*k.round*2,heightOf(b)+k.round*.5,b.z+(Math.random()-.5)*k.long*.6,.1+Math.random()*.16)
  if(Math.abs(b.speed)>1&&s.depth>1&&Math.random()<.35)bubble(b.x+Math.sin(b.a)*k.long*.52,heightOf(b),b.z+Math.cos(b.a)*k.long*.52,.05+Math.random()*.08)
}
export const hello=b=>toast(craftBy[b.type].make+' · W/S gaas · A/D rool · Shift sukeldub · Space tõuseb')
export const share=b=>{const s=b.dive??=fresh(b.type);return {y:heightOf(b),sub:pack(s,lit(s.depth))}}
const lit=d=>d>2.5&&(d>13||daylightAt(G.minutes)<.5)

// A connection that broke, or a server that started anew, left it at the surface where it was last seen (server/msg/position.mjs
// parkSub): it stops, and is taken again. True while it is this page's.
function held(b,dt){
  const v=net.state[craftKey(b.own.id)],mine=net.online&&v&&v.owner===net.id
  b.lost=mine?0:(b.lost||0)+dt
  if(mine||b.lost<1.5)return true
  if(net.online&&v&&G.elapsed-(b.asked??-99)>1.5){
    b.asked=G.elapsed
    if(v.owner!=null&&net.players.some(q=>q.id===v.owner)){drop();return false}
    if(Math.hypot(v.x-b.x,v.z-b.z)>18){b.x=v.x;b.z=v.z}
    net.change({[craftKey(v.id)]:{...v,owner:net.id}},()=>{b.own={...v}},()=>{})
  }
  if(b.lost>30)drop()
  return false
}
// ---- Kept over a reload (resume.js): how it was; and aboard again as soon as the city knows it.
let back=null
export const keep=()=>{const b=G.boat;return b?.dive&&b.own&&!w.game?{id:b.own.id,type:b.type,depth:b.dive.depth,air:b.dive.air,power:b.dive.power}:back?.dive||null}
export function reboard(d){const dive=validDive(d);if(dive){back={dive,x:p.x,y:p.y,z:p.z,a:p.a,until:performance.now()+25000,t:0};prepare()}}
// B2212: one who rode along is kept in the water where the boat was and gets the same seat again as soon as its captain is on the list.
let seat=null
export const berth=()=>{const s=p.seat;return s&&isSub(s.type)&&!w.game?validBerth({type:s.type,key:s.key,at:s.at,post:crew.post||undefined}):seat?.berth||null}
export function rejoin(b){const berth=validBerth(b);if(berth){seat={berth,x:p.x,y:p.y,z:p.z,a:p.a,until:performance.now()+25000};prepare()}}
onFrame(286.7,()=>{
  if(!seat)return seldom
  if(p.seat||performance.now()>seat.until||p.room!=='city'||w.game||p.dead){
    // Nobody came: up to the surface, where one can swim.
    if(!p.seat){p.y=level(p.x,p.z);toast('Allveelaev läks eest ära · uju kaldale')}
    else if(seat.berth.post)again(seat.berth.post)
    seat=null;return
  }
  const q=net.online&&driverOf({key:seat.berth.key},net.players,net.id)
  if(q?.boat===seat.berth.type&&q.sub){seats.board({with:q.id,at:seat.berth.at,type:q.boat,key:seat.berth.key});return}
  Object.assign(p,{x:seat.x,y:seat.y,z:seat.z,a:seat.a,moving:false,swimming:false});G.vy=0;G.grounded=true
})
onFrame(286.6,()=>{
  if(!back)return seldom
  if(G.boat){Object.assign(G.boat.dive??=fresh(G.boat.type),{depth:back.dive.depth,air:back.dive.air,power:back.dive.power});back=null;return}
  const v=net.online&&net.uid&&net.state[craftKey(back.dive.id)],late=performance.now()>back.until
  if(late||p.room!=='city'||w.game||p.dead){back=null;return}
  // Held in the water where it was, until it is there.
  Object.assign(p,{x:back.x,y:back.y,z:back.z,a:back.a,moving:false,swimming:false});G.vy=0;G.grounded=true
  if(v&&v.owner==null&&performance.now()>back.t){back.t=performance.now()+1500;if(Math.hypot(v.x-p.x,v.z-p.z)>18){back.x=v.x;back.z=v.z}else embark(v)}
})

// ---- Looking out: B is the periscope near the surface, the bow window deeper down.
export function look(){
  const b=G.boat;if(!b?.dive)return
  if(G.bino)return binocular(false)
  if(crew.post!=='lamp'&&b.dive.depth<=scope(b.type)){binocular(true);return}
  toggleWindow()
}
export const scoped=()=>!!G.bino&&!!G.boat?.dive
export const scopeAt=()=>level(G.boat.x,G.boat.z)+1.5
// The eye behind it: over the water while it floats, under it as soon as the whole ship is.
function behind(type,x0,y,z0,a,depth){
  const k=subs[type],sea=level(x0,z0),from=under(type)+.9;camUnder=depth>(camUnder?from-.7:from)
  const yaw=a+G.vehicleLook,d=k.long*.95+6,x=x0+Math.sin(yaw)*d,z=z0+Math.cos(yaw)*d
  let high=y+3.2+d*Math.tan(G.pitch)
  if(camUnder){high=Math.min(high,sea-.7);const r=rules();if(r)high=Math.max(high,Math.min(sea-.7,sea-r.clear(x,z)+1.1))}else high=Math.max(high,sea+1.2)
  camera.position.set(x,high,z);camera.rotation.set(Math.atan2(y+1.2-high,d),yaw,0,'YXZ')
}
// One who rides along (craft-mates.js) sees it as its captain does.
export const depthOf=(type,v)=>Math.max(0,level(v.x,v.z)+float(type)-v.y)
let riding=false
export function mate(type,id){
  const o=actors.get(id)?.position||p;near.on=riding=true;near.x=o.x;near.z=o.z;ready(type)
  const m=aboard();porthole(!!m&&crew.post==='lamp');if(m&&eye(m,level(o.x,o.z)))return
  behind(type,o.x,o.y,o.z,p.a,depthOf(type,o))
}
let frame=null
function porthole(on){
  if(!frame){if(!on)return;frame=document.createElement('div');frame.id='porthole';document.querySelector('#binoculars')?.after(frame)}
  frame.hidden=!on
}
onFrame(505.2,()=>{
  const b=G.boat;if(!b?.dive){if(!isSub(p.seat?.type)){porthole(false);near.on=riding=false}return riding?undefined:seldom}
  const s=b.dive,y=heightOf(b),sea=level(b.x,b.z);near.on=true;near.x=b.x;near.z=b.z;ready(b.type)
  if(G.bino&&s.depth>scope(b.type)+.8){binocular(false);toast('Periskoop jäi vee alla')}
  porthole(crew.post==='lamp'&&!G.bino)
  if(G.bino||eye(aboard()||b,sea))return
  behind(b.type,b.x,y,b.z,b.a,s.depth)
})

// ---- As they are drawn. Above water boats.js and own-craft.js draw them; here how they lean, and the captain in the tower.
export function pose(o,q,own){
  const s=own?own.dive:q.sub,d=own?own.dive.depth:q.sub?.d||0,calm=Math.max(0,1-d/3)
  o.boat.position.y=Math.sin(G.elapsed*1.1)*.05*calm
  o.lean=(o.lean||0)+((own?s?.pitch:s?.p)||0)*.2-(o.lean||0)*.2
  o.boat.rotation.x=-o.lean;o.boat.rotation.z=Math.sin(G.elapsed*.9)*.025*calm
  if(o.body){const h=subs[q.boat]?.round||1.6;o.body.position.y=h*1.02+h*.85-.75;o.body.visible=d<.6}
}
// Under water: a copy of each that is near, in the deep picture.
const copies=new Map()
let seenAt=0
// B2212: what a dive needs is made and drawn once while the boat is still on the surface (deep.js ahead): no stop as one goes under.
let readied=false
function ready(type){
  if(!prepare()||readied||!root())return
  readied=true;paints.hull??=material();paints.pane??=art().body({pane:true});probe(paints.hull);probe(paints.pane)
  const b=art().beam();b.visible=false;root().add(b);parts(b);shapeOf(type)
}
function copy(key,type,color,x,y,z,a,lean,lamped,fast){
  let c=copies.get(key)
  if(c&&(c.type!==type||c.color!==color)){c.g.removeFromParent();copies.delete(key);c=null}
  if(!c){
    const s=shapeOf(type,color),A=art();if(!s||!A)return
    paints.hull??=material();paints.pane??=A.body({pane:true})
    const g=new T.Group();g.rotation.order='YXZ';g.name='allveelaev';g.add(new T.Mesh(s.hull,paints.hull));if(s.glass){const m=new T.Mesh(s.glass,paints.pane);m.renderOrder=4;g.add(m)}
    const beam=A.beam();beam.rotation.y=Math.PI;beam.position.set(0,-.25,-subs[type].long*.5+.15);beam.rotation.x=.12;g.add(beam)
    copies.set(key,c={g,beam,type,color});root().add(g)
  }
  c.g.position.set(x,y,z);c.g.rotation.set(-lean,a,0,'YXZ');c.g.visible=true;c.beam.visible=lamped;c.seen=seenAt
  const l=subs[type].long*.5,sx=-Math.sin(a),sz=-Math.cos(a),aim=lampOf(key==='me'?net.id:key)
  // B2212: turned by whoever sits at it (sub-crew.js), else straight ahead and a little down.
  const mine=key==='me'||key===p.seat?.with;c.beam.visible=(lamped||!!aim)&&!(mine&&crew.post==='grab');c.beam.rotation.order='YXZ';c.beam.rotation.y=Math.PI-(aim?aim.a:0);c.beam.rotation.x=aim?-aim.b-lean:.12
  if(lamped||aim)shine(x+sx*l,y-.25-Math.sin(lean)*l,z+sz*l,a,aim?aim.a:0,aim?aim.b:-lean-.12,aim?aim.near?.95:10:7) // near: on the grab, which hangs close to it
  scare(x,y,z,l+1.5+fast);if(l>7){scare(x+sx*l*.8,y,z+sz*l*.8,5);scare(x-sx*l*.8,y,z-sz*l*.8,4)}
}
const turned={a:0},shine=(x,y,z,a,turn,up,s)=>{turned.a=a;const q=wayOf(turned,turn,up),R=rules();lamp(x,y,z,q.x,q.y,q.z,R?lampPower(y-level(x,z)+R.depthAt(x,z),up,s):s)}
const paints={}
function within(q){
  const o=actors.get(q===p?'me':q.id);if(!o?.body||!q.seat&&!o.inside)return
  let deep=false;const c=q.seat?.with
  if(c===net.id)deep=p.sub?.d>.6;else if(c)for(const k of w.others)if(k.id===c)deep=k.sub?.d>.6
  if(deep){o.body.visible=false;o.inside=true}else if(o.inside){o.body.visible=true;o.inside=false}
}
onFrame(705,()=>{
  // Below they are inside, whoever rides along.
  within(p);for(const q of w.others)within(q)
  if(!root())return seldom
  drawCrew(G.deep||near.on&&camUnder)
  if(!G.deep&&!(near.on&&camUnder))return near.on?undefined:seldom
  seenAt=G.elapsed
  const b=G.boat,window_=crew.post==='lamp';if(b?.dive&&!window_)copy('me',b.type,b.own.color,b.x,heightOf(b),b.z,b.a,b.dive.pitch,lit(b.dive.depth),Math.abs(b.speed)*.3)
  else if(b?.dive){const a=b.a,l=subs[b.type].long*.5;shine(b.x-Math.sin(a)*l,heightOf(b)-.6,b.z-Math.cos(a)*l,a,crew.lamp.a,crew.lamp.b,10)}
  const mate=window_&&p.seat?.with // who sits at the window does not see the hull behind it
  for(const q of w.others)if(isSub(q.boat)&&q.room==='city'){
    const o=actors.get(q.id);if(!o||Math.hypot(o.position.x-camera.position.x,o.position.z-camera.position.z)>140)continue
    if(mate===q.id){const a=o.rotation.y,l=subs[q.boat].long*.5;shine(o.position.x-Math.sin(a)*l,o.position.y-.6,o.position.z-Math.cos(a)*l,a,crew.lamp.a,crew.lamp.b,10);continue}
    copy(q.id,q.boat,pilotOf(net.state,q.id,'boat')?.color,o.position.x,o.position.y,o.position.z,o.rotation.y,o.lean||0,q.sub?.l===1,1)
  }
  for(const v of mineOf(net.state,'boat'))if(isSub(v.type)&&!(v.wear>=3)&&!(v.owner!=null&&(v.owner===net.id||net.players.some(q=>q.id===v.owner)))&&Math.hypot(v.x-camera.position.x,v.z-camera.position.z)<140)
    copy(v.id,v.type,v.color,v.x,level(v.x,v.z)+float(v.type),v.z,v.a,0,false,0)
  for(const [k,c] of copies)if(c.seen!==seenAt){c.g.visible=false;if(G.elapsed-c.seen>20){c.g.removeFromParent();copies.delete(k)}}
})

// ---- What one reads: depth, air and battery beside the boat, and the line of keys.
let board=null
const bar=(name,id)=>`<div class=bar><span>${name}</span><span><i data-${id}></i></span></div>`
const was={}
const put=(k,el,text)=>{if(was[k]!==text){was[k]=text;el()}}
onUi(402.5,()=>{
  const b=G.boat,on=!!b?.dive&&!w.game&&!G.covered&&crew.post!=='sonar' // the sonar's own picture stands there then
  if(!board){
    if(!on)return
    board=document.createElement('div');board.id='subboard'
    board.innerHTML='<div><div data-deep></div><div data-floor></div></div><div>'+bar('Õhk','air')+bar('Aku','power')+'</div>'
    show(board,'panel')
  }
  if(board.hidden===on)board.hidden=!on
  if(!on)return
  const s=b.dive,q=n=>board.querySelector('[data-'+n+']'),deep=s.depth<.35?'Pinnal':s.depth.toFixed(s.depth<10?1:0).replace('.',',')+' m'
  put('deep',()=>q('deep').textContent=deep,deep)
  const f=floorNow?'põhi '+Math.round(floorNow)+' m':'põhja pole kaardil';put('floor',()=>q('floor').textContent=f,f)
  for(const [n,v] of [['air',s.air],['power',s.power]]){const t=Math.round(v*50)*2+'%';put(n,()=>{q(n).style.width=t;q(n).classList.toggle('low',v<low)},t)}
})
export function line(b){
  const s=b.dive??=fresh(b.type),kmh=craftBy[b.type].make.replace('Allveelaev ','')+' · '+Math.round(Math.abs(b.speed)*3.6)+' km/h · '
  if(s.rise)return kmh+'laev tõuseb pinnale'
  const post=crewLine();if(post)return post // B2212
  if(s.depth<.35)return kmh+'W/S gaas · A/D rool · '+(divable(b.type,floorNow)?'Shift sukeldub · B periskoop · R sonar':'sukelduda saab kaldast eemal')
  return kmh+(s.depth<=scope(b.type)?'Space üles · Shift alla · B periskoop · R sonar':'Space üles · Shift alla · B aken · R sonar ja haarats')
}
Object.assign(G,{sub:{places,mate,depthOf,hello,steer,share,look,line,scoped,scopeAt,pose,model:subModel,height:heightOf}})
testApi({sub:{berth,rejoin,roof:()=>roofNow.d,get at(){return G.boat?.dive&&G.boat},get dive(){return G.boat?.dive},floor:()=>floorNow,room:()=>G.boat&&room(G.boat.type,floorNow),look,get window(){return crew.post==='lamp'},copies,reboard,keep,shapeOf,heightOf,level,scope}})
