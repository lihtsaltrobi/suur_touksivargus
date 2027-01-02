// B2162: the big map (M), by rule 12 of docs/ui.md: it fills the screen, and strongest are the way, the player, the goal, big
// streets, houses. Its ground is drawn off this thread (map-worker.js, map-ground.js) and only laid out here; signs and names
// are chosen by big-map-rules.js. What there is on it comes from the places of trip.js (spots.js, mission-starts.js, the
// country's towns, shops and machines), so a new place there is on the map by itself, with its kind's switch and in the search.
import {halls} from './mayors.js'
import {areas as skiAreas} from './ski.js'
import {draft as airfield} from './airfield.js'
import {local} from './city.js'
import {colors} from './art.js'
import {G,testApi} from './game.js'
import {kinds} from './spots.js'
import {guides,seen} from './map-guides.js'
import {pad as connected} from './rumble.js'
import {B,mark} from './pad-buttons.js'
import {cameraMark} from './sight-mark.js'
import {SIZE,COUNTRY,levelOf,scaleOf,wanted} from './map-ground-rules.js'
import {scaled,fromCentre,panStep,wheelShift,edgeOf} from './map-rules.js'
import {speed,grip,nearest as signNear,next as signNext,onward,glide,help,ZOOM as FAST} from './map-pad-rules.js'
import {groups,groupOf,store,readOff,writeOff,namesAt,opening,fitted,short,laidOut,rankOf,from as near,taxiText,GATHER,gathered} from './big-map-rules.js'
const $=id=>document.getElementById(id)
const INK='#172233',GOLD='#ffca28',WHITE='#ffffff',MINT='#72f6ad',FONT="'DM Phone',DM,Arial,sans-serif"
const css=c=>'#'+c.toString(16).padStart(6,'0')
const LIVE=100,LAY=140,MOST=90 // ms between two drawings of what lives, and between two choices of names; ground pictures kept

