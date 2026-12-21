// B1089 (M004): blending between poses by inertialization. When a figure's state changes (it starts or stops
// walking, sits down, jumps, is struck...), the difference between the last pose drawn and the new one is kept and
// fades out over about a tenth of a second. The new pose's own motion goes on underneath untouched, so a walk or a
// run is never damped, and the first frame of the change looks exactly like the last one before it. Pure rules for
// sync.js; a pose is a list of numbers (joint angles and heights).
export const fade=.09,gone=.45,stale=.2
const wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
// s: the figure's blend state; key: its state now; pose: the pose worked out for this frame, changed in place to the
// one to draw; time: seconds. A figure not drawn for a while (a fall, out of sight) starts again from its new pose.
export function blend(s,key,pose,time){
  const fresh=s.last&&time-s.at<stale&&s.last.length===pose.length
  if(fresh&&s.key!==undefined&&s.key!==key){s.off=s.last.map((v,i)=>wrap(v-pose[i]));s.t0=time}
  s.key=key
  if(s.off){
    const age=time-s.t0
    if(age>gone||!fresh)s.off=null
    else{const k=Math.exp(-age/fade);for(let i=0;i<pose.length;i++)pose[i]+=s.off[i]*k}
  }
  // B1090: into the same list each time, no garbage.
  if(s.last?.length!==pose.length)s.last=pose.slice()
  else for(let i=0;i<pose.length;i++)s.last[i]=pose[i]
  s.at=time
  return pose
}
