// B2135 part 3: Laksu- ja Molliameti maja on Liivalaia (amet-rules.js). Walk in at the door on the street: a bright hall with a
// ticket machine, a board of the numbers called, four counters behind glass with a big, very polite official at each, rows of
// chairs and posters. E at the machine takes a number; it is called after a little while to one of the counters; E there opens
// e-Laks (tax-state.js: elaks.js fills it in, a plugin must load in node without the page). The queue is this player's own.
import {way} from '../../room-door.js'
import {box,cyl,group,sign,batch,pedestrian} from '../../art.js'
import {aside} from '../../city.js'
import {spot,along} from '../../venues.js'
import {amet,hall,machine,board,counters,chairs,queue,ticket,officials,words} from '../../amet-rules.js'
import {amet as desk} from '../../tax-state.js'

export const manifest={name:amet.name,at:along(amet.door.x,amet.door.z),icon:'€',color:0x7fb8ff,peaceful:true}
const navy=0x1c2a4a,wallC=0xf1efe8,floorC=0xd9d4c7,gold=0xffca28
let w=null,mine=null,callAt=0,calledTo=0,shown=null,people=[],said=null,saidUntil=0,count=Math.floor(Math.random()*400)
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  sign(g,'LAKSU- JA MOLLIAMET',0,3.1,0,3.4,.5,'#1c2a4a','#ffca28')
  sign(g,'Liivalaia 33 · väga viisakas teenindus',0,2.5,0,3.2,.3,'#ffffff','#1c2a4a')
}
function official(i,c){
  const g=group(w.root,c.official.x,0,c.official.z,c.official.a)
  const o=pedestrian(g,0,{model:i%2,hair:i%3,hairColor:i%4,skin:i%3,gear:0,coat:navy,fit:[10,0,0,0,1,2],bag:0,jewel:0},true)
  o.scale.multiplyScalar(1.18)
  return {g,o,c,who:officials[i]}
}
function bubble(text,i,ms=6000){
  if(said)said.parent?.remove(said)
  const c=counters[i]
  said=sign(w.root,text,c.x,2.95,c.z-.4,Math.min(5.4,.12*text.length+.7),.34,'#ffffff','#1c2a4a',true)
  saidUntil=performance.now()+ms
}
function drawBoard(){
  const key=calledTo?ticket(mine)+':'+calledTo:''
  if(key===shown)return
  shown=key
  if(drawBoard.s)drawBoard.s.parent?.remove(drawBoard.s)
  drawBoard.s=sign(w.root,calledTo?words.called(ticket(mine),calledTo):'Palun võtke järjekorranumber',board.x,board.y,board.z+.1,5.6,.5,'#0b1220','#72f6ad')
}
export function enter(world){
  w=world;mine=null;callAt=0;calledTo=0;shown=null;people=[];said=null
  const {X,Z,H}=hall,g=group(w.root)
  box(g,floorC,0,-.08,0,X*2,.16,Z*2)
  for(let i=-4;i<=4;i++)box(g,0xc9c3b3,i*2.2,.002,0,.03,.004,Z*2) // the floor's tile lines
  box(g,0xffffff,0,H,0,X*2,.1,Z*2)
  w.wall(0,-Z,X*2,.3,H,wallC);w.wall(-X,0,.3,Z*2,H,wallC);w.wall(X,0,.3,Z*2,H,wallC)
  w.wall(0,Z,X*2,.3,H,wallC) // the door (way, below) stands on it
  box(g,navy,0,1.1,-Z+.17,X*2-.4,.25,.02) // the house band
  // Lights over the hall.
  for(let i=-2;i<=2;i++)for(const z of [-3,1.5])box(g,0xfffbe8,i*3.6,H-.06,z,2.2,.04,.4)
  // The counters: a desk, glass above it with a number, the official behind.
  for(const [i,c] of counters.entries()){
    box(g,0xe7e2d6,c.x,.55,c.z,3,1.1,.8);box(g,navy,c.x,1.12,c.z,3.1,.06,.9)
    for(const d of [-1,1])box(g,navy,c.x+d*1.45,1.75,c.z,.06,1.2,.06);box(g,navy,c.x,2.35,c.z,3,.06,.06) // the counter's frame, open over the desk
    sign(g,'LETT '+c.n,c.x,2.55,c.z+.15,1.4,.36,'#1c2a4a','#ffffff')
    people.push(official(i,c))
  }
  // The machine, the chairs, the posters, a plant.
  box(g,navy,machine.x,.7,machine.z,.6,1.4,.45);box(g,gold,machine.x,1.2,machine.z+.24,.42,.2,.02)
  sign(g,'NUMBER',machine.x,1.65,machine.z+.25,.8,.24,'#1c2a4a','#ffca28')
  for(const c of chairs){box(g,0x3f5a8a,c.x,.45,c.z,.5,.08,.5);box(g,0x3f5a8a,c.x,.75,c.z+.23,.5,.55,.06);for(const d of [-1,1])box(g,0x8a8d91,c.x+d*.2,.22,c.z,.04,.44,.04)}
  for(const [i,text] of words.poster.entries())sign(g,text,-X+.18,2.2,-3+i*3,2.6,.42,'#ffca28','#1c2a4a').rotation.y=Math.PI/2
  cyl(g,0x8a5a3a,X-1,.3,Z-1,.3,.6,.3);cyl(g,0x3c8a4a,X-1,1.1,Z-1,.55,1.1,.55)
  batch(g)
  way(w,hall.exit.x,hall.exit.z,Math.PI,{label:'TÄNAVALE'})
  w.warp(hall.spawn.x,hall.spawn.z,hall.spawn.a)
  drawBoard()
}
function served(i){
  const c=counters[i]
  bubble(officials[i].hello,i)
  desk.open()
  mine=null;calledTo=0;drawBoard()
  return c
}
export function tick(){
  if(!w)return manifest.name
  const now=performance.now(),at=(s,r=s.r)=>w.distance(s)<=r
  if(said&&now>saidUntil){said.parent?.remove(said);said=null}
  if(mine&&!calledTo&&now>callAt){calledTo=counters[(mine*7)%counters.length].n;drawBoard();callAt=now+queue.keep*1000}
  if(mine&&calledTo&&now>callAt){mine=null;calledTo=0;drawBoard()}
  if(at(machine)&&!mine){w.prompt('E',words.take,()=>{mine=++count;const [a,b]=queue.wait;callAt=now+(a+Math.random()*(b-a))*1000;bubble(words.taken(ticket(mine)),0,4000)});return words.take}
  for(const [i,c] of counters.entries())if(at(c.front,c.r)){
    if(calledTo===c.n){w.prompt('E','Räägi ametnikuga · '+officials[i].name,()=>served(i));return words.served}
    // B2135 part 5: counter 4 also gives the officer's job (laks-job.js) and takes its receipts.
    if(c.n===4&&desk.carrying()){w.prompt('E','Anna kviitung · '+officials[i].name,()=>{if(desk.receipt())bubble('Aitäh, kolleeg! Väga viisakas töö.',i)});return 'Kviitung on sul: anna see ametnikule'}
    if(c.n===4){w.prompt('E','Hakka ametnikuks · võta võlglane',()=>{desk.job();bubble('Siin on võlglase aadress. Olge viisakas ja täpne!',i)});return 'Leti 4 ametnik annab tööd: võlglase otsimine ja laks'}
    w.prompt('E','Räägi ametnikuga',()=>bubble(words.wrong,i,4000))
  }
  if(mine)return calledTo?words.go(calledTo):words.wait(ticket(mine))
  return amet.name+' · E automaadi juures annab järjekorranumbri'
}
export function exit(){w=null;mine=null;calledTo=0;people=[];said=null;drawBoard.s=null}
