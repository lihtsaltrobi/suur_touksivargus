// Debug tools for a local DEBUG=1 server (debug-gate.js loads this file only there). To look at viaducts,
// buildings, places and road edges and compare the 3D result with the map data it was built from:
// F8 panel and category stepping, F9 free camera, F4 source-data overlay, F10 inspect at the crosshair,
// F2 note with a screenshot. The URL keeps ?at= in step, so a reload after a code change lands in the same view.
import {T} from './art.js'
import {G,onKey,onFrame,onUi,runUi,p,w,net,town,scene,camera,renderer,seats,floor,roof} from './game.js'
import {inside,dropped} from './city.js'
import {pinned,cityEpoch} from './clock.js'
import {wind} from './grove.js'
import {active as cutting,stop as cut} from './cutscene.js'
import {exposed} from './exposure.js'
import {now} from './season.js'
import {deck,terrain} from './streets.js'
import {carriageway} from './roadway.js'
import {grip} from './road-surface.js'
import {plain} from './plain.js'
import {dismount} from './dismount.js'
import {toast} from './hud.js'
import {cityReady} from './loading-rules.js'
import {undrawn} from './loading.js'
import {rank,parseAt,formatAt,withAt,nudge,viewpoint,pick,lineDistance,orbit,weathers,clockMinutes,verdicts,within,frozenAt} from './debug-rules.js'

const cats={bridges:'Viaduktid',footbridges:'Kergliiklussillad',buildings:'Hooned',landmarks:'Suured hooned',grades:'Mõõdetud ristumised',places:'Paigad',fuel:'Tanklad',roads:'Maanteede ääred'}
const short={bridges:'viadukt',footbridges:'kergsild',buildings:'hoone',landmarks:'suur hoone',grades:'ristumine',places:'paik',fuel:'tankla',roads:'teeäär'}
const seasonNames={winter:'talv',spring:'kevad',summer:'suvi',autumn:'sügis'}
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem('debug-'+k);localStorage.setItem('debug-'+k,v)}catch{}}
let spots={},cat=cats[store('cat')]?store('cat'):'bridges',step=-1,landing=null,picked=null,fps=0,shown=null
const fly={on:false,x:0,y:0,z:0,yaw:0,pitch:.3,speed:20,held:null,keys:new Set()}
const ui=document.createElement('section')
ui.id='debug';ui.lang='et';ui.hidden=store('open')!=='1'
ui.innerHTML=`<style>
#debug{position:fixed;z-index:8;left:var(--pad);top:clamp(150px,19vh,170px);width:330px;max-height:calc(100vh - 240px);overflow:auto;background:#172233ee;border:1px solid #ffffff2a;border-radius:12px;padding:9px 10px;font:700 12px/1.35 DM,Arial;color:#fff;box-shadow:0 6px 20px #0005}
#debug h2{margin:0 0 5px;font:1000 13px DM,Arial;color:var(--gold);display:flex;justify-content:space-between}
#debug h2 small{color:#ffffff99;font-weight:700}
#debug .row{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:5px 0}
#debug select,#debug input,#debug textarea{flex:1;min-width:0;background:#0d1626;color:#fff;border:1px solid #ffffff38;border-radius:7px;padding:5px 7px;font:700 12px DM,Arial}
#debug button{background:#2b3a55;color:#fff;border:0;border-radius:7px;padding:5px 6px;font:800 11px DM,Arial;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#debug button:hover,#debug button[aria-pressed=true]{background:var(--gold);color:var(--ink)}
#debug .btns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:6px 0}
#debug button:disabled{opacity:.4;cursor:default;background:#2b3a55;color:#fff}
#debug kbd{font:800 10px DM,Arial;opacity:.75}
#debug ol{list-style:none;margin:4px 0;padding:0;max-height:132px;overflow:auto}
#debug li{padding:3px 6px;border-radius:6px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#debug li:hover,#debug li.on{background:#ffca2833;color:var(--gold)}
#debug pre{margin:4px 0;padding:6px;background:#0d1626;border-radius:7px;white-space:pre-wrap;font:600 11px/1.35 ui-monospace,monospace;max-height:220px;overflow:auto}
#debug .legend{display:flex;flex-wrap:wrap;gap:3px 9px;font-size:11px}
#debug .legend i{display:inline-block;width:12px;height:3px;margin-right:4px;vertical-align:middle}
#debug .dim{color:#ffffffa0;font-size:11px}
#debug .warn{color:#ff6b5b;font-weight:1000}
#debug .lock select,#debug .lock input{flex:1 1 60px}
#flyHint{position:fixed;z-index:8;left:50%;bottom:70px;transform:translateX(-50%);white-space:nowrap;background:#172233dd;color:#fff;border-radius:9px;padding:6px 11px;font:800 12px DM,Arial;pointer-events:none}
#mapHint{position:absolute;left:12px;bottom:10px;z-index:3;background:#172233dd;color:var(--gold);border-radius:7px;padding:4px 8px;font:800 12px DM,Arial;pointer-events:none}
</style>
<h2>Silur <small>F8 peida</small></h2>
<div id="dbgWhere"></div><div id="dbgCam" class="dim"></div>
<div class="row lock" title="Lukusta ilm, aastaaeg ja kell, et enne/pärast pildid klapiksid"><select id="dbgSeason"><option value="">aastaaeg: päris</option>${Object.entries(seasonNames).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
<select id="dbgWeather"><option value="">ilm: tsükkel</option><option value="clear">selge</option><option value="rain">vihm</option><option value="snow">lumi (talv)</option></select>
<input id="dbgClock" placeholder="kell HH:MM" size="5"></div>
<div class="row"><select id="dbgCat">${Object.entries(cats).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
<button id="dbgPrev" title="Eelmine (PgUp)">◀</button><span id="dbgStep" class="dim">–</span><button id="dbgNext" title="Järgmine (PgDn)">▶</button></div>
<div class="row"><input id="dbgFind" placeholder="Otsi nime järgi · Enter viib kohale" autocomplete="off"></div>
<ol id="dbgList"></ol>
<div class="btns"><button id="dbgFly"><kbd>F9</kbd> Lenda</button><button id="dbgLayer"><kbd>F4</kbd> Andmed</button><button id="dbgLook"><kbd>F10</kbd> Uuri</button>
<button id="dbgNote"><kbd>F2</kbd> Märkus</button><button id="dbgLink">Kopeeri link</button><button id="dbgHere" disabled title="Lendkaameraga: mängija kaamera sihtpunkti">Mängija siia</button></div>
<div class="row" id="dbgWrite" hidden><textarea id="dbgText" rows="2" placeholder="Mis on valesti?"></textarea><button id="dbgSave">Salvesta</button></div>
<pre id="dbgInfo" hidden></pre>
<div class="legend" id="dbgLegend" hidden></div>
<div class="dim">Märkused</div><ol id="dbgNotes"></ol>`
document.body.append(ui)
const $=id=>ui.querySelector('#'+id)
const hint=document.createElement('div');hint.id='flyHint';hint.hidden=true
hint.textContent='WASD lenda · E/Tühik üles · Q alla · Shift ×4 · ratas kiirus · lohista või klõpsa vaatamiseks · F9 välja'
document.body.append(hint)

