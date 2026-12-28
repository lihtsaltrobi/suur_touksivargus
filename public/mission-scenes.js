// B2013: a mission's shared scene on this page (rules: scene-rules.js, the clock and the votes: server/mission-film.mjs).
// cutscene.js plays it, everybody at the same second by the server's clock, with the party standing in it. Who cannot watch
// (in the air, in a taxi, inside) reads its words. Who comes late or comes back gets the two sentences of toldAt().
import {F,scriptOf,characters,placeOf,lookOf,toldAt} from './scene-rules.js'
import {timeline} from './cutscene-rules.js'
import {play,stop,active,hint} from './cutscene.js'
import {now,told,def,inside,running,me,playerOf,send} from './mission.js'
import {caption,recall} from './mission-talk.js'
import {G,p,w,net,ui,phoneApp,floor,onUi,onSetup,testApi} from './game.js'

let on=null,beat=0,wasIn='' // on: {key, i, at, script, lines, playing, over, voted, line}
const word=o=>send({film:{run:on.run,step:on.i,...o}})
const clock=()=>(net.now()-on.at)/1000
function status(){
  const f=now.view?.film
  if(!on||!f?.votes)return ''
  return on.voted?'Ootad teisi · vahele tahab jätta '+f.votes+'/'+f.need:hint()+' · '+f.votes+'/'+f.need
}
function vote(){if(on&&!on.voted){on.voted=true;word({skip:true})}}
const ids=()=>on.ids
function begin(v){
  const d=def(),f=v.film,s=d.steps[f.i].scene,script=scriptOf(d,f.i)
  on={key:v.run+'/'+f.i+'/'+f.at,run:v.run,i:f.i,at:f.at,s,script,people:characters(d),lines:timeline(script.lines),cast:f.cast,ids:[],playing:false,over:false,voted:false,line:-1};beat=0
}
function end(){
  const mine=on.playing;on=null
  if(mine&&active())stop('over')
  caption('scene','')
}
function start(){
  if(active())stop('cut') // a scene of one's own waits: it plays again later
  if(ui.modal){if(phoneApp.open)phoneApp.toggle();else for(const d of document.querySelectorAll('dialog[open]'))d.close()}
  const {s,script,people,cast}=on,face=lookOf(s),anchor={x:s.at.x,y:floor(s.at.x,s.at.z),z:s.at.z,a:s.at.a}
  const spots=cast.map((m,n)=>({at:placeOf(s,n),face,who:()=>playerOf(m)}))
  on.playing=play(script,anchor,people,reason=>{if(!on)return;on.playing=false;if(reason==='done')on.over=true},{clock,spots,ids,vote,status})
}
told.push(v=>{
  const f=v?.film,mine=running()&&inside(),key=f&&v.run+'/'+f.i+'/'+f.at,sees=mine&&!!f?.who.includes(me())
  if(on&&(!sees||key!==on.key))end()
  if(sees&&!on)begin(v)
  // Into a mission that is on: what has been told before this moment.
  const at=mine?v.run:'';if(at&&at!==wasIn&&!sees)recall(toldAt(def(),v.step,v.chose))
  wasIn=at
})
onUi(461.7,()=>{
  if(!on)return
  const t=performance.now()
  on.ids.length=0;for(const m of on.cast){const q=playerOf(m);if(q)on.ids.push(q===p?'me':q.id)}
  if(t>beat){beat=t+F.beat;word({on:true,...!on.playing&&!on.over&&clock()>1&&{words:true}})}
  if(on.over||on.playing)return
  start()
  if(on.playing){caption('scene','');return}
  // Only the words.
  let i=-1;const c=clock();for(let k=0;k<on.lines.length;k++)if(c>=on.lines[k].from&&c<on.lines[k].to)i=k
  if(i!==on.line){on.line=i;const l=on.lines[i];caption('scene',l?l.text:'',l&&on.people[l.who].name)}
})
testApi({missionScene:{get on(){return on&&{i:on.i,at:on.at,playing:on.playing,over:on.over,voted:on.voted,t:clock()}},status:()=>on?status():''}})
