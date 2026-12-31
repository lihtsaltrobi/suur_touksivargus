// B1810: how anybody who is not a player goes down, one rule for all of them: walkers, the people of the scenes, guards
// and officers. physics.js tumble() is the motion, from the pose they had to lying within a second: a shot makes the
// knees give way and the body sinks (how 'shot'), a blow, a car or a blast throws it, both along the way of the shot or
// blow, with variants by the seed `since` (net.now() ms), so every page that has the seed draws the same fall.
// Nobody is put flat by hand (rotation.x=π/2) any more; tests/falls.test.mjs looks for it.
// Only those who are falling cost anything: a few joints each picture for 1.1 s, then they lie still.
import {headingTo} from './facing.js'
import {tumble,slide,stance} from './physics.js'
import {feel} from './face-art.js'
import {G,net,floor,onFrame,seldom} from './game.js'

const falling=new Set(),lying=1.1,ease=k=>1-(1-k)*(1-k)
// The height of the ground round `at` in the frame of a figure there with this heading and scale, for tumble(). An edge
// deeper than a kerb (a quay, a stairwell) does not pull a limb down with it.
export function groundBy(at,heading,scale=1){
  const c=Math.cos(heading),s=Math.sin(heading),y=floor(at.x,at.z,at.y)
  return (x,z)=>Math.max(-.4,Math.min(.4,floor(at.x+(x*c+z*s)*scale,at.z+(z*c-x*s)*scale,at.y)-y))/scale
}
// B2328: the same place for the compiled physics: the floors from the figure's own down, and what stands within a body's length.
export function placeBy(at,heading,scale=1){
  const y=floor(at.x,at.z,at.y),top=at.y+.6
  return {x:at.x,y,z:at.z,a:heading,scale,height:(x,z,h)=>floor(x,z,Math.min(h,top)),
    walls:G.walls.filter(b=>b.line?b.minX<at.x+3&&b.maxX>at.x-3&&b.minZ<at.z+3&&b.maxZ>at.z-3:Math.hypot(b.x-at.x,b.z-at.z)<3+Math.hypot(b.w,b.d)/2)}
}
// Where a throw of so many metres along the heading `way` ends, short of a wall, at the same height over the ground.
export function throwTo(q,way,metres){
  const end=slide({x:q.x,y:q.y,z:q.z},way,metres,G.walls)
  end.y=q.y+floor(end.x,end.z,q.y)-floor(q.x,q.z,q.y)
  return end
}
export const throws={car:2.2,blast:1.6,blow:.5}
// The heading a hit from `from` {x,z} sends them; null without one (the seed then chooses).
export const awayFrom=(from,q)=>from?headingTo(from,q):null
// o: what stands in the world with its feet at o.position, turned by rotation.y (kept: the fall turns, not the figure).
// model: the figure with the joints, o itself or inside it. to: where they end up, for one who falls off something;
// otherwise a car, a blast or a blow (`how`) throws them by itself, unless to is null. also(k): 0 to 1 with the fall,
// for what they drop. A `since` long ago lies there at once. seed: the variant, `since` unless given.
export function fall(o,model,{how='shot',way=null,since=net.now(),seed=since,to,was=stance(model),also}={}){
  const heading=o.rotation.y,start={x:o.position.x,y:o.position.y,z:o.position.z},shot=how==='shot'
  since=Math.min(since,net.now())
  if(to===undefined&&way!=null&&throws[how])to=throwTo(start,way,throws[how])
  to??=start
  const f={o,model,since,start,to,also,
    // Down off a height as a thing falls; up from a seat (whose figure stands sunk) quickly.
    drop:to.y<start.y-.3?Math.sqrt((start.y-to.y)/7):.2,
    pose:tumble(seed,way!=null,{shot,was,turn:way==null?0:heading-way,ground:groundBy(to,heading,o.scale.x*(model===o?1:model.scale.x)),place:placeBy(to,heading,o.scale.x*(model===o?1:model.scale.x))})}
  o.rotation.set(0,heading,0)
  if(net.now()-since<3000)feel(model,'hurt',8) // B1293
  falling.add(f);draw(f);dropping()
}
function draw(f){
  const age=(net.now()-f.since)/1000,{o,start,to}=f,k=ease(Math.min(1,Math.max(0,age/.62))),d=Math.min(1,Math.max(0,age/f.drop))
  o.position.set(start.x+(to.x-start.x)*k,start.y+(to.y-start.y)*d*d,start.z+(to.z-start.z)*k)
  f.pose(f.model,Math.min(lying,Math.max(0,age)));f.also?.(k)
  if(age>=(f.pose.ends||lying)||!o.parent)falling.delete(f)
}
// Up again (or taken away) before the fall is over.
export function stopFall(o){for(const f of falling)if(f.o===o)falling.delete(f)}
// After everything that places people, before the picture.
const dropping=onFrame(486,()=>{if(!falling.size)return seldom;for(const f of falling)draw(f)})
// An officer run over or shoved off, who gets up again: police-play.js draws it by its own clock and reports `fall`, from
// which the other players' pages make the same one (knockPose).
export const knockPose=(o,[seed,turn],was)=>tumble(seed,true,{turn,was,ground:groundBy(o.position,o.rotation.y,o.scale.x),place:placeBy(o.position,o.rotation.y,o.scale.x)})
export function knock(o,way){
  const how=[Math.floor(net.now())%1e9,+(o.rotation.y-way).toFixed(3)]
  return {at:G.elapsed,fall:how,pose:knockPose(o,how,stance(o))}
}
