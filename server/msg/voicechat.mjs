// B1518: push-to-talk voice chat. {voice:{to,talk,sdp|ice|bye}} is WebRTC signalling between two players;
// the server only passes it on, from the sender's id, when both are online, in the same room and within 60 m
// (public/voicechat-rules.js), and at most a burst of 40 then 8 a second. The audio itself goes peer to peer:
// nothing of it reaches the server, and the signalling is neither logged nor kept.
import {signal,mayRelay,allow} from '../../public/voicechat-rules.js'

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
