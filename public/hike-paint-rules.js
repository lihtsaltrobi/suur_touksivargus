// B2321: what the open bog by a trail looks like from above, painted into the ground's own map (ground-paint-rules.js): ridges of heather and hollows of
// bright moss in bands round the pools, farther off in long waves; red and brown sphagnum in patches over them, black peat at the water. Each runs
// softly into the next. Pure, by the place alone, so two tiles agree on their seam. Summer's colours: autumn browns whatever is green and the
// snow covers it, as on all ground (winter.js). pools: [x, z, half its length, half its width, its turn] of the map's pools (hike-lines.js).
export const BOG_PAINT={size:257,band:13,reach:70,rim:[.5,3.2],
  ridge:0x4f5a34,heather:0x62543f,moss:0x93a05a,green:0x6f8a48,straw:0xa39f62,rust:0x7f5344,brown:0x5f5138,peat:0x37322a}
const rgb=hex=>[hex>>16&255,hex>>8&255,hex&255],C=Object.fromEntries(Object.entries(BOG_PAINT).filter(([,v])=>v>0xffff).map(([k,v])=>[k,rgb(v)]))
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const mix=(out,c,f)=>{for(let k=0;k<3;k++)out[k]+=(c[k]-out[k])*f}
// Metres from x,z to the edge of the nearest pool's ellipse, `far` at most.
export function poolGap(pools,x,z,far=BOG_PAINT.reach){
  let d=far,all=0
  for(const [u,v,a,b,turn] of pools){
    const ex=x-u,ez=z-v;if(Math.abs(ex)>a+far||Math.abs(ez)>a+far)continue
    const c=Math.cos(turn),s=Math.sin(turn),p=(ex*c+ez*s)/a,q=(ez*c-ex*s)/b,k=Math.hypot(p,q)
    const e=k<.01?-b:k*(k-1)/Math.hypot(p/a,q/b);d=Math.min(d,e);all+=Math.exp(-e/6)
  }
  // Two pools' bands run into each other without a crease.
  return d<=0||!all?d:Math.max(0,Math.min(far,-6*Math.log(all)))
}
// The bog's colour (sRGB 0..255). noise: the ground paint's own; edge: metres from the water's true edge, where it is near.
export function bogTint(x,z,pools,edge,noise,out=[0,0,0]){
  const B=BOG_PAINT,wave=noise(x/29+3.1,z/29+9.7)+.45*noise(x/9+7,z/9+1),fine=noise(x/5.2+11,z/5.2+5),spot=noise(x/2.7+2.3,z/2.7+8.1),gap=poolGap(pools,x,z)
  // 1 in a hollow, 0 on a ridge.
  const ring=.5-.5*Math.cos(6.283*(gap/B.band+1.15*wave)),long=smooth(.2,.8,noise((x*.94+z*.34)/12+1.6*wave,(z*.94-x*.34)/42)*.82+.18*noise(x/8+5,z/8+3)),by=(1-smooth(10,B.reach-14,gap))*(.72+.28*smooth(.25,.6,noise(x/19+77,z/19+33)))
  const low=Math.max(0,Math.min(1,(long+(ring-long)*by)*.9+.36*(fine-.5)+.2*(spot-.5)+.05))
  for(let k=0;k<3;k++)out[k]=C.ridge[k]
  mix(out,C.heather,smooth(.38,.86,noise(x/13+41,z/13+7)*.7+spot*.3))
  mix(out,C.green,smooth(.1,.56,low));mix(out,C.moss,smooth(.38,.95,low))
  mix(out,C.straw,.6*smooth(.55,.85,noise(x/31+17,z/31+29)))
  mix(out,C.rust,.66*smooth(.42,.86,noise(x/11+61+wave,z/8+13)*.6+fine*.25+spot*.15)*smooth(.1,.7,low))
  // Bare brown hollows, in the lowest of it.
  mix(out,C.brown,.6*smooth(.5,.85,noise(x/10+23,z/12+71+wave)*.7+spot*.3)*smooth(.55,.9,low))
  // At the water black peat, wider here and narrower there, and a wet green behind it.
  if(edge<7){const w=B.rim[1]*(.55+.9*fine);mix(out,C.moss,.5*smooth(w+2.6,w,edge));mix(out,C.peat,.92*smooth(w,B.rim[0],edge))}
  const tone=.93+.14*spot;for(let k=0;k<3;k++)out[k]=Math.min(255,out[k]*tone)
  return out
}
