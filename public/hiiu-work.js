// B2378: what one does at Hiiumaa's places: reading the boards, and a cross of one's own on Ristimägi (hiiu-cross-rules.js; kept by server/crosses.mjs). The players' crosses are
// three instanced draws, one a wood, and are there only while one is near the hill.
import {T,painted,group,dispose} from './art.js'
import {G,w,p,net,town,down,outside,ui,onFrame,onPrompt,onSetup,ask,testApi,seldom} from './game.js'
import {toast,mapMarks} from './hud.js'
import {releaseMouse} from './input.js'
import {rustle,thud,windBell} from './sound.js'
import {toll,SLOT,BELL} from './hiiu-shore.js'
import {now} from './season.js'
import {sheetMesh} from './vargamae-art.js'
import * as F from './old-farm-kit.js'
import * as P from './hiiu-place.js'
import * as X from './hiiu-cross-rules.js'
import {sights} from './hiiu-map-rules.js'
import {sights as photographed} from './sight-rules.js'
import {cross,bark} from './hiiu-things.js'
import {addHerd} from './herds.js'

addHerd(P.flock)
// B2411: those one takes a picture of have a mark of their own (spots.js).
for(const [x,z,color,icon,label] of P.marks)if(!photographed.some(s=>Math.hypot(s.x-x,s.z-z)<60))mapMarks.push({x,z,color,icon,kind:'sight',label})
const free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.ride&&!down()&&!G.passenger&&!p.carry
const near=(q,r)=>Math.abs(q.x-p.x)<r&&Math.abs(q.z-p.z)<r&&Math.hypot(q.x-p.x,q.z-p.z)<r
onPrompt(227.445,()=>{
  if(!free())return false
  for(const b of P.boards)if(near(b,2.6))return ask('E','Loe tahvlit: '+b.title,()=>{releaseMouse();ui.choose(b.title,b.text,[['Selge',()=>{}]])})
  if(near(P.plan,3.4))return ask('E','Vaata Hiiumaa kaarti',()=>{
    releaseMouse();const lead=([x,z,name])=>{w.trip?.load();w.trip?.choose({kind:'place',name,x,z});toast('Tee on kaardil: '+name)}
    ui.choose('Hiiumaa','Vali koht ja näitan sulle tee kätte.',[...sights.map((q,i)=>[`${i+1}. ${q[2]} · ${q[3]}`,()=>lead(q)]),['Vaatan lihtsalt ringi',()=>{}]])
  })
  return false
})

// ---- The bell of the memorial at Tahkuna moves in a strong wind. That is all the game does there.
const memorial=P.houses.malestus;let slot=0
onFrame(493.87,()=>{
  const d=p.room==='city'&&!w.game?Math.hypot(p.x-memorial.x,p.z-memorial.z):Infinity,s=net.now()/1000,k=Math.floor(s/SLOT);if(d>150||k===slot)return seldom
  const t=toll(k,G.wind||0);if(t&&s-k*SLOT<t.after)return seldom
  slot=k;if(t)windBell(d,{x:memorial.x,y:town.height(memorial.x,memorial.z)+BELL.y,z:memorial.z},t.loud);return seldom
})

