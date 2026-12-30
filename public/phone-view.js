// B1799 (Rob): the phone comes up in 3D in the hand. phone.js opens and closes the page as before; here a hand with the
// phone rises beside the city, and the page, untouched, lies on its glass by a CSS matrix, so every app, key and field works
// as on the plain phone. On a small window, with touch buttons, on WebGPU or without the model the plain view stays
// (phone-view-rules.js layout).
import {layout,aside,cornerMatrix,css,finer,rest,step,below,fresh,sway,walkKeys,wide,eyesUp} from './phone-view-rules.js'
import * as hand from './phone-hand.js'
import {loading} from './loading.js'
import {lightNow} from './view.js'
import {throughEyes} from './first-person.js'
import {active as film} from './cutscene.js'
import {aboard} from './input.js'
import {G,onFrame,onDrawn,onSetup,testApi,phoneApp,renderer,camera,touch,copter,cab,down as fallen,p,w,seldom} from './game.js'

const box=document.getElementById('phone'),root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)')
let at=null,fine=1,coarse=false,off=false,up=false,t=0,last='',pressed=-1e9,down=false,timing=null
// B2322: in the Xbox app the page is a layer of its own and comes some pictures after the hand. A phone that sways would shimmer there:
// it is held still, and the page is seen once the hand is up.
const apart=()=>!!window.pageApart
const s=fresh(),typing=()=>box.contains(document.activeElement)&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)
const edge=(id,side)=>{const r=document.getElementById(id)?.getBoundingClientRect?.();return r?.width?r[side]:null}
function hud(){
  return {left:Math.max(edge('tasks','right')??0,edge('mapButton','right')??0)+12,right:edge('state','left')??innerWidth}
}
const driving=()=>!!p.ride||!!p.seat||!!cab.riding
// Puts the page on the glass or back into the plain view.
function place(){
  const space=hud();at=layout({width:innerWidth,height:innerHeight,hud:space,driving:driving(),touch:touch?.on,able:!off&&hand.ready()})
  fine=at&&!coarse?finer(devicePixelRatio):1;box.style.zoom=fine===1?'':fine;box.classList.toggle('finer',fine>1)
  box.classList.toggle('in-hand',!!at);document.body.classList.toggle('phone-in-hand',!!at&&box.open);last=''
  if(!at){box.style.transform=box.style.height=box.style.opacity='';return false}
  const {mid,room}=aside(at,space);root.style.setProperty('--phone-mid',mid+'px');root.style.setProperty('--phone-room',room+'px')
  box.style.height=at.h+'px'
  return true
}
const dress=()=>hand.dress(hand.lookOf(p.look,p.profile||{}),at.h,lightNow)
// The model's place for this moment.
function pose(){
  const low=below(t)*(innerHeight-at.y+at.h*at.k/2+80),r=hand.rig
  r.position.set(at.x-innerWidth/2+s.x,innerHeight/2-at.y-low+s.y,0)
  r.rotation.set(rest[0]-.35*below(t),rest[1],rest[2]-s.z-.16*below(t));r.scale.setScalar(at.k)
}
function lay(){
  const q=hand.corners(innerWidth,innerHeight,at.h),m=css(cornerMatrix(wide,at.h,q),fine)
  if(m!==last){last=m;box.style.transform=m}
  return q
}
// A browser that does not scale a zoomed page's matrix as Chrome does goes without the finer page.
function check(q){
  const r=box.getBoundingClientRect(),x=q.map(c=>c[0]),y=q.map(c=>c[1])
  if(Math.abs(r.left-Math.min(...x))+Math.abs(r.right-Math.max(...x))+Math.abs(r.top-Math.min(...y))+Math.abs(r.bottom-Math.max(...y))<8)return
  coarse=true;place();lay()
}
// Opened before the model was there: it is fetched (again), and comes up if the phone was only just opened; else the next time.
function late(){const mine=timing;hand.load().then(list=>{if(list&&up&&!at&&timing===mine&&performance.now()-mine.from<1500&&!typing())show()})}
let ride=false
function show(){
  timing={from:performance.now()};up=true;ride=driving();raise()
  if(!place()){t=0;if(!hand.ready())late();return}
  if(still.matches)t=1
  else if(apart())box.style.opacity='0'
  dress();pose()
  const q=lay();if(fine>1)check(q)
}
// The messages come back to the middle once the hand is gone.
const clear=()=>document.body.classList.remove('phone-in-hand')
function hide(){up=false;down=false;if(!at)clear()}
const heading=()=>{const e=camera.matrixWorld.elements;return [Math.atan2(e[8],e[10]),Math.asin(Math.max(-1,Math.min(1,e[9])))]}
let was=null
// B1958: through one's own eyes while the phone is in the hand; before the camera is placed (view.js 500).
onFrame(499,()=>throughEyes(eyesUp({open:box.open,tilted:up&&!!at,app:phoneApp.app,down:fallen()||!!G.rescue,caught:!!G.pinned,hanging:!!(p.climb||p.hang),
  film:film(),aboard:aboard(),craft:!!(G.heli||G.boat||G.wheel||G.cabin),drone:copter.flying,bino:!!G.bino})))
