// B1482: the start chooser on the welcome screen. A list (the office, the places of start-rules.js, the last spot,
// a point on the map) and a small map on the aerial atlas of the big M map (/atlas, map-view.js): drag or one finger
// pans, the wheel or two fingers zoom, a click or tap picks the point, which moves to the nearest free
// ground in the raw tiles (start-rules.js snap). The choice is kept in localStorage; join.js applies it on join.
// B1509: places all over Estonia, grouped Tallinn / Mujal Eestis, and at the top what is happening right now
// (start-live-rules.js, red pins, with the players the server counts round each place, /here). Zoomed out the map
// is the country outline of /country (trip.js); a point may be picked anywhere on Estonia's land, not at sea or abroad.
// B1661: a hybrid map: over the photos the country's roads and the names of towns and places (hybrid-rules.js), and
// in the corner the nearest town and how far, so a start among fields still says where it is.
// B1665: a choice of base map in the map's corner (Hübriid, Foto, Eesti kaart, Põhikaart, kept): close up the photos,
// Maa- ja Ruumiamet's hybrid layer over them, or its Eesti kaart or põhikaart (server /alus, /pohi, /hybrid).
// The rules, the outline and the trip module come with dynamic imports: the game has loaded them by the time the
// welcome screen opens, and this module (imported early by join.js) leaves the order the game's modules run in alone.
import {layerUrl} from './tile-prep-rules.js'
import {keys,places,area,inWorld,readChoice,readLast,startSpot,tilesAround,snap,findPlaces} from './start-rules.js'
import {fromCentre,wheelShift} from './map-rules.js'
import {arrive} from './resume.js'
import {spawn} from './game.js'

const store={
  get:k=>{try{return localStorage.getItem(k)}catch{return null}},
  set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
}
// True once join.js placed the player at a chosen start: main.js then keeps the joining spread off the spot.
export let started=false
const office='Industry62 kontori ees Toompuiestee 35 kõnniteel',lastText='Kus see brauser viimati linnas seisis'
const liveInk='#ff5a4f'

