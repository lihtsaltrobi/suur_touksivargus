// B2280: the night round driven in numbers: what it clears, how long it takes and what it pays, beside an hour with the shovel (docs/money.md).
// Drivers of four kinds go up and down each street with the real blade on the real ground (plough-ground-rules.js).
//   node dev/night-plough-sim.mjs
import {fileURLToPath} from 'node:url'
import {routes,laid,done,payFor,lane,DEPTH,WIDE,LANE,enough} from '../public/night-plough-rules.js'
import {sweep} from '../public/plough-ground-rules.js'
import {rng} from '../public/chores-rules.js'
import * as L from '../public/lumi-rules.js'

// speed: metres a second, as measured with the real keys and stick (4.35 with the stops for others, night-plough-check.mjs --only wheel); sway: how far off the line, metres; blind: how often a car or a post is not seen in time; passes: 1 only goes up.
export const drivers={osav:{speed:4.35,sway:.08,blind:0,passes:2},tavaline:{speed:4,sway:.22,blind:.06,passes:2},hoolimatu:{speed:4.5,sway:.5,blind:.5,passes:2},pooleli:{speed:4,sway:.22,blind:.06,passes:1}}
// Besides the driving: the talk, the way to the tractor and back to the foreman, and turning round at the end, seconds.
const TALK=25,TURN=8
export function round(s,how,seed=1){
  const r=rng(seed),g=laid(s,DEPTH);r();let time=TALK,last=null,v=LANE
  for(let pass=0;pass<how.passes;pass++){
    const dir=pass?-1:1;let off=0,miss=new Set(),saw=new Set()
    for(let u=pass?s.len+4:-7;pass?u>-4:u<s.len+4;u+=dir*.6){
      off+=(r()-.5)*how.sway*.5;off*=.97;off=Math.max(-how.sway*2,Math.min(how.sway*2,off))
      // Who does not see a car or a post in time stays in the lane.
      let blind=false;s.things.forEach((t,i)=>{if(t.soft||t.v*dir<0)return;const d=(t.u-u)*dir;if(d<-t.w/2-1||d>t.w/2+9)return;if(!saw.has(i)){saw.add(i);if(r()<how.blind)miss.add(i)}blind||=miss.has(i)})
      v+=((blind?dir*LANE:lane(s,u,dir))+dir*off-v)*.6
      const pose=[Math.round(u*100),Math.round(v*100),dir>0?0:128];if(last)sweep(s,g,last,pose,WIDE);last=pose;time+=.6/how.speed
    }
    last=null;if(how.passes>1)time+=TURN
  }
  let cars=0,posts=0;s.things.forEach((t,i)=>{if(g.hit[i])t.kind==='auto'?cars++:posts++})
  const d=done(s,g),pay=payFor(s,{start:0,best:d.share,cars,posts},how.passes>1);return {id:s.id,share:d.share,time,cars,posts,pay,hour:pay/time*3600,g}
}
// The shovel: a path of 14 by 2 metres taken load by load at its own pace, with the ice and the sand it may have.
export function shovel(s=L.sites[0]){
  const units=L.cells(s)*(L.FRESH-.35),loads=units/L.blade.load,walk=units/(s.nv*(L.FRESH-.35))*L.C*(s.nv/2)/1.1,time=TALK+walk+loads*2.2+20
  return {time,pay:Math.floor(units/L.pay.snow)+L.pay.done+L.pay.wish+2,get hour(){return this.pay/this.time*3600}}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  for(const s of routes)for(const [k,how] of Object.entries(drivers)){
    const l=Array.from({length:6},(_,i)=>round(s,how,i+1)),m=f=>l.reduce((a,q)=>a+f(q),0)/l.length
    console.log(s.title.padEnd(18),k.padEnd(10),'puhas',(100*m(q=>q.share)).toFixed(0)+'%','aeg',(m(q=>q.time)/60).toFixed(1)+' min','autod',m(q=>q.cars).toFixed(1),'postid',m(q=>q.posts).toFixed(1),'tasu €'+m(q=>q.pay).toFixed(1),'tunnis €'+m(q=>q.hour).toFixed(0))
  }
  const l=shovel();console.log('labidas: tee',(l.time/60).toFixed(1),'min, €'+l.pay+', tunnis €'+l.hour.toFixed(0)+' (lagi €240)','enough',enough)
}
