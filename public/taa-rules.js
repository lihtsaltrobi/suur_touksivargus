// B1315: temporal anti-aliasing. Pure, for taa.js, bloom.js, fade-art.js and the tests. A row in the settings
// (H), "Silumine": MSAA (the canvas's own 4× multisampling, as before), TAA, or TAA + MSAA. With TAA the 3D picture is
// drawn each frame with the camera nudged by a fraction of a pixel (a Halton 2,3 sequence, `jitter`), and blended with
// the picture of the frames before (the history), moved to where the camera now looks (reprojected by the depth). Thin
// wires, poles, fences and window grids stop crawling, and the screen-door cross-fades (fade-art.js, grove.js), whose
// pattern then turns each frame (`ditherFrame`), are averaged into a smooth blend. Near vehicles
// and players are carried with their own motion (B1792, taa-movers-rules.js), what moves further off is not: the history is pulled into the colours the pixel's neighbours show now (YCoCg variance
// clipping, `clip`), so they leave no trail. While nothing moves each pixel remembers what the jitter shows it and its
// history grows long (B1318, `steady`), so a still view stands still. Only the 3D picture: the HUD is HTML above the canvas and stays sharp.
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
// Each step is offset by Jimenez's interleaved-gradient-noise step. B1318: as many steps as the jitter has offsets, so
// a pixel sees the same picture again every SAMPLES frames and its steadiness can be told (steady, below); it was 16.
export const DITHER=SAMPLES,DITHER_STEP=5.588238
export const ditherFrame=(frame,on)=>on?((frame%DITHER)+DITHER)%DITHER:0

// The share of this frame's picture in the result (the rest from the history). shares, by the pixel's calm (0-3, steady
// below): a tenth for a pixel that has just changed, and B1318 less and less for one that only repeats itself. An edge
// shows one side at some of the jitter's offsets and the other at the rest, and a fixed tenth let a tenth of that
// difference and more through in every frame: a still view's edges shimmered.
// It grows a little with how far the history moved (pixels), as each resampling of the history softens it, up to
// most, and from `still` pixels on it does not go under a tenth. Kept low: more of the new frame in motion brings its
// stair steps back on the wires (measured while driving at 12 m/s: .012 a pixel up to .35 showed them, .004 up to .2
// not). Luminance-weighted (Karis 2014) in the shader, so a single bright flicker does not ring in the history.
export const blend={shares:[.1,.045,.02,.0085],perPixel:.004,most:.2,still:.05,shaking:.004,moving:.1}
// still: under so many pixels a frame a pixel keeps its memory; shaking: the same on a vehicle or player (taa-movers.js):
// a car trembling with its engine on showed the pixels' unequal calm as a pattern on its paint.
// A surprise (below) is let in at the full tenth whatever the calm: a wiper or a raindrop would be a faint, striped one.
export const blendFor=(moved,calm=0,surprise=false,b=blend)=>{
  const m=Number.isFinite(moved)?Math.max(0,moved):0
  return Math.min(b.most,Math.max(b.shares[surprise?0:calm],b.moving*Math.min(1,m/b.still))+b.perPixel*m)
}
// B1318: what a pixel remembers, in the history's alpha: for each of the jitter's eight offsets whether the new picture
// was then as the history (0), brighter (1) or darker (2) the last time, as the digits of a number in base three (seen);
// and how calm it is (0-3). While nothing changes every offset shows the same again: a wire thinner than a pixel is
// there at two offsets of the eight and gone at the others, time after time. That is no reason to pull the history to
// the new frame (the clamp did, and the wire blinked) nor to follow it. What really changes (a walker, a leaf, a
// raindrop, a shadow, a lamp) comes out of turn, or all the offsets then lie on one side of the history: then the clamp
// works as ever and the calm falls, so the picture follows as fast as before. The calm rises a step in one cycle, the
// next in two, the last in four (each pixel in its own frame): sooner, it would freeze what the history was still off.
// least: the difference in brightness (0-1) under which a pixel counts as the same; surprise: from which a difference
// out of turn counts as a change; large: from which such a change leaves no calm at all;
// trust: the calm from which the clamp leaves a history alone at an offset where it lay outside the last time too.
export const steady={least:.01,surprise:.02,large:.08,trust:2,seen:3**SAMPLES,calm:3}
// d: the new picture's brightness less the history's, k: the offset's number, seen: as it was. known: as the last time
// at this offset, with others not on its side (the history lies between what the offsets show); surprise: a change.
export function recall(seen,k,d,c=steady){
  const p=3**k,was=Math.floor(seen/p)%3,side=d>c.least?1:d<-c.least?2:0
  const now=seen+(side-was)*p,one=side>0&&now===side*(c.seen-1)/2
  const surprise=one||Math.abs(d)>c.surprise&&side!==was
  return {seen:now,known:side>0&&side===was&&!one,surprise,large:surprise&&Math.abs(d)>c.large}
}
// The calm after this frame. cut: the clamp had to pull the history in, not expected, or the surprise was large; at: the frame + the pixel's own number.
export const calmer=(calm,surprise,cut,at,c=steady)=>cut?0:surprise?Math.max(0,calm-1):Math.min(c.calm,calm+(at%(SAMPLES<<calm)?0:1))
// Both in one half-float number: 15 bits, past the numbers too small for it (0x400) and short of its infinity (0x7c00).
export const pack=(seen,calm,c=steady)=>calm*c.seen+seen+0x400
export const unpack=(h,c=steady)=>{const v=Math.max(0,h-0x400);return {seen:v%c.seen,calm:Math.floor(v/c.seen)}}

