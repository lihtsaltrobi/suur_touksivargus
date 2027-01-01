// B1493: the loading screen. After joining (or a session resume), and after a teleport, a respawn or a fast travel
// that lands where the tiles are not in yet, a bar shows how far the 3×3 tiles round the player are (map, ground,
// roads, houses, aerial photos, models; loading-rules.js) and the player is held until they are all built. The tiles
// get most of each frame meanwhile (city.js rush) and the hidden view is not drawn. At most 20 s, or 45 while more keeps coming, then the game goes on whatever the network does; after 6 s only the map tile and the ground are
// awaited (B1523), so a hanging Overpass or Maa-amet request no longer keeps the player at the screen.
// Under ?test only joining shows it, unless a page opts in with sessionStorage 'loading-test' (check.mjs warps a lot).
import {hurry} from './bit-by-bit.js'
import {onSetup,onFrame,onUi,onKey,testApi,G,p,w,town} from './game.js'
import {cityReady,progress,start,step,advance,spent,shown,caption,jumped,relaxed,pictureWait,again} from './loading-rules.js'
import {made as pipes} from './gpu-patient.js'
import {full} from './tile-ahead.js'
import {ahead,current,elsewhere,kindsLater} from './precompile.js'
import {first,whole as drawWhole} from './portions.js'
import {patience} from './patient-rules.js'
import {over} from './screen.js'

let el=null,state=null,last=null,laterOn=false
const log=[]
const optIn=()=>{try{return location.search!=='?test'||sessionStorage.getItem('loading-test')==='1'}catch{return false}}
// Whether the screen holds the player (movement.js).
export const loading=()=>!!state?.visible
// B1837: whether the first picture is still held back for its programs (nothing is drawn yet), for the picture tools.
export const undrawn=()=>state?.reason==='join'&&!drawable

function screen(){
  if(el)return el
  el=document.createElement('div');el.id='loading';el.lang='et';el.hidden=true
  el.setAttribute('role','progressbar');el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','100')
  el.innerHTML='<div class="logo" aria-hidden="true"><span>SUUR</span><i></i><br>TÕUKSIVARGUS</div><strong></strong><div class="bar"><i></i></div><small></small>'
  over(el)
  return el
}
function begin(reason){
  state={...start(performance.now()),reason,visible:false}
  landing=reason==='join'?null:elsewhere();seenThere=-1
  town.rush(true);hurry(true);patience.on=false
}
function end(){
  const ms=Math.round(performance.now()-state.since)
  if(state.visible)log.push({reason:state.reason,ms,ready:state.ready?Math.round(state.ready-state.since):null,timedOut:!state.ready})
  // B1686: the programs of the states the game switches to while playing, made from here on. Once a page.
  if(state.reason==='join')made??=ahead()
  state=null;town.rush(false);hurry(false);patience.on=true
  G.begun=true // B1982: from here on the frames may be halved (between.js)
  drawWhole()
  if(!laterOn){laterOn=true;kindsLater()} // B2322
  if(el)el.hidden=true
}
function draw(){
  const s=progress(town.tiles.values(),full.least),share=shown(state,s.share),pct=Math.round(share*100)
  el.querySelector('strong').textContent=state.reason==='join'?'Laadin linna… teed, majad':'Laadin sihtkohta… teed, majad'
  el.querySelector('.bar i').style.width=pct+'%'
  el.querySelector('small').textContent=caption(s)
  el.setAttribute('aria-valuenow',String(pct))
}
onSetup(()=>begin('join'))
// After town.update (100) has the tiles round where the player is now.
onFrame(101,()=>{
  if(w.game){if(state)end();last=null;return}
  if(jumped(last,p)&&optIn()){if(state){again(state,performance.now());okAt=state.okAt=0}else begin('jump')}
  last={x:p.x,z:p.z}
  if(!state)return
  // B1523: past soft only the map tile and the ground are awaited; slow outside services fill in during play.
  const now=performance.now(),ok=cityReady(town.tiles.values(),relaxed(state,now),full.least)
  const under=town.current(p.x,p.z);state.bare=!under||!under.built&&!under.failed
  advance(state,progress(town.tiles.values(),full.least).share*1e4+pipes.count-pipes.waiting+town.steps,now)
  let draws=false // B1674: this frame draws although the city is not all there yet (precompile.js)
  // B1837: the programs of the first picture, made as the tiles come in; the picture is held back for them.
  if(state.reason==='join'){
    // B1982: not in the very first frame: the sky's light (view.js, later in it) is not in the scene yet, and every program
    // was made once for the city without it and then again, both kept for good.
    if(!pictured){pictured=current();G.stop=Math.max(G.stop||0,performance.now());return}
    const n=[...town.tiles.values()].filter(t=>t.built).length
    if(n!==seen){seen=n;pictured.add()}
    if(!ok)draws=pictured.draws()
    if(ok&&!drawable){
      okAt||=now
      if(!spent(state,now,pictureWait,okAt)&&!pictured.ready()){show();if(!pictured.draws())G.stop=Math.max(G.stop||0,performance.now());return}
      drawable=true
    }
    // B1982: then the picture itself, a portion at a time (portions.js), and the screen lifts after it.
    if(ok&&!whole){
      const {draw,done}=first(now)
      whole=done
      if(!done){show();if(!draw)G.stop=Math.max(G.stop||0,now);return}
    }
  }
  // B1674: under WebGPU the picture of where a jump lands is made whole behind the screen as well.
  if(landing&&(state.visible||!ok)){
    const n=[...town.tiles.values()].filter(t=>t.built).length
    if(n!==seenThere){seenThere=n;landing.add()}
    if(!ok)draws=landing.draws()
    else if(!landing.ready()&&!spent(state,now,pictureWait,state.okAt||=now)){show();if(!landing.draws())G.stop=Math.max(G.stop||0,now);return}
  }
  // Ready on the first look: no screen at all.
  if(!state.visible&&ok)return end()
  if(!step(state,ok,now))return end()
  show()
  // The screen covers the view: skip drawing it (main.js, like a hit-stop) until all is built, then draw the
  // last moments underneath so textures and shadows are up before it lifts.
  if(!state.ready&&!draws)G.stop=Math.max(G.stop||0,performance.now())
})
const show=()=>{if(!state.visible){state.visible=true;screen().hidden=false;draw()}}
let made=null,pictured=null,seen=-1,landing=null,seenThere=-1,okAt=0,drawable=false,whole=false
onUi(5,()=>{if(state?.visible)draw()})
// Keys wait too, so nothing starts behind the screen; F2 (bugs.js, 5) still reports a bug.
onKey(6,()=>loading())
testApi({loading:{get active(){return !!state},get shown(){return loading()},log,progress:()=>progress(town.tiles.values(),full.least),ready:()=>cityReady(town.tiles.values(),false,full.least)}})
