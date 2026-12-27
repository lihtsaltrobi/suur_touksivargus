// B1617: the casino's song. While Õnneratas Kasiino comes up on a big screen (ads.js, ad-sites-rules.js) within reach
// of the player, a short made-up jingle plays from the screen once (ads-rules.js JINGLE, singing): a few square-ish
// notes through the street bus of sound.js, so it follows the game's volume and mute and is dull from inside a car.
import {outside} from './sound.js'
import {citySeconds} from './clock.js'
import {JINGLE,jingleLevel,singing,SCREEN} from './ads-rules.js'
import {onFrame,p,net,town,seldom,inTime} from './game.js'

let last=-1,next=0
function sing(level){
  const out=outside()
  if(!out)return
  const {ctx,master}=out,t0=ctx.currentTime+.05,bus=ctx.createGain()
  bus.gain.value=.16*level;bus.connect(master)
  for(const [semi,at,len] of JINGLE.notes){
    const o=ctx.createOscillator(),g=ctx.createGain(),t=t0+at
    o.type='square';o.frequency.value=440*2**(semi/12)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.02);g.gain.exponentialRampToValueAtTime(.01,t+len)
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+len+.05)
  }
  setTimeout(()=>bus.disconnect(),2600)
}
onFrame(519,()=>{
  if(p.room!=='city')return seldom
  if(performance.now()<next)return inTime((next-performance.now())/1000)
  next=performance.now()+250
  const seconds=citySeconds(net.now(),net.epoch)
  let best=null,d=JINGLE.reach
  for(const t of town.tiles.values()){
    if(Math.abs(t.x-p.x)>200||Math.abs(t.z-p.z)>200)continue
    for(const s of t.ads||[])if(s.kind==='screen'){const e=Math.hypot(s.x-p.x,s.z-p.z);if(e<d){d=e;best=s}}
  }
  if(!best||!singing(best,seconds,last))return
  last=Math.floor(seconds/SCREEN)
  sing(jingleLevel(d))
})
