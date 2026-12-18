// B1486: Kaarel and Andrus on the bench by the Varbola school court. E by them opens the talk: Andrus plays "viis miinust"
// (take turns from the same spot, first to five baskets) and Kaarel wants a new lemon iced tea from the Puhvet 24h at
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
  handOver,won,stolen,hostile,range,fireEvery,hitChance,shotDamage,rim,spots,startGame,spotOf,record,botChance,target,launch,step,
  meter,fill,sweet,powerErr,release,bench,botSpot,missErr} from './varbola-court-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import * as named from './name-store.js'
import {G,onPrompt,onFrame,onSetup,testApi,ask,p,w,net,ui,stats,outside,distance,floor,down,deed} from './game.js'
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
    lines.push('Andrus: „Viskame viis miinust? Kordamööda samast kohast, kes enne viis korvi saab. Võidad, saad €'+pay.hoops+'.“')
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

// ---- Viis miinust. phase: walk (to the spot), aim (the meter runs), ball (in the air), andrus (walks and throws).
let game=null,ball=null,ring=null
function ballModel(){
  const g=group(outside);orb(g,0xd8621f,0,0,0,.24,.24,.24)
  box(g,0x1a1a1a,0,0,0,.245,.012,.012);box(g,0x1a1a1a,0,0,0,.012,.245,.012);box(g,0x1a1a1a,0,0,0,.012,.012,.245)
  return g
}
const ground=()=>floor(rim.x,rim.z)
function startGame_(){
  load()
  if(offer(state,'andrus',day(),Date.now())!=='open')return
  game={s:startGame(),phase:'walk',t:0,b:null,said:''}
  ball??=ballModel();ring??=spotRing()
  const q=people.andrus;if(q){q.mode='play';q.to=waitSpot;q.face=rim}
  toast('Viis miinust · sina viskad esimesena · mine rõngasse')
}
function spotRing(){const g=group(outside);for(let i=0;i<16;i++){const a=i/16*Math.PI*2;box(g,0xffce36,Math.cos(a)*.7,.05,Math.sin(a)*.7,.28,.04,.1).rotation.y=-a}return g}
function stop(text){
  if(text)toast(text)
  game=null;if(ball)ball.visible=false;if(ring)ring.visible=false
  const q=people.andrus;if(q){q.mode='sit';q.to=null}
}
function throwFrom(x,z,err){game.b=launch(release(x,z,0),rim,err);game.phase='ball';game.t=0;sound.blip()}
function shoot(m){
  if(!game||game.phase!=='aim')return
  game.m=m;throwFrom(p.x,p.z,{power:powerErr(m)})
}
function settle(){
  const who=game.s.turn,made=!!game.b.made
  game.s=record(game.s,who,made)
  const {player,bot}=game.s.score,score=player+':'+bot
  toast((who==='player'?made?'Korv!':'Mööda':made?'Andrus tabas':'Andrus viskas mööda')+' · '+score)
  if(game.s.done==='player'){
    load();const sum=won(state,stats,day(),Date.now())
    if(sum){save();sound.ping();deed('job')}
    return stop('Võitsid Andrust '+score+'! „Hea küll, said mu kätte.“ +€'+sum)
  }
  if(game.s.done==='bot')return stop('Andrus võitis '+bot+':'+player+'. „Tule revanši!“')
  game.b=null;game.t=0;game.phase=game.s.turn==='player'?'walk':'andrus'
  const q=people.andrus
  if(q)q.to=game.phase==='andrus'?{...botSpot(spotOf(game.s),p)}:waitSpot
}
function play(dt){
  if(!game)return
  if(p.room!=='city'||w.game||p.ride||down()||distance(rim)>40)return stop('Viis miinust jäi pooleli')
  game.t+=dt
  const base=ground(),spot=spotOf(game.s),q=people.andrus
  ring.visible=game.phase==='walk'||game.phase==='aim';ring.position.set(spot.x,floor(spot.x,spot.z),spot.z)
  ball.visible=true
  if(game.phase==='walk'||game.phase==='aim'){
    const h=release(p.x,p.z,0);ball.position.set(h.x,p.y+h.y-.55,h.z)
    if(game.phase==='aim'&&game.t>fill*2)shoot(0) // held too long: it falls short
  }else if(game.phase==='andrus'){
    const at=q?.at||spot,h=release(at.x,at.z,0);ball.position.set(h.x,base+h.y-.55,h.z)
    if(q&&Math.hypot(q.at.x-q.to.x,q.at.z-q.to.z)<.2&&game.t>1.8){
      // He makes about half: a sure throw or a clear miss, and the ball's own flight shows it.
      const d=Math.hypot(at.x-rim.x,at.z-rim.z),made=Math.random()<botChance(d)
      throwFrom(at.x,at.z,made?{}:missErr(Math.random(),Math.random()))
    }else if(!q&&game.t>1.8)throwFrom(spot.x,spot.z,{})
  }else if(game.phase==='ball'){
    // Small fixed steps, so a slow frame does not let the ball slip through the ring.
    const b=game.b,n=Math.min(60,Math.ceil(dt*240))
    for(let i=0;i<n;i++)step(b,dt/n,floor(b.x,b.z)-base)
    ball.position.set(b.x,base+b.y,b.z);ball.rotation.x+=dt*8
    if(b.made&&!game.swish){game.swish=true;sound.clang()}
    b.down??=b.landed?game.t:null
    if(b.rest||game.t>3.5||b.made&&game.t>1.6||b.down!=null&&game.t-b.down>.8){game.swish=false;settle()}
  }
}
function meterText(m){const n=14,k=Math.round(m*n),s=Math.round(sweet*n);return [...Array(n+1)].map((_,i)=>i===s?'|':i<k?'■':'·').join('')}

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
    const {player,bot}=game.s.score
    line='Viis miinust · sina '+player+' : '+bot+' Andrus · '+(game.phase==='walk'?'mine kollasesse rõngasse, E':game.phase==='aim'?'E õigel hetkel '+meterText(meter(game.t)):game.phase==='andrus'?'Andrus viskab':'…')
  }else if(load().errand&&!sulking(state,Date.now())){
    const hand=sealed(stats.snack,full())
    line=hand?'Vii jäätee Kaarlile · Varbola kooli korvpalliplats · '+far(distance(talkSpot)):'Too Kaarlile sidruni jäätee · Puhvet 24h, Vaimõisa · '+far(distance(puhvet))
  }
  if(line)G.objective=G.objective?line+' · '+G.objective:line
})
onPrompt(174,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||angry)return false
  if(game&&(game.phase==='walk'||game.phase==='aim')){
    const s=spotOf(game.s)
    if(game.phase==='aim')return ask('E','Viska!',()=>shoot(meter(game.t)))
    if(Math.hypot(p.x-s.x,p.z-s.z)<.9)return ask('E','Võta hoogu · '+target+' korvi võidab',()=>{game.phase='aim';game.t=0})
  }
  if(distance(talkSpot)>reach)return false
  load()
  const k=offer(state,'kaarel',day(),Date.now())
  return ask('E',k==='errand'&&sealed(stats.snack,full())?'Kaarel · anna jäätee üle':'Kaarel ja Andrus',talk)
})
onSetup(()=>load())
testApi({varbola:{lads,cars,spots,rim,talkSpot,get state(){return load()},get game(){return game},get angry(){return angry},get shots(){return {shots,hits}},
  people:()=>Object.fromEntries(Object.entries(people).map(([k,q])=>[k,{mode:q.mode,x:q.at.x,z:q.at.z,gun:!!q.gun}])),
  start:startGame_,shoot,sweet,give,talk,reset(){state=fresh();save()},day}})
