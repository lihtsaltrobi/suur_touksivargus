// B903: a campaign bus in a made-up party's colours crawls between city squares with loudspeaker
// slogans; campaigners around it and pension sellers at busy corners notice you within 8 m and walk
// over calling a line. E talks (leaflet, sign up, no thanks). Slipping past five of them on foot
// without being caught is the "Libe nagu angerjas" side task, paid once a Tallinn day.
// Canvassers are local, like street conversations; the bus timeline is the same for everyone.
import {headingTo} from './facing.js'
import {T,box,cyl,spire,group,sign,figureSteps,dispose,ink} from './art.js'
import {begin,finish} from './build-steps.js'
import {apart} from './turn-rules.js'
import {folk,isDown} from './folk.js'
import {stand} from './bystanders.js' // B1528
import {busAt,fundAt,crawl,squares,spots,streetSteps,along,slogans,calls,canvasser,step,talked,fresh,revive,tally,counter,keep,dayOf,goal,prize} from './canvass-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {onFrame,onPrompt,testApi,ask,p,w,G,stats,ui,net,town,outside,distance,floor,down,seldom,afar} from './game.js'
import {releaseMouse} from './input.js'
import {policy} from './policy.js'
import {platforms,partyOf} from './election-rules.js'
import * as named from './name-store.js'
import {earn} from './earn.js'

const store='libe-angerjas',near=400
const names={party:['Mati','Kärt','Ülle','Sander','Piret','Rasmus'],pension:['Konsultant Kaido','Nõustaja Merle','Konsultant Tõnis','Nõustaja Ene']}
let state=fresh(),owner,bus=null,banner=null,bannerOf,busN=-1,crew=[],crewN=-1,shout=null,shoutAt=0,heard=-1,last='',speed=0,lx=0,lz=0
const roads=new Map(),hex=c=>parseInt(c.slice(1),16)
const mark={x:0,z:0,color:0,icon:'V',label:'Valimisbuss'}
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return // B1622: or the server's copy changed under it
  owner=name
  state=named.load(store,name,revive,fresh)
}
function save(){named.save(store,owner,state)}
const day=()=>dayOf(net.now())
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!ui.modal&&!down()&&!p.chill

// The nearest street (≥4 m wide, wider ones preferred) to a place, once its tile has loaded; cached per place. B1982: one step of
// one such search a picture (stepped), or the whole of it now.
let stepped=false
function road(q,whole){
  const had=roads.get(q),t=performance.now()
  if(had?.way)return had
  if(had&&t<had.retry)return null // not loaded yet: look again in a second, not every frame
  const none=had?.none||new WeakMap(),steps=had?.steps||streetSteps(q,[...town.tiles.values()],none)
  let best
  if(whole)best=finish(steps)
  else{
    let done=false
    if(!stepped){stepped=true;begin();({done,value:best}=steps.next())}
    if(!done){if(!had?.steps)roads.set(q,{retry:0,none,steps});return null}
  }
  roads.set(q,best||{retry:t+1000,none})
  return best
}
const looking=q=>!!roads.get(q)?.steps
// Pose on the road beside place q, offset metres along it; side>0 steps onto the pavement.
function pose(q,offset=0,side=0){
  const r=road(q)
  if(!r)return {x:q.x,z:q.z,a:0}
  const L=r.n.length,m=Math.min(crawl,L/2),base=Math.max(m,Math.min(L-m,r.n.s)) // room to roll in and out
  const s=Math.max(0,Math.min(L,base+offset)),o=along(r.way.line,s),k=side?r.way.width/2+side:0
  return {x:o.x+Math.cos(o.a)*k,z:o.z-Math.sin(o.a)*k,a:o.a}
}

