import {group,orb,box,dispose} from './art.js'
import {grenade} from './weapons.js'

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
    g.vx*=.6;g.vz*=.6
  }
}

// Every client flies its own copy. Only the thrower's copy decides where it bursts.
export function grenades(root,ground,blocked){
  const live=[]
  const remove=g=>{dispose(g.o);live.splice(live.indexOf(g),1)}
  return {
    live,
    add([x,y,z,vx,vy,vz],owner,own){
      if(live.length>=24)return
      const o=group(root,x,y,z)
      orb(o,0x3f5a34,0,0,0,.2,.25,.2);box(o,0xd8c25a,0,.14,0,.08,.07,.08)
      live.push({o,x,y,z,vx,vy,vz,owner,own,age:0})
    },
    update(dt,burst){
      for(const g of [...live]){
        g.age+=dt
        for(let left=dt;left>0;left-=1/60)stepGrenade(g,Math.min(left,1/60),ground,blocked)
        g.o.position.set(g.x,g.y,g.z);g.o.rotation.x+=dt*7*Math.hypot(g.vx,g.vz)/13
        if(g.own&&g.age>=grenade.fuse){remove(g);burst(g)}
        else if(g.age>grenade.fuse+1.5)remove(g)
      }
    },
    // The thrower reported the burst, so its oldest copy here is done.
    clear(owner){const g=live.find(g=>g.owner===owner&&!g.own);if(g)remove(g)}
  }
}
