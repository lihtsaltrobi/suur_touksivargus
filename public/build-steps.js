// B1734: the tile build (city.js assemble()) as short steps on any machine. A long loop asks late() once a round and
// pauses when it says so: `if(late())yield`. By the clock, not by a count of rounds: one round can be a hundred times
// the work of the next, and a phone takes several times as long for each. Only when a step ends depends on it, never
// what is built.

export const SHORT=1 // ms a step may have run before late() says so
let start=0
export const begin=()=>{start=performance.now()} // before every step (construct())
export const late=()=>performance.now()-start>SHORT
// In a worker nobody waits for the thread: a job's steps run on to its end.
export const whole=()=>{start=Infinity}
// A paused job done at once, for whoever needs its result now.
export function finish(job){for(;;){const {done,value}=job.next();if(done)return value}}