// A city bus body in party colours with banners, a roof loudspeaker and the party name on the front. B1982: in steps, as its
// letters are drawn one sign at a time.
let making=null // {g,steps}: the bus on its way
const leave=()=>{if(making)dispose(making.g);making=null}
function* buildBus(g,party){
  const c=hex(party.color)
  g.name='Valimisbuss'
  box(g,c,0,1.75,0,2.55,2.6,11)
  box(g,0xf4f4f4,0,3.1,0,2.5,.12,10.8)
  for(const x of [-1.29,1.29])box(g,0x24303e,x,2.25,.3,.04,.9,9.4)
  box(g,0x24303e,0,2.2,5.51,2.2,1,.04)
  for(const z of [-3.6,3.6])for(const x of [-1.2,1.2])cyl(g,ink,x,.5,z,1,.35,1).rotation.z=Math.PI/2
  yield
  cyl(g,0xb8bec6,0,3.35,1.5,.12,.5,.12)
  for(const a of [-1,1]){const s=spire(g,0xd8dde3,a*.35,3.65,1.5,.45,.6,.45);s.rotation.z=a*Math.PI/2}
  for(const x of [-1.31,1.31]){const b=sign(g,'🗳 '+party.name,x,1.25,0,9,.8,party.color,'#172537');b.rotation.y=x>0?Math.PI/2:-Math.PI/2;yield}
  sign(g,party.name.toUpperCase(),0,3.4,-5.52,2.3,.36,'#172537',party.color).rotation.y=Math.PI
  yield
  sign(g,party.name.toUpperCase(),0,3.4,5.52,2.3,.36,'#172537',party.color)
}
// A canvasser: a person with a leaflet stack or a clipboard and a tag above the head.
function* buildPerson(c){
  const g=new T.Group();g.name=c.name
  const actor=yield* figureSteps(g,c.look,{model:c.look%2,hair:c.look%8,hairColor:(c.look*3)%10,skin:c.look%4,gear:c.kind==='party'?3:6})
  yield
  g.position.set(c.x,floor(c.x,c.z),c.z);outside.add(g);stand(actor,true)
  box(g,c.kind==='party'?0xffffff:0x8b6a43,.28,1.05,-.3,.24,.32,.04).rotation.x=.6 // before the hand, on the face's side
  sign(g,c.kind==='party'?c.party.name:c.fund.name,0,2.15,0,1.7,.28,c.kind==='party'?c.party.color:'#f2e6c8','#172537',true)
  // B1920: on the ground they neither chase nor count as dodged.
  folk(g,{name:c.name,model:actor,role:true,onDown:()=>talked(c,net.now())})
  return Object.assign(c,{g,actor,phase:0})
}
function say(c,text){
  if(c.bubble)dispose(c.bubble)
  c.bubble=sign(c.g,text,0,2.55,0,Math.min(4.2,.16*text.length+.6),.34,'#ffffff','#172537',true)
  c.quiet=net.now()+3500
}

// Canvassers for slot n: three by the parked bus, two at each busy corner; each group once its road is known.
const built=new Set(),waiting=[]
let coming=null // the one of them being made
function staff(b){
  const out=[]
  if(!built.has('bus')&&road(b.square)){built.add('bus');[-5,0,5].forEach((o,i)=>{const q=pose(b.square,o,2.5+i%2);out.push(canvasser(q.x,q.z,'party',{party:b.party,name:names.party[(b.n+i)%6],look:b.n+i}))})}
  spots.forEach((sp,j)=>{
    if(built.has(j)||!road(sp))return
    built.add(j)
    const fund=fundAt(j,b.n)
    for(const o of [-3,3]){const q=pose(sp,o,2.5);out.push(canvasser(q.x,q.z,'pension',{fund,name:names.pension[(b.n+j*2+(o>0))%4],look:7+j*2+(o>0)}))}
  })
  return out
}
const clear=()=>{for(const c of crew)dispose(c.g);crew=[];waiting.length=0;coming=null;crewN=-1;built.clear()}

function handle(ev,c){
  load()
  const was=state.paid,pay=tally(state,ev,day());save()
  if(pay){earn(stats,pay,'canvass');sound.ping();return toast('Libe nagu angerjas! Möödusid '+goal+' agitaatorist · +€'+pay)}
  if(was)return
  if(ev==='dodged')toast('Libe nagu angerjas · '+state.n+'/'+goal)
  if(ev==='caught'){sound.blip();toast((c?c.name+' sai su kätte: ':'')+'"Ainult üks minut!" · angerjas algab otsast')}
}

