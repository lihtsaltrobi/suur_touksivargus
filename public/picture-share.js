// B1982: what does not come in every picture shares one allowance in each. The doors, the way on the map, a shop's room, somebody
// looked for round the player: each kept to a few milliseconds of its own, but on a drive through new streets four of them fell into
// the same picture now and then, with the HUD's tick on top, and that one came late. (A tile's build comes after them all: tile-build-rules.js.) Now each asks here first: what is in no
// hurry takes what the others have left of this picture, and one that finds nothing left waits for one of the next.
// Nobody waits for more than a few pictures (WAIT), so nothing is starved where every picture is full. Pure, for node tests.
import {begin as stepping} from './build-steps.js'
export const MOST=3.5 // ms of a picture for all of it; where pictures take long anyway some seventh of one
export const LEAST=.7 // with less than this left a job that comes in steps does not begin
export const WAIT=5 // pictures one waits at the most
let left=Infinity,n=0 // no limit where nobody counts pictures (node tests, tools)
// At the start of a picture. coming: the ms of what will come in it whatever happens (the HUD's tick, the small map), pace: the ms a
// picture takes here. Half of what the last one took too much is paid back.
export function begin(coming=0,pace=16){
  left=Math.max(MOST,Math.min(100,pace)*.15)-coming+Math.max(-MOST,Math.min(0,left))/2;n++
}
export const spend=ms=>{left-=ms}
export const remains=()=>left
export const picture=()=>n
// A job of its own: {part(want), may(), done(ms)}. takes: the ms one go of it usually needs.
export function sharer(takes=1){
  let put=0,at=-1,usual=takes
  // Asked twice in one picture it has waited for one. A pause in the asking begins anew.
  const wait=()=>{if(at!==n){put=n-at>WAIT?1:put+1;at=n}if(put<=WAIT)return false;put=0;return true}
  return {
    // For work in steps: the ms it may take now, at most `want`; 0: not in this picture.
    part(want){
      if(left>=Math.min(want,LEAST)){put=0;return Math.min(want,left)}
      return wait()?Math.min(want,LEAST):0
    },
    // For work in one piece: whether it may be done now. Something longer than the whole allowance needs all of it.
    may(){
      if(left>=Math.min(usual,MOST-.5)){put=0;return true}
      return wait()
    },
    done(ms){left-=ms;usual+=(ms-usual)*(ms>usual?.5:.1)},
    get usual(){return usual},
  }
}
// Steps of a job (build-steps.js) for up to `want` ms of this picture: {done:true,value} at its end, null while there is more of it.
export function work(turn,steps,want){
  const ms=turn.part(want);if(!ms)return null
  const from=performance.now();let at=from,q
  do{stepping();q=steps.next();at=performance.now()}while(!q.done&&at-from+.3<ms)
  turn.done(at-from);return q.done?q:null
}
