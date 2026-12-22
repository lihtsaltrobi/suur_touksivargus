// B1528: people are not ghosts. A player on foot who walks into a passer-by, a tourist, a busker or an officer
// stops against them or slides past them; a free walker steps aside (a stagger at a sprint) and may call out.
// Each person is a circle of RADIUS on the ground. Pure, for jostle.js and the tests.
import {say} from './valka-rules.js'
export const RADIUS=.3,REACH=2*RADIUS
// How far from a wall a push may leave the player: no closer than walking itself allows (movement.js). At .3 a player
// pushed between someone and a counter stood inside the walking margin and no step in any direction was free (B1688).
export const WALL=.32
// Only people within SCAN metres on both axes are looked at, gathered again every EVERY seconds: even a boosted
// sprint and a jogger head-on close under 3 m in that time.
export const SCAN=6,EVERY=.2
// A walker's route stays within a few hundred metres of its own tile (300 m wide, road-art.js), so tiles farther
// than this on either axis are not looked into at all.
export const TILE_REACH=450
// One a head above or below the other (a roof, a bridge) passes over them.
export const TALL=1.55
// Closing speeds (m/s, towards the person): from SHOUT a bump draws a call (a straight walk into someone is 4.7),
// from STAGGER (a sprint is 8) a free walker staggers back. Below EASE nobody is pushed at all.
export const EASE=.5,SHOUT=4,STAGGER=6.5
// The same person calls out at most once in QUIET seconds.
export const QUIET=10
export const shouts=['Ettevaatust!','Vaata ette!','Hei!','Ära trügi!','Kuhu sa tormad?']
// B1519: one over from Valka calls out in Latvian (valka-rules.js).
const calls={lv:say.lv.shouts}

// Whether q stands within r of x,z on both axes (no square root).
export const near=(q,x,z,r)=>Math.abs(q.x-x)<r&&Math.abs(q.z-z)<r
// The tiles' walkers (tile {x,z,walkers:[{actor:{position,visible}}]}) within r of x,z, into out.
// Tiles too far off to hold one are skipped without a look at their walkers.
export function gather(tiles,x,z,r,out=[]){
  out.length=0
  for(const t of tiles){
    if(Math.abs(t.x-x)>TILE_REACH+r||Math.abs(t.z-z)>TILE_REACH+r)continue
    for(const o of t.walkers)if(o.actor.visible&&near(o.actor.position,x,z,r))out.push(o)
  }
  return out
}
// Pushes me ({x,y,z}) out of every person in people ({x,y,z}) it overlaps, straight away from their middle. Only
// the part of the step towards them goes, the part along them stays: walking past someone slides round them.
// blocked(x,z): a wall or a prop there; then only the free axis moves (or nothing). heading: me's facing
// (p.a), to step out sideways from someone exactly on the same spot. from ({x,z}, optional): where me stood
// before this step. A long step (a slow frame) that would carry me into or right through someone stops where
// it first touched them and keeps only its part along them. Returns the contacts [{q,nx,nz,depth}], n pointing
// from q to me.
export function shoulder(me,people,blocked=()=>false,heading=0,from=null){
  const hits=[]
  for(const q of people){
    if(Math.abs(me.y-q.y)>TALL)continue
    let x=me.x,z=me.z,touched=false
    if(from){
      const fx=from.x-q.x,fz=from.z-q.z,mx=me.x-from.x,mz=me.z-from.z,a=mx*mx+mz*mz,b=fx*mx+fz*mz,c=fx*fx+fz*fz-REACH*REACH
      // Started clear of them and moving towards them: where the step first meets their circle.
      const disc=b*b-a*c,t=c>0&&b<0&&disc>0?(-b-Math.sqrt(disc))/a:1
      if(t<1){
        const cx=from.x+mx*t,cz=from.z+mz*t,nx=(cx-q.x)/REACH,nz=(cz-q.z)/REACH,rx=mx*(1-t),rz=mz*(1-t),into=rx*nx+rz*nz
        x=cx+rx-nx*into;z=cz+rz-nz*into;touched=true
      }
    }
    let dx=x-q.x,dz=z-q.z
    const d=Math.hypot(dx,dz)
    if(d<REACH){
      if(d<1e-6){dx=Math.cos(heading);dz=-Math.sin(heading)}else{dx/=d;dz/=d}
      x=q.x+dx*REACH;z=q.z+dz*REACH;touched=true
    }else if(touched){dx/=d;dz/=d}
    if(!touched)continue
    const depth=Math.max(0,REACH-Math.hypot(me.x-q.x,me.z-q.z))
    if(!blocked(x,z)){me.x=x;me.z=z}
    else if(!blocked(x,me.z))me.x=x
    else if(!blocked(me.x,z))me.z=z
    else continue
    hits.push({q,nx:dx,nz:dz,depth})
  }
  return hits
}
// How fast (m/s) a step of velocity vx,vz goes into someone along n (from them to the mover); 0 moving away.
export const closing=(vx,vz,nx,nz)=>Math.max(0,-(vx*nx+vz*nz))
// What a bump at this closing speed does to the person bumped. free: a passer-by walking their own way (not one
// standing at a stall, playing, sitting, talking or on duty); they step aside, or stagger at a sprint. shouted:
// when they last called out (s, undefined never); now in seconds. {step: metres pushed, duration: s, shout}.
export function reaction(speed,free,shouted,now){
  const step=!free||speed<EASE?0:speed>=STAGGER?.8:.3
  return {step,duration:speed>=STAGGER?.5:.35,shout:speed>=SHOUT&&!(now-shouted<QUIET)}
}
// The line a person calls out: the same one for the same person within one quiet spell. lang: the walker's own
// language when it brings one (B1519).
export function line(key,now,lang){
  let h=Math.floor(now/QUIET)
  for(const c of String(key))h=(h*31+c.charCodeAt(0))%9973
  const list=calls[lang]||shouts
  return list[h%list.length]
}
// The angle physics.js slide() takes to move someone along -n, away from the one who bumped into them.
export const away=(nx,nz)=>Math.atan2(nx,nz)
