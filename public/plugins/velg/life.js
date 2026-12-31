// B2232: what goes on in the car workshop (index.js is the room). One sees one's own; whoever has none, or has asked for another at the board by the
// door, sees that one ({remont:{front}}). The cars, the lifts, the parts, the equipment, the customers and the staff follow from the server's
// state (repair.js), so everybody in the room sees the same. E at a customer: take the car or not. E at a car on a lift: listen, look at a place,
// up or down with it, say what is wrong; then the price is agreed in the app; then mend it (hand.js), start it once more, give the keys.
import {fit} from '../../goal-rules.js'
import {box,cyl,orb,group,batch,dispose,vehicle} from '../../art.js'
import {stepNpc} from '../../npc-motion.js'
import {headingOf,headingTo} from '../../facing.js'
import {place} from '../../furniture-model.js'
import * as rules from '../../repair-rules.js'
import {places,faults,fine,customers,sounds,shades,surprises,chanceLooks,said,again,thanks,inBoot} from '../../repair-lines.js'
import {crowd,talks,swing,near as step} from '../../venue-people.js'
import {play} from '../../repair-sounds.js'
import {offer} from '../../laid-out.js'
import {wardrobe} from '../../crowd.js'
import {firm,live,send,show,load,nameOf,carName} from '../../repair.js'
import {releaseMouse} from '../../input.js'
import {toast} from '../../hud.js'
import * as sound from '../../sound.js'
import {G,ui,net,testApi} from '../../game.js'
import {fill,manifest} from './index.js'
import {posts,arms,tyreAt,orange,dark,steel,wood} from './room.js'
import {hall,lifts,LIFT,queueAt,staffAt,workAt,placeAt,isUp,bayBy} from './room-rules.js'
import * as Hand from './hand.js'

const {R,MINE,todo,isOpen,freeBay,baysOf,free,room}=rules
let w=null,b=null,next=0,asked=0,line='',things=null,thingsKey='',blocks=[],odd='',hand=null,starting=false,queue=[],up={}
const cars=new Map(),folk=crowd({x:0,z:30}),{want,seen}=folk
const talk_=talks(firm,folk,{rules,goods:{},said,surprises,food:'velg',words:{shut:'Töökoda on kinni',none:'Siin ei müüda midagi',list:'Töökojad',ask:'Kelle töökoda see on?',own:'Tahan oma töökoda'}})
const {own,others}=talk_,has=k=>b?.kit?.includes(k)||false

