// The logo of Tõukside Liit: a big T that is a scooter. The bar of the T is the handlebar, its stem the
// steering column, and the deck and two wheels run out from its foot. Our own drawing.
import {green,deep} from './rules.js'
export function drawLogo(ctx,x,y,s){
  const u=s/100,at=(a,b)=>[x+a*u,y+b*u]
  ctx.save();ctx.fillStyle=green;ctx.beginPath();ctx.roundRect(x,y,s,s,s*.2);ctx.fill()
  ctx.fillStyle=ctx.strokeStyle=deep;ctx.lineCap=ctx.lineJoin='round'
  // The T.
  ctx.beginPath();ctx.roundRect(...at(13,15),60*u,17*u,6*u);ctx.fill()
  ctx.beginPath();ctx.roundRect(...at(34.5,18),17*u,56*u,4*u);ctx.fill()
  // Deck, rear mudguard and wheels.
  ctx.lineWidth=8*u;ctx.beginPath();ctx.moveTo(...at(43,70));ctx.lineTo(...at(72,70));ctx.quadraticCurveTo(...at(82,70),...at(86,61));ctx.stroke()
  for(const a of [38,79]){
    ctx.fillStyle=deep;ctx.beginPath();ctx.arc(...at(a,80),10.5*u,0,Math.PI*2);ctx.fill()
    ctx.fillStyle=green;ctx.beginPath();ctx.arc(...at(a,80),4*u,0,Math.PI*2);ctx.fill()
  }
  // Speed lines behind it.
  ctx.lineWidth=4*u;for(const [a,b,l] of [[60,42,24],[60,52,16]]){ctx.beginPath();ctx.moveTo(...at(a,b));ctx.lineTo(...at(a+l,b));ctx.stroke()}
  ctx.restore()
}
export function logoCanvas(size=256){
  const c=document.createElement('canvas');c.width=c.height=size;drawLogo(c.getContext('2d'),0,0,size);return c
}