// --- moving the player: out of the vehicle, onto free ground once the tile there is built -----------------
function blocked(x,z){
  const y=floor(x,z)
  return !!town.current(x,z)?.solids.some(b=>inside(b,x,z,.5)&&roof(b,x,z)>y+1&&!(b.base>y+2))
}
function teleport(x,z,a=p.a){
  if(w.game)return toast('Mine enne linna tagasi (X)')
  if(p.seat)seats.out();else if(p.ride)dismount()
  landing={x,z,a,until:performance.now()+9000,settled:0}
}
onFrame(102,()=>{
  if(!landing)return
  const {x,z,a}=landing,t=town.current(x,z)
  w.warp(x,z,a);p.y=floor(x,z)
  // Two frames after the tile is built, so its solids are in place before the free spot is chosen.
  if(t?.built&&!t.dirty)landing.settled++
  if(landing.settled>2||performance.now()>landing.until){
    const q=nudge(x,z,blocked);w.warp(q.x,q.z,a);p.y=floor(q.x,q.z);landing=null
    if(fly.on)fly.held={x:p.x,y:p.y,z:p.z,a:p.a}
  }
})

// --- the free camera ------------------------------------------------------------------------------------
// Tiles stream in around the camera while it flies; the player waits where it was.
const update=town.update
town.update=(x,z,...rest)=>fly.on?update(fly.x,fly.z,...rest):update(x,z,...rest)
const sun=(()=>{let s;scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)s??=o});return s})() // the sun, not a cascade after it (B1215)
const dome=scene.children.find(o=>o.isMesh&&o.material?.uniforms?.skyZenith)
function flyMode(on,view){
  fly.on=on;hint.hidden=!on;$('dbgFly').setAttribute('aria-pressed',on);$('dbgHere').disabled=!on
  fly.keys.clear();G.keys.clear()
  if(on){
    Object.assign(fly,view||{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw:camera.rotation.y,pitch:-camera.rotation.x})
    fly.held={x:p.x,y:p.y,z:p.z,a:p.a}
  }else fly.held=null
}
function playerHere(){
  const f=forward(),hit=ground(f)||{x:fly.x,z:fly.z}
  flyMode(false);teleport(hit.x,hit.z,fly.yaw)
}
const forward=()=>({x:-Math.sin(fly.yaw)*Math.cos(fly.pitch),y:-Math.sin(fly.pitch),z:-Math.cos(fly.yaw)*Math.cos(fly.pitch)})
// B1318: the camera is also set before the lamps (near-light 503, night 504, lamps 505) look where it is: their glows were
// turned and dimmed for the player's own camera, and a car's headlights lay as white blots over its bonnet in pictures.
const aim=()=>{camera.position.set(fly.x,fly.y,fly.z);camera.rotation.set(-fly.pitch,fly.yaw,0,'YXZ')}
onFrame(502,()=>{if(fly.on)aim()})
onFrame(505,dt=>{
  if(!fly.on)return
  const f=forward(),k=fly.keys,v=fly.speed*(k.has('ShiftLeft')||k.has('ShiftRight')?4:1)*dt
  const go=(k.has('KeyW')?1:0)-(k.has('KeyS')?1:0),side=(k.has('KeyD')?1:0)-(k.has('KeyA')?1:0),up=(k.has('KeyE')||k.has('Space')?1:0)-(k.has('KeyQ')?1:0)
  fly.x+=(f.x*go+Math.cos(fly.yaw)*side)*v;fly.y+=(f.y*go+up)*v;fly.z+=(f.z*go-Math.sin(fly.yaw)*side)*v
  aim()
  if(fly.held){Object.assign(p,fly.held);G.vy=0}
  G.fireHeld=G.aimHeld=false
  // The sky dome (view.js, 680 m round the player) too, or a far camera looks out of it at the bare clear colour.
  if(dome)dome.position.set(fly.x,fly.y,fly.z)
  // The sun's shadow box follows the camera, so the place looked at has its shadows.
  if(sun){const dx=fly.x-sun.target.position.x,dz=fly.z-sun.target.position.z;sun.position.x+=dx;sun.position.z+=dz;sun.target.position.x+=dx;sun.target.position.z+=dz;sun.target.updateMatrixWorld()}
})
let dragging=null
document.addEventListener('mousemove',e=>{
  if(!fly.on)return
  const lock=document.pointerLockElement===renderer.domElement
  if(!lock&&!dragging)return
  fly.yaw-=e.movementX*.003;fly.pitch=Math.max(-1.55,Math.min(1.55,fly.pitch+e.movementY*.003))
})
renderer.domElement.addEventListener('mousedown',e=>{if(fly.on){dragging=true;e.stopImmediatePropagation()}},true)
window.addEventListener('mouseup',()=>{dragging=null})
renderer.domElement.addEventListener('wheel',e=>{if(fly.on){e.stopImmediatePropagation();fly.speed=Math.max(2,Math.min(400,fly.speed*Math.exp(-e.deltaY*.002)))}},{capture:true,passive:true})
window.addEventListener('keyup',e=>fly.keys.delete(e.code))
window.addEventListener('blur',()=>fly.keys.clear())

