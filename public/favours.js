// B1795 (Andres): small favours for passers-by (favours-rules.js): who stands where, the "!" over their head, the talk,
// the line with what to do next and the way out of it (X). They stand at the same fixed places as those of care.js
// (B2258, B1922), so everybody near sees the same person ask for the same thing, one player helps and the others see it taken.
// The doing itself is in favours-play.js, which is loaded with its things (favours-art.js) when the first of them is
// near; the server judges each step and pays (server/favours.mjs), so without one nobody asks.
import {quits} from './pad-extras.js'
import {apart} from './turn-rules.js'
import {sharer,work} from './picture-share.js'
import {T,group,sign,dispose} from './art.js'
import {resident,residentSteps,poseResident} from './care-art.js'
import {folk,isDown} from './folk.js'
import {openIn,openWays,doorsOf,helps} from './street-room.js'
import {kinds,favouring,whoAsks,scene,reach,gone as again} from './favours-rules.js'
import {OFF,seedOf,parse,middle,strolled} from './shared-people-rules.js'
import {noteOf,mine,busy,known,keysHere,lateFor,tellTaken,whereIs,take,update,letGo,finish,hitBy,lay,tileAt} from './shared-people.js'
import {shared as climate} from './climate.js'
import {now as calendar} from './season.js'
import {speak} from './voice-rules.js'
import {earned} from './earn.js'
import {ping,blip} from './sound.js'
import {toast,mapMarks} from './hud.js'
import {releaseMouse} from './input.js'
import {G,p,w,ui,net,town,outside,onSetup,onFrame,onUi,onKey,onPrompt,ask,testApi,distance,down,groundUnder,inTime} from './game.js'
import {task} from './screen.js'

// see: metres they are drawn from, keepTo: until they are let go of, pin: the small mark on the map; most: at once.
const see=110,keepTo=150,most=6,WAIT=5
const found=new Map() // by key: the favour of a place and time (favours-rules.js favourAt), or null for care.js
const cast=new Map(),later=new Map()
let P=null,loading=false,failed=0,own=null,run=null,wish=null,step=null,look=0,line=null,last='',count=0,force='',marks=[],away=0,opened=0
try{last=localStorage.getItem('favourLast')||''}catch{}
helps.favour=()=>!!own||!!wish
const say=(who,text)=>who+': „'+text+'“'