function look(){
  b=firm.front||live();const now=net.now(),ms=performance.now()
  if(firm.front&&ms>asked){asked=ms+9000;load(true)} // another's workshop: what changes there is seen too
  odd=b&&(firm.front?b.chance&&b.chance.until>now&&b.chance.id:own()&&rules.todo(b,now).k==='trouble'&&b.chance.id)||''
  furnish();park();people(now)
  line=!b?'Osta see töökoda endale, omanikku ei ole':own()?fit('Juhi oma töökoda · ',todo(b,now).text):isOpen(b,now)&&!b.rest?fit('Too siia oma auto · ',b.name):fit('Tule hiljem tagasi, praegu kinni · ',b.name)
}
// The lifts there are, the parts on the shelf and what the owner has bought.
function furnish(){
  const kit=b?.kit||[],more=b?.more||0,parts=b?typeof b.shelf==='number'?b.shelf:rules.onShelf(b):0,k=[more,parts,kit.join()].join('|');if(k===thingsKey)return
  thingsKey=k;if(things)dispose(things);const g=things=group(w.root)
  for(let i=w.solids.length-1;i>=0;i--)if(blocks.includes(w.solids[i]))w.solids.splice(i,1)
  const from=w.solids.length,n=R.bays+more
  for(let i=0;i<lifts.length;i++){
    const q=lifts[i];if(i<n){posts(g,q);for(const d of [-1,1])w.wall(q.x+d*1.62,q.z,.3,.4,3.9,null);continue}
    // The broken one: a post on its side under a sheet, boxes, a cone.
    box(g,orange,q.x+.3,.18,q.z,.3,.3,3.6).rotation.y=.3;const s=box(g,0x4a6a55,q.x+.2,.45,q.z-.3,2.2,.5,2);s.rotation.y=.24;for(let j=0;j<4;j++)box(g,j%2?0xa87a48:0xb98a55,q.x-1+j*.5,.25+(j>2?.5:0),q.z+1.6+(j%2)*.2,.5,.48,.46).rotation.y=j*.4;for(let j=0;j<4;j++)cyl(g,j%2?0xffffff:orange,q.x+1.4,.08+j*.15,q.z+2,.34-j*.08,.15,.34-j*.08);w.wall(q.x,q.z+.2,3,4,1,null)
  }
  const shelf=(q,n)=>{const s=group(g,q.x,0,q.z,-Math.PI/2);w.wall(q.x,q.z,.7,q.w,1.9,null);for(const u of [-1,1])box(s,dark,u*(q.w/2-.04),1,0,.07,2,.55);for(let r=0;r<3;r++)box(s,steel,0,.35+r*.68,0,q.w,.05,.6)
    for(let i=0;i<n;i++){const u=-q.w/2+.4+(i%5)*(q.w-.8)/4,y=.38+(2-Math.floor(i/5)%3)*.68;if(i%3===1)tyreAt(s,u,y+.13,0,true,.44);else{box(s,i%2?0xb98a55:0xa87a48,u,y+.19,0,.42,.36,.4);box(s,[0xd9583f,0x3f8fc9,0xf2c14e][i%3],u,y+.2,.205,.24,.1,.01)}}}
  shelf(hall.shelf,Math.min(parts,5));if(kit.includes('riiul'))shelf(hall.big,Math.max(0,parts-5))
  if(kit.includes('tester')){const t=group(g,-9.45,.98,-.7,Math.PI/2);box(t,0x1c2029,0,.24,0,.62,.42,.16);box(t,0x5fd08a,0,.27,.085,.48,.26,.01);for(let i=0;i<5;i++)box(t,0x1c2029,-.18+i*.09,.2+((i*3)%4)*.05,.092,.03,.02,.01);for(const d of [-1,1])cyl(t,orange,.5+d*.12,.12,.05,.13,.06,.13).rotation.z=Math.PI/2;box(t,dark,.5,.27,.05,.26,.03,.04)}
  if(kit.includes('tolv')){const t=group(g,3.05,0,-6.2);cyl(t,0xd9583f,0,.55,0,.56,1.3,.56).rotation.z=Math.PI/2;box(t,dark,0,.95,0,.5,.3,.36);for(const d of [-1,1])cyl(t,dark,d*.45,.14,.2,.28,.08,.28).rotation.x=Math.PI/2;cyl(t,steel,.35,1,.1,.14,.05,.14);w.wall(3.05,-6.2,1.4,.7,1.1,null);for(const q of lifts.slice(0,n)){box(g,0xd9583f,q.x+1.45,2.4,q.z+.25,.06,1.9,.06);box(g,dark,q.x+1.45,1.4,q.z+.3,.1,.24,.2)}}
  if(kit.includes('corner')){const c=hall.corner;place(g,'sofa',{x:c.x,z:c.z+.25,a:Math.PI,colours:{leg:dark,frame:0x4a3a30,seam:0x3a2c24,soft:0x6b5142,pillow:0xf2c14e}});cyl(g,wood,c.x+1.35,.24,c.z+.1,.46,.48,.46);place(g,'coffee',{x:c.x+1.35,y:.48,z:c.z+.1,a:Math.PI});place(g,'potted',{x:c.x-1.2,z:c.z+.3});w.wall(c.x,c.z+.3,1.9,.85,.8,null)}
  blocks=w.solids.slice(from);batch(g)
}

