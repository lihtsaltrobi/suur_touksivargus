// B1169 (M101): the bodies of players give with a blow or a bullet (hit-react-rules.js). Blows reach every client
// as strikes (melee.js calls struck), the shots of others as events, one's own shots from weapons-play.js (shot);
// sync.js swings the torso by the spring. Passers-by keep their own reel (movement.js contacts, B1554) and the
// police their flinch (B1046).
import {kick,blow,bullet,rest} from './hit-react-rules.js'
import {moves,reach,guarded,evading,dodgeSlack} from './fists.js'
import {G,onEvent,p,w,net,testApi} from './game.js'

const who=id=>id===net.id?p:w.others.find(q=>q.id===id)
function push(id,dx,dz,power){
  const o=G.actors.get(id===net.id?'me':id),q=who(id)
  if(!o||!q||q.ride||q.dead>0||!(power>0))return false
  kick(o.hitReact??=rest(),dx,dz,o.rotation.y,power)
  return true
}
// A blow, as every client hears of it: not on one who dodged it or was out of reach, softer on a guard.
export function struck(s){
  const q=who(s.id)
  if(!q||s.shield||q.chill||evading(q.act,net.now())||!reach(s,q,s.k,dodgeSlack))return false
  return push(s.id,-Math.sin(s.a),-Math.cos(s.a),blow(moves[s.k]?.strength,guarded(q,s)))
}
// A bullet from the shooter by into the player id.
export function shot(id,by,n,head){
  const from=who(by),q=who(id)
  return !!(from&&q)&&push(id,q.x-from.x,q.z-from.z,bullet(n,head))
}
onEvent(21,(e,by)=>{if(e.hit!=null)shot(e.hit,by,e.n,e.head===true)})
testApi({hitReact:{struck,shot,state:id=>G.actors.get(id==null||id===net.id?'me':id)?.hitReact||null}})
