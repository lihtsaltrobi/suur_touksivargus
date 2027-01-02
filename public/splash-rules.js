// B1260: raindrops hitting the ground and roofs around the camera (splash.js). Pure, no three.js.
// B2432: on hard wet ground a drop leaves a ring of 10 to 22 cm and throws up some droplets, gone in `life` seconds; on open water the ring runs
// out for `long` seconds (a puddle has its own, puddle.js); grass, earth, sand and gravel swallow it.
export const life=.2,long=.5,radius=8,most=300,droplets=3
export const SOFT=0,HARD=1,WATER=2
// What a drop meets: covered: a roof or a car; paved: what paving() says of the spot; loose: gravel or earth.
export const meets=({covered=false,water=false,paved=false,loose=false})=>covered?HARD:water?WATER:paved&&!loose?HARD:SOFT
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))

// Drops landing per second within reach: more in a downpour, fewer on a slower device (quality level 0 to 4).
export const rate=(rain,level=0)=>rain>.02?600*clamp(rain)*[1,.85,.7,.55,.4][clamp(level,0,4)|0]:0
// A place within reach, as many per square metre near the eye as far away; four in five in front of the eye, within
// 70 degrees of the way it looks (heading: the angle of that way, as Math.atan2(z, x)), where they are seen.
export function spot(rand,cx,cz,heading=null,r=radius){
  const d=r*Math.sqrt(rand()),a=heading!=null&&rand()<.8?heading+(rand()*2-1)*1.22:rand()*Math.PI*2
  return {x:cx+Math.cos(a)*d,z:cz+Math.sin(a)*d}
}
// Where it lands: on the roof or canopy over the spot if there is one, otherwise the ground.
export const surface=(ground,top)=>top>ground+.15?top:ground
// The ring at age seconds: its radius and how high its middle stands, in metres, and how bright it still is.
export function ring(age,kind=HARD){
  const t=clamp(age/(kind===WATER?long:life)),out=1-(1-t)*(1-t)
  return kind===WATER?{r:.04+.085*out,h:.002,a:(1-t)**1.5}:{r:.05+.06*out,h:.004+.06*t*(1-t),a:(1-t)**.7}
}
// A droplet thrown up by the hit: up 0.45 to 0.75 m/s and out 0.15 to 0.4 m/s, falling back under gravity.
export function droplet(rand){
  const a=rand()*Math.PI*2,out=.15+.25*rand()
  return {vx:Math.cos(a)*out,vz:Math.sin(a)*out,vy:.45+.3*rand()}
}
export function fly(d,age){
  const y=d.vy*age-4.9*age*age
  return y<0?null:{x:d.vx*age,y,z:d.vz*age}
}
// The splashes in the air, the oldest first, all in one list of numbers (B1982: an object for each, its droplets and each
// place of a droplet was 30 kB of garbage a picture in heavy rain): SIZE for each, x, y, z, age, kind and the droplets' vx, vz, vy.
export const SIZE=5+droplets*3
export function pool(room=most){
  const v=new Float64Array(room*SIZE)
  let first=0,count=0
  return {v,get count(){return count},
    // Where the i-th oldest lies in v.
    at(i){return (first+i)%room*SIZE},
    add(x,y,z,rand,kind=HARD){
      if(count>=room)return -1
      const o=(first+count++)%room*SIZE
      v[o]=x;v[o+1]=y;v[o+2]=z;v[o+3]=0;v[o+4]=kind
      for(let k=o+5;k<o+SIZE;k+=3){const a=rand()*Math.PI*2,out=.15+.25*rand();v[k]=Math.cos(a)*out;v[k+1]=Math.sin(a)*out;v[k+2]=.45+.3*rand()} // droplet()
      return o
    },
    // All of them dt older; those that have had their time go (one on water holds up the younger ones behind it, which are no longer drawn).
    grow(dt){
      for(let i=0;i<count;i++)v[(first+i)%room*SIZE+3]+=dt
      while(count&&v[first*SIZE+3]>=(v[first*SIZE+4]===WATER?long:life)){first=(first+1)%room;count--}
    }}
}
// Fills the lists that are drawn, the newest splash first: e the rings' matrices, colours, P and C the droplets' places and
// colours; bright: shine(); r, g, b the tint; filled says how many there are of each. ring() and fly() are written out, in a
// function of its own: inside the hook the browser left it slow, and there every fraction is an object.
// FAINT: how much light the ring adds to what it lies on (linear).
export const FAINT=.1
export const filled={rings:0,drops:0}
export function fill(l,e,colours,P,C,bright,r,g,b){
  const v=l.v,most=l.count
  let k=0,m=0
  for(let n=0;n<most;n++){
    const o=l.at(most-1-n),x=v[o],y=v[o+1]+.012,z=v[o+2],age=v[o+3],water=v[o+4]===WATER,t=age/(water?long:life);if(t>=1)continue
    const out=1-(1-t)*(1-t),s=water?.04+.085*out:.05+.06*out,f=(water?(1-t)*Math.sqrt(1-t)*.16:(1-t)**.7*FAINT)*bright
    let j=m*16
    e[j]=s;e[j+1]=e[j+2]=e[j+3]=e[j+4]=0;e[j+5]=water?.002:.004+.06*t*(1-t);e[j+6]=e[j+7]=e[j+8]=e[j+9]=0;e[j+10]=s;e[j+11]=0;e[j+12]=x;e[j+13]=y;e[j+14]=z;e[j+15]=1
    j=m++*3;colours[j]=r*f;colours[j+1]=g*f;colours[j+2]=b*f
    if(!water)for(let q=o+5;q<o+SIZE;q+=3){
      const up=v[q+2]*age-4.9*age*age
      if(up<0)continue
      j=k++*3;P[j]=x+v[q]*age;P[j+1]=y+up;P[j+2]=z+v[q+1]*age;C[j]=r*bright;C[j+1]=g*bright;C[j+2]=b*bright
    }
  }
  filled.rings=m;filled.drops=k
}
// How much of the splashes shows: as much as one sees of the rain (weather.js falling, which falls to 0 under a roof and
// indoors). Their light is that of the place: they brighten what they lie on (splash.js), so on an unlit road at night hardly anything shows.
export const shine=seen=>clamp(seen)
