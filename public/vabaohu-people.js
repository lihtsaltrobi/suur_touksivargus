// B1802: the people of the Open Air Museum: who stands where, in plain country clothes (a striped skirt, an apron and a kerchief; a
// waistcoat and a hat), the guard in his cap and the schoolmaster. Made and moved as those of Vargamäe (vargamae-people.js) are; each
// is there only while one is near. The names and the words are vabaohu-talk.js's, all made up.
import {group,box,cyl,orb} from './art.js'
import {looks,brim,person,drop as gone,live} from './vargamae-people.js'
import {isDown} from './folk.js'
import {people} from './vabaohu-talk.js'
import * as V from './vabaohu-place.js'
import {p,distance} from './game.js'

const stripes=[[0x8c2f2a,0x2f4a3a,0xc9a24a,0x26324f],[0x2f3f63,0x9a3b32,0xd8c9a0,0x35553f],[0x5a2836,0xb0702f,0x2f5a57,0xd8c9a0],[0x35302c,0xa23b2e,0xd9b34a,0x8a8a86]]
const woman=(i,scarf,extra)=>({look:i%4,at:{model:1,hair:3,hairColor:i%5,skin:0,gear:0,bag:3,jewel:0,fit:[4,4,4,5,2,10]},
  dress({head,body},g){
    orb(head,scarf,0,1.815,.045,.4,.37,.4);box(head,scarf,0,1.56,.17,.16,.2,.04)
    // The skirt in bands, the apron before it, a red belt and a silver brooch.
    for(let k=0;k<8;k++)cyl(body,stripes[i%4][k%4],0,.93-.075*k,0,.45+.035*k,.077,.42+.035*k)
    box(body,0xefe9da,0,.7,-.255,.34,.5,.02).rotation.x=.22;cyl(body,0xa3242a,0,.985,0,.43,.05,.36);cyl(body,0xc9ccce,0,1.4,-.17,.09,.02,.09).rotation.x=Math.PI/2
    return extra?.({head,body},g)||{}}})
const man=(i,hat,vest,extra)=>({look:i%4,at:{model:0,hair:i%3,hairColor:i%5,skin:0,gear:0,bag:3,tall:4+i%4,mass:4+i%7,fit:[4,5+i%3,1,5,2,10]},
  dress(j,g){
    if(hat)brim(j.head,hat,i%2?.12:0);for(const e of [-1,1])box(j.body,vest,e*.12,1.2,-.165,.15,.46,.04);box(j.body,vest,0,1.2,.17,.42,.46,.03);cyl(j.body,0xa3242a,0,.98,0,.43,.05,.36)
    return extra?.(j,g)||{}}})
const beard=c=>({head})=>{orb(head,c,0,1.57,-.13,.25,.2,.15);return {}}
Object.assign(looks,{
  endel:man(3,0,0x2f3a48,({head,body})=>{cyl(head,0x2f3a48,0,1.93,.01,.4,.12,.42);box(head,0x14171c,0,1.88,-.2,.3,.02,.14);box(head,0x8d8a84,0,1.655,-.19,.17,.035,.04);box(body,0xd9b34a,.12,1.32,-.19,.07,.07,.02);return {}}),
  miina:woman(0,0xf1ece0),jaan:man(1,0x24211f,0x5a4632,beard(0x6b4a2c)),leena:woman(1,0xb8b0a0),madis:man(5,0,0x4a2f26,({body})=>{box(body,0xefe9da,0,.8,-.215,.44,.62,.02);return {}}),
  alma:woman(2,0xd9b9b0),villem:man(6,0,0x26282c,({head,body})=>{for(const e of [-1,1])cyl(head,0x8a7a3a,e*.075,1.74,-.205,.1,.012,.1).rotation.x=Math.PI/2;orb(head,0xcfcac0,0,1.55,-.13,.16,.16,.12);box(body,0xf4f1ea,0,1.43,-.17,.12,.08,.04);return {}}),
  raissa:woman(3,0xf1ece0),kusti:man(2,0xb89b62,0x44505c,beard(0xb8a06a)),manni:woman(0,0xf6f3ea,({body})=>{cyl(body,0xd3d6d8,0,1.33,-.2,.2,.05,.2).rotation.x=Math.PI/2;return {}}),
  toomas:man(4,0xe8e2d4,0xd8d2c2),vaike:woman(1,0x7fa36a),arvo:man(7,0x35302c,0x3f5563,beard(0x9a9a96)),kaarel:man(8,0,0x3a2a20,({body})=>{box(body,0x4a3222,0,.85,-.215,.46,.75,.03);return {}}),linda:woman(3,0xc7433a)
})
for(const id of Object.keys(people))looks[id].name=people[id].name
// Where each stands and what he looks at; pose: as in vargamae-people.js. role: this one has more to say (vabaohu.js).
const at=(id,house,u,v,pose='',more={})=>({id,...V.by(house,u,v),pose,...more})
export const cast=[
  {id:'endel',x:-5461.5,z:822.5,pose:'hips'},at('miina','sassi',3,9.5,'hips',{role:true}),at('leena','nuki',-2,5.2,'fold'),{id:'jaan',x:-5113.5,z:594,pose:'lean',role:true},
  at('madis','kolu',-4,5.2,'fold'),at('alma','lau',-.2,5.6,'hips'),at('villem','kool',5.6,7.8,'point'),at('raissa','roosta',4,7.5,'hips'),at('kusti','kolga',-6,7,'fold',{role:true}),
  {id:'manni',x:-5860,z:105,pose:'hips'},{id:'toomas',x:-5714,z:226,pose:'point'},at('vaike','kolhoos',-3.5,8,'fold'),{id:'arvo',x:-5617,z:125.5,pose:'fold'},at('kaarel','sepakoda',-1.5,3.6,'hoe'),{id:'linda',x:-5405,z:207,pose:'hips'}
]
export const here=new Map() // id -> person(), while one is near
const close=62,far=85
export const placeOf=id=>cast.find(q=>q.id===id)
const plan={to:null,see:null,speed:1.3,pose:'',talk:false,bow:0}
// act(q,o,plan): what vabaohu.js wants of one just now, written over the plan.
export function crowd(dt,act){
  for(const q of cast){
    const d=distance(q);let o=here.get(q.id)
    if(!o){if(d<close){o=person(q.id,{x:q.x,z:q.z,a:q.a??0},q.role?{talk:false}:{lines:people[q.id].lines});here.set(q.id,o)}else continue}
    else if(d>far&&distance(o.g.position)>close){gone(o);here.delete(q.id);continue}
    const g=o.g.position;plan.to=Math.hypot(g.x-q.x,g.z-q.z)>.4?q:null;plan.see=d<14?p:null;plan.speed=1.4;plan.pose=q.pose;plan.talk=d<4;plan.bow=0;act?.(q,o,plan)
    if(!isDown(o.g))live(o,dt,plan)
  }
}
export function empty(){for(const o of here.values())gone(o);here.clear()}
