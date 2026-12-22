// B1315: temporal anti-aliasing. Pure, for taa.js, bloom.js, fade-art.js and the tests. A row in the Controls panel
// (H), "Silumine": MSAA (the canvas's own 4× multisampling, as before), TAA, or TAA + MSAA. With TAA the 3D picture is
// drawn each frame with the camera nudged by a fraction of a pixel (a Halton 2,3 sequence, `jitter`), and blended with
// the picture of the frames before (the history), moved to where the camera now looks (reprojected by the depth). Thin
// wires, poles, fences and window grids stop crawling, and the screen-door cross-fades (fade-art.js, grove.js), whose
// pattern then turns each frame (`ditherFrame`), are averaged into a smooth blend. Near vehicles
// and players are carried with their own motion (B1792, taa-movers-rules.js), what moves further off is not: the history is pulled into the colours the pixel's neighbours show now (YCoCg variance
// clipping, `clip`), so they leave no trail. Only the 3D picture: the HUD is HTML above the canvas and stays sharp.
export const modes=['msaa','taa','both']
export const labels={msaa:'MSAA',taa:'TAA',both:'TAA + MSAA'}
export const storeKey='aa'
// The quality level (quality.js) from which it stays on the canvas's plain multisampling, as bloom-rules.js LOW: TAA
// draws the city into a picture of its own and adds two full-screen passes.
export const LOW=2
export const known=v=>modes.includes(v)?v:null
export const defaultFor=(level=0)=>level>=LOW?'msaa':'taa'
export const active=(choice,level=0)=>known(choice)??defaultFor(level)
export const temporal=mode=>mode==='taa'||mode==='both'
// The samples of the city's own picture (bloom.js): TAA alone drops the multisampling (the history does its work and
// a 4× colour and depth buffer is 32 bytes a pixel), TAA + MSAA keeps it for the edges of what moves.
export const samplesFor=mode=>mode==='taa'?0:4

// The radical inverse of i in base b: Halton's low-discrepancy sequence, 0..1.
export function halton(i,b){
  let f=1,r=0
  for(let n=i;n>0;n=Math.floor(n/b)){f/=b;r+=f*(n%b)}
  return r
}
// The camera's offsets in pixels (-.5..+.5 on each axis), Halton 2,3 from index 1 (index 0 is the pixel's corner),
// centred so their mean is near the pixel's middle. Eight: the history keeps about ten frames (blend), so each
// offset is in it about once, and the cycle is short enough not to be seen as a slow wobble.
export const SAMPLES=8
export const sequence=(n=SAMPLES)=>Array.from({length:n},(_,k)=>[halton(k+1,2)-.5,halton(k+1,3)-.5])
const cycle=sequence()
// The offset of a frame, in pixels.
export const jitter=frame=>cycle[((frame%SAMPLES)+SAMPLES)%SAMPLES]
// The same as a shift of the normalised device coordinates (-1..1 across the picture) for a picture w×h pixels.
export const ndc=([x,y],w,h)=>[2*x/Math.max(1,w),2*y/Math.max(1,h)]

// The screen-door pattern's turn (fade-art.js, grove.js): with TAA on it moves every frame, so over the history each
// pixel shows both models in their shares and the blend comes out smooth; off it stands still (0), as before B1315.
// Sixteen steps, as the fades' shares (lod-rules.js), each offset by Jimenez's interleaved-gradient-noise step.
export const DITHER=16,DITHER_STEP=5.588238
export const ditherFrame=(frame,on)=>on?((frame%DITHER)+DITHER)%DITHER:0

