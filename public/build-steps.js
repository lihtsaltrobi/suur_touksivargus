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
// B1982: whether the work goes on where there is no page (street-side-job.js in a tile worker): no pictures are painted there
// and no words written, and a mesh is only its shape and the name of what hangs it on the page (hung.js).
let alone=false
export const offPage=()=>alone
export const apart=on=>{alone=on}
// A paused job done at once, for whoever needs its result now.
export function finish(job){for(;;){const {done,value}=job.next();if(done)return value}}
