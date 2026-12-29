// B1132 (M050), B1133 (M051): the view settings in the settings (H), per browser: how fast the view turns
// (lookSpeed, per cent of the usual), whether up and down are swapped (invertY), and how strongly the camera shakes
// (shake, per cent: hit jolts, recoil, crashes and the trembling of the road). The game has no motion blur to set.
// B1175: deadZone, per cent of a stick's travel round the middle that does nothing (5 to 40, usually 15).
// B2141: rumble, per cent of the controller's shaking.
export const range={lookSpeed:[25,300,100],shake:[0,100,100],deadZone:[5,40,15],rumble:[0,100,100]}
export function percent(name,v){
  const [lo,hi,usual]=range[name],n=Number(v)
  return v===null||v===undefined||v===''||!Number.isFinite(n)?usual:Math.max(lo,Math.min(hi,Math.round(n)))
}
// One look step (dx, dy in the input's units) with the settings applied.
export const scaled=(dx,dy,speed,invert)=>[dx*speed/100,dy*speed/100*(invert?-1:1)]
