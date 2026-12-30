// B2100: Linnusilma Selts, Veski 4 in Tartu: the door and its sign on the house, and the room behind it: who sells the bird book and the
// hints and gives the prizes, a member at the microscope, the stuffed birds in their cabinet. Prices are the server's (server/nature.mjs).
import {way} from './room-door.js'
import {T,group,box,cyl,orb,sign,figure,dispose,batch} from './art.js'
import {stand} from './bystanders.js'
import {headingOf} from './facing.js'
import {enter,exit} from './rooms.js'
import {releaseMouse} from './input.js'
import {poseNpc} from './npc-motion.js'
import {counter,shelves} from './furniture-set.js'
import {G,ui,w,p,outside,floor,distance,onFrame,onPrompt,ask,testApi,seldom} from './game.js'
import {mapMarks} from './hud.js'
import * as N from './nature-rules.js'
import * as A from './birds-art.js'
import {view,askBook,desk,onDesk} from './nature-book.js'

const BOOK='bird',S=N.books[BOOK]
// The door in the west wall of the stone house, facing Veski street; a: the way out.
export const door={x:116823.55,z:114792.1,a:-Math.PI/2+.173}
const step={x:door.x+Math.sin(door.a)*1.1,z:door.z+Math.cos(door.a)*1.1}
mapMarks.push({x:step.x,z:step.z,color:0x3f7f5a,icon:'L',label:S.seller.name+' · linnuraamat ja vihjed'})
let front=null,v=null,keeper=null,guest=null,off=null,said=''
function facade(){
  const y=floor(step.x,step.z),g=group(outside,door.x,y,door.z,door.a)
  box(g,0x3b2f2a,0,1.2,.04,1.36,2.4,.1);box(g,0x2f6b4c,0,1.14,.1,1.12,2.2,.06);box(g,0x9fd3e0,0,1.62,.135,.74,.86,.02);box(g,0xd9b24a,.42,1.05,.15,.05,.2,.05);box(g,0x8f8b84,0,.05,.5,1.7,.1,.9)
  sign(g,S.seller.name.toUpperCase(),0,2.75,.1,2.7,.42,'#1f4d38','#fff6dc');return g
}
const lines=['„Tasa. Leevike kuulab.“','„Kes jookseb, see näeb ainult sabasid.“','„Kaks lindu ühe hoobiga? Siin majas nii ei räägita.“','„Varesed tunnevad nägusid. Minu oma eriti.“']
function talk(){
  if(!v)return
  const b=view(BOOK),n=b?S.rules.names.filter(k=>b.seen[k]).length:0,due=b&&N.steps(BOOK).find(([m])=>n>=m&&!b.steps.includes(m)),left=b?S.rules.names.filter(k=>!b.seen[k]&&!b.hints.includes(k)).length:0
  releaseMouse()
  ui.choose('Hilja Hakk · '+S.seller.name,(said||lines[Math.floor(G.elapsed/9)%lines.length])+' Nähtud '+n+' / '+N.total(BOOK)+'.',[
    ...b&&!b.own?[['Osta '+S.title+' · €'+S.price,()=>desk(BOOK,'book')]]:[],
    ...due&&b.own?[['Võta auhind vastu · €'+due[1],()=>desk(BOOK,'prize')]]:[],
    ...left?[['Küsi vihjet · €'+S.hint,()=>desk(BOOK,'hint')]]:[],
    ['Kuidas linde vaadata?',()=>{said='Tõsta kiikar, hoia lindu hetk pildis ja ära jookse talle peale. Autot pelgab ta veel rohkem.';talk()}],
    ['Aitäh, nägemist',()=>{said=''}]],{who:keeper})
}
function answer(m){
  if(!v)return
  said=m.error?'„'+m.error+'.“'.replace('..','.'):m.got==='hint'?'„'+N.hintText(BOOK,m.kind)+'“':m.got==='book'?'„Raamat on nüüd sinu telefonis. Iga nähtud lind saab linnukese.“':m.all?'„Kõik! Kuldne binokkel on sinu. Ma ei nuta, see on tolm.“':'„Tubli silm. Siin on €'+m.pay+'.“'
  talk()
}
function person(x,z,a,look,o){const g=stand(group(v.root,x,0,z,a),true),f=figure(g,look,o);g.j=f.userData.joints;g.body=f;return g}
function build(){
  const g=v.root;box(g,0x8f6f4d,0,-.1,0,9.4,.2,8.4);for(let i=-4;i<5;i++)box(g,0x7c5f41,i+.5,.004,0,.025,.01,8.2)
  for(const d of [-1,1]){v.wall(d*4.6,0,.3,8.4,3,0xdfe6d8);v.wall(0,d*4.1,9.4,.3,3,0xdfe6d8)}
  box(g,0xf4f2ea,0,3.05,0,9.4,.1,8.4);for(const d of [-1,1])for(const z of [-2,1.6]){box(g,0xf4efe2,d*4.43,1.7,z,.06,1.5,1.3);box(g,0xbfdcec,d*4.4,1.7,z,.04,1.34,1.14);box(g,0xf4efe2,d*4.37,1.7,z,.05,1.34,.05)}
  // The desk, its lamp and the pile of books.
  counter(g,-1.4,-1.7,2.6,.7,1,{body:0x2f5d47,top:0xe4ddcd});v.wall(-1.4,-1.7,2.6,.7,1,null)
  for(let i=0;i<5;i++)box(g,[0x2f6b4c,0xb0413a,0xd9b24a,0x3b5fc0,0x2f6b4c][i],-2.3,1.05+i*.05,-1.7,.34,.045,.24).rotation.y=i*.16
  // The stuffed birds, behind the desk: each on its stand, the big ones on the floor's plinth.
  const shelf=(x,wide)=>{shelves(g,x,-3.72,wide,2.3,.5,{levels:[.24,.95,1.69],frame:0x5b3f2a,back:0x6d4c33});v.wall(x,-3.72,wide,.5,2.3,null)};shelf(-2.3,3.6)
  if(A.loaded()){
    const on=(kind,x,y,z,a)=>{const m=A.bird(g,kind);m.position.set(x,y,z);m.rotation.y=a;cyl(g,0x4a3526,x,y-.02,z,.24,.04,.24);return m}
    on('leevike',-3.7,1.0,-3.6,2.2);on('tuvi',-3.0,.98,-3.6,2.6);on('vares',-2.1,.98,-3.6,2.0);on('part',-1.1,1.04,-3.6,2.5)
    on('kajakas',-3.3,1.72,-3.6,2.3);on('kakk',-2.2,1.72,-3.6,Math.PI);on('kassikakk',-1.1,1.72,-3.6,Math.PI+.2);on('jaalind',-2.55,1.0,-3.6,2.3);on('teder',-3.4,.27,-3.6,2.2);on('metsis',-1.2,.27,-3.6,2.4);on('luik',3.3,.62,-3.2,2.6);box(g,0x5b3f2a,3.3,.3,-3.2,.8,.6,.8);v.wall(3.3,-3.2,.8,.8,1.4,null)
    const c=A.bird(g,'toonekurg');c.position.set(3.4,.12,2.7);c.rotation.y=1.2;box(g,0x5b3f2a,3.4,.06,2.7,.9,.12,.9);v.wall(3.4,2.7,.9,.9,1.4,null)
    const s=A.bird(g,'merikotkas');s.userData.pose('soar');s.position.set(.8,2.1,.4);s.rotation.y=.7;for(const d of [-.3,.3])cyl(g,0xb9b9b9,.8+d,2.75,.4,.01,.55,.01)
  }
  // The member's table with the microscope, the picture of a wing, the rules of the house.
  box(g,0x7a5a3e,2.2,.74,-.4,1.5,.06,.8);for(const a of [-1,1])for(const b of [-1,1])box(g,0x5e4430,2.2+a*.66,.36,-.4+b*.32,.07,.72,.07);v.wall(2.2,-.4,1.5,.8,.8,null)
  box(g,0x23272d,2.2,.8,-.4,.22,.05,.28);cyl(g,0x23272d,2.2,.98,-.34,.06,.34,.06).rotation.x=.35;cyl(g,0xd9b24a,2.2,1.12,-.27,.07,.08,.07);orb(g,0xe9dcc0,1.8,.82,-.3,.12,.15,.12)
  sign(g,'TASA! LIND KUULAB',2.3,2.3,-3.93,2.2,.36,'#1f4d38','#fff6dc');sign(g,'RAAMAT · VIHJED · AUHINNAD',-1.4,2.62,-3.93,3.1,.32,'#fff6dc','#1f4d38')
  batch(g)
  keeper=person(-1.4,-2.5,Math.PI,2,{model:1,hair:3,hairColor:5,skin:0,gear:0,bag:3,tall:1,mass:1});guest=person(2.2,.45,0,5,{model:0,hair:1,hairColor:3,skin:0,gear:0,bag:3,tall:2,mass:2})
}
const room={id:S.room,manifest:{name:S.seller.name,peaceful:true},
  enter(o){v=o;said='';v.warp(0,3);build();way(v,0,3.95,Math.PI,{half:.6,leaf:0x2f6b4c});askBook(BOOK);off=onDesk(answer)},
  tick(){
    const t=G.elapsed;poseNpc(keeper.j,0,0,t);poseNpc(guest.j,0,0,t+3);guest.j.body.rotation.x=-.32
    const dx=v.p.x+1.4,dz=v.p.z+2.5,turn=headingOf(dx,dz)-keeper.rotation.y;keeper.rotation.y+=(turn-Math.round(turn/Math.PI/2)*Math.PI*2)*.06
    if(!ui.modal){
      if(Math.hypot(v.p.x+1.4,v.p.z+1)<1.7)v.prompt('E','Räägi · Hilja Hakk',talk)
      else if(Math.hypot(v.p.x-2.2,v.p.z-.45)<1.3)v.prompt('E','Vaata mikroskoopi',()=>ui.choose('Sulg','Lähedalt on sulg nagu tõmblukk: sadu haake, ja lind tõmbab need nokaga jälle kinni.',[['Põnev',()=>{}]],{who:guest}))
    }
    return S.seller.name+' · raamat, vihjed ja auhinnad leti juures · uks viib õue'
  },
  exit(){off?.();off=null;v=keeper=guest=null;said=''}
}
export const visit=()=>{A.load().then(()=>{if(!w.game&&p.room==='city'&&distance(step)<6)enter(room)})}
onPrompt(78.23,()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&distance(step)<1.8&&Math.abs(p.y-floor(step.x,step.z))<2?ask('E','Sisene · '+S.seller.name,visit):false)
let check=9
onFrame(493.83,dt=>{
  if((check+=dt)<1)return
  check=0;const d=p.room==='city'&&!w.game?distance(door):1e9
  if(!front&&d<170)front=facade();else if(front&&d>220){dispose(front);front=null}
  if(!front&&d>600)return seldom
})
testApi({natureRoom:{door,step,visit,talk,get v(){return v},get keeper(){return keeper}}})
