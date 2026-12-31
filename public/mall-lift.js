// B1969: a shopping centre's lift in play (mall.js has one while the player is in the centre). Where the car is says the
// shared clock (lift.js, server/lift.mjs), so everybody in the centre sees and rides the same one. E presses the button
// one looks at, the number keys press theirs, a finger touches them; before the doors E calls it.
import {solid} from './shapes.js'
import {T} from './art.js'
import {lift as shared,ding,ride} from './lift.js'
import {heightOf,seats} from './lift-rules.js'
import {room} from './lift-panel.js'
import {onScreen,tapped} from './lift-play.js'
import {TALL,yOf} from './mall-rules.js'
import * as R from './mall-lift-rules.js'
import {liftArt} from './mall-lift-art.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,onFrame,onKey,onSetup,testApi,p,w,net,camera,ui,down,seldom} from './game.js'

let now=null // the one of the centre the player is in
export function mallLift(m,root){
  const lift=shared(m.id),hs=R.heights(m),car=R.carOf(m),panel=R.panel(m),buttons=R.buttons(m),art=liftArt(root,m,panel,buttons)
  // Each level's solids with the lift's doors shut: made once.
  const shut=new Map(m.levels.map(l=>[l.n,[...l.solids,solid(m.lift.x+car.u1,m.lift.z,.16,2*R.half+.1,yOf(m,l.n)+TALL)]]))
  const small=m.small||R.small,U=x=>x-m.lift.x,V=z=>z-m.lift.z,ray=new T.Vector3()
  let q=lift.pose(),y=heightOf(lift.state,q,hs),looked=null,closer=0,music=null,wasOpen=true,talk=0,asked=0,full=false
  const riding=()=>R.inCar(m,U(p.x),V(p.z))&&Math.abs(p.y-y)<1.7
  const riders=()=>w.others.filter(o=>Math.abs(o.y-y)<2.5&&R.inCar(m,U(o.x),V(o.z))).length
  const press=b=>{
    if(!b||performance.now()-asked<200)return
    asked=performance.now();sound.tick()
    if(b.bell){ding();return toast(small[0])}
    if(b.open)return lift.open()
    if(b.to===q.at&&q.open>.5)return toast('Oled juba siin')
    lift.call(b.to)
  }
  const me={lift,buttons,press,art,
    get riding(){return riding()},get moving(){return riding()&&q.moving},get y(){return y},get q(){return q},get looked(){return looked},
    seen:(b,box)=>onScreen(m.lift.x+panel.u,y+panel.y+b.y,m.lift.z+panel.v-b.v,box),
    // The floor under (x,z), or null where the lift is not.
    floor:(x,z,h)=>R.inCar(m,U(x),V(z))&&Math.abs(h-y)<1.7?y:null,
    solids(level){
      const i=R.indexOf(m,level.n),here=q.at===i&&q.open>=.55
      return here&&(riding()||!full)?level.solids:shut.get(level.n)
    },
    // After walking: the car takes along whoever stands in it, awake or not; nobody stays in the shaft or in the doors.
    carry(dt){
      q=lift.pose();y=heightOf(lift.state,q,hs)
      const u=U(p.x),v=V(p.z),i=hs.reduce((b,h,k)=>Math.abs(h-p.y)<Math.abs(hs[b]-p.y)?k:b,0)
      if(R.inCar(m,u,v)){
        if(Math.abs(p.y-y)>1.7){ // no car here: the page was asleep, the server started anew
          const s=R.step(m);p.x=m.lift.x+s.u;p.z=m.lift.z+s.v;p.y=hs[i]+.09;G.vy=G.kick=0;G.grounded=true;net.update();return
        }
        if(q.moving||p.y<y){p.y=y+.09;G.vy=0;G.air=0;G.grounded=true;delete p.jump}
        if(q.moving){const r=.36;p.x=m.lift.x+Math.max(car.u0+r,Math.min(car.u1-r,u));p.z=m.lift.z+Math.max(car.v0+r,Math.min(car.v1-r,v));return}
      }
      if(q.open<.5||q.at!==i){const to=R.aside(m,u,v);if(to!==null){const d=to-u;p.x+=Math.sign(d)*Math.min(Math.abs(d),4*dt)}}
    },
    // Once a frame after that: the picture, the sounds, the page that is alone.
    draw(dt,n){
      const inside=riding(),floor=R.indexOf(m,n)
      lift.tick(inside);closer=inside?Math.min(1,closer+dt/.35):0
      full=!inside&&q.at===floor&&riders()>=seats
      looked=null
      if(inside&&!q.moving){camera.getWorldDirection(ray);const c=camera.position;looked=R.lookedAt(m,buttons,U(c.x),V(c.z),c.y-y,ray.x,ray.z,ray.y);if(looked?.to===q.at)looked=null}
      let at=0;while(at<hs.length-1&&y>hs[at+1]-m.h/2)at++
      art.set(q,y,{lit:lift.lit,looked,at,floor})
      const opening=q.open>0&&lift.state.shut==null,near=Math.hypot(U(p.x),V(p.z))
      if(opening&&!wasOpen&&near<30&&Math.abs(p.y-y)<3)ding(inside?0:near)
      wasOpen=opening
      if(q.moving&&inside){music??=ride();music?.speed(q.speed);G.shake=Math.max(G.shake,.014+.014*(1-q.speed))}
      else if(music){music.stop();music=null}
      document.body.classList.toggle('inLift',inside)
    },
    // Sets the prompt and says whether it did.
    prompt(n){
      if(down())return false
      if(riding()){
        if(q.moving)w.prompt('E','Vaata numbrit',()=>toast(small[talk++%small.length]))
        else{const b=looked||buttons.find(b=>b.to===R.usual(m,q.at??0));w.prompt('E',R.label(b),()=>press(b))}
        return true
      }
      const i=R.indexOf(m,n)
      if(!R.before(m,U(p.x),V(p.z)))return false
      if(q.at===i&&q.open>.5){if(!full)return false;w.prompt('E','Lift on täis',()=>toast(m.full||'Mine eskalaatorist või oota järgmist'));return true}
      if(!lift.lit(i))w.prompt('E','Kutsu lift',()=>{sound.tick();lift.call(i)})
      return true
    },
    // For view.js: the camera comes into the car with the player and goes up and down with it.
    get carries(){return me.moving},
    // Faced, the panel is seen over nobody's head: so near the player's own figure is not drawn.
    arm:(at,vx,vz)=>closer?Math.min(room(car,U(at.x),V(at.z),vx,vz),1+Math.max(0,.8-vx)*3)+(1-closer)*3:Infinity,
    exit(){music?.stop();music=null;document.body.classList.remove('inLift');now=null}
  }
  return now=me
}
// Everybody in the car stands on its floor, whatever their last message said (sync.js places them at 470).
onFrame(478.7,()=>{
  if(!w.game)return seldom
  if(!now?.q.moving)return
  const {x,z}=w.game.lift
  for(const o of net.players){
    if(o.id===net.id||o.room!==p.room)continue
    const a=G.actors.get(o.id)
    if(a&&Math.abs(a.position.x-x)<1.3&&Math.abs(a.position.z-z)<1.3&&Math.abs(a.position.y-now.y)<5)a.position.y=now.y+.09
  }
})
onKey(43.5,e=>{
  if(!now?.riding||ui.modal||down())return false
  const b=R.keyed(now.buttons,e.code,now.buttons.find(b=>b.to===now.q.at)?.id)
  if(!b)return false
  if(!now.q.moving)now.press(b)
  return true
})
onSetup(()=>tapped(()=>now?.riding&&!now.q.moving&&now.buttons,(b,box)=>now.seen(b,box),b=>now.press(b)))
testApi({mallLift:{get car(){return now&&{y:+now.y.toFixed(2),...now.q,...now.lift.state}},get riding(){return !!now?.riding},get looked(){return now?.looked?.id??null},screen:id=>now.seen(now.buttons.find(b=>b.id===id))}})
