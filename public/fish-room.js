// B2105: Meremuheum in the seaplane hangar at Lennusadam: its name over the glass door that is there already (landmark-mesh-rules.js), and
// the room behind: who sells the book of fish and the hints and gives the prizes, the submarine's bow, a fishing boat, buoys and the fish
// on the wall. Prices are the server's (server/nature.mjs). Loaded with city-fishing.js; the room is built when one goes in.
import {way} from './room-door.js'
import {headingTo} from './facing.js'
import {wrap} from './body-lean-rules.js'
import {group,box,cyl,orb,form,sign,figure,dispose,batch} from './art.js'
import {catchFish} from './animals.js'
import {stand} from './bystanders.js'
import {enter} from './rooms.js'
import {poseNpc} from './npc-motion.js'
import {counter,shelves} from './furniture-set.js'
import {G,ui,w,p,outside,floor,distance,onFrame,onPrompt,ask,testApi,seldom} from './game.js'
import {mapMarks} from './hud.js'
import {hangar} from './landmark-models-rules.js'
import * as N from './nature-rules.js'
import {keeper as keeperOf} from './nature-desk.js'

const BOOK='fish',S=N.books[BOOK]
// In the glass front of the hangar, which looks south; a: the way out.
export const door={x:S.seller.x,z:S.seller.z,a:-hangar.angle}
const step={x:door.x+Math.sin(door.a)*1.2,z:door.z+Math.cos(door.a)*1.2}
mapMarks.push({x:step.x,z:step.z,color:0x2f6f9f,icon:'K',label:S.seller.name+' · kalaraamat ja vihjed'})
let front=null,v=null,keeper=null,sailor=null
function facade(){
  const g=group(outside,door.x,floor(step.x,step.z),door.z,door.a)
  sign(g,S.seller.name.toUpperCase(),0,3,.6,3.6,.5,'#173a5e','#fff6dc');sign(g,'KALARAAMAT · VIHJED',0,2.58,.6,2.4,.27,'#fff6dc','#173a5e');return g
}
const table=keeperOf(BOOK,{name:'Ankru-Anu',who:()=>keeper,there:()=>!!v,
  lines:['„Tere pardal. Jalad kuivaks, siin on niigi märg teema.“','„Kala kasvab kõige kiiremini jutu sees. Raamatus on ta õiges mõõdus.“','„Allveelaeva ma ei müü. Kolm korda on küsitud.“','„Alamõõduline läheb tagasi. Raamatusse pääseb ta ikka.“'],
  how:['Mis kala lahti lasta?','Alamõõduline, keeluaegne ja kaitsealune läheb tagasi vette. Raamatusse saad ta ikka.'],
  got:{book:'„Raamat on nüüd sinu telefonis. Iga püütud liik saab sinna pildi.“',all:'„Kõik liigid! Kuldne õngekonks on sinu. Ära sellega püüa.“',step:pay=>'„Ilus saak. Siin on €'+pay+'.“'}})
