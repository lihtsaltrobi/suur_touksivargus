// B2411: the small camera on the maps where a known place is (sights.js): an outline, and filled once one has a picture of it.
const INK='#172233',GOLD='#ffca28',PALE='#e8eef7'
export function cameraMark(c,u,v,r,taken){
  const body=()=>{c.beginPath();c.moveTo(-r,-r*.5);c.lineTo(-r*.45,-r*.5);c.lineTo(-r*.25,-r*.85);c.lineTo(r*.25,-r*.85);c.lineTo(r*.45,-r*.5);c.lineTo(r,-r*.5);c.lineTo(r,r*.7);c.lineTo(-r,r*.7);c.closePath()}
  c.save();c.translate(u,v);c.lineJoin='round';body();c.strokeStyle=INK;c.lineWidth=r*.62;c.stroke()
  c.fillStyle=taken?GOLD:INK;c.fill();c.strokeStyle=taken?GOLD:PALE;c.lineWidth=r*.2;c.stroke()
  c.beginPath();c.arc(0,r*.1,r*.34,0,Math.PI*2);if(taken){c.fillStyle=INK;c.fill()}else c.stroke()
  c.restore()
}
