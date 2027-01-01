// B2428: a controller on the big map (big-map.js, gamepad.js). The cross stays in the middle of what is free of the window and the map moves
// under it: with either stick, faster the further it is pushed; near a sign it slows down, and let go there it comes to rest on the sign.
// The D-pad goes from sign to sign. Pure: px of the map, seconds.
export const SNAP=46,STICKY=34,SPEED=1.05,ZOOM=2.6
// The share of the map's width a second for a push of 0 to 1: a light push is fine work.
export const speed=push=>{const q=Math.min(1,Math.max(0,push));return SPEED*(.22*q+.78*q*q*q)}
const from=(t,u,v)=>Math.hypot(t.u-u,t.v-v)
// The sign nearest to the cross within r px: of two as near, the one drawn first (it matters more).
export function nearest(list,u,v,r=SNAP){
  let best=null,d=r
  for(const t of list){const q=from(t,u,v);if(q<d){d=q;best=t}}
  return best
}
// How much of its speed is left with a sign under the cross.
export const grip=(list,u,v)=>{const t=nearest(list,u,v,STICKY);return t?.45+.55*from(t,u,v)/STICKY:1}
const ways={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}
// The next sign in a direction: near, and rather straight on than to the side. null: none there.
export function next(list,u,v,dir){
  const [a,b]=ways[dir];let best=null,least=Infinity
  for(const t of list){
    const x=t.u-u,z=t.v-v,on=x*a+z*b,off=Math.abs(x*b-z*a)
    if(on<14||off>on*1.7)continue
    const cost=on+off*1.8;if(cost<least){least=cost;best=t}
  }
  return best
}
// Without one the map goes a third of its free part on.
export const onward=(w,h,dir)=>[ways[dir][0]*w/3,ways[dir][1]*h/3]
// The share of the way to where it glides that is made in dt.
export const glide=dt=>1-Math.exp(-11*dt)
// What the buttons do, for the line at the bottom: [button, words] in order. where: map, card, list (beside or below it).
export const help={
  map:[['cross','vali'],['square','lisa teele'],['triangle','minu juurde'],['l1','missioonid'],['r1','filtrid ja takso'],['circle','sulge']],
  card:[['cross','võta'],['circle','tagasi kaardile']],
  list:[['cross','ava'],['circle','tagasi kaardile']]
}
