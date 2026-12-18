// B1486: Kaarel and Andrus on the bench by the Varbola school court. E by them opens the talk: Andrus plays "viis miinust"
// (B1570: on the rules and keys of the Vana-Kalamaja court, plugins/horse/rules.js) and Kaarel wants a new lemon iced tea from the Puhvet 24h at
// Vaimõisa. Each pays once a city day; the map pin and the objective line show the way. B1487: their cars stand on the
// verge of the school road; whoever takes one is shot at with pistols until 120 m away or both cars are back (30 s
// after being left), and the lads will not talk for a few minutes. Local like the other street people; rules in
// varbola-court-rules.js, the court in varbola-court-art.js.
import './varbola-court-art.js'
import {group,box,orb,sign,figure,dispose} from './art.js'
import {holdGun,raiseArms} from './guns.js'
import {shotLine} from './shot-line.js'
import {damage} from './wounds.js'
import {lineOfSight} from './police.js'
import {foodOf} from './foods.js'
import {bitesIn} from './bite-rules.js'
import {front as puhvet} from './puhvet-rules.js'
import {lads,seatOf,talkSpot,reach,frame,world,cars,carOf,rest,parked,astray,home,dayOf,pay,tea,fresh,revive,sulking,offer,sealed,
  handOver,won,stolen,hostile,range,fireEvery,hitChance,shotDamage,rim,spots,startGame,shoot,ballSpot,andrusSpot,andrusThrow,botChance,
  bench} from './varbola-court-rules.js'
import {reach as ballReach,power,toHoop,offSpot,arc,flightMs,prize,outAt} from './plugins/horse/rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import * as named from './name-store.js'
import {G,onPrompt,onFrame,onSetup,onKey,testApi,ask,p,w,net,ui,stats,outside,distance,floor,down,deed} from './game.js'
import {releaseMouse} from './input.js'

const store='varbola'
let state=fresh(),owner
function load(){const name=p.name||'';if(owner!==name){owner=name;state=named.load(store,name,revive,fresh)}return state}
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
  g.position.set(q.at.x,floor(q.at.x,q.at.z)+.08,q.at.z);g.rotation.y=Math.atan2(q.at.x-look.x,q.at.z-look.z)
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