// What can be looked at: where one stands, the label, the words.
const sights=[
  {x:3.3,z:-1.35,r:1.5,label:'Vaata allveelaeva',by:()=>sailor,title:'Arvo Periskoop',text:'„Lembe. Sees elas kolmkümmend meest ja üks pliit. Kes norskas, see magas torpeedo kõrval.“',yes:'Kitsas värk'},
  {x:3.3,z:2,r:1.4,label:'Vaata kalapaati',at:{x:4.5,y:1.3,z:3.1},title:'Kalapaat',text:'Männilaudadest ja tõrvast. Sellega käidi räimel, tagasi tuldi nina järgi.',yes:'Lõhnab õigesti'},
  {x:-4.6,z:2.2,r:1.3,label:'Vaata poisid üle',at:{x:-5.6,y:1.6,z:3.2},title:'Poid',text:'Punane jääb sadamasse tulles vasakule, roheline paremale. Kollane tähendab, et loe kaarti.',yes:'Jätan meelde'}
]
function person(x,z,a,look,o){const g=stand(group(v.root,x,0,z,a),true),f=figure(g,look,o);g.j=f.userData.joints;return g}
const X=7,Z=5.5,H=4.4
function submarine(g){
  // The bow of the boat, from the wall on: the upper half grey, the lower red, on two cradles.
  const o=group(g,6.8,1.62,-3.3),hull=[[0,2.4],[2.6,2.4],[4.2,2.16],[5.2,1.6],[5.9,.84],[6.15,.12]].map(([y,w])=>[y,w,w])
  form(o,0x59646c,hull,11,1).rotation.z=Math.PI/2;form(o,0x8f3a30,hull,11,-1).rotation.z=Math.PI/2
  box(o,0x4a545b,-2.4,1.22,0,4.6,.1,.7);box(o,0x59646c,-1.3,1.75,0,1.5,1.05,.72);cyl(o,0x3f484e,-1.1,2.35,0,.09,.5,.09)
  for(const d of [-1,1]){cyl(o,0x2b3136,-5.35,.1,d*.42,.3,.3,.3).rotation.z=Math.PI/2;for(let i=0;i<6;i++)cyl(o,0x7d888f,-.6-i*.72,.42,d*1.13,.05,.03,.05).rotation.x=Math.PI/2}
  // The hatch cut into the side: the light and the pipes within.
  cyl(o,0x2b3136,-2.2,.1,1.17,1.05,.1,1.05).rotation.x=Math.PI/2;cyl(o,0xf2c462,-2.2,.1,1.2,.88,.08,.88).rotation.x=Math.PI/2
  box(o,0x7b5a34,-2.2,-.14,1.25,.72,.06,.05);cyl(o,0xb0413a,-2.36,.2,1.26,.24,.04,.24).rotation.x=Math.PI/2;box(o,0x4d7d8a,-1.98,.22,1.25,.1,.4,.04)
  for(const x of [-1.4,-4])box(g,0x6d4c33,6.8+x,.3,-3.3,.26,.6,1.9)
  v.wall(4,-3.3,5.8,2.2,2.8,null)
}
function boat(g){
  const o=group(g,4.5,.62,3.1,.12),plank=0xa9743f
  for(const d of [-1,1])for(let i=0;i<4;i++){
    box(o,i%2?plank:0xb98350,0,.08+i*.15,d*(.34+i*.1),2.2,.17,.05).rotation.x=d*.5
    const bow=box(o,i%2?plank:0xb98350,1.42,.1+i*.16,d*(.2+i*.055),.9,.17,.05);bow.rotation.set(d*.4,d*(.33+i*.06),0)
  }
  box(o,0x7a5230,0,0,0,2.9,.08,.5);box(o,0x7a5230,1.86,.34,0,.12,.86,.1);box(o,plank,-1.12,.34,0,.07,.62,1.24)
  for(const x of [-.5,.55])box(o,0xd2a56c,x,.44,0,.26,.05,1.24)
  cyl(o,0xe0c391,.1,.62,.3,.05,2.6,.05).rotation.z=Math.PI/2;box(o,0xe0c391,-1.3,.62,.3,.5,.03,.16)
  // The net over the bench, with its floats.
  orb(o,0x4d6b52,-.02,.42,-.2,.72,.3,.5);for(let i=0;i<5;i++)orb(o,0xe6892f,-.3+i*.16,.56,-.14-(i%2)*.2,.1,.09,.1)
  for(const x of [-.8,.9])box(g,0x5e4430,4.5+x,.3,3.1,.14,.6,1.1)
  v.wall(4.6,3.1,3.6,1.5,1.25,null)
}
function buoys(g){
  const one=(x,z,c,top,s)=>{form(g,c,[[.06,.5*s,.5*s],[.5*s,.56*s,.56*s],[.62*s,.3*s,.3*s],[1.7*s,.12*s,.12*s]],12).position.set(x,0,z);cyl(g,0x3a4147,x,.05,z,1.1*s,.1,1.1*s);top(x,1.7*s,z);v.wall(x,z,1.1*s,1.1*s,1.7,null)}
  one(-5.9,3.9,0xc8372d,(x,y,z)=>cyl(g,0xc8372d,x,y+.14,z,.34,.32,.34),1);one(-4.75,4.5,0x2f8a52,(x,y,z)=>{const c=form(g,0x2f8a52,[[0,.2,.2],[.36,.01,.01]],10);c.position.set(x,y,z)},.86)
  one(-6.1,2.45,0xf0b93a,(x,y,z)=>{for(const d of [-1,1])box(g,0x23272d,x,y+.16,z,.42,.08,.05).rotation.z=d*.785},.8)
}
function build(){
  const g=v.root,shell=group(g);box(shell,0x8d9194,0,-.1,0,2*X,.2,2*Z);for(let i=-3;i<4;i++)box(shell,0x7a7e81,i*2,.004,0,.03,.01,2*Z-.2)
  for(const d of [-1,1]){v.wall(d*X,0,.3,2*Z,H,0xcfd0cb);v.wall(0,d*Z,2*X,.3,H,0xcfd0cb)}
  // The shell of the hangar: concrete, with its ribs.
  box(shell,0xc9cac5,0,H+.05,0,2*X,.1,2*Z);for(let i=-2;i<3;i++)box(shell,0xb4b6b1,i*2.9,H-.12,0,.34,.26,2*Z-.3)
  for(const x of [-4,4]){box(g,0x35505f,x,2.1,Z-.17,3.4,2.5,.05);box(g,0xbfdcec,x,2.1,Z-.2,3.2,2.3,.04);for(const d of [-1,0,1])box(g,0x35505f,x+d*1.05,2.1,Z-.23,.06,2.3,.05)}
  // Daylight falls in through the shell: only what stands in the room throws a shadow.
  batch(shell);g.traverse(m=>{m.castShadow=false})
  // The till, and the shop's shelf behind: books, tins, small boats, bottles with a ship.
  counter(g,-4.2,-2.4,2.8,.7,1,{body:0x1f4d73,top:0xe4ddcd,till:.85});v.wall(-4.2,-2.4,2.8,.7,1,null)
  for(let i=0;i<5;i++)box(g,[0x2f6f9f,0xb0413a,0xd9b24a,0x2f6f9f,0x3f7f5a][i],-5.2,1.05+i*.05,-2.4,.34,.045,.24).rotation.y=i*.16
  shelves(g,-4.2,-5.1,4.4,2.2,.45,{levels:[.24,.85,1.5],frame:0x3d5a6e,back:0xd9dcd6,goods:(f,x,y,z,k)=>{
    if(k===0){box(f,0xb98350,x+.16,y+.13,z,.32,.26,.26);return .42}
    if(k===1){for(let i=0;i<3;i++)box(f,[0x2f6f9f,0xb0413a,0xd9b24a,0x3f7f5a][(i+Math.round(x*7+20))%4],x+.05+i*.06,y+.13,z,.05,.26-.02*i,.18);return .3}
    box(f,0x7a5230,x+.14,y+.03,z,.26,.05,.09);box(f,0xf6f1e2,x+.12,y+.17,z,.14,.18,.01);return .4}})
  v.wall(-4.2,-5.1,4.4,.5,2.2,null);sign(g,'RAAMAT · VIHJED · AUHINNAD',-4.2,2.62,-Z+.18,3.4,.36,'#173a5e','#fff6dc');sign(g,'ALLVEELAEV LEMBE',2.6,3.7,-Z+.18,2.8,.34,'#fff6dc','#173a5e')
  // The fish on the west wall, on a board each.
  ;[['haug',5,-.9,1.9],['koha',3,-.9,2.75],['säinas',1.8,.45,1.9],['lest',.9,.45,2.75]].forEach(([n,kg,z,y])=>{box(g,0x6d4c33,-X+.19,y,z,.06,.5,1.12);const f=catchFish(g,n,kg);if(f){f.rotation.z=n==='lest'?-1.35:0;f.position.set(-X+.3,y,z);f.scale.setScalar(n==='haug'||n==='koha'?1.7:1.3)}})
  submarine(g);boat(g);buoys(g)
  batch(g)
  keeper=person(-4.2,-3.3,Math.PI,2,{model:1,hair:2,hairColor:4,skin:0,gear:0,bag:3,tall:1,mass:1,fit:[7,3,1,2,1,2]});sailor=person(1.35,-1.55,Math.PI,5,{model:0,hair:0,hairColor:6,skin:0,gear:3,bag:3,tall:2,mass:1,fit:[7,3,1,1,1,2]})
}
const room={id:S.room,manifest:{name:S.seller.name,peaceful:true},
  enter(o){v=o;v.warp(0,4);build();way(v,0,Z-.15,Math.PI,{half:.7,leaf:0x1f4d73});table.open()},
  tick(){
    const t=G.elapsed;poseNpc(keeper.j,0,0,t);poseNpc(sailor.j,0,0,t+3)
    for(const q of [keeper,sailor])q.rotation.y+=wrap(headingTo(q.position,v.p)-q.rotation.y)*.06
    if(!ui.modal){
      if(Math.hypot(v.p.x+4.2,v.p.z+1.6)<1.7)v.prompt('E','Räägi · Ankru-Anu',table.talk)
      else for(const q of sights)if(Math.hypot(v.p.x-q.x,v.p.z-q.z)<q.r){v.prompt('E',q.label,()=>ui.choose(q.title,q.text,[[q.yes,()=>{}]],{who:q.by?.()||q.at}));break}
    }
    return S.seller.name+' · raamat, vihjed ja auhinnad leti juures · uks viib õue'
  },
  exit(){table.close();v=keeper=sailor=null}
}
export const visit=()=>{if(!w.game&&p.room==='city'&&distance(step)<6)enter(room)}
onPrompt(78.25,()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&distance(step)<2.4&&Math.abs(p.y-floor(step.x,step.z))<2?ask('E','Sisene · '+S.seller.name,visit):false)
let check=9
onFrame(493.84,dt=>{
  if((check+=dt)<1)return
  check=0;const d=p.room==='city'&&!w.game?distance(door):1e9
  if(!front&&d<170)front=facade();else if(front&&d>220){dispose(front);front=null}
  // The ground comes with the tile, maybe after the sign.
  if(front)front.position.y=floor(step.x,step.z)
  if(!front&&d>600)return seldom
})
testApi({fishRoom:{door,step,visit,talk:table.talk,sights,get v(){return v},get front(){return front&&{x:front.position.x,y:front.position.y,z:front.position.z,n:front.children.length}}}})