// --- keys: the F keys work everywhere, even in the search box; while flying no other key reaches the game -----
const fkeys={F8:()=>show(ui.hidden),F9:()=>flyMode(!fly.on),F4:()=>layer(!overlay.on),F10:inspect,F2:()=>{show(true);writing()},
  PageDown:()=>go(step+1),PageUp:()=>go(step-1)}
window.addEventListener('keydown',e=>{
  const fn=fkeys[e.code]
  if(!fn||(e.code.startsWith('Page')&&ui.hidden))return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)fn()
},true)
onKey(4,e=>{if(!fly.on)return;fly.keys.add(e.code);return e.code!=='Escape'&&e.code!=='KeyM'})
function show(on){ui.hidden=!on;store('open',on?'1':'0');if(on)listSpots()}

// --- spots: the category lists from the server, stepping and search ---------------------------------
fetch('/debug/spots').then(r=>r.json()).then(d=>{spots=d;for(const k of Object.keys(spots))spots[k].kind=k;listSpots()}).catch(e=>console.warn('debug spots',e))
$('dbgCat').value=cat
$('dbgCat').onchange=e=>{cat=e.target.value;store('cat',cat);step=-1;$('dbgFind').value='';listSpots()}
$('dbgPrev').onclick=()=>go(step-1);$('dbgNext').onclick=()=>go(step+1)
function go(i){
  const rows=spots[cat]||[]
  if(!rows.length)return
  step=(i+rows.length)%rows.length;visit(rows[step]);listSpots()
}
function visit([label,x,z,a],kind=cat){
  shown={label,kind}
  const spot={x,z,a},y=terrainAt(x,z),side=kind==='bridges'||kind==='footbridges'||kind==='grades',tall=kind==='buildings'?parseFloat(label.split(' · ').at(-1)):0
  if(fly.on){Object.assign(fly,viewpoint(spot,y+tall*.4,side,tall));fly.held&&teleport(x,z,a)}
  else teleport(x,z,a)
  toast(cats[kind]+' · '+label)
}
// The tile may not be loaded yet: an approximate height until it is, which is good enough for a viewpoint.
const terrainAt=(x,z)=>town.current(x,z)?.height(x,z)??p.y
function listSpots(){
  const rows=spots[cat]||[],q=$('dbgFind').value.trim()
  $('dbgStep').textContent=rows.length?(step<0?'–':step+1)+'/'+rows.length:'laen…'
  // A search looks through every category; an empty one lists the chosen category around the current step.
  const found=q?Object.values(spots).flatMap(r=>rank(r,q,15).map(row=>[row,r.kind])).sort((a,b)=>rank([a[0],b[0]],q)[0]===a[0]?-1:1).slice(0,40)
    :rows.slice(Math.max(0,step-3),Math.max(0,step-3)+40).map(row=>[row,cat])
  const list=$('dbgList');list.replaceChildren()
  for(const [row,kind] of found){
    const li=document.createElement('li');li.textContent=(q?short[kind]+' · ':'')+row[0];li.title=row[0]
    if(!q&&rows[step]===row)li.className='on'
    li.onclick=()=>{if(kind===cat)step=rows.indexOf(row);visit(row,kind);listSpots()}
    list.append(li)
  }
  list.querySelector('.on')?.scrollIntoView({block:'nearest'})
}
$('dbgFind').oninput=listSpots
$('dbgFind').onkeydown=e=>{if(e.key==='Enter')$('dbgList').firstChild?.click();if(e.key==='Escape')e.target.blur()}