// ---- The crosses.
const from=260,gone=340
let list=null,mine=null,held=null,sticks=null,busy=0,asked=-99,season='',stale=false,built=''
const meshes=[]
const others=()=>list||[]
const hillAt=()=>Math.hypot(p.x-X.hill.x,p.z-X.hill.z)
// The ground under a cross is there once its tile is built; till then it waits.
const ground=(x,z)=>town.current(x,z)?.built?town.height(x,z):null
const tiles=()=>town.current(X.hill.x,X.hill.z)?.built+','+town.changes
const m4=new T.Matrix4(),q4=new T.Quaternion(),up=new T.Vector3(0,1,0),at=new T.Vector3(),one=new T.Vector3()
function clear(){for(const m of meshes)if(m){m.removeFromParent();m.geometry.dispose();m.dispose()}meshes.length=0}
function meshOf(wood){
  const s=new F.Sheet();s.frame(0,0,0,0);cross(s,0,0,0,0,.8,.06,wood,now.season==='winter')
  const g=new T.Group(),q=sheetMesh(s,g),geo=q.geometry.translate(...q.position.toArray());g.remove(q)
  const m=new T.InstancedMesh(geo,painted,X.KEPT+1);m.count=0;m.visible=false;m.receiveShadow=true;m.frustumCulled=false;m.name='Mängijate ristid: '+X.woods[wood];outside.add(m);return m
}
function show(){
  stale=false;built=tiles();if(season!==now.season){clear();season=now.season}
  const all=[...others(),...mine?[mine]:[]];for(const m of meshes)if(m)m.count=0
  for(const [x,z,a,wood] of all){
    const y=ground(x,z);if(y===null)continue
    const m=meshes[wood]??=meshOf(wood),k=.85+.35*Math.abs(Math.sin(x*7.1+z*3.3));if(m.count>X.KEPT)continue
    m.setMatrixAt(m.count++,m4.compose(at.set(x,y,z),q4.setFromAxisAngle(up,a),one.set(k,k,k)))
  }
  for(const m of meshes)if(m){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
}
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
function receive(o){
  if(o.error){busy=0;return toast(o.error)}
  if(o.list){list=o.list;mine=o.mine||null}
  else if(list){
    for(const q of o.gone||[])list=list.filter(r=>!same(r,q))
    if(o.mine)mine=o.mine;else if(o.add)list.push(o.add)
  }
  if(o.add&&o.mine&&sticks!==null){const again=(o.gone||[]).length>0;hold(null);busy=0;thud(2);toast(again?'Sinu uus rist seisab. Eelmise võttis mets tagasi.':'Sinu rist seisab Ristimäel. Siia ta jääb, ka siis, kui sa ära lähed.')}
  stale=true
}
onSetup(()=>{net.onCross=receive})
// The two twigs one carries, in the hand.
function hold(wood){
  sticks=wood;if(held){dispose(held);held=null}if(wood===null)return
  const s=new F.Sheet();s.frame(0,0,0,0);s.pole(bark[wood][0],[-.34,.02,0],[.36,.06,.05],.017,5);s.pole(bark[wood][1],[-.22,.07,-.05],[.26,.03,.04],.014,5);held=group(outside);sheetMesh(s,held)
}
// For a mission there (mission-rist-art.js): what is in the hand, one's own cross, and whether the hill has answered.
export const twigs=()=>({sticks,mine,ready:!!list})
const ahead=()=>X.spot(p,p.a||0,others())
onPrompt(227.435,()=>{
  if(!free()||hillAt()>75||p.swimming)return false
  if(busy>G.elapsed)return ask('E','Seod oksi risti…',()=>{})
  if(sticks===null){
    const h=X.heapBy(p);if(h)return ask('E','Võta kaks oksa · '+X.woods[h[2]],()=>{hold(h[2]);rustle(.5);toast(mine?'Su eelmine rist seisab juba siin. Uus tuleb selle asemele.':'Kaks oksa käes. Otsi ristile oma koht.')})
    if(mine&&Math.hypot(mine[0]-p.x,mine[1]-p.z)<1.5)return ask('E','Sinu rist',()=>toast('Sinu rist, pandud '+new Date(mine[4]).toLocaleDateString('et-EE',{day:'numeric',month:'long',year:'numeric'})+'.'))
    return false
  }
  if(!list||!X.onHill(p.x,p.z)&&X.offPath(p.x,p.z)>X.CLEAR+1)return false
  const q=ahead();if(!q)return false
  return ask('E','Pane rist siia',()=>{
    busy=G.elapsed+6;rustle(1)
    // Tied with a stalk of grass first, then pushed into the ground.
    setTimeout(()=>{if(sticks===null||!free()){busy=0;return}const s=ahead();if(!s){busy=0;return toast('Siia ei mahu, astu samm edasi')}net.send({rist:{o:'set',at:s,a:Math.round(((p.a||0)+.3*Math.sin(s[0]*9))*100)/100,wood:sticks}})},1100)
  })
})
onFrame(493.86,()=>{
  const d=p.room==='city'&&!w.game?hillAt():Infinity
  if(held){
    if(d>200){hold(null);toast('Oksad jäid metsa alla.')}
    else{const a=p.a||0;held.visible=!p.ride&&!p.seat;held.position.set(p.x-Math.sin(a)*.34+Math.cos(a)*.16,p.y+.98,p.z-Math.cos(a)*.34-Math.sin(a)*.16);held.rotation.y=a}
  }
  if(d>gone){if(list){list=mine=null;clear()}return seldom}
  if(d<from&&!list&&G.elapsed-asked>8){asked=G.elapsed;net.send({rist:{o:'list'}})}
  if(list&&(stale||season!==now.season||built!==tiles()))show()
  if(!held)return seldom
})
testApi({hiiu:{cross:X,places:P,get crosses(){return {list,mine,sticks}},hold}})
