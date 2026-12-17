// B878: a short protection after joining the game and after waking up, so a
// player can move before the next attack. It ends at once when the protected
// player attacks. Times are milliseconds of the shared server clock, and
// p.safe travels in the player snapshot so everyone sees the bubble.
// B915: repeat is the longer protection after the same attacker's third knockout (stats-rules.js).
export const cover={time:8000,more:6000,longest:20000,memory:90000,repeat:30000}

// How long the protection lasts. Every earlier knockout within the last minute
// and a half adds to it, so nobody is ambushed over and over where they wake up.
export const coverTime=(knockouts,now,repeated=false)=>repeated?cover.repeat:Math.min(cover.longest,cover.time+cover.more*Math.max(0,knockouts.filter(t=>now-t<cover.memory).length-1))
export const covered=(q,now)=>!!q&&q.safe>now
// What the server passes on: never longer than the rules allow, and nothing for
// someone who has attacked since.
export const validCover=(safe,now,attacked=0)=>
  Number.isFinite(safe)&&safe>now&&safe-now<=Math.max(cover.longest,cover.repeat)+1000&&now-attacked>2000?Math.round(safe):undefined
// Whether a message to the server is an attack by its sender. B870: a robbery is one.
export const attacks=m=>!!(m.strike||m.contact||m.pop||m.event&&(m.event.trace||m.event.grenade||m.event.bomb)||Number.isSafeInteger(m.rob?.on))
