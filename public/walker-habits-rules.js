// B1176 (M108): passers-by with habits of their own. About six in ten, by the walker's id, now and then stop on
// their way: one checks the phone (a hand up before the chest, the head bent), one looks into a shop window (turned
// to the houses' side), one stops and looks round. Each kind stops in every slot of `every` seconds for `rest`
// seconds at a moment of its own; rests go by the town's shared clock only (animal-ways-rules.js rested and
// resting), so every client sees a walker stop at the same place at the same time. Pure rules for road-art.js.
export const kinds={
  phone:{every:[30,60],rest:[3,6]},
  window:{every:[25,50],rest:[2,5]},
  look:{every:[20,40],rest:[1.5,3]}
}
const order=['phone','window','look']
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n}
const unit=(id,salt)=>hash(salt+':'+id)/4294967296
export function habit(id){
  const u=unit(id,'habit')
  if(u>=.6)return null
  const kind=order[Math.floor(u/.2)],k=kinds[kind],between=([a,b],v)=>a+(b-a)*v
  return {kind,every:between(k.every,unit(id,'every')),rest:between(k.rest,unit(id,'rest')),at:unit(id,'at')}
}
// B1197's roles (daypart.js) carry things: the phone comes out only with a hand free (the left: a bag, a leash, a
// bottle and a broom are in the right), and one with a pram, a dog, a run or a broom on its hands only looks round
// when it stops. The stop itself is the same whatever the role, so a role changing never moves a walker.
const busy={phone:['shopper','parent','jogger','dogwalker','sweeper'],window:['parent','jogger','dogwalker','sweeper'],look:[]}
export const shown=(kind,role)=>busy[kind]?.includes(role)?'look':kind
// The pose a stop takes on a figure's joints (person-art.js; arms[0] is its left, at -x), after the walk's own:
// t in seconds, for a slow sway.
export function pose(kind,j,t){
  if(kind==='phone'){
    j.arms[0]?.rotation.set(.5,0,.18);j.forearms[0]?.rotation.set(1.6,0,0) // + is forward for a limb, as for the legs
    if(j.body)j.body.rotation.x-=.1
  }else if(kind==='look'&&j.body)j.body.rotation.y+=.35*Math.sin(t*.9)
}
// Seconds into the rest going on at time t, or -1 between rests (the same moments as animal-ways-rules.js resting).
export function into(t,w){
  if(!w)return -1
  const u=t-Math.floor(t/w.every)*w.every-w.at*(w.every-w.rest)
  return u>=0&&u<w.rest?u:-1
}
// How far a stop turns the walker from its way, eased in and out over ease seconds: towards a window on the houses'
// side (side +1 its right, -1 its left).
export const ease=.5
export function turn(kind,side,since,w){
  if(kind!=='window'||since<0)return 0
  return -side*1.25*Math.min(1,since/ease,(w.rest-since)/ease)
}