// --- the source-data overlay ----------------------------------------------------------------------------
const kinds={road:[0xffd84a,'tee telg'],edge:[0xff8a3d,'tee serv (laius)'],path:[0xc9d3e0,'jalgtee'],bridge:[0xff3df2,'sild (sild=jah)'],
  tunnel:[0x9b6bff,'läbipääs/tunnel'],tile:[0x3de0ff,'hoone (arhiiv)'],live:[0x3dffb0,'hoone (OSM otse)'],houses:[0x7fb0ff,'hoone (Maa-amet)'],
  old:[0xffffff,'vanalinn'],water:[0x3d8bff,'vesi'],rail:[0xc08040,'rööpad'],area:[0x6bd66b,'linnaosa piir'],pick:[0xff2020,'valitud'],
  // B1411: a road or path that is not asphalt is drawn in its surface's colour, centreline and edges alike.
  concrete:[0xe8e8e8,'betoon'],paving_stones:[0xff6fa8,'kivisillutis (plaadid)'],sett:[0xff2fd0,'munakivi (sett)'],
  compacted:[0x9cff3d,'kruus peen/tihendatud'],gravel:[0x2fffd0,'kruus'],dirt:[0xc87a2f,'pinnas/muld'],grass:[0x2f9a2f,'rohi']}
