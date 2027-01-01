// B1314: a moderate lens flare when the sun is in view. Pure, for flare.js and the tests. Screen points are in
// normalised device coordinates (x right, y up, -1…1 at the edges); the flare lies on the line from the sun
// through the middle of the view.

// The halo round the sun (t 0) and the ghosts along the line (t 1 is the middle of the view, 2 as far again):
// size as a share of the view's height, strength, colour.
export const pieces=[
  {t:0,size:.42,alpha:.6,color:'255,236,190'},
  {t:.45,size:.05,alpha:.6,color:'255,214,150'},
  {t:.8,size:.025,alpha:.7,color:'190,255,210'},
  {t:1.2,size:.09,alpha:.5,color:'160,200,255'},
  {t:1.55,size:.045,alpha:.6,color:'255,190,230'},
  {t:2,size:.15,alpha:.35,color:'170,210,255'}
]
export const at=(sun,t)=>({x:sun.x*(1-t),y:sun.y*(1-t)})
// In front of the camera and on the view, or just off its edge (a halo reaches in).
export const inView=s=>!!s&&s.z>-1&&s.z<1&&Math.abs(s.x)<1.15&&Math.abs(s.y)<1.15
// How strong the whole flare is (0–1): only by day, as much as the sun is seen (not behind a house, a tree or a
// cloud), stronger the nearer the sun is to the middle of the view, and never more than moderate.
export const most=.7
export function strength(sun,seen,day){
  if(!inView(sun))return 0
  const edge=Math.max(0,1-Math.hypot(sun.x,sun.y)/1.6)
  const light=Math.max(0,Math.min(1,(day-.5)/.4))
  return +(most*Math.max(0,Math.min(1,seen))*light*(.35+.65*edge)).toFixed(3)
}
// The share of the patch in the middle of the sun that is the sun itself (B1206: the disc in the sky, white by day and
// orange low down, its red always full). What stands before it, a wall, a tree or a cloud, is seen from its shaded side
// and stays under that.
// dim: how much darker the picture read is than the sky was drawn (B2431: the dark corners are in it under our own renderer).
export function seenIn(bytes,dim=1){
  let n=0,open=0
  for(let i=0;i+2<bytes.length;i+=4){n++;if(bytes[i]>=250*dim&&bytes[i+1]>=130*dim)open++}
  return n?open/n:0
}
// The flare eases in and out over about a fifth of a second, so a passing branch does not make it blink.
export const ease=(now,want,dt)=>Number.isFinite(now)?now+(want-now)*(1-Math.exp(-Math.max(0,dt)/.2)):want
