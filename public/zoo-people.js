// B2104: the people of the zoo: Leida at the till, Taimo by the feed, Õie and Rein with a barrow at a feeding, the inspector Priidik with a
// feather on his cap, families and a class with a tired teacher. Made and moved as those of Vargamäe (vargamae-people.js), each there only
// while one is near; where they are comes from the town's clock (zoo-rules.js), what they say from zoo-talk.js.
import {group,box,cyl,orb,figure,bake,dispose} from './art.js'
import {looks,person,drop as gone,live,say} from './vargamae-people.js'
import {poseNpc} from './npc-motion.js'
import {isDown} from './folk.js'
import {stand} from './bystanders.js'
import * as R from './zoo-rules.js'
import * as Z from './zoo-place.js'
import * as Talk from './zoo-talk.js'
import {G,p,outside,floor,distance} from './game.js'

const cap=(head,c)=>{cyl(head,c,0,1.92,.01,.38,.11,.40);box(head,c,0,1.88,-.21,.28,.02,.14)}
const vest=(body,c)=>{for(const e of [-1,1])box(body,c,e*.12,1.2,-.165,.17,.5,.04);box(body,c,0,1.2,.17,.44,.5,.03);box(body,0xf1e3c4,.12,1.32,-.19,.1,.05,.02)}
const at=(model,i,fit,more={})=>({look:i%4,at:{model,hair:model?3:i%3,hairColor:i%5,skin:0,gear:0,bag:3,tall:3+i%4,mass:3+i*3%9,fit,...more}})
const plain=()=>({})
Object.assign(looks,{
  taimo:{...at(0,2,[4,5,1,5,2,2],{mass:12}),name:Talk.names.taimo,dress({head,body}){cap(head,0x3d5a45);vest(body,0x3d5a45);orb(head,0x8d8a84,0,1.58,-.13,.25,.18,.14);box(body,0x8a6a45,0,.82,-.215,.44,.6,.02);return {}}},
  oie:{...at(1,1,[4,5,1,5,2,10],{jewel:0}),name:Talk.names.oie,dress({head,body}){cap(head,0x3d5a45);vest(body,0x3d5a45);return {}}},
  rein:{...at(0,5,[4,6,1,5,2,2]),name:Talk.names.rein,dress({head,body}){cap(head,0x3d5a45);vest(body,0x3d5a45);return {}}},
  priidik:{...at(0,1,[4,5,1,5,2,10],{tall:7,mass:2}),name:Talk.names.priidik,dress({head,body}){
    cap(head,0x1f4f8a);vest(body,0x1f4f8a);const f=cyl(head,0x2f7f3f,.17,2.13,.05,.03,.42,.015);f.rotation.z=-.35;orb(head,0x2fb7c4,.245,2.33,.05,.10,.13,.03);orb(head,0x14224f,.245,2.33,.03,.05,.07,.03);box(head,0x4b3a2c,0,1.655,-.19,.2,.03,.04);return {}}},
  opetaja:{...at(1,3,[4,4,4,5,2,10],{jewel:0}),name:Talk.names.opetaja,dress({head,body}){for(const e of [-1,1])cyl(head,0x26282c,e*.075,1.74,-.205,.1,.012,.1).rotation.x=Math.PI/2;box(body,0xd9b34a,0,1.2,-.19,.3,.4,.03);return {}}}
})
const wear=[[4,5,1,5,2,10],[4,7,1,10,2,2],[6,5,1,2,2,10],[4,4,4,5,2,10],[4,6,1,5,2,2]]
for(let i=0;i<4;i++)looks['kylaline'+i]={...at(i%2,i+1,wear[i%5]),name:'Loomaaia külaline',dress:plain}
export const here=new Map() // id -> person(), while one is near
const close=62,far=88
// A child: a figure like the others and smaller, whom nobody can hit (tests/folk.test.mjs).
function child(id,q,i){
  const g=stand(group(outside,q.x,floor(q.x,q.z),q.z),true);g.name='Laps';g.scale.setScalar(.6+i%3*.05)
  const body=figure(g,i%4,{model:i%2,hair:i%2?3:i%3,hairColor:(i*2)%5,skin:0,gear:0,bag:3,tall:4,mass:4,fit:wear[(i*3+1)%5]}),j=body.userData.joints
  return {id,g,body,j,own:{},look:0,bubble:null,until:0,gait:null,moving:false,a:0,child:true,high:2.75}
}
// The barrow in a keeper's hands: a tub on a wheel, full of what is eaten there.
const tint={kala:0x9fb4be,heinad:0xc2a95a,hiired:0xb8b0a4,liha:0xa8423a,munad:0xf1e9d8,porgandid:0xe8802a,oksad:0x5d7a3a,soolakivi:0xe6d8d2}
export const food=menu=>tint[menu]
function barrow(g,menu){
  const o=group(g,0,0,-.95);box(o,0x3f6b4a,0,.52,0,.62,.30,.86);box(o,tint[menu],0,.70,0,.5,.12,.72);for(let i=0;i<5;i++)orb(o,tint[menu],(i%2-.5)*.24,.76,-.28+i*.14,.2,.16,.2)
  const w=cyl(o,0x24262a,0,.19,-.42,.38,.09,.38);w.rotation.z=Math.PI/2;for(const e of [-1,1]){const h=cyl(o,0x8f7752,e*.27,.60,.60,.035,.75,.035);h.rotation.x=1.45;box(o,0x4c4a48,e*.24,.20,.30,.05,.40,.05)}
  bake(o,'zoo-barrow-'+menu);return o
}
function drop(id){const o=here.get(id);if(o){gone(o);here.delete(id)}}
const plan={to:null,see:null,speed:1.3,pose:'',talk:false,bow:0}
function set(o){o.to=null;o.see=null;o.speed=1.3;o.pose='';o.talk=false;o.bow=0;return o}
let wait=0,line=0
export let round=null // the feeding near: {q, m, stay}, for zoo.js
// Every frame while one is near the zoo. T, season: the zoo's clock.
export function crowd(dt,T,season){
  round=null
  // Taimo by his crates.
  one('taimo',R.taimoIn(T)?Z.base.stand||(Z.base.stand={x:Z.base.x+Math.sin(Z.base.a)*1.25,z:Z.base.z+Math.cos(Z.base.a)*1.25}):null,dt,o=>{plan.see=distance(o.g.position)<14?p:null;plan.pose='hips';plan.talk=distance(o.g.position)<4})
  // Õie and Rein on their rounds: they come along the fence with the barrow, stand, and go.
  for(const id of ['oie','rein']){
    const r=R.roundAt(id,T)
    if(!r){drop(id);continue}
    const o=one(id,r.m<-3?r.from:r.at,dt,o=>{plan.to=r.m<40?r.at:r.from;plan.speed=1.25;plan.see={x:r.q.edge.x-r.q.edge.nx*4,z:r.q.edge.z-r.q.edge.nz*4};plan.pose=r.stay&&r.m<14&&r.m>=0?'point':'lean'},{lines:Talk.keeper[id]})
    if(o){if(o.fed!==r.q.id){if(o.barrow)dispose(o.barrow);o.barrow=barrow(o.g,R.main(r.q).menu);o.fed=r.q.id;o.told=false}
      if(r.stay&&r.m>=0&&!o.told&&distance(o.g.position)<30){o.told=true;say(o,Talk.feeding[r.q.id],5.5)}}
    if(r.m>=0&&r.m<40)if(!round||distance(r.at)<distance(round.at))round=r
  }
  // The visitors.
  R.parties.forEach((id,j)=>{
    const v=R.partyAt(j,T,season),school=id==='kool',n=school?6:2+j%2,lead=here.get(id+0)
    // A party that is being looked at stays until one has gone; the clock takes it on then.
    const q=lead&&distance(lead.g.position)<40?lead.q:v?.q
    for(let i=0;i<n;i++){
      const key=id+i;if(!q||here.get(key)&&here.get(key).q!==q){drop(key);if(!q)continue}
      const s=R.standsAt(q,school?i*.8:i,school&&i?i%2*.8:0),d=distance(s);let o=here.get(key)
      if(!o){if(d>close)continue;o=i?child(key,s,i+j*2):person(school?'opetaja':'kylaline'+j%4,{x:s.x,z:s.z},{lines:school?Talk.teacher:Talk.visitors});o.id=key;o.q=q;here.set(key,o)}
      else if(d>far){drop(key);continue}
      set(plan);plan.see={x:q.edge.x-q.edge.nx*6,z:q.edge.z-q.edge.nz*6};plan.pose=i?'':school?'hips':'fold';if(o.child)plan.pose=(Math.floor(G.elapsed/5)+i)%4===0?'point':''
      if(!isDown(o.g))live(o,dt,plan)
    }
  })
  talk(dt)
}
function one(id,at,dt,act,options={talk:false}){
  let o=here.get(id);if(!at){drop(id);return null}
  if(!o){if(distance(at)>close)return null;o=person(id,at,options);here.set(id,o)}
  else if(distance(o.g.position)>far){drop(id);return null}
  set(plan);if(Math.hypot(o.g.position.x-at.x,o.g.position.z-at.z)>.4)plan.to=at;act(o);if(plan.to&&Math.hypot(o.g.position.x-plan.to.x,o.g.position.z-plan.to.z)<.3)plan.to=null
  if(!isDown(o.g))live(o,dt,plan);return o
}
// Somebody of the nearest party says something: a child asks and its own answers.
let next=null
function talk(dt){
  if(next&&(next.t-=dt)<0){const o=here.get(next.id);if(o&&!isDown(o.g))say(o,next.text,3.8);next=null}
  if((wait-=dt)>0)return;wait=7
  let best=null,b=16;for(const id of R.parties){const o=here.get(id+0);if(o){const d=distance(o.g.position);if(d<b){b=d;best=id}}}
  if(!best)return
  const o=here.get(best+0),kid=here.get(best+1),q=o.q;line++
  if(best==='kool'){if(line%2)say(o,Talk.teacher[(line>>1)%Talk.teacher.length],4.5);else{const k=here.get('kool'+(1+line%5));if(k)say(k,Talk.pupils[(line>>1)%Talk.pupils.length],3.5)}}
  else if(line%3===0)say(o,Talk.visitors[Math.floor(line/3)%Talk.visitors.length],4.5)
  else if(kid){say(kid,Talk.asks[q.id][0],3.4);next={id:best+0,text:Talk.asks[q.id][1],t:2.6};wait=11}
}
// ---- Leida behind the glass of the till.
let leida=null
export function till(open){
  const at=Z.till,d=distance(at)
  if(!leida&&open&&d<60){
    const g=group(outside,at.x,floor(at.x,at.z),at.z,at.a);leida=stand(group(g,0,.42,.25,Math.PI),true);leida.root=g;leida.name=Talk.names.leida
    const f=figure(leida,2,{model:1,hair:3,hairColor:2,skin:0,gear:0,bag:3,jewel:0,fit:[4,4,4,5,2,10]});leida.j=f.userData.joints;leida.j.body??=f
  }else if(leida&&(!open||d>80)){dispose(leida.root);leida=null}
  if(leida&&d<25)poseNpc(leida.j,0,0,G.elapsed)
  return leida
}
export const cashier=()=>leida
// ---- Priidik, only while he is after somebody.
export function fetch(x,z){let o=here.get('priidik');if(!o){o=person('priidik',{x,z},{talk:false});here.set('priidik',o)}return o}
export function chase(dt,to,speed){const o=here.get('priidik');if(!o||isDown(o.g))return o;set(plan);plan.to=Math.hypot(o.g.position.x-to.x,o.g.position.z-to.z)>1.5?to:null;plan.see=to;plan.speed=speed;plan.pose='fist';live(o,dt,plan);return o}
export const sendOff=()=>drop('priidik')
export {say}
export function empty(){for(const id of [...here.keys()])drop(id);if(leida){dispose(leida.root);leida=null}round=null}