// What a favour is laid out in: the streets, houses and water about a place, null until the tiles there are whole.
function fieldAt(q,place){
  const tile=tileAt(q.x,q.z)
  if(!tile)return null
  const tiles=new Set([tile]);for(const [a,b] of [[-75,-75],[75,-75],[-75,75],[75,75]]){const t=tileAt(q.x+a,q.z+b);if(!t)return null;tiles.add(t)}
  return {tile,ways:openWays(tile),ok:openIn([...tiles],q.x,q.z),doors:doorsOf(tile),labels:tile.labels||[],water:(x,z)=>!!town.water(x,z),height:(x,z)=>town.height(x,z),x:q.x,z:q.z,place}
}
// The favour asked for at this place, null when there is none, undefined until its tile is all there and it has been looked
// for (seek()). Kept: the season and the weather that count are those of the minute this resident came.
// B1982: looked for in steps, one square at a time: {k,steps}. Whoever waits for the answer is told (onFound).
let seeking=null
const told=[]
export const onFound=fn=>{told.push(fn)}
const keep=(k,plan)=>{
  if(found.size>400)for(const old of [...found.keys()].slice(0,200))if(!cast.get(old))found.delete(old)
  found.set(k,plan);return plan
}
export function favourOf(k){
  if(found.has(k))return found.get(k)
  const {cx,cz}=parse(k),q=middle('c',cx,cz)
  if(seeking&&!force)return
  const o=fieldAt(q,seedOf('c'+cx+','+cz));if(!o)return
  let water=false
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)water||=o.water(q.x+i*24,q.z+j*24)
  const s=scene(k,q,{climate:{season:calendar.season,...climate()},town:(o.tile.sources?.tile?.blocks?.length||0)>=15,water,epoch:net.epoch})
  if(force)return keep(k,force(k,o,s))
  seeking={k,steps:favouring(k,o,s)}
}
const lift=q=>town.height(q.x,q.z)
function load(){
  if(P||loading||G.elapsed<failed)return
  loading=true
  import('./favours-play.js').then(m=>{P=m;loading=false}).catch(e=>{loading=false;failed=G.elapsed+20;console.warn('The favours did not load:',e)})
}
// B1982: everybody and the car of a favour are made in steps first, of nobody's scene, and build() hangs them up: a new face
// or a car took 5 to 13 ms of one picture on a console. making: {k,steps}, steps null once all are there (dressed).
let making=null
const dressed=[]
function* dress(q){
  for(const [kind,look] of [[q.kind,whoAsks(q.k,q.kind).look],...P.looks[q.kind]?.(q)||[]]){dressed.push([kind,yield* residentSteps(new T.Group(),kind,look)]);yield}
  P.stock(q.kind)
}
function undress(){for(const [,o] of dressed.splice(0))dispose(o);if(making)P?.clearStock();making=null}
// Anybody a favour needs: figure and its reactions (folk.js). Their place is the group's.
function person(kind,who,at,a=0,more={},look){
  const fig=group(outside,at.x,lift(at),at.z,a)
  const i=dressed.findIndex(d=>d[0]===kind)
  fig.body=resident(fig,{kind,who,look},i<0?undefined:dressed.splice(i,1)[0][1])
  folk(fig,{name:who,model:fig.body,role:true,...more})
  return fig
}
function build(plan){
  const {k,kind}=plan,q=whoAsks(k,kind),K={...q.way,...kinds[kind],who:q.who},tales=K.say.stories
  const c={...plan,K,q,who:q.who,story:tales?tales[plan.seed%tales.length]:0,at:{...plan.at},spot:plan.at,props:[],says:[],end:null,rec:undefined,m:0}
  c.fig=person(kind,K.who,c.at,c.a,{lines:['Ilus ilm täna, kas pole?','Head päeva jätku!'],hit:(...a)=>c.hit(...a)},q.look)
  c.hit=hitBy(k,c.fig)
  c.mark=sign(c.fig,'!',0,2.5,0,.46,.54,'#ffcf21','#2a2014',true)
  P.scenes[kind]?.(c,api);cast.set(k,c)
}
function clear(c){
  if(own===c)leave()
  for(const s of c.says)dispose(s.o)
  for(const o of c.props)dispose(o)
  dispose(c.fig);cast.set(c.k,null)
}
function leave(){
  run?.end?.();run=null;own=null;look=0;step=null;G.busyHands=false
  if(w.destination===api.at)w.destination=null
  api.at=null;if(api.flag){dispose(api.flag);api.flag=null}
}

