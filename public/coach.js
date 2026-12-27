// B1039: riding the Kiirtigu coach Tallinn–Tartu (B1404: and Rannakajakas Tallinn–Pärnu). Boarding, stops, the ticket and fast-forward are
// the city bus ride (busride.js); this adds the window seat view, the arrival time and the line on
// the map. C switches between the seat and the view from outside.
import {G,onFrame,onKey,onUi,onSetup,testApi,w,town,camera,seldom} from './game.js'
import {seatView,until,span,duration,terminals,realTime,operator} from './coach-rules.js'
import './busride.js' // first: its bar is what the setup below adds to
import {upcoming} from './busride-rules.js'
import {point} from './transit.js'

let outside=false,extra=null,button=null
const riding=()=>G.passenger?.kind===8&&!w.game
const coaches=()=>town.transit.network.routes.filter(r=>r.mode===8)
// After view.js (500): the camera sits in the window seat and turns with the free look.
onFrame(505,()=>{
  G.cabin=riding()&&!outside // B1083: no snow or rain inside the cabin (view.js)
  if(!G.cabin)return seldom
  const s=seatView(G.passenger,G.vehicleLook,G.pitch)
  camera.position.set(s.x,s.y,s.z);camera.rotation.set(s.pitch,s.yaw,0,'YXZ')
})
const toggle=()=>{outside=!outside;button.blur?.()}
// Before the HUD keys (20), where C would open the wardrobe.
onKey(16,e=>{if(e.code==='KeyC'&&riding()){toggle();return true}})
onSetup(()=>{
  const hud=document.getElementById('busride')
  extra=document.createElement('span');extra.className='coach'
  button=document.createElement('button');button.type='button';button.className='coach'
  button.onclick=toggle
  hud.append(extra,button)
  w.coach={map}
})
// Arrival at the chosen stop, else the next one: real time like the real trip. B1085: the countdown
// first and the time marked as real, since the HUD clock beside it is the fast city clock.
onUi(463,()=>{
  if(!extra)return
  const on=riding()
  extra.hidden=button.hidden=!on
  if(!on){const dest=extra.parentNode.querySelectorAll('span')[1];if(dest?.hidden)dest.hidden=false;return}
  // In place of the bus line's "Sihtpeatus …", which would make the bar too long.
  const dest=extra.parentNode.querySelectorAll('span')[1]
  if(dest&&!dest.hidden)dest.hidden=true
  const v=G.passenger,i=v.dest??v.r.stops.length-1,now=town.transit.clock(),s=until(v.r,v.dep,i,now)
  const text=v.r.names[i].replace(' bussijaam','')+' '+span(s)+' · päris kell '+realTime(now+s)
  if(extra.textContent!==text)extra.textContent=text
  const label='<kbd>C</kbd>'+(outside?'Istmelt':'Väljast')
  if(button.innerHTML!==label)button.innerHTML=label
})
// The passenger's own line on the big map and the country map: a band in the operator's colour with its stops named
// when zoomed out. B1408: only while you ride; before and after it the map shows no coach line.
const css=c=>'#'+c.toString(16).padStart(6,'0')
function map(c,X,Y,scale){
  if(!riding())return
  c.save();c.lineJoin='round';c.lineCap='round'
  for(const r of [G.passenger.r]){
    const o=operator(r)
    c.beginPath();for(const [u,v] of r.line)c.lineTo(X(u,v),Y(u,v))
    c.strokeStyle='#fff';c.lineWidth=6;c.stroke();c.strokeStyle=o.map;c.lineWidth=3.5;c.stroke()
    c.font='800 13px DM';c.lineWidth=4
    r.stops.forEach((d,i)=>{
      const q=point(r,d),u=X(q.x,q.z),v=Y(q.x,q.z)
      c.fillStyle=css(o.stripe);c.strokeStyle=css(o.body);c.beginPath();c.arc(u,v,5,0,Math.PI*2);c.fill();c.stroke()
      if(scale<.2){c.strokeStyle='#152033';c.fillStyle='#e8dcff';c.strokeText(r.names[i],u+8,v+4);c.fillText(r.names[i],u+8,v+4)}
    })
  }
  c.restore()
}
testApi({coach:{
  get outside(){return outside},toggle:()=>toggle(),terminals,
  routes:()=>coaches().map(r=>({index:r.index,ref:r.ref,company:r.company,to:r.to,names:r.names,length:r.length,duration:duration(r),fare:r.fare})),
  seat:()=>riding()&&{...seatView(G.passenger,G.vehicleLook,G.pitch),next:upcoming(G.passenger)},
  view:()=>({x:camera.position.x,y:camera.position.y,z:camera.position.z})
}})