$('dbgLegend').innerHTML=Object.values(kinds).map(([c,t])=>`<span><i style="background:#${c.toString(16).padStart(6,'0')}"></i>${t}</span>`).join('')
const overlay={on:false,group:new T.Group(),tiles:new Map(),pick:null}
overlay.group.renderOrder=999;scene.add(overlay.group)
const material=new T.LineBasicMaterial({vertexColors:true,depthTest:false,depthWrite:false,transparent:true,opacity:.9,fog:false})
function layer(on){overlay.on=on;overlay.group.visible=on;$('dbgLayer').setAttribute('aria-pressed',on);$('dbgLegend').hidden=!on;if(on)drawTiles()}
// Flat [x,z,x,z…] lists (water, areas) to point lists.
const pairs=flat=>{const out=[];for(let i=0;i+1<flat.length;i+=2)out.push([flat[i],flat[i+1]]);return out}
function lines(build){
  const pos=[],col=[],c=new T.Color()
  build((line,kind,lift=.25,closed=false)=>{
    c.setHex(kinds[kind][0])
    const pts=closed?[...line,line[0]]:line
    for(let i=1;i<pts.length;i++)for(const q of [pts[i-1],pts[i]]){pos.push(q[0],(q[2]??terrainAt(q[0],q[1]))+lift,q[1]);col.push(c.r,c.g,c.b)}
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const m=new T.LineSegments(g,material);m.renderOrder=999;m.frustumCulled=false
  return m
}
// A line moved sideways by d metres (the mapped width's edge).
function offset(line,d){
  return line.map((q,i)=>{
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1
    return [q[0]+dz/l*d,q[1]-dx/l*d]
  })
}
function drawWay(add,wy){
  const kind=wy.bridge?'bridge':wy.passage?'tunnel':kinds[wy.surface]?wy.surface:wy.width<4?'path':'road'
  add(wy.line,kind)
  if(wy.width>=4||wy.bridge){add(offset(wy.line,wy.width/2),kind==='road'?'edge':kind);add(offset(wy.line,-wy.width/2),kind==='road'?'edge':kind)}
}
function drawTile(t){
  const src=t.sources,origin=new Map()
  for(const k of ['tile','live','houses'])for(const b of src[k]||[])origin.set(b,k)
  return lines(add=>{
    for(const wy of src.ways||t.ways)drawWay(add,wy)
    for(const b of t.blocks||[]){
      // The game stands a house on the ground at its first corner (city.js footprint), an old-town one on its own floor.
      const kind=b.old?'old':origin.get(b)||'tile',ground=b.old?b.old.ground:terrain(t,b.line[0][0],b.line[0][1])
      add(b.line,kind,.2);add(b.line.map(q=>[q[0],q[1],ground+b.h]),kind,0)
    }
    for(const r of [...t.ponds||[],...t.sea||[]])for(const ring of Array.isArray(r[0])?r:[r])add(pairs(ring),'water',.3,true)
    for(const r of t.rails||[])add(r,'rail',.3)
    for(const [,ring] of t.areas||[])add(pairs(ring),'area',.5,true)
  })
}
function drawTiles(){
  for(const [t,o] of overlay.tiles)if(!town.tiles.has(Math.round(t.x/300)+','+Math.round(t.z/300))||town.current(t.x,t.z)!==t){overlay.group.remove(o.mesh);o.mesh.geometry.dispose();overlay.tiles.delete(t)}
  for(const t of town.tiles.values()){
    if(!t.built||overlay.tiles.get(t)?.built===t.built)continue
    const old=overlay.tiles.get(t);if(old){overlay.group.remove(old.mesh);old.mesh.geometry.dispose()}
    try{const mesh=drawTile(t);overlay.group.add(mesh);overlay.tiles.set(t,{built:t.built,mesh})}catch(e){console.warn('debug overlay',e)}
  }
}

// --- the inspector: the feature at the crosshair, its source record and what the game made of it ----------
// The first ground or roof point along the camera's centre ray, up to 800 m.
function ground(f=null){
  const o=camera.position,d=f||new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion)
  for(let s=.5;s<800;s+=s<50?.5:2){
    const x=o.x+d.x*s,y=o.y+d.y*s,z=o.z+d.z*s,t=town.current(x,z)
    if(!t)continue
    if(y<=t.height(x,z)||t.solids.some(b=>b.line&&inside(b,x,z,0)&&y<=roof(b,x,z)&&!(b.base>y)))return {x,z,y}
  }
  return null
}
const origins=new Map()
async function originOf(i,j){
  const k=i+','+j
  if(!origins.has(k))origins.set(k,fetch('/debug/origin/'+i+'/'+j).then(r=>r.json()).catch(()=>'?'))
  return origins.get(k)
}
const len=line=>Math.round(line.reduce((s,q,i)=>i?s+Math.hypot(q[0]-line[i-1][0],q[1]-line[i-1][1]):0,0))
const m1=v=>v==null?'–':(Math.round(v*10)/10)+' m'
async function inspect(){
  show(true)
  const hit=ground()
  if(!hit){picked=null;return info('Sihis pole maad (sihi maapinda või hoonet).')}
  const t=town.current(hit.x,hit.z),i=Math.round(t.x/300),j=Math.round(t.z/300),src=t.sources
  const found=pick(src.ways||t.ways,t.blocks||[],hit.x,hit.z)
  if(!found){picked=null;return info('Siin ('+Math.round(hit.x)+', '+Math.round(hit.z)+') pole 25 m piires teed ega hoonet.')}
  const dataset=await originOf(i,j),item=found.item,out=[]
  if(found.kind==='way'){
    const k=(src.ways||[]).indexOf(item),near=t.ways.reduce((a,b)=>lineDistance(b.line,hit.x,hit.z)<lineDistance(a.line,hit.x,hit.z)?b:a,t.ways[0])
    picked={id:'tile '+i+','+j+' way#'+k,kind:'way',line:item.line,width:item.width,bridge:item.bridge}
    out.push('ALLIKAS · '+dataset+' · /tile/'+i+'/'+j+' way #'+k,
      `nimi: ${item.name||'–'}\nlaius: ${m1(item.width)}${item.lanes?' · rajad '+item.lanes:''}${item.oneway?' · ühesuunaline':''}\nsild: ${item.bridge?'jah':'ei'} · läbipääs/tunnel: ${item.passage?'jah':'ei'}\nkate: ${item.surface||'asphalt'}\npunkte ${item.line.length} · pikkus ${len(item.line)} m`,
      'MÄNG TEGI · kaugus sihtpunktist '+m1(found.d),
      `laius kasutusel: ${m1(near?.width)} · sõidutee: ${near&&carriageway(near)?'jah':'ei'}\nkate mängus: ${near?.surface||'asphalt'} · haare ${Math.round(grip(near?.surface)*100)}%\nsilutud punkte: ${near?.line.length??'–'}\nmaapind: ${m1(terrain(t,hit.x,hit.z))} · sillatekk: ${m1(deck(t,hit.x,hit.z))}`,
      'OSM-i id-d ja enamikku silte arhiiv ei hoia: ainult joon, laius (widths.json.gz järgi laiendatud), nimi, rajad, suund, silla ja läbipääsu lipp ning kattest (surface, tracktype, smoothness) tehtud klass.')
  }else{
    const from=item.old?'vanalinn (oldtown.json.gz)':['tile','live','houses'].find(k=>src[k]?.includes(item))
    const where={tile:dataset,live:'OSM Overpass otse (/streets)',houses:'Maa-ameti hooned (/houses)'}[from]||from
    const k=item.old?(src.old||[]).indexOf(item.old):(src[from]||[]).indexOf(item),g=item.old?item.old.ground:terrain(t,item.line[0][0],item.line[0][1])
    const solid=t.solids.find(b=>b.line&&inside(b,hit.x,hit.z,0))
    picked={id:'tile '+i+','+j+' '+(item.old?'old':from)+'#'+k,kind:'block',line:item.line,h:item.h}
    out.push('ALLIKAS · '+where+' · tile '+i+','+j+' #'+k,
      `kõrgus allikas: ${m1(item.h)} (≈ ${Math.round(item.h/3.2)} korrust)${item.base?' · alus '+m1(item.base):''}\nnurki ${item.line.length}${item.holes?.length?' · siseõue '+item.holes.length:''}`,
      'MÄNG TEGI',
      `maapind (esimene nurk): ${m1(g)}\nkatus mängus: ${solid?m1(roof(solid,hit.x,hit.z))+' (absoluutne)':'– (hoonet ei ehitatud)'}`)
    // B1416: why it was not built, and which source won where several overlap.
    const why=item.old?'':dropped(t,item,t.ways.filter(wy=>wy.passage===false))
    if(why)out.push('VÄLJA JÄETUD · '+why)
  }
  const names={tile:dataset+' (OSM)',live:'OSM Overpass otse',houses:'LoD2 Maa-amet'}
  const all=verdicts(src,t.blocks||[],hit.x,hit.z)
  if(all.length)out.push('ALLIKAD SIIN',all.map(v=>`${names[v.from]} #${v.k} · ${m1(v.b.h)} · `+
    (v.state==='used'?((why=>why?'võitis, aga ei ehitatud: '+why:'ehitatud ✓')(dropped(t,v.b,t.ways.filter(wy=>wy.passage===false)))):v.state==='covered'?'kaetud: '+names[v.by]+' võitis':'välja (varjualune või vanalinn)')).join('\n'))
  for(const e of t.marks||[])if(within(e.outline,hit.x,hit.z))out.push('SUUR HOONE · landmarks.json · '+e.name+' · '+e.id+(e.ehr?' · ehr:'+e.ehr:'')+' · '+m1(e.h)+' (joonistab landmark.js, kaardiplokid jäävad välja)')
  info(out.join('\n'));drawPick()
}
function info(text){$('dbgInfo').hidden=false;$('dbgInfo').textContent=text}
function drawPick(){
  if(overlay.pick){overlay.group.remove(overlay.pick);overlay.pick.geometry.dispose();overlay.pick=null}
  if(!picked)return
  overlay.pick=lines(add=>{
    if(picked.kind==='way'){add(picked.line,'pick',.6);add(offset(picked.line,picked.width/2),'pick',.6);add(offset(picked.line,-picked.width/2),'pick',.6)}
    else{add(picked.line,'pick',.5);add(picked.line,'pick',picked.h)}
  })
  overlay.group.add(overlay.pick);overlay.group.visible=true
}

// --- locks: season, weather and clock stay put across reloads, so before/after pictures match (B1416) ----------
// The season is read once at load (season.js), so changing it reloads; the weather and the clock apply at once.
const lock={minutes:clockMinutes(store('clock'))}
pinned.seconds=weathers[store('weather')]??null
onFrame(311,()=>{if(lock.minutes!=null)G.minutes=lock.minutes})
const forced=(()=>{try{return localStorage.getItem('season')||''}catch{return ''}})()
$('dbgSeason').value=seasonNames[forced]?forced:'';$('dbgWeather').value=store('weather')||'';$('dbgClock').value=store('clock')||''
function setSeason(v){try{v?localStorage.setItem('season',v):localStorage.removeItem('season')}catch{};location.reload()}
$('dbgSeason').onchange=e=>{const v=e.target.value;if(v!=='winter'&&store('weather')==='snow')store('weather','rain');setSeason(v)}
$('dbgWeather').onchange=e=>{
  const v=e.target.value;store('weather',v);pinned.seconds=weathers[v]??null
  // Snow is winter's rain: the weather cycle snows only in winter.
  if(v==='snow'&&now.season!=='winter')setSeason('winter')
}
$('dbgClock').onchange=e=>{const v=e.target.value.trim();lock.minutes=clockMinutes(v);store('clock',lock.minutes==null?'':v);if(v&&lock.minutes==null)toast('Kell kujul HH:MM')}
$('dbgClock').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}

