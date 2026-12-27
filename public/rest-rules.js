// B1982: hooks with nothing to do are not asked in every picture. Most of the some 400 frame hooks belong to one place or
// one errand, and find in each picture anew that the player is nowhere near it. Such a one says so (returns `seldom`) and is
// asked again some ten pictures later. Pure, for game.js and the tests.
export const seldom=Symbol('seldom')

// How many pictures one is left out for: not all of them the same, so that they do not all come back in one picture.
export const LEAST=8,MOST=15
export const rest=i=>LEAST+(i*5&7)

// Far enough from what comes to life at `reach` metres that it can wait: nobody covers more than this in so many pictures,
// a car at 50 m/s in pictures of 50 ms goes 38 m.
export const MARGIN=60
export const afar=(metres,reach)=>metres>reach+MARGIN?seldom:undefined

// Whether everybody is to be asked again: another room, minigame, vehicle or seat, or the player put elsewhere in one picture.
export const JUMP=12
export function watch(){
  let room,game,ride,dead,seat,craft,boat,vehicle,x=NaN,z=NaN
  return (p,g,on)=>{ // on: {heli,boat,passenger} of game.js's G
    if(!p)return false
    const other=p.room!==room||g!==game||p.ride!==ride||p.dead!==dead||p.seat!==seat||on.heli!==craft||on.boat!==boat||on.passenger!==vehicle||!(Math.abs(p.x-x)<JUMP&&Math.abs(p.z-z)<JUMP)
    room=p.room;game=g;ride=p.ride;dead=p.dead;seat=p.seat;craft=on.heli;boat=on.boat;vehicle=on.passenger;x=p.x;z=p.z
    return other
  }
}
