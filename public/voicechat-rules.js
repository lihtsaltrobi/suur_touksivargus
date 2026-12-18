// B1518: push-to-talk voice chat with nearby players. Pure: the range and loudness, whom a talker opens a line
// to and when lines close, the shape of a signalling message and whether the server relays it. voicechat.js
// runs it in the browser, server/msg/voicechat.mjs on the server.
// Peer to peer WebRTC audio: the game's WebSocket only carries the offer, answer and ICE candidates between
// two players; no sound passes through or stays on the server.
export const talk={
  key:'Backquote', // the key left of 1 (ˇ on an Estonian keyboard): every letter and digit is already bound
  near:2,          // full loudness within this many metres
  hear:30,         // silent from here on
  connect:30,      // a talker opens a line to listeners this close
  keep:40,         // an open line closes beyond this, so walking at the edge does not reconnect over and over
  relay:60,        // the server relays signalling only between players this close
  most:8,          // at most this many listeners per talker (a mesh: each line carries the talker's voice once)
  idle:10000,      // ms after letting go before the lines and the microphone close
  sdpMax:12000,    // characters in an offer or answer (the socket takes 16 KiB a message)
  iceMax:600,      // characters in one ICE candidate
  burst:40,        // signalling messages a player may send at once …
  perSecond:8      // … and how many more each second
}
// A public STUN server, as the game has no TURN or STUN setting of its own.
export const iceServers=[{urls:'stun:stun.l.google.com:19302'}]

// Metres between two players on the ground plane, or Infinity when they are not in the same room.
export function apart(a,b){
  if(!a||!b||a.room!==b.room)return Infinity
  const d=Math.hypot(a.x-b.x,a.z-b.z)
  return Number.isFinite(d)?d:Infinity
}
// How loud a voice is at d metres: 1 within `near`, then falling in a straight line to 0 at `hear` (the
// WebAudio 'linear' distance model with refDistance near, maxDistance hear and rolloff 1).
export function voiceGain(d){
  if(!(d>=0))return 0
  if(d<=talk.near)return 1
  if(d>=talk.hear)return 0
  return 1-(d-talk.near)/(talk.hear-talk.near)
}

// The talker's side. me: the player, others: the players online (their rows), open: ids with a line now,
// talking: the key is held, idleFor: ms since it was let go. Returns the ids to open and to close.
// Lines open only while talking, to the nearest in range; they stay while the listener is within `keep`.
export function outgoing({me,others,open,talking,idleFor=0}){
  const ids=new Set(open),close=[],connect=[]
  const byId=new Map(others.filter(q=>q&&q.id!==me.id).map(q=>[q.id,q]))
  const quiet=!talking&&idleFor>=talk.idle
  for(const id of ids)if(quiet||!(apart(me,byId.get(id))<=talk.keep))close.push(id)
  if(talking){
    let room=talk.most-(ids.size-close.length)
    const near=[...byId.values()].map(q=>({id:q.id,d:apart(me,q)})).filter(o=>o.d<=talk.connect&&!ids.has(o.id)).sort((a,b)=>a.d-b.d)
    for(const o of near){if(room--<=0)break;connect.push(o.id)}
  }
  return {connect,close}
}
// The listener's side: a line from a talker who left, changed room or walked beyond `keep` closes.
export function incoming({me,others,open}){
  const byId=new Map(others.map(q=>[q.id,q]))
  return [...open].filter(id=>!(apart(me,byId.get(id))<=talk.keep))
}
// Whether to accept a talker's offer: same room and within `keep`.
export const accepts=(me,from)=>apart(me,from)<=talk.keep

// A signalling message as a player sends it: {to, talk?, sdp?|ice?|bye?}. talk is true from the talker's side
// (its offer and candidates), false from the listener's (the answer and candidates). Returns a clean copy or null.
export function signal(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null
  const to=v.to
  if(!Number.isSafeInteger(to)||to<=0)return null
  const out={to,talk:v.talk===true}
  if(v.sdp!==undefined){
    const s=v.sdp
    if(!s||typeof s!=='object'||typeof s.sdp!=='string'||!s.sdp||s.sdp.length>talk.sdpMax)return null
    if(s.type!==(out.talk?'offer':'answer'))return null
    out.sdp={type:s.type,sdp:s.sdp}
  }else if(v.ice!==undefined){
    const c=v.ice
    if(!c||typeof c!=='object'||typeof c.candidate!=='string'||c.candidate.length>talk.iceMax)return null
    const mid=c.sdpMid==null?null:typeof c.sdpMid==='string'&&c.sdpMid.length<=32?c.sdpMid:undefined
    const line=c.sdpMLineIndex==null?null:Number.isInteger(c.sdpMLineIndex)&&c.sdpMLineIndex>=0&&c.sdpMLineIndex<16?c.sdpMLineIndex:undefined
    if(mid===undefined||line===undefined)return null
    out.ice={candidate:c.candidate,sdpMid:mid,sdpMLineIndex:line}
  }else if(v.bye===true)out.bye=true
  else return null
  return out
}
// The server relays between two different players online, in the same room and within `relay` metres;
// a goodbye always goes through, so a line never stays half open.
export function mayRelay(from,to,v){
  if(!from||!to||from===to||from.id===to.id)return false
  return !!v?.bye||apart(from,to)<=talk.relay
}
// A token bucket: `burst` at once, `perSecond` more each second. Changes b; true when one more may go.
export function allow(b,now,burst=talk.burst,perSecond=talk.perSecond){
  if(!Number.isFinite(b.tokens)){b.tokens=burst;b.at=now}
  b.tokens=Math.min(burst,b.tokens+Math.max(0,now-b.at)*perSecond/1000);b.at=now
  if(b.tokens<1)return false
  b.tokens--
  return true
}
