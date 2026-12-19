// B916: remote actors (other players, mirrored police) drawn from timestamped
// snapshots instead of chasing the newest packet. Snapshots carry the sender's
// synced server time; the view samples them a little behind the present,
// extrapolates briefly with their velocity when packets are late, and folds
// any correction in smoothly so a late or bunched packet never snaps the actor.
// remote.on=false goes back to chasing the newest packet, for before/after comparisons.
export const remote={on:true}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const mix=(u,v,f)=>({x:u.x+(v.x-u.x)*f,y:u.y+(v.y-u.y)*f,z:u.z+(v.z-u.z)*f,a:u.a+wrap(v.a-u.a)*f})

// B1634: how far behind the present another player is drawn. A position takes the sender's 60 ms timer, the
// uplink, up to one 66 ms server beat and the downlink to arrive, so a fixed 100 ms mostly extrapolated. Each
// track measures how old every new snapshot is when it arrives (age, ms) over the last `window` of them; the
// delay is their 95th percentile plus one beat (the wait for the next snapshot), within min..max, and moves
// toward that at most `slew` ms per ms, so the others' clock runs at 0.9-1.1x and never jumps.
export const buffer={min:100,max:300,beat:66,window:40,slew:.1}
export function delayFor(ages,{min,max,beat}=buffer){
  if(!ages.length)return min
  const sorted=[...ages].sort((u,v)=>u-v)
  return Math.max(min,Math.min(max,sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))]+beat))
}
// B1634: an older snapshot the server got before its beat and that a newer one replaced (the 60 ms sender
// runs faster than the 66 ms beat, so about one in 11) rides along in the next broadcast as p.was, oldest first,
// so the others keep every 60 ms step. Only a moving player's: a standing one's missed snapshot says nothing new.
export function missed(was,prev,next,most=3){
  if(![prev?.t,prev?.x,prev?.y,prev?.z].every(Number.isFinite)||!(next.t>prev.t))return was
  if(prev.x===next.x&&prev.y===next.y&&prev.z===next.z&&prev.a===next.a)return was
  const r=v=>Math.round(v*100)/100
  return [...(was||[]),[prev.t,r(prev.x),r(prev.y),r(prev.z),Math.round((prev.a||0)*1000)/1000]].slice(-most)
}

// B1636: something another player's snapshots carry at its own place (their pet): k is its own track, drawn at
// the time the owner's track was drawn this frame, so it keeps beside the owner as drawn instead of running the
// buffer's 100-300 ms ahead with the newest packet. s: the newest {t,x,y,z,a} or null; null until the owner is drawn.
export function alongside(owner,k,s,dt){
  if(s)k.push(s)
  return owner&&owner.time>-Infinity?k.step(owner.time,dt):null
}

// behind: ms the view trails the present, fixed; leave it out to adapt it to the network (B1634). lead: ms it may
// extrapolate past the newest snapshot. tau: s for a correction to settle. fast: m/s above which a
// jump between snapshots is a teleport (warp, room change) and snaps. B1052: above
// the fastest ride (Sport 72 m/s, the jet 68 m/s), so a late packet from one does not snap it.
export function track({behind,lead=250,tau=.1,fast=100,keep=1000,...opts}={}){
  const list=[],ages=[],set={...buffer,...opts},fixed=Number.isFinite(behind)
  let shown=null,delay=fixed?behind:set.min,drawn=false,lastT=-Infinity,frames=0,extrapolated=0
  function sample(T){
    if(!list.length)return null
    const last=list.at(-1)
    if(T<=list[0].t)return {...list[0]}
    if(T>=last.t){
      const prev=list.at(-2)
      if(!prev)return {...last}
      // Late packets: carry on with the last velocity for a short while, then hold.
      const dt=Math.min(T-last.t,lead)/(last.t-prev.t)
      return {...mix(prev,last,1+dt),y:last.y}
    }
    let i=list.length-1
    while(list[i-1].t>T)i--
    const u=list[i-1],v=list[i]
    return mix(u,v,(T-u.t)/(v.t-u.t))
  }
  return {
    list,sample,
    get behind(){return delay},
    get target(){return fixed?behind:delayFor(ages,set)},
    get shown(){return shown},
    // B1634: frames drawn and how many of them were past the newest snapshot (extrapolated or held).
    get frames(){return frames},
    get extrapolated(){return extrapolated},
    get ages(){return ages},
    get time(){return lastT},
    count(){frames=0;extrapolated=0},
    // s: {t,x,y,z,a}. Duplicates and stale ones are ignored; a teleport restarts the track.
    // now (ms, synced clock): when it arrived; a new snapshot's age then feeds the delay.
    push(s,now){
      if(![s.t,s.x,s.y,s.z].every(Number.isFinite))return false
      const last=list.at(-1)
      if(last&&s.t<=last.t)return false
      const snapshot={t:s.t,x:s.x,y:s.y,z:s.z,a:Number.isFinite(s.a)?s.a:last?.a||0}
      if(last&&Math.hypot(s.x-last.x,s.y-last.y,s.z-last.z)>2+fast*(s.t-last.t)/1000){list.length=0;shown=null}
      list.push(snapshot)
      while(list.length>2&&list[1].t<s.t-keep)list.shift()
      if(Number.isFinite(now)&&now-s.t<10000){ages.push(now-s.t);if(ages.length>set.window)ages.shift()}
      return true
    },
    // B1634: the position to draw at now (ms, synced clock) after dt seconds of frame, `behind` in the past.
    // The first frame takes the measured delay as it is; after that it slews.
    draw(now,dt){
      if(!fixed){
        const want=delayFor(ages,set),most=set.slew*Math.min(Math.max(dt,0),.25)*1000
        delay=drawn?delay+Math.max(-most,Math.min(most,want-delay)):want
      }
      drawn=true
      return this.step(now-delay,dt)
    },
    // The position to draw at time T (ms, synced clock) after dt seconds of frame.
    // B1634: T never goes back, so a faster ping or a shrinking delay never plays the others backwards.
    step(T,dt){
      T=Math.max(T,lastT)
      const target=sample(T)
      if(!target)return null
      lastT=T;frames++
      if(T>list.at(-1).t)extrapolated++
      if(!shown||!(dt>0)){shown=target;return shown}
      // Follow the motion the buffer predicts, then close the remaining gap at a rate.
      const before=sample(T-dt*1000),f=1-Math.exp(-dt/tau)
      const moved={x:shown.x+target.x-before.x,y:shown.y+target.y-before.y,z:shown.z+target.z-before.z,a:shown.a+wrap(target.a-before.a)}
      shown=mix(moved,target,f)
      if(Math.hypot(target.x-shown.x,target.z-shown.z)>8)shown=target
      shown.a=wrap(shown.a)
      return shown
    },
  }
}
