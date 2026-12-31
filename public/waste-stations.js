// B2323: the waste stations, where the real ones are: the yard and its attendant while one is near, a neighbour's trailer to sort for pay,
// and one's own load: a pile left in the woods goes thing by thing into one's car, and at a station from the car into the right container.
// What is where, the kinds and the pay: waste-station-rules.js; how it looks: waste-station-art.js. Away from it all nothing runs.
import {quits} from './pad-extras.js'
import {box,dispose} from './art.js'
import * as sound from './sound.js'
import {toast,mapMarks} from './hud.js'
import {releaseMouse} from './input.js'
import {earn} from './earn.js'
import {track} from './job-registry.js'
import {isDown} from './folk.js'
import {clearings} from './clearings.js'
import {setExtras,slab,toWorld} from './props-rules.js'
import {hands} from './breakables-rules.js'
import {isCar} from './crew-move-rules.js'
import {G,w,p,net,stats,town,outside,onSetup,onFrame,onKey,onPrompt,ask,testApi,distance,seldom,ui,floor,deed,down} from './game.js'
import {looks,person,drop as gone,live,say} from './vargamae-people.js'
import {dayMs} from './clock.js'
import * as R from './waste-station-rules.js'
import {stationModel,stationSolids,trailer as trailerModel,bed,bags,thing} from './waste-station-art.js'

// The ground of the yards and of the piles is theirs: no tree, no lamp post, no parked car.
for(const s of R.stations){
  const P=R.plan(s.size),n=Math.ceil(P.w/14),m=Math.ceil(P.d/12)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=R.at(s,-P.w/2+(i+.5)*P.w/n,-P.d/2+(j+.5)*P.d/m);clearings.push([q.x,q.z,Math.hypot(P.w/n,P.d/m)/2+.6])}
  const g=R.at(s,0,P.d/2+2),n1=s.drive?Math.ceil(Math.hypot(s.drive[0]-g.x,s.drive[1]-g.z)/4):0;clearings.push([g.x,g.z,6.5]);for(let i=1;i<=n1;i++)clearings.push([g.x+(s.drive[0]-g.x)*i/n1,g.z+(s.drive[1]-g.z)*i/n1,4.6])
  for(const q of s.piles)clearings.push([q.x,q.z,3])
}
// ---- The attendants: an orange vest, a cap; the same few people all over Estonia, by the station. All made up.
const vest=({head,body},cap)=>{box(body,0xff7a1a,0,1.2,0,.5,.56,.34);for(const y of [1.08,1.28])box(body,0xe9f07a,0,y,0,.51,.05,.35);box(head,cap,0,1.89,.01,.38,.13,.4);box(head,cap,0,1.84,-.25,.3,.03,.18);return {}}
looks.jaamAime={look:0,name:'Aime, jäätmejaam',at:{model:1,hair:2,hairColor:4,skin:0,gear:0,bag:3,jewel:0,tall:3,mass:8,fit:[4,2,2,2,2,10]},dress:q=>vest(q,0x2f5d86)}
looks.jaamKalju={look:2,name:'Kalju, jäätmejaam',at:{model:0,hair:0,hairColor:4,skin:0,gear:0,bag:3,tall:5,mass:12,fit:[4,2,2,2,2,10]},dress:q=>vest(q,0x20242a)}
const who=s=>R.hash(s.id)%2?'jaamAime':'jaamKalju',nameOf=s=>looks[who(s)].name.split(',')[0]
const lines={
  jaamAime:{ask:'„Tere! Kõik asjad oma kasti, ja siis oleme sõbrad. Mis toob?“',thanks:['„Ilus töö. Teist korda enam ei õpetagi.“','„Nii korralikku sorteerijat pole ammu olnud.“']},
  jaamKalju:{ask:'„No tere. Mina siin vaatan, et rehv klaasi ei läheks. Läheb ikka. Mis sul on?“',thanks:['„Võiksid mu naisele ka näidata, kuidas käib.“','„Kõik õiges kohas. Lähen joon selle peale kohvi.“']}
}
const how='„Naaber jättis haagise. Võta asi, vaata silti ja viska õigesse kasti. Eksid, siis ütlen. Kui oled oma autoga, tõsta tee äärest leitud kraam peale ja too siia, selle eest maksab vald rohkem.“'
const pick=a=>a[Math.floor(Math.random()*a.length)]