// E: a short pitch with three answers. Party handouts and contract copies go into the bag.
function chat(c){
  releaseMouse();talked(c,net.now());load()
  const show=(title,text,answers)=>{last=text;return ui.choose(title,text,answers,{who:c.g})}
  const done=(text,item)=>()=>{if(item){keep(state,item);save();sound.blip()}last=text;toast(text)}
  if(c.kind==='party'){
    const q=c.party,line=slogans[q.id][(c.look+1)%3]
    return show(c.name+' · '+q.name,'"'+line+' '+q.name+' teab, mida rahvas tahab. Ja kui ei tea, siis küsime sinult!"',[
      ['Võta voldik',done('Said voldiku. Pildil naeratab keegi, keda sa ei tunne.','Voldik · '+q.name)],
      ['Liitu toetajatega',done(c.name+' kinnitab sulle rinnamärgi: "Esimene koosolek on reedel. Kooke toob igaüks ise."','Rinnamärk · '+q.name)],
      ['Ei, aitäh',done('"Pole hullu! Valimised on alles ees." '+c.name+' lehvitab voldikuga.')],
    ])
  }
  const f=c.fund
  return show(c.name+' · '+f.name,'"'+f.name+' kasvatab su raha nagu hapukapsas: aeglaselt, aga kindlalt! Kas tead, palju sul vanaduses kiiktooli jaoks raha on?"',[
    ['Võta brošüür',done('Said brošüüri. Kaanel on õnnelik vanapaar ja kuldne põrsas.','Brošüür · '+f.name)],
    ['Allkirjasta leping',done('"Palju õnne! Su pension on aastal 2071 tervelt 3,50 eurot suurem." Leping on kehtetu, sest '+f.name+' on väljamõeldud.','Lepingu koopia · '+f.name)],
    ['Ei, aitäh',done('"Mõtle järele! Ma olen siin homme ka." '+c.name+' kirjutab midagi lehele.')],
  ])
}

