// B2325: the ways of those who walk (road-art.js) are planned beside the pictures, one after another in short steps (build-steps.js late()). When a new
// tile came in, its walkers' plans fell into single pictures, and one of them took up to 11 ms on an Xbox. Until its way is there a new walker
// is not seen yet, and one whose street has changed goes on by the way it had.
import {begin} from './build-steps.js'
export const PLANNING=1.5 // ms of a picture for them all
export const WAITING=3 // so many at the most: who is asked first is nearest (road-art.js puts), and the player moves on
export function plansOf(now=()=>performance.now()){
  const jobs=[];let told=false
  return {
    // steps: a generator that answers the way, or null when there is no room to walk. {done, way}
    add(steps){const job={steps,done:false,way:null};jobs.push(job);return job},
    // Once a picture, before anybody is asked. Answers how many more may be added in it.
    next(ms=PLANNING){
      const until=now()+ms
      while(jobs.length&&now()<until){
        const job=jobs[0];begin()
        try{const r=job.steps.next();if(!r.done)continue;job.way=r.value??null}
        catch(e){if(!told){told=true;console.warn('B2325 a way that could not be planned:',e)}}
        job.done=true;job.steps=null;jobs.shift()
      }
      return WAITING-jobs.length
    }
  }
}
