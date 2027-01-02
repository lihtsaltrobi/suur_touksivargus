// B2432: the stars. The bright ones are the real ones (right ascension in hours, declination in degrees, magnitude, tint -1 blue to 1 red), so the
// Great Bear, Cassiopeia and, in winter, Orion stand where they do over Tallinn; the faint ones between them are sown by a fixed seed. They turn about
// the Pole Star with the city's clock and each season has its own, so everybody sees the same sky. Pure; stars.js draws them.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const named=`11.06,61.75,1.8,.4 11.03,56.4,2.4 11.9,53.7,2.4 12.26,57,3.3 12.9,55.96,1.8 13.4,54.9,2.2 13.79,49.3,1.9,-.5
2.53,89.26,2,.2 14.85,74.16,2.1,.7 15.35,71.8,3 17.54,86.6,4.3 16.77,82,4.2 15.73,77.8,4.3 16.29,75.8,4.9
.675,56.5,2.2,.5 .153,59.15,2.3 .945,60.7,2.2,-.5 1.43,60.2,2.7 1.907,63.7,3.4
20.69,45.3,1.25,-.2 20.37,40.26,2.2 20.77,33.97,2.5,.4 19.75,45.1,2.9 19.51,27.96,3,.6
18.62,38.78,0,-.4 18.83,33.4,3.5 18.98,32.7,3.2 19.85,8.87,.8 19.77,10.6,2.7,.7 19.92,6.4,3.7
5.92,7.4,.5,1 5.24,-8.2,.1,-.5 5.42,6.35,1.6,-.6 5.8,-9.67,2.1,-.6 5.68,-1.94,1.8,-.6 5.6,-1.2,1.7,-.6 5.53,-.3,2.2,-.6 5.59,-5.4,2.8
6.75,-16.7,-1.4,-.3 7.65,5.2,.3 7.45,8.3,2.9 7.58,31.9,1.6 7.76,28,1.1,.5 6.63,16.4,1.9 6.38,22.5,2.9,.7 6.73,25.1,3
4.6,16.5,.9,.9 5.44,28.6,1.65,-.4 5.63,21.1,3 3.79,24.1,2.9,-.5 3.82,24.05,3.6,-.5 3.75,24.1,3.7,-.5 3.76,24.4,3.9,-.5 3.77,24.3,4,-.5 4.33,15.6,3.6 4.48,19.2,3.5 4.48,15.9,3.4
5.28,46,.1,.3 5.99,44.9,1.9 5.99,37.2,2.6 4.95,33.2,2.7,.6 3.41,49.9,1.8 3.14,40.96,2.1 3.9,31.9,2.9 3.96,40,2.9 3.08,53.5,2.9 3.72,47.8,3
.14,29.1,2.1,-.4 1.16,35.6,2.1,.8 2.07,42.3,2.2,.5 23.06,28.1,2.4,.8 23.08,15.2,2.5 .22,15.2,2.8 21.74,9.9,2.4,.6 2.12,23.5,2,.5 1.91,20.8,2.6
10.14,11.97,1.35,-.4 11.82,14.6,2.1 10.33,19.8,2,.5 11.24,20.5,2.6 11.24,15.4,3.3 9.76,23.8,3 10.28,23.4,3.4 10.12,16.8,3.5
14.26,19.2,0,.7 14.75,27.1,2.4,.4 13.91,18.4,2.7 14.53,38.3,3 15.03,40.4,3.5 14.53,30.4,3.6 15.26,33.3,3.5
15.58,26.7,2.2 15.46,29.1,3.7 15.71,26.3,3.8 16.5,21.5,2.8 16.69,31.6,2.8 16.71,38.9,3.5 17.25,36.8,3.2 17,30.9,3.9
13.42,-11.2,1,-.6 12.69,-1.45,2.7 13.04,10.96,2.8 17.58,12.6,2.1 17.94,51.5,2.2,.7 17.51,52.3,2.8 16.4,61.5,2.7 14.07,64.4,3.7 17.15,65.7,3.2 19.21,67.7,3.1
21.31,62.6,2.5 23.66,77.6,3.2 21.48,70.6,3.2 12.93,38.3,2.9`
export const FAINT=560,LOWEST=-28 // (what never comes over the horizon here is left out)
export const LATITUDE=59.4*Math.PI/180
function seeded(s){return()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Each star: its way in the sky's own frame (z to the pole, x to right ascension 0), its magnitude and tint.
export function stars(){
  const out=[],put=(ra,dec,mag,tint)=>out.push({x:Math.cos(dec)*Math.cos(ra),y:Math.cos(dec)*Math.sin(ra),z:Math.sin(dec),mag,tint})
  for(const s of named.split(/\s+/)){const [h,d,m,t=0]=s.split(',').map(Number);put(h*Math.PI/12,d*Math.PI/180,m,t)}
  const rand=seeded(2432),low=Math.sin(LOWEST*Math.PI/180)
  for(let i=0;i<FAINT;i++)put(rand()*2*Math.PI,Math.asin(low+(1-low)*rand()),5.7-2.1*rand()**2.2,rand()*1.2-.6)
  return out
}
// How large (radians from the middle) and how bright (0-1) a star of a magnitude is drawn.
export const sizeOf=mag=>.00115+.0021*clamp((5-mag)/6.4)**1.5
export const lightOf=mag=>clamp(.22+.78*clamp((6-mag)/4.6)**1.2)
// The sidereal hour at 01:00 of the city's clock, when its sun stands lowest: another part of the sky for each season.
export const NIGHT={winter:8.3,spring:14,summer:19.6,autumn:1.8}
// The turn from the sky's frame to the world's (x east, y up, z south): three rows.
export function turnAt(minutes,season,out=[[0,0,0],[0,0,0],[0,0,0]]){
  const a=((NIGHT[season]??NIGHT.spring)+(minutes-60)/60)*Math.PI/12,s=Math.sin(a),c=Math.cos(a),sp=Math.sin(LATITUDE),cp=Math.cos(LATITUDE),[x,y,z]=out
  x[0]=-s;x[1]=c;x[2]=0
  y[0]=cp*c;y[1]=cp*s;y[2]=sp
  z[0]=sp*c;z[1]=sp*s;z[2]=-cp
  return out
}
// How much of the stars there is to see (0-1): none by day, under clouds or in a room. grey: sky-rules.js overcastAt.
export const showAt=({day=1,grey=0,room=false}={})=>room?0:(1-smooth(0,.3,day))*(1-clamp(grey))**2
// How much the lamps about wash them out (0-1): lamps, how many shine near by; moon 0-1, its light.
export const washAt=(lamps,moon=0)=>clamp(.85*clamp(lamps/14)+.22*clamp(moon))
// What is left of a star of light l under that wash, up: the sine of its height. The shader's own sum.
export const seenAt=(l,up,wash)=>clamp((l-.8*wash*(1.15-.5*clamp(up)))*(1+.5*wash))*smooth(.03,.34,up)
