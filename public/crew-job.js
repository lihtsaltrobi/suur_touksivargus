// B1740, B913: the gangs' jobs on the page (rules: crew-jobs.js, judged by server/crew-job.mjs): the way there, the words, the
// line over the small map, what E does, and a scene (crew-job-art.js) for the own gang's run and for each run of others near
// by, which the server tells about only while the player is there. The page only asks; the server says what came of it.
import {follow} from './mission-starts.js'
import {toast,mapMarks} from './hud.js'
import {damage} from './wounds.js'
import {shielded} from './takecover-rules.js'
import {shotLine} from './shot-line.js'
import {jobs,jobWords,words,waitText} from './crew-jobs.js'
import {J,spots,at,standing,phase,rivals} from './crew-job-rules.js'
import {M,onOf,isCar,room} from './crew-move-rules.js'
import {S,rounds} from './crew-signs-rules.js'
import {arts} from './crew-job-art.js'
import {dismount} from './rides.js'
import {hideoutBy,districts} from './crew-rules.js'
import {view,heard,send} from './crew.js'
import * as sound from './sound.js'
import {G,p,w,net,outside,cover,distance,down,ask,onPrompt,onFrame,onSetup,onUi,testApi,seldom} from './game.js'
import {task} from './screen.js'

let scene=null,id=0,bar=null,last=null,calm=0,loaded=0
const others=new Map() // run id -> {j, scene}: the jobs of other gangs near by
const said=[],say=t=>{if(!t)return;said.push(t);if(said.length>20)said.shift();toast(t)}
const run=()=>view?.job||null,running=()=>run()&&!run().result
const goal=(x,z,label)=>{if(!w.game)w.destination={x,z,label,crewJob:true}}
const home=()=>hideoutBy(view?.hideout)
const goHome=()=>{const h=home();if(h)goal(h.x,h.z,'Peidik · '+h.name)}
const blow=(i,k)=>{
  if(!running())return
  if(p.chill){if(performance.now()-calm>4000){calm=performance.now();say(words.calm)}return}
  send({hit:{i,k}})
}
const act=(job,i)=>net.send({pos:p,crew:{job,...i===undefined?{}:{i}}})
const items=j=>({items:j.items.map(([x,z,on,home])=>({x,z,on,home:!!home}))})
const near=(list,r)=>{let best=-1;list.forEach((o,i)=>{if(!o)return;const d=distance(o);if(d<r){r=d;best=i}});return best}
const free=()=>!w.game&&p.room==='city'&&!p.seat&&!p.bus&&!p.carry&&!p.swimming&&!G.heli&&!G.boat&&!down()

