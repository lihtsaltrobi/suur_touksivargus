// B2011: a mission on the page: the line of what is to be done now, the marks on the map, what E does, being down and helped
// up, the result. The server runs it (server/mission.mjs); this asks {mission:{…}} and shows what it hears. How a kind of
// work looks in the street is mission-art.js; the party itself is party.js, the list of missions story-book.js. For what comes later:
// told (fn(view, was)) hears of every change: the shared scenes, a step's `scene`, hang on it.
import {about,fit,order} from './goal-rules.js'
import {toast,mapMarks} from './hud.js'
import {damage,callAmbulance} from './wounds.js'
import {shielded} from './takecover-rules.js'
import {shotLine} from './shot-line.js'
import {onFoot} from './crew-job-common.js'
import {M,offWay,cpOf,reachOf} from './mission-rules.js'
import {missionOf,shown,mayBegin} from './missions.js'
import {perks,things} from './perk-rules.js'
import {arts} from './mission-art.js'
import {place} from './resume.js'
import {disembark} from './boats.js' // B2394
import {FIRST,turned} from './mind-rules.js' // B2012
import {helper} from './mission-people.js'
import {staff} from './voice-rules.js' // B2352
import {hear,drawCompanions,companions,bodyOf,nameOf as called,say as spoken,shut,sample} from './mission-cast.js'
import {guarded,guard} from './fists.js'
import {batter} from './blows.js'
import {standing} from './buswalk.js'
import {trickDoes} from './mission-tricks-ui.js' // B2014
import {personIn} from './scene-rules.js'
import {headingTo} from './facing.js'
import * as sound from './sound.js'
import {G,p,w,net,ui,town,stats,outside,cover,distance,floor,down,ask,onPrompt,onFrame,onSetup,onUi,testApi,seldom} from './game.js'
import {task} from './screen.js'

export const now={view:null,debug:false,end:null}
export const told=[]
let m=0,mates=[],scene=null,sceneOf='',bar=null,words=null,button=null,since=0,joinAt=0,fallen=0,asked='',calm=0
const said=[],say=t=>{if(!t)return;said.push(t);if(said.length>30)said.shift();toast(t)}
export const def=()=>now.view&&missionOf(now.view.id)
const part=()=>{const v=now.view;return v&&!v.result&&v.s?def().steps[v.step].do[v.part]:null}
export const running=()=>!!now.view&&!now.view.result
const rec=n=>now.view?.who.find(q=>q.m===n)
export const me=()=>m,mateOf=n=>mate(n),playerOf=n=>n===m?p:mate(n) // B2013
export const inside=()=>running()&&!!rec(m)?.in
export const send=o=>net.online?net.send({pos:p,mission:o}):toast('Pole ühendust')
const act=o=>{const v=now.view;if(v)send({act:{run:v.run,step:v.step,part:v.part,...o}})}
// The party tells whose number is whose (party.js).
export function team(mine,list){m=mine;mates=list}
export const nameOf=n=>n>=FIRST?called(def(),n):n===m?'sina':mates.find(q=>q.m===n)?.name||'kaaslane'
// The figure of a player or a companion, for what they carry.
const body=n=>n>=FIRST?bodyOf(n):n===m?G.actors.get('me'):G.actors.get(mates.find(q=>q.m===n)?.id)
const mate=n=>{const id=mates.find(q=>q.m===n)?.id;return id?w.others.find(q=>q.id===id):null}
const aboard=()=>!!G.passenger?.r.special // B2014
const parked=()=>!!p.ride&&!p.seat&&Math.abs(p.speed||0)<1.5&&!w.game&&!down()
const cab=()=>!!def()?.owner&&parked() // B2109: in the cab of a lorry that stands
const free=()=>!w.game&&(onFoot(p)||aboard())&&!G.heli&&!G.boat&&!down()
export const join=()=>send({join:true}),leave=()=>send({out:true})
export const start=id=>send({start:id})

