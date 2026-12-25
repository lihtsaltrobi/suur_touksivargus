// B1982: the numbers and decisions of between.js, pure for the tests.
import {strong} from './quality-rules.js'

// Work of a whole frame (ms, thinking and drawing) from which it is halved, and below which it is whole again: a
// screen's frame is 16.7 ms, and the browser itself needs some of it. dwell: at least so long (ms) in either.
export const limits={from:13.5,to:10,dwell:6000,share:.04}
// B1982: 'on' and 'off' from this browser's storage (halves); else by itself on a console, whose processor is what holds
// the game up while its graphics card is idle.
export const wish=(stored,query,agent)=>stored==='on'||stored==='off'?stored:strong(query,agent)?'auto':'off'
// They start halved: judged by its first seconds, a console went through those with 15 pictures a second.
export function decide(s,work,now,want){
  if(want!=='auto')return s.on=want==='on'
  if(s.at===undefined){s.at=now;s.on=true}
  s.mean=s.mean===undefined?work:s.mean+(work-s.mean)*limits.share
  if(now-s.at<limits.dwell)return s.on
  if(s.on?s.mean<limits.to:s.mean>limits.from){s.on=!s.on;s.at=now}
  return s.on
}
// A view that leapt (a teleport, another camera, a room) has nothing between: x,y,z in metres, turn in radians, one
// frame's worth.
export const leapt=(metres,turn,fov)=>!(metres<8&&turn<.6&&fov<12)
// Rounds of the search for the point that lands on a pixel. A tenth of a pixel is reached in three at a run.
export const rounds=3
