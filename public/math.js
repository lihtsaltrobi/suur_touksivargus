// B924: the phone's Peastarvutus app and the boat to the Prangli house it wins. The server
// deals each round's seed and scores the answers again; the phone only shows and times them.
import {box,cyl,group,sign,batch,dispose,white} from './art.js'
import {math,questions,bonus,house,quays} from './math-rules.js'
import {exit} from './rooms.js'
import {toast} from './hud.js'
import {el,row,empty} from './phone-ui.js'
import {G,onSetup,onUi,onPrompt,ask,testApi,p,w,net,outside,phoneApp,town,distance,floor,down,plugins} from './game.js'

const $=id=>document.getElementById(id)
let round=null,waiting=false,drawn='',pending=null
export const mine=()=>{const h=net.math?.holder;return !!h&&(h.by?h.by===net.uid:!!p.name&&h.name.toLowerCase()===p.name.trim().toLowerCase())} // B1368
// The house door: open for the holder, otherwise it names the holder.
function houseLock(){
  const h=net.math?.holder
  return !h?'Prangli maja · vaba · võida telefonis Peastarvutus':mine()?'':'Omanik: '+h.name+' kuni '+h.until
}
onSetup(()=>{
  const game=plugins.find(g=>g.id==='prangli')
  if(game)game.manifest.lock=houseLock
})
const errors={'Pick a name first':'Vali enne nimi','Not signed in':'Ühendus alles loob · proovi uuesti','Wait a moment':'Oota hetk','No round':'Voor katkes serveri uuenduse tõttu · alusta uuesti','Too late':'Hilinenud','Too fast':'Liiga kiire · tulemust ei arvestata','Clock ahead':'Aeg ei klapi · tulemust ei arvestata','Bad answers':'Vigased vastused'}
const view=()=>net.math||{board:[],holder:null}
const elapsed=()=>performance.now()-round.t0

function begin(){
  if(round||waiting)return
  if(!net.online)return note('Levi pole')
  waiting=true;pending={start:true,at:performance.now(),tries:1};net.send({math:{start:true}});note('Ühendan…')
}
function show(){
  const q=round.qs[round.answers.length]
  $('mathQ').textContent=q.text+' ='
  $('mathScore').textContent=round.correct+' õiget · '+round.score+' punkti'
}
// Answers come no faster than the server accepts; a quick double Enter waits a moment.
function answer(value){
  if(!round||!Number.isSafeInteger(value))return false
  const t=Math.round(elapsed()),last=round.answers.at(-1)?.[1]??0
  if(t-last<math.gap||t>math.seconds*1000)return false
  const q=round.qs[round.answers.length],ok=value===q.answer
  round.answers.push([value,t])
  if(ok){round.correct++;round.score+=10+bonus(t-last)}
  $('mathInput').classList.toggle('bad',!ok);$('mathInput').value=''
  if(round.answers.length>=round.qs.length)return finish(),ok
  show();return ok
}
function finish(){
  if(!round)return
  pending={submit:{answers:round.answers},at:performance.now(),tries:1}
  net.send({math:{submit:pending.submit}})
  round=null;waiting=true;note('Kontrollin…');draw(true)
}
function note(text){$('mathNote').textContent=text}
function draw(force){
  const v=view(),key=JSON.stringify([v,!!round,p.name])
  if(!force&&key===drawn)return
  drawn=key
  $('mathPlay').hidden=!round;$('mathStart').hidden=!!round
  $('mathStart').disabled=waiting
  const h=v.holder
  $('mathHolder').replaceChildren(row({lead:'house',title:'Prangli maja',sub:h?(mine()?'Sinu kuni '+h.until+'! Paat Pirita sadamast.':'Omanik: '+h.name+' kuni '+h.until):'Vaba. Nädala võitja saab selle järgmiseks nädalaks.'}))
  $('mathWeek').textContent=v.week?v.week.replace(/^.*-W/,'nädal ')+' · kuni '+v.until:''
  $('mathBoard').replaceChildren(...v.board.map((r,i)=>row({lead:el('span','ph-rank',i+1),title:r.name,value:r.score,cls:r.name===p.name?'on':''})))
  if(!v.board.length)$('mathBoard').append(empty('scores','Sel nädalal pole veel keegi mänginud','Esimene tulemus tuleb siia kohe, kui mängu lõpetad.'))
}
onSetup(()=>{
  phoneApp.addApp('math',{title:'Peastarvutus',el:$('mathApp'),show:on=>{if(on){draw(true);if(round)$('mathInput').focus()}}})
  $('mathStart').onclick=begin
  $('mathStop').onclick=finish
  $('mathForm').onsubmit=e=>{e.preventDefault();const v=$('mathInput').value.trim();if(/^-?\d{1,5}$/.test(v))answer(+v)}
  net.onMath=m=>{
    if(m.round){
      waiting=false;pending=null
      if(m.round.error)note(errors[m.round.error]||m.round.error)
      else{round={seed:m.round.seed,qs:questions(m.round.seed),t0:performance.now(),answers:[],correct:0,score:0};note('');show();$('mathInput').value='';if(phoneApp.open&&phoneApp.app==='math')setTimeout(()=>$('mathInput').focus())}
    }
    if(m.result){
      waiting=false;pending=null
      const r=m.result
      note(r.error?errors[r.error]||r.error:'Tulemus: '+r.score+' punkti · '+r.correct+' õiget'+(r.best>r.score?' · nädala parim '+r.best:''))
    }
    draw(true)
  }
})
// B982: a reply lost to a dropped connection (deploys restart the server) must not lock the app:
// ask again every 5 s, three times, then give the button back with a clear note.
function retry(){
  if(!waiting||!pending||performance.now()-pending.at<5000)return
  if(pending.tries>=3||!net.online&&pending.tries>=2){
    const lost=!!pending.submit;pending=null;waiting=false
    note(lost?'Server ei vastanud · voor katkes, alusta uuesti':'Server ei vastanud · proovi uuesti');draw(true);return
  }
  pending.tries++;pending.at=performance.now()
  if(net.online)net.send({math:pending.submit?{submit:pending.submit}:{start:true}})
}
onUi(455,()=>{
  retry()
  if(round){
    const left=math.seconds*1000-elapsed()
    $('mathTime').style.width=Math.max(0,left/(math.seconds*10))+'%'
    if(left<=0)finish()
  }
  if(phoneApp.open&&phoneApp.app==='math')draw()
  // A week ends while inside: the new holder takes over and the old one is shown out.
  if(w.game?.id==='prangli'&&!mine()){exit();toast('Prangli maja vahetas omanikku')}
  // The holder's map shows the way to the house.
  const pin=mine()?{x:house.x,z:house.z}:null
  if(!!pin!==!!w.prangli?.pin)w.prangli={pin}
})

