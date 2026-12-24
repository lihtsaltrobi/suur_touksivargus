// B1969: a street door that several places share (places.js planDoors) has their name plates on one or two boards beside
// it; the one looked at is the one E opens (door-plates.js). Pure, in the door's own frame: x along the wall, z out to
// the street, the door's point at 0 and the wall's face at z -1.1.
export const board={x:1.5,z:-.78,turn:.3,w:1.2,h:.34,gap:.4,top:1.98} // turn: its outer edge stands a little forward
// Where the plates of n places are, in their order: from the top, the first column on the first of sides (-1, 1).
export function plates(n,sides=[-1,1]){
  const each=Math.ceil(n/sides.length),out=[]
  for(let i=0;i<n;i++){const s=sides[Math.floor(i/each)];out.push({i,side:s,x:s*board.x,y:board.top-i%each*board.gap,z:board.z,a:-s*board.turn})}
  return out
}
export const toWorld=(d,q)=>{const c=Math.cos(d.a),s=Math.sin(d.a);return {x:d.x+q.x*c+q.z*s,y:d.y+q.y,z:d.z-q.x*s+q.z*c}}
// The sides of the door with room for a board: taken(x,z) says whether something stands there; never none.
export function sidesOf(d,taken){
  const free=[-1,1].filter(s=>[.95,board.x,2.05].every(x=>{const q=toWorld(d,{x:s*x,y:0,z:-.55});return !taken(q.x,q.z)}))
  return free.length?free:[1]
}
// The plate meant: the nearest to the line of sight from eye along dir (length 1); was is favoured a little, so that it
// does not flicker between two.
export function meant(list,eye,dir,was=-1){
  let best=-1,least=Infinity
  list.forEach((q,i)=>{
    const x=q.x-eye.x,y=q.y-eye.y,z=q.z-eye.z,l=Math.hypot(x,y,z)||1
    const off=Math.acos(Math.max(-1,Math.min(1,(x*dir.x+y*dir.y+z*dir.z)/l)))-(i===was?.015:0)
    if(off<least){least=off;best=i}
  })
  return best
}
// A name in at most two lines of a plate.
export function lines(name,most=17){
  const out=['']
  for(const word of name.replaceAll('"','').split(/\s+/)){
    const last=out[out.length-1]
    if(!last||(last+' '+word).length<=most)out[out.length-1]=last?last+' '+word:word
    else if(out.length<2)out.push(word)
    else{out[1]+='…';break}
  }
  return out.map(l=>l.length>most+6?l.slice(0,most+5)+'…':l)
}
