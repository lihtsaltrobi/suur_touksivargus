// B916: remote actors (other players, mirrored police) drawn from timestamped
// snapshots instead of chasing the newest packet. Snapshots carry the sender's
// synced server time; the view samples them a little behind the present,
// extrapolates briefly with their velocity when packets are late, and folds
// any correction in smoothly so a late or bunched packet never snaps the actor.
// remote.on=false goes back to chasing the newest packet, for before/after comparisons.
export const remote={on:true}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const mix=(u,v,f)=>({x:u.x+(v.x-u.x)*f,y:u.y+(v.y-u.y)*f,z:u.z+(v.z-u.z)*f,a:u.a+wrap(v.a-u.a)*f})

// behind: ms the view trails the present. lead: ms it may extrapolate past the
// newest snapshot. tau: s for a correction to settle. fast: m/s above which a
// jump between snapshots is a teleport (warp, room change) and snaps. B1052: above
// the fastest ride (Sport 72 m/s, the jet 68 m/s), so a late packet from one does not snap it.
export function track({behind=100,lead=250,tau=.1,fast=100,keep=1000}={}){
  const list=[]
  let shown=null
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
    behind,list,sample,
    get shown(){return shown},
    // s: {t,x,y,z,a}. Duplicates and stale ones are ignored; a teleport restarts the track.
    push(s){
      if(![s.t,s.x,s.y,s.z].every(Number.isFinite))return false
      const last=list.at(-1)
      if(last&&s.t<=last.t)return false
      const snapshot={t:s.t,x:s.x,y:s.y,z:s.z,a:Number.isFinite(s.a)?s.a:last?.a||0}
      if(last&&Math.hypot(s.x-last.x,s.y-last.y,s.z-last.z)>2+fast*(s.t-last.t)/1000){list.length=0;shown=null}
      list.push(snapshot)
      while(list.length>2&&list[1].t<s.t-keep)list.shift()
      return true
    },
    // The position to draw at time T (ms, synced clock) after dt seconds of frame.
    step(T,dt){
      const target=sample(T)
      if(!target)return null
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
