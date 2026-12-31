// B2114: the radio in a lorry's cab (cab-radio-rules.js), on Y: off, then station by station. The host's words are written, not spoken.
import {stations,onAir,nextStation,line} from './cab-radio-rules.js'
import {stageBus} from './stage-audio.js'
import {audio} from './sound.js'
import {clack} from './cab-sound.js'
import {forecast} from './weather.js'
import {now as year} from './season.js'
import {job} from './haul.js'
import {byId} from './haul-places.js'
import {offer} from './pad-extras.js'
import {toast} from './hud.js'
import {G,p,net,ui,onKey,onFrame,seldom,distance,testApi} from './game.js'

const bus=stageBus('cab-radio',.3,audio),track={key:'',from:0,step:1,events:null}
let on=-1,said=''
export function tune(i=nextStation(on)){
  on=i;clack();const s=stations[on];said=''
  toast(s?'♪ '+s.name:'Raadio on väljas');if(!s)bus.quiet();return true
}
function about(){
  const t=net.now()/1000,season=year.season,j=job(),to=j?.on&&byId[j.to],day=new Date(net.now()).getDay()
  return {rain:forecast(t,season).rain,later:forecast(t+150,season).rain,snow:season==='winter',minutes:G.minutes,weekend:day===0||day===6,left:to?distance(to):null,to:to?.town}
}
onFrame(641.5,()=>{
  if(on<0||!G.cab?.at){if(bus.gain)bus.quiet();return seldom}
  const now=net.now()/1000,q=onAir(on,now)
  if(q.talks){
    if(bus.gain)bus.quiet()
    if(said!==q.key){said=q.key;toast(line(on,q.n,about()))}
    return
  }
  track.key=q.key;track.from=q.from;track.step=q.song.step;track.events=q.song.events;bus.play(track,1,now)
})
onKey(48.6,e=>{if(e.code!=='KeyY'||!G.cab?.at||G.carSong||ui.modal)return;return e.repeat||tune()})
offer('KeyY',()=>!!G.cab?.at&&!G.carSong&&(on<0?'Raadio':'Raadio · '+(stations[nextStation(on)]?.name||'välja')),null,true)
testApi({cabRadio:{tune,bus,get on(){return on},get said(){return said},about}})
