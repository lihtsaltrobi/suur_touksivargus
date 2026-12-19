// B1160 (M092): doors, gates and the like that really open: a leaf on its hinge swings open in about half a second
// when one presses E or walks into it, stays open while somebody stands in the doorway, and swings shut a few seconds
// later. E in the middle of the swing turns it back. A shut shop's door (B1197 opening hours) only rattles. A light
// vehicle pushes a gate open, never a house door. Pure: no drawing and no game state here, so the tests can use it.
//
// A door's state is three numbers, the same on every computer: o the way it goes (1 open, 0 shut), t when that was
// set (seconds of net.now()) and f how far open it was then (0 shut … 1 open). Where it is now follows from them
// (progress), and so does its phase: closed, opening, open, closing; locked is a shut one that may not open now.

// Per kind: time the swing (s), hold how long it stays open after the doorway is clear (s), swing the angle of an open
// leaf (radians; a garage door and a barrier turn up), car the heaviest vehicle (kg) that pushes it open (0: none).
export const kinds={
  door:{time:.5,hold:3.5,swing:Math.PI*.47,car:0,name:'uks'},
  gate:{time:.6,hold:5,swing:Math.PI*.5,car:2200,name:'värav'},
  garage:{time:.6,hold:6,swing:Math.PI*.5,car:0,name:'garaažiuks'},
  barrier:{time:.45,hold:4,swing:Math.PI*.48,car:2200,name:'tõkkepuu'}
}
const kindOf=k=>kinds[k]||kinds.door

export const shut=(now=0)=>({o:0,t:now,f:0})
// How far open at now: from f at t towards o at 1/time a second.
export function progress(s,now,kind){
  const k=s.f+(s.o?1:-1)*Math.max(0,now-s.t)/kindOf(kind).time
  return k<0?0:k>1?1:k
}
export function phase(s,now,kind,locked=false){
  const k=progress(s,now,kind)
  if(s.o)return k>=1?'open':'opening'
  if(k>0)return 'closing'
  return locked?'locked':'closed'
}
// The leaf's angle for progress k: eased at both ends, as a real door slows into its stops.
export const ease=k=>k<.5?2*k*k:1-2*(1-k)*(1-k)
export const angle=(k,kind)=>ease(k)*kindOf(kind).swing

// E at the door: a shut one opens, an opening one turns back, an open one shuts, a closing one opens again.
// A locked door stays as it is and rattles. Answers {s, did}; s is the same object when nothing changed.
export function use(s,now,kind,locked=false){
  const k=progress(s,now,kind)
  if(locked&&!s.o&&k<=0)return {s,did:'rattle'}
  const did=s.o?(k>=1?'close':'reverse'):(k>0?'reverse':'open')
  return {s:{o:s.o?0:1,t:now,f:k},did}
}
// Walking or riding into it: a shut or closing door opens, an opening or open one is left alone.
export function push(s,now,kind,locked=false){
  const k=progress(s,now,kind)
  if(s.o)return {s,did:''}
  if(locked&&k<=0)return {s,did:'rattle'}
  return {s:{o:1,t:now,f:k},did:k>0?'reverse':'open'}
}
// The swing closing it on its own: hold seconds after it came fully open and after the doorway was last taken
// (clear: when it was last seen with somebody in it). Answers the new state, or s when it stays.
export function settle(s,now,kind,clear=-Infinity){
  if(!s.o)return s
  const q=kindOf(kind),opened=s.t+(1-s.f)*q.time
  return now>=Math.max(opened,clear)+q.hold?{o:0,t:now,f:1}:s
}

// The doorway in the door's own frame: u along the opening (0 its middle), v across it (0 the leaf's plane).
// half: half the opening's width. Somebody stands in it within reach of the plane on either side.
export const reach=1.1,slack=.25
export const inDoorway=(u,v,half)=>Math.abs(u)<half+slack&&Math.abs(v)<reach
// Pushing it: close to the plane, in front of the opening, and going at it (speed across the plane towards it,
// m/s). One on foot pushes from 0.5 m/s, a vehicle from 1.
export function pushing(u,v,vu,vv,half,foot=true){
  if(Math.abs(u)>half+.1||Math.abs(v)>(foot?.75:2.4)||Math.abs(v)<.05)return false
  return -Math.sign(v)*vv>(foot?.5:1)
}
// Who may push it open: one on foot a door or a gate, a vehicle of kg only a gate or a barrier light enough for it.
export const pushes=(kind,kg=0)=>!kg||kg<=kindOf(kind).car

// The rattle of a locked door: a short shake of a few degrees that dies off in rattleTime seconds.
export const rattleTime=.5
export const rattle=(since,now)=>{const d=now-since;return d<0||d>=rattleTime?0:Math.sin(d*55)*.045*(1-d/rattleTime)}
// After a menu or a window closes, the keys that closed it and a walk into a door do nothing for calm seconds,
// so taking an answer with E never opens or shuts the door one stands at.
export const calm=.35
export const settled=(closedAt,now)=>!(now-closedAt<calm-1e-9)

// How many doors are drawn as moving leaves at once, from how far (m): beyond live they are the city's still ones.
export const budget={live:40,most:24}

// The room state keeps the doors last used, so others and those who come later see them the same: one entry a
// door, at most MOST; an entry older than stale seconds is put away. Keys come from the door's place.
export const MOST=30,stale=90
export const keyOf=(x,z)=>'door:'+Math.round(x*10)+':'+Math.round(z*10)
export function validDoor(key,o){
  return !!o&&typeof o==='object'&&key===keyOf(o.x,o.z)&&[o.x,o.z,o.t,o.f].every(Number.isFinite)&&(o.o===0||o.o===1)&&
    o.f>=0&&o.f<=1&&o.t>0&&Object.hasOwn(kinds,o.k)&&Object.keys(o).every(k=>['x','z','o','t','f','k'].includes(k))
}
// What to keep of a door's state in the room: its place and kind with the state, rounded.
export const entry=(x,z,kind,s)=>({x:Math.round(x*10)/10,z:Math.round(z*10)/10,k:kind,o:s.o,t:Math.round(s.t*1000)/1000,f:Math.round(s.f*1000)/1000})
// A state from elsewhere wins when it is newer than the one we have.
export const newer=(mine,theirs)=>!!theirs&&(!mine||theirs.t>mine.t)
