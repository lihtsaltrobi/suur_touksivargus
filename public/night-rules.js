// B1223, B1224, B1269: when the street lamps and the windows light up and how the towns glow in the night
// sky. Pure rules for night.js and lit-windows.js, so node tests can check them. Minutes are the city clock;
// one of them lasts 2.5 real seconds.
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
// A number 0..1 that belongs to a place and is the same for every player.
export const own=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v)}

// Every lamp has its own minute between 20:05 and 20:50. It flickers, warms up and goes out after 05:00.
export const dusk=1205,dawn=300
export function lampLevel(minutes,seed){
  const on=(minutes-dusk-seed*45+1440)%1440,night=(dawn+seed*40-dusk-seed*45+1440)%1440
  if(on>=night)return 1-clamp((on-night)/.4)
  if(on<1.1)return on%.4<.22?.4:.06
  return .4+.6*smooth((on-1.1)/3.5)
}
// The share of windows with a light on: people come home, go to bed and get up. Between two moments it
// changes evenly, so the windows go on and off one by one.
const home=[[0,.2],[60,.11],[120,.06],[270,.06],[330,.24],[390,.36],[480,0],[1170,0],[1230,.3],[1290,.6],[1350,.55],[1410,.34],[1440,.2]]
const shop=[[0,.35],[300,.35],[375,.9],[480,0],[1170,0],[1220,.92],[1320,.92],[1380,.35],[1440,.35]]
const along=(list,m)=>{const i=list.findIndex(([t])=>t>m),[t,a]=list[i-1],[u,b]=list[i];return a+(b-a)*(m-t)/(u-t)}
export const windowsLit=minutes=>{const m=(minutes%1440+1440)%1440;return {home:along(home,m),shop:along(shop,m)}}

// Towns whose lights show in the night sky: [name, x, z, radius in metres, brightness].
export const reach=90000
export function townGlow(dx,dz,x,z,list,cloud=0){
  let sum=0
  for(const [,tx,tz,r,power] of list){
    const X=tx-x,Z=tz-z,d=Math.hypot(X,Z)
    if(d>reach)continue
    const outside=smooth((d/r-.35)/1.1),to=d?(dx*X+dz*Z)/d:1
    // Inside the town the glow is all round; from the country it is a dome in the town's direction.
    const lobe=Math.exp((to-1)*(5+16*clamp(d/r/8)))
    sum+=power*(1-outside*(1-lobe))/(1+(Math.max(0,d-r)/(r*2.2))**1.25)
  }
  // Clouds throw the light back down.
  return Math.min(1.25,sum*(.7+.5*clamp(cloud)))
}
// How high above the horizon the glow reaches: up is the sine of the height angle.
export const rise=(up,cloud=0)=>up<-.12?0:Math.exp(-Math.max(0,up)*(11-4*clamp(cloud)))*smooth((up+.12)/.1)