// ---- What goes on: the station near by, the thing in the hands, a shift with a trailer, what lies in whose car, what piles have lost.
let here=null,shift=null,held=null,scan=9,own={right:0,wrong:0,clean:0},pile=null,tips=false
const boots=new Map(),taken=new Map(),marks=[]
const day=()=>Math.floor(net.now()/dayMs)
const free=()=>p.room==='city'&&!w.game&&!down()&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!G.boat&&!G.heli&&!G.passenger
const inYard=(s=here?.s)=>{if(!s)return false;const P=R.plan(s.size);return Math.hypot(p.x-s.x,p.z-s.z)<Math.hypot(P.w,P.d)/2+4}
const boot=()=>{let best=null,d=R.reach.car;for(const v of G.rides){const l=Math.hypot(v.x-p.x,v.z-p.z);if(l<d&&isCar(v.type)){d=l;best=v}}return best}
const loadOf=v=>v&&boots.get(v.id)||[]
const behind=v=>(p.x-v.x)*Math.sin(v.a)+(p.z-v.z)*Math.cos(v.a)>.1 // by its back; by its doors one gets in
const carried=()=>[...boots.values()].reduce((n,l)=>n+l.length,0)

function raise(s){
  const P=R.plan(s.size),low=town.height(s.x,s.z),up=(u,v)=>{const c=toWorld(s.x,s.z,s.a,u,v);return town.height(c.x,c.z)-low}
  const g=stationModel(outside,s,up);g.name='Jäätmejaam '+s.name;g.position.set(s.x,low+.02,s.z);g.rotation.y=s.a
  here={s,g,tile:town.current?.(s.x,s.z),man:null};solid()
}
function solid(){
  if(!here)return setExtras('waste-station',[])
  const list=stationSolids(here.s,(x,z)=>town.height(x,z))
  if(shift){const q=shift.at;list.push(slab(q.x,q.z,2.7,1.7,town.height(q.x,q.z)+.9,q.a))}
  setExtras('waste-station',list)
}
function lower(){if(!here)return;endShift(false);if(here.man)gone(here.man);dispose(here.g);here=null;solid()}
function look(){
  const on=p.room==='city'&&!w.game,s=on?R.nearest(p,230):null
  if(here&&(!s||s!==here.s&&distance(here.s)>250))lower()
  // The ground was built anew: the yard is laid on it again, and whoever works there works on.
  const t=here&&town.current?.(here.s.x,here.s.z);if(t?.built&&t!==here.tile){const {s,man}=here;dispose(here.g);raise(s);here.man=man}
  if(!here&&s&&town.current?.(s.x,s.z)?.built)raise(s)
  if(here){
    const q=R.at(here.s,R.plan(here.s.size).guard.u,R.plan(here.s.size).guard.v),near=distance(q)<80
    if(near&&!here.man)here.man=person(who(here.s),q,{role:true,talk:false})
    if(!near&&here.man){gone(here.man);here.man=null}
    if(shift&&!inYard()&&distance(here.s)>70){toast('Haagis jäi pooleli');endShift(false)}
  }
  lookPiles(on)
}
// ---- The piles: the nearest one that still has something in it.
const pileKey=(s,i)=>s.id+':'+i+':'+Math.floor(day()/2)
const leftIn=(s,i)=>{const had=taken.get(pileKey(s,i))||0;return R.pileOf(s,i,day()).slice(had)}
function lookPiles(on){
  let best=null,d=170
  if(on)for(const s of R.stations)if(Math.abs(s.x-p.x)<2000&&Math.abs(s.z-p.z)<2000)for(let i=0;i<s.piles.length;i++){const q=s.piles[i],l=distance(q);if(l<d&&(leftIn(s,i).length||pile&&pile.s===s&&pile.i===i)){d=l;best={s,i,q}}}
  if(pile&&(!best||best.q!==pile.q)){dispose(pile.g);pile=null}
  if(best&&!pile&&town.current?.(best.q.x,best.q.z)?.built){pile={...best,g:null,n:-1};heap()}
  // On the map once an attendant has told of them.
  if(tips&&here){
    const want=here.s.piles.map((q,i)=>({q,i})).filter(o=>leftIn(here.s,o.i).length),key=here.s.id+want.map(o=>o.i).join()
    if(marks.key!==key){unmark();marks.key=key;for(const {q} of want){const m={x:q.x,z:q.z,color:0x6f7f3a,icon:'!',label:'Prügihunnik'};marks.push(m);mapMarks.push(m)}}
  }
}
function unmark(){for(const m of marks.splice(0)){const i=mapMarks.indexOf(m);if(i>=0)mapMarks.splice(i,1)}marks.key=''}
function heap(){
  if(pile.g)dispose(pile.g);const list=leftIn(pile.s,pile.i),q=pile.q;pile.n=list.length
  const g=bags(outside,pile.i);g.position.set(q.x,town.height(q.x,q.z),q.z);g.rotation.y=q.a;g.name='Prügihunnik';pile.g=g
  list.forEach((id,k)=>{const a=k*2.2+pile.i,r=.35+k%3*.4;thing(g,id,Math.sin(a)*r,0,Math.cos(a)*r,a)})
  if(!list.length)g.visible=false
}