// The share of this frame's picture in the result (the rest from the history). base: when nothing moves on screen;
// it grows a little with how far the history moved (pixels), as each resampling of the history softens it, up to
// most. Kept low: more of the new frame in motion brings its stair steps back on the wires (measured while driving
// at 12 m/s: .012 a pixel up to .35 showed them, .004 up to .2 not). Luminance-weighted (Karis 2014) in the shader,
// so a single bright flicker does not ring in the history.
export const blend={base:.1,perPixel:.004,most:.2}
export const blendFor=(moved,b=blend)=>{
  const m=Number.isFinite(moved)?Math.max(0,moved):0
  return Math.min(b.most,b.base+b.perPixel*m)
}
// The neighbourhood clamp: the history is clipped towards the mean of this frame's 3×3 neighbours, into a box of
// gamma standard deviations round it (Salvi's variance clipping) in YCoCg. 1 is tight (little ghosting, some
// flicker left on the finest wires); 1.25 lets the averaged dither and sub-pixel wires through.
export const clamp={gamma:1.25}
// Sharpening after the resolve, against the softening of the history's resampling (Catmull-Rom already keeps most):
// the pixel against its four neighbours, as sharpen-rules.js's kernel, the result kept between the darkest and the
// brightest of the five (no light halo round a dark wire). The CSS sharpening (B1317) stays on top.
export const sharpen=.15
export const kernel=a=>[0,-a,0,-a,1+4*a,-a,0,-a,0]

// The colour of a pixel in YCoCg (the clamp's space) and back. Pure arithmetic; the shader does the same.
export const toYCoCg=([r,g,b])=>[r/4+g/2+b/4,r/2-b/2,-r/4+g/2-b/4]
export const fromYCoCg=([y,co,cg])=>[y+co-cg,y+cg,y-co-cg]
// The history colour `h` clipped towards the neighbours' mean `mean` into the box mean ± extent (each in YCoCg):
// unchanged inside the box, else moved along the line to the mean until it touches the box (Playdead's clip_aabb).
export function clip(h,mean,extent){
  const d=h.map((v,i)=>v-mean[i])
  let t=1
  for(let i=0;i<3;i++){const e=Math.max(extent[i],1e-6);if(Math.abs(d[i])>e)t=Math.min(t,e/Math.abs(d[i]))}
  return mean.map((m,i)=>m+d[i]*t)
}
// The box from the neighbours (YCoCg colours): mean and gamma × standard deviation per channel.
export function box(colours,gamma=clamp.gamma){
  const n=colours.length,mean=[0,0,0],sq=[0,0,0]
  for(const c of colours)for(let i=0;i<3;i++){mean[i]+=c[i]/n;sq[i]+=c[i]*c[i]/n}
  return {mean,extent:mean.map((m,i)=>gamma*Math.sqrt(Math.max(0,sq[i]-m*m)))}
}

// When the history is thrown away and the picture starts afresh: a new size or graphics setting, a mode changed, a
// gap in the drawn frames (a loading screen, a hidden tab), or a camera that leapt (a teleport, a cut to another
// view): the old picture there has nothing to do with the new one and would only smear across it for a few frames.
// A fast car moves under 2 m a frame at 60 fps and some 6 m at 10 fps; a turn of the head is handled by the
// reprojection and only a cut turns this far.
export const cut={metres:25,radians:Math.PI/4,seconds:.5}
// prev, now: {width,height,level,mode,x,y,z,dx,dy,dz (the view's unit direction),t (seconds)}; prev null at first.
export function reset(prev,now,c=cut){
  if(!prev)return 'first'
  if(prev.width!==now.width||prev.height!==now.height)return 'size'
  if(prev.level!==now.level)return 'level'
  if(prev.mode!==now.mode)return 'mode'
  if(prev.room!==now.room)return 'room'
  if(!(now.t-prev.t<=c.seconds))return 'gap'
  if(Math.hypot(now.x-prev.x,now.y-prev.y,now.z-prev.z)>c.metres)return 'jump'
  const dot=prev.dx*now.dx+prev.dy*now.dy+prev.dz*now.dz
  if(Math.acos(Math.max(-1,Math.min(1,dot)))>c.radians)return 'turn'
  return ''
}

