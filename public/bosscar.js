// B1479: the boss's Põrsas Tšilli in front of the office. Anyone may drive it off, but whoever does is fired
// (employ.js), and once it is left standing anywhere else it is back in its bay half a minute later, for everybody.
import {G,net,p,w,onFrame,testApi,distance,inTime} from './game.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {bossCar,home,rest,astray,parked,fires,blocked} from './bosscar-rules.js'
import {sack,job} from './employ.js'

const key='ride:'+bossCar.id
let was='',since=0,next=0
onFrame(205,()=>{
  // Firing follows getting in, however the car was entered.
  if(fires(was,G.rideId)){
    if(sack()){sound.blip();toast('Võtsid ülemuse auto. Oled vallandatud ja ravikindlustus lõppes.')}
    else toast('Ülemuse auto jälle · vallandatud oled niikuinii')
  }
  was=G.rideId
  if(G.elapsed<next||w.game||p.room!=='city')return inTime(next-G.elapsed)
  next=G.elapsed+1
  const v=net.state[key],driven=G.rideId===bossCar.id||!!v?.owner&&net.players.some(q=>q.id===v.owner)
  if(!astray(v,driven)){since=0;return}
  since||=Date.now()
  // Only a client that has the office around puts it back; the revision check lets one of them win.
  if(Date.now()-since<=rest||distance(home)>=400)return
  // B1479: not into another car parked in the bay; it comes back once the bay is free.
  const cars=Object.entries(net.state).filter(([k])=>k.startsWith('ride:')&&k!==key).map(([,c])=>c)
  if(G.rideId&&G.rideId!==bossCar.id)cars.push({x:p.x,z:p.z})
  if(blocked(cars))return
  since=0;net.change({[key]:parked()})
})
testApi({bosscar:{home,id:bossCar.id,job,get ride(){return net.state[key]||null}}})