// ---- What a favour under way (favours-play.js) asks of this module.
export const api={
  at:null,flag:null,person,lift,
  // Words over somebody's head, in two lines when they are long, for whoever stands near.
  bubble(c,fig,text,seconds=Math.max(3,1.4+text.length*.06),up=2.62){
    for(const s of c.says)if(s.fig===fig){dispose(s.o);s.until=0}
    c.says=c.says.filter(s=>s.until)
    const o=group(fig,0,up,0),rows=split(text)
    rows.forEach((t,i)=>{const s=sign(o,t,0,(rows.length-1-i)*.3,0,Math.min(3.6,.35+t.length*.105),.28,'#ffffff','#1b2433',true);s.renderOrder=5})
    c.says.push({o,fig,until:G.elapsed+seconds});speak(text,fig)
  },
  note:toast,
  // The way: the map's destination, unless the player has one of their own, and a flag there.
  goal(q,text=''){
    if(api.flag){dispose(api.flag);api.flag=null}
    if(w.destination===api.at)w.destination=null
    api.at=q&&{x:q.x,z:q.z}
    if(!q)return
    if(!w.destination)w.destination=api.at
    if(text)api.flag=P.marker(outside,text),api.flag.position.set(q.x,lift(q),q.z)
  },
  // Asks the server for the next step; then(answer) once it agrees. Nothing is asked twice while an answer is on its way.
  step(more,then,no){
    if(!run)return false
    if(step&&G.elapsed-step.at<WAIT){hold();return false}
    if(!net.online){toast('Ühendus puudub · proovi varsti uuesti');return false}
    // Not before the server would take it: its clock counts the least seconds of a step from the one before.
    const due=Math.max(G.elapsed,run.last+(own.K.steps[run.n]?.secs||0)+.15)
    step={at:due,due,then,no,n:run.n,say:{o:'step',n:run.n,...more},tries:0};post();return true
  },
  update:c=>update(c.k),
  free:()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.swimming&&!down()&&!G.boat&&!G.heli&&!ui.modal,
  pay:n=>' · +€'+n,
}
function post(){
  if(step?.due!==undefined&&G.elapsed>=step.due){step.due=undefined;step.at=G.elapsed;net.send({favour:step.say})}
  // B2138: the answer was lost with the connection: said, and whoever waits for it (no) may ask again.
  else if(step&&step.due===undefined&&G.elapsed-step.at>WAIT){const q=step;step=null;q.no?.({});toast('Vastust ei tulnud · proovi uuesti')}
}
export function split(text){
  if(text.length<32)return [text]
  const parts=text.length>66?3:2,out=[];let left=text
  for(let n=parts;n>1;n--){let k=Math.round(left.length/n);for(let d=0;d<k;d++){if(left[k-d]===' '){k-=d;break}if(left[k+d]===' '){k+=d;break}}out.push(left.slice(0,k));left=left.slice(k+1)}
  return [...out,left]
}

// ---- Asking, beginning and giving up.
const asks=c=>!own&&!wish&&!helps.care()&&c.end===null&&!noteOf(c.k)?.gone&&!busy(c.k)&&!isDown(c.fig)&&lateFor(c.k)<0&&c.kind!==last
function talk(c){
  if(!asks(c))return toast(busy(c.k)?c.q.g+' juures on juba keegi teine':c.who+' ei vaja praegu abi')
  releaseMouse();blip()
  ui.choose(c.who,c.K.lines.join('\n'),[
    ['Aitan',()=>{
      if(busy(c.k))return tellTaken(c.k,c.who)
      wish={c,at:G.elapsed}
      take(c.k,c.at,{where:()=>({...c.at,m:c.m<<1}),m:0,
        ok(){net.send({favour:{o:'begin',k:c.k,kind:c.kind,at:[c.spot.x,c.spot.z],spots:c.spots.map(s=>[s.x,s.z])}})},
        no(){wish=null;if(busy(c.k))tellTaken(c.k,c.who);else toast(c.who+' ei vaja enam abi')}})
    }],
    ['Mitte praegu',()=>{later.set(c.k,G.elapsed+20);toast(say(c.who,c.K.later))}],
  ])
}
function begun(c){
  own=c;c.m=0;run=P.plays[c.kind](c,api);run.n=0;run.last=G.elapsed;opened=G.elapsed
  toast(say(c.who,run.first||'Aitäh, et peatusid!'))
}
// No longer this player's: they wait there for somebody else, and everything is as before it began.
function part(text){
  const c=own||wish?.c
  if(!c)return false
  if(own){leave();c.at={...c.spot}}
  wish=null;net.send({favour:{o:'drop'}});c.m=0;letGo(c.k,c.spot,{m:0});later.set(c.k,G.elapsed+12);P.reset?.(c,api)
  if(text)toast(text)
  return true
}
const quit=()=>!!own&&part(say(own.who,own.K.later)+' · abi jäi pooleli')
function hear(m){
  if(!m||m.dropped)return
  if(wish){
    const {c}=wish
    if(m.on===c.k){wish=null;return mine(c.k)?begun(c):void part()}
    if(m.error&&m.n===undefined){if(m.last){last=m.last}part(m.error);return}
  }
  const q=step
  if(!q||!run||m.n!==q.n)return
  if((m.error==='Oota hetk'||m.error==='Nii kiiresti ei saa')&&q.tries++<8){q.due=G.elapsed+.5;q.at=q.due;return}
  step=null
  if(m.error){q.no?.(m);return m.over?void part(m.error):toast(m.error)}
  run.last=G.elapsed
  if(m.wrong)return q.then?.(m)
  run.n=m.n+1;own.m=run.n
  if(!m.done){update(own.k);return q.then?.(m)}
  // Done: the note tells everybody, the purse has the money already.
  const c=own;q.then?.(m)
  last=c.kind;try{localStorage.setItem('favourLast',last)}catch{}
  count++;ping();const words=run.thanks?.(m)||c.K.thanks,who=run.thanker||c.who
  toast(say(who,words)+(m.pay?api.pay(m.pay):' · selle tunni raha on täis'))
  if(m.pay)earned(m.pay,'favour')
  finish(c.k,c.at,{m:c.m<<1});c.bye=run.bye;leave()
}

