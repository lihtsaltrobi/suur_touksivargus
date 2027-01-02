// B1782: the walk over the arch of Tartu's Kaarsild. Who gets over it from foot to foot has it counted in the statistics (I), the
// first time with a word and a little reputation. Mostly nobody minds; now and then an officer comes to the foot of the
// arch ahead: a word the first time, a small fine for whoever was told a short while ago. As with the MUPO's fines
// (mupo-fines.js) the walker's own page decides and shows the officer, peaceful mode is left alone, and whoever is gone
// before the officer reaches them has got away. Rules: kaarsild-rules.js.
import {figure,dispose} from './art.js'
import {dress} from './patrol.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {headingTo} from './facing.js'
import {approach} from './police.js'
import {mayGo,unwatched} from './callout.js'
import {inside} from './shapes.js'
import {datum} from './streets.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,testApi,p,w,stats,net,town,outside,floor,deed,afar} from './game.js'
import {centre,long,world,onArch,walk,minded,police,words} from './kaarsild-rules.js'
import {sayOver} from './chats-bubble.js'

const state={from:0,at:0,top:false},half={half:.4,wide:.4,high:1.9},stand=1.9,near=3.5,giveUp=45
let warned=null,officer=null,due=null,last=''
const roll=()=>Math.random()
let dice=roll
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function say(o,text){
  if(o.said)dispose(o.said)
  o.said=text?sayOver(o.actor,text,0,2.6,0):null
}
// Where an officer may come from: out of sight, on open ground 30 to 55 m past an end of the bridge, the one ahead first.
function origin(side){
  for(const s of [side,-side])for(const far of [30,42,55])for(const v of [0,-9,9]){
    const q=world(s>0?long+far:-far,v),y=floor(q.x,q.z)
    if(town.water(q.x,q.z)||G.solids.some(b=>inside(b,q.x,q.z,.5)))continue
    if(unwatched({x:q.x,y,z:q.z,a:0},half))return {...q,y,side:s}
  }
  return null
}
function come(){
  const from=origin(due.side)
  if(!from)return
  const actor=figure(outside,3);actor.position.set(from.x,from.y+.1,from.z);dress(actor,'POLITSEI')
  folk(actor,{name:'Politseinik',lines:['Kaar on vaatamiseks, tee on all.','Ilus sild, eks? Alt vaadates.']})
  const foot=world(from.side>0?long+stand:-stand,1.4)
  officer={actor,kind:due.kind,foot,home:from,since:G.elapsed,done:false,said:null,look:0};due=null
}
function leave(o){o.done=true;o.until=G.elapsed+4}
function meet(o){
  if(o.kind==='fine'){
    const fine=Math.min(police.fine,Math.max(0,stats.money))
    stats.money-=fine;net.update();last=words.fine(fine)
  }else{warned=net.now();last=words.warning}
  toast(last);sound.blip();say(o,o.kind==='fine'?'Trahv €'+police.fine:'Kaarel ei turnita!');leave(o)
}
function patrol(dt,free){
  const o=officer,q=o.actor.position,up=p.y-floor(p.x,p.z,q.y+1)>1
  if(isDown(o.actor)){leave(o);return} // whoever lies on the ground fines nobody
  let to=o.home
  if(!o.done){
    // To the foot of the arch, and from there to whoever has come down near it.
    const met=!up&&flat(p,o.foot)<16
    to=met?p:o.foot
    if(!free||flat(p,o.foot)>long+25||G.elapsed-o.since>giveUp)leave(o)
    else if(met&&flat(p,q)<near&&Math.abs(p.y-q.y)<2)meet(o)
    else if(up&&!o.said&&flat(q,o.foot)<6)say(o,words.told)
  }else if(o.said&&G.elapsed>o.until)say(o,'')
  const left=flat(to,q),wait=o.done&&G.elapsed<o.until-1.5
  if(left>.3)o.actor.rotation.y=headingTo(q,wait||left<1.2&&!o.done?p:to)
  if(!wait&&left>(to===p?1.6:.4))approach(q,headingTo(q,to),Math.min(left,dt*(o.done?1.5:3.4)),G.walls)
  q.y=floor(q.x,q.z,q.y)+.1
  stepNpc(o.actor,G.elapsed)
  if(o.done&&G.elapsed>o.until&&(flat(q,p)>140||mayGo(o,{x:q.x,y:q.y,z:q.z,a:o.actor.rotation.y},half))){dispose(o.actor);officer=null}
}
onFrame(325.5,dt=>{
  if(!officer&&!due&&Math.abs(p.x-centre.x)+Math.abs(p.z-centre.z)>140){state.from=0;return afar(Math.hypot(p.x-centre.x,p.z-centre.z),140)}
  const free=p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.chill&&!(p.dead>0),now=net.now()
  if(officer)patrol(dt,free)
  else if(due){if(!free||G.elapsed>due.until)due=null;else if(G.elapsed>due.look){due.look=G.elapsed+.4;come()}}
  const spot=p.room==='city'&&!w.game&&!p.ride&&!p.swimming?onArch(p.x,p.z,p.y+datum):null
  if(!spot&&!state.from)return
  const what=walk(state,spot,now)
  if(what==='top'&&free&&!officer&&!due){
    const kind=minded(dice(),now,warned)
    if(kind)due={kind,side:-state.from,look:0,until:G.elapsed+12}
  }
  if(what==='over'){sound.ping();deed('kaarsild')}
})
testApi({kaarsild:{state,get officer(){return officer&&{kind:officer.kind,done:officer.done,x:officer.actor.position.x,y:officer.actor.position.y,z:officer.actor.position.z}},
  get due(){return due&&{...due}},line:()=>last,roll(v){dice=v==null?roll:()=>v},get warned(){return warned},forget(){warned=null}}})
