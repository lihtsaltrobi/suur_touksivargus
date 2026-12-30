// B1223, B1224, B1269: when the street lamps and the windows light up and how the towns glow in the night
// sky. Pure rules for night.js and lit-windows.js, so node tests can check them. Minutes are the city clock;
// one of them lasts 2.5 real seconds.
import {daylightAt} from './clock.js'
import {STRIP} from './housing-rules.js'
import {fixed4} from './round.js' // B1982
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
// The glow round a lit lamp's head (night.js): size metres across close by, growing by grow per metre away so a far
// lamp keeps a visible point, and level its brightness against the lamp's warm colour. B1641: was 1.5 m and .9; at
// .9 its middle reached the screen's full and the bloom (bloom-rules.js) spread a wide halo round every lamp at dusk.
export const HALO={size:1.35,grow:.02,level:.8}
// The pool of light a lamp lays on the ground (night.js), against its warm colour: level, and on snow (winter.js
// cover 0..1) only snow of it. B1641/B1642: snow scatters the light it gets every way, a soft lit pool and no
// mirror (wet-reflect-rules.js SURFACE). Since B1641 the pool lights what it falls on (lamps.js layer: × 1 + pool)
// instead of being added to it at .4, which washed asphalt and the red lane beige round every lamp.
// B1716: in the deep night (deep 0-1, light-rules.js) the ground under a lamp is nearly black, and one layer can at most
// double it, so the pool is laid twice (night.js; the second by deep), stronger (night) and in the sodium lamp's colour.
export const POOL={level:.4,snow:.6,night:.75,snowNight:.45,size:15,wide:20,street:30}
// Metres across; a lamp over a wide street (7 m and more, road-lamps.js) lights more of it.
export const poolSize=(deep=0,street=false)=>POOL.size+((street?POOL.street:POOL.wide)-POOL.size)*clamp(deep)
export const poolLevel=(snow=0,deep=0)=>(POOL.level+(POOL.night-POOL.level)*clamp(deep))*(1-(1-(POOL.snow+(POOL.snowNight-POOL.snow)*clamp(deep)))*clamp(snow))
// The pools multiply, so lamps standing close would burn an orange spot between them: how alone a lamp is (1 alone, 1/2
// with another at the same place), by the distances to the others; twinOf what is left of its second layer, and of its
// first where more than two stand together.
export const CROWD=24,crowd=(street=false)=>street?CROWD*POOL.street/POOL.wide:CROWD // metres, by the pool's size
export const alone=(distances,reach=CROWD)=>{let n=1;for(const d of distances)n+=smooth(1-d/reach);return 1/n}
export const twinOf=share=>clamp(share*2-1),firstOf=share=>clamp(share*2)
// B1716: the light a lit shop sign and its window throw on the pavement before them, a small pool of the same layer,
// laid once: metres along the wall and out from it, its middle this far out, the level at night, seen up to far metres
// away and at most this many at a time, the nearest first.
export const FRONT={long:7,out:7,at:1.2,level:1.5,far:90,most:24}
// B1716: the towns' glow in the sky: as before through the dusk, a dim warm band low over the houses in the deep
// night, so roofs and towers stand out and the sky above keeps its own dark blue (docs/art-direction.md). It was .32 all
// night, an orange evening sky at 23:00.
export const GLOW={dusk:.32,night:.12}
export const glowLevel=(night,deep=0)=>night*(GLOW.dusk+(GLOW.night-GLOW.dusk)*clamp(deep))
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
// B1837: whether any lamp at all can be lit at this minute: the first comes on at dusk, the last goes out 40 minutes
// after dawn. By day nobody has to go through the lamps.
export const lampsOut=minutes=>{const m=(minutes%1440+1440)%1440;return m<dusk&&m>dawn+41}
// The share of windows with a light on: people come home, go to bed and get up. Between two moments it
// changes evenly, so the windows go on and off one by one.
// B1540: homes, shop windows and offices each keep their own day; offices are busy into the evening and dark in the
// small hours. A light is only switched on when it gets dark (clock.js daylightAt): the windows come on with the street
// lamps in the dusk and go off in the dawn.
const home=[[0,.22],[60,.13],[120,.07],[240,.05],[300,.1],[360,.3],[420,.35],[480,.2],[540,.1],[1020,.25],[1140,.5],[1260,.6],[1320,.55],[1380,.42],[1440,.22]]
const shop=[[0,.3],[360,.3],[420,.9],[1260,.9],[1320,.6],[1380,.35],[1440,.3]]
const office=[[0,.03],[300,.03],[390,.3],[480,.55],[1020,.75],[1140,.7],[1230,.6],[1290,.4],[1350,.18],[1410,.06],[1440,.03]]
const along=(list,m)=>{let i=0;while(!(list[i][0]>m))i++;const p=list[i-1],q=list[i],t=p[0],a=p[1];return a+(q[1]-a)*(m-t)/(q[0]-t)}
export const dimness=day=>smooth((1-day)/.7)
export const windowsLit=(minutes,day=daylightAt(((minutes%1440)+1440)%1440))=>{
  const m=(minutes%1440+1440)%1440,d=dimness(day),r=v=>fixed4(v*d)
  return {home:r(along(home,m)),shop:r(along(shop,m)),office:r(along(office,m))}
}
// B1540: what lights the windows of each row (strip) of a wall atlas: [home, shop, office, windows a bay]. The first
// three weigh the shares above (a panel block is a little fuller than a villa, a church only lit in the evening), the
// last says how many windows side by side a bay of 128 px holds, so each of them is lit on its own.
export const HOME=[1,0,0,1],SHOP=[0,1,0,1],DARK=[0,0,0,1]
const facadeRow={4:[0,0,1,2],5:[1.1,0,0,1],13:[1.1,0,0,1],6:SHOP,7:DARK,8:[.9,0,0,1],9:[.9,0,0,1],12:[0,0,.6,1],14:DARK,15:DARK,16:[0,0,.35,1],
  [STRIP.brick5]:[1.1,0,0,1],[STRIP.panel9]:[1.15,0,0,1],[STRIP.balcony]:DARK,[STRIP.stoneGround]:[.9,0,0,1],[STRIP.stair]:[.6,.3,0,1],
  [STRIP.battens]:[.85,0,0,1],[STRIP.curtain]:[.4,0,.6,4],[STRIP.ribbon]:[0,0,.8,2],[STRIP.sheet]:DARK,[STRIP.planks]:DARK,[STRIP.logs]:[.8,0,0,1]}