// --- the camera from a target, and waiting until the view is built (dev/cli.mjs view --look) -------------
// dist metres from (x,z) on the ground, along a compass heading, pitched down; tiles load around the camera.
function lookAt(x,z,dist=60,heading=0,pitch=30){
  flyMode(true,orbit({x,y:terrainAt(x,z),z},dist,heading,pitch))
}
// Every tile around the player or the free camera built from all its data and not waiting for a rebuild: the
// loading screen's rule (loading-rules.js, B1493), and the debug landing done.
const ready=()=>!landing&&!undrawn()&&cityReady(town.tiles.values())

// --- links: ?at= follows the view, so a reload lands in the same place and camera ------------------------
const here=()=>formatAt(fly.held||p,fly.on?fly:null)
let lastAt=''
onUi(996,()=>{
  if(overlay.on)drawTiles()
  if(!landing&&!w.game){const at=here();if(at!==lastAt){lastAt=at;history.replaceState(history.state,'',withAt(location.href,at))}}
  if(ui.hidden)return
  const deg=Math.round(((-(fly.held||p).a*180/Math.PI)%360+360)%360)
  $('dbgWhere').textContent=`x ${Math.round(p.x*10)/10} · z ${Math.round(p.z*10)/10} · y ${Math.round(p.y*10)/10} · ${deg}° · ${p.room}${w.game?'':' · '+town.street(p.x,p.z)} · ${fps} fps`+
    (fly.on?` · kaamera ${Math.round(fly.x)}, ${Math.round(fly.y)}, ${Math.round(fly.z)} · ${Math.round(fly.speed)} m/s`:'')
  // B1416: how high the camera is over the ground under it; below it the picture shows the underside of the world.
  const c=camera.position,t=town.current(c.x,c.z),above=t?.built?c.y-t.height(c.x,c.z):null
  $('dbgCam').innerHTML=above==null?'kaamera maast: – (ruut laadimata)':`kaamera maast ${Math.round(above*10)/10} m`+(above<0?' · <span class="warn">⚠ kaamera on maa all</span>':'')+
    ` · ${String(Math.floor(G.minutes/60)).padStart(2,'0')}:${String(Math.floor(G.minutes%60)).padStart(2,'0')} · ${w.weather||''}${lock.minutes!=null||pinned.seconds!=null?' · lukus':''}`
})
let ticks=0;onFrame(991,()=>{ticks++});setInterval(()=>{fps=ticks;ticks=0},1000)
$('dbgLink').onclick=async()=>{
  const link=withAt(location.href,here())
  try{await navigator.clipboard.writeText(link);toast('Link kopeeritud')}catch{prompt('Link',link)}
}
function arrive(at){
  if(!at)return
  teleport(at.x,at.z,at.a)
  if(at.cam)flyMode(true,at.cam)
}
arrive(parseAt(location.search))

