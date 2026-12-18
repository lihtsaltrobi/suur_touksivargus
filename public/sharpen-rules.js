// B1317: how much the view is sharpened. Pure, for sharpen.js and the tests. A slow graphics card gets fewer pixels
// (quality.js, B1357) and the browser stretches them over the screen, so the picture goes soft; the more it is
// stretched, the more it is sharpened. At full sharpness a touch, against the softness of the smoothed edges.
export const base=.1,most=.35
// How far the picture is stretched: the screen's own pixels for each pixel drawn.
export const stretch=(device,drawn)=>device>0&&drawn>0?Math.max(1,device/drawn):1
// In steps of .05, so the filter is not rebuilt for every small change.
export const amount=(device,drawn)=>{const u=stretch(device,drawn);return Math.min(most,Math.round((base+.45*(1-1/u))*20)/20)}
// A 3 × 3 sharpening kernel that keeps the brightness: the pixel against its four neighbours.
export const kernel=a=>[0,-a,0,-a,1+4*a,-a,0,-a,0].map(v=>+v.toFixed(3)).join(' ')
// Only where the browser runs the filter on the graphics card: Chromium does; elsewhere it may run on the processor,
// slow the frames and make quality.js draw fewer pixels still.
export const supported=agent=>!!agent?.brands?.some(b=>/Chromium/.test(b.brand))
