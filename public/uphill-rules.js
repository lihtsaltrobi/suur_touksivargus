// B1071: walking uphill takes the wind out of the legs. The tiredness counts metres of ground climbed, so
// flat ground and going downhill never tire, they let the legs recover. Pure rules for uphill.js and tests.
export const climb={walk:17,sprint:11} // metres of ascent that take fresh legs to nothing
export const rest={still:9,bench:6,walk:22,sprint:40} // seconds that bring them back fully
export const stride=1.5,grade=.03 // the slope is measured over this many metres; less steep is flat
const slow=.55,tired=.45
const clamp=v=>Math.max(0,Math.min(1,v))

// The slope of a step of ds metres that rose by dh: 'up', 'down' or 'flat'.
export const slope=(ds,dh)=>ds<.01?'flat':dh/ds>grade?'up':dh/ds<-grade?'down':'flat'
// Fresh legs are 1, spent ones 0. A drink that speeds up the sprint halves the effort.
export const climbed=(legs,dh,sprint,boosted)=>clamp(legs-dh/climb[sprint?'sprint':'walk']/(boosted?2:1))
export const rested=(legs,dt,how)=>clamp(legs+dt/rest[how])
// The speed on foot: full while the legs have more than tired left, then down to slow.
export const pace=legs=>legs>=tired?1:slow+(1-slow)*Math.max(0,legs)/tired
export const weary=legs=>legs<tired
