import {weapons,grenade,drone} from './weapons.js'
import {banks} from './bank-rules.js'
import {halls} from './mayors.js'
import {mapNames} from './addresses.js'
import {nearby,stops} from './rail.js'
import {areas as skiAreas} from './ski.js'
import {hairFields,saveProfile,mirror} from './hair.js'
import {outfitFields,saveOutfit} from './outfit.js'
import {paintTag} from './graffiti.js'
import {local} from './city.js'
import {salon} from './office-rules.js'
import {frozen} from './sea.js'
import {boostLeft} from './boost.js'
import {colors} from './art.js'
import {clockText} from './clock.js'
import {feedLength} from './feed.js'
import {pursuit} from './chase.js'
import {bind,toggle} from './sound.js'
import * as music from './music.js'
import {short,metres,bearing,beside,fit,rim,travelHeading,projection} from './minimap.js'
const $=id=>document.getElementById(id)
const panel=$('panel'),atlas=$('atlas')
const color=c=>'#'+c.toString(16).padStart(6,'0')
// Reused every minimap frame: other players by distance, placed label boxes and scratch vectors.
const near=[],boxes=[],dir={},box={},nearest=(a,b)=>a.d-b.d
let timer,knockoutTimer
export function knockout(name){
  $('opponent').textContent=name
  $('knockout').hidden=false
  clearTimeout(knockoutTimer)
  knockoutTimer=setTimeout(()=>{$('knockout').hidden=true},2400)
}
let koTimer
// B794: a big KO stamp for a knockout by fists, for the winner and the loser.
export function ko(){
  const el=$('ko')
  el.hidden=false;replay(el,'stamp')
  clearTimeout(koTimer);koTimer=setTimeout(()=>{el.hidden=true},1600)
}
let bustedTimer
export function busted(fine){
  $('bail').textContent='Bail €'+fine+' · ammunition confiscated · woke up at the station'
  $('busted').hidden=false
  clearTimeout(bustedTimer)
  bustedTimer=setTimeout(()=>{$('busted').hidden=true},3200)
}
// Map pins other modules keep up to date: {x,z,color,icon,label}.
export const mapMarks=[]
export function toast(msg){
  $('toast').textContent=msg;$('toast').hidden=false
  clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2400)
}
let hurtTimer
function replay(el,name){el.classList.remove(name);void el.offsetWidth;el.classList.add(name)}
// A red flash when hit, the health bar blinks, and an arrow points at the
// shooter when the direction is known.
export function hurt(direction,vignette=true){
  const arrow=$('hurtDir'),flash=$('hurt')
  arrow.hidden=!Number.isFinite(direction)
  if(!arrow.hidden)arrow.style.setProperty('--dir',direction+'rad')
  // B879: with hit effects off only the arrow and the health bar blink are left.
  flash.hidden=false;flash.classList.toggle('quiet',!vignette);replay(flash,'flash');replay($('life'),'blink')
  clearTimeout(hurtTimer);hurtTimer=setTimeout(()=>{flash.hidden=true},520)
}
const skull='<svg viewBox="0 0 24 24" role="img" aria-label="Headshot"><path fill="#ff5268" d="M12 2a9 9 0 0 0-9 9c0 3 1.6 5.4 4 6.8V21a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.2c2.4-1.4 4-3.8 4-6.8a9 9 0 0 0-9-9Zm-3.5 11a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm7 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm-4.5 3 1-2.2 1 2.2Z"/></svg>'
const mark='<svg viewBox="0 0 24 24" role="img" aria-label="Knocked out"><circle cx="12" cy="12" r="4" fill="#ffca28"/><path fill="none" stroke="#ffca28" stroke-width="2" d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>'
// One line in the corner feed: shooter, a marker (a skull for a headshot), victim.
export function feed(shooter,victim,head){
  const list=$('feed'),li=document.createElement('li')
  if(head)li.className='head'
  const name=text=>{const b=document.createElement('b');b.textContent=text;return b}
  li.append(name(shooter));li.insertAdjacentHTML('beforeend',head?skull:mark);li.append(name(victim))
  list.prepend(li)
  while(list.children.length>feedLength)list.lastElementChild.remove()
  setTimeout(()=>{li.classList.add('gone');setTimeout(()=>li.remove(),700)},7000)
}
// Longitudinal and lateral velocity are both in metres per second.
export function updateSpeed(p){
  const dial=$('speed')
  if(!p.ride){
    if(!dial.hidden)dial.hidden=true
    return
  }
  if(dial.hidden)dial.hidden=false
  const value=String(Math.round(Math.hypot(p.speed||0,p.side||0)*3.6))
  if(dial.firstChild.textContent!==value)dial.firstChild.textContent=value
}
export function hud(w,city,plugins){
  const {p,net,stats}=w
  const content=panel.querySelector('section')
  let zoom=4,dx=0,dz=0,preview,note=''
  const center=()=>p.room==='city'?p:w.back
  // Aerial photos, kept apart for the big map and the small one.
  const photos=new Map(),small=new Map()
  function background(c,x,z,width,height,photos){
    const keep=new Set()
    for(let i=Math.round((x-width/2)/1500);i<=Math.round((x+width/2)/1500);i++){
      for(let j=Math.round((z-height/2)/1500);j<=Math.round((z+height/2)/1500);j++){
        const key=i+','+j
        keep.add(key)
        if(!photos.has(key)){
          const img=new Image()
          img.src='/atlas/'+i+'/'+j
          photos.set(key,img)
        }
        const img=photos.get(key)
        if(img.naturalWidth)c.drawImage(img,i*1500-750,j*1500-750,1500,1500)
      }
    }
    for(const key of photos.keys())if(!keep.has(key))photos.delete(key)
  }
  atlas.onclose=()=>{photos.clear();touches.clear()}
  function map(){
    if(atlas.open)return atlas.close()
    panel.close();dx=dz=0;note='';scaleBy(0);w.trip?.open();atlas.showModal()
  }
  $('openMap').onclick=$('mapButton').onclick=map
  bind($('sound'));music.bind($('music'))
  // Zoom runs from all of Estonia (.0025) to 11 for the wheel, buttons, keys and pinch. Factor 0 resets it.
  const big=$('big'),touches=new Map()
  function scaleBy(f){zoom=f?Math.max(.0025,Math.min(11,zoom*f)):4;big.dataset.zoom=zoom}
  function pan(x,y){const f=960/big.clientWidth/zoom;dx-=x*f;dz-=y*f}
  // The wheel keeps the place under the pointer where it is.
  big.onwheel=e=>{
    e.preventDefault()
    const u=e.offsetX*big.width/big.clientWidth-big.width/2,v=e.offsetY*big.height/big.clientHeight-big.height/2,old=zoom
    scaleBy(Math.exp(-e.deltaY*.002));dx+=u/old-u/zoom;dz+=v/old-v/zoom
  }
  w.map={view(x,z,scale){const c=center();dx=x-c.x;dz=z-c.z;zoom=scale;scaleBy(1)},at(){const c=center();return {x:c.x+dx,z:c.z+dz,zoom}}}
  $('zoomIn').onclick=()=>scaleBy(1.5)
  $('zoomOut').onclick=()=>scaleBy(1/1.5)
  // Pointer events drag with a mouse or one finger and pinch with two.
  big.onpointerdown=e=>{
    const f=big.width/big.clientWidth,i=Math.floor((e.offsetY*f-58)/27),g=plugins[i]
    if(zoom>=.2&&e.button===0&&e.offsetX*f>15&&e.offsetX*f<285&&e.offsetY*f>58&&g){
      const pos=local(...g.manifest.at),c=center();dx=pos.x-c.x;dz=pos.z-c.z;return
    }
    if(e.button===0){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});big.setPointerCapture(e.pointerId)}}
  big.onpointermove=e=>{
    const t=touches.get(e.pointerId)
    if(!t)return
    const other=[...touches].find(([id])=>id!==e.pointerId)?.[1],x=e.clientX-t.x,y=e.clientY-t.y
    if(other)scaleBy(Math.hypot(e.clientX-other.x,e.clientY-other.y)/(Math.hypot(t.x-other.x,t.y-other.y)||1))
    pan(other?x/2:x,other?y/2:y);t.x=e.clientX;t.y=e.clientY;t.moved=(t.moved||0)+Math.abs(x)+Math.abs(y)
  }
  // A tap without dragging picks the destination there, for the route and for a taxi.
  big.onpointerup=e=>{
    const t=touches.get(e.pointerId)
    if(!t||touches.size>1||t.moved>6||!w.taxi)return
    note=''
    const r=big.getBoundingClientRect(),base=center()
    const x=base.x+dx+((e.clientX-r.left)*big.width/r.width-big.width/2)/zoom,z=base.z+dz+((e.clientY-r.top)*big.height/r.height-big.height/2)/zoom
    w.trip?w.trip.tap(x,z,zoom):w.taxi.set(x,z,base)
  }
  function order(){
    const why=w.taxi?.order()
    if(why==null)return
    if(why&&why!=='Taxi cancelled'){note=why;return}
    atlas.close();toast(why||'Taxi ordered · it is on its way')
  }
  $('taxi').onclick=order
  big.onlostpointercapture=e=>touches.delete(e.pointerId)
  // The pointer over the big map in canvas pixels names the stop under it.
  let hover=null
  big.addEventListener('pointermove',e=>{const r=big.getBoundingClientRect();hover={x:(e.clientX-r.left)*big.width/r.width,y:(e.clientY-r.top)*big.height/r.height}})
  big.addEventListener('pointerleave',()=>{hover=null})
  // Map keys run before the game's window handler and stop there, so they never move the player.
  document.addEventListener('keydown',e=>{
    if(!atlas.open)return
    const step=big.clientWidth/8,zoomKey={'+':1.5,'=':1.5,'-':1/1.5,'_':1/1.5}[e.key]||{NumpadAdd:1.5,NumpadSubtract:1/1.5}[e.code]
    const arrow={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,step],ArrowDown:[0,-step]}[e.code]
    if(e.code==='KeyT'){e.preventDefault();e.stopPropagation();return order()}
    if(!zoomKey&&!arrow)return
    e.preventDefault();e.stopPropagation()
    if(zoomKey)scaleBy(zoomKey);else pan(...arrow)
  })
  for(const b of document.querySelectorAll('.close'))b.onclick=()=>b.parentElement.close()
  function show(title,body){
    atlas.close()
    if(panel.open&&content.firstChild?.textContent===title)return panel.close()
    content.innerHTML='<h2>'+title+'</h2>'+body;panel.showModal()
  }
  $('keys').onclick=()=>{show('Controls',
    '<p class="volume"><label>Music volume <input type="range" id="musicVolume" min="0" max="100" step="5"> <output></output></label> · N music, stages and street singers. Helmi Neoon plays Ööklubi Madhouse in Rapla every hour at :45; Rasmus Rändpill sings at a station square a few times an hour, <kbd>E</kbd> beside him tips €1–5 for a good mood.</p><p id="roofSong" lang="et"></p>'+
    '<p><kbd>WASD</kbd> Move or steer · <kbd>Shift</kbd> Run · <kbd>Space</kbd> Brake while riding</p>'+
    '<p>Click the game to capture the mouse. Move to look and click again to fire. Hold the right button to aim. <kbd>Esc</kbd> releases the cursor. Drag or use arrow keys without capture. Face a wall and hold <kbd>Space</kbd> to climb onto its roof. Tap again to wall jump.</p>'+
    '<p><kbd>E</kbd> Ride, dismount or enter a marker. Beside another player&rsquo;s vehicle: ride with them<br><kbd>E</kbd> Talk to a pedestrian · <kbd>1</kbd>–<kbd>3</kbd> Reply<br><kbd>F</kbd> Carry or place a crate<br>Pedestrians who see a crime call the police: the ☎ above them counts down, so stop them or get out of sight.<br><kbd>T</kbd> Leave graffiti on a nearby wall<br><kbd>G</kbd> Tumble on foot<br><kbd>7</kbd> Walk your own cat or dog. Adopt one at the Varjupaik kennel by the office.<br><kbd>5</kbd> Mullibazooka · confetti tumble (8 s recharge)<br><kbd>0</kbd> or <kbd>B</kbd> Fists in the city. Click to punch, right click or <kbd>K</kbd> to kick. Hold <kbd>Z</kbd> on foot to guard; press it just before a blow lands to parry. Double-tap <kbd>A</kbd>, <kbd>D</kbd> or <kbd>S</kbd> to dodge to the side or back. Three landed blows charge <kbd>9</kbd> Tuulerattalöök, a spinning kick. Click right after a parry for Nokauthaak, a counter uppercut that knocks out; a guard or a dodge stops it.<br><kbd>R</kbd> Buy rounds for the weapon in hand<br><kbd>1</kbd>–<kbd>4</kbd> or the wheel: change weapon · <kbd>Q</kbd> Throw a grenade. The shop between Ringrada and the hospital sells both.<br><kbd>6</kbd> Launch your drone from the same shop: <kbd>WASD</kbd> fly, <kbd>Space</kbd> up, <kbd>Shift</kbd> down, click or <kbd>Q</kbd> drop a bomb on the red ring, <kbd>X</kbd> call it back. Others can shoot it down.<br><kbd>X</kbd> Leave the current game</p>'+
    '<p>Paadisadam by Linnahall: <kbd>E</kbd> at the quay picks a Kalapaat or a Jaht. <kbd>W</kbd>/<kbd>S</kbd> throttle, <kbd>A</kbd>/<kbd>D</kbd> rudder, <kbd>E</kbd> steps off at a pier or beach. Aegna lies about 15 km north. <kbd>8</kbd> (on a boat also <kbd>B</kbd>) or <kbd>E</kbd> at a quay telescope: binoculars</p>'+
    '<p>Korter: the purple KORTER door in the office sells a €75 key once, then opens your own private flat. <kbd>B</kbd> Design view · click to place, drag to move · <kbd>R</kbd> Rotate · <kbd>Del</kbd> Delete · <kbd>Z</kbd> Undo · <kbd>Q</kbd>/<kbd>E</kbd> Turn the view · <kbd>Esc</kbd> Back to walking · <kbd>E</kbd> at a placed wardrobe: try on clothes, Kinnita keeps them, Loobu puts the old look back</p>'+
    '<p><kbd>M</kbd> Map · Drag, swipe or use arrow keys to pan. Scroll, pinch, <kbd>+</kbd>/<kbd>−</kbd> or the map buttons to zoom. Tap the map to drop a pin and press <kbd>T</kbd> to order a taxi there. <kbd>E</kbd> or <kbd>X</kbd> gets out early<br><kbd>C</kbd> Change clothes in your flat or at Riidepood on Estonia pst · <kbd>H</kbd> Controls · <kbd>Enter</kbd> Vestlus: chat with the players around you, <kbd>Enter</kbd> sends, <kbd>Esc</kbd> closes · <kbd>V</kbd> Sound on or off · <kbd>P</kbd> Peaceful city mode (5 s, cancelled by combat) · <kbd>N</kbd> Music: chill house, hard rock, classical or off<br><kbd>O</kbd> Phone · Message other players for free. Kaamera takes photos and selfies of the game view to share on the Pildisein wall, where players like them; the most liked of the day stands on a billboard at Vabaduse väljak. <kbd>I</kbd> Stats and reputation: what helped or hurt it, and who keeps knocking you down. <kbd>Esc</kbd> closes</p>'+
    '<p>Use E at a blue school marker for a quiz. Five correct answers unlock 10% faster running for this name on this browser.</p><p><kbd>J</kbd> Courier job, collect and deliver at the yellow marker. <kbd>X</kbd> Cancel. <kbd>L</kbd> In a stolen Takso: take fares, stop beside the waving walker and drive them to the yellow pin. Park in Turbo 62 by the office and press <kbd>U</kbd> to upgrade your car.</p><p>Look for the orange train on the minimap. Press E at Balti jaam to travel to another city.</p><p>Destination: open the map with <kbd>M</kbd>, search for a town or place, pick a kind or tap the map, also the whole of Estonia. The blue line shows the way on both maps until you arrive or remove it. <kbd>+</kbd> and <kbd>-</kbd> zoom the small map.</p><p>Programming work: press <kbd>E</kbd> by a computer inside the Industry62 office. Pick the right line, run the tests and hand the ticket in. Each ticket pays once.</p><p>Office errand: press <kbd>E</kbd> at the fridge inside the Industry62 office for a shopping list. Pick the goods from the shelves of Toidupood on Kupee street, pay at the till and bring them back to the fridge. <kbd>X</kbd> gives up.</p><p>City run: press <kbd>E</kbd> at the pink arch on Toompuiestee to sign up. There is a start every full minute. Run or ride a scooter through nine gates and back to the arch. The two classes have separate results. <kbd>X</kbd> leaves the run.</p><p>From 20 November to 7 January the Christmas market is open on Raekoja plats, a red dot on the map. <kbd>E</kbd> at a stall buys glögi and food. If you take something without paying, the seller shouts, witnesses and police may react, and no stall serves you until you pay twice the price.</p><p>Triinu baar in Tartu, on Rüütli by Raekoja plats, has a party around the clock. <kbd>G</kbd> Dance · <kbd>1</kbd>–<kbd>3</kbd> Dance moves · <kbd>E</kbd> at the counter buys a drink · <kbd>X</kbd> Back to the street</p><p>Hungry? <b>Seapraad hapukapsaga</b> costs €9 and restores 35 health: press <kbd>E</kbd> at the counter of any café, restaurant or pub you enter, or at the plate end of the Triinu baar counter. Everyone in the room sees you eat. Its giant plate stands on Vabaduse väljak.</p><p>Own house: at the Ehitusplats 230 m from Rapla station, <kbd>E</kbd> at a plot sign claims it for €50, <kbd>E</kbd> at a tree in the Metsatukk chops logs, and <kbd>E</kbd> on your plot builds the next stage. The finished house opens like a home and is under Minu kodud.</p><p>Meet friends by opening the same server address. Minigames wait at coloured markers around the city. Press M for the map: its list shows each one, and a click centres the map on it.</p>');volumeSlider();w.roofSong?.($('roofSong'))}
  // B893: the music volume slider at the top of the H panel.
  function volumeSlider(){
    const v=content.querySelector('#musicVolume');if(!v)return
    const out=v.nextElementSibling,say=()=>out.textContent=v.value+' %'
    v.value=Math.round(music.musicVolume()*100);say()
    v.oninput=()=>{music.setVolume(v.value);say()}
  }
  $('looks').onclick=()=>{
    if(!w.game?.canDress?.())return toast('Riideid saad vahetada kodus või riidepoes · M → Riidepood')
    if(document.getElementById('robe'))return
    show('Riietus',`<form id="outfit" lang="et">
      <canvas width="496" height="480" aria-label="Riietus eest ja tagant"></canvas>
      <div class="appearance"></div>
      <div class="buttons"><button type="button">Loobu</button><button type="submit">Kinnita</button></div>
    </form>`)
    if(!panel.open)return
    const form=$('outfit'),draft=outfitFields(form,p)
    form.onchange=()=>{
      const {look,profile}=draft()
      preview=renderer=>mirror(form.querySelector('canvas'),look,profile,renderer,true)
    }
    form.onchange()
    form.querySelector('button').onclick=()=>panel.close()
    form.onsubmit=e=>{
      e.preventDefault()
      if(!w.game?.canDress?.())return panel.close()
      Object.assign(p,draft());saveOutfit(p);net.update();panel.close()
      toast('Uus riietus selga')
    }
  }
  function pin(c,u,v,m,name,r,left=false,dy=0){
    c.fillStyle=color(m.color);c.strokeStyle='#152033';c.lineWidth=3
    c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fill();c.stroke()
    c.fillStyle='white';c.font='900 '+Math.round(r*1.2)+'px DM, sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(m.icon||'',u,v+1);c.textBaseline='alphabetic'
    if(name){
      c.font='900 16px DM';c.lineWidth=4;c.textAlign=left?'right':'left'
      const t=u+(left?-r-6:r+6);c.strokeText(name,t,v+dy+6);c.fillText(name,t,v+dy+6)
    }
    c.textAlign='start'
  }
  const heading=travelHeading(),north=$('mapButton').querySelector('span')
  function draw(canvas,large){
    const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,scale=large?zoom:w.trip?.scale||2.55
    const base=center(),x=base.x+(large?dx:0),z=base.z+(large?dz:0)
    const angle=large?0:heading(base)
    const {X,Y}=projection(x,z,scale,W,H,angle)
    if(!large){
      // Leave room for the street name below the map.
      const radius=48-16*Math.max(0,-Math.cos(angle))**3
      north.style.left=(50+radius*Math.sin(angle))+'%'
      north.style.top=(50-radius*Math.cos(angle))+'%'
    }
    if(large&&scale<.2&&w.trip){
      w.trip.country(c,{X:a=>X(a,z),Z:b=>Y(x,b),x,z,scale,W,H})
      w.coach?.map(c,X,Y,scale) // B1039
      for(const q of net.players)if(q.id!==net.id&&!q.venue)dot(q.x,q.z,color(colors[q.look]??0x5cf5ff),w.name(q.id),7)
      return marks()
    }
    c.fillStyle='#729a76';c.fillRect(0,0,W,H)
    c.save();c.translate(W/2,H/2);c.rotate(angle);c.scale(scale,scale);c.translate(-x,-z)
    if(large?scale<1.6||Math.abs(dx)>200||Math.abs(dz)>200:scale<.7)background(c,x,z,W/scale,H/scale,large?photos:small)
    for(const t of city.tiles.values()){
      if(t.img){
        c.save();c.translate(t.x,t.z);c.scale(1,-1);c.drawImage(t.img,-150,-150,300,300);c.restore()
      }else{
        for(const b of t.solids){
          if(b.line){
            c.fillStyle='#e2d3b9';c.beginPath()
            for(const [x,z] of b.line)c.lineTo(x,z)
            c.fill();continue
          }
          c.save();c.translate(b.x,b.z);c.rotate(-b.a);c.fillStyle='#e2d3b9'
          c.fillRect(-b.w/2,-b.d/2,b.w,b.d);c.restore()
        }
      }
    }
    c.fillStyle='#267b99'
    for(const t of city.tiles.values())for(const [a,b,u,v] of t.sea)c.fillRect(t.x+a,u,b-a+.15,v-u+.15)
    for(const t of city.tiles.values())for(const poly of t.ponds){
      c.fillStyle=frozen(poly)?'#d3ebf5':'#267b99';c.beginPath()
      for(const r of poly){c.moveTo(r[0],r[1]);for(let i=2;i<r.length;i+=2)c.lineTo(r[i],r[i+1]);c.closePath()}
      c.fill('evenodd')
    }
    for(const t of city.tiles.values())for(const way of t.ways){
      c.beginPath();for(const [a,b] of way.line)c.lineTo(a,b)
      c.strokeStyle=t.img?'#fff7':'#435766';c.lineWidth=way.width+2;c.stroke()
      if(!t.img){c.strokeStyle='#c8c8bc';c.lineWidth=way.width;c.stroke()}
    }
    for(const t of city.tiles.values()){
      if(!t.rails.length)continue
      c.save()
      c.beginPath();c.rect(t.x-150,t.z-150,300,300);c.clip()
      c.beginPath()
      for(const line of t.rails){
        c.moveTo(...line[0])
        for(let i=1;i<line.length;i++)c.lineTo(...line[i])
      }
      c.lineWidth=Math.max(2.4,2.4/scale);c.strokeStyle='#262437';c.stroke()
      c.setLineDash([4,3]);c.lineWidth=Math.max(1.05,1.1/scale);c.strokeStyle='#fff4db';c.stroke()
      c.restore()
    }
    // Pistes in snow white, lifts as dark lines.
    for(const a of skiAreas)if(Math.abs(a.x-x)<3000&&Math.abs(a.z-z)<3000){
      c.lineCap='round'
      for(const q of a.pistes){c.beginPath();for(const [u,v] of q.line)c.lineTo(u,v);c.strokeStyle='#f3f7ffd8';c.lineWidth=q.width;c.stroke()}
      for(const q of a.lifts){c.beginPath();for(const [u,v] of q.line)c.lineTo(u,v);c.strokeStyle='#172233';c.lineWidth=Math.max(1.5,2/scale);c.stroke()}
      c.lineCap='butt'
    }
    const route=w.taxi?.route
    if(route){
      c.beginPath();for(const [a,b] of route)c.lineTo(a,b)
      c.strokeStyle='#27c46f';c.lineWidth=Math.max(3,(large?6:9)/scale);c.lineJoin='round';c.stroke()
    }
    w.trip?.line(c,scale,large)
    c.restore()
    mapNames(c,city.tiles,X,Y,large)
    if(large)w.coach?.map(c,X,Y,scale)
    function dot(u,v,fill,name,r=10){
      c.fillStyle=fill;c.strokeStyle='#152033';c.lineWidth=3
      c.beginPath();c.arc(X(u,v),Y(u,v),r,0,Math.PI*2);c.fill();c.stroke()
      if(large&&name){
        c.font='900 16px DM';c.fillStyle='white';c.lineWidth=4
        c.strokeText(name,X(u,v)+14,Y(u,v)+5);c.fillText(name,X(u,v)+14,Y(u,v)+5)
      }
    }
    // On the big map each venue on screen gets its name. Those off screen sit on the edge with an
    // arrow and their icon, slid apart along the edge; the list in the corner names them.
    let tags=0;const edge=[]
    for(const {manifest:m} of plugins){
      const pos=local(...m.at),u=X(pos.x,pos.z),v=Y(pos.x,pos.z)
      if(!large){pin(c,u,v,m,'',13);continue}
      const e=rim(u-W/2,v-H/2,W/2-34,H/2-34,box)
      if(e.inside){
        c.font='900 16px DM';const tw=c.measureText(m.name).width+8,left=u>W*.75,lx=left?u-20-tw/2:u+20+tw/2
        const ly=fit(boxes,tags,lx,v,tw,22)
        boxes[tags*4]=lx;boxes[tags*4+1]=ly;boxes[tags*4+2]=tw;boxes[tags*4+3]=22;tags++
        pin(c,u,v,m,m.name,14,left,ly-v);continue
      }
      let U=W/2+e.x,V=H/2+e.y
      const side=Math.abs(Math.abs(e.x)-(W/2-34))<.5
      while(edge.some(([a,b])=>Math.hypot(a-U,b-V)<30))side?V+=30:U+=30
      edge.push([U,V])
      c.save();c.translate(U,V);c.rotate(Math.atan2(v-V,u-U));c.fillStyle=color(m.color);c.strokeStyle='#152033';c.lineWidth=3
      c.beginPath();c.moveTo(25,0);c.lineTo(14,-8);c.lineTo(14,8);c.closePath();c.fill();c.stroke();c.restore()
      pin(c,U,V,m,'',12)
    }
    // Ski slopes: a pin at each, named on the big map.
    for(const a of skiAreas){
      const u=X(a.x,a.z),v=Y(a.x,a.z)
      if(u>-20&&u<W+20&&v>-20&&v<H+20)pin(c,u,v,{color:0x2f7fd0,icon:'⛷'},large?a.name:'',large?13:12)
    }
    // Keep an orange station sign on the minimap rim on approach.
    const stop=nearby(x,z,large?2400:850)
    if(stop){
      const vx=X(stop.x,stop.z)-W/2,vz=Y(stop.x,stop.z)-H/2
      const f=large?1:Math.min(1,(W/2-34)/(Math.hypot(vx,vz)||1))
      const u=W/2+vx*f,v=H/2+vz*f
      c.save();c.translate(u,v);c.scale(large?.8:1,large?.8:1)
      c.fillStyle='#ff7827';c.strokeStyle='#172233';c.lineWidth=4
      c.beginPath();c.roundRect(-18,-19,36,35,7);c.fill();c.stroke()
      c.fillStyle='#172233';c.fillRect(-12,-12,24,12)
      for(const d of [-1,1]){
        c.fillRect(d*9-3,5,6,5)
        c.beginPath();c.moveTo(d*8,16);c.lineTo(d*14,24);c.stroke()
      }
      c.restore()
      if(large){
        c.font='900 17px DM';c.fillStyle='#ffba6b';c.strokeStyle='#172233';c.lineWidth=4
        c.strokeText(stop.label,u+18,v+5);c.fillText(stop.label,u+18,v+5)
      }
    }
    // Bus, trolleybus and tram stops from the bundled OSM network, named on hover or when close by.
    const stopFill={1:'#1f9e89',2:'#2d6fc8',3:'#2a7fa8',4:'#d8432b',5:'#a8582b',8:'#7a4fc4'}
    const reach=W/2/scale+20,size=large?Math.min(9,2+scale*1.6):4,named=[]
    for(const [u,v,name,mode] of city.transit.network.stops){
      if(Math.abs(u-x)>reach||Math.abs(v-z)>reach)continue
      const cx=X(u,v),cy=Y(u,v)
      c.fillStyle=stopFill[mode]||stopFill[1];c.strokeStyle='#fff';c.lineWidth=size>5?2:1.5
      c.beginPath();c.roundRect(cx-size,cy-size,size*2,size*2,size*.4);c.fill();c.stroke()
      if(size>5){
        c.fillStyle='#fff';c.fillRect(cx-size*.55,cy-size*.45,size*1.1,size*.6)
        if(mode&6){c.fillRect(cx-size*.4,cy-size*.85,size*.12,size*.4);c.fillRect(cx+size*.28,cy-size*.85,size*.12,size*.4)}
      }
      if(large&&(hover&&Math.hypot(hover.x-cx,hover.y-cy)<size+6||Math.hypot(u-p.x,v-p.z)<40&&scale>=2))named.push([name,cx,cy])
    }
    c.font='800 15px DM';c.lineWidth=4;c.strokeStyle='#152033';c.fillStyle='#fff'
    for(const [name,cx,cy] of named){c.strokeText(name,cx+size+5,cy+5);c.fillText(name,cx+size+5,cy+5)}
    for(const t of city.tiles.values())for(const school of t.schools)dot(school.x,school.z,'#8bdcfb',large?'Kool':'',large?7:9)
    for(const t of city.tiles.values())for(const d of t.doors||[]){
      if(large||Math.hypot(d.x-x,d.z-z)<70)dot(d.x,d.z,'#55e1bd',large&&zoom>=5?d.places[0].name:'',large?5:6)
    }
    w.trip?.badges(c,X,Y,large,x,z)
    // B932: local tasks in the settlements (chores.js), as small pins.
    for(const m of mapMarks)if(large?Math.abs(X(m.x,m.z)-W/2)<W/2+20&&Math.abs(Y(m.x,m.z)-H/2)<H/2+20:Math.hypot(m.x-x,m.z-z)<W/2/scale)pin(c,X(m.x,m.z),Y(m.x,m.z),m,large&&zoom>=2?m.label:'',large?8:7)
    for(const b of banks)dot(b.x,b.z,'#f2c94c',large?'€ '+b.name:'',large?8:10) // B902
    for(const hall of halls){
      const o=city.current(hall.x,hall.z)?.mayor||hall
      if(large||Math.hypot(o.x-x,o.z-z)<180)dot(o.x,o.z,'#c89aff','Linnapea · '+o.name,large?7:9)
    }
    if(w.destination&&!w.game){
      const vx=X(w.destination.x,w.destination.z)-W/2,vz=Y(w.destination.x,w.destination.z)-H/2
      const f=large?1:Math.min(1,(W/2-48)/(Math.hypot(vx,vz)||1))
      c.save();c.translate(W/2+vx*f,H/2+vz*f);c.rotate(Math.PI/4)
      c.lineWidth=4;c.fillStyle='#ffcf21';c.strokeStyle='#252337'
      c.fillRect(-10,-10,20,20);c.strokeRect(-10,-10,20,20);c.restore()
    }
    // Other players in their jacket colour. The minimap labels the nearest few and puts far ones on the rim.
    let n=0,labels=0
    for(const q of net.players)if(q.id!==net.id){
      const marker=plugins.find(g=>g.id===q.room)
      const pos=marker?local(...marker.manifest.at):q.venue||q,fill=colors[q.look]==null?'#5cf5ff':color(colors[q.look])
      if(large){dot(pos.x,pos.z,fill,w.name(q.id)+(marker?' · '+marker.manifest.name:''),9);continue}
      const s=near[n]||(near[n]={});n++
      s.id=q.id;s.x=pos.x;s.z=pos.z;s.d=Math.hypot(pos.x-x,pos.z-z);s.fill=fill
    }
    if(!large){
      near.length=n;near.sort(nearest)
      const R=W/2,edge=R-22,th=30
      c.font='800 22px DM';c.textBaseline='middle'
      for(const s of near){
        let text=short(w.name(s.id)),lx,ly,tw
        if(s.d*scale<=edge-14){
          dot(s.x,s.z,s.fill,'',14);c.lineWidth=8;c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke()
          const u=X(s.x,s.z),v=Y(s.x,s.z);tw=c.measureText(text).width+16
          lx=Math.hypot(u+22+tw-R,v-R)>R-8?u-22-tw/2:u+22+tw/2;ly=v
        }else{
          // Straight north pulls in below the N badge.
          bearing(X(s.x,s.z)-R,Y(s.x,s.z)-R,dir)
          const r0=s.z<z&&Math.abs(s.x-x)<.2*s.d?edge-26:edge
          c.save();c.translate(R+dir.ux*r0,R+dir.uz*r0);c.rotate(Math.atan2(dir.uz,dir.ux))
          c.fillStyle=s.fill;c.strokeStyle='#152033';c.lineWidth=4
          c.beginPath();c.moveTo(15,0);c.lineTo(-9,-12);c.lineTo(-4,0);c.lineTo(-9,12);c.closePath();c.stroke();c.fill();c.restore()
          text+=' '+metres(s.d);tw=c.measureText(text).width+16
          beside(dir.ux,dir.uz,r0,edge-14,tw,th,box);lx=R+box.x;ly=R+box.y
        }
        if(labels<6)tag(text,lx,fit(boxes,labels,lx,ly,tw,th),tw,th,s.fill)
      }
      c.textBaseline='alphabetic'
    }
    function tag(text,u,v,tw,th,fill){
      boxes[labels*4]=u;boxes[labels*4+1]=v;boxes[labels*4+2]=tw;boxes[labels*4+3]=th;labels++
      c.fillStyle='#152033e0';c.strokeStyle=fill;c.lineWidth=2
      c.beginPath();c.roundRect(u-tw/2,v-th/2,tw,th,th/2);c.fill();c.stroke()
      c.fillStyle=fill;c.textAlign='center';c.fillText(text,u,v+1);c.textAlign='start'
    }
    if(large){
      // The legend lists every venue with its distance. Click a row to centre the map on it.
      c.fillStyle='#172233e8';c.fillRect(15,15,270,61+plugins.length*27);c.fillStyle='white';c.font='900 19px DM';c.fillText('Mängud linnas',30,44)
      for(const [i,g] of plugins.entries()){
        const pos=local(...g.manifest.at)
        pin(c,37,71+i*27,g.manifest,'',10)
        c.fillStyle='white';c.font='700 16px DM';c.fillText(g.manifest.name,56,77+i*27)
        c.fillStyle='#9fb3c8';c.textAlign='right';c.fillText(metres(Math.hypot(pos.x-base.x,pos.z-base.z)),272,77+i*27);c.textAlign='start'
      }
    }
    marks()
    // The chosen destination is blue, an ordered taxi's pin green, a taxi job's fare or destination yellow.
    function marks(){
    for(const [pin,fill] of [[w.taxi?.phase&&w.taxi.pin,'#27c46f'],[!w.game&&w.trip?.pin,'#2f8bff'],[!w.game&&w.fares?.pin,'#ffcf21'],[!w.game&&w.run?.pin,'#ff5fa2'],[!w.game&&w.errand?.pin,'#3ddc97'],[!w.game&&w.prangli?.pin,'#c8402e']])if(pin){
      // Off the minimap the pin waits on its rim, in the direction to go.
      let u=X(pin.x,pin.z),v=Y(pin.x,pin.z)
      const R=W/2-22,off=Math.hypot(u-W/2,v-H/2)
      const r=large?11:15
      if(!large&&off>R){u=W/2+(u-W/2)*R/off;v=H/2+(v-H/2)*R/off}
      if(large){u=Math.max(r+4,Math.min(W-r-4,u));v=Math.max(r*3+4,Math.min(H-4,v))}
      c.fillStyle=fill;c.strokeStyle='#152033';c.lineWidth=4
      c.beginPath();c.moveTo(u,v);c.arc(u,v-r*2,r,Math.PI*.8,Math.PI*.2);c.closePath();c.stroke();c.fill()
      c.fillStyle='#fff';c.beginPath();c.arc(u,v-r*2,r*.4,0,Math.PI*2);c.fill()
    }
    c.save();c.translate(X(base.x,base.z),Y(base.x,base.z));c.rotate(large?-base.a:0)
    c.fillStyle='#fff';c.strokeStyle='#152033';c.lineWidth=4
    c.beginPath();c.moveTo(0,-21);c.lineTo(15,15);c.lineTo(0,9);c.lineTo(-15,15);c.closePath();c.fill();c.stroke();c.restore()
    }
  }
  return {key(k){if(k==='KeyM')map();if(k==='KeyC')$('looks').click();if(k==='KeyH')$('keys').click();if(k==='KeyV')toggle();if(k==='KeyN')music.cycle()},
    get modal(){return !!document.querySelector('dialog[open]')},
    school(success){
      const tasks=[
        ['Mis on Eesti pealinn?',['Tartu','Tallinn','Narva'],1],
        ['Kust väljub mängus rong Tallinnast?',['Balti jaam','Viru väljak','Raekoja plats'],0],
        ['Mis jõgi voolab läbi Tartu?',['Pirita','Pärnu','Emajõgi'],2],
        ['Mis värv on Eesti lipu keskel?',['Sinine','Must','Valge'],1],
        ['Milline neist on Eesti saar?',['Saaremaa','Rapla','Tapa'],0]
      ]
      let step=0,score=0
      show('Kool · viktoriin','<div id="school"></div>')
      const body=$('school')
      function next(){
        body.replaceChildren()
        if(step===tasks.length){
          if(score===step){panel.close();success();return}
          body.textContent=score+' / '+step+' · Kõik õigesti annab jooksule +10%. '
          const retry=document.createElement('button')
          retry.textContent='Proovi uuesti';retry.onclick=()=>{step=score=0;next()};body.append(retry);return
        }
        const [title,options,correct]=tasks[step]
        const question=document.createElement('p');question.textContent=(step+1)+' / 5 · '+title
        body.append(question)
        options.forEach((text,i)=>{
          const b=document.createElement('button')
          b.textContent=text;b.onclick=()=>{if(i===correct)score++;step++;next()};body.append(b)
        })
      }
      next()
    },
    // Stations, then the ski slopes, which the free ski bus serves.
    train(from,travel){
      const choices=stops.filter(s=>s!==from),slopes=skiAreas.map(a=>a.stop).filter(s=>s!==from)
      show(from.label,`<div id="train" lang="et">
        <p>Vali sihtjaam · Kiirreis on tasuta</p>
        <div>${choices.map(s=>'<button>'+s.name+'</button>').join('')}</div>
        <p>⛷ Suusamäed · suusabussiga</p>
        <div>${slopes.map(s=>'<button>'+s.name+'</button>').join('')}</div>
        <small>Elroni sihtkohad · Mängus on ümberistumised automaatsed</small></div>`)
      choices.push(...slopes)
      $('train').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
        panel.close()
        travel(choices[i])
      })
    },
    place(places,enter){
      show('Huvipunkt','<section id="venue" lang="et"></section>')
      const section=$('venue')
      for(const place of places){
        const title=document.createElement('h3'),info=document.createElement('p'),credit=document.createElement('p')
        title.textContent=place.name
        info.textContent=[place.type,place.address].filter(Boolean).join(' · ')
        credit.textContent=[place.credit||'Maa- ja Ruumiamet 2026',place.source,place.date].filter(Boolean).join(' · ')
        section.append(title,info,credit)
        for(const [label,url] of [['Koduleht',place.site],['Allikas',place.url]]){
          if(!url||!/^https?:\/\//i.test(url))continue
          const a=document.createElement('a')
          a.href=url;a.rel='noopener noreferrer';a.target='_blank';a.textContent=label+' ↗'
          a.style.color='#66edcb'
          section.append(a,' ')
        }
        if(!enter)continue
        const button=document.createElement('button')
        button.textContent='Sisene'
        button.onclick=()=>{panel.close();enter(place)}
        section.append(button)
      }
    },
    purchase(price,buy){
      show('Korter 62','<p>Toompuiestee 35 · Võti jääb selles brauseris sinu mängijanimele ja avab sinu oma korteri. Seda näed ja sisustad ainult sina.</p><button id="buyFlat">Osta korter · €'+price+'</button><button id="leaveFlat">Loobu</button>')
      $('leaveFlat').onclick=()=>panel.close()
      $('buyFlat').onclick=()=>{panel.close();buy()}
    },
    mayor(o){
      show(o.actor.name,'<div id="mayor"><p>Tere tulemast! Mida soovid teada?</p><button>Mis siin erilist on?</button><button>Kus on jaam?</button><button>Head päeva!</button></div>')
      const body=$('mayor'),line=body.querySelector('p')
      const [about,station,bye]=body.querySelectorAll('button')
      about.onclick=()=>{line.textContent=o.line}
      station.onclick=()=>{
        const x=o.station.x-o.x,z=o.station.z-o.z
        const dir=['põhja','kirde','ida','kagu','lõuna','edela','lääne','loode'][(Math.round(Math.atan2(x,-z)*4/Math.PI)+8)%8]
        line.textContent='Jaam jääb siit '+dir+' poole, linnulennult '+Math.round(Math.hypot(x,z))+' m. Otsi kaardilt oranži rongi.'
      }
      bye.onclick=()=>panel.close()
    },
    // pay(changed) charges the salon and returns false when the style may not be saved.
    barber(pay){
      show('Juuksur '+salon.name,`<form id="salon" lang="et">
        <canvas width="700" height="400" aria-label="Eest ja tagant"></canvas>
        <div class="appearance"><label>Soeng<select name="hair"></select></label>
        <div class="dyes" role="radiogroup" aria-label="Juuksevärv"><span>Juuksevärv</span></div></div>
        <button>Salvesta soeng · €${salon.fee}</button></form>`)
      const form=$('salon'),hair=hairFields(form,p.profile)
      form.onkeydown=e=>e.stopPropagation()
      form.onchange=()=>{preview=renderer=>mirror(form.querySelector('canvas'),p.look,{...p.profile,...hair()},renderer)}
      form.onsubmit=e=>{
        e.preventDefault()
        const style=hair()
        if(pay&&!pay(Object.keys(style).some(k=>style[k]!==p.profile[k])))return
        Object.assign(p.profile,style)
        saveProfile(p.profile)
        panel.close()
      }
      form.onchange()
      form.elements.hair.focus()
    },
    preview(renderer){
      if(preview&&panel.open)preview(renderer)
      preview=null
    },
    // buy(i) takes a weapon number, 'grenade', 'drone' or 'bomb' and tells whether it went through.
    // A short question, or an element of its own, with a button for each answer:
    // [label, what it does, disabled]. Returns the buttons.
    choose(title,text,answers){
      show(title,'<div id="choose" lang="et"><p></p></div>')
      const box=$('choose')
      if(typeof text==='string')box.firstChild.textContent=text
      else box.firstChild.replaceWith(text)
      return answers.map(([label,run,off])=>{
        const b=document.createElement('button');b.textContent=label;b.disabled=!!off
        b.onclick=()=>{panel.close();run()};box.append(b);return b
      })
    },
    arms(buy){
      show('Relvapood','<p>Relvad töötavad linnas, minimängudes jääb püstol.</p><div id="arms"></div>')
      const list=$('arms')
      const row=(id,name,note,price,label,off)=>'<div><b>'+name+'</b><small>'+note+'</small><button data-buy="'+id+'"'+(off||stats.money<price?' disabled':'')+'>'+label+' · €'+price+'</button></div>'
      function draw(){
        list.innerHTML=weapons.map((g,i)=>{
          const own=stats.owned.includes(i),left=i?stats.rounds[i]:stats.ammo
          return row(i,(i+1)+' · '+g.name,own?left+' lasku':'koos '+g.pack+' lasuga',own?g.packPrice:g.price,own?'+'+g.pack+' lasku':'Osta')
        }).join('')+row('grenade','Q · Granaat',stats.grenades+'/'+grenade.max,grenade.price,'Osta',stats.grenades>=grenade.max)+
          row('drone','6 · Droon',stats.drone?'sul on olemas':'koos '+drone.bombs+' pommiga',drone.price,'Osta',stats.drone)+
          row('bomb','Drooni pomm',stats.bombs+'/'+drone.max,drone.bombPrice,'Osta',!stats.drone||stats.bombs>=drone.max)
      }
      list.onclick=e=>{
        const id=e.target.dataset.buy
        if(id&&buy(/^\d$/.test(id)?Number(id):id))draw()
      }
      draw()
    },
    graffiti(send){
      show('Graffiti',`<form id="paint">
        <canvas aria-label="Preview"></canvas>
        <input aria-label="Message" maxlength="32" autocomplete="off" required>
        <div>${colors.map((c,i)=>'<label><input type="radio" name="color" value="'+i+'" aria-label="'+['Gold','Rose','Mint','Blue'][i]+'"><i style="background:'+color(c)+'"></i></label>').join('')}
        <button>Spray</button></div>
        <small>Public for 7 game days · 56 minutes</small></form>`)
      const form=$('paint'),input=form.querySelector('input')
      const chosen=()=>Number(form.elements.color.value)
      input.value=p.name+' oli siin'
      form.elements.color.value=String(p.look)
      form.onkeydown=e=>e.stopPropagation()
      form.oninput=()=>paintTag(form.querySelector('canvas'),{text:input.value,color:chosen()})
      form.onsubmit=e=>{
        e.preventDefault()
        if(!input.value.trim())return
        send(input.value,chosen())
        panel.close()
      }
      form.oninput();input.select()
    },
    update(prompt,objective,minutes){
      const time=clockText(minutes)
      $('clock').title=w.game?'City time':w.weather
      if($('clock').textContent!==time)$('clock').textContent=time
      $('cash').textContent='€ '+stats.money
      $('health').textContent=stats.health
      if($('life').value!==stats.health){
        $('life').value=stats.health
        $('life').style.setProperty('--hp',stats.health>50?'#72f6ad':stats.health>25?'#ffca28':'#ff5268')
      }
      $('ammo').textContent=w.rounds
      updateSpeed(p)
      if($('weapon').textContent!==w.weapon)$('weapon').textContent=w.weapon
      $('wanted').textContent='★'.repeat(Math.ceil(w.wanted/10))
      $('reason').textContent=pursuit(w.wanted,w.crime)
      const boost=boostLeft(w.boostUntil,performance.now()),boostText=boost?'⚡ '+boost+' s':''
      if($('boost').textContent!==boostText){$('boost').textContent=boostText;$('boost').hidden=!boost}
      $('mode').textContent=w.game?.manifest.name||(p.changing?'P · '+Math.max(0,Math.ceil((p.changing-net.now())/1000))+' s':p.chill?'☮ Rahulik':'Free roam')
      $('light').style.background=net.online?'#59f7ac':'#ff7166'
      $('online').textContent=net.online?(net.players.length||1)+' online':'Reconnecting'
      const pos=center(),tile=city.current(pos.x,pos.z)
      $('street').textContent=city.street(pos.x,pos.z)
      // Plugin labels may contain player names, so build the prompt from text nodes.
      const kbd=document.createElement('kbd');kbd.textContent=prompt?.[0]
      $('prompt').replaceChildren(...prompt?[kbd,' '+prompt[1]]:[])
      $('objective').textContent=objective||'';$('objective').hidden=!objective
      draw($('mini'),false)
      if(atlas.open){
        draw($('big'),true);w.trip?.panel()
        const cab=w.taxi,away=cab?.pin&&Math.hypot(cab.pin.x-center().x,cab.pin.z-center().z)
        $('taxi').lastChild.textContent=cab?.phase?' Cancel taxi':' Order taxi'
        $('taxi').disabled=cab?.riding
        $('taxiInfo').textContent=note||(cab?.riding?'Riding to the pin':cab?.phase?'Your taxi is on its way':cab?.why||(cab?.pin?'Takso to the destination · '+metres(away)+' · €'+cab.quote:'Pick a destination for the taxi'))
        $('sources').textContent='Tallinna linn HHHIS · © OpenStreetMap contributors · '+(tile?.osm?'Live streets':tile?.blocks?'Bundled city streets':'Bundled main roads')+' · '+(tile?.img?'Orthophoto':'Schematic map')+' · '+(tile?.grid?'DTM':'Flat terrain')+' · '+(tile?.lod?'LoD2':tile?.blocks?'OSM buildings':'Generated buildings')+' · Maa- ja Ruumiamet '+new Date().getFullYear()
      }
    }}
}