// ---- In the hands. from: 'trailer', 'pile' or the id of a car.
function hold(id,from){
  held={id,from,g:thing(outside,id),t:0};sound.thud(.5);const t=R.thingOf[id]
  toast(t.name+(from==='pile'?' · pane autosse':' · kuhu see läheb?'))
}
const empty=()=>{if(held){dispose(held.g);held=null}}
// Back to where it came from.
function putBack(){
  const h=held;if(!h)return;empty();sound.thud(.5)
  if(h.from==='trailer')shift?.list.unshift(h.id)
  else if(h.from==='pile'){const k=h.key;taken.set(k,Math.max(0,(taken.get(k)||0)-1));if(pile)heap()}
  else boots.set(h.from,[h.id,...boots.get(h.from)||[]])
  if(h.from==='trailer')fill()
}
function takePile(){
  const list=leftIn(pile.s,pile.i),k=pileKey(pile.s,pile.i);if(!list.length||held)return
  taken.set(k,(taken.get(k)||0)+1);hold(list[0],'pile');held.key=k;heap()
}
function stow(v){
  const l=boots.get(v.id)||[];if(l.length>=R.bootMany)return toast('Auto on täis · vii koorem jäätmejaama')
  l.push(held.id);boots.set(v.id,l);empty();sound.thud(.9)
  if(pile&&!leftIn(pile.s,pile.i).length&&!pile.done){pile.done=true;own.clean++;sound.ping();toast('Koht on puhas · vii koorem jäätmejaama ('+l.length+')')}
  else toast('Autos '+l.length+'/'+R.bootMany)
}
function throwIn(k){
  const t=R.thingOf[held.id],h=held,man=here.man
  if(t.k!==k){
    if(!h.missed){h.missed=true;(h.from==='trailer'&&shift||own).wrong++}
    if(man)say(man,t.why,5);sound.thud(.3);return toast('Vale koht · '+t.why)
  }
  empty();k==='metall'||k==='rehv'?sound.clang(k==='metall'?4:1):k==='klaas'?sound.clang(2):sound.thud(1.4);sound.rustle(.4)
  const o=h.from==='trailer'?shift:own;if(!o)return;if(!h.missed)o.right++
  if(h.from==='trailer'){if(!shift.list.length)return finish();toast('Õige · haagises '+shift.list.length)}
  else if(!carried())cash()
  else toast('Õige · autos veel '+carried())
}
function paid(sum,words){if(sum>0){earn(stats,sum,'sorting');deed('good')}sound.ping();toast(words+(sum>0?' · +€'+sum:''))}
function cash(){
  const sum=R.payFor({...own,own:1});own={right:0,wrong:0,clean:0};if(here?.man)say(here.man,pick(lines[who(here.s)].thanks),5)
  paid(sum,'Koorem on sorteeritud')
}
// ---- A neighbour's trailer.
function begin(){
  if(shift||!here)return;const s=here.s,P=R.plan(s.size),q=R.at(s,P.trailer.u,P.trailer.v,P.trailer.a-Math.PI/2)
  shift={at:q,g:null,list:R.mixed((Math.random()*1e9)|0,R.trailerMany),right:0,wrong:0}
  shift.g=trailerModel(outside,q.x,town.height(q.x,q.z)+.05,q.z,q.a);shift.g.name='Naabri haagis';shift.in=[];fill();solid()
  toast('Haagis on värava juures · '+shift.list.length+' asja')
}
function fill(){if(!shift)return;for(const o of shift.in)dispose(o);shift.in=shift.list.map((id,i)=>{const [x,y,z]=bed(i);return thing(shift.g,id,x,y,z,i*1.7)})}
function endShift(){if(!shift)return;if(held?.from==='trailer')empty();dispose(shift.g);shift=null;solid()}
function finish(){const o=shift,sum=R.payFor(o);if(here.man)say(here.man,pick(lines[who(here.s)].thanks),5);endShift();paid(sum,o.wrong?o.right+'/'+R.trailerMany+' kohe õigesti':'Kõik kohe õigesti')}