export function startPicker(form){
  const box=form.querySelector('#start'),list=box.querySelector('select'),canvas=box.querySelector('canvas'),note=box.querySelector('output'),about=box.querySelector('.about')
  const c=canvas.getContext('2d'),photos=new Map(),tiles=new Map(),touches=new Map()
  let choice=readChoice(store.get(keys.choice)),last=readLast(store.get(keys.last)),asked=0,picking=false
  const mapOption=list.querySelector('option[value=map]'),lastOption=list.querySelector('option[value=last]'),officeOption=list.querySelector('option[value=""]')
  const group=label=>{const g=document.createElement('optgroup');g.label=label;return g}
  const liveGroup=group('● Praegu toimub'),tallinn=group('Tallinn'),estonia=group('Mujal Eestis')
  list.prepend(liveGroup);liveGroup.after(tallinn);tallinn.append(officeOption);tallinn.after(estonia)
  const placeOptions=new Map(places.map(q=>{const o=new Option(q.name,q.id);(q.town==='Tallinn'?tallinn:estonia).append(o);return [q.id,o]}))
  lastOption.disabled=!last
  if(choice.id==='last'&&!last)choice={id:''}
  // Filled once the rules and the country map are in: the live entries, the players per place and the outline.
  let live=[],crowd={},rules=null,border=null,season='',country=null,roads=[],hy=null
  // View: centre in world metres and CSS pixels per metre. Until the player moves it, the view fits the choice.
  let cx=1800,cz=900,zoom=.06,moved=false
  // B1665: the base map, and its buttons in the map's corner.
  const bases=[['hybrid','Hübriid'],['photo','Foto'],['alus','Eesti kaart'],['pohi','Põhikaart']]
  let base=store.get('startBase');if(!bases.some(([k])=>k===base))base='hybrid'
  const picker=document.createElement('div');picker.className='bases';picker.setAttribute('role','radiogroup');picker.setAttribute('aria-label','Aluskaart')
  const baseButtons=bases.map(([k,name])=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('role','radio')
    b.onclick=e=>{e.stopPropagation();base=k;store.set('startBase',k);mark();draw()}
    picker.append(b);return [k,b]
  })
  const mark=()=>{for(const [k,b] of baseButtons)b.setAttribute('aria-checked',k===base)}
  canvas.parentElement.append(picker);mark()
  const size=()=>({w:canvas.clientWidth||300,h:canvas.clientHeight||180})
  const toWorld=(u,v)=>{const {w,h}=size();return {x:cx+(u-w/2)/zoom,z:cz+(v-h/2)/zoom}}
  const toScreen=(x,z)=>{const {w,h}=size();return {u:w/2+(x-cx)*zoom,v:h/2+(z-cz)*zoom}}
  const clampZoom=z=>Math.max(.0003,Math.min(3,z))
  const value=c=>c.id==='live'?'live:'+c.key:c.id
  function pins(){
    // A place where something is on now shows only as the red pin.
    const now=live.map(e=>({id:'live:'+e.key,name:e.name,x:e.x,z:e.z,live:true})),on=q=>now.some(e=>e.x===q.x&&e.z===q.z)
    const out=[{id:'',name:'Kontor',x:spawn.x,z:spawn.z},...places.filter(q=>!on(q)||q.id===choice.id),...now]
    if(last)out.push({id:'last',name:'Viimati',...last})
    if(choice.id==='map')out.push({id:'map',name:'',x:choice.x,z:choice.z})
    return out
  }
  // The first view: all of Estonia while a point is to be picked, the Tallinn places round a start there, or the
  // start's own surroundings elsewhere.
  function fit(){
    const {w,h}=size(),spot=startSpot(choice,last)||spawn
    if(!picking&&Math.hypot(spot.x-area.x,spot.z-area.z)>=area.r){cx=spot.x;cz=spot.z;zoom=.04;return}
    // All of Estonia: the outline's islands too once it is in, else the places.
    const all=pins().filter(q=>picking||Math.hypot(q.x-area.x,q.z-area.z)<area.r),xs=all.map(q=>q.x),zs=all.map(q=>q.z)
    if(picking&&border)for(const {box:[a,b,c,d]} of border){xs.push(a,c);zs.push(b,d)}
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),wide=picking?16:110,high=picking?16:50
    zoom=clampZoom(Math.min((w-wide)/(x1-x0||1),(h-high)/(z1-z0||1)))
    cx=(x0+x1)/2+(picking?0:30/zoom);cz=(z0+z1)/2
  }
  function draw(){
    const {w,h}=size(),dpr=Math.min(2,devicePixelRatio||1)
    if(!moved)fit()
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
    c.setTransform(dpr,0,0,dpr,0,0)
    canvas.dataset.view=[cx,cz,zoom].map(v=>+v.toFixed(6)).join() // for the browser checks: where the map looks
    c.fillStyle=border?'#3d86a3':'#24344f';c.fillRect(0,0,w,h)
    // The country's land under everything (the big map's colours, trip.js); the photos cover it once they are in.
    if(border){
      c.save();c.translate(w/2-cx*zoom,h/2-cz*zoom);c.scale(zoom,zoom);c.beginPath()
      for(const {ring} of border)ring.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z))
      c.fillStyle='#86a77f';c.fill();c.lineWidth=1.2/zoom;c.strokeStyle='#6f9069';c.stroke();c.restore()
    }
    // The 1.5 km aerial photos of the big map (or B1665 the chosen base map), only those in view and only close up;
    // the hybrid's Maa-amet layer over the photos.
    const a=toWorld(0,0),b=toWorld(w,h),close=zoom>=.02
    // Maa-amet's maps at the level whose tile shows some 512 px wide (server /alus2 etc., 1.5 km × 4^level).
    const level=Math.max(0,Math.min(4,Math.round(Math.log(512/zoom/1500)/Math.log(4)))),span=1500*4**level
    // The põhikaart is drawn only close (1:20 000): its 1.5 km tiles up to one level out, the Eesti kaart farther.
    const map=base!=='pohi'?[base+(level||''),span]:level<=1?['pohi',1500]:['alus'+level,span]
    const layers=base==='hybrid'?(close?[['atlas',1500],['hybrid'+(level||''),span]]:[]):base==='photo'?(close?[['atlas',1500]]:[]):[map]
    for(const [layer,size] of layers)for(let i=Math.round(a.x/size);i<=Math.round(b.x/size);i++)for(let j=Math.round(a.z/size);j<=Math.round(b.z/size);j++){
      const key=layer+':'+i+','+j
      if(!photos.has(key)){const img=new Image();img.onload=draw;img.src='/'+layer+'/'+i+'/'+j;photos.set(key,img)}
      const img=photos.get(key)
      if(img.naturalWidth){const p=toScreen(i*size-size/2,j*size-size/2);c.drawImage(img,p.u,p.v,size*zoom,size*zoom)}
    }
    // Our own roads and names only where no Maa-amet map is drawn (far out); close up the base map has its own.
    const own=base==='photo'?!close:base==='hybrid'&&!close
    const view=hy&&hy.viewOf(cx,cz,zoom,w,h)
    if(country&&own){
      c.save();c.translate(w/2-cx*zoom,h/2-cz*zoom);c.scale(zoom,zoom);c.lineJoin=c.lineCap='round'
      const shown=hy.roadsIn(roads,view,zoom),ink=hy.ink
      // A dark casing under each road first, so a pale road still reads on a pale field.
      for(const pass of [0,1])for(const r of shown){
        const k=ink[r.c]||ink[3];c.beginPath();r.line.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z))
        c.setLineDash(pass&&k.dash?k.dash.map(d=>d/zoom):[])
        c.lineWidth=(pass?k.width:k.width+2)/zoom;c.strokeStyle=pass?k.fill:'#172233b0';c.stroke()
      }
      c.setLineDash([]);c.restore()
    }
    c.font='800 12px DM, Arial';c.textBaseline='middle'
    // Labels beside their pin, on the first side that overlaps no earlier label; the chosen one comes first, then
    // what is happening now.
    const on=value(choice),shown=pins().sort((a,b)=>(b.id===on)-(a.id===on)||!!b.live-!!a.live),boxes=[]
    for(const q of shown){
      const {u,v}=toScreen(q.x,q.z),mine=q.id===on
      if(u<-20||v<-20||u>w+20||v>h+20)continue
      c.beginPath();c.arc(u,v,mine?7:5,0,Math.PI*2)
      c.fillStyle=mine||q.id==='map'?'#ffca28':q.live?liveInk:'#ffffff';c.fill()
      c.lineWidth=2.5;c.strokeStyle='#172233';c.stroke()
      if(!q.name)continue
      const tw=c.measureText(q.name).width
      const sides=[[u+10,v],[u-10-tw,v],[u-tw/2,v-15],[u-tw/2,v+15]].filter(([x])=>x>2&&x+tw<w-2)
      const free=sides.find(([x,y])=>!boxes.some(b=>x<b[0]+b[2]&&x+tw>b[0]&&Math.abs(y-b[1])<14))
      if(!free)continue
      boxes.push([free[0],free[1],tw])
      c.lineWidth=3.5;c.strokeStyle='#172233e0';c.fillStyle=mine?'#ffca28':q.live?'#ffb3ad':'#ffffff'
      c.strokeText(q.name,free[0],free[1]);c.fillText(q.name,free[0],free[1])
    }
    if(!country)return
    // B1661: the towns' and places' names round the pins, where they overlap no pin's label, at most a few dozen.
    let named=0,towns=0
    for(const q of own?hy.namesIn(country,view,zoom):[]){
      if(named>=28)break
      const {u,v}=toScreen(q.x,q.z)
      c.font=(q.town?'900 ':'700 ')+q.size+'px DM, Arial'
      const tw=c.measureText(q.name).width,x=u-tw/2
      if(x<2||x+tw>w-2||v<8||v>h-8||boxes.some(b=>x<b[0]+b[2]&&x+tw>b[0]&&Math.abs(v-b[1])<q.size+2))continue
      boxes.push([x,v,tw]);named++;if(q.town)towns++
      c.lineWidth=3;c.strokeStyle='#172233d8';c.fillStyle=q.town?'#ffffff':'#e6eef6'
      c.strokeText(q.name,x,v);c.fillText(q.name,x,v)
    }
    // No town in view: the nearest one and how far, in the corner.
    if(!towns){
      const near=hy.townAt(country.towns,cx,cz)
      if(near){
        const text=near.includes('(')?'Lähim linn: '+near:near;c.font='800 11px DM, Arial'
        const tw=c.measureText(text).width
        c.fillStyle='#172233d0';c.beginPath();c.roundRect(6,h-24,tw+12,18,9);c.fill()
        c.fillStyle='#ffffff';c.fillText(text,12,h-15)
      }
    }
  }
  // The middle, which △ (Y) of a controller picks.
  let crossed=false
  function cross(){
    const {w,h}=size();c.lineCap='round'
    for(const [colour,wide] of [['#152033',5],['#ffffff',2]]){c.strokeStyle=colour;c.lineWidth=wide;c.beginPath();for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(w/2+x*5,h/2+y*5);c.lineTo(w/2+x*14,h/2+y*14)}c.stroke()}
  }
  function show(){
    if(!moved)return draw() // the first view fits it
    const spot=startSpot(choice,last)||spawn,{w,h}=size(),{u,v}=toScreen(spot.x,spot.z)
    if(u<30||v<20||u>w-30||v>h-20){cx=spot.x;cz=spot.z;zoom=Math.max(zoom,.02)}
    draw()
  }
  // The live group and the players' hint on the places; a stored live choice no longer on keeps its own option.
  function fill(){
    liveGroup.replaceChildren(...live.map(e=>new Option('● '+e.name+' · '+e.what,'live:'+e.key)))
    if(choice.id==='live'&&!live.some(e=>e.key===choice.key))liveGroup.append(new Option(choice.name||'Varem valitud koht','live:'+choice.key))
    liveGroup.hidden=!liveGroup.children.length
    for(const q of places){const n=crowd[q.id];placeOptions.get(q.id).textContent=q.name+(n>0?' · '+(n===1?'1 mängija':n+' mängijat'):'')}
  }
  // The line under the list: what the chosen start is, with a PRAEGU tag for what is happening there now.
  function describe(){
    const e=choice.id==='live'&&live.find(e=>e.key===choice.key),q=places.find(q=>q.id===choice.id)
    about.replaceChildren()
    if(e){const tag=document.createElement('b');tag.className='tag';tag.textContent='PRAEGU';about.append(tag,' ',e.text)}
    else if(list.value!=='map')about.append(choice.id==='live'?choice.name:choice.id===''?office:choice.id==='last'?lastText:q?q.text:'')
  }
  function sync(){
    mapOption.textContent=choice.id==='map'?'Kaardilt valitud koht':'Vali kaardilt…'
    // Waiting for a point on the map: the office until one is picked, the list on "Vali kaardilt".
    list.value=picking&&choice.id===''?'map':value(choice)
    box.classList.toggle('pick',list.value==='map')
    chipsMark() // B1817
    describe()
  }
  function choose(c,text=''){
    picking=false;choice=c;store.set(keys.choice,JSON.stringify(choice));note.value=text;sync();show()
  }
  const liveChoice=e=>readChoice({id:'live',key:e.key,name:e.name+' · '+e.what,x:e.x,z:e.z,a:e.a})
  list.addEventListener('change',e=>{
    e.stopPropagation() // the appearance preview (join.js form.onchange) has nothing to redraw
    const id=list.value;asked++ // a map pick still on its way no longer counts
    // No point yet: the office until one is picked, and all of Estonia to pick it on.
    if(id==='map'&&choice.id!=='map'){choose({id:''},'Vali kaardil, kust alustada');picking=true;moved=false;sync();draw();return}
    if(id.startsWith('live:')){const entry=live.find(q=>'live:'+q.key===id);if(entry)choose(liveChoice(entry));else sync();return}
    choose(id==='map'?choice:{id})
  })
  // A click on a pin picks that place; anywhere else picks the point, moved onto free ground nearby.
  async function tap(u,v){
    for(const q of pins())if(q.id!=='map'){
      const p=toScreen(q.x,q.z)
      if(Math.hypot(p.u-u,p.v-v)<12){
        const e=q.live&&live.find(e=>'live:'+e.key===q.id)
        return choose(e?liveChoice(e):{id:q.id})
      }
    }
    const {x,z}=toWorld(u,v)
    return pickAt(x,z)
  }
  // A point picked on the map or found by the search (B1817: label, the address it was found as), moved onto free ground.
  async function pickAt(x,z,label=''){
    const ask=++asked
    // Until the rules are in, any point the server has tiles for (the landing still keeps the player off the water).
    const rule=rules?rules.pick(border,x,z):{ok:inWorld(x,z),text:'See on väljaspool Eestit'}
    if(!rule.ok){note.value=rule.text;return}
    note.value='Otsin vaba maad…'
    // The tiles' houses, streets, sea and ponds, and past the bundled cities the lakes and rivers of /water.
    const got=await Promise.all(tilesAround(x,z).map(([i,j])=>{
      const key=i+','+j
      if(!tiles.has(key)){
        const tile=fetch('/tile/'+i+'/'+j).then(r=>r.ok?r.json():{})
        const water=fetch(layerUrl('water',i,j),{signal:AbortSignal.timeout(6000)}).then(r=>r.ok?r.json():null).catch(()=>null)
        tiles.set(key,Promise.all([tile,water]).then(([t,wet])=>({...t,i,j,ponds:[...t.ponds||[],...wet&&wet.src!=='bundled'&&wet.ponds||[]]})).catch(()=>null))
      }
      return tiles.get(key)
    }))
    if(ask!==asked)return
    // Without the tiles (a network error) the point stays as picked: the game still moves it out of a house on arrival.
    const spot=got.includes(null)?{x,z,moved:0}:snap(x,z,got)
    if(!spot){note.value='Seal pole vaba maad · vali koht kaldale lähemal';return}
    // Picked from far out: come down close enough to see where.
    if(zoom<.02){cx=spot.x;cz=spot.z;zoom=.04;moved=true}
    choose(readChoice({id:'map',x:spot.x,z:spot.z,a:0}),(label?label+' · ':'')+(spot.moved>2?'Nihutasin lähimale vabale maale ('+Math.round(spot.moved)+' m)':''))
  }
  // B2140: the controller (join-pad.js): its right stick moves the map, its triggers zoom, △ (Y) starts from the middle.
  canvas.addEventListener('padmap',e=>{
    const {x,y,by,pick}=e.detail;moved=crossed=true
    cx+=x*380/zoom;cz+=y*380/zoom;if(by)zoom=clampZoom(zoom*Math.exp(by*2.2))
    if(pick)pickAt(cx,cz)
    draw();if(crossed)cross()
  })
  // B1817: the known places always in view as buttons, by town, and a search over them, the live entries and the
  // streets and house numbers of the address index (/address, the taxi's search).
  const famous=box.querySelector('.famous'),find=box.querySelector('.find input'),found=box.querySelector('.find ul')
  const chips=new Map()
  function chipsFill(){
    famous.replaceChildren()
    for(const [head,list] of [['TALLINN',places.filter(q=>q.town==='Tallinn')],['MUJAL EESTIS',places.filter(q=>q.town!=='Tallinn')]]){
      const b=document.createElement('b');b.textContent=head;famous.append(b)
      for(const q of list){
        const c=document.createElement('button');c.type='button';c.textContent=q.name;c.title=q.text
        c.onclick=e=>{e.stopPropagation();choose({id:q.id})};famous.append(c);chips.set(q.id,c)
      }
    }
  }
  const chipsMark=()=>{for(const [id,c] of chips)c.setAttribute('aria-pressed',choice.id===id)}
  let typed=0,results=[]
  function offer(list){
    results=list;found.replaceChildren(...list.map((r,i)=>{
      const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.setAttribute('aria-selected',i===0)
      b.append(r.name);if(r.note){const n=document.createElement('small');n.textContent=' · '+r.note;b.append(n)}
      b.onclick=e=>{e.stopPropagation();take(r)};li.append(b);return li
    }))
    found.hidden=!list.length
  }
  function take(r){
    offer([]);find.value=''
    if(r.place)return choose({id:r.place})
    if(r.live){const e=live.find(e=>e.key===r.live);if(e)return choose(liveChoice(e))}
    moved=true;cx=r.x;cz=r.z;zoom=Math.max(zoom,.04);pickAt(r.x,r.z,r.name)
  }
  const localHits=text=>[...findPlaces(text,live.map(e=>({id:'live:'+e.key,live:e.key,name:'● '+e.name,town:'',text:e.what})),3).map(e=>({name:e.name,live:e.live,note:'praegu'})),
    ...findPlaces(text).map(q=>({name:q.name,place:q.id,note:q.town!=='Tallinn'&&!q.name.startsWith(q.town)?q.town:''}))]
  find.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();if(results[0])take(results[0])}else if(e.key==='Escape')offer([])})
  find.addEventListener('change',e=>e.stopPropagation())
  find.addEventListener('input',async e=>{
    e.stopPropagation()
    const text=find.value.trim(),me=++typed
    offer(localHits(text))
    if(text.length<3)return
    await new Promise(r=>setTimeout(r,250))
    if(me!==typed)return
    try{
      const {x,z}=startSpot(choice,last)||spawn||{x:0,z:0} // nearer the chosen start first
      const list=await fetch('/address?q='+encodeURIComponent(text)+'&x='+Math.round(x)+'&z='+Math.round(z)).then(r=>r.ok?r.json():[])
      if(me!==typed)return
      const streets=list.filter(a=>(a.kind==='house'||a.kind==='street')&&inWorld(a.x,a.z)).slice(0,6).map(a=>({name:a.name,note:a.town||'',x:a.x,z:a.z}))
      offer([...localHits(text),...streets].slice(0,10))
    }catch{}
  })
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
  // What is on now, again every half minute while the welcome screen waits (a concert lasts three minutes).
  // B1982: the list and the map are made anew only when something in them is: the two stopped the picture for 70 ms on the Xbox.
  let told=''
  const refresh=()=>{
    if(!rules)return
    const on=rules.happening(Date.now(),{season,crowd}),now=JSON.stringify([on,crowd])
    if(now===told)return
    told=now;live=on;fill();sync();draw()
  }
  const ticker=setInterval(refresh,30000)
  Promise.all([import('./start-live-rules.js'),import('./season.js')]).then(([r,s])=>{rules=r;season=s.now.season;refresh()}).catch(e=>console.warn('Start list:',e))
  fetch('/here').then(r=>r.ok?r.json():{}).then(n=>{crowd=n&&typeof n==='object'?n:{};refresh()}).catch(()=>{})
  Promise.all([import('./flight-rules.js'),import('./trip.js'),import('./hybrid-rules.js'),import('./players-rules.js')]).then(([f,t,h,pl])=>t.countryData().then(d=>{
    border=f.shapes(d.land);hy={...h,townAt:pl.townAt};roads=h.roadsOf(d);country=d;draw()
  })).catch(()=>{})
  chipsFill();fill();sync();show()
  return {
    // On join: the player at the chosen start, landing like a resume. Leaves the office spawn alone otherwise.
    apply(p){
      resize.disconnect();clearInterval(ticker);photos.clear();tiles.clear()
      const spot=startSpot(choice,last)
      if(!spot)return false
      arrive(spot,p);started=true
      return true
    }
  }
}
