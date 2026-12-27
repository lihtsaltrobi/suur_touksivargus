// B1982: the town's own step less often than the picture. Where a computer cannot hold sixty whole pictures a second, what only
// looks, counts, fades or decides (game.js onFrame's `turn`) runs in every second picture with the time of both: half of it in
// the odd ones, half in the even ones, so that no picture does more than the other. A computer that holds sixty runs all of it
// in every one. Pure, for game.js and the tests.

// ---- When. ms: how long a picture takes; worked: how long of that the processor worked on it; saves: what the turns save of a
// picture now (0 while they are off). Slow both ways, with a wide band between: it does not go to and fro.
export const SLOW=17.5,HOPELESS=45,BUSY=11,IDLE=9 // ms
const START=90,STOP=600 // pictures the reason must last
export function judge(){
  let on=false,pace=16,work=0,since=0
  return {
    get on(){return on},get pace(){return pace},get work(){return work},
    step(ms,worked,saves=0){
      // One long picture (a tile's programs, a tab that was away) says nothing of how the others go.
      pace+=(Math.min(60,ms)-pace)*.04;work+=(Math.min(60,worked)-work)*.04
      // Not where the graphics card is the slow one: there the processor waits already. Not below 22 pictures a second either:
      // two of those are too long for anything that moves.
      const want=on?!(work+saves<IDLE||pace>HOPELESS+5):pace>SLOW&&pace<HOPELESS&&work>BUSY
      since=want===on?0:since+1
      if(since>=(on&&pace<=HOPELESS?STOP:START)){on=want;since=0}
      return on
    }
  }
}
// ---- Which of the two pictures (0, 1) each has, by what it takes: the longest first, always to the picture with less so far.
export function sides(takes){
  const out=new Array(takes.length).fill(0),order=takes.map((_,i)=>i).sort((a,b)=>takes[b]-takes[a]||a-b),sum=[0,0]
  for(const i of order){const k=sum[1]<sum[0]?1:0;out[i]=k;sum[k]+=takes[i]}
  return out
}
// How many pictures of every so many each one's time is taken in, for the above.
export const TIMED=24,EVERY=900

// Whether nobody of them is so near x, z that one would see them walk in every second picture only.
export function apart(them,x,z,near=25){
  for(const c of them)if(c){const q=c.at||c.s||c;if(Math.abs(q.x-x)<near&&Math.abs(q.z-z)<near)return false}
  return true
}