function talk(){
  releaseMouse();const s=here.s,id=who(s),o={who:here.man?.g},n=s.piles.filter((_,i)=>leftIn(s,i).length).length
  if(shift)return ui.choose(nameOf(s),'„Haagises on veel '+shift.list.length+' asja. Need ise ei kõnni.“',[['Teen lõpuni',()=>{}],['Jätan pooleli',()=>endShift()]],o)
  const list=[['Sorteerin haagise',begin]]
  if(n)list.push(['Kus prügi vedeleb?',()=>{tips=true;marks.key='';lookPiles(true);toast(n===1?'Üks hunnik on kaardil':n+' hunnikut on kaardil')}])
  ui.choose(nameOf(s),lines[id].ask,[...list,['Kuidas see käib?',()=>setTimeout(()=>ui.choose(nameOf(s),how,[...list,['Teine kord',()=>{}]],o),50)],['Teine kord',()=>{}]],o)
}
quits(()=>held&&!w.game?R.thingOf[held.id].name:'')
onKey(50.56,e=>{if(e.code==='KeyX'&&held&&!w.game){putBack();return true}})
onPrompt(76.41,()=>{
  if(!here&&!pile||!free())return false
  if(held){
    if(here&&inYard()){const k=R.spotAt(here.s,p.x,p.z);if(k)return ask('E','Viska siia · '+R.kinds[k].name,()=>throwIn(k))}
    if(held.from==='trailer')return false
    const v=boot();return v?ask('E','Pane autosse · '+loadOf(v).length+'/'+R.bootMany,()=>stow(v)):false
  }
  if(here){
    const v=inYard()&&boot(),l=loadOf(v),d=here.man&&!isDown(here.man.g)?distance(here.man.g.position):99
    if(d<R.reach.talk&&!(l.length&&distance(v)-1<d))return ask('E','Räägi · '+nameOf(here.s),talk)
    if(shift?.list.length&&distance(shift.at)<R.reach.trailer)return ask('E','Võta · '+R.thingOf[shift.list[0]].name,()=>{const id=shift.list.shift();fill();hold(id,'trailer')})
    if(l.length&&behind(v))return ask('E','Võta autost · '+R.thingOf[l[0]].name,()=>{const id=l.shift();hold(id,v.id)})
  }
  if(pile&&pile.n>0&&distance(pile.q)<R.reach.pile)return ask('E','Võta · '+R.thingOf[leftIn(pile.s,pile.i)[0]].name,takePile)
  return false
})
onSetup(()=>{for(const s of R.stations)mapMarks.push({x:s.x,z:s.z,color:0x2f5d86,icon:'J',label:'Jäätmejaam · '+s.name})})

const plan={see:null,pose:'',talk:false,to:null,speed:1.3}
onFrame(343.72,dt=>{
  if((scan+=dt)>.5){scan=0;look()}
  const man=here?.man;if(man&&!isDown(man.g)){const d=distance(man.g.position);plan.see=d<18?p:null;plan.pose=d<5?'hips':'fold';plan.talk=d<4;live(man,dt,plan)}
  if(held){
    if(!free()){putBack();return}
    const q=hands(p,p.a),t=R.thingOf[held.id];held.g.position.set(q.x-Math.sin(p.a)*.12,q.y-(t.kg>15?.42:.28),q.z-Math.cos(p.a)*.12);held.g.rotation.y=p.a
  }
  if(!here&&!pile&&!held)return seldom
})
const status=()=>held?here&&inYard()?'Viska õigesse konteinerisse: '+R.thingOf[held.id].name:'Pane oma autosse: '+R.thingOf[held.id].name:shift?'Võta naabri haagiselt asi · veel '+shift.list.length:carried()&&here&&inYard()?'Võta auto tagant asi ja viska ära · veel '+carried():''
onFrame(302.93,()=>{if(!here&&!held)return seldom;if(!w.game&&!G.objective){const s=status();if(s)G.goal('sorting',s)}})
track('sorting',{
  at:()=>{const s=R.nearest(p);return s&&{...R.at(s,R.plan(s.size).guard.u,R.plan(s.size).guard.v),label:'Jäätmejaam · '+s.name}},
  step(){
    const s=here?.s||R.nearest(p),g=s&&R.at(s,R.plan(s.size).guard.u,R.plan(s.size).guard.v)
    if(shift)return held?{i:2,at:null,text:status()}:{i:1,at:{...shift.at,label:'Naabri haagis'},text:status()}
    return {i:0,at:g&&{...g,label:'Jäätmejaam · '+s.name}}
  },
  stop(){endShift()}
})
testApi({sorting:{R,look,talk,begin,throwIn,stow,takePile,putBack,boots,taken,get here(){return here},get shift(){return shift},get held(){return held},get pile(){return pile},get own(){return own},prompt:()=>G.action?.label}})
