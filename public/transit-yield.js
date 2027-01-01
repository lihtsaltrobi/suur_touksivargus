// B1001: buses, trolleybuses and trams keep the shared timetable (B979) and never wait for traffic, so
// traffic makes room for them. Pure helpers, so node tests can import them. A box is {x,z,a,hl,hw}:
// centre, yaw (facing -z at zero, as the game's vehicles), half length and half width.
import {point} from './transit.js'

// Metres of route ahead a vehicle is about to drive over: none while it stands at a stop with time
// left, a little once it is about to pull away, else what it covers in 2.5 s plus room to brake.
export function reach(v){
  if(v.state==='end')return 0
  if(v.wait>3||v.held)return 0 // B2238: held by somebody on the road, who may go over before it
  if(v.wait>0)return 10
  return Math.min(30,v.speed*2.5+6)
}
// The claimed stretch as obstacles for traffic, one every 3 m from the front: crossing cars wait
// before it (clearance() in spacing.js), hard so even an impatient car never pushes into it.
export function claim(r,front,ahead,side,y){
  const out=[]
  for(let s=1.5;s<ahead;s+=3){
    const q=point(r,front+s,side)
    out.push({x:q.x,y,z:q.z,a:Math.atan2(q.dx,q.dz)+Math.PI,ride:true,hard:true,claim:true,half:1.3})
  }
  return out
}
// B1982: one list (pieces, claim or boxes) of all the vehicles, one after another, added to out. near {x,z}: only of those that
// may reach within 60 m of it; a vehicle stands at its first section, the others behind that.
export function gathered(live,list,out=[],near=null){
  for(let i=0;i<live.length;i++){
    const v=live[i],all=v[list]
    if(near){const far=v.k.sections*(v.k.length+2)+60;if(Math.abs(v.x-near.x)>far||Math.abs(v.z-near.z)>far)continue}
    for(let k=0;k<all.length;k++)out.push(all[k])
  }
  return out
}
// B1982: whether vehicle `seat` keeps to its timetable in picture `beat`, or goes on as it went (buses.js update()); off: metres from the player.
// Near by in every one, then in every third, over FAR metres in every sixth.
export const NEARBY=60,FAR=150
export const busTurn=(off,seat,beat)=>off<NEARBY||(seat+beat)%(off>FAR?6:3)===0
// The same stretch as boxes, for shove().
export const claimBoxes=pieces=>pieces.map(q=>({x:q.x,z:q.z,a:q.a,hl:1.5,hw:1.27}))
// How far a car at (x,z) of the given heading, half length L and half width W, must move to leave
// every box. What is beside or ahead of a box goes sideways off the vehicle's line, to the side the
// car already leans to (right when dead centre, as for an ambulance); a car squarely behind backs
// off. from is where the car was pushed to last time: while the spot is still in the way it pushes on
// from there, so a car never swaps sides through a bus. null when (x,z) itself is clear.
export function shove(boxes,x,z,yaw,L=2.3,W=1,from=null){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw)
  const hit=(ox,oz)=>{
    let best=null
    for(const b of boxes){
      if(Math.abs(x-b.x)>20||Math.abs(z-b.z)>20)continue
      const sx=Math.cos(b.a),sz=-Math.sin(b.a),bx=-Math.sin(b.a),bz=-Math.cos(b.a)
      const px=x+ox-b.x,pz=z+oz-b.z,u=px*sx+pz*sz,v=px*bx+pz*bz
      // The car's half extents across and along the box, from its four corners.
      const eu=L*Math.abs(fx*sx+fz*sz)+W*Math.abs(fx*sz-fz*sx),ev=L*Math.abs(fx*bx+fz*bz)+W*Math.abs(fx*bz-fz*bx)
      if(v+ev<=-b.hl||v-ev>=b.hl||Math.abs(u)>=b.hw+eu)continue
      // Squarely behind it, as where its rear swung over a car's lane in a turn: back out of it.
      const back=v<-b.hl&&Math.abs(u)<b.hw
      const need=back?-(b.hl+ev+.05)-v:(u<0?-1:1)*(b.hw+eu+.05)-u
      if(!best||Math.abs(need)>Math.abs(best.need))best=back?{need,sx:bx,sz:bz}:{need,sx,sz}
    }
    return best
  }
  if(!hit(0,0))return null
  let ox=from?.x||0,oz=from?.z||0
  // A push out of one box can land the car in its neighbour.
  for(let pass=0;pass<3;pass++){
    const b=hit(ox,oz)
    if(!b)break
    ox+=b.sx*b.need;oz+=b.sz*b.need
  }
  return {x:ox,z:oz}
}
// B2388: how far to the right a car (x, z, yaw, L half its length) has to keep for a siren that comes along its street (boxes: signals-rules.js sirenBoxes), or to
// the left where that one passes on its right; 0 when it is in nobody's way. Who crosses its way waits before it (clearance() in spacing.js).
const ASIDE=2.75
export function pullOver(boxes,x,z,yaw,L=2.3){
  const s=Math.sin(yaw),c=Math.cos(yaw);let most=0
  for(let i=0;i<boxes.length;i++){
    const b=boxes[i],dx=b.x-x,dz=b.z-z
    if(Math.abs(dx)>14||Math.abs(dz)>14||Math.abs(Math.cos(b.a-yaw))<.6||Math.abs(dx*s+dz*c)>b.hl+L+6)continue
    const right=dx*c-dz*s
    if(Math.abs(right)>=ASIDE)continue
    const by=right>1.2?right-ASIDE:right+ASIDE
    if(Math.abs(by)>Math.abs(most))most=by
  }
  return most
}
// Eases an offset toward the target at rate metres per second: quick out of the way, slow back.
export function ease(off,target,dt,out=8,back=1.2){
  const tx=target?.x||0,tz=target?.z||0,dx=tx-off.x,dz=tz-off.z,d=Math.hypot(dx,dz)
  if(d<1e-4)return off
  const step=Math.min(d,(target?out:back)*dt)
  off.x+=dx/d*step;off.z+=dz/d*step
  return off
}