// ---- B1570: viis miinust on the rules and keys of the Vana-Kalamaja court (plugins/horse/rules.js): E takes the ball,
// F held gathers power, letting go throws; a basket makes the other match it from the gold spot, a missed match is a
// minus, five minuses lose. In his turn Andrus walks to his spot (or the gold one) and throws.
let game=null,ball=null,ring=null,charging=null
function ballModel(){
  const g=group(outside);orb(g,0xd8621f,0,0,0,.24,.24,.24)
  box(g,0x1a1a1a,0,0,0,.245,.012,.012);box(g,0x1a1a1a,0,0,0,.012,.245,.012);box(g,0x1a1a1a,0,0,0,.012,.012,.245)
  return g
}
function spotRing(){const g=group(outside);for(let i=0;i<16;i++){const a=i/16*Math.PI*2;box(g,0xffce36,Math.cos(a)*.7,.05,Math.sin(a)*.7,.28,.04,.1).rotation.y=-a}return g}
const minus=s=>'sina −'+(s.scores.player||0)+' : −'+(s.scores.andrus||0)+' Andrus'
const flying=()=>!!game?.shot&&!game.shot.landed
function startGame_(){
  load()
  if(offer(state,'andrus',day(),Date.now())!=='open')return
  game={s:startGame(),t:0,shot:null};charging=null
  ball??=ballModel();ring??=spotRing()
  const q=people.andrus;if(q){q.mode='play';q.to=waitSpot;q.face=rim}
  toast('Viis miinust · sina alustad · E võtab palli, hoia F ja lase lahti · '+outAt+' miinust kaotab')
}
function stop(text){
  if(text)toast(text)
  game=null;charging=null;G.courtKeys=null;if(ball)ball.visible=false;if(ring)ring.visible=false
  const q=people.andrus;if(q){q.mode='sit';q.to=null}
}
function take(){
  if(!game||game.s.turn!=='player'||game.s.owner||flying())return
  const b=ballSpot(game.s)
  if(Math.hypot(p.x-b.x,p.z-b.z)>ballReach)return toast('Mine pallile lähemale')
  game.s={...game.s,owner:'player'}
}
function throwBy(who,from,pw){
  const s=shoot(game.s,who,from,pw)
  if(s===game.s)return
  game.s=s;game.shot={...s.attempt,t:performance.now()};game.t=0
  sound.blip()
  if(who==='player'&&s.attempt.hit)stats.money+=prize
  toast((who==='player'?'Sina':'Andrus')+(s.attempt.out?' · viis miinust!':s.attempt.hit?' · korv!':' · mööda')+' · '+minus(s))
}
const holding=()=>!!game&&game.s.turn==='player'&&game.s.owner==='player'&&!flying()&&!p.ride&&!ui.modal
function letGo(){
  if(!charging||!game)return
  const pw=power(performance.now()-charging);charging=null
  if(!holding())return
  if(game.s.challenge&&offSpot(p,game.s.attempt))return toast('Mine tagasi kuldsesse ringi')
  throwBy('player',{x:p.x,z:p.z,a:p.a},pw)
}
// The hand: beside the shooter, a little ahead.
const hand=(x,z,a)=>({x:x+Math.cos(a)*.45-Math.sin(a)*.2,z:z-Math.sin(a)*.45-Math.cos(a)*.2})
function end(){
  if(game.s.done==='player'){
    load();const sum=won(state,stats,day(),Date.now())
    if(sum){save();sound.ping();deed('job')}
    return stop('Võitsid Andrust · tal on viis miinust! „Hea küll, said mu kätte.“'+(sum?' +€'+sum:''))
  }
  stop('Andrus võitis · sul on viis miinust. „Tule revanši!“')
}
function play(dt){
  G.courtKeys=game?['E','F']:null
  if(!game)return
  if(p.room!=='city'||w.game||p.ride||down()||distance(rim)>40)return stop('Viis miinust jäi pooleli')
  game.t+=dt
  const s=game.s,q=people.andrus,base=floor(rim.x,rim.z)
  ring.visible=!!s.challenge
  if(s.challenge)ring.position.set(s.attempt.x,floor(s.attempt.x,s.attempt.z),s.attempt.z)
  ball.visible=true
  if(game.shot&&!game.shot.landed){
    const u=(performance.now()-game.shot.t)/flightMs
    if(u<1){const b=arc(game.shot,Math.max(0,u));ball.position.set(b.x,base+b.y,b.z);ball.rotation.x+=dt*8;return}
    game.shot.landed=true;game.t=0
    if(game.shot.hit)sound.clang()
    if(s.done)return end()
    if(q)q.to=s.turn==='andrus'?andrusSpot(s,p):waitSpot
  }
  if(s.turn==='player'){
    if(s.owner==='player'){const h=hand(p.x,p.z,p.a);ball.position.set(h.x,p.y+1.22,h.z)}
    else{const b=ballSpot(s);ball.position.set(b.x,floor(b.x,b.z)+.24,b.z)}
    return
  }
  // Andrus's turn: he takes the ball, walks to his spot and throws; he makes about half.
  const at=q?q.at:andrusSpot(s,p),h=hand(at.x,at.z,Math.atan2(at.x-rim.x,at.z-rim.z))
  ball.position.set(h.x,floor(at.x,at.z)+1.22,h.z)
  if(s.owner!=='andrus')game.s={...s,owner:'andrus'}
  if((!q||!q.to||Math.hypot(q.at.x-q.to.x,q.at.z-q.to.z)<.2)&&game.t>1.8){
    const from={x:at.x,z:at.z},t=andrusThrow(from,Math.random()<botChance(toHoop(from,rim)),Math.random())
    throwBy('andrus',t,t.pw)
  }
}
// F with the ball in the hand gathers power before the snack (59) or a crate (1000) take the key; letting go throws.
onKey(58,e=>{
  if(e.code!=='KeyF'||!holding())return
  charging??=performance.now()
  return true
})
onSetup(()=>addEventListener('keyup',e=>{if(e.code==='KeyF')letGo()}))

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
    if(game)stop()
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
  if(p.room!=='city'){for(const q of Object.values(people))q.g.visible=false;return}
  cars_()
  const near=distance(middle)<160
  if(!near&&!angry&&!game){for(const q of Object.values(people))q.g.visible=false;return}
  if(!people.andrus)build()
  const t=G.elapsed,shooting=anger(t)
  play(dt)
  for(const q of Object.values(people)){
    q.g.visible=true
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
})
const far=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km'
onFrame(304,()=>{
  if(w.game||p.room!=='city')return
  let line=''
  if(angry)line='Kaarel ja Andrus tulistavad · jookse üle '+range+' m või jäta auto maha'
  else if(game){
    const g=game.s,d=toHoop(p,rim)
    line='Viis miinust · '+minus(g)+' · '+(flying()?'…':g.turn==='andrus'?'Andrus viskab':charging?'Jõud '+power(performance.now()-charging).toFixed(1)+' / '+d.toFixed(1)+' m':g.owner==='player'?'sihi korvi · hoia F kauguse jaoks':'võta pall (E)')+(g.challenge?' · korda kuldsest ringist':'')
  }else if(load().errand&&!sulking(state,Date.now())){
    const hand=sealed(stats.snack,full())
    line=hand?'Vii jäätee Kaarlile · Varbola kooli korvpalliplats · '+far(distance(talkSpot)):'Too Kaarlile sidruni jäätee · Puhvet 24h, Vaimõisa · '+far(distance(puhvet))
  }
  if(line)G.objective=G.objective?line+' · '+G.objective:line
})
onPrompt(174,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||angry)return false
  if(game&&game.s.turn==='player'&&!game.s.owner&&!flying()){
    const b=ballSpot(game.s)
    if(Math.hypot(p.x-b.x,p.z-b.z)<ballReach)return ask('E','Võta pall · viis miinust',take)
  }
  if(distance(talkSpot)>reach)return false
  load()
  const k=offer(state,'kaarel',day(),Date.now())
  return ask('E',k==='errand'&&sealed(stats.snack,full())?'Kaarel · anna jäätee üle':'Kaarel ja Andrus',talk)
})
onSetup(()=>load())
testApi({varbola:{lads,cars,spots,rim,talkSpot,get state(){return load()},get game(){return game},get angry(){return angry},get shots(){return {shots,hits}},
  people:()=>Object.fromEntries(Object.entries(people).map(([k,q])=>[k,{mode:q.mode,x:q.at.x,z:q.at.z,gun:!!q.gun}])),
  start:startGame_,take,stop,
  // Throws as if F were held for ms milliseconds.
  hold(ms){if(!holding())return false;charging=performance.now()-ms;letGo();return true},give,talk,reset(){state=fresh();save()},day}})
