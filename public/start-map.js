// B1482: the start chooser on the welcome screen. A list (the office, the places of start-rules.js, the last spot,
// a point on the map) and a small map on the aerial atlas of the big M map (/atlas, map-view.js): drag or one finger
// pans, the wheel or two fingers zoom, a click or tap picks the point, which moves to the nearest free
// ground in the raw tiles (start-rules.js snap). The choice is kept in localStorage; join.js applies it on join.
import {keys,places,area,readChoice,readLast,startSpot,tilesAround,snap} from './start-rules.js'
import {fromCentre,wheelShift} from './map-rules.js'
import {arrive} from './resume.js'
import {spawn} from './game.js'

const store={
  get:k=>{try{return localStorage.getItem(k)}catch{return null}},
  set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
}
// True once join.js placed the player at a chosen start: main.js then keeps the joining spread off the spot.
export let started=false

export function startPicker(form){
  const box=form.querySelector('#start'),list=box.querySelector('select'),canvas=box.querySelector('canvas'),note=box.querySelector('output')
  const c=canvas.getContext('2d'),photos=new Map(),tiles=new Map(),touches=new Map()
  let choice=readChoice(store.get(keys.choice)),last=readLast(store.get(keys.last)),asked=0
  const mapOption=list.querySelector('option[value=map]'),lastOption=list.querySelector('option[value=last]')
  for(const q of places)lastOption.before(new Option(q.name,q.id))
  lastOption.disabled=!last
  if(choice.id==='last'&&!last)choice={id:''}
  // View: centre in world metres and CSS pixels per metre. Until the player moves it, the view holds every pin.
  let cx=1800,cz=900,zoom=.06,moved=false
  const size=()=>({w:canvas.clientWidth||300,h:canvas.clientHeight||180})
  const toWorld=(u,v)=>{const {w,h}=size();return {x:cx+(u-w/2)/zoom,z:cz+(v-h/2)/zoom}}
  const toScreen=(x,z)=>{const {w,h}=size();return {u:w/2+(x-cx)*zoom,v:h/2+(z-cz)*zoom}}
  const clampZoom=z=>Math.max(.025,Math.min(3,z))
  function pins(){
    const out=[{id:'',name:'Kontor',x:spawn.x,z:spawn.z},...places]
    if(last)out.push({id:'last',name:'Viimati',...last})
    if(choice.id==='map')out.push({id:'map',name:'',x:choice.x,z:choice.z})
    return out
  }
  function fit(){
    const {w,h}=size(),all=pins().filter(q=>Math.hypot(q.x-area.x,q.z-area.z)<area.r),xs=all.map(q=>q.x),zs=all.map(q=>q.z)
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
    zoom=clampZoom(Math.min((w-110)/(x1-x0||1),(h-50)/(z1-z0||1)))
    cx=(x0+x1)/2+30/zoom;cz=(z0+z1)/2
  }
  function draw(){
    const {w,h}=size(),dpr=Math.min(2,devicePixelRatio||1)
    if(!moved)fit()
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
    c.setTransform(dpr,0,0,dpr,0,0)
    c.fillStyle='#24344f';c.fillRect(0,0,w,h)
    // The 1.5 km aerial photos of the big map, only those in view.
    const a=toWorld(0,0),b=toWorld(w,h)
    for(let i=Math.round(a.x/1500);i<=Math.round(b.x/1500);i++)for(let j=Math.round(a.z/1500);j<=Math.round(b.z/1500);j++){
      const key=i+','+j
      if(!photos.has(key)){const img=new Image();img.onload=draw;img.src='/atlas/'+i+'/'+j;photos.set(key,img)}
      const img=photos.get(key)
      if(img.naturalWidth){const p=toScreen(i*1500-750,j*1500-750);c.drawImage(img,p.u,p.v,1500*zoom,1500*zoom)}
    }
    c.font='800 12px DM, Arial';c.textBaseline='middle'
    // Labels beside their pin, on the first side that overlaps no earlier label; the chosen one comes first.
    const shown=pins().sort((a,b)=>(b.id===choice.id)-(a.id===choice.id)),boxes=[]
    for(const q of shown){
      const {u,v}=toScreen(q.x,q.z),on=q.id===choice.id
      if(u<-20||v<-20||u>w+20||v>h+20)continue
      c.beginPath();c.arc(u,v,on?7:5,0,Math.PI*2)
      c.fillStyle=on||q.id==='map'?'#ffca28':'#ffffff';c.fill()
      c.lineWidth=2.5;c.strokeStyle='#172233';c.stroke()
      if(!q.name)continue
      const tw=c.measureText(q.name).width
      const sides=[[u+10,v],[u-10-tw,v],[u-tw/2,v-15],[u-tw/2,v+15]].filter(([x])=>x>2&&x+tw<w-2)
      const free=sides.find(([x,y])=>!boxes.some(b=>x<b[0]+b[2]&&x+tw>b[0]&&Math.abs(y-b[1])<14))
      if(!free)continue
      boxes.push([free[0],free[1],tw])
      c.lineWidth=3.5;c.strokeStyle='#172233e0';c.fillStyle=on?'#ffca28':'#ffffff'
      c.strokeText(q.name,free[0],free[1]);c.fillText(q.name,free[0],free[1])
    }
  }
  function show(){
    const spot=startSpot(choice,last)||spawn
    if(!moved&&Math.hypot(spot.x-area.x,spot.z-area.z)<area.r)return draw() // the first view holds it
    const {w,h}=size(),{u,v}=toScreen(spot.x,spot.z)
    if(u<30||v<20||u>w-30||v>h-20){cx=spot.x;cz=spot.z;moved=true}
    draw()
  }
  function sync(){
    mapOption.textContent=choice.id==='map'?'Kaardilt valitud koht':'Vali kaardilt…'
    list.value=choice.id
    box.classList.toggle('pick',list.value==='map')
  }
  function choose(c,text=''){
    choice=c;store.set(keys.choice,JSON.stringify(choice));note.value=text;sync();show()
  }
  list.addEventListener('change',e=>{
    e.stopPropagation() // the appearance preview (join.js form.onchange) has nothing to redraw
    const id=list.value;asked++ // a map pick still on its way no longer counts
    // No point yet: the office until one is picked.
    if(id==='map'&&choice.id!=='map'){choose({id:''},'Klõpsa kaardil, kust alustada');list.value='map';box.classList.add('pick');return}
    choose(id==='map'?choice:{id})
  })
  // A click on a pin picks that place; anywhere else picks the point, moved onto free ground nearby.
  async function tap(u,v){
    for(const q of pins())if(q.id!=='map'){
      const p=toScreen(q.x,q.z)
      if(Math.hypot(p.u-u,p.v-v)<12)return choose({id:q.id})
    }
    const {x,z}=toWorld(u,v),ask=++asked
    if(Math.hypot(x-area.x,z-area.z)>=area.r){note.value='Vali koht Tallinnas';return}
    note.value='Otsin vaba maad…'
    const got=await Promise.all(tilesAround(x,z).map(([i,j])=>{
      const key=i+','+j
      if(!tiles.has(key))tiles.set(key,fetch('/tile/'+i+'/'+j).then(r=>r.ok?r.json():{}).then(t=>({...t,i,j})).catch(()=>null))
      return tiles.get(key)
    }))
    if(ask!==asked)return
    // Without the tiles (a network error) the point stays as picked: the game still moves it out of a house on arrival.
    const spot=got.includes(null)?{x,z,moved:0}:snap(x,z,got)
    if(!spot){note.value='Seal pole vaba maad · vali koht kaldale lähemal';return}
    choose(readChoice({id:'map',x:spot.x,z:spot.z,a:0}),spot.moved>2?'Nihutasin lähimale vabale maale ('+Math.round(spot.moved)+' m)':'')
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:0});canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    const t=touches.get(e.pointerId)
    if(!t)return
    const other=[...touches].find(([id])=>id!==e.pointerId)?.[1],x=e.clientX-t.x,y=e.clientY-t.y
    if(other){
      const f=Math.hypot(e.clientX-other.x,e.clientY-other.y)/(Math.hypot(t.x-other.x,t.y-other.y)||1)
      zoom=clampZoom(zoom*f);other.moved=t.moved=99
    }
    if(x||y)moved=true
    cx-=(other?x/2:x)/zoom;cz-=(other?y/2:y)/zoom
    t.x=e.clientX;t.y=e.clientY;t.moved+=Math.abs(x)+Math.abs(y);draw()
  })
  canvas.addEventListener('pointerup',e=>{
    const t=touches.get(e.pointerId)
    if(t&&touches.size===1&&t.moved<=6){const r=canvas.getBoundingClientRect();tap(e.clientX-r.left,e.clientY-r.top)}
  })
  canvas.addEventListener('lostpointercapture',e=>touches.delete(e.pointerId))
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const {w,h}=size(),u=fromCentre(e.offsetX,w,w),v=fromCentre(e.offsetY,h,h),old=zoom
    moved=true;zoom=clampZoom(zoom*Math.exp(-e.deltaY*.002));cx+=wheelShift(u,old,zoom);cz+=wheelShift(v,old,zoom);draw()
  },{passive:false})
  const resize=new ResizeObserver(()=>draw())
  resize.observe(canvas)
  sync();show()
  return {
    // On join: the player at the chosen start, landing like a resume. Leaves the office spawn alone otherwise.
    apply(p){
      resize.disconnect();photos.clear();tiles.clear()
      const spot=startSpot(choice,last)
      if(!spot)return false
      arrive(spot,p);started=true
      return true
    }
  }
}
