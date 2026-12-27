// B1194 (M127): fire engines to the burning wrecks (rescue-rules.js; the fires are blaze.js's). B1790: the engine comes from
// the nearest fire station and is one for everybody (callout.js): the page of the player with the lowest number near the
// fire sends it, the others hear of it, and each page lets it put out its own copy of the fire.
import {puff} from './puffs.js'
import {burning,douse} from './blaze.js'
import {toast} from './hud.js'
import {G,onFrame,testApi,p,w,net,floor,seldom} from './game.js'
import {wants,lead,patience,reach,spray,jet,along,drift,out,most} from './rescue-rules.js'
import {live,send} from './callout.js'
import {mine} from './callout-rules.js'

const v={sent:0,doused:0,drops:0,get engines(){return live().filter(c=>c.kind==='fire')}}
let next=0
onFrame(507,dt=>{
  const fires=burning()
  if(!fires.length)return seldom
  const now=G.elapsed,engines=live().filter(c=>c.kind==='fire')
  for(const c of engines){
    if(!c.fire){
      const f=fires.find(f=>!f.engine&&Math.hypot(f.x-c.x,f.z-c.z)<6)
      if(f){c.fire=f;f.engine=c;c.due=0;if(Math.hypot(f.x-p.x,f.z-p.z)<60)toast('Fire engine on its way')}
    }
    const f=c.fire,at=net.now()/1000-c.t0-c.come.seconds
    if(!f||at<0)continue
    if(at>=spray){if(!c.done){c.done=true;douse(f,out);v.doused++}continue}
    // Water from the nozzle over the cab, in an arc on to the fire.
    const q=c.g.position,l=Math.hypot(f.x-q.x,f.z-q.z)||1,ux=(f.x-q.x)/l,uz=(f.z-q.z)/l,y=floor(f.x,f.z)
    c.due+=jet*dt
    for(;c.due>=1;c.due--,v.drops++){
      const s=Math.random()**.8,[x,yy,z]=along(s,q.x+ux*2,q.y+3.1,q.z+uz*2,f.x,y+.9,f.z)
      puff('spray',x,yy,z,ux*drift,uz*drift,.7+s*.6)
    }
  }
  if(w.game||p.room!=='city'||now<next||engines.length>=most)return
  for(const f of fires)if(wants(f,p.x,p.z,now)&&(now-f.time>=lead+patience||mine(net.id,f.x,f.z,w.others,reach))){
    // Not now when somebody looks wherever it could come from: asked again a moment later.
    next=now+.4
    if(send('fire',f))v.sent++
    break
  }
})
testApi({rescue:v})
