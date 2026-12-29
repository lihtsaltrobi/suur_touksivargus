// B1518: push-to-talk voice chat. {voice:{to,talk,sdp|ice|bye}} is WebRTC signalling between two players;
// the server only passes it on, from the sender's id, when both are online, in the same room and within 60 m
// (public/voicechat-rules.js), and at most a burst of 40 then 8 a second. The audio itself goes peer to peer where it can.
// B2205: where it cannot, voiceFrame() passes it on. Neither the voice nor the signalling is logged or kept.
import {talk,signal,mayRelay,allow,hears} from '../../public/voicechat-rules.js'
import {unpack,passed} from '../../public/voice-codec.js'

export const voicechat={
  voice(m,{s,p,now,c,w}){
    const v=signal(m.voice)
    if(!v||!allow(c.voice??={},now))return
    const [to,q]=[...w.peers].find(([,q])=>q.id===v.to)||[]
    // A line to someone gone, in another room or too far closes on the sender's side too.
    if(!q||!mayRelay(p,q,v)){if(!v.bye)w.send(s,{voice:{from:v.to,talk:!v.talk,bye:true}});return}
    const {to:_,...rest}=v
    w.send(to,{voice:{from:p.id,...rest}})
  }
}

// B2205: a binary message is 40 ms of a voice (public/voice-codec.js) with the ids of the listeners who have no direct line.
// It goes on at once to those of them who are in earshot in the same room at this moment, have their sound on and a page that can play it; to nobody when
// the talker's own row does not say that they talk, since everybody is to see who does. A socket with a queue gets none: the
// game's messages go first. {voice:{heard:[ids]}} tells the talker who got it, when that changes, twice a second at most.
// Returns true when the message was in order and within the rate, which is then not counted with the game's own (server.mjs).
export function voiceFrame(raw,{s,p,now,c,w}){
  const m=unpack(raw),v=c.voiceData??={bucket:{},heard:'',told:0}
  if(!m||!allow(v.bucket,now,talk.frames,talk.framesPerSecond))return false
  if(!p.talk&&m.frame)return true // let go a moment ago
  let out=null;const heard=[]
  for(const [to,q] of w.peers){
    if(!m.ids.includes(q.id)||!to.voiceData||to.readyState!==1||to.bufferedAmount>talk.backed||!hears(p,q))continue
    to.send(out??=passed(p.id,m),{binary:true});heard.push(q.id)
  }
  if(!m.frame){v.heard='';v.told=0;return true}
  const key=heard.join()
  if(key!==v.heard&&now-v.told>=500){v.heard=key;v.told=now;w.send(s,{voice:{heard}})}
  return true
}
