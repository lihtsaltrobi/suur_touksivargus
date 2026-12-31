// B1666: the arrest as a struggle, not a touch. An officer who keeps the player in reach for pinTime pulls them
// down; the cuffs then take cuffTime to close (less with more officers holding), and all that while the player
// can struggle: every press of the key pushes the resistance up, which sinks again on its own, and a resistance
// of 1 throws the officers off. Closed cuffs leave the player hogtied for tiedTime, and then the old arrest
// follows. Pure rules, so node tests can run the whole struggle; cuffs.js plays it and draws the poses.
export const pinTime=1.2 // seconds in an officer's reach before the takedown
export const cuffTime=4.5 // seconds one officer needs to close the cuffs
export const tiedTime=2.6 // seconds hogtied before the arrest
export const pinnedMost=12 // a pin never lasts longer: by then the cuffs are on
export const push=.26 // what one press of the key adds to the resistance, shared by the officers holding
export const decay=.42 // what the resistance loses per second
export const kinds=['pinned','tied']
export const shown=[...kinds,'up'] // what others see: B2124 also the hands of one who gives themselves up
// B1689: after struggling free the officers lie a moment (police-play.js shoved, 1.6 s) and cannot pin again for
// grace seconds; for chase seconds after it their run is held to most m/s, under the sprint (boost.js SPRINT 8), so
// a sprinting player gains on them and can get away.
export const grace=2,chase=15,most=7
export const fresh=()=>({k:'free',grab:0,progress:0,resist:0,t:0,loose:0,calm:0})
// An officer's run on foot (m/s), since seconds after the player struggled free (Infinity: never).
export const runPace=(speed,since=Infinity)=>since>=0&&since<chase?Math.min(speed,most):speed

// One frame of the struggle. officers: how many hold the player in reach; presses: key presses this frame.
// Returns the next state, with freed (the player threw them off) or done (the cuffs are on and the time is up)
// set on the frame it happens only (B1689: they used to stay set, and the shove and resisting arrest went on every
// frame). After a struggle calm counts the grace down; until it is over nobody's reach starts a pin.
export function advance(s,dt,officers,presses=0){
  const n=Math.max(0,officers|0)
  if(s.k==='free'){
    const calm=Math.max(0,(s.calm||0)-dt),grab=n&&!calm?s.grab+dt:0
    return grab>=pinTime?{...fresh(),k:'pinned'}:{...fresh(),grab,calm}
  }
  if(s.k==='pinned'){
    const t=s.t+dt
    // Nobody holding for a while (the officers were shot or run over): the player gets up.
    const loose=n?0:s.loose+dt
    if(loose>1)return {...fresh(),freed:false,loose:0}
    const progress=s.progress+(n?dt/cuffTime*(1+.5*(n-1)):0)
    const resist=Math.max(0,s.resist-decay*dt+(n?presses*push/n:0))
    if(resist>=1)return {...fresh(),freed:true,calm:grace}
    if(progress>=1||t>=pinnedMost)return {...fresh(),k:'tied'}
    return {...s,t,loose,progress,resist}
  }
  if(s.k==='tied'){
    const t=s.t+dt
    return t>=tiedTime?{...fresh(),done:true}:{...s,t}
  }
  return fresh()
}

// The figures, as points round a hip on the ground, the way physics.js tumble() lays a fallen one: face down,
// head towards -z. pinned: spread out with the arms forward; tied: shins pulled up and the hands behind the back.
export const figures={
  pinned:{hip:[0,.24,0],head:[0,.3,-.9],knee:[.116,.16,.5],foot:[.116,.14,.98],elbow:[.45,.2,-.35],hand:[.62,.16,-.75]},
  tied:{hip:[0,.26,0],head:[0,.34,-.88],knee:[.116,.22,.45],foot:[.116,.62,.25],elbow:[.2,.42,.15],hand:[.06,.5,.33]}
}
