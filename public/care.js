// B928: a caring task. At fixed places of the towns (B2258) a resident in need waits with a
// "?" over their head; E opens a short talk, "Aitan" starts the task, U or the HUD
// button gives it up. Rules: care-rules.js.
// B1922: the same residents for every player near by. Who is at a place, and when, follows from the shared clock
// (helper-rules.js); shared-people.js keeps who helps whom. One player helps, the others
// see them walk along, ride on the back or stand up again after a fall, and are told that they are taken.
import {about} from './goal-rules.js'
import {offer} from './pad-extras.js'
import {apart} from './turn-rules.js'
import {sharer,work} from './picture-share.js'
import {T,group,sign,orb,dispose} from './art.js'
import {resident,residentSteps,poseResident} from './care-art.js'
import {late} from './build-steps.js'
import {animal} from './animals.js'
import {folk,isDown} from './folk.js'
import {roomIn,doorsOf,helps} from './street-room.js'
import {favourOf,onFound} from './favours.js'
import {placeAt,troublesAt,personAt,stray} from './helper-rules.js'
import {needs,needOf,begin,accept,step,follow,abandoned,reward,status,place,reach,enter,piggy,canCarry,shoulder,putDown,walks} from './care-rules.js'
import {OFF,dice,rolls,seedOf,parse,middle,strolled} from './shared-people-rules.js'
import {noteOf,mine,busy,known,keysHere,lateFor,tellTaken,whereIs,take,update,letGo,finish,hitBy,lay,tileAt} from './shared-people.js'
import {ping,blip} from './sound.js'
import {toast} from './hud.js'
import {releaseMouse} from './input.js'
import {G,p,w,ui,stats,net,town,outside,onSetup,onFrame,onUi,onKey,onPrompt,ask,testApi,distance,down,groundUnder,inTime,seldom} from './game.js'
import {earn} from './earn.js'
import {task} from './screen.js'

// see: metres they are drawn from, keep: until they are let go of; most: how many at once (more than ever stand so near, so that no page leaves out one another page has); rest: s between two helped.
const see=110,keepTo=150,most=12,rest=45
let n=0,t=null,own=null,line=null,look=0,rested=0
const cast=new Map() // by key: the residents on this page; null where nobody stands
const later=new Map() // by key: "not now" said, until then no prompt
helps.care=()=>!!own
const say=(c,text)=>c.need.who+': „'+text+'“'

