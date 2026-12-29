// B1982: jobs that come from outside in the middle of the game (a tile's streets from a worker, the roads for the way to a goal, a shop's furniture)
// and were done whole the moment they came, between two pictures: 5 to 15 ms that made the next one late. Each is steps here, done one after
// another out of what a picture's rare jobs may take together (picture-share.js). bits(make): make(pause) gives the steps; the answer is a promise of what they
// return. pause() says when to yield; steps that go by late() of build-steps.js are heard too.
import {sharer,picture,remains} from './picture-share.js'
import {begin as stepping} from './build-steps.js'
const PART=2,FAST=12,STILL=60 // ms of a picture; behind the loading screen; without a picture for so long (a hidden page, node) a timer goes on
const jobs=[],turn=sharer(PART)
let quick=true,until=0,last=-Infinity,timer=0
export const hurry=on=>{quick=on} // loading.js
export const pause=()=>performance.now()>=until
function go(ms){
  const from=performance.now();until=from+ms
  while(jobs.length){
    const j=jobs[0];let q
    try{stepping();q=j.steps.next()}catch(e){jobs.shift();j.no(e);continue}
    if(q.done){jobs.shift();j.yes(q.value)}
    if(pause())break
  }
  return performance.now()-from
}
// Once a picture (main.js).
export function tick(){
  last=performance.now()
  if(!jobs.length)return
  if(quick)return void go(FAST)
  const ms=turn.part(PART);if(ms)turn.done(go(ms))
}
function watch(){
  timer=0;if(!jobs.length)return
  if(performance.now()-last>STILL)go(FAST)
  if(jobs.length)timer=setTimeout(watch,performance.now()-last>STILL?0:STILL/2)
}
export const bits=make=>new Promise((yes,no)=>{jobs.push({steps:make(pause),yes,no});timer||=setTimeout(watch,0)})
// Something that is kept once it is made (a ship's shape): asked for in every picture, true from when it is there. make() gives the
// steps that make it. One at a time and one a picture is told of, so that those who asked together do not all come in one picture.
const there=new Map();let told=-1
export function warm(key,make){
  const s=there.get(key);if(s===true)return true
  if(!s){there.set(key,1);const over=()=>there.set(key,2);bits(make).then(over,over)} // what cannot be made fails where it is used
  if(s!==2||told===picture()&&Number.isFinite(remains()))return false
  told=picture();there.set(key,true);return true
}