// ---- The cars on the lifts. A car that has come stands there when the gate has rumbled; it goes up and down smoothly.
const upNow=c=>up[c.i]??isUp(c)
function park(){
  const l=b?.cars||[];for(const [i,q] of cars)if(!l.some(c=>c.i===i&&c.bay===q.bay)){drop(q);cars.delete(i);delete up[i]}
  for(const c of l){
    if(c.bay<0)continue
    let q=cars.get(c.i)
    if(!q){
      const at=lifts[c.bay],g=group(w.root,at.x,0,at.z),o=vehicle(g,c.t,c.col);o.rotation.y=Math.PI;q={bay:c.bay,g,o,arms:arms(w.root,at),h:upNow(c)?LIFT:0,solid:null,c};cars.set(c.i,q);if(w.ready)sound.thud(3)
    }
    q.c=c
  }
}
let rise=0 // how far a lift goes in this picture
function drop(q){dispose(q.g);dispose(q.arms);const i=w.solids.indexOf(q.solid);if(i>=0)w.solids.splice(i,1)}
const move=q=>{
  const to=upNow(q.c)?LIFT:0;if(q.h!==to){const d=rise;q.h=Math.abs(to-q.h)<=d?to:q.h+Math.sign(to-q.h)*d}
  q.g.position.y=q.arms.position.y=q.h
  // On the floor nobody walks through it; up in the air one stands under it.
  const down=q.h<1.2;if(down&&!q.solid){const n=w.solids.length;w.wall(lifts[q.bay].x,lifts[q.bay].z,1.85,4.3,1.45,null);q.solid=w.solids[n]}else if(!down&&q.solid){const i=w.solids.indexOf(q.solid);if(i>=0)w.solids.splice(i,1);q.solid=null}
  if(q.c.step==='done')q.o.position.y=.006*Math.sin(G.elapsed*38)*(q.hum>performance.now()?1:0)
}
function lift(dt){rise=dt*.9;cars.forEach(move)}

// ---- Who is there: the customers whose car waits for a word, the staff at their cars, whoever has turned up.
function people(now){
  want.clear();queue=[];if(!b)return folk.prune()
  folk.firm(b,own(),firm,now,{staffAt,guestAt:hall.guest,looks:chanceLooks})
  for(const q of b.people){const k='s'+q.n,s=want.get(k),c=b.cars.find(c=>c.by===q.n);if(c&&!s)continue;if(s){s.car=c?.i;if(c){s.at=workAt(c.bay,upNow(c));s.up=upNow(c)}}}
  for(const c of b.cars)if(c.step==='gate'||c.step==='bay'&&!(c.by>0)||c.step==='done')queue.push(c)
  queue.sort((x,y)=>x.i-y.i).slice(0,5).forEach((c,i)=>{const l=customers[c.who].look;want.set('k'+c.i,{n:c.i,how:'customer',car:c.i,at:queueAt(i),name:customers[c.who].name,profile:{...wardrobe(c.i),...l},colour:null})})
  if(!own()&&odd)want.set('c'+odd,{n:0,how:'guest',at:hall.guest,name:surprises[odd].who,profile:chanceLooks[odd],colour:null})
  folk.prune()
  for(const c of seen){const q=want.get(c.k);if(q){c.car=q.car;c.up=q.up}}
}
function dress(c){if(c.how==='staff'){const g=group(c.o.userData.joints.forearms[1],0,-.42,-.03);box(g,steel,0,0,-.12,.04,.03,.3);cyl(g,steel,0,0,-.28,.11,.03,.11);batch(g)}}
function act(t,dt){
  for(let i=0;i<seen.length;i++){
    const c=seen[i],o=c.o,pos=o.position,ox=w.p.x-pos.x,oz=w.p.z-pos.z,close=ox*ox+oz*oz<4.84,d=step(pos,c.at.x,c.at.z,1.8*dt),still=d<.06
    swing(o,still?close&&!(c.how==='staff'&&c.car)?headingTo(pos,w.p):c.at.a:headingOf(c.at.x-pos.x,c.at.z-pos.z),dt*7)
    if(!stepNpc(o,G.elapsed))continue
    o.userData.eyes?.blink(G.elapsed);if(!still)continue
    const j=o.userData.joints,k=Math.sin(t*6+i*2)*.14
    if(c.how==='staff'&&c.car){const h=c.up?2.35:.95;j.arms[0].rotation.set(h+k,0,.2);j.forearms[0].rotation.set(c.up?.3:.6,0,0);j.arms[1].rotation.set(h-k,0,-.2);j.forearms[1].rotation.set(c.up?.35:.7-k,0,0);j.body.rotation.x=c.up?.06:-.2}
    else if(c.how==='customer'&&!close&&Math.sin(t*.6+c.n)>.55){j.arms[1].rotation.set(1.1+.25*Math.sin(t*3),0,-.2);j.forearms[1].rotation.set(.8,0,0)}
  }
}

