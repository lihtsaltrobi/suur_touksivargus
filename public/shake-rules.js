// B1636: the camera shake (view.js) as noise that is smooth in time. A new random offset each frame buzzed faster
// the higher the frame rate; this is three sines a side with phases drawn anew for each shake. A fresh random
// number each 60 Hz frame spreads over 0-30 Hz (root mean square frequency about 17 Hz); the sines spread over
// 9-23 Hz alike, and together they keep the old (Math.random()-.5)'s root mean square of 1/sqrt(12), so a shake
// at 60 Hz moves as much and about as fast as it did, and at 30 or 144 Hz the same.
export const hz=[9.1,15.7,22.9]
// y runs a little faster than x, so the two sides do not move in step.
export const skew=1.07
// Each sine's share: n sines of amplitude each have a root mean square of each*sqrt(n/2) = 1/sqrt(12).
export const each=Math.sqrt(2/(12*hz.length))
// The phases (turns) of a new shake: x's then y's.
export const phases=(random=Math.random)=>Array.from({length:hz.length*2},()=>random())
// The offset at t seconds for a shake of size 1: x, and y (view.js takes 0.6 of it up and down).
export function wobble(t,ph){
  let x=0,y=0
  for(let i=0;i<hz.length;i++){
    const w=2*Math.PI*hz[i]*t
    x+=Math.sin(w+2*Math.PI*ph[i]);y+=Math.sin(w*skew+2*Math.PI*ph[i+hz.length])
  }
  return {x:x*each,y:y*each}
}
