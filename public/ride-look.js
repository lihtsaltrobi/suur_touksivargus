// B943: looking around while riding as a passenger (bus, tram, taxi, a friend's car).
// Pure, so node tests import it.
export const wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
// A passenger orbits all the way round; a driver keeps ±2.8 rad so the road stays in sight.
export const turn=(look,step,free)=>free?wrap(look+step):Math.max(-2.8,Math.min(2.8,look+step))
// After the ride the walking camera eases in from the passenger view: e runs from 1 to 0.
export const settle=(e,dt)=>e<.001?0:e*Math.exp(-dt*4)
export const blend=(walk,ride,e)=>walk+(ride-walk)*e