// Who stands at the place of this key, from the streets and houses of its own tile alone (not what
// may stand there on one page only, as a parked scooter): the need whose turn it is, or the next one that has room there.
// B2258: they always stand on the same spot; where the cat hides and whose door is home is another each time.
// B1982: in steps, the resident in loose till he is done and hung up whole: he took 5 ms and more of one picture on a console.
function* cast1(k,loose){
  const seed=seedOf(k),{cx,cz,n}=parse(k),q=middle('c',cx,cz),tile=tileAt(q.x,q.z),spotOf=placeAt(cx,cz)
  if(!tile)return // gone since he was asked for: undefined, not known yet
  if(!spotOf)return null
  const ok=roomIn(tile)
  for(const kind of troublesAt(spotOf,n)){
    const who=needs.some(q=>q.kind===kind)&&personAt(spotOf,n,kind)
    if(!who)continue
    const need=needOf(kind,who),own=rolls(seed),same=dice(seedOf('c'+cx+','+cz),20);let first=true
    const spot=place(need,tile.ways,q.x,q.z,()=>first?(first=false,same):own(),ok,0,stray,kind==='home'?doorsOf(tile):[])
    if(spot){yield;return build(k,need,spot,seed,yield* residentSteps(loose,kind,need.look))}
    if(late())yield
  }
  return null
}
const lift3=q=>town.height(q.x,q.z)
// The resident, with a "?" while nobody helps and a heart after.
function build(k,need,{at,goal=null,spots=[]},seed,made){
  const c={k,need,at:{...at},goal,spots,a:dice(seed,5)*6.28,props:[],got:0,rec:undefined,end:null}
  c.fig=group(outside,at.x,lift3(at),at.z,c.a)
  c.fig.body=resident(c.fig,need,made)
  // B1920: struck down, they lie there for a while; the help waits until they are up and asked again.
  folk(c.fig,{name:need.who,model:c.fig.body,role:true,lines:['Oh, aitäh küsimast!','Ilus ilm täna, kas pole?','Ole sa tänatud, tubli inimene.'],hit:hitBy(k,c.fig)})
  c.mark=sign(c.fig,'?',0,2.45,0,.42,.5,'#ff5469','#ffffff',true)
  c.props=spots.map((i,m)=>{
    const g=group(outside,i.x,lift3(i),i.z,0)
    if(need.kind==='cat'){animal(g,'cat',1);sign(g,need.cat,0,.9,0,.7,.24,'#fff3b0','#3a2a08',true)}
    else orb(g,[0xe23b3b,0xf4f4f0,0xb07a3c][m%3],0,.12,0,.22,.22,.22)
    return g
  })
  return c
}
// B1796: the own door is marked, so one sees which house it is. Only for the one who takes him there.
function marked(c,on){
  if(c.need.kind!=='home'||!!c.door===on)return
  if(c.door){dispose(c.door);c.door=null}
  else{const g=c.door=group(outside,c.goal.x,lift3(c.goal),c.goal.z,0);sign(g,c.need.whose+' kodu',0,2.75,0,1.9,.36,'#122c43','#ffffff',true)}
}
function clear(c){
  if(own===c){own=t=null}
  dispose(c.fig);for(const o of c.props)dispose(o);marked(c,false);cast.set(c.k,null)
}
// Where they are on this page's screen now, for whoever is told.
const where=c=>()=>({...t?.carried?{x:p.x,z:p.z}:c.at,m:(t?.carried?1:0)|c.got<<1})
const goalOf=c=>c.goal?c.need.kind==='home'?[c.goal.x,c.goal.z,c.goal.nx,c.goal.nz]:[c.goal.x,c.goal.z]:undefined
function talk(c){
  if(t||busy(c.k)||noteOf(c.k)?.gone)return
  releaseMouse();blip()
  const help=back=>()=>{
    if(busy(c.k))return tellTaken(c.k,c.need.who)
    take(c.k,c.at,{where:where(c),...c.goal&&{g:goalOf(c)},m:c.got<<1,
      ok(){own=c;t=accept({...begin(c.need,c.at,{goal:c.goal,spots:c.spots})});t.items.forEach((i,m)=>{i.got=!!(c.got>>m&1)});marked(c,true);if(back)lift();else toast(say(c,'Aitäh, et peatusid!'))},
      no(){if(busy(c.k))tellTaken(c.k,c.need.who);else toast(c.need.who+' ei vaja enam abi')}})
  }
  ui.choose(c.need.who,c.need.lines.join('\n'),[
    ...c.need.kind==='home'?[['Saadan jala',help(false)],['Võtan selga',help(true)]]:[['Aitan',help(false)]], // B1797
    ['Mitte praegu',()=>{later.set(c.k,G.elapsed+20);toast(say(c,c.need.later))}],
  ])
}
// B1797: the lost one on the player's back: no vehicle (the prompt below holds E) and no gun while he rides there.
let health=null
function lift(){
  if(!canCarry(t)||t.carried)return
  t=shoulder(t);w.fists=true;G.aimHeld=G.fireHeld=false;health=w.stats?.health??null
  toast(say(own,own.need.say.up));update(own.k)
}
function drop(text){
  if(!t?.carried)return
  t=putDown(t,p,p.a);own.at=t.at;own.fig.position.set(t.at.x,lift3(t.at),t.at.z)
  if(text)toast(say(own,text))
  update(own.k)
}
// No longer this player's: they wait there for somebody else.
function part(text){
  const c=own
  if(!c)return
  if(t.carried)drop()
  letGo(c.k,c.at,{m:c.got<<1});marked(c,false);later.set(c.k,G.elapsed+20);own=t=null
  if(text)toast(text)
}
// Given up from the HUD or with U: a neutral word and they wait on alone.
function quit(){
  if(!own)return false
  part(say(own,own.need.later)+' · abi jäi pooleli');return true
}
// Everybody near by sees the thanks; the one who helped, once the note says so, is paid.
function thank(c,r){
  if(c.end!==null)return
  c.end=r.gone;c.from=own===c?t.at:{x:r.x,z:r.z};c.mark.visible=false
  for(const o of c.props)o.visible=false
  if(own===c){
    const sum=reward(t);earn(stats,sum,'care');ping();n++
    toast(say(c,c.need.thanks)+' · +€'+sum);marked(c,false);own=t=null;rested=G.elapsed+rest
  }
  if(net.now()-r.gone<3000)sign(c.fig,'♥',0,2.45,0,.5,.5,'#ff5469','#ffffff',true)
}

