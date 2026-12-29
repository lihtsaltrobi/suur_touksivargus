// B2141: feeds the controller's motors with what the player drives and feels (rumble-rules.js); rumble.js mixes and sends. Without a
// controller, or with its shaking set to nothing, a picture costs one look at that.
import {vehicles} from './motion.js'
import {G,onFrame,p,w,stats,testApi} from './game.js'
import {pad,first,feel,pulse,setPower} from './rumble.js'
import {lasting,gearChange,beat,beats,NONE,jolt,blow} from './rumble-rules.js'
import {ground} from './passing.js'
import {rumbleAmount} from './camera-settings.js'

const now=[0,0,0,0]
let d=0,t=0,gear=null,y=0,rise=0,rest=0
const standing=[0,0,0,0]
onFrame(480,dt=>{
  const power=rumbleAmount();setPower(power)
  if(!pad.on||!power)return
  const was=t;t+=dt
  if(!w.game&&beats(stats.health,was,t))pulse(beat)
  if(G.heli&&!w.game){gear=null;return feel(lasting({blades:true,t},now))}
  if(!p.ride||p.seat||G.passenger||w.game){
    gear=null;y=p.y;rise=0;if(w.game||!ground.shake)return feel(NONE)
    // A tram or a train that goes by is felt in the soles, bogie by bogie.
    standing[0]=ground.shake*(.55+.45*Math.sin(t*19)*Math.sin(t*7.3));standing[1]=ground.shake*.3;return feel(standing)
  }
  const spec=vehicles[p.ride]||{},buttons=first()?.buttons
  d+=Math.abs(p.speed||0)*dt
  // Kerbs, rails and holes: the wheels go up or down all at once.
  const up=p.y-y,j=G.grounded===false?0:jolt(up,rise,p.speed);y=p.y;rise=up;rest-=dt
  if(j&&rest<=0){pulse(blow(j*.6,90));rest=.16}
  // The box: once when it lets go of the old gear, not when one sets off.
  if(!spec.motor&&spec.gears>1&&p.gear!==gear){if(gear>0&&p.gear>0&&Math.abs(p.speed)>3)pulse(gearChange);gear=p.gear}
  feel(lasting({d,t,rough:G.rough||0,speed:p.speed,revs:p.rpm||0,gas:buttons?.[7]?.value||0,brake:buttons?.[6]?.value||0,
    stop:p.speed>0?-(p.ax||0):0,skid:p.skid||0,electric:!!spec.motor||!spec.gears},now))
})
testApi({rumble:{now,get distance(){return d},pulse}})
