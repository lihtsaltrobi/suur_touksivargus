// B2291: the song that plays in a car after a tyre change, for whoever is near. Pure rules; tyre-song.js plays it.
// One row is the whole song, so another can take its place: file, from (seconds: where it starts, and where it begins again), to (where
// it ends; none: at the file's end), title, author. This one is the game's own (tools/tyre-song.py). `from` .25: before it the file has a
// piece of the loop's end, so that nothing clicks.
export const song={file:'tyre-song.ogg',from:.25,to:55.6346,title:'Rehve vahetab mu veli',author:'Suur Tõuksivargus'}

// Where in the file it is, seconds, `now` and `start` in ms of the shared clock: the same for everyone. Before the start: from.
export function placeOf(now,start,s=song,length=Infinity){
  const end=Math.min(s.to??Infinity,length),long=end-s.from
  if(!(long>0)||!Number.isFinite(long))return s.from
  return s.from+Math.max(0,now-start)/1000%long
}
// How far a player's own place is from the shared one, seconds, the short way round the loop.
export function drift(a,b,long){const d=((a-b)%long+long)%long;return d>long/2?d-long:d}
export const slack=.12 // more than that is put right

export const loud=.5
export const heard={far:55,near:5,most:2} // of other players' cars: metres, and how many at once
// Outside another's car: full for a few metres, then away. A car with a cabin keeps some of it and all of its highs.
export const outsideLevel=(m,shut=true)=>!(m>=0)||m>=heard.far?0:loud*(shut?.6:.85)*(1-Math.max(0,m-heard.near)/(heard.far-heard.near))**2
export const highs=shut=>shut?850:9000 // Hz

// Which cars are heard at x, z: the nearest few with a driver and a song that is on. rides: the city's ride entries; driver(id): that
// player, or nothing. seat: whom the listener rides with: inside that car. Fills `out` with {id, start, d, shut, inside, x, z}.
export function choose(rides,driver,me,{seat=null,others=true,shut=()=>true}={},out=[]){
  out.length=0
  if(!others)return out
  for(const v of rides){
    if(!(v.song>0)||v.owner==null)continue
    const q=driver(v.owner);if(!q||!q.ride||q.room&&q.room!=='city')continue
    const inside=seat===v.owner,d=inside?0:Math.hypot(q.x-me.x,q.z-me.z)
    if(d<heard.far)out.push({id:v.id,start:v.song,d,shut:shut(q.ride),inside,x:q.x,z:q.z})
  }
  if(out.length>1)out.sort((a,b)=>a.d-b.d)
  // Who sits in a car hears that one alone.
  out.length=Math.min(out.length,out[0]?.inside?1:heard.most)
  return out
}
