// B1091 (M006): animation cancelling in a fist fight. A punch or a kick still winding up (fists.js windup) can be
// cancelled into a dodge (A, D or S tapped twice) or into the guard (Z pressed during the wind-up, not held from
// before): a feint. The blow does not land and its cooldown stands, so feints cannot be chained faster than blows.
// The spinning kick and the counter uppercut are committed once begun. Pure rules for melee.js.
export const feintable=kind=>kind==='punch'||kind==='kick'
// Whether the pending blow (melee.js {kind, at, guard}) can still be called off at time now (G.elapsed seconds).
export const canFeint=(pending,now)=>!!pending&&feintable(pending.kind)&&now<pending.at
// Whether the guard calls it off: pressed now but not held when the blow began.
export const guardFeint=(pending,now,guard)=>canFeint(pending,now)&&guard&&!pending.guard
