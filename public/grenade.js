import {group,orb,box,cyl,ink,dispose} from './art.js'
import {grenade} from './weapons.js'
import {handNear} from './guns.js'
import {thing} from './hand-model.js'

// B929: a thrown grenade leaves the thrower's hand and eases onto its real path.
export const handLead=age=>Math.max(0,1-age/.3)**2

// B1066: a throw goes where the thrower means it. It used to fly and roll about 17 m whatever stood in
// front, so the blast, 7 m wide, went off far behind everybody. reach is how near and how far an arm throws.
export const reach=[3,22]
// Who the throw is for: the one nearest to the line ahead, within a narrow cone and the arm's reach.
export function pick(from,angle,people){
  let best=null,least=Infinity
  for(const q of people){
    const u=q.x-from.x,v=q.z-from.z,d=Math.hypot(u,v),ahead=-u*Math.sin(angle)-v*Math.cos(angle)
    if(d>reach[1]||ahead<=0||Math.abs(q.y-from.y)>8)continue
    const off=Math.sqrt(Math.max(0,d*d-ahead*ahead))
    if(off>.9+d*.2)continue
    const score=off*2+d*.25
    if(score<least){best=q;least=score}
  }
  return best
}
// The flight [x,y,z,vx,vy,vz] from the hand that first touches down a step before the spot and rolls the rest.
export function lob(from,to){
  const u=to.x-from.x,v=to.z-from.z,far=Math.hypot(u,v)||1,d=Math.max(reach[0],Math.min(reach[1],far))
  const t=.42+d*.032,land=Math.max(1.5,d*.88-.3),k=land/far/t
  return [from.x,from.y,from.z,u*k,((to.y??0)+.1-from.y+7*t*t)/t,v*k].map(n=>Math.round(n*100)/100)
}

// One step of a thrown grenade: gravity, a bounce off the ground and off walls.
// ground(x,z) is the floor height, blocked(x,y,z) tells whether a wall is there.
export function stepGrenade(g,dt,ground,blocked){
  g.vy-=14*dt
  for(const [axis,speed] of [['x','vx'],['z','vz']]){
    const next={...g,[axis]:g[axis]+g[speed]*dt}
    if(blocked(next.x,g.y,next.z))g[speed]*=-.4
    else g[axis]=next[axis]
  }
  g.y+=g.vy*dt
  const floor=ground(g.x,g.z)+.1
  if(g.y<floor){
    g.y=floor
    g.vy=Math.abs(g.vy)>1?-g.vy*.4:0
    g.vx*=.4;g.vz*=.4
  }
}

// One step of a drone's bomb: it falls with the drone's speed and bursts on
// the first thing it touches. Returns whether it has landed.
export function stepBomb(g,dt,ground,blocked){
  g.vy-=14*dt
  const x=g.x+g.vx*dt,y=g.y+g.vy*dt,z=g.z+g.vz*dt,floor=ground(x,z)+.1
  if(y>floor&&blocked(x,y,z))return true
  Object.assign(g,{x,y:Math.max(y,floor),z})
  return y<=floor
}
// Where a bomb dropped now would land, for the pilot's marker.
export function landing(flight,ground,blocked,step=1/20){
  const [x,y,z,vx,vy,vz]=flight,g={x,y,z,vx,vy,vz}
  for(let t=0;t<4;t+=step)if(stepBomb(g,step,ground,blocked))break
  return g
}

// Every client flies its own copy. Only the thrower's copy decides where it bursts.
export function grenades(root,ground,blocked){
  const live=[]
  const remove=g=>{dispose(g.o);live.splice(live.indexOf(g),1)}
  return {
    live,
    add([x,y,z,vx,vy,vz],owner,own,bomb=false){
      if(live.length>=24)return
      const o=group(root,x,y,z)
      if(thing(o,bomb?'bomb':'grenade'));
      else if(bomb){
        orb(o,ink,0,-.08,0,.24,.36,.24);cyl(o,0xd5262b,0,.04,0,.2,.06,.2)
        box(o,ink,0,.2,0,.3,.16,.03);box(o,ink,0,.2,0,.03,.16,.3)
      }else{orb(o,0x3f5a34,0,0,0,.2,.25,.2);box(o,0xd8c25a,0,.14,0,.08,.07,.08)}
      const h=!bomb&&handNear(x,y,z),lead=h?{x:h.x-x,y:h.y-y,z:h.z-z}:{x:0,y:0,z:0}
      o.position.add(lead)
      live.push({o,x,y,z,vx,vy,vz,owner,own,bomb,age:0,lead})
    },
    update(dt,burst){
      for(const g of [...live]){
        g.age+=dt
        if(g.bomb){
          for(let left=dt;left>0&&!g.landed;left-=1/60)g.landed=stepBomb(g,Math.min(left,1/60),ground,blocked)
          g.o.position.set(g.x,g.y,g.z)
          if(g.landed&&g.own){remove(g);burst(g)}
          else if(g.age>6)remove(g)
          continue
        }
        for(let left=dt;left>0;left-=1/60)stepGrenade(g,Math.min(left,1/60),ground,blocked)
        const k=handLead(g.age)
        g.o.position.set(g.x+g.lead.x*k,g.y+g.lead.y*k,g.z+g.lead.z*k);g.o.rotation.x+=dt*7*Math.hypot(g.vx,g.vz)/13
        if(g.own&&g.age>=grenade.fuse){remove(g);burst(g)}
        else if(g.age>grenade.fuse+1.5)remove(g)
      }
    },
    // The thrower reported the burst, so its oldest copy here is done.
    clear(owner){const g=live.find(g=>g.owner===owner&&!g.own);if(g)remove(g)}
  }
}