export const facadeRows=strips=>Array.from({length:strips},(_,k)=>facadeRow[k]||HOME)
// A number 0..1 for a window: col its place along the wall, room the number its storey of that wall carries. The
// same integer hash runs in the shader (lit-windows.js), so a window is lit or dark the same way in every game and
// after every rebuild of its tile.
export function windowSeed(col,room){
  let h=(Math.imul(col|0,0x9e3779b1)^Math.imul(room|0,0x85ebca77))>>>0
  h=(h^h>>>15)>>>0;h=Math.imul(h,0x2c1b3c6d)>>>0;h=(h^h>>>12)>>>0;h=Math.imul(h,0x297a2d39)>>>0;h=(h^h>>>15)>>>0
  return (h>>>8)/16777216
}
// Whether a window is lit when share of its kind are: some storeys are fuller than others.
export const windowLit=(col,room,share)=>room>0&&windowSeed(col,room)<share*(.65+.7*windowSeed(-7,room))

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
// B1982: whether the glow last worked out (was, kept here) would now be another to the eye: the towns are kilometres wide, and the
// screen has 255 steps. It took a third of a megabyte of short-lived numbers twice a second.
export const GLOW_STEP=12
export function glowMoved(was,x,z,cloud,level){
  if(Math.abs(x-was.x)<GLOW_STEP&&Math.abs(z-was.z)<GLOW_STEP&&Math.abs(cloud-was.cloud)<.004&&Math.abs(level-was.level)<.002)return false
  was.x=x;was.z=z;was.cloud=cloud;was.level=level;return true
}
// How high above the horizon the glow reaches: up is the sine of the height angle.
export const rise=(up,cloud=0)=>up<-.12?0:Math.exp(-Math.max(0,up)*(11-4*clamp(cloud)))*smooth((up+.12)/.1)
