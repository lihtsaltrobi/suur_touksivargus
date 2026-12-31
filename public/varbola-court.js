// B1486: Kaarel and Andrus on the bench by the Varbola school court. E by them opens the talk: Andrus plays "viis miinust"
// (B1570: on the rules and keys of the Vana-Kalamaja court, plugins/horse/rules.js) and Kaarel wants a new lemon iced tea from the Puhvet 24h at
// Vaimõisa. Each pays once a city day; the map pin and the objective line show the way. B1487: their cars stand on the
// verge of the school road; whoever takes one is shot at with pistols until 120 m away or both cars are back (30 s
// after being left), and the lads will not talk for a few minutes. Local like the other street people; rules in
// varbola-court-rules.js, the court in varbola-court-art.js.
import {about} from './goal-rules.js'
import {follow} from './mission-starts.js'
import {headingTo} from './facing.js'
import './varbola-court-art.js'
import {group,sign,figure,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {holdGun,raiseArms} from './guns.js'
import {shotLine} from './shot-line.js'
import {damage} from './wounds.js'
import {lineOfSight} from './police.js'
import {foodOf} from './foods.js'
import {bitesIn} from './bite-rules.js'
import {front as puhvet} from './puhvet-rules.js'
import {lads,seatOf,talkSpot,reach,frame,world,cars,carOf,rest,parked,astray,home,dayOf,pay,tea,fresh,revive,sulking,offer,sealed,
  handOver,won,stolen,hostile,range,fireEvery,hitChance,shotDamage,rim,spots,match,bench} from './varbola-court-rules.js'
import {horseCourt} from './horse-court.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import * as named from './name-store.js'
import {G,onPrompt,onFrame,onSetup,testApi,ask,p,w,net,ui,stats,outside,distance,floor,deed,seldom,afar} from './game.js'
import {releaseMouse} from './input.js'

const store='varbola'
let state=fresh(),owner
function load(){const name=p.name||'';if(owner!==name||named.stale(store)){owner=name;state=named.load(store,name,revive,fresh)}return state}
const save=()=>named.save(store,owner,state)
const day=()=>dayOf(net.now(),net.epoch??0)
const full=()=>bitesIn(foodOf(tea.key))
const middle=world(-4,1)
const waitSpot=world(-9,8.2) // B1499: Andrus waits off the court, on the bench side
const minutes=ms=>Math.max(1,Math.ceil(ms/60e3))

// ---- Kaarel and Andrus: seated on the bench, up with pistols when angry, Andrus on the court during a game.
const people={}
function build(){
  for(const l of lads){
    const g=group(outside),body=figure(g,l.look,l.profile)
    g.name=l.name;sign(g,l.name,0,2.05,0,1.2,.3,'#152033','#ffffff',true)
    // B1920: a match with Andrus ends when he goes down; whoever lies does not shoot.
    folk(g,{name:l.name,model:body,role:true,onDown:()=>{if(l.id==='andrus'&&court.game)stop('Andrus on pikali · viis miinust jäi pooleli')}})
    people[l.id]={l,g,body,gun:null,next:0,mode:'sit',at:{...seatOf(l)}}
  }
}
const ahead=frame.a // the group's -z is the court frame's -v: over the court
function sit(o,t,seed){
  const {body,arms,forearms,legs,shins}=o.userData.joints
  o.userData.animate(t,false)
  o.position.y=-.4
  body.rotation.x=.05+.03*Math.sin(t*.6+seed);body.rotation.y=.12*Math.sin(t*.23+seed*2)
  legs.forEach((l,i)=>{l.rotation.x=1.45;l.rotation.z=(i?1:-1)*.14;shins[i].rotation.x=-1.4})
  arms.forEach((a,i)=>{a.rotation.x=.55;a.rotation.z=(i?1:-1)*.12;forearms[i].rotation.x=.55})
}
function arm(q,on){
  if(on&&!q.gun){q.gun=holdGun(q.body,0)}
  if(!on&&q.gun){dispose(q.gun);q.gun=null}
}
function place(q,t,dt){
  const {g,body,l}=q
  if(q.mode==='sit'){
    arm(q,false);Object.assign(q.at,seatOf(l))
    g.position.set(q.at.x,floor(q.at.x,q.at.z)+bench.h-.04,q.at.z);g.rotation.y=ahead
    return sit(body,t,l.du*7)
  }
  // Standing: walk towards the goal spot, then face what they look at.
  const to=q.to||q.at,dx=to.x-q.at.x,dz=to.z-q.at.z,d=Math.hypot(dx,dz),moving=d>.15
  if(moving){const s=Math.min(d,dt*(q.mode==='angry'?3:1.7));q.at.x+=dx/d*s;q.at.z+=dz/d*s}
  const look=moving?{x:q.at.x-dx,z:q.at.z-dz}:q.face||p
  g.position.set(q.at.x,floor(q.at.x,q.at.z)+.08,q.at.z);g.rotation.y=headingTo(q.at,look)
  body.position.y=0;body.userData.animate(t,moving)
  arm(q,q.mode==='angry'&&!moving)
  if(q.mode==='angry'&&!moving)raiseArms(body,false)
}

// ---- Talk.
function talk(){
  load();releaseMouse()
  const now=Date.now(),d=day(),grudge=sulking(state,now)
  if(grudge)return ui.choose('Kaarel ja Andrus','Andrus: „Autovarastega me ei räägi. Kao siit!“\nKaarel: „Tule '+minutes(grudge)+' minuti pärast, kui üldse.“',[['Lahku',()=>{}]])
  const a=offer(state,'andrus',d,now),k=offer(state,'kaarel',d,now),hand=sealed(stats.snack,full())
  const lines=[],answers=[]
  if(a==='open'){
    lines.push('Andrus: „Viskame viis miinust? Kui keegi korvi viskab, peab teine samast kohast järele tegema, mööda on miinus. Viis miinust ja oled väljas. Võidad, saad €'+pay.hoops+'.“')
    answers.push(['Andrus · viis miinust',startGame_])
  }else lines.push('Andrus: „Täna said mu juba kätte. Homme revanš.“')
  if(k==='errand'&&hand){lines.push('Kaarel: „Oo, see on see jäätee!“');answers.push(['Anna Kaarlile jäätee',give])}
  else if(k==='errand')lines.push(stats.snack?.k===tea.key?'Kaarel: „See on lahti tehtud. Ma tahan uut, kinnist!“':'Kaarel: „Kus mu jäätee on? Vaimõisa Puhvetis on, sidruniga.“')
  else if(k==='open'){
    lines.push('Kaarel: „Nii palav. Too mulle Vaimõisa Puhvet 24h-st uus sidruni jäätee, maksan €'+pay.tea+'.“')
    answers.push(['Kaarel · too jäätee',()=>{load();state.errand=true;save();sound.blip();toast('Too Kaarlile sidruni jäätee · Puhvet 24h, Vaimõisa')}])
  }else lines.push('Kaarel: „Aitäh veel kord jäätee eest!“')
  answers.push(['Hiljem',()=>{}])
  ui.choose('Kaarel ja Andrus',lines.join('\n'),answers.slice(-3))
}
function give(){
  load()
  const sum=handOver(state,stats,day(),Date.now(),full())
  if(!sum)return toast('Kaarel tahab uut, avamata jääteed')
  p.food=undefined;net.update();save();sound.ping();deed('job')
  toast('Kaarel lööb pudeli lahti · +€'+sum)
}

// ---- B1570: viis miinust on the rules and keys of the Vana-Kalamaja court (plugins/horse/rules.js), played by the
// shared horse-court.js (B1595) with Andrus as the bot: in his turn he walks to his spot (or the gold one) and throws.
function end(winner){
  if(winner==='player'){
    load();const sum=won(state,stats,day(),Date.now())
    if(sum){save();sound.ping();deed('job')}
    return toast('Võitsid Andrust · tal on viis miinust! „Hea küll, said mu kätte.“'+(sum?' +€'+sum:''))
  }
  toast('Andrus võitis · sul on viis miinust. „Tule revanši!“')
}
const court=horseCourt({rules:match,name:'Andrus',bot:()=>people.andrus,wait:waitSpot,end,home:q=>{q.mode='sit';q.to=null}})
function startGame_(){
  load()
  if(offer(state,'andrus',day(),Date.now())!=='open')return
  court.start()
}
const stop=text=>court.stop(text)
const take=()=>court.take()
const play=dt=>court.play(dt)

// ---- The cars and the anger.
let was='',angry=false,shots=0,hits=0
const since={}
function cars_(){
  if(G.elapsed<(cars_.next||0)||p.room!=='city'||w.game)return
  cars_.next=G.elapsed+1
  for(const c of cars){
    const key='ride:'+c.id,v=net.state[key],driven=G.rideId===c.id||!!v?.owner&&net.players.some(q=>q.id===v.owner)
    if(!astray(v,driven,c)){since[c.id]=0;continue}
    since[c.id]||=Date.now()
    // Only a client that has the court around puts it back; the revision check lets one of them win.
    if(Date.now()-since[c.id]>rest&&distance(c)<400){since[c.id]=0;net.change({[key]:parked(c)})}
  }
}
const bothHome=()=>cars.every(c=>home(net.state['ride:'+c.id],c))
function anger(t){
  if(G.rideId!==was&&carOf(G.rideId)){
    const c=carOf(G.rideId),who=lads.find(l=>l.id===c.owner).name
    load();state=stolen(state,Date.now());save()
    if(court.game)stop()
    if(!angry&&distance(middle)<range){angry=true;sound.blip();toast(who+': „Ee! See on minu auto! Kaarel, võta relv!“')}
  }
  was=G.rideId
  if(!angry)return false
  const d=distance(middle),driving=!!carOf(G.rideId)
  if(d>range||!driving&&bothHome()){angry=false;return false}
  return hostile(true,d,driving,false,!!p.chill)&&p.room==='city'&&!w.game&&!(p.dead>0)
}
function fire(q,t){
  if(t<q.next)return
  q.next=t+fireEvery[0]+Math.random()*(fireEvery[1]-fireEvery[0])
  const from={x:q.at.x,y:floor(q.at.x,q.at.z),z:q.at.z},d=distance(from)
  if(!lineOfSight(from,{...p},G.walls))return
  shots++
  const hit=Math.random()<hitChance(d,!!p.ride),miss=hit?0:1.2+Math.random()*2,a=Math.random()*6.28
  shotLine(outside,from,{x:p.x+Math.cos(a)*miss,y:p.y,z:p.z+Math.sin(a)*miss},90)
  sound.shot(d)
  if(hit){hits++;damage(shotDamage,null,q.l.name)}
}

onFrame(207,dt=>{
  if(p.room!=='city'){for(const q of Object.values(people))q.g.visible=false;return seldom}
  cars_()
  const near=distance(middle)<160
  if(!near&&!angry&&!court.game){for(const q of Object.values(people))q.g.visible=false;return afar(distance(middle),160)}
  if(!people.andrus)build()
  const t=G.elapsed,shooting=anger(t)
  play(dt)
  for(const q of Object.values(people)){
    q.g.visible=true
    if(isDown(q.g))continue
    if(shooting){
      if(q.mode!=='angry'){q.mode='angry';q.to=world(bench.u+q.l.du*3,bench.v-1.2);q.next=t+.8;q.face=null}
      place(q,t,dt);if(!q.to||Math.hypot(q.to.x-q.at.x,q.to.z-q.at.z)<.2)fire(q,t)
    }else{
      if(q.mode==='angry'){q.mode='sit';q.to=null}
      place(q,t,dt)
    }
  }
})
// The pin: the Puhvet while Kaarel waits, the bench once the tea is in the hand; also the route when none is picked.
const mark={x:0,z:0,color:0xe8d23a,icon:'K',label:'Kaarli jäätee'},pin={x:0,z:0,label:'Kaarli jäätee'}
onFrame(249,()=>{
  load()
  const on=!!state.errand&&!sulking(state,Date.now()),i=mapMarks.indexOf(mark)
  if(on){const to=sealed(stats.snack,full())?talkSpot:puhvet;Object.assign(mark,{x:to.x,z:to.z});Object.assign(pin,{x:to.x,z:to.z})}
  if(on&&i<0)mapMarks.push(mark)
  if(!on&&i>=0)mapMarks.splice(i,1)
  if(!w.game&&p.room==='city'){if(on&&!w.destination)w.destination=pin;if(!on&&w.destination===pin)w.destination=null}
  return seldom
})
const far=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km'
onFrame(304,()=>{
  if(w.game||p.room!=='city')return
  let line=''
  if(angry)line='Jookse eest ära, Kaarel ja Andrus tulistavad'
  else if(court.game)line=court.line()
  else if(load().errand&&!sulking(state,Date.now())){
    const hand=sealed(stats.snack,full())
    line=hand?'Vii jäätee Kaarlile, Varbola korvpalliplats · '+far(distance(talkSpot)):'Too Kaarlile sidruni jäätee, Puhvet 24h Vaimõisas · '+far(distance(puhvet))
  }
  if(!line)return seldom
  G.goal('varbola',line)
})
onPrompt(174,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||angry)return false
  if(court.prompt())return true
  if(distance(talkSpot)>reach||Object.values(people).some(q=>isDown(q.g)))return false
  load()
  const k=offer(state,'kaarel',day(),Date.now())
  return ask('E',k==='errand'&&sealed(stats.snack,full())?'Kaarel · anna jäätee üle':'Kaarel ja Andrus',talk)
})
onSetup(()=>load())
follow('varbola',{done(){return load().hoops===day()}}) // B2024: the start on the map: done for today
about('varbola',{to:()=>load().errand?pin:null})
testApi({varbola:{lads,cars,spots,rim,talkSpot,get state(){return load()},get game(){return court.game},get angry(){return angry},get shots(){return {shots,hits}},
  people:()=>Object.fromEntries(Object.entries(people).map(([k,q])=>[k,{mode:q.mode,x:q.at.x,z:q.at.z,gun:!!q.gun}])),
  start:startGame_,take,stop,
  // Throws as if F were held for ms milliseconds.
  hold:ms=>court.hold(ms),give,talk,reset(){state=fresh();save()},day}})