export function bigMap({w,city,plugins,toast,center,marks:mapMarks,areas:mapAreas,paint:mapPaint,mates,switches}){
  const {p,net}=w,atlas=$('atlas'),big=$('big'),touches=new Map()
  let x=0,z=0,zoom=1,W=0,H=0,ratio=1,dirty=true,aim=false,note='',said=0,hover=null,wide=0
  const stored=k=>{try{return localStorage.getItem(k)}catch{return null}},keep=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
  const off=readOff(stored(store)),shows=kind=>!off.has(groupOf(kind));let photo=stored('mapPhoto')==='1'
  if(w.trip)w.trip.shows=s=>shows(s.kind)

  // ---- The view. x,z: the metres in the middle of the canvas; zoom: CSS pixels a metre.
  const scaleBy=f=>{zoom=f?scaled(zoom,f):opening(W,H);big.dataset.zoom=zoom;dirty=true}
  const view=(u,v,scale)=>{x=u;z=v;zoom=scale;scaleBy(1)}
  const pan=(a,b)=>{const f=panStep(zoom);x-=a*f;z-=b*f;dirty=true}
  // Zooms with the place under the pointer (px from the canvas' corner) kept where it is.
  function zoomAt(f,u,v){const old=zoom,a=fromCentre(u,W),b=fromCentre(v,H);scaleBy(f);x+=wheelShift(a,old,zoom);z+=wheelShift(b,old,zoom)}
  const at=(u,v)=>[x+fromCentre(u,W)/zoom,z+fromCentre(v,H)/zoom],X=u=>W/2+(u-x)*zoom,Y=v=>H/2+(v-z)*zoom
  const covered=()=>['trip','mapFind','ride','mapKeys','tripCard','who','zoom','mapSide','mapRail'].map(id=>$(id)).filter(e=>e&&!e.hidden).map(e=>{const r=e.getBoundingClientRect();return [r.left-4,r.top-4,r.right+4,r.bottom+4]}).filter(b=>b[2]-b[0]>8)
  // B2418: px covered at the left and below by the panel, the card of a start and the bar: what is shown goes to the middle of the rest.
  const box=id=>{const e=$(id);return e&&!e.hidden&&e.getClientRects().length?e.getBoundingClientRect():null}
  function room(){
    const side=box('mapSide'),card=box('tripCard'),rail=box('mapRail')
    let left=rail?rail.right:0,bottom=0
    if(side&&atlas.classList.contains('side'))left=side.right
    else if(side)bottom=Math.max(bottom,atlas.classList.contains('upright')?H-side.top:0)
    if(card)bottom=Math.max(bottom,H-card.top)
    return {left,bottom:Math.min(bottom,H*.72)}
  }
  const middle=()=>{const q=room(),top=Math.min(120,H*.2);return {u:(q.left+W)/2,v:(top+H-q.bottom)/2}}
  // The place q in the middle of what is free; keep: what was in the middle of it (was) stays there when the window has changed.
  const see=(q,scale=zoom)=>{const m=middle();view(q.x-(m.u-W/2)/scale,q.z-(m.v-H/2)/scale,scale)}
  const keepAt=was=>{const m=middle();x-=(m.u-was.u)/zoom;z-=(m.v-was.v)/zoom;dirty=true;laidAt=0}
  function frame(points,most=1.6){
    const o=room(),who=box('who'),zooms=box('zoom'),side=Math.min(90,(W-o.left)*.14);let top=Math.min(200,H*.27),bottom=o.bottom+30,right=0
    // Neither end of the way lies under the list of players or the zoom buttons: on a phone these are a good part of the map.
    if(who&&who.top<H/2)top=Math.max(top,Math.min(who.bottom+16,H*.45));else if(who)bottom=Math.max(bottom,H-who.top+16)
    if(zooms&&zooms.width>zooms.height)bottom=Math.max(bottom,H-zooms.top+16);else if(zooms)right=Math.max(0,W-zooms.left+12-side)
    const q=fitted(points,W,H,{top,bottom:Math.min(bottom,H*.7),left:o.left,right,side,most});view(q.x,q.z,q.scale)
  }
  const fit=points=>frame([center(),...points])
  function size(){
    const r=big.getBoundingClientRect();W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));ratio=Math.min(2,Math.max(1,devicePixelRatio||1))
    const a=Math.round(W*ratio),b=Math.round(H*ratio);if(big.width!==a||big.height!==b){big.width=a;big.height=b}
    atlas.style.setProperty('--bar',Math.round($('mapBar').getBoundingClientRect().height)+'px');dirty=true
  }
  // The bar grows with its lines; what stands over it follows.
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>atlas.open&&size()).observe($('mapBar'))
  w.map={view,fit,see,middle,keep:keepAt,at:()=>({x,z,zoom}),
    // A start chosen on the map itself: from far off its story's missions come apart, near by the map only moves when something lies over it.
    show(s,group){
      if(zoom<GATHER){if(group.length<2)return see(s,.6);frame(group,.6);return zoom<GATHER?see(s,GATHER*1.1):undefined}
      const o=room(),u=X(s.x),v=Y(s.z);if(u<o.left+30||v>H-o.bottom-30||u>W-30||v<30)see(s)
    },
    // The point in the middle: the destination, or with more one more at the end of the way.
    mark(more){if(!w.trip)return;aim=true;note='';const m=middle(),q=on(m),to=goes||q||{};w.trip.tap(...to.x===undefined?at(m.u,m.v):[to.x,to.z],zoom,more,q?.name);dirty=true},
    // The pad: the right stick moves the map, the triggers zoom (gamepad.js, every frame while the map is on top).
    // B2428: both sticks; the map slows down under a sign and comes to rest on it (map-pad-rules.js).
    push(a,b,zoomBy,dt){
      const far=Math.hypot(a,b)
      if(far>.01){
        const m=middle(),l=signs(),v=speed(far)*W*grip(l,m.u,m.v)*dt/zoom/far
        aim=true;x+=a*v;z+=b*v;dirty=true;goes=null;pushed=true
      }else if(pushed){pushed=false;const m=middle(),t=signNear(signs(),m.u,m.v);goes=t}
      if(zoomBy){const m=middle();aim=true;zoomAt(Math.exp(zoomBy*FAST*dt),m.u,m.v)}
      if(goes){
        const m=middle(),[u,v]=at(m.u,m.v),f=glide(dt),p=goes.x-u,q=goes.z-v
        if(Math.hypot(p,q)*zoom<.6){x+=p;z+=q;goes=null}else{x+=p*f;z+=q*f}
        dirty=true
      }
    },
    // B2428: the D-pad: the next sign that way, or a part of the map on.
    hop(dir){
      const m=middle(),o=room(),t=signNext(signs(),m.u,m.v,dir),[a,b]=onward(W-o.left,H-o.bottom,dir),[u,v]=goes?[goes.x,goes.z]:at(m.u,m.v)
      aim=true;pushed=false;goes=t||{x:u+a/zoom,z:v+b/zoom};dirty=true
    },
    // Whether the keys and the pad are on the map itself, not in its panel, on a card or in the bar.
    free(){const a=document.activeElement;return !a||a===big||a===atlas||a===document.body},
    me(){goes=null;home();aim=true},
    // To the switches, the taxi and the search, and back to the map.
    bar(){if(w.map.free()&&!$('ride').classList.contains('idle'))$('taxi').focus();else big.focus({preventScroll:true})},
    // B2435: what the map shows: [{id, sign, name, on(), turn()}…] (map-kinds.js), and where the nearest is counted from.
    layers:()=>layers.filter(l=>!l.shown||l.shown()),center,
    // Debug tools: the metres under a point of the page.
    under(clientX,clientY){const r=big.getBoundingClientRect();return at(clientX-r.left,clientY-r.top)}}

  // ---- The ground: square pictures from the worker, kept by key; a level not there yet is shown by those of another one.
  const pictures=new Map(),streets=new Map();let worker=null,asked='',ending=0
  function got({key,ratio:r,picture,failed,names,list}){
    if(names){streets.delete(names);streets.set(names,list);if(streets.size>30)streets.delete(streets.keys().next().value);dirty=true;return}
    if(r!==ratio){picture?.close?.();return}
    if(failed){asked='';return} // asked for again with the next change of view
    pictures.get(key)?.img.close?.();const [level,i,j]=key.split('/').map(Number);pictures.set(key,{img:picture,level,i,j});dirty=true
  }
  async function begin(){
    clearTimeout(ending)
    if(worker)return
    if(typeof OffscreenCanvas=='function'&&typeof Worker=='function')try{
      const it=new Worker(new URL('./map-worker.js',import.meta.url),{type:'module'});it.onmessage=e=>got(e.data)
      it.onerror=()=>{if(worker===it){it.terminate();worker=null;local1()}}
      worker=it;asked='';return
    }catch{}
    local1()
  }
  // Without a canvas in a worker (an old browser) the same is drawn here, one picture at a time.
  async function local1(){
    let want=[],busy=true;const me=worker={terminate(){want=[]},postMessage(m){want=m.want;run()}};asked=''
    const {grounds}=await import('./map-ground.js'),canvas=Object.assign(document.createElement('canvas'),{width:SIZE,height:SIZE})
    const ground=grounds({canvas,get:path=>fetch(path).then(r=>r.ok?r.json():null),names:(names,list)=>got({names,list})})
    async function run(){
      if(busy)return;busy=true
      while(want.length&&worker===me){
        const tile=want.shift(),r=ratio
        if(await ground.draw(tile,r)){const img=Object.assign(document.createElement('canvas'),{width:SIZE,height:SIZE});img.getContext('2d').drawImage(canvas,0,0);got({key:tile.key,ratio:r,picture:img})}
        await new Promise(go=>setTimeout(go,30))
      }
      busy=false
    }
    busy=false;run()
  }
  function forget(){worker?.terminate();worker=null;for(const q of pictures.values())q.img.close?.();pictures.clear();streets.clear();photos.clear();asked=''}
  function ask(){
    const s=zoom*ratio,list=wanted(x,z,s,W*ratio,H*ratio),name=ratio+':'+list.map(t=>t.key).join()
    if(name===asked||!worker)return
    asked=name;worker.postMessage({want:list.filter(t=>!pictures.has(t.key)),ratio})
    if(pictures.size<=MOST)return
    // The farthest levels and places go first.
    const level=levelOf(s),far=q=>{const side=SIZE/scaleOf(q.level);return Math.abs(q.level-level)*1e7+Math.hypot((q.i+.5)*side-x,(q.j+.5)*side-z)}
    for(const [key,q] of [...pictures].sort((a,b)=>far(b[1])-far(a[1])).slice(0,pictures.size-MOST)){q.img.close?.();pictures.delete(key)}
  }
  const photos=new Map() // the aerial photos, 1.5 km each, shown once decoded
  function aerial(c){
    const keepOf=new Set(),r=W/2/zoom,q=H/2/zoom
    for(let i=Math.round((x-r)/1500);i<=Math.round((x+r)/1500);i++)for(let j=Math.round((z-q)/1500);j<=Math.round((z+q)/1500);j++){
      const key=i+','+j;keepOf.add(key);let o=photos.get(key)
      if(!o){o={img:new Image(),in:false};photos.set(key,o);o.img.src='/atlas/'+i+'/'+j;o.img.decode().then(()=>{o.in=true;dirty=true},()=>{})}
      if(o.in)c.drawImage(o.img,X(i*1500-750),Y(j*1500-750),1500*zoom+.5,1500*zoom+.5)
    }
    for(const k of photos.keys())if(!keepOf.has(k))photos.delete(k)
  }
  function ground(c){
    c.fillStyle='#1d293b';c.fillRect(0,0,W,H);ask()
    const level=levelOf(zoom*ratio),put=q=>{
      const side=SIZE/scaleOf(q.level),a=X(q.i*side),b=Y(q.j*side),e=X((q.i+1)*side),f=Y((q.j+1)*side)
      if(e<0||f<0||a>W||b>H)return
      const l=Math.round(a*ratio)/ratio,t=Math.round(b*ratio)/ratio;c.drawImage(q.img,l,t,Math.round(e*ratio)/ratio-l,Math.round(f*ratio)/ratio-t)
    }
    // Other levels lie under, the farthest first; nothing of them when this one is whole.
    const list=[...pictures.values()],whole=wanted(x,z,zoom*ratio,W*ratio,H*ratio).every(t=>pictures.has(t.key))
    if(!whole)for(const q of list.filter(q=>q.level!==level).sort((a,b)=>Math.abs(b.level-level)-Math.abs(a.level-level)))put(q)
    for(const q of list)if(q.level===level)put(q)
    if(photo&&zoom>=.08)aerial(c)
  }

  // ---- What stands on it.
  const widths=new Map();let c=null
  function measure(text,street){
    const key=(street?'s':'n')+text;let v=widths.get(key)
    if(v===undefined){c.font=street?'700 13px '+FONT:'900 16px '+FONT;v=c.measureText(text).width;if(document.fonts?.status==='loaded'){if(widths.size>3000)widths.clear();widths.set(key,v)}}
    return v
  }
  let laid=[],laidAt=0,named=new Set()
  let goes=null,pushed=false // B2428: where the map glides to under the pad's cross, and whether a stick moved it last
  // What can be come to: where each stands now; names of streets and players are none.
  const signs=()=>laid.filter(q=>!q.t.street&&!q.t.person).map(q=>({u:X(q.t.x),v:Y(q.t.z),x:q.t.x,z:q.t.z,name:q.t.full||q.t.name}))
  const on=m=>goes?.name!==undefined?goes:signNear(signs(),m.u,m.v,20) // the sign under the cross, or the one it is on its way to
  function things(){
    const me=center(),out=[],country=zoom<COUNTRY,add=(kind,q,name,more)=>{
      const u=X(q.x),v=Y(q.z);if(u<-20||v<-20||u>W+20||v>H+20)return
      out.push({key:kind+Math.round(q.x)+','+Math.round(q.z),x:q.x,z:q.z,u,v,kind,name,full:name,rank:rankOf(kind,Math.hypot(q.x-me.x,q.z-me.z)*zoom,q),s:q,...more})
    }
    const sight=w.trip?.sight;sight?.clear()
    const all=w.trip?.known()||[],told=w.trip?.told
    for(const s of zoom<GATHER?gathered(all):all){
      const on=!!told&&(s.mission===told||!!s.group?.some(q=>q.mission===told));if(!on&&!(shows(s.kind)&&zoom>=(near[s.kind]||0)))continue
      if(s.photo){add(s.kind,s,zoom>=near.photo?short(s.name):'',{full:s.name,photo:true,dot:zoom<near.camera,rank:3.6+(w.photos?.has(s.photo)?.5:0)});continue} // B2411
      sight?.add(s.mission);add(s.kind,s,s.found===false?'':s.badge?s.name:short(s.name),{full:s.found===false?'':s.name,done:s.done,on,...on&&{rank:-2},...(on||s.badge)&&{top:true},...(on||s.next||s.badge)&&{gap:4}})
    }
    for(const s of w.trip?.nation||[]){
      if(s.kind==='town'){if(country||zoom<.6)add('town',s,s.name,{rank:country?2-Math.log10((s.people||100)/100)*.6:9,top:country&&s.people>40000,gap:Math.hypot(s.x-me.x,s.z-me.z)*zoom<14?10:0});continue}
      if(shows(s.kind)&&zoom>=(s.kind==='atm'?near.atm:country?.02:.35))add(s.kind,s,country?'':short(s.name),{full:s.name,small:true,dot:zoom<1.6})
    }
    if(shows('hall')&&zoom>=near.hall)for(const h of halls){const o=city.current(h.x,h.z)?.mayor||h;add('hall',o,'Linnapea '+o.name)}
    for(const m of mapMarks)if(shows(m.kind||'job'))add('mark',m,zoom>=.5?short(m.label||''):'',{full:m.label||'',mark:m,rank:3,icon:m.icon})
    if(shows('station')&&zoom>=near.stop){const r=W/2/zoom+20,q=H/2/zoom+20;for(const s of city.transit.network.stops)if(Math.abs(s[0]-x)<r&&Math.abs(s[1]-z)<q)add('stop',{x:s[0],z:s[1]},zoom>=3?s[2]:'',{full:s[2],dot:zoom<2.2})}
    if(shows('more'))for(const t of city.tiles.values()){
      if(zoom>=near.school)for(const q of t.schools)add('school',q,'Kool')
      if(zoom>=near.door)for(const d of t.doors||[])add('door',d,zoom>=5?d.places[0].name:'',{full:d.places[0].name})
    }
    if(!country)for(const list of streets.values())for(const n of list){
      if(n.width<(zoom<1.3?7:4)||n.name.includes(' — '))continue
      const u=X(n.x),v=Y(n.z);if(u>0&&v>0&&u<W&&v<H)out.push({key:'s'+n.name,x:n.x,z:n.z,u,v,street:true,name:n.name,turn:n.turn*Math.PI/180,rank:(n.width>=7?3.4:6)-Math.min(12,n.width)*.1+Math.hypot(u-W/2,v-H/2)/500})
    }
    return out
  }
  function lay(){
    free=room()
    const me=center(),keepOut=covered(),spot=(q,r)=>{const u=X(q.x),v=Y(q.z);keepOut.push([u-r,v-r,u+r,v+r])}
    const far=zoom<COUNTRY;spot(me,far?11:20);for(const q of w.trip?.points||[])spot(q,far?11:18)
    const people=others().map(q=>({key:'p'+q.id,x:q.x,z:q.z,u:X(q.x),v:Y(q.z),name:q.name,full:q.name,rank:-1,top:true,person:q}))
    laid=laidOut([...people,...things()],{w:W,h:H,n:namesAt(zoom),measure,taken:keepOut,kept:named});named=new Set(laid.filter(q=>q.named).map(q=>q.t.key))
    // On a mouse, or under the cross of the keys and the pad, whatever is there says its name.
    laidAt=performance.now()
  }
  // The other players: where they are, in a game's or a venue's place, in the colour of their jacket or their gang.
  function others(){
    const out=[]
    for(const q of net.players)if(q.id!==net.id){
      const game=plugins.find(g=>g.id===q.room),pos=game?local(...game.manifest.at):q.venue||q
      out.push({id:q.id,x:pos.x,z:pos.z,name:w.name(q.id)+(game?' · '+game.manifest.name:''),fill:mates.of(q)||(colors[q.look]==null?'#5cf5ff':css(colors[q.look]))})
    }
    return out
  }
  const text=(s,u,v,size=16,fill=WHITE,align='left',weight=900)=>{
    c.font=weight+' '+size+'px '+FONT;c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';c.strokeStyle=INK;c.lineWidth=5;c.fillStyle=fill;c.strokeText(s,u,v+1);c.fillText(s,u,v+1);c.textAlign='left';c.textBaseline='alphabetic'
  }
  // A sign: a leaning tile with the kind's letter. White; gold for a story's start, which is a goal in waiting.
  function tile(u,v,icon,{fill=WHITE,ink=INK,r=13,pale=false,ring=false}={}){
    c.save();c.translate(u,v);if(pale)c.globalAlpha=.55
    c.beginPath();c.moveTo(-r+3,-r);c.lineTo(r+3,-r);c.lineTo(r-3,r);c.lineTo(-r-3,r);c.closePath();c.lineJoin='miter';if(ring){c.strokeStyle=INK;c.lineWidth=11;c.stroke();c.strokeStyle=WHITE;c.lineWidth=7;c.stroke()}c.strokeStyle=INK;c.lineWidth=ring?2:4;c.stroke();c.fillStyle=fill;c.fill()
    c.fillStyle=ink;c.font='900 '+Math.round(r*1.35)+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText(icon,0,1.5);c.textAlign='left';c.textBaseline='alphabetic';c.restore()
  }
  const letters={hall:'L',school:'K',door:'·',stop:'B',mark:'!',place:'·'}
  function sign(q){
    const {t}=q,u=X(t.x),v=Y(t.z)
    if(t.street){c.save();c.translate(u,v);c.rotate(t.turn);text(t.name,0,0,13,'#d5deea','center',700);c.restore();return}
    if(q.dot&&t.photo&&zoom>=near.dots)return cameraMark(c,u,v,6,w.photos?.has(t.s.photo)) // B2411
    if(q.dot){c.fillStyle='#c3cede';c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(u,v,3.2,0,Math.PI*2);c.stroke();c.fill();return}
    if(t.person){c.fillStyle=t.person.fill;c.strokeStyle=INK;c.lineWidth=6;c.beginPath();c.arc(u,v,9,0,Math.PI*2);c.stroke();c.strokeStyle=WHITE;c.lineWidth=3;c.stroke();c.fill()}
    else if(t.kind==='town'){c.fillStyle=WHITE;c.strokeStyle=INK;c.lineWidth=4;const r=t.s.people>40000?6:4;c.beginPath();c.rect(u-r,v-r,2*r,2*r);c.stroke();c.fill()}
    else if(t.kind==='story')tile(u,v,t.s.found===false?'?':t.s.part==='crew'?'2':t.done?'✓':'✦',{fill:GOLD,r:t.s.next||t.s.badge||t.on?16:13,pale:t.done&&!t.on,ring:t.on||t.s.next&&!t.done}) // B2418: the one to do now stands out, one done is pale
    else if(t.photo)cameraMark(c,u,v,zoom>=near.photo?11:9,w.photos?.has(t.s.photo))
    else if(t.kind==='hospital')tile(u,v,'+',{ink:'#ee5f69'})
    else if(t.small||t.kind==='stop'||t.kind==='door'||t.kind==='school')tile(u,v,letters[t.kind]||kinds[t.kind]?.[0]||'·',{r:9,fill:'#c3cede'})
    else tile(u,v,t.icon||letters[t.kind]||kinds[t.kind]?.[0]||'·')
    if(q.named)text(t.name,u+(q.left?-1:1)*((t.kind==='town'?13:19)+(t.gap||0)),v,t.kind==='town'&&t.s.people>40000?18:16,WHITE,q.left?'right':'left')
  }
  const diamond=(u,v,r,fill,n=0,on=false)=>{
    c.save();c.translate(u,v);c.rotate(Math.PI/4);c.fillStyle=INK;c.fillRect(-r-6,-r-6,2*r+12,2*r+12);c.fillStyle=on?WHITE:fill;c.fillRect(-r-3,-r-3,2*r+6,2*r+6);c.fillStyle=INK;c.fillRect(-r,-r,2*r,2*r)
    if(!n){c.fillStyle=fill;c.fillRect(-r+4,-r+4,2*r-8,2*r-8)}
    c.restore();if(n)text(String(n),u,v,15,fill,'center')
  }
  function draw(){
    c??=big.getContext('2d',{alpha:false});c.setTransform(ratio,0,0,ratio,0,0);c.imageSmoothingQuality='high'
    ground(c)
    const me=center(),into=()=>{c.save();c.translate(W/2-x*zoom,H/2-z*zoom);c.scale(zoom,zoom)}
    into();if(zoom>=COUNTRY){
      airfield(c,x,z,Math.hypot(W,H)/2/zoom) // B1395
      for(const a of skiAreas)if(Math.abs(a.x-x)<3000+W/zoom&&Math.abs(a.z-z)<3000+H/zoom){
        c.lineCap='round';for(const q of a.pistes){c.beginPath();for(const [u,v] of q.line)c.lineTo(u,v);c.strokeStyle='#c3cede';c.lineWidth=q.width;c.stroke()}
        for(const q of a.lifts){c.beginPath();for(const [u,v] of q.line)c.lineTo(u,v);c.strokeStyle=INK;c.lineWidth=Math.max(1.5,2/zoom);c.stroke()}
      }
    }
    c.restore()
    for(const paint of mapPaint){c.save();paint(c,X,(v)=>Y(v),zoom);c.restore()}
    for(const a of mapAreas){c.beginPath();if(a.points){for(const [u,v] of a.points)c.lineTo(X(u),Y(v));c.closePath()}else c.arc(X(a.x),Y(a.z),a.r*zoom,0,Math.PI*2);c.fillStyle=a.fill;c.fill();c.strokeStyle=a.color;c.lineWidth=2;c.stroke()}
    w.coach?.map(c,X,Y,zoom) // B1039
    into()
    const cab=w.taxi?.route
    if(cab){c.lineJoin=c.lineCap='round';for(const [col,px] of [[INK,9],[MINT,5]]){c.beginPath();for(const [a,b] of cab)c.lineTo(a,b);c.strokeStyle=col;c.lineWidth=px/zoom;c.stroke()}}
    w.trip?.line(c,zoom,true)
    c.restore()
    if(performance.now()-laidAt>LAY||!laid.length)lay()
    for(let i=laid.length-1;i>=0;i--)if(laid[i].dot)sign(laid[i])
    for(let i=laid.length-1;i>=0;i--)if(!laid[i].dot)sign(laid[i])
    goals(me)
    // The player, on top of everything: a white arrow the way they look; at the edge when out of sight.
    const o=edge(X(me.x),Y(me.z),26);c.save();c.translate(o.u,o.v);c.rotate(o.out?o.turn+Math.PI/2:-(me.a||0));c.fillStyle=WHITE;c.strokeStyle=INK;c.lineWidth=7;c.lineJoin='round';c.beginPath();c.moveTo(0,-19);c.lineTo(13,14);c.lineTo(0,7);c.lineTo(-13,14);c.closePath();c.stroke();c.fill();c.restore()
    // B2428: in the middle of what is free, as that is where the window shows things; round a sign it opens up.
    const m=aim&&middle(),round=m&&signNear(signs(),m.u,m.v,20)
    if(m)for(const [col,px] of [[INK,7],[GOLD,3]]){c.strokeStyle=col;c.lineWidth=px;c.lineCap='butt';c.beginPath();const l=round?22:7;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(m.u+a*l,m.v+b*l);c.lineTo(m.u+a*(l+15),m.v+b*(l+15))}c.stroke()}
    const spot=m?[m.u,m.v]:hover;if(spot)tell(...spot)
    dirty=false
  }
  // Where a mark stands that is out of sight: on the edge of what is free, not under the panel (B2418).
  let free={left:0,bottom:0}
  const edge=(u,v,r)=>{const o=edgeOf(u-free.left,v,W-free.left,H-free.bottom,r);o.u+=free.left;return o}
  // The whole name of what is under the pointer or the cross.
  function tell(u,v){
    let best=null,d=20;for(const q of laid)if(!q.t.street&&q.t.full){const e=Math.hypot(X(q.t.x)-u,Y(q.t.z)-v);if(e<d){d=e;best=q.t}}
    if(!best||named.has(best.key)&&best.full===best.name)return
    c.font='900 16px '+FONT;const wideOf=c.measureText(best.full).width,l=Math.max(8,Math.min(W-wideOf-32,X(best.x)-wideOf/2-12)),t=Math.max(6,Y(best.z)-52)
    c.fillStyle=INK;c.beginPath();c.moveTo(l+5,t);c.lineTo(l+wideOf+29,t);c.lineTo(l+wideOf+24,t+32);c.lineTo(l,t+32);c.closePath();c.fill();c.fillStyle=WHITE;c.textBaseline='middle';c.fillText(best.full,l+14,t+17);c.textBaseline='alphabetic'
  }
  // The points of the way, those of others in the party, where the mission leads, and the marks of what is being done.
  function goals(){
    const list=!w.game&&w.trip?.points||[],held=w.trip?.held,disc=(u,v,fill,n)=>{c.fillStyle=fill;c.strokeStyle=INK;c.lineWidth=4;c.beginPath();c.arc(u,v,11,0,Math.PI*2);c.stroke();c.fill();c.fillStyle=INK;c.font='900 15px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText(n,u,v+1);c.textAlign='left';c.textBaseline='alphabetic'}
    for(const o of seen())o.points.forEach((q,i)=>disc(X(q.x),Y(q.z),o.color,i+1))
    const pins=[]
    if(!w.game){
      for(const q of [w.destination,w.fares?.pin,w.run?.pin,w.errand?.pin,w.prangli?.pin])if(q)pins.push([q,GOLD])
      if(guides.target)pins.push([guides.target,GOLD,guides.target.name])
    }
    if(w.taxi?.phase&&w.taxi.pin)pins.push([w.taxi.pin,MINT])
    for(const [q,fill,name] of pins){const o=edge(X(q.x),Y(q.z),24);diamond(o.u,o.v,9,fill);if(name&&!o.out)text(name,o.u+22,o.v)}
    for(let i=list.length-1;i>=0;i--){
      const q=held?.i===i?held:list[i],many=list.length>1,o=i?{u:X(q.x),v:Y(q.z)}:edge(X(q.x),Y(q.z),28)
      diamond(o.u,o.v,i?10:11,GOLD,many?i+1:0,list[i]===w.trip.chosen)
    }
  }

  // ---- The window: the loop while it is open, and its buttons.
  let running=false,drawn=0
  function loop(){
    if(!atlas.open){running=false;return}
    requestAnimationFrame(loop)
    const now=performance.now()
    if(!G.covered&&now-said>260)G.covered=true // it lies over the whole screen by now: the city need not be drawn (main.js)
    if(dirty||now-drawn>LIVE){draw();drawn=now}
  }
  function open(){
    if(atlas.open)return atlas.close()
    $('panel').close();note='';goes=null;pushed=false;aim=document.body.classList.contains('padmenu');hover=null;laid=[];w.trip?.open();begin()
    more();atlas.showModal();said=performance.now();size();w.map.opening?.();big.focus({preventScroll:true})
    if(w.trip){w.trip.shows=s=>shows(s.kind)}
    const list=w.trip?.points||[];if(list.length&&!w.game)fit(list);else home()
    if(!running){running=true;requestAnimationFrame(loop)}
  }
  function home(){see(center(),opening(W,H))}
  atlas.addEventListener('close',()=>{G.covered=false;touches.clear();w.trip?.unhold();clearTimeout(ending);ending=setTimeout(forget,45000)})
  addEventListener('resize',()=>{if(atlas.open)size()})
  $('zoomIn').onclick=()=>scaleBy(1.5);$('zoomOut').onclick=()=>scaleBy(1/1.5);$('mapMe').onclick=()=>{home();aim=false}
  // The switches: which kinds are on the map. Kept in the browser.
  const layers=[],switchOf=(id,sign,name,on,turn,shown)=>layers.push({id,sign,name,on,shown,turn(){turn();laidAt=0;dirty=true}})
  for(const [id,name,sign] of groups)switchOf(id,sign,name,()=>!off.has(id),()=>{off.has(id)?off.delete(id):off.add(id);keep(store,writeOff(off))})
  switchOf('photo','▣','Aerofoto',()=>photo,()=>{photo=!photo;if(!photo)photos.clear();keep('mapPhoto',photo?'1':'0')})
  let switched=0;const more=()=>{for(;switched<switches.length;switched++){const o=switches[switched];switchOf(o.id,o.sign,o.name,o.on,o.turn)}}
  function order(){
    const cab=w.taxi,was=cab?.phase,why=cab?.order();if(why==null)return
    if(was){note='';return}
    if(why){note=why;return}
    atlas.close();toast('Takso tellitud · see on teel sinu juurde')
  }
  $('taxi').onclick=order

  // ---- Mouse, fingers, keys.
  const place=e=>{const r=big.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  big.onwheel=e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.002),...place(e))} // the wheel keeps the place under the pointer
  // The pad's ✕ on the map itself comes as a click no finger or mouse made.
  big.onclick=e=>{if(!e.isTrusted&&!e.detail)w.map.mark(false)}
  // The point of the way whose mark is under the pointer, or -1; a finger needs more room than a mouse.
  function pinAt(e){
    const [u,v]=place(e);let best=-1,close=e.pointerType==='touch'?30:20
    ;(w.trip?.points||[]).forEach((q,i)=>{const d=Math.hypot(X(q.x)-u,Y(q.z)-v);if(d<close){close=d;best=i}})
    return best
  }
  big.onpointerdown=e=>{
    aim=false;if(document.activeElement!==big)big.focus({preventScroll:true});w.trip?.shut?.()
    if(e.button===0){touches.set(e.pointerId,{x:e.clientX,y:e.clientY,pin:pinAt(e)});if(touches.size>1)w.trip?.unhold();big.setPointerCapture(e.pointerId)}
  }
  big.onpointermove=e=>{
    if(e.pointerType==='mouse'){hover=place(e);dirty=true}
    const t=touches.get(e.pointerId);if(!t)return
    const other=[...touches].find(([id])=>id!==e.pointerId)?.[1],a=e.clientX-t.x,b=e.clientY-t.y
    if(!other&&t.pin>=0){ // a point is dragged, not the map
      t.moved=(t.moved||0)+Math.abs(a)+Math.abs(b);t.x=e.clientX;t.y=e.clientY
      if(t.moved>6){w.trip.hold(t.pin,...at(...place(e)));dirty=true}
      return
    }
    if(other){ // two fingers: the place between them stays there
      const f=Math.hypot(e.clientX-other.x,e.clientY-other.y)/(Math.hypot(t.x-other.x,t.y-other.y)||1),r=big.getBoundingClientRect()
      pan(a/2,b/2);zoomAt(f,(e.clientX+other.x)/2-r.left,(e.clientY+other.y)/2-r.top);other.moved=99
    }else pan(a,b)
    t.x=e.clientX;t.y=e.clientY;t.moved=(t.moved||0)+Math.abs(a)+Math.abs(b)
  }
  // A tap without dragging picks the destination there, for the way and for a taxi.
  big.onpointerup=e=>{
    const t=touches.get(e.pointerId);dirty=true
    if(w.trip?.held){note='';return w.trip.release(zoom)}
    if(!t||touches.size>1||t.moved>6||!w.taxi)return
    note='';const q=at(...place(e))
    if(t.pin>=0&&w.trip.points.length>1)return w.trip.pick(w.trip.points[t.pin])
    // Ctrl (Cmd, Alt) puts one more point at the end; Shift is the debug teleport's.
    w.trip?w.trip.tap(...q,zoom,e.ctrlKey||e.metaKey||e.altKey):w.taxi.set(...q,center())
  }
  big.onlostpointercapture=e=>{touches.delete(e.pointerId);w.trip?.unhold()}
  big.oncontextmenu=e=>{if(e.ctrlKey)e.preventDefault()} // Ctrl + click on a Mac
  big.addEventListener('pointerleave',()=>{hover=null;dirty=true})
  // Map keys run before the game's window handler and stop there, so they never move the player.
  document.addEventListener('keydown',e=>{
    if(!atlas.open)return
    const step=W/8,zoomKey={'+':1.5,'=':1.5,'-':1/1.5,'_':1/1.5}[e.key]||{NumpadAdd:1.5,NumpadSubtract:1/1.5}[e.code]
    const arrow={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,step],ArrowDown:[0,-step]}[e.code]
    if(e.code==='KeyT'){e.preventDefault();e.stopPropagation();return order()}
    // B2418: J goes to the panel and back; in it and on the card the arrows go over what can be chosen, and Esc shuts the card first.
    if(e.code==='KeyJ'){e.preventDefault();e.stopPropagation();if(!e.repeat)w.map.side?.();return}
    if(e.code==='Escape'&&w.map.back?.()){e.preventDefault();e.stopPropagation();return}
    if(arrow&&w.map.step?.(e.code.slice(5).toLowerCase())){e.preventDefault();e.stopPropagation();return}
    const free=!(document.activeElement instanceof HTMLButtonElement)
    if(e.code==='KeyL'||free&&(e.code==='Enter'||e.code==='NumpadEnter')){
      e.preventDefault();e.stopPropagation();if(!e.repeat)w.map.mark(e.code==='KeyL')
      return
    }
    if(!zoomKey&&!arrow)return
    e.preventDefault();e.stopPropagation()
    aim=true;goes=null;if(zoomKey){const m=middle();zoomAt(zoomKey,m.u,m.v)}else pan(...arrow)
  })
  // The words of the window, with the HUD's tick.
  const set=(e,t)=>{if(e.textContent!==t)e.textContent=t}
  function panel(tile){
    if(!atlas.open)return
    w.trip?.panel()
    const pad=document.body.classList.contains('padmenu'),box=connected.xbox
    const keys=pad?help[w.map.free()?'map':$('tripCard').contains(document.activeElement)?'card':'list'].map(([b,t])=>mark(B[b],box)+' '+t).join(' · ')+(w.map.free()?' · '+mark(B.l2,box)+' ja '+mark(B.r2,box)+' suumivad':''):!aim?'':'Enter paneb punkti ristile · L lisab järgmise · nooled liigutavad · J avab nimekirja'
    set($('mapKeys'),keys);$('mapKeys').hidden=!keys
    const [label,can,line]=taxiText(w.taxi,w.trip?w.trip.goal:w.taxi?.pin,note)
    set($('taxi'),label);$('taxi').disabled=!can;$('taxi').classList.toggle('bad',!!w.taxi?.phase&&!w.taxi.riding);set($('taxiInfo'),line);$('ride').classList.toggle('idle',!w.taxi?.phase&&!(w.trip?w.trip.goal:w.taxi?.pin)&&!note)
    $('sources').textContent='© OpenStreetMap contributors · Maa- ja Ruumiamet '+new Date().getFullYear()+(W<1000?'':' · Tallinna linn HHHIS · '+(photo&&zoom>=.08?'aerofoto':zoom<COUNTRY?'riigiteed':tile?.osm?'värsked tänavad':'mängu tänavad')+' · '+(tile?.grid?'kõrgusmudel DTM':'tasane maa')+' · '+(tile?.lod?'majad LoD2':'majad OSM'))
  }
  testApi({bigMap:{get laid(){return laid},get under(){const m=middle(),t=signNear(signs(),m.u,m.v,4);return t?laid.find(q=>q.t.x===t.x&&q.t.z===t.z)?.t.full||'nimeta':''},get off(){return off},get pictures(){return pictures.size},get ready(){return !!worker&&!asked.endsWith('?')&&wanted(x,z,zoom*ratio,W*ratio,H*ratio).every(t=>pictures.has(t.key))}}})
  return {open,panel}
}
