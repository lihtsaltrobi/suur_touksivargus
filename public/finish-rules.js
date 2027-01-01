// B2431: the last touch of the picture (finish.js). Under WebGL the page lays it over the canvas: a CSS filter for the sharpness, the saturation and
// the contrast, a layer in soft light for the tint, a dark one at the corners. In the Xbox app the picture goes to the screen without the page, so the
// filter was not there at all and the tint lay over it as a veil; so our own renderer does it in the picture, the same everywhere. Pure.
let on=false
export const finishing=()=>on
export const begin=()=>{on=true}
// G.slowLook (slowmo-rules.js look()) in numbers: [saturation, contrast].
export const slowed=look=>{const m=/saturate\(([\d.]+)\) contrast\(([\d.]+)\)/.exec(look||'');return m?[+m[1],+m[2]]:[1,1]}
// The same arithmetic as the shader's, for the tests: CSS's filters and its soft light (Filter Effects 1, Compositing 1).
const clamp=x=>Math.max(0,Math.min(1,x))
export const saturate=([r,g,b],s)=>{const y=.213*r+.715*g+.072*b;return [r,g,b].map(c=>clamp(y+(c-y)*s))}
export const contrast=(c,k)=>c.map(x=>clamp((x-.5)*k+.5))
export const soft=(b,s)=>s<=.5?b-(1-2*s)*b*(1-b):b+(2*s-1)*((b<=.25?((16*b-12)*b+4)*b:Math.sqrt(b))-b)
// How dark it is at u,v of the picture (0–1), strength: of the very corner (style.css #vignette).
export const corner=(u,v,strength)=>clamp((Math.hypot((u-.5)/.8,(v-.5)/.78)-.55)/.45)*strength