// The neighbourhood clamp: the history is clipped towards the mean of this frame's 3×3 neighbours, into a box of
// gamma standard deviations round it (Salvi's variance clipping) in YCoCg, B1318: and the pixel's own colour. 1 is tight (little ghosting, some
// flicker left on the finest wires); 1.25 lets the averaged dither and sub-pixel wires through.
export const clamp={gamma:1.25}
// Sharpening after the resolve, against the softening of the history's resampling (Catmull-Rom already keeps most):
// the pixel against its four neighbours, as sharpen-rules.js's kernel, the result kept between the darkest and the
// brightest of the five (no light halo round a dark wire). The CSS sharpening (B1317) stays on top.
export const sharpen=.15

// B2447: a phone draws 1.6 pixels for each of the page's while its screen has 3, and the browser stretched the picture: soft edges
// with steps in them, blurred ground. The history is finer than the picture now, by as much as the screen has more, up to `most`:
// the camera's nudge shows another point of each pixel in every frame, and each goes to the fine pixel it lies in. With eight nudges
// 1.5 times gives each of the fine ones three or four of them in a cycle; more would leave some without.
export const upscale={most:1.5,least:1.05,near:1.5,mean:2}
// How many times finer: ratio: the pixels drawn for each of the page's; device: the screen's own (no more than the budget allows).
export function finer(ratio,device,on=true,u=upscale){
  const k=on&&ratio>0?Math.min(u.most,device/ratio):1
  return k>=u.least?k:1
}
// Of the picture's pixel that lies nearest to a fine one: which it is and how far its point lies from the fine one's middle, in the
// picture's pixels. at: the fine one's middle in the picture's pixels, nudge: this frame's (jitter). The shader does the same.
export const nearest=(at,nudge)=>{const i=Math.floor(at+nudge);return {i,off:i+.5-nudge-at}}
// The smaller copies of a surface's picture (mipmaps) are chosen for the pixels drawn; the history puts finer ones together, so they are asked
// for so many steps larger, and `more` besides: the nudge shows what lies between the pixels too. by: now (taa.js), for our own renderer (own/text.js).
export const mip={by:0,more:.4}
export const larger=(k,on=true)=>on?-Math.log2(Math.max(1,k))-mip.more:0
// How much that point tells of the fine pixel, 1 at its middle: its share of the new picture is so much of the usual.
export const tells=(x,y,k,u=upscale)=>k>1?Math.min(1.6,u.mean*Math.exp(-u.near*k*k*(x*x+y*y))):1
export const kernel=a=>[0,-a,0,-a,1+4*a,-a,0,-a,0]

// The colour of a pixel in YCoCg (the clamp's space) and back. Pure arithmetic; the shader does the same.
export const toYCoCg=([r,g,b])=>[r/4+g/2+b/4,r/2-b/2,-r/4+g/2-b/4]
export const fromYCoCg=([y,co,cg])=>[y+co-cg,y+cg,y-co-cg]
// The history colour `h` pulled into the box mean ± extent, widened to hold the pixel's own colour `now` (all YCoCg),
// each channel by itself. B1318: it was moved along the line to the neighbours' mean, box without `now`: a bright line
// one pixel wide lies outside its neighbours' box and was dragged down to them in every frame, and a trifle of colour
// outside a box narrow in colour (grey neighbours) took a good part of the brightness with it. Both blinked.
export const clip=(h,mean,extent,now=mean)=>h.map((v,i)=>
  Math.max(Math.min(mean[i]-extent[i],now[i]),Math.min(Math.max(mean[i]+extent[i],now[i]),v)))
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