// ---- What each kind says and what E does in it. line: after the part's own words; prompt: true when it asked for something.
const near=(list,r)=>{let best=-1;list.forEach((o,i)=>{if(!o)return;const d=distance(o);if(d<=r){r=d;best=i}});return best}
const secs=ms=>Math.max(0,Math.ceil(ms/1000))+' s'
const does={
  reach:{line:(s,d)=>d.all&&s.in.length?s.in.length+' kohal':''},
  carry:{
    load:(s,m,d)=>d.load&&s.items.some(t=>t[2]===m)?d.load:1, // B2109
    line:(s,d)=>[s.items.length>1?s.items.filter(t=>t[3]).length+'/'+s.items.length:'',d.gentle&&s.items.some(t=>t[2]===m)?'ära jookse':''].filter(Boolean).join(' · '),
    prompt(s,d){
      if(s.items.some(t=>t[2]===m))return false
      const i=near(s.items.map(([x,z,by,home])=>by||home?null:{x,z}),3)
      return i>=0&&ask('E','Võta '+(d.items[i].name||d.name),()=>act({do:'take',i}))
    }
  },
  hold:{line(s,d){const on=s.on.indexOf(m),left=i=>secs(s.full-s.ms[i]-(s.on[i]?net.now()-s.at:0));return on>=0?left(on):s.ms.length>1?s.ms.filter(ms=>ms>=s.full).length+'/'+s.ms.length:secs(s.full-s.ms[0])}},
  wave:{line:s=>'püsti '+s.hp.filter(h=>h>0).length+'/'+s.hp.length},
  escape:{line:s=>s.free?'veel '+secs(s.secs*1000-(net.now()-s.free)):''},
  // B2012: opponents with minds of their own (mission-foes.js).
  fight:{line:s=>[s.blows>net.now()&&s.hp.some(h=>h>0)?'löövad '+secs(s.blows-net.now())+' pärast':'','püsti '+s.hp.filter(h=>h>0).length+'/'+s.hp.length].filter(Boolean).join(' · ')}, // B2352: blows
  sneak:{line:s=>s.hot?'valvur on kannul, raputa ta maha':''},
  chase:{
    line:(s,d)=>[s.free&&!d.to?'veel '+secs(s.secs*1000-(net.now()-s.free)):'',s.left?'kaste '+s.left:'',s.asked?'paluti peatuda '+s.asked+'/'+s.most:''].filter(Boolean).join(' · '),
    // B2014: from a vehicle on the move, driver or passenger; standing still E gets out as ever.
    prompt:s=>s.left>0&&!!(p.seat||p.ride&&Math.abs(p.speed||0)>5)&&ask('E','Lükka kast maha · '+s.left,()=>act({do:'drop'}))
  },
  use:{
    line:s=>{const t=s.spots.find(t=>t[0]===m);return t?'käib':s.spots.length>1?s.spots.filter(t=>t[2]).length+'/'+s.spots.length:''},
    prompt(s,d){
      if(s.spots.some(t=>t[0]===m))return false
      const i=near(s.spots.map(([by,,done],i)=>by||done?null:d.spots[i]),d.r??2.5)
      return i>=0&&ask('E',d.verb,()=>act({do:'use',i}))
    }
  },
  choose:{
    line:s=>s.lead&&s.lead!==m?'otsustab '+nameOf(s.lead):s.until?secs(s.until-net.now()):'',
    prompt:(s,d)=>!(s.lead&&s.lead!==m)&&ask('E',s.votes[m]===undefined?'Vali':'Muuda valikut',()=>vote(d))
  },
  ...trickDoes({act,say,m:()=>m,run:()=>now.view?.run,near,here:d=>part()===d,whose:who=>whose(who),face:o=>face(o),name:who=>personIn(def(),who).name,mate:n=>nameOf(n)}) // B2014
}
function vote(d,sudden=false){
  const v=now.view,here=()=>now.view?.run===v.run&&part()===d
  ui.choose(def().title,d.text,d.options.map((o,i)=>v.s.no?.includes(i)?null:[o.text,()=>{if(here())act({do:'choose',i})}]).filter(Boolean),{here:true,sudden})
}

