// B1385, B1357: how sharp the picture is drawn. A slow graphics card gets fewer pixels until the game runs
// smoothly, a fast one keeps the full sharpness. Pure rules for quality.js.
export const steps=[1,.84,.7,.58,.48]
export const most=1.6,least=.62
// Pixels drawn for each pixel of the page. device: the screen's own ratio (1.5 on many laptops).
export const ratio=(level,device=1)=>{const full=Math.min(most,device||1);return Math.max(Math.min(full,least),full*steps[level])}
// A step further that draws no fewer pixels is no step.
export const last=device=>{let n=0;while(n<steps.length-1&&ratio(n+1,device)<ratio(n,device)-.01)n++;return n}
export const slow=23,quick=17.6,frames=40
export const fresh=(level=0)=>({level,times:[],calm:0,wait:8000,after:0})
// B1357: a suspended tab supplies no evidence that a sharper picture
// would run well. Keep the chosen level and the backoff from earlier tries.
export function interrupt(s){
  s.times.length=0
  s.calm=0
}
export function fit(s,device){
  s.level=Math.max(0,Math.min(last(device),Math.trunc(s.level)||0))
  return ratio(s.level,device)
}
// One frame took ms. Returns true when the sharpness should change now. The middle frame of a short run counts,
// so a hitch while the city loads does not. Going sharper is tried only after a calm while, and a try that
// makes the game slow again doubles the wait before the next one.
export function judge(s,ms,now,device=1){
  if(!(ms>0)||ms>400){interrupt(s);return false}
  s.times.push(ms)
  if(s.times.length<frames)return false
  const middle=s.times.sort((a,b)=>a-b)[frames>>1];s.times.length=0
  if(middle>slow){
    s.calm=0
    if(s.level>=last(device))return false
    if(s.after&&now-s.after<6000)s.wait=Math.min(240000,s.wait*2)
    // Far too slow: two steps at once.
    s.level=Math.min(last(device),s.level+(middle>38?2:1));s.after=0;return true
  }
  if(middle>quick||!s.level){s.calm=0;return false}
  s.calm||=now
  if(now-s.calm<s.wait)return false
  s.level--;s.calm=0;s.after=now;return true
}
