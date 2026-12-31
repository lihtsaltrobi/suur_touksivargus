// B2082: the wheel of fortune in the foyer: how it turns for everybody by the shared clock (turnWheel, called by life.js), the sign with the odds on its
// foot, and what the player who stands at it does: pull it round with the mouse or a finger, or press when the bar is high. The push only makes it run longer;
// the server draws, says who still has the day's free turn and gives the prize (server/casino-fortune.mjs).
import {T} from '../../../art.js'
import {camera,net,p,testApi,ui as windows} from '../../../game.js'
import {toast} from '../../../hud.js'
import {paper} from '../../../paper.js'
import {layer} from '../../../pad-extras.js'
import {keepLook} from '../../../season-wear.js'
import {goldCap,ownCap} from '../../../outfit.js'
import {PARTS,CAR,odds,angleAt,partAt,lasts,restAngle} from '../../../fortune-rules.js'
import {words} from '../../../casino-rules.js'
import {addTable,rise} from '../seat.js'
import {till} from '../till.js'
import {fit} from '../table-view.js'
import {mount,esc} from '../rulett/panel.js'
import {over as above} from '../../../screen.js'
import {text} from '../automaat/signs.js'
import * as sound from '../automaat/sound.js'

const day=now=>new Date(now).toLocaleDateString('sv',{timeZone:'Europe/Tallinn'})
let f=null,seat=null,pull={off:0,at:0,held:false},last=-1,was=null
const state=()=>till.tables.get('onneratas-1')?.g||null
const turns=(g,now)=>!!g?.r&&now<g.at+lasts(g)
const level=q=>.9/(1+(Math.hypot(p.x-q.x,p.z-q.z)/3)**2)
export function turnWheel(mesh,now){
  const g=state()||was;if(g)was=g
  let a=g?angleAt(g,now):restAngle(0);if(pull.off){if(!pull.held)pull.off*=Math.max(0,1-Math.min(1,(now-pull.at)/420));pull.at=pull.held?now:pull.at;if(Math.abs(pull.off)<.002)pull.off=0;a+=pull.off}
  if(mesh.rotation.z!==a){const at=partAt(a+Math.PI/PARTS),speed=Math.min(1,Math.abs(a-mesh.rotation.z)*8);if(at!==last){if(last>=0&&f)sound.pin(seat?1:level(f.place),speed);last=at}mesh.rotation.z=a}
}
// ---- The sign on the foot of the wheel: what may come, how likely it is. One picture, one draw.
const S={w:1200,h:460,W:1.78,H:.68,y:.6,z:.5,tilt:-.32}
function sign(root,place){
  const c=paper(S.w,S.h),g=c.getContext('2d');g.fillStyle='#12402f';g.fillRect(0,0,S.w,S.h);g.strokeStyle='#d9a441';g.lineWidth=8;g.strokeRect(12,12,S.w-24,S.h-24)
  text(g,'ÕNNERATAS · TASUTA KORD PÄEVAS',S.w/2,58,46,'#ffe2a0',{space:2})
  odds.forEach(([name,n],i)=>{const x=i<4?50:600,y=128+(i<4?i:i-4)*56,r=i<4?540:1150;text(g,name,x,y,37,'#fff',{align:'left'});text(g,(n/2.56).toLocaleString('et',{minimumFractionDigits:1,maximumFractionDigits:1})+' %',r,y,37,'#ffd36a',{align:'right'})})
  text(g,'Kuldne tõru keerutab ratast ise veel kord; teine tõru toob auto.',S.w/2,368,30,'#e9dcc0',{weight:600});text(g,'Hoog ei muuda tulemust. Mis sul juba on, tuleb žetoonidena.',S.w/2,412,30,'#e9dcc0',{weight:600})
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const m=new T.Mesh(new T.PlaneGeometry(S.W,S.H),new T.MeshBasicMaterial({map,fog:false}));m.name='Õnneratta silt';m.position.set(place.x,S.y,place.z+S.z);m.rotation.x=S.tilt;m.userData.own=true;m.castShadow=m.receiveShadow=false;root.add(m);return m
}
function felt(place,root){
  const board=sign(root,place);let told=null
  f={place,update(q){const {g}=q;if(told===null)told=turns(g,net.now())?g.n-1:g.n;f.who=Object.values(q.seats)[0]?.name||f.who},
    tick(dt,now){const g=state();if(!g?.r||told===null||g.n<=told||turns(g,now))return
      told=g.n;const {prize}=g.r,size=prize.kind==='car'?3:prize.kind==='hat'||prize.n>=50?2:prize.n>=15?1:0;sound.lands(size,seat?1:level(place));if(prize.kind==='car')sound.bell(1)
      if(seat)won(g.r);else if(prize.kind!=='chips')toast((f.who||'Keegi')+' võitis õnnerattalt '+(prize.kind==='car'?'auto!':'kuldse nokamütsi'))},
    free(){board.removeFromParent();board.geometry.dispose();board.material.map.dispose();board.material.dispose();f=null;last=-1}}
  return f
}
// What was won, in words; a new cap is put on at once.
function said({prize,for:had}){
  if(prize.kind==='car')return 'Võitsid auto! '+CAR.name+' ootab sinu autode hulgas'
  if(prize.kind==='hat')return 'Võitsid kuldse nokamütsi! See on nüüd sinu peas'
  return (had==='hat'?'Nokamüts on sul juba · ':had==='car'?'See auto on sul juba · ':'')+'Võitsid žetoone '+prize.n+' €'
}
function won(r){if(r.prize.kind==='hat'){ownCap(true);p.profile=keepLook({...p.profile,gear:goldCap});net.update()}}

