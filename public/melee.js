// Fist fighting in the city: the blows, whom they reach, what a block or a
// dodge changes, and the poses. Times are in seconds, distances in metres.
// hit is when the blow connects, length is when the next one may start.
export const moves={
  jab:{reach:1.5,damage:8,hit:.12,length:.34,push:.22,thud:3},
  cross:{reach:1.5,damage:11,hit:.15,length:.42,push:.35,thud:4},
  kick:{reach:1.95,damage:19,hit:.27,length:.75,push:1.1,thud:8}
}
const known=move=>typeof move==='string'&&Object.hasOwn(moves,move)
const apart=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
// Cosine of the angle between where p faces and where q stands.
const facing=(p,q)=>{
  const d=apart(p,q)
  return d?-(Math.sin(p.a)*(q.x-p.x)+Math.cos(p.a)*(q.z-p.z))/d:1
}
// The nearest target within reach, on the same level and within 50 degrees of straight ahead.
export function reached(p,targets,move){
  let best
  for(const q of targets){
    if(apart(p,q)>moves[move].reach||Math.abs(q.y-p.y)>1.2||facing(p,q)<.64)continue
    if(!best||apart(p,q)<apart(p,best))best=q
  }
  return best
}
// Decided by the player who is hit, so a block or a dodge on their screen counts.
// The extra metre of reach covers the distance people move while the news travels.
export function outcome(move,from,victim,dodging){
  const {reach,damage,push}=moves[move]
  if(dodging||apart(from,victim)>reach+1||Math.abs(from.y-victim.y)>2)return {result:'Dodged',damage:0,push:0}
  // Raised hands only cover the front, 75 degrees to either side.
  if(victim.stance===2&&facing(victim,from)>.26)return {result:'Blocked',damage:Math.ceil(damage*.2),push:push*.3}
  return {result:'Hit',damage,push}
}
// True when the same key is tapped twice in quick succession.
export function doubleTap(gap=.28){
  let last='',at=-1
  return (code,now)=>{
    const twice=code===last&&now-at<gap
    last=twice?'':code;at=now
    return twice
  }
}
const ease=u=>u*u*(3-2*u)
// Poses a character from art.js on top of its walking or standing animation.
export function pose(o,{stance,moving},swing,now){
  const {body,legs,shins,arms}=o.userData.joints
  const move=swing&&moves[swing.move],age=move?now-swing.at:0,active=move&&age>=0&&age<move.length
  if(!stance&&!active){
    if(o.userData.fighting){
      o.userData.fighting=false
      body.rotation.x=body.position.z=arms[0].position.z=arms[1].position.z=0
    }
    return
  }
  o.userData.fighting=true
  // 0 at rest, 1 when the blow connects.
  const out=active?ease(age<move.hit?age/move.hit:1-(age-move.hit)/(move.length-move.hit)):0
  const kick=active&&swing.move==='kick'?out:0,guard=stance===2
  // Lean from the hips: the body's origin is on the ground.
  const lean=kick*.42-(guard?.16:.07)
  body.rotation.x=lean;body.position.z=-.91*Math.sin(lean);body.position.y+=.91*(1-Math.cos(lean))
  if(!moving)for(const [i,l] of legs.entries()){l.rotation.x=i?-.2:.3;shins[i].rotation.x=-.28}
  if(kick){legs[1].rotation.x=1.5*kick;shins[1].rotation.x=-1.3*(1-kick)}
  for(const [i,arm] of arms.entries()){
    const side=i?1:-1,punch=active&&swing.move===(i?'cross':'jab')?out:0
    arm.rotation.x=(guard?2.3:1.86)-punch*.3
    arm.rotation.z=-side*((guard?.46:.27)-punch*.17)
    arm.position.z=guard?.06:.16-.46*punch
    if(punch)body.rotation.y=side*.55*punch
  }
}
// One player's fists. game supplies the engine's side:
// free() is true on foot and upright in the city, exposed() when blows can land on the player.
export function fists(game){
  const {p,net}=game,swings=new Map(),twice=doubleTap()
  let on=false,blow=null,dodgeUntil=0,nextDodge=0
  const busy=()=>blow&&game.now()-blow.at<moves[blow.move].length
  function connect(){
    const target=reached(p,game.targets(),blow.move)
    if(!target)return
    game.thud(moves[blow.move].thud)
    if(target.id==null)return game.hitOfficer(target)
    net.emit({strike:{id:target.id,move:blow.move}})
    game.toast((blow.move==='kick'?'Kick · ':'Punch · ')+game.name(target.id))
  }
  return {
    get on(){return on},
    arm(value){on=value},
    strike(kick){
      if(!on||p.stance!==1||busy())return
      const now=game.now()
      // A second punch soon after a jab comes from the other hand and hits harder.
      const move=kick?'kick':blow?.move==='jab'&&now-blow.at<.9?'cross':'jab'
      blow={move,at:now,done:false}
      swings.set(net.id,blow);net.emit({swing:move})
    },
    // Double-tapped A, D or S: a quick step that no blow can hit.
    tap(code){
      const again=twice(code,game.now()),turn={KeyA:Math.PI/2,KeyD:-Math.PI/2,KeyS:Math.PI}[code]
      if(!again||!turn||!p.stance||game.now()<nextDodge)return
      dodgeUntil=game.now()+.34;nextDodge=game.now()+.9
      game.shove(p.a+turn,1.7,.3)
    },
    update(guarding){
      p.stance=on&&game.free()?guarding&&!busy()?2:1:0
      if(!blow||blow.done||game.now()-blow.at<moves[blow.move].hit)return
      blow.done=true
      if(p.stance)connect()
    },
    receive(e,by){
      if(known(e.swing))swings.set(by,{move:e.swing,at:game.now()})
      if(e.parry?.id===net.id&&['Blocked','Dodged'].includes(e.parry.result))game.toast(e.parry.result+' · '+game.name(by))
      const from=e.strike?.id===net.id&&known(e.strike.move)&&game.exposed()&&game.player(by)
      if(!from)return
      const {move}=e.strike,hit=outcome(move,from,p,game.now()<dodgeUntil)
      if(hit.result!=='Hit'){net.emit({parry:{id:by,result:hit.result}});game.toast(hit.result)}
      if(!hit.damage)return
      game.thud(moves[move].thud*(hit.result==='Hit'?1:.5))
      game.shove(Math.atan2(from.x-p.x,from.z-p.z),hit.push,.22)
      game.damage(hit.damage,by)
    },
    pose(o,q){
      const id=q===p?net.id:q.id,swing=swings.get(id)
      if(swing&&game.now()-swing.at>1)swings.delete(id)
      pose(o,q,swing,game.now())
    }
  }
}