// ---- What the server says.
function got(o){
  if('debug' in o)now.debug=o.debug
  if(o.up)up(o.up)
  if('view' in o)changed(o.view)
  if(o.error)say(o.error)
  if(o.shot)shot(o.shot)
  if(o.cast)hear(o.cast)
  if(o.say&&def())spoken(def(),o.say,!!now.view?.talk?.some(q=>q.at<=net.now()&&net.now()<q.to))
  if(o.end){now.end=o.end;sound.ping()}
}
function changed(v){
  const was=now.view;now.view=v
  if(v?.worker){helper(v.worker);staff.woman=v.worker.profile?.model===1} // B2109
  if(v&&v.run!==was?.run)now.end=null
  if(running()&&!rec(m)?.in&&(!was||was.run!==v.run||was.who.find(q=>q.m===m)?.in))joinAt=performance.now()
  const key=v&&!v.result?v.run+'/'+v.step+'/'+v.part+'/'+v.try:''
  if(key!==sceneOf){
    scene?.clear();scene=null;sceneOf=key;since=performance.now();does.answer.left();does.doubt.left();if(part()?.see)face(part().see) // see (B2394): what one should have before one's eyes; a mate answered: the question goes
    if(inside()&&was){if(v.run===was.run&&v.try>was.try)say(was.why?'Uuesti! Seekord läheb paremini.':'Kõik said pikali. Sama samm uuesti.');sound.blip()}
  }
  const me=rec(m)
  if(me?.down&&!p.dead&&!w.game&&p.room==='city'){p.dead=p.fall=me.down;stats.health=0} // a page loaded anew still lies there
  if(me?.down)fallen=0
  if(me?.help&&!was?.who.find(q=>q.m===m)?.help)say((nameOf(me.help.by))+' aitab su püsti')
  aim();pins()
  for(const fn of told)fn(v,was)
}
// On their feet again, here or at the checkpoint, or brought to it.
function up(o){
  fallen=0
  if(o.hp){p.dead=p.fall=0;stats.health=o.hp;G.rescue=null}
  if(Number.isFinite(o.x)){
    if(G.passenger){G.passenger.rider=false;G.passenger=null;G.ticket=null} // B2014: out of the tram
    if(G.boat?.lent)disembark({...o,y:floor(o.x,o.z)+.1}) // B2394
    Object.assign(p,{x:o.x,z:o.z,a:o.a||0,y:floor(o.x,o.z)+.1});G.vy=0
    town.update(p.x,p.z,net.now()/1000);place()
  }
  net.update()
}
// 0 health in the city (wounds.js): true when the mission takes care of it. If its server does not agree soon, the
// ambulance comes after all.
const lay=()=>{
  if(!inside()||!now.view.s&&!aboard())return false
  if(aboard()){fallen=performance.now();return true}
  const cp=cpOf(def(),now.view.step),far=[...now.view.go.map(([x,z])=>({x,z})),cp].every(o=>offWay(p,cp,o)>reachOf(def().steps[now.view.step].do[now.view.part]))
  if(far)return false
  fallen=performance.now();return true
}
function shot(o){
  const from=scene?.from?.(o.i),q=o.to===net.id?p:w.others.find(q=>q.id===o.to),d=part()
  if(!q||!d||p.room!=='city'||w.game)return
  const gun=d.kind==='wave'||o.how==='shot'
  if(gun&&from){shotLine(outside,{x:from.x,y:from.y+1.4,z:from.z},{x:q.x,y:(q.y||0)+1.1,z:q.z},90);sound.shot(distance(from))}
  else sound.thud(5)
  if(q!==p||p.chill||cover.on||gun&&from&&shielded(p.hide,p,from))return
  if(o.how==='car'&&p.ride)batter(.2)
  damage(o.how==='blow'&&from&&guarded(p,from)?Math.ceil(o.dmg*guard.share):o.dmg,null,d.name||'Vastane')
}
const hit=(i,k)=>{
  if(!inside())return
  if(p.chill){if(performance.now()-calm>4000){calm=performance.now();say('Rahulikus režiimis ei saa lüüa. Vajuta P.')}return}
  act({do:'hit',i,k})
}

// ---- Where to go: the nearest of the places is the goal, all of them are marks.
const marks=[]
function pins(){
  const v=now.view,list=!inside()?[]:(v.go||[]).map(([x,z])=>({x,z}))
  while(marks.length>list.length){const i=mapMarks.indexOf(marks.pop());if(i>=0)mapMarks.splice(i,1)}
  list.forEach((q,i)=>{if(!marks[i]){marks[i]={color:0xffd34d,icon:'★',label:''};mapMarks.push(marks[i])}Object.assign(marks[i],q,{label:def().title})})
}
function aim(){
  if(w.game)return
  const l=inside()&&!rec(m).down?(now.view.go||[]).map(([x,z])=>({x,z})):[],mine=w.destination?.mission,s=now.view?.s
  const d=part();if(d?.kind==='carry'&&d.to&&s.items.some(t=>t[2]===m))l.splice(0,l.length,d.to)
  const own=l.length&&d&&s?does[d.kind].goal?.(s,d):null;if(own)l.splice(0,l.length,own) // B2394: not the same for everybody
  const o=l.sort((a,b)=>distance(a)-distance(b))[0]
  if(!o){if(mine)w.destination=null;return}
  if(mine&&w.destination.x===o.x&&w.destination.z===o.z)return
  if(!w.destination||mine||performance.now()-since<100)w.destination={x:o.x,z:o.z,label:def().title,mission:true}
}