onSetup(()=>{
  line=document.createElement('div');line.id='care';line.hidden=true
  line.innerHTML='<span></span><button type="button"><kbd>U</kbd>Loobu</button>'
  line.querySelector('button').onclick=e=>{e.currentTarget.blur();quit()}
  task(line,'care')
})
// Not while riding: U there buys turbo (rides.js).
offer('KeyU',()=>own&&!w.game&&!p.ride&&'Loobu ülesandest')
onKey(53,e=>e.code==='KeyU'&&!w.game&&!ui.modal&&!p.ride&&quit())
// After the pickups, before rides, the office and street talk.
onPrompt(76.7,()=>{ // B1797: before rides (80, 180), so E puts him down instead of getting in; a bus (busride.js 50, 60) puts him down below
  if(!own||isDown(own.fig)||!canCarry(t)||w.game||p.ride)return false
  if(t.carried)return ask('E','Pane '+t.need.who+' maha',()=>drop(own.need.say.down),true)
  return distance(t.at)<reach&&ask('E','Võta '+t.need.who+' selga',lift)
})
// Calls out to this player: free, up, and not right after somebody else was helped.
const asks=c=>!own&&!helps.favour()&&c.end===null&&!busy(c.k)&&!isDown(c.fig)&&lateFor(c.k)<0&&G.elapsed>=rested
onPrompt(77,()=>{
  if(own||w.game||p.ride||p.room!=='city')return false
  for(const c of cast.values()){
    if(!c||c.end!==null||distance(c.at)>=reach||isDown(c.fig))continue
    if(busy(c.k))return ask('E','Räägi · '+c.need.who,()=>tellTaken(c.k,c.need.who))
    if(asks(c)&&!(later.get(c.k)>G.elapsed))return ask('E','Räägi · '+c.need.who+' vajab abi',()=>talk(c))
  }
  return false
})
// Twice a second: who is near enough to be there, the nearest few.
function gather(){
  const here=new Set(keysHere('c',see))
  for(const r of known('c'))if(!r.gone&&(r.by||net.now()-r.at<150e3)&&distance(r)<see)here.add(r.k)
  const gone=k=>{const r=noteOf(k);return r?.gone&&net.now()-r.gone>12000}
  const room=most-[...cast.values()].filter(Boolean).length
  for(const [k,c] of cast)if(!here.has(k)&&(!c||c!==own&&distance(c.at)>keepTo)){if(c)clear(c);cast.delete(k)}
  // B1732: one square a frame: to find a place among the houses and make a figure takes some 8 ms. B1982: in steps (casting).
  for(const k of here)if(!cast.has(k)&&room>0&&!gone(k)){
    const {cx,cz}=parse(k),q=middle('c',cx,cz);if(!tileAt(q.x,q.z))continue
    const favour=favourOf(k);if(favour===undefined)continue // not known yet
    if(favour){cast.set(k,null);look=0} // B1795: this one asks for one of the favours of favours-rules.js instead
    else{const loose=new T.Group();casting={k,loose,steps:cast1(k,loose)}}
    break
  }
}
let casting=null
const uncast=()=>{if(casting){dispose(casting.loose);casting=null}}
onFound(()=>{look=0})
const turn=sharer(.3),steps=sharer(1) // B1982
onFrame(246,dt=>{
  if(w.game||p.room!=='city'){
    if(own)part('Abi jäi pooleli')
    for(const [k,c] of cast){if(c)clear(c);cast.delete(k)}
    return uncast()
  }
  if(!casting&&G.elapsed>=look&&turn.may()){const t=performance.now();look=G.elapsed+.5;gather();turn.done(performance.now()-t)}
  if(casting){
    let q=null
    try{q=work(steps,casting.steps,1.5)}catch(e){uncast();throw e}
    if(q){if(q.value!==undefined){cast.set(casting.k,q.value);look=0}uncast()}
  }
  let any=false
  for(const c of cast.values())if(c){any=true;live(c,dt)}
  if(!any&&!casting)return inTime(look-G.elapsed)
},{turn:()=>!own&&apart(cast.values(),p.x,p.z)})
function live(c,dt){
  const r=noteOf(c.k),fig=c.fig,was={...c.at}
  if(own===c&&!mine(c.k)&&!r?.gone){ // struck down, or the connection was away too long
    if(t.carried){t=putDown(t,p,p.a)}
    marked(c,false);own=t=null;toast('Abi jäi pooleli · '+c.need.who+(r?.ev?.some(e=>e[0]==='h')?' on pikali':' ootab'))
  }
  if(r!==c.rec){ // news of them
    c.rec=r
    if(r&&own!==c){
      const g=r.g
      if(g?.length>1&&c.goal)c.goal={x:g[0],z:g[1],nx:g[2]||0,nz:g[3]||0}
      if(!(r.m&1)&&(!r.by||Math.hypot(r.x-c.at.x,r.z-c.at.z)>3))c.at={x:r.x,z:r.z}
      c.got=(r.m||0)>>1
    }
    if(r)lay(c.k,fig)
  }
  if(r?.gone){
    thank(c,r)
    const s=(net.now()-c.end)/1000,home=c.need.kind==='home'
    const at=home?enter(c.from,c.goal,s):c.from
    if(!at||s>(home?12:4))return clear(c)
    c.at=at
  }else if(own===c){
    // B1797: a hit, a fall or a ride puts him down; the walk goes on from there.
    if(t.carried){
      const hp=w.stats?.health
      if(down()||p.ride||p.seat||G.passenger||p.swimming||hp!=null&&health!=null&&hp<health)drop(c.need.say.hurt)
      else{health=hp??health;if(!w.fists){w.fists=true;toast(say(c,c.need.say.gun))}}
    }
    if(t.phase==='help')t=step(t,p,dt)
    c.at=t.at
    const got=t.items.reduce((s,i,m)=>s|(i.got?1<<m:0),0)
    if(got!==c.got){c.got=got;update(c.k)}
    if(t.phase==='done'){if(!(c.told>G.elapsed)){c.told=G.elapsed+1;finish(c.k,t.at)}}
    else if(abandoned(t,p)||distance(t.at)>220)return part(say(c,'Ah, küll ma ise hakkama saan.'))
  }else if(r?.by){
    const q=whereIs(r.by)
    if(q&&(r.m&1))c.at={x:q.x,z:q.z}
    else if(q&&walks(c.need))c.at=follow(c.at,q,dt,c.need.kind==='cross'?1:piggy.walk)
  }else if(lateFor(c.k)>0&&net.now()-(r?.at??0)>60e3){ // their time is up: off along the street
    const s=c.off??=net.now(),at=strolled(c.offAt??={...c.at},c.a,net.now()-s)
    if(net.now()-s>OFF*1000)return clear(c)
    c.at=at
  }
  c.mark.visible=!isDown(fig)&&asks(c)
  c.props.forEach((o,i)=>{o.visible=c.end===null&&!(c.got>>i&1)})
  const on=own===c?t.carried&&p:r?.by&&!r.gone&&(r.m&1)&&whereIs(r.by)
  fig.userData.carried=!!on // jostle.js: he does not push whoever carries him
  if(on){
    const sx=Math.sin(on.a),sz=Math.cos(on.a)
    fig.position.set(on.x+sx*piggy.back,(on.y??lift3(on))+piggy.up,on.z+sz*piggy.back)
    poseResident(fig,G.elapsed,-sx*1e-3,-sz*1e-3);fig.rotation.set(0,fig.rotation.y,0);fig.rotateX(-piggy.lean) // leaning on the shoulders
    return
  }
  if(fig.rotation.x||fig.rotation.z)fig.rotation.set(0,fig.rotation.y,0)
  fig.position.set(c.at.x,groundUnder(c,c.at.x,c.at.z),c.at.z)
  // Standing they look at whoever helps, or at the nearest player.
  let dx=c.at.x-was.x,dz=c.at.z-was.z
  if(Math.hypot(dx,dz)<1e-4&&c.end===null){const q=r?.by&&whereIs(r.by)||nearest(c.at);dx=q.x-c.at.x;dz=q.z-c.at.z}
  poseResident(fig,G.elapsed,dx,dz)
}
// The same player for every page: the nearest of all.
function nearest(at){
  let best=p,d=distance(at)
  for(const q of w.others){const e=Math.hypot(q.x-at.x,q.z-at.z);if(e<d||e===d&&q.id<net.id){d=e;best=whereIs(q.id)||q}}
  return best
}
// B1797: a little slower with him on the back (after uphill.js 223, powers.js 224 and grab.js 225).
onFrame(226,()=>{if(!t?.carried)return seldom;G.pace=(G.pace??1)*piggy.pace})
onUi(310,()=>{
  if(!line)return
  const text=w.game?'':status(t,p)
  line.hidden=!text
  if(line.firstChild.textContent!==text)line.firstChild.textContent=text
})
about('care',{to:()=>t&&(t.goal||t.at)})
testApi({care:{
  get task(){return t},get n(){return n},needs,
  // The residents here: key, who, place, who helps.
  get list(){return [...cast.values()].filter(Boolean).map(c=>({k:c.k,who:c.need.who,kind:c.need.kind,x:c.at.x,z:c.at.z,y:c.fig.position.y,by:noteOf(c.k)?.by||0,down:isDown(c.fig),asks:asks(c),carried:!!(noteOf(c.k)?.m&1),end:c.end!==null,goal:c.goal,items:c.spots,got:c.got}))},
  talk:k=>talk(cast.get(k)),quit,lift,drop,rest(){rested=0},line:()=>line.hidden?'':line.firstChild.textContent,prompt:()=>G.action?.label,
}})
