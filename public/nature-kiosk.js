// B2103: Käpajälje Putka by the zoo's main gate on Paldiski maantee in Tallinn: the kiosk where Mägra-Mihkel sells the book of animals and
// hints and hands out the prizes, through its window. Where it stands is books.beast.seller of nature-rules.js (the place before the
// window) and `facing` here, so B2104 can move it into the zoo by changing the two.
import {group,box,cyl,orb,sign,figure,dispose,batch} from './art.js'
import {stand} from './bystanders.js'
import {poseNpc} from './npc-motion.js'
import {headingOf} from './facing.js'
import {G,w,p,town,outside,floor,distance,onFrame,onPrompt,ask,testApi,seldom} from './game.js'
import {mapMarks} from './hud.js'
import {setExtras,slab} from './props-rules.js'
import * as N from './nature-rules.js'
import * as A from './beasts-art.js'
import {keeper} from './nature-desk.js'

const BOOK='beast',S=N.books[BOOK],facing=-2.777 // the window looks at the pavement, north and a little west
const before=1.95,at={x:S.seller.x-Math.sin(facing)*before,z:S.seller.z-Math.cos(facing)*before}
mapMarks.push({x:S.seller.x,z:S.seller.z,color:0x9a6a34,icon:'L',label:S.seller.name+' · loomaraamat ja vihjed'})
let hut=null,man=null,open=false
const near=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&distance(S.seller)<1.9&&!!hut&&Math.abs(p.y-hut.position.y)<2
const table=keeper(BOOK,{name:'Mägra-Mihkel',who:()=>man,there:()=>p.room==='city'&&!!hut&&distance(S.seller)<5,
  lines:['„Karu ma ei müü. Raamatut müün.“','„Loomaaias näed looma puuris. Raamatusse läheb ainult see, kes vabalt ringi käib.“','„Kes tuututab, see näeb saba. Kes hiilib, see näeb nina.“','„Kitse pärast ära karda. Metssea pärast natuke.“'],
  how:['Kuidas looma leida?','„Lumega otsi jälge ja käi selle järgi. Muul ajal kuula. Hiili, jäta auto kaugele ja vaata kiikriga.“'],
  got:{book:'„Raamat on nüüd sinu telefonis. Puuriloomi sinna ei kirjutata.“',all:'„Kõik! Kuldne käpajälg on sinu. Isegi ilves käis poseerimas.“',step:pay=>'„Hea nina sul. Siin on €'+pay+'.“'}})
function build(){
  const y=floor(at.x,at.z),g=group(outside,at.x,y,at.z,facing),wood=0x8a5f36,dark=0x5c3f26,trim=0xf1e3c4
  // A timber hut on a slab that goes down into the slope: three walls, a counter and glass beside the open window, a roof with a paw on it.
  box(g,0x9b968d,0,-.44,.1,3.3,1.12,2.7);box(g,dark,0,.16,0,2.8,.1,2.1)
  box(g,wood,0,1.3,-1.0,2.8,2.3,.1);for(const d of [-1,1])box(g,wood,d*1.35,1.3,0,.1,2.3,2.0)
  for(let i=0;i<6;i++){box(g,dark,0,.45+i*.38,-1.06,2.82,.03,.02);for(const d of [-1,1])box(g,dark,d*1.41,.45+i*.38,0,.02,.03,2.0)}
  box(g,wood,0,.62,1.0,2.8,.94,.1);box(g,trim,0,1.12,1.08,2.9,.07,.46);box(g,wood,0,2.36,1.0,2.8,.22,.1)
  for(const d of [-1,1]){box(g,trim,d*1.32,1.7,1.0,.14,1.14,.12);box(g,0xbfdcec,d*.98,1.7,1.0,.54,1.1,.03);box(g,trim,d*.69,1.7,1.0,.06,1.14,.1)}
  box(g,0x3f6b4a,0,2.56,.08,3.4,.14,2.8);box(g,0x34593d,0,2.68,.0,2.9,.12,2.2);const eave=box(g,0x3f6b4a,0,2.42,1.52,3.3,.05,.6);eave.rotation.x=.28
  // The paw over the roof, big enough to be seen from the stop.
  cyl(g,dark,0,2.9,.3,.10,.5,.10);const paw=group(g,0,3.5,.3);const pad=orb(paw,0xe8b04a,0,-.10,0,.72,.60,.22);pad.position.z=0
  for(const [x,h] of [[-.40,.22],[-.15,.44],[.15,.44],[.40,.22]])orb(paw,0xe8b04a,x,h,0,.22,.30,.18)
  // Goods: the books, cards, a jar of badges, and the rule of the house on the wall.
  for(let i=0;i<5;i++)box(g,[0x9a6a34,0x3f6b4a,0xb0413a,0x3b5fc0,0x9a6a34][i],-.95,1.18+i*.045,1.12,.30,.04,.22).rotation.y=i*.2
  for(let i=0;i<4;i++)box(g,[0xe8d9b0,0xb8d0a8,0xd9b0a0,0xa8c0d9][i],.62+i*.15,1.27,1.16,.11,.2,.02).rotation.x=-.3
  sign(g,S.seller.name.toUpperCase(),0,2.36,1.07,2.5,.26,'#3f6b4a','#fff1cf');sign(g,'LOOMARAAMAT · VIHJED · AUHINNAD',0,.66,1.06,2.5,.26,'#fff1cf','#4a331f')
  batch(g)
  if(A.loaded()){const s=A.beast(g,'siil');s.position.set(-.55,1.16,1.14);s.rotation.y=Math.PI+.7}
  const m=stand(group(g,0,.60,-.05,Math.PI),true),f=figure(m,3,{model:0,hair:2,hairColor:4,skin:0,gear:0,bag:3,tall:1,mass:3});m.j=f.userData.joints;m.j.body??=f;man=m
  setExtras('nature-kiosk',[slab(at.x,at.z,2.9,2.3,y+2.7,facing)]);return g
}
const take=()=>{table.close();open=false;setExtras('nature-kiosk',[]);dispose(hut);hut=man=null}
onPrompt(78.26,()=>near()?ask('E','Räägi · Mägra-Mihkel',table.talk):false)
let check=9
onFrame(493.84,dt=>{
  if((check+=dt)>=1){
    check=0;const d=p.room==='city'&&!w.game?distance(at):1e9
    if(!hut&&d<190&&town.current(at.x,at.z)?.built){if(A.loaded())hut=build();else A.load()}else if(hut&&d>240)take()
    else if(hut){const y=floor(at.x,at.z);if(Math.abs(y-hut.position.y)>.03)take()}
    // The book is asked for when one comes to the window, so that the first talk knows it.
    if(open!==(!!hut&&d<9)){open=!open;if(open)table.open();else table.close()}
    if(!hut&&d>600)return seldom
  }
  if(man&&distance(at)<30){
    poseNpc(man.j,0,0,G.elapsed);const c=Math.cos(facing),s=Math.sin(facing),dx=p.x-at.x,dz=p.z-at.z,u=dx*c-dz*s,v=dx*s+dz*c,turn=(v>.8?headingOf(u,v):Math.PI)-man.rotation.y;man.rotation.y+=(turn-Math.round(turn/Math.PI/2)*Math.PI*2)*Math.min(1,dt*4)
  }
})
testApi({natureKiosk:{at,front:S.seller,facing,talk:table.talk,get hut(){return hut}}})
