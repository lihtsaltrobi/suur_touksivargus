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
import {scaled,fromCentre,panStep,wheelShift,legendRow,northBadge} from './map-rules.js'
const $=id=>document.getElementById(id)
const panel=$('panel'),atlas=$('atlas')
const color=c=>'#'+c.toString(16).padStart(6,'0')
// Reused every minimap frame: other players by distance, placed label boxes and scratch vectors.
const near=[],boxes=[],dir={},box={},nearest=(a,b)=>a.d-b.d
// Map pins other modules keep up to date: {x,z,color,icon,label}.
export const mapMarks=[]
// B1195: rings on the map, {x,z,r,color,fill} in metres (the police search, police-sight.js).
export const mapAreas=[]
// toast comes from hud.js, which imports this module.
export function mapView(w,city,plugins,toast){
  const {p,net}=w
  let zoom=4,dx=0,dz=0,note=''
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
  w.map={view(x,z,scale){const c=center();dx=x-c.x;dz=z-c.z;zoom=scale;scaleBy(1)},at(){const c=center();return {x:c.x+dx,z:c.z+dz,zoom}}}
  $('zoomIn').onclick=()=>scaleBy(1.5)
  $('zoomOut').onclick=()=>scaleBy(1/1.5)
  // Pointer events drag with a mouse or one finger and pinch with two.
  big.onpointerdown=e=>{
    const f=big.width/big.clientWidth,g=e.button===0&&plugins[legendRow(e.offsetX*f,e.offsetY*f,zoom,plugins.length)]
    if(g){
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
    const x=base.x+dx+fromCentre(e.clientX-r.left,big.width,r.width)/zoom,z=base.z+dz+fromCentre(e.clientY-r.top,big.height,r.height)/zoom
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
  const near9=(x,z,r)=>[...city.tiles.values()].filter(t=>Math.abs(t.x-x)<210+r&&Math.abs(t.z-z)<210+r)
  // Streets, houses, water, rails and pistes around x,z in world coordinates (c is already in metres).
  // B1735: top, bottom: the z of a band when only that is painted. Houses and streets outside it, or outside the
  // picture, are left out: a small map's picture went through all the houses of up to nine tiles for each band.
  function world(c,x,z,showsTo,scale,shown,top=z-showsTo,bottom=z+showsTo){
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
    for(const t of shown)for(const way of t.ways){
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
  // B1709: the static layer of the minimap, kept in a canvas MARGIN metres wider than the map on each side.
  const MARGIN=45,cache={canvas:null,x:0,z:0,r:0,scale:0,key:'',at:0,draws:0}
  const tileKey=shown=>shown.map(t=>t.x+','+t.z+','+(t.img?1:0)+','+t.ways.length+','+t.solids.length+','+t.ponds.length).join(';')
  testApi({minimapCache:cache,minimapDraw:()=>draw($('mini'),false)})
  // B1731: where the browser paints a canvas on the processor, a whole picture takes 6 to 18 ms. So the next one is
  // made in good time, a band a frame, and shown once it is complete; the old one serves until then. One begun is
  // always finished, and what changed meanwhile starts another. Only a jump out of the picture (or a new zoom) draws
  // it all at once.
  const BANDS=6,START=22
  let spare=null,next=null // the canvas not shown, the picture being made on it
  const flush=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d')
  function begin(x,z,r,scale){
    const around=near9(x,z,r),S=Math.ceil(2*r*scale)
    if(!spare||spare.width!==S)spare=typeof OffscreenCanvas=='function'?new OffscreenCanvas(S,S):Object.assign(document.createElement('canvas'),{width:S,height:S})
    next={x,z,r,scale,key:tileKey(around),around,band:0}
  }
  // Paints the next `count` of the bands; the last one brings the picture in.
  function paint(count){
    const {x,z,r,scale,key,around}=next,S=spare.width,o=spare.getContext('2d')
    const from=Math.round(S*next.band/BANDS);next.band+=count
    const to=Math.round(S*next.band/BANDS)
    o.save();o.setTransform(1,0,0,1,0,0);o.beginPath();o.rect(0,from,S,to-from);o.clip();o.clearRect(0,from,S,to-from)
    o.setTransform(scale,0,0,scale,-(x-r)*scale,-(z-r)*scale)
    world(o,x,z,r,scale,around,z-r+from/scale,z-r+to/scale);o.restore()
    // The browser puts painting off until the canvas is used, so each band is used at once.
    flush.drawImage(spare,0,0,1,1,0,0,1,1)
    if(next.band<BANDS)return
    const old=cache.canvas
    Object.assign(cache,{canvas:spare,x,z,r,scale,key,at:performance.now()});cache.draws++;spare=old;next=null
  }
  function cachedWorld(c,x,z,showsTo,scale){
    const r=showsTo+MARGIN,u=x-cache.x,v=z-cache.z,off=Math.max(Math.abs(u),Math.abs(v))
    if(!cache.canvas||cache.scale!==scale||off>MARGIN-5||r>cache.r+.01){begin(x,z,r,scale);paint(BANDS)}
    else if(next)paint(1)
    else if(off>START)begin(x+u*.6,z+v*.6,r,scale) // a way ahead of the player, so it serves longer
    else if(cache.key!==tileKey(near9(cache.x,cache.z,cache.r))||performance.now()-cache.at>30000)begin(x,z,r,scale)
    c.drawImage(cache.canvas,cache.x-cache.r,cache.z-cache.r,2*cache.r,2*cache.r)
  }
  function draw(canvas,large){
    const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,scale=large?zoom:w.trip?.scale||2.55
    const base=center(),x=base.x+(large?dx:0),z=base.z+(large?dz:0)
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
      for(const q of net.players)if(q.id!==net.id&&!q.venue)dot(q.x,q.z,color(colors[q.look]??0x5cf5ff),w.name(q.id),7)
      return marks()
    }
    c.fillStyle='#729a76';c.fillRect(0,0,W,H)
    c.save();c.translate(W/2,H/2);c.rotate(angle);c.scale(scale,scale);c.translate(-x,-z)
    if(large?scale<1.6||Math.abs(dx)>200||Math.abs(dz)>200:scale<.7)background(c,x,z,W/scale,H/scale,large?photos:small)
    // B1385: only what reaches into this map. The minimap shows about 90 m of the nine tiles of 300 m.
    const showsTo=Math.hypot(W,H)/2/scale+10,shown=near9(x,z,showsTo)
    // B1709: the minimap draws the streets, houses and water from a cached north-up picture of a wider
    // square, redrawn only when the player nears its edge, the zoom changes or a tile changes.
    if(!large&&scale>=.7)cachedWorld(c,x,z,showsTo,scale);else world(c,x,z,showsTo,scale,shown)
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
    for(const t of shown)for(const school of t.schools)dot(school.x,school.z,'#8bdcfb',large?'Kool':'',large?7:9)
    for(const t of shown)for(const d of t.doors||[]){
      if(large||Math.hypot(d.x-x,d.z-z)<70)dot(d.x,d.z,'#55e1bd',large&&zoom>=5?d.places[0].name:'',large?5:6)
    }
    w.trip?.badges(c,X,Y,large,x,z)
    for(const a of mapAreas){c.beginPath();c.arc(X(a.x,a.z),Y(a.x,a.z),a.r*scale,0,Math.PI*2);c.fillStyle=a.fill;c.fill();c.strokeStyle=a.color;c.lineWidth=2;c.stroke()}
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
        c.fillStyle='#9fb3c8';c.textAlign='right';c.fillText(farText(base,pos),272,77+i*27);c.textAlign='start'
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
      const cab=w.taxi,away=cab?.pin&&straight(cab.pin,center())
      $('taxi').lastChild.textContent=cab?.phase?' Cancel taxi':' Order taxi'
      $('taxi').disabled=cab?.riding
      $('taxiInfo').textContent=note||(cab?.riding?'Riding to the pin':cab?.phase?'Your taxi is on its way':cab?.why||(cab?.pin?'Takso to the destination · '+metres(away)+' · €'+cab.quote:'Pick a destination for the taxi'))
      $('sources').textContent='Tallinna linn HHHIS · © OpenStreetMap contributors · '+(tile?.osm?'Live streets':tile?.blocks?'Bundled city streets':'Bundled main roads')+' · '+(tile?.img?'Orthophoto':'Schematic map')+' · '+(tile?.grid?'DTM':'Flat terrain')+' · '+(tile?.lod?'LoD2':tile?.blocks?'OSM buildings':'Generated buildings')+' · Maa- ja Ruumiamet '+new Date().getFullYear()
    }
  }
  return {open:map,center,update}
}