// ---- What each kind says and offers here. begin: it started; news(j, was): something changed; line: over the small map;
// pins: what the map shows; prompt: what E does.
const kinds={
  kast:{
    begin(j){say(jobWords.kast.start(j.hp.length));goal(spots[j.spot].x,spots[j.spot].z,'Jõugu kast · '+spots[j.spot].name)},
    news(j,was){
      const t=jobWords.kast,now=phase(j)
      if(now===phase(was)&&j.by===was.by)return
      if(now==='crate'){say(was.by?t.drop:t.crate);goal(j.crate.x,j.crate.z,'Jõugu kast')}
      if(now==='carry'){say(j.by===net.id?t.mine:t.other(w.name(j.by)));sound.blip();goHome()}
    },
    line(j){const t=jobWords.kast,k=phase(j);return k==='guards'?t.guards+' · püsti '+standing(j)+'/'+j.hp.length:k==='crate'?t.crate:j.by===net.id?t.carry:t.other(w.name(j.by))},
    pins:j=>[[j.crate.x,j.crate.z,'▣','Jõugu kast']],
    prompt:j=>phase(j)==='crate'&&!p.ride&&distance(j.crate)<=J.lift&&ask('E',jobWords.kast.lift,()=>act('lift')),
    end:j=>j.result==='won'?jobWords.kast.won:jobWords.kast[j.result]
  },
  kolimine:{
    begin(j){say(jobWords.kolimine.start(j.items.length));goal(spots[j.spot].x,spots[j.spot].z,'Kapsaste mööbel · '+spots[j.spot].name)},
    news(j,was){
      const t=jobWords.kolimine
      let got=0
      j.items.forEach(([,,on,at],i)=>{
        const o=was.items[i]
        if(on===net.id&&o[2]!==on){got++;loaded=performance.now();sound.blip()}
        if(o[2]&&!on&&!at){say(o[2]===net.id?t.fell(i):t.other(w.name(o[2]),i));if(o[2]===net.id)sound.thud(7)}
      })
      const n=j.items.filter(o=>o[3]).length
      if(n>was.items.filter(o=>o[3]).length){sound.ping();say(t.home(n,j.items.length))}
      if(got)goHome()
    },
    line(j){const {items:l}=items(j);return jobWords.kolimine.bar(l.filter(t=>t.home).length,l.filter(t=>t.on===net.id).length,l.length)},
    pins:j=>j.items.filter(o=>!o[2]&&!o[3]).map(([x,z])=>[x,z,'▣','Kapsaste mööbel']),
    prompt(j){
      const s=items(j),car=isCar(p.ride)
      // The same E gets out of the car, and what is on the roof is then put down: it says so, and not in the moment after a
      // thing was put up.
      const on=onOf(s,net.id).length
      if(car&&Math.abs(p.speed)>M.still)return false
      const i=near(s.items.map(t=>t.on||t.home?null:t),car?M.reach:M.lift)
      if(i>=0&&on<room(p))return ask('E',jobWords.kolimine.load(i,!!p.ride),()=>act('load',i))
      if(!car||on<2)return false
      return performance.now()-loaded<1500?ask('E',jobWords.kolimine.full_,()=>{}):ask('E',jobWords.kolimine.out,()=>dismount())
    },
    end(j){const t=jobWords.kolimine;return j.result==='won'?t.won:j.result==='part'?t.part(j.items.filter(o=>o[3]).length,j.items.length):t[j.result]}
  },
  sildid:{
    begin(j){const o=rounds[j.spot];say(jobWords.sildid.start(5,districts[o.d].in));goal(o.signs[0].x,o.signs[0].z,'Kapsaste sildid · '+districts[o.d].name)},
    news(j,was){
      const t=jobWords.sildid
      j.signs.forEach((on,i)=>{if(!on&&was.signs[i])say(t.lost);if(on&&!was.signs[i])sound.blip()})
      j.riders.forEach((r,i)=>{if(r.stop&&!was.riders[i].stop)say(t.stop);if(r.down&&!was.riders[i].down)say(t.sit)})
      // On to the nearest one that is still theirs.
      const l=rounds[j.spot].signs.map((s,i)=>j.signs[i]?null:s),i=near(l,1e5)
      if(i>=0&&j.signs.join()!==was.signs.join())goal(l[i].x,l[i].z,'Kapsaste silt')
    },
    line:j=>jobWords.sildid.bar(j.signs.filter(Boolean).length),
    pins:j=>rounds[j.spot].signs.map((s,i)=>[s.x,s.z,j.signs[i]?'✓':'✕',j.signs[i]?'Teie silt':'Kapsaste silt']),
    prompt(j){
      if(p.ride)return false
      const i=near(rounds[j.spot].signs.map((s,i)=>j.signs[i]?null:s),S.reach)
      return i>=0&&ask('E',jobWords.sildid.stick,()=>act('stick',i))
    },
    end(j){const t=jobWords.sildid;return j.result==='won'?t.won:j.result==='part'?t.part(j.signs.filter(Boolean).length):t[j.result]}
  }
}

