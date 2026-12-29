// B1025: a made-up driver who crashed into a tree beside the Police and Border Guard Board
// on Pärnu maantee sits up in it and will not come down. E talks to him.
import {T,sign,tree,vehicle,dispose} from './art.js'
import {figureSteps} from './person-art.js'
import {readyBody} from './vehicles-art.js'
import {begin} from './build-steps.js'
import {toast} from './hud.js'
import {folk,isDown} from './folk.js'
import {STATION,NAME,line,crashSite} from './treeman-rules.js'
import {G,onFrame,onPrompt,onSetup,ask,testApi,w,town,outside,distance,afar,seldom} from './game.js'
import {slab,toWorld,setExtras} from './props-rules.js'
import {hulls} from './thing-rules.js'
import {anyAt} from './shapes.js'

let station=null,site=null,scene=null,asked=0,tries=0
onSetup(()=>{
  fetch('/stations').then(r=>r.json()).then(list=>{
    const s=list.find(([,,name])=>name===STATION)
    if(s)station={x:s[0],z:s[1]}
  }).catch(()=>{})
})
const ways=()=>[...town.tiles.values()].flatMap(t=>t.ways||[])
const blocked=(x,z)=>[...town.tiles.values()].some(t=>anyAt(t.solids,x,z,3))
// B1982: in steps, one a picture, in a group that is hung up when it is whole.
let making=null
function* build(g){
  const y=town.height(site.x,site.z);g.position.set(site.x,y,site.z);g.rotation.y=site.a
  tree(g,0,0,0,1.1)
  yield
  const rest=yield* readyBody('Car',0x9aa3ad)
  // The car with its nose in the trunk, bonnet up a little, wrecked.
  const car=vehicle(g,'Car',0x9aa3ad,3)
  car.position.set(0,0,3.1);car.rotation.set(-.08,Math.PI,.05)
  rest();yield
  // Up in the crown, hugging the trunk.
  const man=yield* figureSteps(g,1)
  man.position.set(.38,3.15,0);man.rotation.y=Math.PI/2 // B1830: his face to the trunk, not his back
  const {arms,forearms}=man.userData.joints||{}
  if(arms){arms[0].rotation.set(1.3,0,-.3);arms[1].rotation.set(1.3,0,.3)}
  if(forearms){forearms[0].rotation.set(.4,0,0);forearms[1].rotation.set(.4,0,0)}
  yield
  g.words=sign(g,NAME+' · ei tule alla',0,7.6,0,3.6,.5,'#3a1c0c','#ffd9a8',true)
  // B1484: the wreck is solid to walk into.
  const at=toWorld(site.x,site.z,site.a,0,3.1),{size:[cw,cl],high}=hulls.Car
  setExtras('treeman',[slab(at.x,at.z,cw,cl,y+high,site.a+Math.PI)])
  g.man=folk(man,{name:NAME,drop:true,off:[0,-1.1],talk:false}) // B1920: down out of the tree, and up again
}
function clear(){
  if(making)dispose(making.g)
  if(scene)dispose(scene)
  if(making||scene)setExtras('treeman',[])
  making=scene=null
}
onFrame(241,()=>{
  if(w.game)return clear()
  if(!station||distance(station)>320){if(scene||making)site=null;clear();tries=0;return station?afar(distance(station),320):seldom}
  if(!site){
    // Wait for the streets around the station; look again now and then.
    if(G.elapsed<tries)return
    tries=G.elapsed+2
    site=crashSite(ways(),station,blocked)
    if(!site)return
  }
  if(!scene){
    if(!making){const g=new T.Group();making={g,steps:build(g)}}
    begin();if(!making.steps.next().done)return
    scene=making.g;making=null;outside.add(scene)
  }
  scene.position.y=town.height(site.x,site.z)
  // He shifts on his branch now and then.
  scene.words.visible=!isDown(scene.man) // B1920
  scene.man.rotation.z=Math.sin(G.elapsed*.7)*.06
})
onPrompt(73,()=>scene&&!isDown(scene.man)&&distance(site)<8&&ask('E','Räägi '+NAME+'ga puu otsas',()=>{toast(NAME+': '+line(asked++))}))
testApi({treeman:{get site(){return site},get station(){return station},get shown(){return !!scene},get asked(){return asked}}})
