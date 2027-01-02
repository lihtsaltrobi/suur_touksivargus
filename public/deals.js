// B2317: the bank's deals in the city: the owners of three small firms and the people one meets on the way (deal-rules.js people), their
// talk, the way on the map and the line on the screen. The server decides everything (server/deals.mjs); deal-page.js is the page in Pank.
import {board} from './boards.js'
import {about} from './goal-rules.js'
import {R,firms,ids,people,terms,sums,euro,whom,byCar,there,ending,small,remember,fits} from './deal-rules.js'
import {view,open,send,busy,changed,told} from './deal-state.js'
import {openDeals} from './bankapp.js'
import {group,box,cyl,figure,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {faceToward} from './facing.js'
import {lead} from './job-registry.js'
import {toast,mapMarks} from './hud.js'
import {releaseMouse} from './input.js'
import {purse} from './purse.js'
import * as sound from './sound.js'
import {G,onFrame,onPrompt,onUi,testApi,ask,p,w,ui,outside,distance,floor,down,seldom,afar} from './game.js'

const near=170,owners=ids.map(id=>firms[id].owner),firmBy=who=>ids.find(id=>firms[id].owner===who)
const set=new Map() // who -> their group
const free=()=>p.room==='city'&&!w.game&&!p.carry&&!down()&&!G.passenger
const met=new Set() // the buyers heard already in this deal, so that the way leads to the next one
// ---- The things beside them.
const wheel=(g,x,y,z,r)=>{cyl(g,0x6b7280,x,y,z,r,.09,r);cyl(g,0x2b2f36,x,y+.02,z,r*.35,.1,r*.35)}
const stands={
  bench(g){box(g,0x8b6a43,1.5,.45,.2,1.5,.9,.7);box(g,0xb0b6bf,1.3,.98,.2,.5,.16,.3);wheel(g,1.9,.95,.25,.2);box(g,0xc0392b,1.5,.2,-.35,.6,.4,.35)},
  junk(g){box(g,0x7a5b3a,1.5,.42,.1,1.8,.84,.8);for(const [i,x] of [[0,.95],[1,1.5],[2,2.05]])wheel(g,x,.89,.1,.2-.02*i);cyl(g,0x9a5b34,2.8,.4,.3,.35,.8,.35);box(g,0x4f7a8a,2.7,.3,-.6,.6,.6,.5)},
  crates(g){for(const [x,y,z] of [[1.4,.22,0],[2.1,.22,.1],[1.7,.66,.05],[1.5,.22,.8]])box(g,0xb8864a,x,y,z,.62,.42,.46);for(const x of [1.3,1.5,2,2.2])cyl(g,0x86b049,x,.5,.05,.1,.16,.1)},
  cart(g){box(g,0x7c4a2d,1.5,.55,.1,1.4,.8,.7);box(g,0xf2e3c6,1.5,1,.1,1.5,.08,.8);box(g,0xb9bec6,1.2,1.25,.1,.45,.42,.4);for(const x of [1.7,1.9,2.1])cyl(g,0xffffff,x,1.1,.1,.06,.12,.06);for(const s of [-.5,.5])cyl(g,0x2b2f36,1.5+s,.18,.48,.18,.08,.18).rotation.x=Math.PI/2},
  boxes(g){for(const [x,y,z,c] of [[1.4,.3,0,0xc79a5b],[2.1,.3,.1,0xb98a4b],[1.7,.9,.05,0xc79a5b]])box(g,c,x,y,z,.65,.58,.6)}
}
function build(who){
  const q=people[who],g=group(outside,q.x,floor(q.x,q.z),q.z,q.a),man=figure(group(g),q.look,q.kit);g.name=q.name;g.man=man
  if(q.stand)stands[q.stand](g)
  const f=firmBy(who);if(f)board(g,firms[f].name,1.7,2.1,.75,2.4,.36,'#152033','#ffffff',{a:Math.PI})
  folk(man,{name:q.name,role:true});return g
}
// ---- What they say.
const show=(who,text,answers)=>{releaseMouse();return ui.choose(people[who].name,text,answers,{who:()=>set.get(who)?.man,voice:set.get(who)})}
const cont='Selge'
const odds=n=>n+' korda 100-st'
function change(m,was){const n=open()?.bad;return n===undefined?'':m.good?'Halva lõpu oht on nüüd '+odds(n)+', enne '+odds(was)+'.':'Halva lõpu oht on endiselt '+odds(n)+'.'}
function reply(who,a){
  const was=open()?.bad
  send('answer',{who,a},m=>{
    if(!m.ok)return
    if(m.over){finish(who,m);return}
    m.good?sound.ping():sound.blip();const s=open(),next=s&&whom(s).includes(who)&&s.talk[who]&&s.step!=='seek'&&!byCar(s)
    show(who,m.say+(m.good||s?.step!=='seek'&&s?.step!=='count'?'\n\n'+change(m,was):''),[[next?'Edasi':cont,()=>{if(next)talk(who)}]])
  })
}
function finish(who,m){
  const l=view.last,f=l.firm,good=m.over==='good';if(m.over==='late')return toast(told(l))
  good?sound.ping():sound.blip()
  show(who,ending[f][good?'good':'bad']+'\n\n'+(good?'Sinu raha on kontol tagasi ja '+euro(l.d)+' tuli juurde.':'Raha tuli kontole tagasi, aga '+euro(-l.d)+' läks kaotsi.'),[['Head päeva',()=>{}]])
}
function agree(who,how){
  const s=open();if(!s)return
  const have=purse.account().balance,t=terms[how]
  show(who,t.name+' leping: '+t.line+'.\nHalva lõpu oht on alguses '+odds(t.bad[0])+'. Kui teed asjad hästi, langeb see '+odds(t.bad[2])+'.\nKui palju raha paned? Rea lõpus on võit ja kaotus.',[
    ...R.caps.map(cap=>{const q=sums(s.firm,how,cap);return [euro(cap)+' · +'+euro(q.win)+' / −\u2060'+euro(q.lose),()=>sure(who,how,cap),have<cap]}),['Tagasi',()=>talk(who)]])
}
function sure(who,how,cap){
  const s=open();if(!s)return;const q=sums(s.firm,how,cap)
  show(who,'Paned kontolt '+euro(cap)+'.\nLäheb hästi: saad raha tagasi ja '+euro(q.win)+' juurde.\nLäheb halvasti: kaotad '+euro(q.lose)+'. Rohkem kaotada ei saa.\nAega on '+R.days+' päeva.',[
    ['Panen raha sisse',()=>send('agree',{who,how,cap},m=>{if(!m.ok)return;met.clear();sound.ping();const n=open();show(who,'Kokku lepitud.\n\n'+n.note+'\n'+n.goal+'.',[[cont,()=>{}]])})],['Tagasi',()=>agree(who,how)]])
}
export function talk(who){
  const s=open(),f=firmBy(who)
  if(s&&whom(s).includes(who)){
    if(s.step==='terms')return show(who,ending[f].hello+'\n\n'+s.need+' '+firms[f].line,[...Object.entries(terms).map(([k,t])=>[t.name+' · '+t.line,()=>agree(who,k)]),['Mõtlen veel',()=>{}]])
    if(byCar(s))return show(who,who==='onne'?'„Ratas kaalub nagu kaks põrsast. Too auto siia."':s.goal+'.',[[cont,()=>{}]])
    const t=s.talk[who];if(!t)return
    if(s.step==='seek')met.add(who)
    return show(who,t.text,t.answers.map(([a,label])=>[label,()=>{if(a)reply(who,a)}]))
  }
  if(!f)return
  show(who,small[f]+(s?.firm===f?'\n\n'+s.goal+'.':''),[...s?[]:[['Ava Pank',openDeals]],[s?cont:'Head päeva',()=>{}]])
}
// ---- The way: a pin for each one to go to, and the route to the nearest.
const pins=Object.fromEntries(Object.entries(people).map(([k,q])=>[k,{x:q.x,z:q.z,color:0x3ddc97,icon:'€',label:q.name}]))
let mine=null,muted=false,step='',next=0
const wanted=()=>{const s=open();if(!s)return [];const l=whom(s);return s.step==='seek'&&l.some(k=>!met.has(k))?l.filter(k=>!met.has(k)):l}
onUi(464,()=>{
  const s=open(),l=s?whom(s):[],key=s?s.id+s.step+met.size:''
  for(const [k,pin] of Object.entries(pins)){const i=mapMarks.indexOf(pin),on=l.includes(k);if(on&&i<0)mapMarks.push(pin);if(!on&&i>=0)mapMarks.splice(i,1)}
  if(p.room!=='city'||w.game)return
  if(key!==step){step=key;muted=false;if(mine&&w.destination===mine)w.destination=null;mine=null}
  const to=wanted().map(k=>people[k]).sort((a,b)=>distance(a)-distance(b))[0]||null,d=to?distance(to):Infinity
  const what=lead({mine,goal:w.destination||null,muted,at:to,d})
  if(what==='set')w.destination=mine={x:to.x,z:to.z}
  else if(what==='clear'){w.destination=null;mine=null}
  else if(what==='yield'||what==='arrived')mine=null
  else if(what==='mute'){mine=null;muted=true}
})
let looked=0
onFrame(492,()=>{
  if(w.game||p.room!=='city'){for(const g of set.values())dispose(g);set.clear();return seldom}
  const s=open();if(s&&!G.objective)G.goal('deal',s.goal)
  const l=new Set([...owners,...s?whom(s):[]]);let least=Infinity
  for(const who of Object.keys(people)){
    const q=people[who],d=distance(q),g=set.get(who),on=l.has(who)||g&&d<40;if(l.has(who))least=Math.min(least,d)
    if(on&&d<near&&!g)set.set(who,build(who));else if(g&&(!on||d>near+40)){dispose(g);set.delete(who)}
    else if(g&&d<9&&!isDown(g.man))faceToward(g.man,p.x,p.z)
  }
  if(G.elapsed>looked){looked=G.elapsed+1;for(const g of set.values())g.position.y=floor(g.position.x,g.position.z)}
  // The wheel goes into the car and out of it by itself, once the car stands there.
  if(s&&byCar(s)&&!busy()&&fits(p.ride)&&Math.abs(p.speed||0)<1.5&&G.elapsed>next){const who=whom(s)[0]
    if(there(s,who,{x:p.x,z:p.z,room:p.room,ride:p.ride})){next=G.elapsed+3;send('answer',{who,a:'car'},m=>{if(m.ok){sound.clang(1);toast(m.say+' '+open().goal+'.')}})}}
  return s?undefined:afar(least,near)
})
onPrompt(227.45,()=>{
  if(!free()||p.ride||p.seat)return false
  for(const [who,g] of set)if(distance(people[who])<2.8&&!isDown(g.man))return ask('E','Räägi · '+people[who].name,()=>talk(who))
  return false
})
about('deal',{to:()=>wanted().map(k=>people[k]).sort((a,b)=>distance(a)-distance(b))[0]})
testApi({dealCity:{talk,people,build,get set(){return set},get met(){return met},remember}})