const raise=onFrame(597,dt=>{ // after the camera has its last word
  if(!up&&!t){was=null;return seldom}
  if(up&&ride!==driving()){ride=driving();place()}
  if(!at){t=0;clear();return}
  t=step(t,up,dt,still.matches)
  if(up&&t>=1&&timing&&!timing.up)timing.up=performance.now()-timing.from
  if(!t){at=null;clear();hand.free();return}
  const h=heading(),turn=was?[Math.atan2(Math.sin(h[0]-was[0]),Math.cos(h[0]-was[0]))/dt,(h[1]-was[1])/dt]:[0,0];was=h
  sway(s,{turn,pace:!p.ride&&p.moving&&!p.seat?G.sprint?6.5:3.4:0,busy:down||typing()||performance.now()-pressed<700,still:still.matches||apart()},dt)
  pose();dress()
  if(!box.open)return
  if(apart()){const seen=t<1?'0':'';if(box.style.opacity!==seen)box.style.opacity=seen;if(t<1)return}
  lay()
})
onDrawn(600,()=>{
  if(!at||!t)return
  // From a little left of the fingertips to the right edge of the window, and down to its foot.
  hand.draw(renderer,{width:innerWidth,height:innerHeight},[Math.max(0,at.left-46),Math.max(0,at.y-at.h*at.k/2-46),innerWidth,innerHeight])
})
// With the phone up in 3D one goes on walking: W, A, S and D and the arrows left and right, but not while writing.
const afoot=()=>up&&!!at&&!w.game&&p.room==='city'&&!p.ride&&!p.seat&&!G.passenger&&!G.heli&&!G.boat&&!copter.flying&&!cab.riding&&!G.rescue
onSetup(()=>{
  phoneApp.onShown=show;phoneApp.onHidden=hide
  Object.defineProperty(phoneApp,'walks',{get:()=>afoot()&&!typing()})
  phoneApp.walkKey=e=>{if(!phoneApp.walks||!walkKeys.has(e.code)||e.ctrlKey||e.metaKey||e.altKey)return false;G.keys.press(e.code,p.ride);return true}
  const press=()=>{pressed=performance.now()}
  box.addEventListener('pointerdown',()=>{down=true;press()});addEventListener('pointerup',()=>{if(down)press();down=false});addEventListener('pointercancel',()=>{down=false})
  box.addEventListener('pointermove',press);box.addEventListener('wheel',press,{passive:true})
  box.addEventListener('focusin',()=>{if(typing())G.keys.clear()}) // the walk ends where the writing begins
  addEventListener('resize',()=>{if(box.open)place()})
  // The file, the shape and the two small shaders are there before the phone is first wanted. B1958: the file (26 kB) is
  // asked for before the city's: behind them it came a minute late from a server just started. Not where fingers point.
  if(!matchMedia('(pointer:coarse)').matches)hand.load()
  const early=()=>{
    if(loading()||document.hidden)return setTimeout(early,1000)
    hand.load().then(list=>{
      if(!list)return setTimeout(early,10000) // a slow start: once more
      if(at)return
      hand.dress(hand.lookOf(p.look,p.profile||{}),Math.min(720,innerHeight-110),lightNow)
      if(!hand.prepared(renderer))return setTimeout(early,400)
      hand.rig.position.set(0,-9999,0);hand.draw(renderer,{width:innerWidth,height:innerHeight},[0,0,8,8]);hand.free()
    })
  }
  setTimeout(early,2500)
})
testApi({phoneView:{get at(){return at},get t(){return t},get sway(){return {...s}},get timing(){return timing},get fine(){return fine},get facts(){return hand.facts()},corners:()=>at&&hand.corners(innerWidth,innerHeight,at.h),place,plain(on){off=!!on},coarse(on){coarse=!!on}}}) // plain and coarse: to compare
