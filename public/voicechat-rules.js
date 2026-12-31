// B1518: push-to-talk voice chat with nearby players. Pure: the range and loudness, whom a talker opens a line
// to and when lines close, the shape of a signalling message and whether the server relays it. voicechat.js
// runs it in the browser, server/msg/voicechat.mjs on the server.
// Peer to peer WebRTC audio: the game's WebSocket carries the offer, answer and ICE candidates between two players.
// B2205: between many networks (a phone's, an office's) no such line comes up, and there is no TURN server. A listener whose
// line is not up in `wait` ms, or falls, gets the voice through the game server instead (voice-codec.js, `route`
// below); the server passes it on to those in range at that moment and keeps none of it.
import {homeRooms} from './homelock-rules.js'
export const talk={
  key:'Backquote', // the key left of 1 (ˇ on an Estonian keyboard): every letter and digit is already bound
  near:2,          // full loudness within this many metres
  hear:30,         // silent from here on
  connect:30,      // a talker opens a line to listeners this close
  keep:40,         // an open line closes beyond this, so walking at the edge does not reconnect over and over
  radio:10,        // B2116: and between the cabs of a column it sounds as from this far, wherever they are
  relay:60,        // the server relays signalling only between players this close
  most:8,          // at most this many listeners per talker (a mesh: each line carries the talker's voice once)
  idle:10000,      // ms after letting go before the lines and the microphone close
  sdpMax:12000,    // characters in an offer or answer (the socket takes 16 KiB a message)
  iceMax:600,      // characters in one ICE candidate
  burst:40,        // signalling messages a player may send at once …
  perSecond:8,     // … and how many more each second
  wait:2000,       // B2205: ms a direct line has to come up before the server carries the voice …
  recall:300000,   // … and how long it is remembered that it did not: then the server does from the first word
  longest:90000,   // ms one press lasts at most: a keyup that never came does not leave the microphone open
  frames:15,       // frames of 40 ms through the server at once …
  framesPerSecond:27, // … and each second (25 are made)
  backed:16384     // bytes waiting on a socket from which on voice is dropped, so that the game's own messages go first
}
// A public STUN server, as the game has no TURN or STUN setting of its own.
export const iceServers=[{urls:'stun:stun.l.google.com:19302'}]

// B2205: every home is the same room to the server, each a place of its own (server/msg/homelock.mjs gives p.home, and p.flat for
// Korter 62): behind another door nobody hears.
const home=q=>q.home||(q.flat?'k:'+q.flat:'')
const sameHome=(a,b)=>!homeRooms.includes(a.room)||!!home(a)&&home(a)===home(b)
// Metres between two players on the ground plane, or Infinity when they are not in the same room.
export function apart(a,b){
  if(!a||!b||a.room!==b.room||!sameHome(a,b))return Infinity
  const d=Math.hypot(a.x-b.x,a.z-b.z)
  if(!Number.isFinite(d))return Infinity
  return a.col&&a.col===b.col&&a.ride==='Rig'&&b.ride==='Rig'?Math.min(d,talk.radio):d // B2116: the radio in the cabs of one column of lorries (server/msg/haul.mjs)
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

// ---- B2205: the way of a voice, and what the talker is told.
// Which way it goes to one listener now. was: the way so far in this press ('' at its start), up: the direct line is up,
// waited: ms since the listener came into range in this press, slow: no line came up between these two lately. One way at a time, and
// 'server' stays till the key is up: a line that comes up late carries the next press, so nobody hears a word twice.
export function route({was,up,waited,slow}){
  if(was==='server')return 'server'
  if(up)return 'direct'
  return was==='direct'||slow||waited>=talk.wait?'server':''
}
// Whom the server passes a frame to, of the listeners the talker names: in earshot now, in the same room, with their sound on.
export const hears=(from,q)=>!!q&&q!==from&&q.id!==from.id&&!q.deaf&&apart(from,q)<talk.hear

const many=(n,one,more)=>n+' '+(n===1?one:more)
// The one line on the screen while the key is held. near: players in earshot; deaf: how many of them have their sound off; heard: how
// many get the voice now, by either way; waited: ms since the first of them was there; level: false when the microphone gives nothing.
export function told({near,deaf,heard,waited=0,level=true}){
  if(!level)return 'Mikrofonist ei tule heli'
  if(heard)return 'Räägid · '+many(heard,'kuulaja','kuulajat')
  if(!near)return 'Keegi ei kuule · lähedal pole kedagi'
  if(deaf>=near)return 'Keegi ei kuule · '+(near===1?'lähedal oleval mängijal on heli väljas':'lähedal olijatel on heli väljas')
  return waited<talk.wait+2000?'Ühendan · veel ei kuule keegi':'Keegi ei kuule · ühendust ei saa'
}
// Why the key does nothing.
export const whys={
  loading:'Linn alles laeb · siis saad rääkida',
  scene:'Stseeni ajal rääkida ei saa',
  offline:'Mänguga pole ühendust',
  insecure:'Hääljutt vajab turvalist (https) ühendust',
  refused:'Mikrofon on keelatud · luba see brauseri aadressiribalt',
  missing:'Mikrofoni ei leitud',
  busy:'Mikrofon ei avane · ehk kasutab seda teine programm',
  gone:'Mikrofon kadus ära',
  opening:'Avan mikrofoni · luba see, kui brauser küsib',
  ready:'Mikrofon on valmis · hoia nuppu all, kuni räägid',
  long:'Mikrofon läks kinni · kui tahad, alusta uuesti'
}
