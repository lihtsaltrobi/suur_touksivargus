// B2111: the sorting plant in the city while one is near: the four machines in the order their owner has put them, moved by hand (E), the desk that
// starts the day's load, and what goes over the belt while it runs. The rules are waste-clean-rules.js, the state and the sending waste-clean.js
// (the same order as in the firm's page); the hall stands there for everybody (waste-story-street.js), its machines still for whoever has none.
import {T,figure,group,dispose} from './art.js'
import {folk} from './folk.js'
import {releaseMouse} from './input.js'
import {toast,mapMarks} from './hud.js'
import {machines,loads,sells,energyWord,fresh} from './waste-clean-rules.js'
import {machine} from './waste-plant-art.js'
import {slots,belt,desk} from './waste-plant-rules.js'
import {sites,at} from './waste-story-places.js'
import {plant as mine} from './waste-clean.js'
import {spell} from './business-rules.js'
import * as sound from './sound.js'
import {G,p,w,net,ui,town,outside,distance,down,onFrame,onPrompt,ask,seldom,testApi} from './game.js'
const S=sites.jaam,SEE=70,N=26,first=fresh(0).line,ids=Object.keys(machines)
mapMarks.push({x:S.x,z:S.z,color:0xffa21f,icon:'P',label:S.name})
let on=null
function build(){
  const g=group(outside,S.x,town.height(S.x,S.z)+.09,S.z,S.a),list=ids.map(id=>({id,...machine(g,id,machines[id].name),u:null})),geo=[new T.BoxGeometry(.42,.24,.34),new T.IcosahedronGeometry(.2,0)],mat=[0xc49a69,0x3b4a5a].map(color=>new T.MeshStandardMaterial({color,roughness:.85}))
  const load=geo.map((q,i)=>{const m=new T.InstancedMesh(q,mat[i],N/2);m.frustumCulled=false;g.add(m);return m})
  // Two of the four hands that sort; the other two have their break.
  const kasi=list.find(q=>q.id==='kasi').g,hands=[-.8,.7].map((u,i)=>{const h=group(kasi,u,.37,1.45,0),body=figure(h,i,{model:i,skin:i,hair:i?1:0,hairColor:i?0:2,gear:3,fit:[10,i?8:3,1,3,0,2],bag:3,jewel:0});folk(h,{name:i?'Sortija Laine':'Sortija Peep',model:body,role:true,talk:false});return body})
  on={g,list,load,geo,mat,hands,t:0,set:new T.Object3D()};lay(0)
}
function drop(){dispose(on.g);for(const q of [...on.geo,...on.mat])q.dispose();on=null}
// The rubbish on the belt: less of it after each machine, and it goes round again.
function lay(t){
  const L=belt.to-belt.from,o=on.set
  on.load.forEach((m,k)=>{for(let i=0;i<N/2;i++){const n=i*2+k,u=((n*L/N+t*1.1)%L+L)%L,part=u/L,gone=part>.25&&n%4===0||part>.5&&n%4===1||part>.72&&n%3===2;o.position.set(belt.from+u,belt.h+(gone?-.6:.17),belt.v+Math.sin(n*2.7)*.38);o.rotation.set(n,n*1.7,0);o.scale.setScalar(gone?.001:.8+(n%5)*.1);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.instanceMatrix.needsUpdate=true})
}
const order=()=>mine.line()||first
onFrame(304.663,dt=>{
  const near=p.room==='city'&&distance(S)<(on?SEE+12:SEE)
  if(!near){if(on)drop();return seldom}
  if(!on){if(!town.current?.(S.x,S.z)?.built)return seldom;build()}
  const l=order(),runs=mine.running();if(runs)on.t+=dt
  for(const q of on.list){
    const to=slots[l.indexOf(q.id)];q.u??=to;const by=to-q.u;q.u+=Math.sign(by)*Math.min(Math.abs(by),dt*5);q.g.position.set(q.u,0,belt.v+Math.sin(Math.min(1,Math.abs(by)/5.6)*Math.PI)*(l.indexOf(q.id)%2?-.4:.4))
    if(runs)q.tick(on.t)
  }
  if(runs)lay(on.t)
  on.hands.forEach((b,i)=>{const j=b.userData.joints;if(!j)return;const s=runs?Math.sin(on.t*3.1+i*2):0;for(let k=0;k<2;k++){j.arms[k].rotation.set(runs?.95+s*(k?.25:-.25):.1,0,k?-.08:.08);j.forearms[k].rotation.set(runs?.5:.1,0,0)}})
})
// ---- What one does there.
function start(){
  releaseMouse();const v=mine.view(),load=loads[v.load],words='Täna: '+load.name.toLowerCase()+'. '+load.line,go=to=>()=>mine.start(to)
  ui.choose('Lindi pult',words,[...v.sells?Object.keys(sells).map(id=>['Lint käima · '+sells[id].name.toLowerCase()+', '+energyWord(v.sells[id]),go(id)]):[['Lint käima',go('')]],['Sätin veel masinaid',()=>{}]],{here:true})
}
onPrompt(78.3742,()=>{
  if(!on||p.room!=='city'||w.game||down()||p.ride||p.seat||p.carry||!mine.city())return false
  const d=at('jaam',desk.u,desk.v+1)
  if(distance(d)<2.2)return ask('E','Lindi pult',()=>{const v=mine.view();if(v.order)return toast('Lint jookseb veel '+spell(Math.max(6e4,v.order.until-net.now())));if(v.next>net.now())return toast((v.tale||'Tänane koorem on läbi.')+' Uus koorem '+spell(v.next-net.now())+' pärast.');start()})
  if(mine.running())return false
  const l=order();for(let i=0;i<4;i++)if(distance(at('jaam',slots[i],belt.v+2.6))<2.3)return ask('E',machines[l[i]].name+(i?' · lükka ettepoole':' · lükka tahapoole'),()=>{mine.swap(i,i?i-1:1);sound.clang(3)})
  return false
})
testApi({wastePlant:{get on(){return on},order,start}})
