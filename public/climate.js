// B1727: the weather stations of Keskkonnaagentuur (weather-station-rules.js) on the map: a white mast with a wind
// vane and an ILMAJAAM board. E at one opens its desk, where a little money sets the season or the weather for the
// whole of Estonia. The server keeps that climate for everyone (server/climate.mjs) and sends it on joining and on
// every change; here the season changes in play (season.js setSeason: snow and ice, the materials' snow, tiles rebuilt
// with the season's trees and paths) and a chosen weather blends into the shared forecast (weather.js chosenWeather).
import {stations,reach,price,weathers,seasonLabel,blend,current} from './weather-station-rules.js'
import {dateAt,dateText,seasonAt,shownSeason} from './calendar-rules.js'
import {seasons,now as calendar,setSeason,onSeason} from './season.js'
import {chosenWeather} from './weather.js'
import {ownSky} from './weather-rules.js'
import {wintry,dressed} from './winter.js'
import {variant,prepare,compileAs} from './precompile.js'
import {snow as grimeSnow} from './grime.js'
import {wet} from './wet.js'
import {gates,GROUPS} from './wet-rules.js'
import {group,box,cyl,sign} from './art.js'
import {freeze,lift} from './freeze.js'
import {toast} from './hud.js'
import {releaseMouse} from './input.js'
import {euro} from './bank-rules.js'
import {onSetup,onFrame,onPrompt,ask,testApi,p,w,net,town,scene,outside,distance,floor,afar} from './game.js'

export const shared=()=>climate // the season and the chosen weather as the server has them (favours.js)
let climate=null,here=null,said='',masts=null,changes=0
let met=false,second=0,making=null,by=null,over=null,fixed=false // the change of season under way
const seen=400 // a mast is drawn within this of the player

// The season's look everywhere it was fixed when the page loaded; the built tiles are built again in it.
onSeason(s=>{
  wintry(scene)
  grimeSnow.value=s==='winter'?1:0
  const g=gates(s)
  wet.dark.value.set(...GROUPS.map(k=>g.dark[k]));wet.gloss.value.set(...GROUPS.map(k=>g.gloss[k]))
  for(const t of town?.tiles?.values()||[])if(t.ready)t.dirty=true
  changes++
})
function receive(m){
  if(!m||typeof m!=='object')return
  if(m.state){
    climate=current(m.state,net.now())
    if(!met){met=true;setSeason(climate.season)} // joining: behind the loading screen
    if(m.by&&climate.season!==calendar.season)by=m.by
    if(m.by&&m.weather)toast(m.by+' tellis ilmajaamast ilma: '+(weathers[m.weather]?.label||'').toLowerCase())
  }
  if(m.error)said={ok:false,text:m.error}
  if(m.done)said={ok:true,text:m.done}
  if(said&&(m.error||m.done))toast(said.text)
  if(open())draw()
}
onSetup(()=>{net.onClimate=receive;if(net.climate)receive(net.climate)})

// B2025: the season goes on with the game's date, and back to it when the time of one set at a station is up. The page and
// the server work it out alike from the server's clock (weather-station-rules.js current). The new season's programs are
// made first (winter.js dressed), or the picture stood still for 7 s on an Intel UHD: one by one from five minutes ahead
// when the calendar brings it, all at once when a player does. The season waits for them, but not for long.
const lead=5*60e3,patience=10e3
variant('season',()=>making&&making.season!==calendar.season?dressed(scene,making.season):null,{asked:true})
onFrame(175,()=>{
  if(!climate||fixed)return
  const now=net.now(),s=Math.floor(now/1000)
  if(s!==second){
    second=s
    const chosen=climate.chosen;climate=current(climate,now)
    if(chosen&&!climate.chosen)over=chosen.season
    const next=climate.season!==calendar.season?climate.season:shownSeason(climate,now+lead)
    if(next===calendar.season)making=null
    else if(making?.season!==next){
      making={season:next,ready:null,until:0}
      making.ready=next===climate.season?compileAs(()=>dressed(scene,next),patience):prepare('season')
    }
  }
  if(!making||making.season!==climate.season)return
  making.until||=now+patience
  if(!making.ready()&&now<making.until)return
  const was=calendar.season
  making=null
  if(!setSeason(climate.season)){fixed=true;return} // a test's own season stays
  const name=seasonLabel(climate.season)
  if(by||!climate.chosen)toast(by?by+' tegi Eestis '+name+' ('+seasonLabel(was)+' läbi)':over?'Ilmajaamast tellitud '+seasonLabel(over)+' sai läbi, kalendri järgi on '+name:'Algas '+name+': täna on '+dateText(dateAt(now))) // who ordered it has the receipt
  by=over=null
  if(open())draw()
})