// ---- E at a car.
const near=(o,r)=>Math.hypot(w.p.x-o.x,w.p.z-o.z)<r
const heard=c=>{const k=c.step==='done'?c.heard==='sama'?c.sound:c.heard==='vaikus'?'vaikus':'':c.sound;const q=cars.get(c.i);if(q)q.hum=performance.now()+2600;play(k,c.ev)}
const seenAt=(c,k)=>{const v=c.looked[k];return !v?'':v==='saladus'?inBoot:v==='korras'?fine[k]:v.endsWith('!')?faults[v.slice(0,-1)].clue:faults[v.slice(0,-1)].worn}
const toLook=(c,k)=>send('check',{car:c.i,place:k})
function conclude(c){
  releaseMouse();ui.choose(carName(c),'Mis viga autol on? Klient kuulab ja noogutab igaks juhuks juba ette.',[...c.may.map(k=>[nameOf(k),()=>send('think',{car:c.i,fault:k},()=>show('now'))]),['Vaatan veel',()=>{}]],{here:true})
}
let examining=false // the car's own card says who waits for what: the line of the room steps aside for it
function examine(c){
  examining=true
  const u=upNow(c),q=cars.get(c.i),settled=q&&Math.abs(q.h-(u?LIFT:0))<.05,last=Object.keys(c.looked).at(-1),n=Object.keys(c.looked).length,left=rules.looksOf(b)-n
  const list=()=>[...!settled?[]:Object.keys(places).filter(k=>places[k].up===u).map(k=>({id:k,name:places[k].name,line:seenAt(c,k)||(left>0?'vaata':'klient vaatab juba kella'),at:placeAt(c.bay,k,u),run:()=>toLook(c,k)})),
    {id:'heli',name:'Käivita ja kuula',line:sounds[c.sound]||'',at:{x:lifts[c.bay].x+1,y:1.3,z:lifts[c.bay].z+2.35},run:()=>heard(c)},
    {id:'tost',name:u?'Lase alla':'Tõsta üles',line:u?'':'siis näeb põhja alla',at:{x:lifts[c.bay].x-1.62,y:1.5,z:lifts[c.bay].z+.3},run:()=>{up[c.i]=!u;sound.beep(true)}},
    ...n?[{id:'otsus',name:'Ütle, mis viga on',line:'vaadatud '+n,at:{x:lifts[c.bay].x,y:.7,z:lifts[c.bay].z+2.45},run:()=>conclude(c)}]:[]]
  offer('velg'+c.i,w.prompt,list,{title:customers[c.who].name+': '+(sounds[c.sound]||''),text:last?seenAt(c,last):carName(c)+' · vaadata saab '+left+' kohta',at:placeAt(c.bay,'kapott',false)})
}
const standing=bay=>{const l=b.cars;for(let i=0;i<l.length;i++)if(l[i].bay===bay)return l[i];return null}
function atCar(c){
  if(!own())return
  if(c.by>0)return w.prompt('E',c.step==='bay'?'Töötaja uurib seda autot':'Töötaja parandab seda autot',()=>{})
  if(c.step==='bay')return c.guess?w.prompt('E',free(c)?'Tee uuesti · '+nameOf(c.guess):'Paku hind · '+nameOf(c.guess),()=>{load(true);show('now')}):examine(c)
  if(c.step==='part')return w.prompt('E','Osa on alles teel · '+rules.hoursTo(c.until,net.now()),()=>show('now'))
  if(c.step==='work')return mend(c)
  if(c.step==='done')return !c.heard?w.prompt('E','Käivita ja kuula',()=>send('hear',{car:c.i},()=>{const n=live()?.cars.find(q=>q.i===c.i);if(!n)return;heard(n);toast(n.heard==='vaikus'?'Mootor käib ilusasti. Hääl on kadunud':'Sama hääl! See oli vale viga')})):
    c.heard==='sama'?w.prompt('E','Hääl on alles',()=>{releaseMouse();ui.choose(carName(c),'Hääl on täpselt sama. Klient veel ei tea.',[['Teen uuesti, kuni saab korda',()=>send('again',{car:c.i})],['Annan võtmed ja loodan parimat',()=>send('keys',{car:c.i})],['Mõtlen veel',()=>{}]],{here:true})}):
      w.prompt('E','Anna võtmed · '+customers[c.who].name,()=>{const o=seen.find(q=>q.how==='customer'&&q.car===c.i)?.o,g=customers[c.who].look.model?'w':'m';send('keys',{car:c.i},()=>{sound.ping();if(o&&w){releaseMouse();folk.hold=performance.now()+6000;ui.choose(customers[c.who].name,thanks[g],[['Head sõitu!',()=>{folk.hold=0;next=0}]],{who:o})}})})
}
// One's own hands (hand.js). The part lies by the car and goes to its place; every move that goes well makes a spark.
function mend(c){
  const t=performance.now()
  if(hand&&hand.i!==c.i)letGo()
  if(!hand){if(starting)return;return w.prompt('E','Paranda ise · '+nameOf(c.guess),()=>{starting=true;send('begin',{car:c.i},()=>{starting=false;if(!w)return;hand={i:c.i,h:Hand.begin(performance.now()),g:null,sent:false};stage(c)},()=>{starting=false})})}
  if(hand.sent)return
  if(Hand.over(hand.h,t)){hand.sent=true;const i=c.i;return send('hand',{car:i,q:Math.round(Hand.quality(hand.h)*100)/100},()=>letGo(),()=>letGo())}
  w.prompt('E',Hand.label(hand.h,t,has('tolv')),()=>{const how=Hand.press(hand.h,performance.now(),has('tolv'));if(how==='hit'){hand.spark=performance.now()+350;has('tolv')?sound.tick(true):sound.clang(3)}else if(how)sound.blip()})
}
function stage(c){
  const u=upNow(c),q=placeAt(c.bay,faults[c.guess]?.at||'kapott',u),g=hand.g=group(w.root,q.x,q.y,q.z);hand.part=group(g);if(c.guess==='klots'||c.guess==='laager'){cyl(hand.part,steel,0,0,.1,.3,.08,.3).rotation.x=Math.PI/2;cyl(hand.part,dark,0,0,.15,.12,.1,.12).rotation.x=Math.PI/2}else{box(hand.part,steel,0,0,.1,.34,.16,.2);box(hand.part,orange,0,.03,.21,.2,.06,.02)}
  hand.bolts=group(g);for(const d of [-1,1])for(const e of [-1,1])cyl(hand.bolts,0xc9d0d6,d*.24,e*.14,.12,.05,.05,.05).rotation.x=Math.PI/2
  hand.flash=group(g,0,0,.25);for(let i=0;i<5;i++)orb(hand.flash,0xffe08a,Math.cos(i*1.26)*.2,Math.sin(i*1.26)*.2,0,.06,.06,.06);hand.flash.visible=false
}
function letGo(){if(!hand)return;if(hand.g)dispose(hand.g);const {i,sent}=hand;hand=null;if(!sent&&firm.view?.cars.some(c=>c.i===i&&c.by===MINE))send('drop',{car:i})}
function handy(){
  if(!hand)return
  const c=b?.cars.find(c=>c.i===hand.i),q=c&&lifts[c.bay];if(!c||c.step!=='work'||Math.hypot(w.p.x-q.x,w.p.z-q.z)>5)return letGo()
  if(!hand.g)return
  const n=hand.h.n,ms=performance.now(),out=n<3?1:0;hand.part.position.y+=((n<2?0:n<3?-.45:0)-hand.part.position.y)*.12;hand.bolts.position.z+=((out?.05+.12*Math.min(2,n):Math.max(0,.1-(n-3)*.05))-hand.bolts.position.z)*.15;hand.bolts.rotation.z=n<2||n>2?Math.sin(ms/90)*.04:0
  hand.flash.visible=ms<(hand.spark||0);if(hand.flash.visible)hand.flash.scale.setScalar(1.6-(hand.spark-ms)/350)
}