// ---- One's own turn.
const CSS=`
#rl.on :is(.last,.who,.marks,.chips){display:none}
body.rl-on #objective{visibility:hidden}
#rl.on .cloth{cursor:grab}#rl.on .cloth.shut{cursor:default}
#rl.on .dock{width:min(520px,calc(100vw - 2*clamp(120px,13vw,190px) - 2*var(--pad)))}
#rl.on .bar{height:7px}
@media(max-width:760px),(max-height:420px){#rl.on .dock{width:auto}#rl.on .do button{min-height:46px}}`
const free=now=>!!till.wheel&&(till.wheel.free||day(now)!==till.wheel.day)
const power=now=>.5-.5*Math.cos(now/620)
function begin(t){
  const ui=mount({command,point:()=>{},kind:'on'}),style=document.createElement('style');style.textContent=CSS;above(style,ui.root)
  seat={t,ui,busy:false,sign:false,box:null,boxAt:0,n:t.g.n,noteTo:0};hold(ui.cloth)
}
function end(){if(!seat)return;seat.ui.remove();seat=null;pull.held=false;till.veil=null}
const note=s=>{seat.note=s;seat.noteTo=net.now()+2600}
async function spin(k){
  const now=net.now(),me=seat;if(seat.busy||turns(state(),now))return
  if(!free(now))return note(words('spun'))
  seat.busy=true;seat.sign=false;const had=till.n,r=await seat.t.ask({spin:Math.round(k*100)/100});if(me!==seat)return
  seat.busy=false;const g=state();if(r.ok&&g?.r){seat.mine=g.n;till.veil={n:had,until:g.at+lasts(g)}}
}
// The wheel follows the hand; let go in the pull, it runs.
const v=new T.Vector3()
const middle=()=>{const {x,y,z}=f.place;v.set(x,y,z+.05).project(camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}
function hold(cloth){
  let id=null,from=0,trail=[]
  const angle=e=>{const [x,y]=middle();return -Math.atan2(e.clientY-y,e.clientX-x)}
  const may=()=>seat&&!seat.busy&&!seat.sign&&!turns(state(),net.now())&&free(net.now())
  cloth.addEventListener('pointerdown',e=>{if(id!==null||e.button||!may())return;id=e.pointerId;try{cloth.setPointerCapture(id)}catch{}from=angle(e);trail=[[performance.now(),0]];pull={off:1e-9,at:net.now(),held:true}})
  cloth.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const a=angle(e),d=Math.atan2(Math.sin(a-from),Math.cos(a-from));from=a;pull.off+=d;const t=performance.now();trail.push([t,pull.off]);while(trail.length>2&&t-trail[0][0]>140)trail.shift()})
  const up=e=>{
    if(e.pointerId!==id)return;id=null;pull.held=false;pull.at=net.now();if(e.type!=='pointerup'||!may())return
    const [t0,a0]=trail[0],[t1,a1]=trail.at(-1),speed=Math.abs(a1-a0)/Math.max(.03,(t1-t0)/1000);if(speed<1.5||performance.now()-t1>120)return note('Tõmba ratast hoogsamalt')
    spin(Math.min(1,(speed-1.5)/10))
  }
  cloth.addEventListener('pointerup',up);cloth.addEventListener('pointercancel',up)
}
const command=c=>{if(!seat)return;if(c==='spin')spin(power(net.now()));else if(c==='odds')seat.sign=!seat.sign;else if(c==='leave')rise()}
function key(t,code){const c={KeyE:'spin',KeyF:'odds',KeyS:'leave',ArrowDown:'leave'}[code];if(!c||!seat)return;command(c);return true}
layer('onneratas',{on:()=>!!seat&&!windows.modal})
function tick(t,dt){
  if(!seat)return
  seat.t=t;const {ui}=seat,now=net.now(),{g}=t,runs=turns(g,now),can=free(now)&&!runs&&!seat.busy
  let say
  if(seat.note&&now<seat.noteTo)say=esc(seat.note)
  else if(runs)say=g.r.stops.length>1&&partAt(angleAt(g,now))===0&&now<g.at+lasts(g)-5800&&now>g.at+3000?'<b>Kuldne tõru!</b> Ratas läheb veel kord':'Ratas käib'
  else if(seat.mine===g.n)say='<span class="won">'+said(g.r)+'</span>'
  else if(can)say='Lohista ratast või vajuta, kui hoog on suur'
  else say=till.wheel?words('spun'):'Hetk'
  ui.put('.say span',say);ui.bar(can&&!pull.held?power(now):0,false);ui.cloth.classList.toggle('shut',!can)
  const have=till.veil&&now<till.veil.until?till.veil.n:till.n
  ui.put('.spot b',free(now)?'Tänane tasuta keerutus':'Homme uuesti');ui.put('.spot span','Žetoone '+have+' €')
  ui.buttons([...free(now)||runs?[['spin','E','Keeruta',!can,true]]:[],['odds','F',seat.sign?'Tagasi ratta juurde':'Võimalused',runs],['leave','X','Eemale']])
  if((seat.boxAt-=dt)<0||seat.w!==innerWidth||seat.h!==innerHeight){seat.boxAt=.4;seat.w=innerWidth;seat.h=innerHeight;const q=ui.free();if(!seat.box||Math.abs(q.t-seat.box.t)>3||Math.abs(q.b-seat.box.b)>3||q.r!==seat.box.r)seat.box=q}
  seat.near=(seat.near||0)+((seat.sign?1:0)-(seat.near||0))*Math.min(1,dt*6)
  return 'Keeruta õnneratast või astu eemale'
}
// ---- The camera: the wheel with its foot, or the sign.
const pose={pos:new T.Vector3(),q:new T.Quaternion()},close={pos:new T.Vector3(),q:new T.Quaternion()},all=[[-1.35,3.6,0],[1.35,3.6,0],[-1.35,.3,.6],[1.35,.3,.6]],board=[-1,1].flatMap(s=>[-1,1].map(e=>[s*S.W/2,S.y+e*S.H/2*Math.cos(S.tilt),S.z+e*S.H/2*Math.sin(S.tilt)]))
function view(t,camera,k){
  if(!seat?.box)return false
  fit(pose,t.place,all,0,.04,seat.box);if(seat.near>.01){fit(close,t.place,board,0,-S.tilt,seat.box);pose.pos.lerp(close.pos,seat.near);pose.q.slerp(close.q,seat.near)}
  camera.position.lerp(pose.pos,k);camera.quaternion.slerp(pose.q,k);return k>.45?'close':true
}
addTable('onneratas',{label:()=>till.wheel&&!free(net.now())?'Vaata õnneratast · homme uuesti':'Keeruta õnneratast',begin,end,tick,key,hands:true,always:true,felt,view})
testApi({onneratas:{get seat(){return seat},get state(){return state()},get turning(){return turns(state(),net.now())},middle}})