// The chosen weather blends in over `blend` seconds and out again when its time is up (the server's clock).
onFrame(176,dt=>{
  const wx=climate?.weather,on=!!ownSky.kind||!!wx&&wx.until>net.now()
  if(on)chosenWeather.kind=ownSky.kind||wx.kind
  chosenWeather.mix=Math.max(0,Math.min(1,chosenWeather.mix+(on?1:-1)*Math.min(dt,.5)/(ownSky.kind?blend/5:blend)))
  if(!on&&chosenWeather.mix<=0)chosenWeather.kind=null
},{turn:true})

const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const panel=()=>document.getElementById('panel')
const open=()=>panel()?.open?panel().querySelector('#ilmajaam'):null
const left=kind=>Math.max(0,(climate?.next?.[kind]||0)-net.now())
const minutes=ms=>Math.ceil(ms/60e3)+' min'
function draw(){
  const s=panel().querySelector('section'),wx=climate?.weather,now=net.now()
  const row=(kind,list,label,current)=>{
    const wait=left(kind)
    return '<h3>'+label+' · '+euro(price[kind])+(wait?' · <small>järgmine vahetus '+minutes(wait)+' pärast</small>':'')+'</h3><p class=choices>'+
      list.map(([key,name])=>'<button data-'+kind+'="'+key+'"'+(key===current||wait||!here?' disabled':'')+'>'+name+(key===current?' ✓':'')+'</button>').join(' ')+'</p>'
  }
  panel().win.title(here?here.name:'Ilmajaam')
  s.innerHTML='<div id=ilmajaam>'+
    '<p class=sum><span>Aastaaeg <b>'+seasonLabel(calendar.season)+'</b>'+(climate?.chosen?' veel '+minutes(climate.chosen.until-now)+', siis '+seasonLabel(seasonAt(climate.chosen.until)):' ('+dateText(dateAt(now))+')')+'</span><span>Ilm <b>'+
    (wx&&wx.until>now?weathers[wx.kind].label+'</b> veel '+minutes(wx.until-now):'tavaline</b>')+'</span></p>'+
    row('season',Object.entries(seasons),'Aastaaeg terves Eestis',calendar.season)+
    row('weather',Object.entries(weathers).map(([k,v])=>[k,v.label]),'Ilm terves Eestis',wx&&wx.until>now?wx.kind:null)+
    (said?'<p class="said'+(said.ok?'':' bad')+'">'+esc(said.text)+'</p>':'')+
    '<p class=hint>Keskkonnaagentuuri ilmajaam. Muudatus kehtib kõigile mängijatele, ja Tõuksi Tõde kirjutab sellest. Tellitud ilm kestab umbes 12 minutit, aastaaeg tunni. Siis läheb kalender edasi, ja iga nädal algab uus aastaaeg.</p></div>'
}
function show(at){
  here=at||null;said=''
  const d=panel()
  document.getElementById('atlas')?.close()
  if(d.open)d.close()
  draw();d.showModal();releaseMouse()
  d.querySelector('section').onclick=e=>{
    const {season,weather}=e.target.dataset||{}
    if(!here||!net.online||!(season||weather))return
    net.send({climate:{at:here.id,...season?{season}:{weather}}})
  }
}

// The mast: a white lattice post with a box of instruments, a wind vane on top and the station's board.
function build(){
  masts=stations.map(s=>{
    const g=group(outside,s.x,0,s.z,0)
    box(g,0xf4f6f8,0,1.6,0,.12,3.2,.12)
    box(g,0xffffff,.45,1.3,0,.6,.5,.45);box(g,0xc9d2da,.45,1.02,0,.66,.06,.5)
    cyl(g,0x9aa6b2,0,3.3,0,.04,.3,.04);box(g,0x2b3a4a,.12,3.45,0,.5,.05,.05);box(g,0xe2513a,.34,3.45,0,.08,.16,.02)
    box(g,0xf4f6f8,-.6,.6,0,.08,1.2,.08)
    sign(g,'ILMAJAAM',-.6,1.35,.05,1.3,.32,'#1b5e9a','#ffffff')
    sign(g,s.name,-.6,1.02,.05,Math.max(1.1,s.name.length*.11),.26,'#ffffff','#1d2436')
    g.visible=false;return freeze(g)
  })
}
onFrame(484,()=>{
  if(p.room!=='city'){if(masts)for(const g of masts)g.visible=false;return}
  if(!masts)build()
  let far=Infinity
  stations.forEach((s,i)=>{
    const d=distance(s),g=masts[i],show=!w.game&&d<seen
    far=Math.min(far,d)
    g.visible=show
    if(show)lift(g,floor(s.x,s.z))
  })
  return afar(far,seen)
},{turn:true})
const near=()=>stations.find(s=>distance(s)<reach)
onPrompt(153.5,()=>{
  if(w.game||p.ride||p.seat||p.carry)return
  const s=near()
  return s&&ask('E',s.name+' · ilmajaam',()=>show(s))
})
testApi({climate:{stations,show,get climate(){return climate},get changes(){return changes},get chosen(){return {...chosenWeather}},
  get season(){return calendar.season},wish:(at,o)=>net.send({climate:{at,...o}})}})
