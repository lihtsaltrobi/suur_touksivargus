// B2224: the name and kind of the vehicle, boat, helicopter or plane one just got into, big at the lower right, gone
// after three seconds (ride-name-rules.js, style.css #rideName). A craft's own module gives it: G.boat.title or G.heli.title, [name, kind].
import {G,p,w,onFrame} from './game.js'
import {names,rideName,SHOWN} from './ride-name-rules.js'

const fresh=names()
let el=null,going=null
function build(){
  el=document.createElement('div');el.id='rideName';el.lang='et';el.hidden=true
  el.append(document.createElement('strong'),document.createElement('span'))
  document.querySelector('#notes').append(el)
}
export function hide(){going?.cancel();going=null;if(el)el.hidden=true}
function show({title,line}){
  if(!el)build()
  hide()
  el.firstChild.textContent=title;el.lastChild.textContent=line;el.hidden=false
  going=el.animate([{opacity:0},{opacity:1,offset:.06},{opacity:1,offset:.8},{opacity:0}],SHOWN*1000)
  going.onfinish=hide
}
onFrame(903,()=>{
  const craft=G.boat||G.heli,title=craft?.title
  const key=w.game?'':craft?title?'craft:'+title[0]:'':p.ride==='Bolt'?p.ride:p.ride?G.rideId||p.ride:''
  if(fresh(key,G.elapsed)){const n=craft?{title:title[0],line:title[1]}:rideName({type:p.ride,id:G.rideId,cab:p.cab,color:p.color,patrol:p.patrol,mupo:p.mupo});if(n)show(n)}
  else if(!key&&going)hide()
})
