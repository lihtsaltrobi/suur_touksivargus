// B1982: who is close by. A dozen modules went through everybody on the map in each picture (240 walkers and 75 cars in the
// centre) and at each only to learn that they are far off: three objects a head from all over the memory, and as a rule nobody
// was near. Now they are all looked at five times a second, a little further out than anybody asks, and in between only those
// found then are. Pure, for the node tests; near-ones.js has the game's own.

// REACH: metres east and north within which everybody is found, for sure, of the camera and of the player. DRIFT: how far these
// two may have gone since the last look at all, RUN: how far anybody else goes in KEEP seconds.
export const REACH=72,DRIFT=8,RUN=8,KEEP=.2
// Called with {walkers, cars} on the map (traffic-turns.js), the time, a number that changes when tiles come and go, and the two
// places. Answers {walkers, cars}, the same two lists each time: read at once, not kept. Some in them are further off than REACH.
export function nearOnes(){
  const wide={walkers:[],cars:[]},near={walkers:[],cars:[]}
  let looked=NaN,then=NaN,changes=null,ax=NaN,az=NaN,bx=NaN,bz=NaN
  const pick=(from,to,far)=>{
    let n=0
    for(const o of from){
      const {x,z}=o.actor.position
      if((x-ax<far&&ax-x<far&&z-az<far&&az-z<far||x-bx<far&&bx-x<far&&z-bz<far&&bz-z<far)&&o.actor.parent)to[n++]=o
    }
    to.length=n
  }
  const gone=(x,z,u,v)=>Math.abs(x-u)>DRIFT||Math.abs(z-v)>DRIFT
  return (all,time,tiles,a,b)=>{
    const old=!(time-looked<KEEP&&time>=looked)||tiles!==changes||gone(a.x,a.z,ax,az)||gone(b.x,b.z,bx,bz)
    if(old){
      looked=time;changes=tiles;ax=a.x;az=a.z;bx=b.x;bz=b.z
      for(const k of ['walkers','cars'])pick(all[k],wide[k],REACH+DRIFT+RUN)
    }
    if(old||time!==then){then=time;for(const k of ['walkers','cars'])pick(wide[k],near[k],REACH+DRIFT)}
    return near
  }
}