onSetup(()=>{
  net.onFavour=hear
  line=document.createElement('div');line.id='favour';line.hidden=true
  line.innerHTML='<span></span><button type="button"><kbd>X</kbd>Loobu</button>'
  line.querySelector('button').onclick=e=>{e.currentTarget.blur();quit()}
  task(line,'favour')
  // The traffic waits behind the car that is pushed.
  town.movers.push(()=>own?.kind==='push'?[{x:own.car.x,y:lift(own.car),z:own.car.z,a:own.car.a,ride:true,half:2.3,v:own.car.v||0}]:[])
})
quits(()=>own&&!w.game?'Teene: '+own.who:'')
onKey(50.7,e=>e.code==='KeyX'&&!w.game&&!ui.modal&&quit())
// B2140: a hint does what it says or tells why not: while the server's answer is on its way it says so itself.
const hold=()=>toast('Oota hetk · vastus on teel')
const waits=()=>ask('E','Oota hetk…',hold)
onPrompt(76.8,()=>!!run&&!w.game&&!p.ride&&!isDown(own.fig)&&!!run.prompt?.((label,fn,brief)=>step?waits():ask('E',label,fn,brief)))
onPrompt(77.1,()=>{
  if(wish&&!own&&!w.game&&!p.ride&&distance(wish.c.at)<reach)return waits()
  if(own||wish||w.game||p.ride||p.room!=='city')return false
  for(const c of cast.values()){
    if(!c||c.end!==null||distance(c.at)>=reach||isDown(c.fig))continue
    if(busy(c.k))return ask('E','Räägi · '+c.who,()=>tellTaken(c.k,c.who))
    if(c.kind===last&&!helps.care())return ask('E','Räägi · '+c.who,()=>{api.bubble(c,c.fig,again)})
    if(asks(c)&&!(later.get(c.k)>G.elapsed))return ask('E','Räägi · '+c.who+' · '+c.K.title,()=>talk(c))
  }
  return false
})
// Twice a second: who is near enough to be there.
// Beside the car or before it, as far as it is pushed. Its neighbours bring cars and tables along.
const inWay=({home,u,n},q)=>{const x=q.x-home.x,z=q.z-home.z,s=x*u.x+z*u.z;return s>-12&&s<50&&Math.abs(x*n.x+z*n.z)<9}
function gather(){
  const here=new Set(net.online?keysHere('c',see):[])
  for(const r of known('c'))if(!r.gone&&(r.by||net.now()-r.at<150e3)&&distance(r)<see)here.add(r.k)
  const over=k=>{const r=noteOf(k);return r?.gone&&net.now()-r.gone>12000}
  // The way of the car being pushed is free: whoever waits in it comes back when it is over.
  if(own?.kind==='push')for(const [k,c] of cast)if(c&&c!==own&&c.end===null&&!busy(k)&&inWay(own,c.at)){clear(c);cast.delete(k)}
  const room=most-[...cast.values()].filter(Boolean).length
  for(const [k,c] of cast)if(!here.has(k)&&(!c||c!==own&&distance(c.at)>keepTo)){if(c)clear(c);cast.delete(k)}
  for(const k of here)if(!cast.has(k)&&room>0&&!over(k)){
    const known=found.has(k),q=favourOf(k)
    if(q===undefined)continue
    if(!known){look=0;break} // B1732: one square a frame is looked through (some 5 ms), and one figure made
    if(!q){cast.set(k,null);continue}
    if(!P){load();continue}
    // Nobody new, with a car or a table, in the way of the favour this player is doing: they appear when it is over.
    if(own&&Math.hypot(q.at.x-own.at.x,q.at.z-own.at.z)<45)continue
    if(making?.k!==k){if(making)continue;making={k,steps:force?null:dress(q)}}
    if(making.steps)break
    try{build(q)}finally{undress()}
    look=0;break
  }
  if(making&&!here.has(making.k))undress() // he went before all was there
  if(wish&&G.elapsed-wish.at>8)part('Proovi hiljem uuesti')
  pins()
}
// The small marks on the map: only of those who stand near and ask.
function pins(){
  for(const m of marks){const i=mapMarks.indexOf(m);if(i>=0)mapMarks.splice(i,1)}
  marks=[];for(const c of cast.values())if(c&&asks(c)&&distance(c.at)<see)marks.push({x:c.at.x,z:c.at.z,color:0xffcf21,icon:'!',label:c.K.title})
  if(run?.marks)marks.push(...run.marks())
  mapMarks.push(...marks)
}
let empty=true
const turn=sharer(.3),steps=sharer(1) // B1982
onFrame(246.5,dt=>{
  if(w.game||p.room!=='city'){
    if(own||wish)part('Abi jäi pooleli · läksid tuppa')
    if(!empty){for(const c of [...cast.values()])if(c)clear(c);cast.clear();pins();empty=true}
    seeking=null;undress()
    return
  }
  if(G.elapsed>=look&&turn.may()){const t=performance.now();look=G.elapsed+.5;gather();empty=false;turn.done(performance.now()-t)}
  const job=seeking||making?.steps&&making
  if(job){
    let q=null
    try{q=work(steps,job.steps,1.5)}catch(e){if(job===seeking){seeking=null;found.set(job.k,null)}else undress();throw e}
    if(q){if(job===seeking){keep(job.k,q.value);seeking=null;for(const fn of told)fn()}else job.steps=null;look=0}
  }
  let any=false
  for(const c of cast.values())if(c){any=true;live(c,dt)}
  if(!any&&!own&&!wish&&!run&&!job)return inTime(look-G.elapsed)
},{turn:()=>!own&&!wish&&apart(cast.values(),p.x,p.z)})
function live(c,dt){
  const r=noteOf(c.k),{fig}=c
  if(own===c&&!mine(c.k)&&!r?.gone){ // struck down, or the connection was away too long
    if(net.online||(away+=dt)>12){away=0;leave();c.at={...c.spot};c.m=0;P.reset?.(c,api);net.send({favour:{o:'drop'}});toast('Abi jäi pooleli · '+c.who+(r?.ev?.some(e=>e[0]==='h')?' on pikali':' ootab'))}
  }else away=0
  if(r!==c.rec){c.rec=r;if(r)lay(c.k,fig)}
  if(r?.gone){
    if(c.end===null){c.end=r.gone;c.mark.visible=false;if(net.now()-r.gone<3000)sign(fig,'♥',0,2.5,0,.5,.5,'#ff5469','#ffffff',true);c.from={...c.at};P.reset?.(c,api,true)}
    const s=(net.now()-c.end)/1000
    if(s>(c.bye||7))return clear(c)
    if(s>3.5&&!c.stay)c.at=strolled(c.from,c.a+Math.PI/2,(s-3.5)*1000)
  }else if(own===c){
    if(distance(c.at)>230)return void part(say(c.who,c.K.later))
    post();run?.frame?.(dt)
    if(!own)return
  }else if(r?.by){ // Somebody else helps: only where the giver is comes over.
    c.at.x+=(r.x-c.at.x)*Math.min(1,dt*3);c.at.z+=(r.z-c.at.z)*Math.min(1,dt*3);c.m=(r.m||0)>>1
  }else{
    if(!own||own!==c)if(Math.hypot(c.at.x-c.spot.x,c.at.z-c.spot.z)>.05&&!c.off){c.at={...c.spot};c.m=0;P.reset?.(c,api)}
    if(lateFor(c.k)>0&&net.now()-(r?.at??0)>60e3){ // their time is up: off along the street
      const s=c.off??=net.now()
      if(net.now()-s>OFF*1000)return clear(c)
      c.at=strolled(c.spot,c.a+Math.PI/2,net.now()-s)
    }
  }
  for(let i=c.says.length;i--;)if(G.elapsed>c.says[i].until){dispose(c.says[i].o);c.says.splice(i,1)}
  c.mark.visible=!isDown(fig)&&asks(c)
  const was=c.drawn||c.at;let dx=c.at.x-was.x,dz=c.at.z-was.z
  c.drawn={x:c.at.x,z:c.at.z}
  fig.position.set(c.at.x,(c.up||0)+groundUnder(c,c.at.x,c.at.z),c.at.z)
  if(Math.hypot(dx,dz)<1e-4&&!(c.off||c.end!==null)){const q=c.eyes||r?.by&&whereIs(r.by)||p;dx=q.x-c.at.x;dz=q.z-c.at.z;if(!r?.by&&!c.eyes&&distance(c.at)>18){dx=-Math.sin(c.a);dz=-Math.cos(c.a)}}
  if(distance(c.at)<90){poseResident(fig,G.elapsed,dx,dz);c.pose?.(c,fig.body.userData.joints,G.elapsed)}
  c.live?.(dt)
}
onUi(310.5,()=>{
  if(!line)return
  const text=!w.game&&run?.status?.()||''
  line.hidden=!text
  if(text&&line.firstChild.textContent!==text)line.firstChild.textContent=text
  // On a phone the line is open for a while when the favour begins, then a chip like the others.
  if(opened){const open=!!text&&G.elapsed-opened<9;line.classList.toggle('open',open);if(!open)opened=0}
})
// The cars that belong to a favour, for rides.js vehicleSolids().
onFrame(476.5,()=>{if(run?.late&&!w.game)run.late()}) // once every figure has its pose (sync.js), what the hand holds
const cars=[]
export function favourCars(){
  cars.length=0
  for(const c of cast.values())if(c?.car&&c.auto?.visible)cars.push({x:c.car.x,y:c.auto.position.y,z:c.car.z,a:c.car.a,type:c.type,ref:c.auto})
  return cars
}
testApi({favours:{
  kinds,get own(){return own},get run(){return run},get last(){return last},set last(v){last=v},get count(){return count},cast,found,api,
  get list(){return [...cast.values()].filter(Boolean).map(c=>({k:c.k,kind:c.kind,who:c.who,x:c.at.x,z:c.at.z,y:c.fig.position.y,by:noteOf(c.k)?.by||0,asks:asks(c),down:isDown(c.fig),end:c.end!==null,m:c.m,spots:c.spots}))},
  fieldAt,
  // A choice of one's own for every place from now on: force((k,o,s)=>plan). For the checks.
  force(f){force=f||'';found.clear();for(const c of cast.values())if(c)clear(c);cast.clear()},
  hatAt:()=>run?.at?.(),talk:k=>talk(cast.get(k)),quit,line:()=>line.hidden?'':line.firstChild.textContent,prompt:()=>G.action?.label,
}})