// --- notes: text, category, link, inspected source and a screenshot, saved by the server in .debug/ -------
function writing(){$('dbgWrite').hidden=false;$('dbgText').focus()}
$('dbgNote').onclick=writing
$('dbgText').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();save()}}
$('dbgSave').onclick=save
async function save(){
  const text=$('dbgText').value.trim()
  if(!text)return
  plain(renderer,scene,camera) // the drawing buffer is only readable in the task that drew it (B1707: smoothed, plain.js)
  const shot=renderer.domElement.toDataURL('image/png')
  const body={text,category:shown?.kind?short[shown.kind]:short[cat],at:withAt(location.href,here()),source:picked?.id||null,spot:shown?.label||null,shot}
  try{
    const r=await fetch('/debug/note',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!r.ok)throw Error(r.status)
    $('dbgText').value='';$('dbgWrite').hidden=true;toast('Märkus #'+(await r.json()).n+' salvestatud');listNotes()
  }catch(e){toast('Märkust ei saanud salvestada: '+e.message)}
}
async function listNotes(){
  const rows=await fetch('/debug/notes').then(r=>r.json()).catch(()=>[])
  const list=$('dbgNotes');list.replaceChildren()
  for(const n of rows.slice(-12).reverse()){
    const li=document.createElement('li');li.textContent='#'+n.n+' '+n.category+' · '+n.text;li.title=n.text+'\n'+n.at
    li.onclick=()=>arrive(parseAt(new URL(n.at).search));list.append(li)
  }
}
listNotes()

// --- the big map: Shift+click puts the player there ----------------------------------------------------
const big=document.getElementById('big')
if(big){
  const tip=document.createElement('div');tip.id='mapHint';tip.textContent='Silur: Shift+klõps viib sinna'
  big.parentElement.append(tip)
  // Pinned under the players box at the map's top right, clear of the legend and the search row.
  onUi(997,()=>{if(big.offsetParent&&tip.offsetParent===big.offsetParent){tip.style.left='auto';tip.style.bottom='auto'
    tip.style.top=(big.offsetTop+108)+'px';tip.style.right=(big.offsetParent.clientWidth-big.offsetLeft-big.offsetWidth+70)+'px'}})
  window.addEventListener('pointerup',e=>{
    if(!e.shiftKey||e.target!==big||!w.map)return
    e.stopPropagation()
    const r=big.getBoundingClientRect(),at=w.map.at()
    const x=at.x+((e.clientX-r.left)*big.width/r.width-big.width/2)/at.zoom,z=at.z+((e.clientY-r.top)*big.height/r.height-big.height/2)/at.zoom
    document.getElementById('atlas')?.close();if(fly.on)flyMode(false);teleport(x,z)
  },true)
}

