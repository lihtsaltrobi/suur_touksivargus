// The ski slopes in the world (B845): snow on the real pistes, lifts, a rental hut and a ski bus stop,
// and the player's skis, snowboard and lift rides. The rules live in ski.js.
import {box,cyl,group,sign,ink} from './art.js'
import {pavement} from './streets.js'
import {T} from './art.js'
import {areas,along,liftAt,liftSpeed,seat,station,onSnow,nearestArea,glide,skiing,fresh,surfaceAt} from './ski.js'
import {pack,unpack,poseAt} from './ski-tricks-rules.js'
import {kickers,point,back,side as skirt} from './ski-kickers.js'
import {skier} from './ski-pose.js'
import {near as trailsNear,heads,onTrail,nearestHead,snowy as trailSnow,width as trailWidth,km} from './trails.js'

const owns=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
// Calls fn(x,z,a) every `step` metres along a line.
function walk(line,step,fn){
  let left=0
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z),a=Math.atan2(x-u,z-v)
    for(;left<=len;left+=step)fn(x+(u-x)*left/len,z+(v-z)*left/len,a)
    left-=len
  }
}
const snowCap=0xf5fbff,pine=0x613925,paint=0xb83229
function chalet(g,w,d,rental=false){
  const front=d/2,peak=2.76+w*.215
  box(g,pine,0,.62,0,w,4.04,d)
  for(let i=0;i<12;i++)box(g,i%2?0xa35032:0x9c492c,0,.14+i*.216,0,w+.03,.199,d+.04)
  for(let i=0;i<7;i++)box(g,pine,0,2.62+i*w*.031,0,w*(1-i/7),w*.036,d)
  const span=w/2+.39
  for(const s of [-1,1]){
    for(const z of [-front,front])box(g,0xffe6b3,s*(w/2-.06),1.31,z,.155,2.68,.161)
    for(const [h,c] of [[0,0x243447],[.158,snowCap]])
      box(g,c,s*span/2,peak-span*.215+h,0,span*1.1,.19,d+.86).rotation.z=-s*.406
    const window=group(g,s*(w/2+.03),1.475,0,s*Math.PI/2)
    box(window,pine,0,0,0,1.52,1.14,.08)
    for(const x of [-.35,.35])box(window,0xffce68,x,0,.057,.65,.95,.053)
    box(window,snowCap,0,-.55,.09,1.59,.096,.19)
    if(rental){
      const x=1.38*s
      box(g,pine,x,1.42,front+.04,1.22,1.14,.094)
      for(const dx of [-.27,.27])for(const dy of [-.241,.241])
        box(g,0xffcf72,x+dx,1.42+dy,front+.103,.491,.431,.046)
      box(g,snowCap,x,.858,front+.139,1.326,.106,.227)
    }
  }
  box(g,0x34262a,0,1.076,front+.04,1.16,2.152,.107)
  box(g,paint,0,1.02,front+.098,.966,2.04,.062)
  box(g,0xffce76,0,1.503,front+.135,.717,.772,.023)
  box(g,0xf5ba45,.356,.97,front+.177,.097,.097,.11)
  box(g,pine,0,.115,front+.28,1.46,.23,.55)
  box(g,0x573f39,w*.31,peak-.19,-.37,.39,1.28,.43)
  box(g,snowCap,w*.31,peak+.46,-.37,.491,.112,.505)
}
function cushion(g,x,y){
  cyl(g,paint,x,y+.725,0,.52,1.55,.52)
  for(const h of [.46,1.16])cyl(g,snowCap,x,y+h,0,.54,.116,.54)
}
function lift(t,q,solid){
  const {cable}=seat(q.kind),chair=q.kind==='chair_lift',ground=(x,z)=>t.height(x,z)
  const [x,z]=q.line[0],[u,v]=q.line.at(-1)
  if(cable>1){
    walk(q.line,chair?45:38,(x,z)=>{
      // The top station's gantry carries the cable's last metres.
      if(!owns(t,x,z)||Math.hypot(u-x,v-z)<12)return
      const g=group(t.g,x,ground(x,z),z,0)
      cyl(g,0x8b96a3,0,cable/2+.3,0,.32,cable+.6,.32)
      cushion(g,0,0)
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
    // The last piece runs on to the top wheel, wherever the 10 m samples stopped.
    if(last&&Math.hypot(u-last[0],v-last[1])>.2&&owns(t,(u+last[0])/2,(v+last[1])/2)){
      const [a,b]=last,y0=ground(a,b)+cable+.5,y1=ground(u,v)+cable+.5,len=Math.hypot(u-a,v-b)
      const g=group(t.g,(u+a)/2,(y0+y1)/2,(v+b)/2,Math.atan2(a-u,b-v))
      box(g,ink,0,0,0,.06,.06,len+.1).rotation.x=Math.atan2(y1-y0,len)
    }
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
  if(owns(t,x,z)){
    // The drive house stands beside the boarding point, clear of the track.
    const a=liftAt(q.line,0).a,y=ground(x,z),g=group(t.g,x,y,z,a)
    const X=x-3.2*Math.cos(a)+1.5*Math.sin(a),Z=z+3.2*Math.sin(a)+1.5*Math.cos(a),Y=ground(X,Z)
    const station=group(g,-3.2,Y-y,1.5,Math.PI/2)
    chalet(station,2.4,2.4)
    sign(station,'TÕSTUK',0,2.414,1.291,1.97,.485,'#a22c21')
    t.solids.push(solid(X,Z,2.4,2.4,Y+3.49,a))
  }
  if(owns(t,u,v))top(t,q,u,v,cable,chair,ground,solid)
}
// The top station: a gantry with the return wheel where the cable ends, a deck where riders step off
// (3 m past the end, ski.js/slopes() move) and a hut beside it carrying the TIPP sign.
function top(t,q,u,v,cable,chair,ground,solid){
  const a=liftAt(q.line,q.length).a,y=ground(u,v),g=group(t.g,u,y,v,a),c=Math.cos(a),s=Math.sin(a)
  const at=(lx,lz)=>[u+lx*c+lz*s,v-lx*s+lz*c],rise=(lx,lz)=>ground(...at(lx,lz))-y
  // The deck follows the slope out of the station so it neither floats nor buries.
  const d0=rise(0,.4),d1=rise(0,-4.8)
  box(g,0x9a7552,0,(d0+d1)/2-.2,-2.2,3.2,.5,5.3).rotation.x=Math.atan2(d1-d0,5.2)
  if(cable>1){
    // Legs reach down to their own ground, so the gantry stands on a slope too.
    const L=chair?2.2:1.5,head=cable+.5,r=chair?1.7:1.1
    for(const lx of [-L,L]){
      const b=rise(lx,0)-.3
      cyl(g,0x8b96a3,lx,(b+head+.4)/2,0,.24,head+.4-b,.24)
      cushion(g,lx,b+.3)
      t.solids.push(solid(...at(lx,0),.5,.5,y+head,a))
    }
    box(g,0x8b96a3,0,head+.5,0,2*L+.4,.25,.35)
    cyl(g,0x3b4350,0,head,-r+.2,r,.22,r)
    box(g,0xb9442f,0,head+.35,-r+.2,r*2+.2,.5,r*2+.2)
    box(g,ink,0,head+.62,-r+.2,r*2+.4,.08,r*2+.4)
  }
  // The hut stands beside the deck on the flatter side, the rider walks out straight ahead.
  const hz=-2.2,hx=Math.abs(rise(-4.4,hz))<=Math.abs(rise(4.4,hz))?-4.4:4.4,hy=rise(hx,hz),f=-Math.sign(hx)
  const booth=group(g,hx,hy,hz,f*Math.PI/2)
  chalet(booth,2.8,2.6)
  sign(booth,'TIPP',0,2.42,1.365,1.661,.475,'#162a4a')
  t.solids.push(solid(...at(hx,hz),2.6,2.8,y+hy+3.55,a))
  t.keep.push([u,v,8])
}
function hut(t,a,solid){
  const {x,z}=a.hut,y=t.height(x,z),g=group(t.g,x,y,z,a.hut.a)
  chalet(g,4.4,3,true)
  for(const side of [-1,1]){
    box(g,pine,1.42*side,.564,1.906,1.28,.144,.123)
    for(let i=0;i<4;i++){
      const ski=group(g,side*(1+i*.265),.982,1.79)
      ski.rotation.z=-side*.089
      box(ski,[0x07977c,0xff651e,0x125bcc,0xffc333][i],0,0,0,.128,1.816,.072)
      box(ski,ink,0,-.085,.057,.131,.239,.088)
      box(ski,snowCap,0,.724,.045,.134,.09,.019)
    }
  }
  sign(g,'SUUSALAENUTUS',0,2.464,1.591,3.719,.527,'#16355c')
  sign(g,a.name,0,2.85,-1.546,2.67,.464,'#16355c').rotation.y=Math.PI
  t.solids.push(solid(x,z,4.4,3,y+3.96,a.hut.a))
  const s=a.stop,b=group(t.g,s.x,t.height(s.x,s.z),s.z,s.a)
  for(const side of [-1,1]){
    cyl(b,ink,side*1.41,1.25,0,.104,2.61,.104)
    sign(b,'SUUSABUSS',0,2.43,.107*side,2.88,.586,'#ff912e','#172233').rotation.y=side<0?Math.PI:0
  }
  box(b,pine,0,2.43,0,3.074,.68,.193)
  box(b,snowCap,0,2.81,0,3.284,.135,.59)
  t.keep.push([x,z,6],[s.x,s.z,2.5])
}
// B1887: a snow kicker (ski-kickers.js): a skin of snow over the tile's height, which carries the skier, a blue line
// along its lip as on real ones, and a pole at each end of the lip.
const snowPaint=new T.MeshLambertMaterial({color:0xdce9fa,side:T.DoubleSide}),bluePaint=new T.MeshLambertMaterial({color:0x2f7fe0,side:T.DoubleSide})
function skin(t,k,us,vs,h,paint){
  const at=[],index=[],n=vs.length
  for(const u of us)for(const v of vs){const [x,z]=point(k,u,v);at.push(x-t.x,t.height(x,z)+h,z-t.z)}
  for(let i=1;i<us.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j-1,b=a+1,c=i*n+j-1;index.push(a,b,c,b,c+1,c)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setIndex(index);geo.computeVertexNormals()
  const m=new T.Mesh(geo,paint);m.position.set(t.x,0,t.z);m.receiveShadow=m.userData.tileGeometry=true;t.g.add(m)
}
function kicker(t,k){
  const w=k.wide/2,vs=[-w-skirt,-w,-w/2,0,w/2,w,w+skirt],us=Array.from({length:8},(_,i)=>i*k.long/7)
  skin(t,k,[...us,k.long+back],vs,.1,snowPaint)
  skin(t,k,[k.long-.45,k.long-.02],[-w,-w/2,0,w/2,w],.13,bluePaint)
  for(const v of [-w,w-.16])skin(t,k,us,[v,v+.16],.13,bluePaint) // and its sides, to see the ramp from above
  for(const v of [-w-skirt/2,w+skirt/2]){
    const [x,z]=point(k,k.long,v)
    cyl(t.g,0x2f7fe0,x,t.height(x,z)+.6,z,.07,1.3,.07)
  }
}
// Tile scenery: snow on each piste, the lifts with their pylons and cable, the hut and the bus stop.
export function pistes(t,solid){
  for(const k of kickers)if(owns(t,k.x,k.z))kicker(t,k)
  for(const a of areas){
    if(Math.abs(a.x-t.x)>1200||Math.abs(a.z-t.z)>1200)continue
    const surface=pavement(t)
    for(const q of a.pistes){
      surface.band(q.line,q.width,.08,0xf3f7ff)
      const color=({novice:0x14ac75,easy:0x1568c9,intermediate:0xdf3521,advanced:ink})[q.level]||0x1568c9
      walk(q.line,43,(x,z,yaw)=>{
        for(const side of [-1,1]){
          const offset=(q.width/2+.35)*side,X=x+Math.cos(yaw)*offset,Z=z-Math.sin(yaw)*offset
          if(!owns(t,X,Z)||a.pistes.some(p=>p!==q&&along(p.line,X,Z).d<p.width/2)||a.lifts.some(l=>along(l.line,X,Z).d<3))continue
          const flag=group(t.g,X,t.height(X,Z),Z,yaw)
          cyl(flag,color,0,.924,0,.083,1.878,.083)
          box(flag,color,side*.4,1.566,0,.84,.638,.055)
          box(flag,snowCap,side*.4,1.536,0,.509,.102,.069)
        }
      })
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

// B1812: the cross-country and fitness trails through this tile (trails.js): a track of snow in winter, gravel otherwise,
// and the board at a network's trailhead.
export function trails(t){
  const list=trailsNear(t.x,t.z),here=heads.filter(h=>owns(t,h.x,h.z))
  if(!list.length&&!here.length)return
  const surface=pavement(t),winter=trailSnow()
  for(const q of list){
    surface.band(q.line,trailWidth,.06,winter?0xd9e2ee:0x9c8a6a) // groomed snow, a shade greyer than the snow round it
    walk(q.line,6,(x,z)=>{if(owns(t,x,z))t.keep.push([x,z,trailWidth/2+.6])})
    // A lit trail has a lamp post every 40 m beside it.
    if(q.lit)walk(q.line,40,(x,z,yaw)=>{
      const X=x+Math.cos(yaw)*(trailWidth/2+.7),Z=z-Math.sin(yaw)*(trailWidth/2+.7)
      if(!owns(t,X,Z))return
      const g=group(t.g,X,t.height(X,Z),Z,yaw)
      cyl(g,0x4a4f57,0,2.2,0,.08,4.4,.08);box(g,0x4a4f57,-.3,4.35,0,.7,.06,.06);box(g,0xfff1c4,-.6,4.28,0,.26,.08,.16)
      t.keep.push([X,Z,.8])
    })
  }
  surface.finish()
  for(const h of here){
    const g=group(t.g,h.x+2.2,t.height(h.x+2.2,h.z),h.z,0)
    for(const side of [-1,1])cyl(g,pine,side*.9,.95,0,.09,1.9,.09)
    sign(g,h.name,0,1.75,.05,Math.max(1.9,h.name.length*.12),.42,'#2f5d34','#ffffff')
    sign(g,(winter?'SUUSARADA · ':'TERVISERADA · ')+km(h)+(h.lit?' · VALGUSTATUD':''),0,1.3,.05,3.1,.32,'#ffffff','#2f5d34')
    if(winter)sign(g,'SUUSALAENUTUS · E',0,.9,.05,1.9,.26,'#16355c')
    t.keep.push([h.x+2.2,h.z,2])
  }
}

// The player's side: prompts at the hut, lifts and bus stop, lift rides and gliding.
// B1887: on(kind,detail) hears what happens on the snow: 'wear', 'lift', 'land', 'fall' (ski-play.js shows and scores it).
const worn={Ski:'Võta suusad ära',Board:'Võta lumelaud ära'},take={Ski:'Pane suusad alla',Board:'Pane lumelaud alla'}
const lifts={chair_lift:'Sõida toolitõstukiga üles',magic_carpet:'Sõida lintõstukiga üles'}
export function slopes({p,w,net,toast,floor,solids,inside,travel,on=()=>{}}){
  let lifting=null,rented=null,last='Ski'
  const st=fresh(),clear=()=>{Object.assign(st,fresh());p.ski=undefined}
  const area=()=>nearestArea(p.x,p.z)
  const ground=(x,z)=>floor(x,z)+.08
  function wear(type){
    if(p.ride&&!skiing(p.ride)||p.carry||p.seat)return
    p.ride=last=type;p.speed=0;clear()
    on('wear',type)
  }
  function off(crash=false){
    lifting=null
    if(!skiing(p.ride))return false
    p.ride='';p.speed=0;clear()
    if(crash){p.fall=net.now();on('fall');toast('Kukkusid! · E paneb lumel uuesti alla')}
    return true
  }
  const ride=q=>{lifting={lift:q,d:0,speed:liftSpeed(q)};p.speed=0;clear();on('lift')}
  // Taking them off is offered to a skier at a stop, never in the air; X works any time.
  const undo=()=>{if(!st.air&&Math.abs(p.speed)<2)w.prompt('X',worn[p.ride],()=>off(),true);return true}
  return {areas,off,state:st,
    get lifting(){return !!lifting},
    prompt(){
      if(lifting){w.prompt('E','Tõstuk · üleval '+Math.ceil((lifting.lift.length-lifting.d)/lifting.speed)+' s pärast',()=>{});return true}
      const a=area(),ski=skiing(p.ride)
      // B1812: a trailhead lends skis in winter; on a trail they go on and off as on a piste.
      if(!a&&!p.seat&&!p.carry&&(!p.ride||ski)){
        const h=trailSnow()&&nearestHead(p.x,p.z)
        if(h&&!ski){w.prompt('E','Laenuta suusad · '+h.name,()=>{rented='trail';wear('Ski')});return true}
        if(ski)return undo()
        if(rented==='trail'&&trailSnow()&&onTrail(p.x,p.z)){w.prompt('E',take[last],()=>wear(last));return true}
      }
      if(!a||p.ride&&!ski||p.seat)return false
      if(Math.hypot(a.hut.x-p.x,a.hut.z-p.z)<4.2&&!p.carry){
        if(!ski)w.prompt('E','Laenuta suusad · tasuta',()=>{rented=a;wear('Ski')})
        else w.prompt('E',p.ride==='Ski'?'Vaheta lumelaua vastu':'Vaheta suuskade vastu',()=>wear(p.ride==='Ski'?'Board':'Ski'))
        return true
      }
      const q=!p.carry&&station(a,p.x,p.z,4.5)
      if(q){w.prompt('E',lifts[q.kind]||'Sõida tõstukiga üles',()=>ride(q));return true}
      if(!ski&&Math.hypot(a.stop.x-p.x,a.stop.z-p.z)<2.5){w.prompt('E','Suusabuss · '+a.name,()=>travel(a.stop));return true}
      if(!ski&&rented===a&&!p.carry&&onSnow(a,p.x,p.z)){w.prompt('E',take[last],()=>wear(last));return true}
      if(ski)return undo()
      return false
    },
    // True while the lift or the skis move the player this frame.
    move(dt,input,frozen){
      if(lifting){
        const {lift:q}=lifting,end=q.length
        lifting.d=Math.min(end,lifting.d+lifting.speed*dt)
        const at=liftAt(q.line,lifting.d)
        Object.assign(p,{x:at.x,z:at.z,a:at.a,y:floor(at.x,at.z)+seat(q.kind).y,speed:lifting.speed,moving:false})
        if(lifting.d>=end){
          // Step off a few metres past the top station.
          p.x-=Math.sin(at.a)*3;p.z-=Math.cos(at.a)*3;p.y=ground(p.x,p.z);p.speed=0;clear()
          lifting=null;toast('Mäe otsas · '+(area()?.name||''))
        }
        return true
      }
      if(!skiing(p.ride))return false
      if(frozen){p.y=ground(p.x,p.z);p.moving=false;return true}
      const a=area(),winter=trailSnow(),near=solids().filter(b=>inside(b,p.x,p.z,8)&&!inside(b,p.x,p.z,.3))
      const blocked=(x,z,y)=>near.some(b=>b.h>y+.5&&!(b.base>y+1.8)&&inside(b,x,z,.3))
      const surface=surfaceAt(a,p.x,p.z,winter)||winter&&onTrail(p.x,p.z) // B1812
      Object.assign(st,{x:p.x,y:p.y,z:p.z,a:p.a,speed:p.speed,surface})
      const r=glide(st,input,dt,ground,blocked,surface,p.ride)
      Object.assign(p,{x:st.x,y:st.y,z:st.z,a:st.a,speed:st.speed})
      p.moving=st.speed>.3
      const crouch=Math.max(st.load,st.squash,st.air&&st.airT>.15?.35:0)
      const sway=st.wobble>0?Math.sin(st.wobble*21)*.22*st.wobble:0
      p.ski=pack({pitch:st.tilt+st.flip,yaw:st.yaw,lean:st.air?0:st.edge*.5*Math.min(1,st.speed/9)+sway,crouch,grab:st.grab})
      if(r.land)on('land',r.land)
      if(r.crash)off(true)
      return true
    },
    // Riders on a chair sit on a seat of their own; on the snow a snowboarder stands sideways.
    // time: when another player is drawn (sync.js), so their tricks go with their place; none for the player.
    pose(o,q,time){
      if(!o.body||o.pose)return
      if(!skiing(q.ride))return
      if(time==null)o.ski=unpack(q.ski)
      else{
        const list=o.skis??=[]
        if(q.t!==o.skiT){o.skiT=q.t;list.push([q.t,q.ski]);if(list.length>20)list.shift()}
        o.ski=poseAt(list,time)
      }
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
      if(!up)skier(o,q.ride,o.ski)
      if(up){
        o.bike.position.set(0,0,0);o.bike.rotation.set(0,0,0);o.body.position.y=.05;o.body.rotation.y=0
        const {legs,shins}=o.body.userData.joints
        for(const [i,l] of legs.entries()){l.rotation.x=1.45;shins[i].rotation.x=-1.45}
      }
    }
  }
}
