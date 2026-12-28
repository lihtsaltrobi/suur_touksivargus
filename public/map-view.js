// B987: the small round minimap and the big M map, moved out of hud.js: aerial background, zoom, drag and
// pinch, taxi taps, and every marker. hud.js wires it in; the pure math lives in map-rules.js.
import {banks} from './bank-rules.js'
import {halls} from './mayors.js'
import {mapNames} from './addresses.js'
import {nearby} from './rail.js'
import {areas as skiAreas} from './ski.js'
import {draft as airfield} from './airfield.js'
import {local} from './city.js'
import {frozen} from './sea.js'
import {colors} from './art.js'
import {camera,testApi} from './game.js'
import {short,bearing,beside,fit,rim,viewHeading,projection} from './minimap.js'
import {straight,distanceText as metres,farText} from './distance-rules.js'
import {badge} from './trip.js'
import {guides,seen} from './map-guides.js'
import {pad as connected} from './rumble.js'
import {B,mark} from './pad-buttons.js'
import {scaled,fromCentre,panStep,wheelShift,legendRow,northBadge} from './map-rules.js'
import {autoZoom,scaleFor,photoScale,picture,nextScale,due,spare as spareMetres,roadBlocks} from './minimap-zoom-rules.js'
const $=id=>document.getElementById(id)
const panel=$('panel'),atlas=$('atlas')
const color=c=>'#'+c.toString(16).padStart(6,'0')
// Reused every minimap frame: other players by distance, placed label boxes and scratch vectors.
const near=[],boxes=[],dir={},box={},nearest=(a,b)=>a.d-b.d
// Map pins other modules keep up to date: {x,z,color,icon,label}.
export const mapMarks=[]
// B1195: rings on the map, {x,z,r,color,fill} in metres (the police search, police-sight.js).
export const mapAreas=[]
// B1740: what other modules paint on the big map over its picture, under the roads and names: fn(c,X,Y,scale), X(x,z) and
// Y(x,z) from metres to pixels; and the colour of a player who belongs with this one (mates.of(q) -> '#…' or '').
export const mapPaint=[],mates={of:()=>'',tag:()=>''}
// toast comes from hud.js, which imports this module.
export function mapView(w,city,plugins,toast){
  const {p,net}=w
  let zoom=4,dx=0,dz=0,note=''
  const center=()=>p.room==='city'?p:w.back
  // Aerial photos of the big map.
  const photos=new Map()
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
    panel.close();dx=dz=0;note='';aim=document.body.classList.contains('padmenu');scaleBy(0);w.trip?.open();atlas.showModal();big.focus({preventScroll:true})
  }
  // B2024: a cross in the middle once keys or a pad move the map: Enter, L or the pad's buttons put a point there.
  let aim=false
  $('openMap').onclick=$('mapButton').onclick=map
  // Zoom for the wheel, buttons, keys and pinch (scaled in map-rules.js). Factor 0 resets it.
  const big=$('big'),touches=new Map()
  function scaleBy(f){zoom=scaled(zoom,f);big.dataset.zoom=zoom}
  function pan(x,y){const f=panStep(big.clientWidth,zoom);dx-=x*f;dz-=y*f}
  // The wheel keeps the place under the pointer where it is.
  big.onwheel=e=>{
    e.preventDefault()
    const u=fromCentre(e.offsetX,big.width,big.clientWidth),v=fromCentre(e.offsetY,big.height,big.clientHeight),old=zoom
    scaleBy(Math.exp(-e.deltaY*.002));dx+=wheelShift(u,old,zoom);dz+=wheelShift(v,old,zoom)
  }
  w.map={view(x,z,scale){const c=center();dx=x-c.x;dz=z-c.z;zoom=scale;scaleBy(1)},at(){const c=center();return {x:c.x+dx,z:c.z+dz,zoom}},
    // The point in the middle: the destination, or with more one more at the end of the way.
    mark(more){if(!w.trip)return;aim=true;note='';const q=w.map.at();w.trip.tap(q.x,q.z,zoom,more)},
    // The pad: the right stick moves the map, the triggers zoom (gamepad.js, every frame while the map is on top).
    push(x,y,zoomBy,dt){
      if(x||y){aim=true;const f=panStep(big.clientWidth,zoom)*big.clientWidth*.9*dt;dx+=x*f;dz+=y*f}
      if(zoomBy){aim=true;scaleBy(Math.exp(zoomBy*1.6*dt))}
    }}
  // The pad's ✕ on the map itself comes as a click no finger or mouse made.
  big.onclick=e=>{if(!e.isTrusted&&!e.detail)w.map.mark(false)}
  // The point of the way whose pin is under the pointer, or -1; a finger needs more room than a mouse.
  function pinAt(e){
    const r=big.getBoundingClientRect(),f=big.width/r.width,at=w.map.at(),u=(e.clientX-r.left)*f,v=(e.clientY-r.top)*f
    let best=-1,near=(e.pointerType==='touch'?26:16)*f
    ;(w.trip?.points||[]).forEach((q,i)=>{const d=Math.hypot(big.width/2+(q.x-at.x)*zoom-u,big.height/2+(q.z-at.z)*zoom-16-v);if(d<near){near=d;best=i}})
    return best
  }
  const placeAt=e=>{const r=big.getBoundingClientRect(),at=w.map.at();return [at.x+fromCentre(e.clientX-r.left,big.width,r.width)/zoom,at.z+fromCentre(e.clientY-r.top,big.height,r.height)/zoom]}
  $('zoomIn').onclick=()=>scaleBy(1.5)
  $('zoomOut').onclick=()=>scaleBy(1/1.5)
  // Pointer events drag with a mouse or one finger and pinch with two.
  big.onpointerdown=e=>{
    const f=big.width/big.clientWidth,g=e.button===0&&plugins[legendRow(e.offsetX*f,e.offsetY*f,zoom,plugins.length)]
    if(g){
      const pos=local(...g.manifest.at),c=center();dx=pos.x-c.x;dz=pos.z-c.z;return
    }
    aim=false
    if(e.button===0){touches.set(e.pointerId,{x:e.clientX,y:e.clientY,pin:pinAt(e)});if(touches.size>1)w.trip?.unhold();big.setPointerCapture(e.pointerId)}}
  big.onpointermove=e=>{
    const t=touches.get(e.pointerId)
    if(!t)return
    const other=[...touches].find(([id])=>id!==e.pointerId)?.[1],x=e.clientX-t.x,y=e.clientY-t.y
    if(!other&&t.pin>=0){ // a point is dragged, not the map
      t.moved=(t.moved||0)+Math.abs(x)+Math.abs(y);t.x=e.clientX;t.y=e.clientY
      if(t.moved>6)w.trip.hold(t.pin,...placeAt(e))
      return
    }
    if(other)scaleBy(Math.hypot(e.clientX-other.x,e.clientY-other.y)/(Math.hypot(t.x-other.x,t.y-other.y)||1))
    pan(other?x/2:x,other?y/2:y);t.x=e.clientX;t.y=e.clientY;t.moved=(t.moved||0)+Math.abs(x)+Math.abs(y)
  }
  // A tap without dragging picks the destination there, for the route and for a taxi.
  big.onpointerup=e=>{
    const t=touches.get(e.pointerId)
    if(w.trip?.held){note='';return w.trip.release(zoom)}
    if(!t||touches.size>1||t.moved>6||!w.taxi)return
    note=''
    const [x,z]=placeAt(e)
    if(t.pin>=0&&w.trip.points.length>1)return w.trip.pick(w.trip.points[t.pin])
    // Ctrl (Cmd, Alt) puts one more point at the end; Shift is the debug teleport's.
    w.trip?w.trip.tap(x,z,zoom,e.ctrlKey||e.metaKey||e.altKey):w.taxi.set(x,z,center())
  }
  function order(){
    const why=w.taxi?.order()
    if(why==null)return
    if(why&&why!=='Taxi cancelled'){note=why;return}
    atlas.close();toast(why||'Taxi ordered · it is on its way')
  }
  $('taxi').onclick=order
  big.onlostpointercapture=e=>{touches.delete(e.pointerId);w.trip?.unhold()}
  big.oncontextmenu=e=>{if(e.ctrlKey)e.preventDefault()} // Ctrl + click on a Mac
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
    const free=!(document.activeElement instanceof HTMLButtonElement)
    if(e.code==='KeyL'||free&&(e.code==='Enter'||e.code==='NumpadEnter')){
      e.preventDefault();e.stopPropagation();if(!e.repeat)w.map.mark(e.code==='KeyL')
      return
    }
    if(!zoomKey&&!arrow)return
    e.preventDefault();e.stopPropagation()
    aim=true;if(zoomKey)scaleBy(zoomKey);else pan(...arrow)
  })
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
  // B1397: up on the minimap is where the player looks, in a vehicle and when walking backwards too.
  // A room or a minigame has its own axes, so there the way the player came in counts.
  const heading=base=>p.room==='city'&&!w.game?viewHeading(camera.matrixWorld.elements):base.a||0,north=$('mapButton').querySelector('span')
  // Whether a street's outer box comes within r metres of a point.
  const boxes=new WeakMap()
  const within=(line,x,z,r)=>{
    let b=boxes.get(line)
    if(!b){const xs=line.map(q=>q[0]),zs=line.map(q=>q[1]);boxes.set(line,b=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)])}
    return x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r
  }
  const paths=new WeakMap()
  function streetPaths(t){
    const old=paths.get(t)
    if(old?.ways===t.ways&&old.count===t.ways.length)return old.list
    const by=new Map()
    for(const {width,line} of t.ways){
      const w=Math.round(width*2)/2;let path=by.get(w);if(!path)by.set(w,path=new Path2D())
      line.forEach(([a,b],i)=>i?path.lineTo(a,b):path.moveTo(a,b))
    }
    const list=[...by].sort((a,b)=>a[0]-b[0]);paths.set(t,{ways:t.ways,count:t.ways.length,list});return list
  }
  const near9=(x,z,r)=>[...city.tiles.values()].filter(t=>Math.abs(t.x-x)<210+r&&Math.abs(t.z-z)<210+r)
  // Streets, houses, water, rails and pistes around x,z in world coordinates (c is already in metres).
  // B1735: top, bottom: the z of a band when only that is painted. Houses and streets outside it, or outside the
  // picture, are left out: a small map's picture went through all the houses of up to nine tiles for each band.
  function world(c,x,z,showsTo,scale,shown,top=z-showsTo,bottom=z+showsTo,batched=false){
    const r=showsTo+2,out=(x0,x1,z0,z1)=>x1<x-r||x0>x+r||z1<top-2||z0>bottom+2
    for(const t of shown){
      if(t.img){
        c.save();c.translate(t.x,t.z);c.scale(1,-1);c.drawImage(t.img,-150,-150,300,300);c.restore()
      }else{
        for(const b of t.solids){
          if(b.line){
            if(out(b.minX,b.maxX,b.minZ,b.maxZ))continue
            c.fillStyle='#e2d3b9';c.beginPath()
            for(const [x,z] of b.line)c.lineTo(x,z)
            c.fill();continue
          }
          const h=(b.w+b.d)/2
          if(out(b.x-h,b.x+h,b.z-h,b.z+h))continue
          c.save();c.translate(b.x,b.z);c.rotate(-b.a);c.fillStyle='#e2d3b9'
          c.fillRect(-b.w/2,-b.d/2,b.w,b.d);c.restore()
        }
      }
    }
    airfield(c,x,z,showsTo) // B1395
    c.fillStyle='#267b99'
    for(const t of shown)for(const [a,b,u,v] of t.sea)c.fillRect(t.x+a,u,b-a+.15,v-u+.15)
    for(const t of shown)for(const poly of t.ponds){
      c.fillStyle=frozen(poly)?'#d3ebf5':'#267b99';c.beginPath()
      for(const r of poly){c.moveTo(r[0],r[1]);for(let i=2;i<r.length;i+=2)c.lineTo(r[i],r[i+1]);c.closePath()}
      c.fill('evenodd')
    }
    // B1882: the minimap's pictures take each tile's streets as one path for each width, edges below all surfaces:
    // a wide picture has nine tiles of them, and one stroke for each street was most of its time.
    if(batched){
      const near1=shown.filter(t=>!out(t.x-170,t.x+170,t.z-170,t.z+170)).map(t=>[t,streetPaths(t)])
      for(const [t,list] of near1){c.strokeStyle=t.img?'#fff7':'#435766';for(const [width,path] of list){c.lineWidth=width+2;c.stroke(path)}}
      c.strokeStyle='#c8c8bc'
      for(const [t,list] of near1)if(!t.img)for(const [width,path] of list){c.lineWidth=width;c.stroke(path)}
    }else for(const t of shown)for(const way of t.ways){
      if(!within(way.line,x,z,showsTo+way.width))continue
      const b=boxes.get(way.line)
      if(b[3]<top-way.width-2||b[2]>bottom+way.width+2)continue
      c.beginPath();for(const [a,b] of way.line)c.lineTo(a,b)
      c.strokeStyle=t.img?'#fff7':'#435766';c.lineWidth=way.width+2;c.stroke()
      if(!t.img){c.strokeStyle='#c8c8bc';c.lineWidth=way.width;c.stroke()}
    }
    for(const t of shown){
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
  }
  // B1882: how far the minimap reaches: by speed and height from the step the player chose (minimap-zoom-rules.js).
  const auto=autoZoom()
  function reachNow(at){
    const city1=p.room==='city'&&!w.game,foot=!p.ride&&!p.seat&&!p.heli
    const high=city1&&(p.heli||!foot)?p.y-city.height(at.x,at.z,p.y):0
    return scaleFor(w.trip?.scale||2.55,auto.at(at.x,at.z,performance.now()/1000,{height:high,foot}))
  }
  const goalScale=()=>scaleFor(w.trip?.scale||2.55,auto.aim)
  // Aerial photos of the small map, 1.5 km each, drawn only once decoded: asked for with the picture that needs them,
  // which is much wider than the map, so they are there in time.
  const small=new Map()
  function* atlasOf(x,z,r){
    for(let i=Math.round((x-r)/1500);i<=Math.round((x+r)/1500);i++)for(let j=Math.round((z-r)/1500);j<=Math.round((z+r)/1500);j++)yield [i,j]
  }
  function askPhotos(x,z,r){
    for(const [i,j] of atlasOf(x,z,r)){
      const key=i+','+j
      if(small.has(key))continue
      const img=new Image(),q={img,i,j,state:'asked'};small.set(key,q)
      img.src='/atlas/'+key.replace(',','/');img.decode().then(()=>{q.state='in'},()=>{q.state='failed';q.until=performance.now()+60000})
    }
    // Those left behind go; one that failed is asked for again after a minute.
    for(const [key,q] of small)if(Math.abs(q.i*1500-x)>r+2250||Math.abs(q.j*1500-z)>r+2250||q.until<performance.now())small.delete(key)
  }
  // The streets on the photo: /roads (trip.js plans with the same), 2.1 km a piece, as one path for each width.
  const blocks=new Map()
  function askRoads(x,z,r){
    for(const [i,j] of roadBlocks(x,z,r)){
      const key=i+','+j
      if(blocks.has(key))continue
      const q={i,j,state:'asked'};blocks.set(key,q)
      fetch('/roads/'+i+'/'+j).then(res=>res.ok?res.json():Promise.reject(Error('status '+res.status))).then(list=>{
        q.paths=[new Path2D(),new Path2D(),new Path2D()];q.empty=!list.length
        for(const [width,,...f] of list){const t=q.paths[width<7?0:width<11?1:2];t.moveTo(f[0],f[1]);for(let k=2;k<f.length;k+=2)t.lineTo(f[k],f[k+1])}
        q.state='in'
      }).catch(()=>{q.state='failed';q.until=performance.now()+60000})
    }
    for(const [key,q] of blocks)if(Math.abs(q.i*300-x)>r+3150||Math.abs(q.j*300-z)>r+3150||q.until<performance.now())blocks.delete(key)
  }
  const isPhoto=scale=>scale<photoScale
  // What a picture shows within r metres of x,z: each tile, photo and piece of streets with its state.
  function contents(x,z,r,scale){
    const out=new Map()
    if(!isPhoto(scale))for(const t of near9(x,z,r))out.set(t.x+','+t.z,(t.img?1:0)+','+t.ways.length+','+t.solids.length+','+t.ponds.length)
    if(scale<2)for(const [i,j] of atlasOf(x,z,r))out.set('photo'+i+','+j,small.get(i+','+j)?.state)
    if(isPhoto(scale)){for(const [i,j] of roadBlocks(x,z,r))out.set('roads'+i+','+j,blocks.get(i+','+j)?.state);out.set('country',!!w.trip?.data)}
    return out
  }
  // Whether what the map shows now, or soon, has changed since the picture was drawn. Something new farther out waits.
  function stale(x,z,scale){
    for(const [k,v] of contents(x,z,picture.radius/scale+30,cache.scale))if(cache.key.get(k)!==v)return true
    return false
  }
  function photoMap(o,x,z,r,scale){
    let any=false
    for(const [i,j] of atlasOf(x,z,r)){const q=small.get(i+','+j);if(q?.state==='in'){any=true;o.drawImage(q.img,i*1500-750,j*1500-750,1500,1500)}}
    if(!any)return false // no photo service: the plain map
    o.lineCap=o.lineJoin='round';o.strokeStyle='#ffffffb0'
    for(const [i,j] of roadBlocks(x,z,r)){
      const q=blocks.get(i+','+j)
      if(q?.state!=='in')continue
      const px=1/scale
      if(q.empty){
        o.save();o.beginPath();o.rect(i*300-1050,j*300-1050,2100,2100);o.clip();w.trip?.roads(o,x,z,r,2.5*px);o.restore();continue
      }
      if(scale>.3){o.lineWidth=Math.max(4,1.6*px);o.stroke(q.paths[0])}
      o.lineWidth=Math.max(7,2.2*px);o.stroke(q.paths[1]);o.lineWidth=Math.max(11,3.4*px);o.stroke(q.paths[2])
    }
    o.lineCap='butt';return true
  }
  // Past the built tiles the photo fills in, so the wider map has no empty edges.
  function filled(o,x,z,r,around){
    const built=new Set(around.filter(t=>t.ways.length||t.solids.length).map(t=>t.x+','+t.z))
    o.save();o.beginPath()
    for(let i=Math.round((x-r)/300);i<=Math.round((x+r)/300);i++)for(let j=Math.round((z-r)/300);j<=Math.round((z+r)/300);j++)if(!built.has(i*300+','+j*300))o.rect(i*300-150,j*300-150,300,300)
    o.clip()
    for(const [i,j] of atlasOf(x,z,r)){const q=small.get(i+','+j);if(q?.state==='in')o.drawImage(q.img,i*1500-750,j*1500-750,1500,1500)}
    o.restore()
  }
  // B1709: the ground of the minimap is a kept picture, wider than the map. B1882: it has a scale of its own, near the
  // zoom of the moment, and is drawn larger or smaller while the zoom drifts; so a picture serves a range of zooms.
  const cache={canvas:null,x:0,z:0,r:0,scale:0,key:new Map(),at:0,draws:0}
  testApi({minimapCache:cache,minimapDraw:()=>draw($('mini'),false),minimapZoom:auto})
  // B1731: where the browser paints a canvas on the processor, a whole picture takes 6 to 18 ms. So the next one is
  // made in good time, a band a frame, and shown once it is complete; the old one serves until then. One begun is
  // always finished, and what changed meanwhile starts another. Only a jump out of the picture (or a new step chosen by
  // hand) draws it all at once. B1982: small bands, in the frames between two draws of the map (every 90 ms) instead of one of six
  // with each: on the Xbox a sixth took 7 to 13 ms, in the frame of the draw. `each`: what a band takes here; several of them where
  // that is quick.
  const BANDS=24,SHARE=2;let each=1
  const SIZE=2*picture.half
  let spare=null,next=null,fade=0,looked=0 // the canvas not shown, the picture being made on it, draws left of a change of kind, the last look for news
  const canvasOf=()=>typeof OffscreenCanvas=='function'?new OffscreenCanvas(SIZE,SIZE):Object.assign(document.createElement('canvas'),{width:SIZE,height:SIZE})
  const flush=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d')
  function begin(x,z,scale){
    const r=picture.half/scale,around=isPhoto(scale)?[]:near9(x,z,r)
    if(scale<2)askPhotos(x,z,r)
    if(isPhoto(scale))askRoads(x,z,r)
    next={x,z,r,scale,around,key:contents(x,z,r,scale),asked:performance.now(),band:0,go:false}
  }
  // A picture waits a moment for its photos and streets while the old one still serves.
  function waits(){
    if(next.band||performance.now()-next.asked>1500)return false
    next.key=contents(next.x,next.z,next.r,next.scale)
    return [...next.key.values()].includes('asked')
  }
  // Paints the next `count` of the bands; the last one brings the picture in.
  function paint(count){
    spare??=canvasOf()
    const {x,z,r,scale,key,around}=next,S=SIZE,o=spare.getContext('2d')
    const from=Math.round(S*next.band/BANDS);next.band+=count
    const to=Math.round(S*next.band/BANDS)
    o.save();o.setTransform(1,0,0,1,0,0);o.beginPath();o.rect(0,from,S,to-from);o.clip()
    o.fillStyle='#729a76';o.fillRect(0,from,S,to-from)
    o.setTransform(scale,0,0,scale,-(x-r)*scale,-(z-r)*scale)
    if(!isPhoto(scale)||!photoMap(o,x,z,r,scale)){
      if(scale<2)filled(o,x,z,r,around)
      world(o,x,z,r,scale,isPhoto(scale)?near9(x,z,r):around,z-r+from/scale,z-r+to/scale,true)
    }
    o.restore()
    // The browser puts painting off until the canvas is used, so each band is used at once.
    flush.drawImage(spare,0,0,1,1,0,0,1,1)
    if(next.band<BANDS)return
    const old=cache.canvas&&{canvas:cache.canvas,x:cache.x,z:cache.z,r:cache.r}
    // From streets to photo and back the new picture comes in over the old one in half a second.
    fade=old&&count<BANDS&&isPhoto(cache.scale)!==isPhoto(scale)?6:0;cache.old=old
    Object.assign(cache,{canvas:spare,x,z,r,scale,key,at:performance.now()});cache.draws++;spare=old?.canvas;next=null
  }
  function between(){
    if(!next?.go)return
    const n=Math.min(BANDS-next.band,Math.max(1,Math.min(4,Math.floor(SHARE/each)))),at=performance.now()
    paint(n);each+=((performance.now()-at)/n-each)*.3
  }
  function ground(c,x,z,scale){
    const goal=goalScale(),u=x-cache.x,v=z-cache.z,off=Math.max(Math.abs(u),Math.abs(v))
    const need=cache.canvas?due(cache.scale,scale,goal,off,auto.steady):'now'
    if(need==='now'){begin(x,z,auto.steady?scale:nextScale(scale,goal));paint(BANDS)}
    else if(next)next.go||=!waits()
    else if(fade);
    else if(need)begin(x+u*.6,z+v*.6,auto.steady?scale:nextScale(scale,goal)) // a way ahead of the player, so it serves longer
    else if(performance.now()-looked>400){
      looked=performance.now()
      // Many tiles come in on a drive: their pictures at least a second and a half apart.
      if(looked-cache.at>(cache.scale<2?1500:0)&&stale(x,z,scale)||looked-cache.at>30000)begin(x+u*.3,z+v*.3,auto.steady?scale:nextScale(scale,goal))
    }
    const put=q=>c.drawImage(q.canvas,q.x-q.r,q.z-q.r,2*q.r,2*q.r)
    put(cache)
    if(fade){c.globalAlpha=--fade/6;put(cache.old);c.globalAlpha=1}
  }
  function draw(canvas,large){
    const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,base=center(),scale=large?zoom:reachNow(base)
    const x=base.x+(large?dx:0),z=base.z+(large?dz:0)
    const angle=large?0:heading(base)
    const {X,Y}=projection(x,z,scale,W,H,angle)
    if(!large){
      // Leave room for the street name below the map.
      const n=northBadge(angle)
      north.style.left=n.left+'%';north.style.top=n.top+'%'
    }
    if(large&&scale<.2&&w.trip){
      w.trip.country(c,{X:a=>X(a,z),Z:b=>Y(x,b),x,z,scale,W,H})
      w.coach?.map(c,X,Y,scale) // B1039
      for(const paint of mapPaint)paint(c,X,Y,scale)
      for(const q of net.players)if(q.id!==net.id&&!q.venue)dot(q.x,q.z,mates.of(q)||color(colors[q.look]??0x5cf5ff),w.name(q.id),7)
      return marks()
    }
    c.fillStyle='#729a76';c.fillRect(0,0,W,H)
    c.save();c.translate(W/2,H/2);c.rotate(angle);c.scale(scale,scale);c.translate(-x,-z)
    if(large&&(scale<1.6||Math.abs(dx)>200||Math.abs(dz)>200))background(c,x,z,W/scale,H/scale,photos)
    // B1385: only what reaches into this map. The minimap shows about 90 m of the nine tiles of 300 m.
    const showsTo=Math.hypot(W,H)/2/scale+10,shown=near9(x,z,showsTo)
    // B1709: the minimap draws the streets, houses and water from a kept north-up picture of a wider square.
    if(large)world(c,x,z,showsTo,scale,shown);else ground(c,x,z,scale)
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
    if(large)for(const paint of mapPaint)paint(c,X,Y,scale)
    // On the big map each venue on screen gets its name. Those off screen sit on the edge with an
    // arrow and their icon, slid apart along the edge; the list in the corner names them.
    let tags=0;const edge=[]
    for(const {manifest:m} of plugins){
      const pos=local(...m.at),u=X(pos.x,pos.z),v=Y(pos.x,pos.z)
      if(!large){if(u>-20&&u<W+20&&v>-20&&v<H+20)pin(c,u,v,m,'',13);continue} // B1982: most are kilometres off the minimap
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
    // Ski slopes: a pin at each, named on the big map. B1889: where the road and the ski bus come to the hut.
    for(const a of skiAreas){
      const u=X(a.stop.x,a.stop.z),v=Y(a.stop.x,a.stop.z)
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
    const stops=city.transit.network.stops
    for(let i=0;i<stops.length;i++){ // B1982: the whole country's, eleven times a second
      const u=stops[i][0],v=stops[i][1]
      if(Math.abs(u-x)>reach||Math.abs(v-z)>reach)continue
      const name=stops[i][2],mode=stops[i][3]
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
    for(const t of shown)for(const school of t.schools)dot(school.x,school.z,'#8bdcfb',large?'Kool':'',large?7:9)
    for(const t of shown)for(const d of t.doors||[]){
      if(large||scale>=1.2&&Math.hypot(d.x-x,d.z-z)<70)dot(d.x,d.z,'#55e1bd',large&&zoom>=5?d.places[0].name:'',large?5:6)
    }
    w.trip?.badges(c,X,Y,large,x,z,scale)
    for(const a of mapAreas){c.beginPath();c.arc(X(a.x,a.z),Y(a.x,a.z),a.r*scale,0,Math.PI*2);c.fillStyle=a.fill;c.fill();c.strokeStyle=a.color;c.lineWidth=2;c.stroke()}
    // B932: local tasks in the settlements (chores.js), as small pins.
    for(const m of mapMarks)if(large?Math.abs(X(m.x,m.z)-W/2)<W/2+20&&Math.abs(Y(m.x,m.z)-H/2)<H/2+20:Math.hypot(m.x-x,m.z-z)<W/2/scale)pin(c,X(m.x,m.z),Y(m.x,m.z),m,large&&zoom>=2?m.label:'',large?8:7)
    w.trip?.stories(c,large) // over the marks of those who stand there
    // B1909: the country's cash machines, small and only on the big map, named under the pointer or close by.
    if(large)for(const [u,v,k] of w.trip?.data?.atms||[]){
      if(Math.abs(u-x)>reach||Math.abs(v-z)>H/2/scale+20)continue
      const at=hover&&Math.hypot(hover.x-X(u,v),hover.y-Y(u,v))<12||scale>=2&&Math.hypot(u-p.x,v-p.z)<40
      dot(u,v,'#f2c94c',at?'€ '+banks[k].name:'',scale<1?4:5)
    }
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
      const pos=marker?local(...marker.manifest.at):q.venue||q,fill=mates.of(q)||(colors[q.look]==null?'#5cf5ff':color(colors[q.look]))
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
        c.fillStyle='#9fb3c8';c.textAlign='right';c.fillText(farText(base,pos),272,77+i*27);c.textAlign='start'
      }
    }
    marks()
    // The chosen destination is blue, an ordered taxi's pin green, a taxi job's fare or destination yellow.
    function marks(){
    const list=!w.game&&w.trip?.points||[],held=large?w.trip?.held:null
    // B2024: a round mark on the small map's edge with an arrow the way to go, or in its place when it is on the map.
    const edge=(q,fill,icon)=>{
      let u=X(q.x,q.z),v=Y(q.x,q.z);const du=u-W/2,dv=v-H/2,off=Math.hypot(du,dv),R=(W/2-34)*(large?1:1-.32*Math.max(0,dv/(off||1))**3),out=!large&&off>R
      if(out){u=W/2+du*R/off;v=H/2+dv*R/off}
      c.save();c.translate(u,v)
      if(out){c.save();c.rotate(Math.atan2(dv,du));c.fillStyle=fill;c.strokeStyle='#152033';c.lineWidth=4;c.beginPath();c.moveTo(31,0);c.lineTo(15,-12);c.lineTo(15,12);c.closePath();c.stroke();c.fill();c.restore()}
      icon();c.restore()
    }
    // The points of others in the party (map-guides.js), small, in their colours, and where the mission on now leads.
    for(const o of seen())o.points.forEach((q,i)=>{
      const u=X(q.x,q.z),v=Y(q.x,q.z);if(!large&&Math.hypot(u-W/2,v-H/2)>W/2-16)return
      disc(u,v,o.color,i+1,large?8:10)
    })
    if(guides.target&&!w.game){const g=guides.target,fill=g.color||'#c2255c';edge(g,fill,()=>{
      c.fillStyle=fill;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(0,0,large?11:15,0,Math.PI*2);c.fill();c.stroke()
      c.fillStyle='#fff';c.beginPath();c.arc(0,0,large?4:5,0,Math.PI*2);c.fill()
      if(large&&g.name){c.font='900 16px DM';c.strokeStyle='#152033';c.lineWidth=4;c.strokeText(g.name,17,6);c.fillText(g.name,17,6)}
    })}
    function disc(u,v,fill,n,r){
      c.fillStyle=fill;c.strokeStyle='#152033';c.lineWidth=3;c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fill();c.stroke()
      c.fillStyle='#152033';c.font='900 '+Math.round(r*1.4)+'px DM';c.textAlign='center';c.textBaseline='middle';c.fillText(n,u,v+1);c.textAlign='start';c.textBaseline='alphabetic'
    }
    // The way's points after the next one: numbered pins on the big map, small numbers on the small one.
    for(let i=list.length-1;i>0;i--){
      const q=held?.i===i?held:list[i],u=X(q.x,q.z),v=Y(q.x,q.z)
      if(large)drop(u,v,'#5b9dff',11,i+1,list[i]===w.trip.chosen);else if(Math.hypot(u-W/2,v-H/2)<W/2-16)disc(u,v,'#8fc1ff',i+1,12)
    }
    function drop(u,v,fill,r,n,on){
      c.fillStyle=fill;c.strokeStyle=on?'#ffd21f':'#152033';c.lineWidth=on?6:4
      c.beginPath();c.moveTo(u,v);c.arc(u,v-r*2,r,Math.PI*.8,Math.PI*.2);c.closePath();c.stroke();c.fill()
      c.fillStyle='#fff'
      if(n){c.font='900 '+Math.round(r*1.5)+'px DM';c.textAlign='center';c.textBaseline='middle';c.fillText(n,u,v-r*2+1);c.textAlign='start';c.textBaseline='alphabetic'}
      else{c.beginPath();c.arc(u,v-r*2,r*.4,0,Math.PI*2);c.fill()}
    }
    const next=held?.i===0?held:list[0]
    // A story's start one is led to waits on the small map's edge as its own mark with an arrow.
    const start=!large&&next?.kind==='story'
    if(start)edge(next,'#2f8bff',()=>badge(c,0,0,'story',14,next))
    for(const [pin,fill] of [[w.taxi?.phase&&w.taxi.pin,'#27c46f'],[!start&&next,'#2f8bff'],[!w.game&&w.fares?.pin,'#ffcf21'],[!w.game&&w.run?.pin,'#ff5fa2'],[!w.game&&w.errand?.pin,'#3ddc97'],[!w.game&&w.prangli?.pin,'#c8402e']])if(pin){
      // Off the minimap the pin waits on its rim, in the direction to go.
      let u=X(pin.x,pin.z),v=Y(pin.x,pin.z)
      const R=W/2-22,off=Math.hypot(u-W/2,v-H/2)
      const r=large?11:15
      if(!large&&off>R){u=W/2+(u-W/2)*R/off;v=H/2+(v-H/2)*R/off}
      if(large){u=Math.max(r+4,Math.min(W-r-4,u));v=Math.max(r*3+4,Math.min(H-4,v))}
      drop(u,v,fill,r,pin===next&&list.length>1?1:0,large&&pin===next&&list.length>1&&list[0]===w.trip.chosen)
    }
    if(large&&aim){
      const u=W/2,v=H/2
      for(const [color,width] of [['#152033',6],['#ffd21f',3]]){c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(u+a*6,v+b*6);c.lineTo(u+a*20,v+b*20)}c.stroke()}
    }
    c.save();c.translate(X(base.x,base.z),Y(base.x,base.z));c.rotate(angle-(base.a||0))
    c.fillStyle='#fff';c.strokeStyle='#152033';c.lineWidth=4
    c.beginPath();c.moveTo(0,-21);c.lineTo(15,15);c.lineTo(0,9);c.lineTo(-15,15);c.closePath();c.fill();c.stroke();c.restore()
    }
  }
  // The map half of the HUD frame: the minimap always, the big map and its taxi panel while open.
  function update(tile){
    draw($('mini'),false)
    if(atlas.open){
      draw($('big'),true);w.trip?.panel()
      const pad=document.body.classList.contains('padmenu'),x=connected.xbox,keys=pad?mark(B.triangle,x)+' paneb punkti ristile · '+mark(B.r1,x)+' lisab järgmise · parem pulk liigutab · '+mark(B.l2,x)+' ja '+mark(B.r2,x)+' suumivad':!aim?'':'Enter paneb punkti ristile · L lisab järgmise · nooled liigutavad'
      if($('mapKeys').textContent!==keys){$('mapKeys').textContent=keys;$('mapKeys').hidden=!keys}
      const cab=w.taxi,away=cab?.pin&&straight(cab.pin,center())
      $('taxi').lastChild.textContent=cab?.phase?' Cancel taxi':' Order taxi'
      $('taxi').disabled=cab?.riding
      $('taxiInfo').textContent=note||(cab?.riding?'Riding to the pin':cab?.phase?'Your taxi is on its way':cab?.why||(cab?.pin?'Takso to the destination · '+metres(away)+' · €'+cab.quote:'Pick a destination for the taxi'))
      $('sources').textContent='Tallinna linn HHHIS · © OpenStreetMap contributors · '+(tile?.osm?'Live streets':tile?.blocks?'Bundled city streets':'Bundled main roads')+' · '+(tile?.img?'Orthophoto':'Schematic map')+' · '+(tile?.grid?'DTM':'Flat terrain')+' · '+(tile?.lod?'LoD2':tile?.blocks?'OSM buildings':'Generated buildings')+' · Maa- ja Ruumiamet '+new Date().getFullYear()
    }
  }
  return {open:map,center,update,between}
}
