// EPSG:3301 Lambert conformal conic on GRS80. World +Z points south.
const rad=Math.PI/180, e=Math.sqrt(0.0066943800229)
const t=p=>Math.tan(Math.PI/4-p/2)*((1+e*Math.sin(p))/(1-e*Math.sin(p)))**(e/2)
const m=p=>Math.cos(p)/Math.sqrt(1-(e*Math.sin(p))**2)
const a=59+20/60,b=58
const n=Math.log(m(a*rad)/m(b*rad))/Math.log(t(a*rad)/t(b*rad))
const F=6378137*m(a*rad)/(n*t(a*rad)**n), r0=F*t(57.51755393055556*rad)**n
function est(lon,lat){
  const u=n*(lon-24)*rad,r=F*t(lat*rad)**n
  return [500000+r*Math.sin(u),6375000+r0-r*Math.cos(u)]
}
export const [E,N]=est(24.734286,59.43847)
export const project=([lon,lat])=>{const [x,y]=est(lon,lat);return [+(x-E).toFixed(2),+(N-y).toFixed(2)]}
export function inverse(x,z){
  const dx=x+E-500000,dy=r0+6375000-N+z
  const q=(Math.hypot(dx,dy)/F)**(1/n)
  let p=Math.PI/2-2*Math.atan(q)
  for(let i=0;i<5;i++)p=Math.PI/2-2*Math.atan(q*((1-e*Math.sin(p))/(1+e*Math.sin(p)))**(e/2))
  return [24+Math.atan2(dx,dy)/n/rad,p/rad]
}