onFrame(320,dt=>{
  // Your pace on foot; a warp or a seat change is not a sprint.
  const v=dt>0?Math.hypot(p.x-lx,p.z-lz)/dt:0
  speed=v>30?0:speed*.6+v*.4;lx=p.x;lz=p.z
  const b=busAt(net.now())
  stepped=false
  if(p.room!=='city'||w.game){if(bus)bus.visible=false;for(const c of crew)c.g.visible=false;return}
  // The bus: rebuilt when the slot (and party) changes, posed on the road by its square.
  if(b.n!==busN){if(bus)dispose(bus);leave();bus=banner=null;busN=b.n;shout=null;clear()}
  const close=distance(b.square)<near
  if(close&&!bus){
    if(!making){const g=new T.Group();making={g,steps:buildBus(g,b.party)}}
    begin();if(making.steps.next().done){bus=making.g;making=null;bus.visible=false;outside.add(bus)}
  }else if(close){
    // B918: a small banner on the side says which election platform is in force this week.
    if(!banner||bannerOf!==policy.party){
      if(banner)dispose(banner)
      bannerOf=policy.party
      const t=policy.party?'Kehtib: '+partyOf(policy.party).name+' · '+platforms[policy.party].text:'Valimised! Telefonis 🗳 Valimised'
      banner=sign(bus,t,0,3.95,0,Math.min(10,.13*t.length+.8),.36,policy.party?partyOf(policy.party).color:'#ffffff','#172537',true)
    }
    const q=pose(b.square,b.offset);bus.position.set(q.x,floor(q.x,q.z),q.z);bus.rotation.y=q.a;bus.visible=bus.visible||!looking(b.square)
    Object.assign(mark,{x:q.x,z:q.z,color:hex(b.party.color),label:'Valimisbuss · '+b.party.name})
    // Loudspeaker: a fresh slogan above the roof every 7 s, and a toast the first time you come near.
    const t=Math.floor(net.now()/7000)
    if(t!==shoutAt&&banner.userData.seen){shoutAt=t;if(shout)dispose(shout);const s=slogans[b.party.id][t%3];shout=sign(bus,'📢 '+s,0,4.6,0,Math.min(9,.18*s.length+1),.6,'#ffffff','#172537',true)}
    banner.userData.seen=true // the shout in the next picture
    if(distance(q)<30&&heard!==b.n){heard=b.n;toast('📢 '+b.party.name+': "'+slogans[b.party.id][0]+'"')}
  }else if(bus)bus.visible=false
  if(!mapMarks.includes(mark)&&bus)mapMarks.push(mark)
  // Canvassers: built once the roads are known, only while you are near one of their places.
  const busy=close||spots.some(s=>distance(s)<near)
  if(!busy){if(crew.length)clear();return bus?.visible||making?undefined:afar(Math.min(distance(b.square),...spots.map(distance)),near)}
  if(crewN!==b.n){clear();crewN=b.n}
  if(built.size<1+spots.length)waiting.push(...staff(b))
  if(!coming&&waiting.length)coming=buildPerson(waiting.shift()) // B1731: one at a time
  if(coming){begin();const {done,value}=coming.next();if(done){crew.push(value);coming=null}}
  const now=net.now(),pl={x:p.x,z:p.z,speed,free:free()}
  for(const c of crew){
    if(isDown(c.g))continue
    const ev=step(c,pl,dt,now)
    if(ev==='notice')say(c,calls[c.kind][(c.look+Math.floor(now/9000))%4])
    else if(ev)handle(ev,c)
    const moving=c.mode!=='idle'&&Math.hypot(c.x-c.g.position.x,c.z-c.g.position.z)>.001
    if(c.mode==='chase')c.g.rotation.y=headingTo(c,p)
    else if(moving)c.g.rotation.y=headingTo(c.g.position,c)
    c.g.position.set(c.x,floor(c.x,c.z),c.z);c.g.visible=true
    c.phase=moving?c.phase+dt*9:0
    const legs=c.actor.userData.joints?.legs
    if(legs)legs.forEach((l,i)=>{l.rotation.x=Math.sin(c.phase+i*Math.PI)*.55})
    if(c.bubble&&now>c.quiet){dispose(c.bubble);c.bubble=null}
  }
},{turn:()=>apart(crew,p.x,p.z)&&(!bus?.visible||distance(bus.position)>FARBUS)}) // B1982: near the player they and the bus move in every picture
const FARBUS=60
// The side task counter on the objective line while a streak is going.
onFrame(305,()=>{
  if(w.game||G.objective)return
  load();const t=counter(state,day());if(!t)return seldom
  G.goal('canvass',t)
})
onPrompt(226.5,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry)return false
  for(const c of crew)if(!isDown(c.g)&&Math.hypot(c.x-p.x,c.z-p.z)<2.5)return ask('E',c.name+' · '+(c.kind==='party'?c.party.name:c.fund.name)+' · kuula juttu',()=>chat(c))
  return false
})
testApi({canvass:{load,save,get bus(){const b=busAt(net.now());return bus&&{x:bus.position.x,z:bus.position.z,a:bus.rotation.y,party:b.party,square:b.square.name,visible:bus.visible}},
  get crew(){return crew.map(c=>({x:c.x,z:c.z,mode:c.mode,kind:c.kind,name:c.name}))},get state(){load();return state},squares,spots,prize,goal,
  at:()=>busAt(net.now()),line:()=>last,dodge:n=>{for(let i=0;i<n;i++)handle('dodged')},caught:()=>handle('caught'),
  road:q=>{const r=road(q,true);return r&&{name:r.way.name,width:r.way.width,d:r.n.d,length:r.n.length}},talk:i=>chat(crew[i]),reset(){state=fresh();save()},get speed(){return speed}}})
