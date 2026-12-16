// The ski slopes in the world (B845): snow on the real pistes, lifts, a rental hut and a ski bus stop,
// and the player's skis, snowboard and lift rides. The rules live in ski.js.
import {box,cyl,group,sign,ink} from './art.js'
import {pavement} from './streets.js'
import {areas,along,liftAt,liftSpeed,seat,station,onSnow,nearestArea,glide,skiing} from './ski.js'

const owns=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
const kinds={chair_lift:'chair lift','t-bar':'T-bar',platter:'platter lift',drag_lift:'drag lift',rope_tow:'rope tow','j-bar':'J-bar',magic_carpet:'carpet lift'}
// Calls fn(x,z,a) every `step` metres along a line.
function walk(line,step,fn){
  let left=0
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z),a=Math.atan2(x-u,z-v)
    for(;left<=len;left+=step)fn(x+(u-x)*left/len,z+(v-z)*left/len,a)
    left-=len
  }
}
function lift(t,q,solid){
  const {cable}=seat(q.kind),chair=q.kind==='chair_lift',ground=(x,z)=>t.height(x,z)
  if(cable>1){
    walk(q.line,chair?45:38,(x,z)=>{
      if(!owns(t,x,z))return
      const g=group(t.g,x,ground(x,z),z,0)
      cyl(g,0x8b96a3,0,cable/2+.3,0,.32,cable+.6,.32)
      box(g,0x8b96a3,0,cable+.5,0,chair?3.2:1.6,.18,.25)
    })
    // The cable as short straight pieces between samples, each drawn by the tile under its middle.
    let last
    walk(q.line,10,(x,z)=>{
      if(last&&owns(t,(x+last[0])/2,(z+last[1])/2)){
        const [u,v]=last,y0=ground(u,v)+cable+.5,y1=ground(x,z)+cable+.5,len=Math.hypot(x-u,z-v)
        const g=group(t.g,(x+u)/2,(y0+y1)/2,(z+v)/2,Math.atan2(u-x,v-z))
        box(g,ink,0,0,0,.06,.06,len+.1).rotation.x=Math.atan2(y1-y0,len)
      }
      last=[x,z]
    })
    // Empty chairs and T-bars hang along the line; the rider's own seat comes with the rider.
    walk(q.line,chair?16:14,(x,z,a)=>{
      if(!owns(t,x,z))return
      const top=ground(x,z)+cable+.5,g=group(t.g,x,top,z,a)
      if(chair){
        cyl(g,ink,0,-1.2,0,.05,2.4,.05)
        box(g,0x2f6fd0,0,-2.4,0,1.3,.1,.55);box(g,0x2f6fd0,0,-2.1,.28,1.3,.6,.08)
      }else{
        cyl(g,ink,0,-1.2,0,.04,2.4,.04);box(g,ink,0,-2.4,0,.9,.06,.06)
      }
    })
  }
  const [x,z]=q.line[0],[u,v]=q.line.at(-1)
  if(owns(t,x,z)){
    // The drive house stands beside the boarding point, clear of the track.
    const a=liftAt(q.line,0).a,y=ground(x,z),g=group(t.g,x,y,z,a)
    box(g,0xb9442f,-3.2,1.4,1.5,2.4,2.8,2.4);box(g,ink,-3.2,2.9,1.5,2.8,.25,2.8)
    sign(g,'TÕSTUK',0,cable>1?cable+1.6:2.6,0,2.4,.6,'#b9442f','#fff',true)
    t.solids.push(solid(x-3.2*Math.cos(a)+1.5*Math.sin(a),z+3.2*Math.sin(a)+1.5*Math.cos(a),2.4,2.4,y+3,a))
  }
  if(owns(t,u,v))sign(group(t.g,u,ground(u,v),v),'TIPP',0,cable>1?cable+1.6:2.6,0,1.6,.55,'#172233','#fff',true)
}
function hut(t,a,solid){
  const {x,z}=a.hut,y=t.height(x,z),g=group(t.g,x,y,z,a.hut.a)
  box(g,0x8a5a3c,0,1.3,0,4.4,2.6,3);box(g,0x5b3a2a,0,2.75,0,5,.3,3.6)
  box(g,0x3a2a22,0,1.05,1.51,1,2.1,.06)
  for(let i=0;i<5;i++)box(g,[0xd8342c,0x2c8ae8,0xffc12e,0x1fb37a,0xf2f2f2][i],-1.9+i*.3,1,1.75,.09,1.7,.03)
  sign(g,'SUUSALAENUTUS',0,3.4,0,4.2,.7,'#1d4f8f','#fff',true)
  t.solids.push(solid(x,z,4.4,3,y+2.9,a.hut.a))
  const s=a.stop,b=group(t.g,s.x,t.height(s.x,s.z),s.z)
  cyl(b,ink,0,1.3,0,.09,2.6,.09)
  sign(b,'SUUSABUSS',0,2.8,0,2.4,.55,'#ff6419','#172233',true)
  t.keep.push([x,z,6],[s.x,s.z,2.5])
}
// Tile scenery: snow on each piste, the lifts with their pylons and cable, the hut and the bus stop.
export function pistes(t,solid){
  for(const a of areas){
    if(Math.abs(a.x-t.x)>1200||Math.abs(a.z-t.z)>1200)continue
    const surface=pavement(t)
    for(const q of a.pistes){
      surface.band(q.line,q.width,.08,0xf3f7ff)
      walk(q.line,8,(x,z)=>{if(owns(t,x,z))t.keep.push([x,z,q.width/2+1])})
    }
    for(const q of a.lifts){
      surface.band(q.line,q.kind==='magic_carpet'?1.2:4,q.kind==='magic_carpet'?.2:.07,q.kind==='magic_carpet'?0x2b3140:0xe3ebf6)
      walk(q.line,8,(x,z)=>{if(owns(t,x,z))t.keep.push([x,z,4])})
      lift(t,q,solid)
    }
    surface.finish()
    if(owns(t,a.hut.x,a.hut.z))hut(t,a,solid)
  }
}