// ---- The one line. A button only where there is something to press: coming along.
export const joinText='Mine brigaadi juurde'
function line(){
  const v=now.view
  if(!v)return ''
  if(v.result){
    const e=now.end
    if(v.result!=='won')return def().title+' · jäi pooleli'
    if(!e)return def().title+' · tehtud'
    return def().title+(e.done?' · tehtud':' · osaliselt tehtud')+(e.euros?' · €'+e.euros:'')+(e.whole?' · „'+e.whole.title+'“ läbi: €'+e.whole.euros:'')+(e.next?' · '+e.next:'')+(e.ahead?' · sinul ette tehtud':'')+(e.perk?' · uus oskus: '+perks[e.perk].name:'')+(e.thing?' · said: '+things[e.thing]?.name:'')
  }
  const me=rec(m)
  if(!me?.in)return fit('Aita brigaadi · ',def().steps[v.step].text)
  if(v.again&&v.why)return v.why+' Samm algab uuesti.' // B2014
  if(me.down)return me.help?'Oota, '+nameOf(me.help.by)+' aitab su püsti':v.again?'Oota, samm algab uuesti · kõik on maas':'Oota abi, oled maas · '+(mates.some(q=>q.m!==m&&q.id)?'kaaslane saab aidata ':'')+secs(me.down+M.down-net.now())
  const helped=v.who.find(q=>q.help?.by===m)
  if(helped)return 'Aitad: '+nameOf(helped.m)+' · jää lähedale'
  const lies=v.who.find(q=>q.down&&!q.help)
  if(lies)return 'Aita '+nameOf(lies.m)+' püsti · '+secs(lies.down+M.down-net.now())
  if(v.film)return v.film.end-net.now()<700?'':'Oota, teised vaatavad stseeni · '+secs(v.film.end-net.now()) // B2013
  const d=part()
  if(!d)return def().title
  const more=(cab()||def().side&&parked())&&(d.kind==='carry'||d.kind==='use'||d.kind==='hold'&&!d.ride)?'tule autost välja':does[d.kind].line(v.s,d)
  return order(d.text,d.kind==='choose')+(more?' · '+more:'')
}
function hud(){
  if(!bar)return
  if(fallen&&performance.now()-fallen>1500){fallen=0;if(p.dead>0&&!rec(m)?.down)callAmbulance()}
  const text=w.game?'':line();if(bar.hidden!==!text)bar.hidden=!text
  if(!text)return
  if(words.textContent!==text)words.textContent=text
  const b=running()&&!rec(m)?.in;if(button.hidden!==!b)button.hidden=!b
  aim()
  // The choice comes up by itself once; put aside, E brings it back.
  const d=part()
  if(d?.kind==='choose'&&inside()&&(free()||cab())&&!ui.modal&&asked!==sceneOf&&now.view.s.votes[m]===undefined&&!(now.view.s.lead&&now.view.s.lead!==m)&&performance.now()-since>600&&!(def().owner&&unsaid(now.view))){asked=sceneOf;vote(d,true)}
  if(d&&does[d.kind].pop&&inside()&&!now.view.again&&!w.game)does[d.kind].pop(now.view.s,d,sceneOf,free()&&!ui.modal&&performance.now()-since>900) // B2014
}
// B2109: in a story of one's own the question comes when what leads to it has been said; E asks for it at once.
function unsaid(v){const l=v.talk,t=net.now();if(l)for(let i=0;i<l.length;i++)if(l[i].i===v.step&&l[i].k===v.part&&l[i].to>t)return true;return false}
// B2014: turns to whoever asks something, unless one walks.
let turn=null,whose=()=>null
export const setWhose=f=>{whose=f} // mission-talk.js: who => their figure
export const face=o=>{turn=o?{o,till:performance.now()+900}:null}
onFrame(485.3,dt=>{
  if(!turn)return seldom
  if(performance.now()>turn.till||p.moving||p.ride||p.seat||!inside()){turn=null;return}
  const by=turned(headingTo(p,turn.o)-p.a);p.a+=by*Math.min(1,dt*7)
})
onSetup(()=>{
  w.missionFell=lay;w.inMission=()=>!!(inside()||aboard())
  bar=document.createElement('div');bar.id='missionLine';bar.hidden=true;bar.lang='et';bar.setAttribute('role','status')
  words=document.createElement('span');button=document.createElement('button');button.type='button';button.textContent='Mine juurde';button.title=joinText;button.onclick=()=>{button.blur();join()}
  bar.append(words,button);task(bar,'mission')
  net.onMission=got;for(const o of net.missionEarly||[])got(o);net.missionEarly=null
})
onFrame(485.4,()=>{
  const d=part(),v=now.view
  G.load=d&&!w.game&&inside()?does[d.kind].load?.(v.s,m,d)||1:1 // B2014: what one leads or rolls slows the legs (movement.js)
  const on=inside();drawCompanions(on?def():null,net.now(),performance.now()/1000) // B2012: in a room too
  if(!d||w.game||p.room!=='city'){if(scene){scene.clear();scene=null}return on?undefined:seldom}
  (scene??=arts[d.kind]({d,hit,inside,m:()=>m,body,def})).draw(v.s,net.now(),performance.now()/1000,v,m,body)
})
onUi(461.6,()=>hud())
function raiseMate(v){
  for(const q of v.who)if(q.down&&q.m!==m){const o=mate(q.m);if(o&&(aboard()&&o.stand?Math.abs(o.stand.z-(standing()?.z??99)):distance(o))<=M.arm)return q.help?ask('E',q.help.by===m?'Aitad, jää lähedale':nameOf(q.help.by)+' juba aitab',()=>{}):ask('E','Aita püsti: '+nameOf(q.m),()=>act({help:q.m}))}
  return false
}
// B2014: aboard a mission's tram nothing out in the street is within reach, only what the part has.
onPrompt(48.9,()=>{
  if(!aboard()||!inside())return false
  const d=part();if(!down()&&!raiseMate(now.view)&&d&&!now.view.again)does[d.kind].prompt?.(now.view.s,d)
  return true
})
// Before the gangs' jobs (75.6): a mate who lies there first of all.
// B2394: at the helm of a mission's boat, before what the boat itself asks (boats.js 6).
// A swimmer climbs into it too.
onPrompt(5.9,()=>{const d=(G.boat||p.swimming)&&inside()&&!w.game&&!down()&&!now.view.again?part():null,k=d&&does[d.kind];return !!k?.afloat&&!!(G.boat?k.afloat(now.view.s,d):k.prompt(now.view.s,d))})
onPrompt(75.4,()=>{
  if(!inside())return false
  const v=now.view
  if(!free()){const d=part();if(d?.kind==='choose'&&cab()&&!v.again)return does.choose.prompt(v.s,d);if(d&&does[d.kind].cab&&!v.again&&!w.game&&!down()&&(p.ride||p.seat))return does[d.kind].cab(v.s,d);return d?.kind==='chase'&&!!d.crates&&!v.again&&!w.game&&!down()&&(p.ride||p.seat)?does.chase.prompt(v.s):false}
  if(raiseMate(v))return true
  const d=part();return !!d&&!v.again&&(does[d.kind].prompt?.(v.s,d)||false)
})
onPrompt(75.45,()=>{
  if(now.view||!free())return false
  const d=shown(now.debug).find(d=>mayBegin(d,now.debug)&&distance(d.start)<=M.start);return !!d&&ask('E','Alusta: '+d.title,()=>start(d.id))
})
// The same as the button of the line, for a gamepad and the keyboard: the last of all, for half a minute, not at once.
onPrompt(262,()=>{const t=performance.now()-joinAt;return running()&&!rec(m)?.in&&free()&&t>900&&t<30e3&&ask('E',joinText,join)})
about('missionLine',{title:()=>def()?.title,to(){const g=inside()&&now.view.go?.[0];return g?{x:g[0],z:g[1],label:def().title,mission:true}:null},can:()=>running()&&inside(),quit:()=>leave()})
testApi({mission:{get view(){return now.view},get end(){return now.end},get debug(){return now.debug},get m(){return m},inside,start,join,leave,act,hit,send,said:()=>[...said],line:()=>bar.hidden?'':words.textContent,cast:()=>scene?.cast?.()||[],companions,shut,sample}})