// --- freeze: one still, repeatable frame for before/after pictures (dev/shots.mjs, docs/screenshots.md) ----------
// Only here, so only on a DEBUG=1 server and only through window.debug. The server clock stops at one fixed moment
// (frozenAt): traffic, walkers, buses, trams, trains, lights, clouds, the sea and the wind's gusts are all functions
// of it. Each frame's step shrinks to almost nothing (G.slow, after slowmo.js sets it), so what moves by the frame
// (animals, effects) stands too, and the HUD tick runs on real time instead. Cars of a tile built while frozen stand
// where their route has them at once instead of waiting out of sight first (car.entering), and no story scene
// (cutscene.js) takes the camera. Tiles build at the loading screen's pace and nothing is drawn until they are.
const freezer={on:false,ms:0,nextUi:0,run:null}
// While a run is on (freeze({run}) below) the clock goes on from the frozen moment at `pace` times real time.
const frozenNow=()=>{const r=freezer.run;if(!r)return freezer.ms;const t=Math.min(performance.now(),r.until)-r.start;return freezer.ms+t*r.pace}
const realNow=net.now,realClock=net.clock
net.now=()=>freezer.on?frozenNow():realNow()
net.held=()=>freezer.on // view-clock.js then takes the clock as it stands
net.clock=()=>freezer.on?frozenNow():realClock() // the buses' and trams' clock (busride.js)
w.now=net.now
// freeze({clock:'HH:MM',weather}) stops the world at that city time; freeze(false) lets it go. freeze({run:s}) lets the
// frozen world play on for s game seconds (at `pace`× real time, default 4) and stops it again where it got to, for what
// only builds up over time, like a queue at a red light; such a picture is close between runs, not identical.
function freeze(o){
  if(o===false||o?.on===false){freezer.on=false;freezer.run=null;town.rush(false);return {on:false}}
  if(o?.run>0&&freezer.on){
    const pace=o.pace||4,start=performance.now()
    if(freezer.run)freezer.ms=frozenNow()
    freezer.run={start,until:start+o.run*1000/pace,pace}
    return {on:true,running:true,ms:freezer.ms}
  }
  const minutes=clockMinutes(o?.clock)??lock.minutes??720
  freezer.ms=frozenAt(minutes,net.epoch??cityEpoch);freezer.on=true;freezer.run=null
  lock.minutes=minutes
  if(o?.weather!==undefined||pinned.seconds==null)pinned.seconds=weathers[o?.weather||'clear']??weathers.clear
  return {on:true,ms:freezer.ms,minutes,weather:pinned.seconds}
}
const running=()=>!!freezer.run&&performance.now()<freezer.run.until
onFrame(4,()=>{if(freezer.on)G.slow=running()?freezer.run.pace:1e-6}) // after slowmo.js (3); main.js uses it for the next frame's step
onFrame(99,()=>{if(freezer.on&&cutting())cut('debug') // a story scene would take the camera (story.js)
  if(!freezer.on)return
  for(const t of town.tiles.values())for(const car of t.cars)car.entering=false
  town.rush(true)}) // tiles build 40 ms a frame, as behind the loading screen
// Nothing is drawn until the tiles round the camera are built, like behind the loading screen (loading.js): faster.
onFrame(102,()=>{if(freezer.on&&!ready())G.stop=Math.max(G.stop||0,performance.now()+1)})
onFrame(313,()=>{if(freezer.on&&G.wind!=null)wind.power.value=G.wind}) // the gusts' strength without the easing
// The eye (exposure.js) is used to the view at once: with the step near nothing it kept to the first, half-drawn dark
// frame it metered, and pictures by day came out up to 35 % too bright.
onFrame(520,()=>{if(freezer.on&&!running()&&exposed.luma>0)exposed.eye=exposed.luma})
onFrame(996,()=>{const now=performance.now();if(freezer.on&&now>=freezer.nextUi){freezer.nextUi=now+90;runUi()}})
window.debug={lookAt,ready,lock,freeze,get frozen(){return freezer.on},get running(){return running()},teleport,fly,flyMode,go,visit,inspect,layer,overlay,get landing(){return landing},get spots(){return spots},get picked(){return picked},here,playerHere,save,listSpots}
$('dbgFly').onclick=()=>flyMode(!fly.on);$('dbgLayer').onclick=()=>layer(!overlay.on);$('dbgLook').onclick=inspect;$('dbgHere').onclick=playerHere
listSpots();if(!ui.hidden)show(true)
console.info('Silur laetud: F8 paneel, F9 lendkaamera, F4 lähteandmed, F10 uuri, F2 märkus, PgUp/PgDn samm')