follow('joukutoo',{open:()=>!!home()&&!running(),at:()=>home()}) // B2024: the start on the map: the hideout's table
// ---- What the server says.
function refused(j,why){
  if(why==='wait')return waitText(view?.jobWait||0)
  return (j&&jobWords[j.kind][why])||words[why]||words.none
}
function got(m){
  if(m.seen)return seen(m.seen)
  const j=run()
  if(m.jobError)say(refused(j,m.jobError))
  if(m.shot)return shoot(m.shot,m.run)
  if(!j){if(scene)leave();id=0;last=null;return}
  const k=kinds[j.kind]
  if(j.id!==id){leave();id=j.id;last=j;if(!j.result){sound.ping();k.begin(j)}return}
  if(j===last)return
  const was=last;last=j
  if(!j.result)return k.news(j,was)
  if(was.result)return
  say(k.end(j)+(j.paid?' Igaühele €'+j.paid+(j.till?', kassasse €'+j.till:'')+'.':''))
  if(j.result==='won')sound.ping()
  leave()
}
function leave(){
  if(w.destination?.crewJob)w.destination=null
  scene?.clear();scene=null;pinned=null
  pins([])
}
function seen(o){
  const had=others.get(o.id)
  if(o.gone||o.result){had?.scene.clear();others.delete(o.id);return}
  if(had)had.j=o;else others.set(o.id,{j:o,scene:arts[o.kind]({mine:false,crew:o.crew})})
}
function shoot(o,of){
  const mine=!of||of===id,j=mine?run():others.get(of)?.j,s=mine?scene:others.get(of)?.scene
  if(!j||j.kind!=='kast'||p.room!=='city')return
  const from=s?.from(o.i)||{...at(j,o.i,net.now()),y:p.y},q=o.to===net.id?p:w.others.find(q=>q.id===o.to)
  if(!q||distance(from)>300)return
  shotLine(outside,{x:from.x,y:from.y+1.4,z:from.z},{x:q.x,y:(q.y||0)+1.1,z:q.z},90);sound.shot(distance(from))
  if(q===p&&!p.chill&&!cover.on&&!w.game&&!shielded(p.hide,p,from))damage(o.dmg,null,rivals)
}

// ---- Drawn, and on the map.
const marks=[]
function pins(list){
  while(marks.length>list.length){const i=mapMarks.indexOf(marks.pop());if(i>=0)mapMarks.splice(i,1)}
  list.forEach(([x,z,icon,label],i)=>{
    if(!marks[i]){marks[i]={x,z,color:0xc97f3f,icon,label};mapMarks.push(marks[i])}
    const o=marks[i];o.x=x;o.z=z;o.icon=icon;o.label=label
  })
}
let pinned=null
function draw(){
  const j=run()
  if(!j&&!others.size)return seldom
  const now=net.now(),time=performance.now()/1000,here=p.room==='city'&&!w.game
  if(j&&!j.result){
    if(here){(scene??=arts[j.kind]({mine:true,crew:view.id,hit:blow})).draw(j,now,time)}
    else if(scene){scene.clear();scene=null}
    if(pinned!==j){pinned=j;pins(kinds[j.kind].pins(j))}
    if(j.by&&marks[0]){const q=j.by===net.id?p:w.others.find(q=>q.id===j.by);if(q){marks[0].x=q.x;marks[0].z=q.z}}
  }
  for(const o of others.values())if(here)o.scene.draw(o.j,now,time);else o.scene.clear()
}
function hud(){
  if(!bar)return
  const j=run(),on=running()&&!w.game;if(bar.hidden!==!on)bar.hidden=!on
  if(!on)return
  const left=Math.max(0,Math.ceil((j.end-net.now())/1000)),text=kinds[j.kind].line(j)+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  if(bar.textContent!==text)bar.textContent=text
}
onSetup(()=>{
  bar=document.createElement('div');bar.id='crewJobBar';bar.hidden=true;bar.lang='et'
  task(bar,'crew');heard.push(got)
})
onFrame(485.2,()=>draw())
onUi(461.5,()=>hud())
// Before the bags of dead players (75.7): what the job is about is what the player came for.
onPrompt(75.6,()=>{const j=run();return !!j&&!j.result&&free()&&(kinds[j.kind].prompt(j)||false)})
testApi({crewJob:{get state(){return run()},said:()=>[...said],bar:()=>bar.hidden?'':bar.textContent,cast:()=>scene?.cast?.()||[],hit:(i,k)=>send({hit:{i,k}}),act,
  crate:()=>scene?.box?.(),boxes:()=>scene?.boxes?.()||[],others:()=>[...others.values()].map(o=>({j:o.j,cast:o.scene.cast?.()||[],boxes:o.scene.boxes?.()||[],crate:o.scene.box?.()})),jobs:Object.keys(jobs)}})
