// B1969: choosing at a door that several places share: no window, the name plates beside it (places.js draws them, rules in
// door-plates-rules.js). The plate one looks at has a bright frame and its name in the prompt; E goes in there, and on a
// phone a finger on the plate does.
import {T} from './art.js'
import {plates,toWorld,meant} from './door-plates-rules.js'
import {onScreen,tapped} from './lift-play.js'
import {G,ask,camera,distance,onDrawn,onSetup,testApi,outside,ui,w} from './game.js'

const dir=new T.Vector3()
let door=null,sides=null,list=[],on=-1,seen=0,go=null,frame=null
const near=()=>door&&G.venueDoor===door&&!w.game&&performance.now()-seen<600
function aim(){
  camera.getWorldDirection(dir);const i=meant(list,camera.position,dir,on)
  if(i!==on){on=i;G.promptAt=0}
}
// The prompt at door d; enter(place) goes in.
export function choose(d,enter){
  if(door!==d||sides!==d.sides){door=d;sides=d.sides;on=-1;list=plates(d.places.length,d.sides).map(q=>({...toWorld(d,q),a:d.a+q.a}))}
  seen=performance.now();go=enter
  aim();const place=d.places[on]
  return ask('E',place.name,()=>enter(place))
}
function bright(){
  const g=frame=new T.Group(),m=new T.MeshBasicMaterial({color:0xffd23f})
  for(const [x,y,u,v] of [[0,.18,1.26,.03],[0,-.18,1.26,.03],[-.615,0,.03,.36],[.615,0,.03,.36]]){const o=new T.Mesh(new T.BoxGeometry(u,v,.05),m);o.position.set(x,y,.05);o.userData.tileGeometry=true;g.add(o)}
  g.name='nimesildi raam';return g
}
onDrawn(22,()=>{
  if(!near()||ui.modal||distance(door)>=2.4){if(frame?.visible)frame.visible=false;return}
  aim();const q=list[on]
  if(!frame?.parent)outside.add(frame??bright())
  frame.visible=true;frame.position.set(q.x,q.y,q.z);frame.rotation.y=q.a
})
onSetup(()=>tapped(()=>near()&&list,(q,box)=>onScreen(q.x,q.y,q.z,box),q=>go(door.places[list.indexOf(q)])))
testApi({plates:{get on(){return near()?door.places[on]?.name:null},get list(){return near()?list.map((q,i)=>({name:door.places[i].name,...onScreen(q.x,q.y,q.z)})):[]}}})