// B924: Prangli has no ferry line in the game, so a small boat runs from Pirita harbour's quay
// (the real ferry sails from Leppneeme) to a jetty below the house, and back.
export {quays}
// B1914: the ground may come in later than the boat and the jetty do.
function settle(both,q){
  const [boat,jetty]=both.children
  boat.position.y=Math.max(floor(q.boat.x,q.boat.z),floor(q.x,q.z)-.6);jetty.position.y=floor(q.x,q.z)
}
const boats=new Map()
onUi(456,()=>{
  for(const [i,q] of quays.entries()){
    const near=!w.game&&p.room==='city'&&distance(q)<250
    if(!near){if(boats.has(i)){dispose(boats.get(i));boats.delete(i)}continue}
    if(boats.has(i)){settle(boats.get(i),q);continue}
    const g=group(outside,q.boat.x,Math.max(floor(q.boat.x,q.boat.z),floor(q.x,q.z)-.6),q.boat.z,Math.PI/2)
    g.name=q.label
    box(g,white,0,.35,0,2,.7,6);box(g,0x2f74c0,0,.68,0,2.06,.1,6.06);box(g,0x3b4048,0,1.2,.6,1.4,1,1.6);box(g,0x9fd0e0,0,1.35,1.42,1.2,.4,.02)
    cyl(g,0x8a6139,0,1.9,-1.6,.1,2.2,.1)
    const jetty=group(outside,q.x,floor(q.x,q.z),q.z,Math.atan2(q.boat.x-q.x,q.boat.z-q.z))
    box(jetty,0x8a6139,0,.15,10,2,.3,22);for(const s of [-1,1])for(const z of [0,10,20])cyl(jetty,0x5b4330,s*.9,.1,z,.2,.8,.2)
    batch(g);batch(jetty)
    sign(jetty,q.label.toUpperCase(),0,1.8,0,2.6,.42,'#163c78','#ffffff')
    const both=group(outside);both.add(g,jetty);boats.set(i,both)
  }
})
export function sail(q){
  const dest=quays[q.to]
  if(down()||G.rescue||p.ride||p.seat||p.carry||w.game)return false
  // Step off on the land side of the jetty, facing away from the water.
  const dx=dest.x-dest.boat.x,dz=dest.z-dest.boat.z,d=Math.hypot(dx,dz)
  w.warp(dest.x+dx/d*4,dest.z+dz/d*4,Math.atan2(dx,dz))
  town.update(p.x,p.z,net.now()/1000)
  p.y=floor(p.x,p.z)+.13
  G.grounded=true;G.wall=null;G.air=0;G.push=null;G.action=null
  net.update();toast(q.to?'⛵ Prangli · Lääneotsa. Prangli maja on küla serval.':'⛵ Pirita sadam')
  return true
}
onPrompt(135,()=>{
  const q=!w.game&&quays.find(q=>distance(q)<3)
  if(q)return ask('E',q.label,()=>sail(q))
})
testApi({math:{
  open:()=>{if(!phoneApp.open)phoneApp.toggle();phoneApp.use('math')},
  begin,finish,answer,
  // Answer the current question right (or wrong) through the form, as a player would.
  play(right=true){
    if(!round)return null
    const q=round.qs[round.answers.length];$('mathInput').value=String(right?q.answer:q.answer+1)
    const before=round.answers.length;$('mathForm').requestSubmit()
    return round?round.answers.length>before:true
  },
  get round(){return round&&{answers:round.answers.length,correct:round.correct,score:round.score,seed:round.seed}},
  view,quays,sail,house,mine,
  shift:ms=>net.send({math:{shift:ms}}),
  forge:o=>net.send({math:o})
}})
