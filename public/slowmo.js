// B1171 (M103): slow motion for a moment on your own screen (slowmo-rules.js): a crash at speed, a blast close by,
// being knocked out or killed. main.js runs each frame's time at G.slow, so everything here (traffic, people, the
// player, the effects) slows alike; nothing is sent and the others play on at full speed.
import {moment,speed,length,look,frameSpeed} from './slowmo-rules.js'
import {knocked} from './fists.js'
import {fxLevel} from './hitfx.js'
import {G,onFrame,onSetup,testApi,net,p,w} from './game.js'

const calm=matchMedia('(prefers-reduced-motion:reduce)'),log=[]
let now=null,last=-Infinity,was=false
const clock=()=>performance.now()/1000
// rides.js (a crash) and weapons-play.js (a blast) call it through w.slowmo, so they need not import this module.
export function slow(kind,value){
  const at=clock(),m=moment(kind,value,{level:fxLevel(),reduced:calm.matches,game:!!w.game,since:at-last})
  if(!m)return false
  now={...m,start:at};last=at;log.push({kind,value,scale:m.scale,at});if(log.length>10)log.shift()
  return true
}
onSetup(()=>{w.slowmo=slow})
// First in the frame: the speed for the next one, and a moment as the player goes down.
onFrame(3,()=>{
  const out=p.dead>0||knocked(p,net.now())
  if(out&&!was)slow('down')
  was=out
  const t=now?clock()-now.start:0
  // B1636: a hit-stop (G.hitStop, hitfx.js) holds it at 5 % for its length; the colours drain only for a moment.
  G.slow=frameSpeed(now,t,(G.hitStop||0)-clock())
  G.slowLook=look(now?speed(now,t):1)
  if(now&&t>=length(now))now=null
})
testApi({slowmo:{slow,get speed(){return G.slow??1},get on(){return !!now},log,reset(){last=-Infinity;now=null}}})