// ---- E at people, the desk and the board.
function atCustomer(c){
  const q=b?.cars.find(q=>q.i===c.car);if(!q)return
  const who=customers[q.who],how={who:c.o},g=who.look.model?'w':'m';releaseMouse()
  if(!own()||q.step!=='gate')return ui.choose(c.name,q.claim?again[g]:who.line,[[q.step==='gate'?'Omanik tuleb kohe':q.step==='done'?'Kohe saad võtmed':'Kohe vaatame',()=>{}]],how)
  const text=(q.claim?again[g]:who.line)+(q.shady?' ('+shades[q.shady].text+')':'')
  ui.choose(c.name,text,[[freeBay(b)<0?'Tõstukid on kinni, oota natuke':'Võtan auto tõstukile',()=>{if(freeBay(b)>=0)send('lift',{car:q.i},()=>{const n=live()?.cars.find(z=>z.i===q.i);if(n&&w){next=0;heard(n)}})}],q.claim?['Annan raha tagasi',()=>send('refund',{car:q.i})]:['Seda autot ma ei võta',()=>send('away',{car:q.i})],...q.shady?[['Ei võta ja teatan politseile',()=>send('away',{car:q.i,how:'politsei'})]]:[],['Mõtlen veel',()=>{}]],how)
}
function talk(c){
  if(c.how==='customer')return atCustomer(c)
  if(c.how==='guest'){if(own())return talk_.guest(c,b);releaseMouse();return ui.choose(c.name,surprises[odd]?.line||'Juba korras.',[['Omanik tegeleb sellega',()=>{}]],{who:c.o})}
  const q=b.cars.find(q=>q.by===c.n);talk_.staff(c,b,!isOpen(b,net.now())&&!q?'shut':q?q.step==='bay'?'look':'work':'idle')
}
let beside=null;const talkOn=()=>beside&&talk(beside)
function prompts(){
  const p=w.p,mine=own();if(ui.modal)return
  let best=null,d=9;for(let i=0;i<seen.length;i++){const c=seen[i],q=c.o.position,x=p.x-q.x,z=p.z-q.z,r=c.how==='staff'?1.2:1.7,n=(x*x+z*z)/(r*r);if(n<1&&n<d){d=n;best=c}}
  beside=best
  const bay=b?bayBy(p.x,p.z,baysOf(b)):-1,car=bay>=0&&p.z<.6?standing(bay):null
  if(car&&mine&&!(best?.how==='guest'))return atCar(car)
  if(best&&!(best.how==='guest'&&folk.hold>performance.now()))return w.prompt('E','Räägi · '+best.name,talkOn)
  if(firm.shops.length>(firm.view?1:0)&&near(hall.list,1.3))return w.prompt('E',firm.view?'Vaata teisi töökodasid':'Kelle töökoda see on?',others)
  const desk=Math.abs(p.x-hall.desk.x)<3&&Math.abs(p.z-hall.desk.z)<1.7;if(!desk)return
  return w.prompt('E',!b?'Osta töökoda':mine?'Juhi töökoda':'Tahad ka oma töökoda?',()=>{load(true);show('now')})
}

