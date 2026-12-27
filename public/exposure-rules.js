// B1307 + B1308: an exposure that follows how bright the view is, and eyes that take a moment to get used to it.
// Pure, for exposure.js and the tests. exposure.js meters the drawn frame: the mean luma (0–1, as on screen) of a
// few small patches around the middle of the view.
import {fixed3} from './round.js' // B1982

// The mean luma of RGBA bytes.
export function luma(bytes){
  let s=0;const n=bytes.length>>2
  for(let i=0;i<bytes.length;i+=4)s+=.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2]
  return n?s/n/255:NaN
}
// The exposure the eye settles on for a luma: none for an ordinary view (metered in the game: a street about .59 by
// day and .35 by night, a tunnel .47), so most of the time there is no filter at all; brighter in the dark (a mine
// is .19–.23: about 25 %, at most 35 %), a little darker where it is glaring (down to 15 %).
export const usual={from:.34,to:.7,night:.07}
// B1716: night (0-1, light-rules.js deep): outdoors in the deep night the eye takes the dark as it is; only a view
// darker than usual.night (no lamp, no window near) is lifted. It used to raise every night street by 20-35 %.
export function settle(l,night=0){
  if(!(l>0))return 1
  const from=usual.from+(usual.night-usual.from)*Math.max(0,Math.min(1,night||0))
  const e=l<from?(from/l)**.5:l>usual.to?(usual.to/l)**.5:1
  return Math.max(.85,Math.min(1.35,e))
}
// The luma the eye is used to follows the view: quickly into the bright (within a second or two), slowly into the
// dark (several seconds). It moves in ratios, as the eye does.
export function adapt(eye,l,dt){
  if(!(l>0))return eye
  if(!(eye>0))return l
  const tau=l>eye?.8:2.5
  return eye*(l/eye)**(1-Math.exp(-Math.max(0,dt||0)/tau))
}
// What is shown is the exposure for what the eye is used to: out of the dark into the bright it is still high, so
// the view glares for a moment; into the dark it is still low, so the view is too dark at first.
export const exposure=(eye,night=0)=>fixed3(settle(eye,night))
// B1209: what that is in light (linear), for the tone mapping: it works on the light itself, before the bright end is
// pressed into what a screen can show. As a filter over the finished picture, which it was, a darker exposure only made a
// burnt-out wall grey; now what is on the wall comes out, and of two lamps the brighter one still is.
export const gain=e=>Math.abs(e-1)<.005?1:e**2.2
// The luma the view would have without the exposure it was drawn with, so the eye does not follow itself.
export const bare=(l,e)=>e>0?Math.min(1,l/e):l
// Where to meter: a 3 × 3 grid of patches over the middle 60 % of the view, each w × h pixels (WebGL rows count
// from the bottom).
export function patches(width,height,w=16,h=12){
  const out=[]
  for(const fy of [.25,.5,.75])for(const fx of [.2,.5,.8])out.push([Math.round(width*fx-w/2),Math.round(height*fy-h/2),w,h])
  return out.filter(([x,y])=>x>=0&&y>=0&&x+w<=width&&y+h<=height)
}