// The player's side: prompts at the hut, lifts and bus stop, lift rides and gliding.
export function slopes({p,w,net,toast,floor,solids,inside,travel}){
  let lifting=null,rented=null,last='Ski',jumpHeld=false
  const st={vy:0,air:false}
  const area=()=>nearestArea(p.x,p.z)
  const ground=(x,z)=>floor(x,z)+.08
  function wear(type){
    if(p.ride&&!skiing(p.ride)||p.carry||p.seat)return
    p.ride=last=type;p.speed=0;st.vy=0;st.air=false
    toast(type==='Ski'?'Skis on · A/D carve · S brake · Space jump · X off':'Snowboard on · A/D carve · S brake · Space jump · X off')
  }
  function off(crash=false){
    lifting=null
    if(!skiing(p.ride))return false
    p.ride='';p.speed=0;st.air=false;st.vy=0
    if(crash){p.fall=net.now();toast('Wipeout · E on the snow to clip back in')}
    return true
  }
  const ride=q=>{lifting={lift:q,d:0,speed:liftSpeed(q)};p.speed=0;st.air=false}
  return {areas,off,
    get lifting(){return !!lifting},
    prompt(){
      if(lifting){w.prompt('E',kinds[lifting.lift.kind]+' · '+Math.ceil((lifting.lift.length-lifting.d)/lifting.speed)+' s to the top',()=>{});return true}
      const a=area(),ski=skiing(p.ride)
      if(!a||p.ride&&!ski||p.seat)return false
      if(Math.hypot(a.hut.x-p.x,a.hut.z-p.z)<4.2&&!p.carry){
        if(!ski)w.prompt('E','Rent skis · free',()=>{rented=a;wear('Ski')})
        else w.prompt('E',p.ride==='Ski'?'Swap to a snowboard':'Swap to skis',()=>wear(p.ride==='Ski'?'Board':'Ski'))
        return true
      }
      const q=!p.carry&&station(a,p.x,p.z,4.5)
      if(q){w.prompt('E','Ride the '+kinds[q.kind]+' up',()=>ride(q));return true}
      if(!ski&&Math.hypot(a.stop.x-p.x,a.stop.z-p.z)<2.5){w.prompt('E','Suusabuss · '+a.name,()=>travel(a.stop));return true}
      if(!ski&&rented===a&&!p.carry&&onSnow(a,p.x,p.z)){w.prompt('E',last==='Ski'?'Skis on':'Snowboard on',()=>wear(last));return true}
      if(ski){w.prompt('X',p.ride==='Ski'?'Skis off':'Snowboard off',()=>off());return true}
      return false
    },
    // True while the lift or the skis move the player this frame.
    move(dt,{steer,push,brake,jump},frozen){
      if(lifting){
        const {lift:q}=lifting,end=q.length
        lifting.d=Math.min(end,lifting.d+lifting.speed*dt)
        const at=liftAt(q.line,lifting.d)
        Object.assign(p,{x:at.x,z:at.z,a:at.a,y:floor(at.x,at.z)+seat(q.kind).y,speed:lifting.speed,moving:false})
        if(lifting.d>=end){
          // Step off a few metres past the top station.
          p.x-=Math.sin(at.a)*3;p.z-=Math.cos(at.a)*3;p.y=ground(p.x,p.z);p.speed=0;st.vy=0
          lifting=null;toast('Top · '+(area()?.name||''))
        }
        return true
      }
      if(!skiing(p.ride))return false
      const tap=jump&&!jumpHeld;jumpHeld=jump
      if(frozen){p.y=ground(p.x,p.z);p.moving=false;return true}
      const a=area(),walls=solids()
      const blocked=(x,z,y)=>walls.some(b=>b.h>y+.5&&inside(b,x,z,.3)&&!inside(b,p.x,p.z,.3))
      const s={x:p.x,y:p.y,z:p.z,a:p.a,speed:p.speed,vy:st.vy,air:st.air}
      const r=glide(s,{steer,push,brake,jump:tap},dt,ground,blocked,onSnow(a,p.x,p.z))
      Object.assign(p,{x:s.x,y:s.y,z:s.z,a:s.a,speed:s.speed});st.vy=s.vy;st.air=s.air
      p.moving=s.speed>.3
      if(r.crash)off(true)
      return true
    },
    // Riders on a chair sit on a seat of their own; on the snow a snowboarder stands sideways.
    pose(o,q){
      if(!o.body||o.pose)return
      if(skiing(q.ride))o.body.rotation.y=q.ride==='Board'?-1.2:0
      const a=nearestArea(q.x,q.z,900)
      const up=a&&q.y-floor(q.x,q.z)>2.5&&a.lifts.find(l=>l.kind==='chair_lift'&&along(l.line,q.x,q.z).d<1.5)
      if(up&&!o.chair){
        o.chair=group(o)
        cyl(o.chair,ink,0,1.6,.35,.05,2.4,.05)
        box(o.chair,0x2f6fd0,0,.42,-.1,1.3,.1,.55);box(o.chair,0x2f6fd0,0,.72,.2,1.3,.6,.08)
      }
      if(o.chair)o.chair.visible=!!up
      // On a drag lift the bar from the cable sits behind the rider's hips, heading up the line.
      const towed=!up&&a&&Math.abs(q.speed||0)>1&&a.lifts.find(l=>seat(l.kind).cable>1&&l.kind!=='chair_lift'&&(({d,at})=>d<1.2&&Math.cos(liftAt(l.line,at).a-q.a)>.97)(along(l.line,q.x,q.z)))
      if(towed&&!o.towbar){o.towbar=group(o);cyl(o.towbar,ink,0,2.4,.25,.04,2.6,.04);box(o.towbar,ink,0,1.1,.25,.8,.06,.06)}
      if(o.towbar)o.towbar.visible=!!towed
      if(up){
        o.body.rotation.y=0
        const {legs,shins}=o.body.userData.joints
        for(const [i,l] of legs.entries()){l.rotation.x=1.45;shins[i].rotation.x=-1.45}
      }
    }
  }
}