function enter(world){
  w=world;load(true);things=null;thingsKey='';blocks=[];next=asked=0;up={};starting=false;cars.clear()
  const l=group(w.root,hall.list.x,0,hall.list.z);box(l,wood,0,.62,0,.72,1.2,.06).rotation.x=-.12;box(l,dark,0,.68,-.05,.6,.92,.04).rotation.x=-.12;for(let i=0;i<4;i++)box(l,[orange,0xf0e6d2,orange,0xf0e6d2][i],-.04,.98-i*.17,-.1+i*.02,.4-(i%2)*.1,.05,.02);batch(l);w.wall(hall.list.x,hall.list.z,.7,.3,1.2,null)
  look();w.ready=true;firm.changed.push(fresh)
}
const fresh=()=>{next=0}
function tick(dt){
  const ms=performance.now();if(ms>next){next=ms+500;look()}
  folk.build(w.root,0,dress);lift(dt);act(net.now()/1000,dt);handy();examining=false;prompts();return examining?'':line
}
function exit(){
  const i=firm.changed.indexOf(fresh);if(i>=0)firm.changed.splice(i,1)
  letGo();folk.clear();cars.clear();if(firm.front&&firm.view)load(true,null)
  w.ready=false;w=b=things=null;odd=''
}
fill({enter,tick,exit})
testApi({velg:{get cast(){return seen.map(c=>({k:c.k,how:c.how,name:c.name,car:c.car,x:c.o.position.x,z:c.o.position.z}))},get cars(){return [...cars.values()].map(q=>({i:q.c.i,bay:q.bay,h:q.h,step:q.c.step}))},get b(){return b},get odd(){return odd},get hand(){return hand&&{n:hand.h.n,q:Hand.quality(hand.h),label:Hand.label(hand.h,performance.now(),has('tolv'))}},up:(i,v)=>{up[i]=v},room,hall}})
