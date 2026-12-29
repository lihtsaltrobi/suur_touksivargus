// B2222: counts the way one goes, by foot and by each kind of vehicle (travel-rules.js), into the statistics (stats.js).
import {G,p,w,cab,onFrame,down,testApi} from './game.js'
import {meter,wayOf} from './travel-rules.js'
import {active} from './cutscene.js'
import {travelled} from './stats.js'

const EVERY=20 // seconds between writes into the player's book; it is also written when one gets in or out
const go=meter(),gone={},state={}
let since=0,before=''
function put(){
  since=0
  travelled(gone)
}
onFrame(904,dt=>{
  const s=state
  s.out=!!w.game||p.room!=='city';s.still=down()||!!G.rescue||!!G.filming||active()
  s.passenger=G.passenger;s.cab=cab?.riding;s.flight=G.flight;s.heli=G.heli;s.boat=G.boat;s.seat=p.seat?.type;s.ride=p.ride;s.swimming=p.swimming;s.moving=p.moving;s.deck=p.deck
  const way=wayOf(s),d=go(way,p.x,p.z,dt)
  if(d)gone[way]=(gone[way]||0)+d
  since+=dt
  if(since>EVERY||way!==before&&since>3){before=way;put()}
})
globalThis.document?.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='hidden')put()})
testApi({travel:{gone,put}})
