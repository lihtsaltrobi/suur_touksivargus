import './quick-hypot.js'
import {headingTo} from './facing.js'
import {actionHint,briefHint} from './actions.js'
import {T,box,group} from './art.js'
import {webgl} from './webgl.js'
import {loadPlugins} from './plugins.js'
import {roommates} from './roommates.js'
import {city,inside,distance as lineDistance,solid,local} from './city.js'
import {hold} from './freeze.js'
import {enclosed} from './physics.js'
import {arm,roundsOf} from './weapons.js'
import {wallet,bindNet,purse} from './purse.js'
import {bindNet as bindProgress} from './progress.js'
import {bindNet as bindGear} from './gear.js'
import {acting} from './acts.js'
import {join,blank,untouched} from './join.js'
import {connect} from './net.js'
import {entrances,makeDoors} from './places.js'
import {areaBanner} from './areas.js'
import {ahead as signsAhead} from './area-signs.js'
import {airlift} from './airlift.js'
import {pops} from './pop.js'
import {mayor} from './mayors.js'
import {salonReactions} from './reactions.js'
import {scars} from './cracks.js'
import {phone} from './phone.js'
import {paintWalls} from './graffiti.js'
import {hud,toast,announce} from './hud.js'
import {courier} from './jobs.js'
import {wrecks} from './wreck.js'
import {cityMinutes} from './clock.js'
import {seated,reseat} from './busride.js'
import {onBoard,reboard} from './yacht-play.js' // B2187
import {keep as diving,reboard as submerge,berth,rejoin} from './sub.js' // B2092, B2212
import * as sound from './sound.js'
import {honk} from './animal-fear.js'
import {skidMarks} from './skids.js'
import {taxis} from './taxi.js'
import {fares as taxiJob} from './fares.js'
import {passengers} from './seats.js'
import {pilotOf} from './own-craft-state.js' // B2344
import {isTrial} from './own-id-rules.js'
import {talker} from './talk.js'
import {load,restore,watch,kept,arrive,place} from './resume.js'
import {keepLook} from './season-wear.js'
import {started} from './start-map.js'
import {slopes} from './slopes.js'
import {witnesses} from './witness.js'
import {noticed,report} from './known.js' // B2122
import {tell} from './wanted.js' // B1628: a witness's call reaches the server's level too
import {covers} from './cover.js'
import './features.js'
import {promptEvery,promptParts} from './lod-rules.js'
import {G,witness,cover,onFrame,onUi,afterUi,runFrame,runSome,runUi,runDrawn,runPrompt,asking,mapDue,mapCost,testObject,runEvent,distance,floor,down,share,runSetup,copter,acts,talk} from './game.js'
import {lights} from './view.js'
import {headlamp} from './lamps.js'
import {tone,rolloff} from './light-rules.js'
import {patch} from './tone-rules.js'
import {toneMapping} from './tone.js'
import {draw} from './bloom.js' // B1309: the city straight to the screen, or with the bloom
import {armed,gun,shoot,makeArms} from './weapons-play.js'
import {exit,eat} from './rooms.js'
import {live} from './live-room.js' // B2074
import {receiveContact} from './movement.js'
import {dismount} from './rides.js'
import {seatJump} from './rollaway.js' // B1809
import {damage} from './wounds.js'
import {pixels,lost,zoom} from './quality.js'
import {shown as finePixels} from './taa.js' // B2447
import {show,plan,counts,warming} from './unseen.js'
import {halving,picture,thought,present} from './between.js' // B1982
import {cardFree,handed} from './card-lag.js' // B1982
import {cut,forget} from './slices.js'
import {piece,usual,fits} from './slices-rules.js'
import {begin} from './picture-share.js'
import {tick as bitByBit} from './bit-by-bit.js'
import {feelOf} from './town-lore-rules.js' // B941
import {viewNow} from './view-clock.js' // B1635
import {webgpu,choice as gpuChoice} from './renderer.js' // B1673
import {shaderChecks,canvasOptions,canvasAAKey,isWebGPU} from './renderer-rules.js' // B1686, B1707
import {queue} from './program-queue.js'
import {strong} from './quality-rules.js'
import {sentBy} from './sign-atlas.js' // B1732
import {refill} from './paper.js' // B1982
import {pad,glyph} from './rumble.js' // B1982
import {wanted as coreWanted,load as loadCore} from './tuum.js' // B2295

// B1673: WebGPU first when it is chosen (renderer-rules.js; auto only once it is ready), else or failing that WebGL as
// before. A WebGPU attempt that failed after taking the canvas leaves a fresh canvas in its place.
const gpuTry=await webgpu(document.querySelector('#game'),{antialias:true,powerPreference:'high-performance'})
const canvas=gpuTry.canvas
// B1383: when the browser takes the 3D graphics away (its GPU memory ran out or the GPU process crashed),
// the view stayed white under the HUD for good. Say so, ask for the graphics back, and reload the game
// if they do not come back. A browser that refuses 3D at all gets the same note instead of a blank page.
function gpuNote(text){
  let n=document.querySelector('#gpuLost')
  if(!n){n=document.createElement('div');n.id='gpuLost';n.setAttribute('role','alert');n.style.cssText='position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:16px;background:#142039e6;color:#fff;font:700 18px/1.4 DM,Arial,sans-serif;text-align:center';document.body.append(n)}
  n.textContent=text;n.hidden=!text
}
// B1582: a reload right after a loss made Chrome block 3D for the page after a few crashes. Now the game waits for
// the graphics to come back and goes on with fewer pixels (quality.js lost()); only if they stay away 20 s is the game
// loaded again, and at most once in two minutes, so a card that keeps failing does not end up in a crash loop.
let gpuTimer=0
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  lost(canvas.width*canvas.height/zoom.by**2);size()
  refill() // B1982: the pictures that went to the graphics card go there once more
  gpuNote('Brauser võttis mängult graafika ära (tõenäoliselt sai graafikamälu otsa). Ootan, kuni see tagasi tuleb…')
  clearTimeout(gpuTimer);gpuTimer=setTimeout(()=>{
    let last=0;try{last=+sessionStorage.getItem('gpuReload')||0;sessionStorage.setItem('gpuReload',Date.now())}catch{}
    if(Date.now()-last>120000)location.reload()
    else gpuNote('Brauser ei anna graafikat tagasi. Sulge teised mänguga vahelehed või taaskäivita brauser ja proovi uuesti.')
  },20000)
})
canvas.addEventListener('webglcontextrestored',()=>{
  clearTimeout(gpuTimer);gpuNote('')
  // After three.js has set its state up again (its own listener comes later).
  setTimeout(()=>{size();toast('Graafika on tagasi, pilt on nüüd veidi pehmem.')})
})
let renderer=gpuTry.renderer
// B1582: a computer with two graphics cards uses the stronger one, which has its own memory.
// B1707: no multisampling nor depth on the canvas itself; the picture comes to it already smoothed (renderer-rules.js).
if(!renderer)try{renderer=new (await webgl()).WebGLRenderer({canvas,...canvasOptions((()=>{try{return localStorage.getItem(canvasAAKey)}catch{return null}})()),powerPreference:'high-performance'})}
catch(e){gpuNote('Brauser ei luba praegu 3D-graafikat. Sulge teised mänguga vahelehed või taaskäivita brauser ja proovi uuesti.');throw e}
if(!isWebGPU(renderer)&&strong(location.search,navigator.userAgent))queue(renderer.getContext()) // B1982: an Xbox: only so many at the driver at once
share({canvas,renderer});sentBy(renderer) // tone.js toneMapping() below asks which renderer it is
// B1686: no synchronous shader log reads for players (renderer-rules.js shaderChecks); debug-gate.js turns them on.
if(renderer.debug)renderer.debug.checkShaderErrors=shaderChecks(location.search,(()=>{try{return localStorage.getItem('shaderChecks')}catch{return null}})())
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
// B1573: tone mapped, so the bright end rolls off instead of burning out (light-rules.js).
T.everywhere(({ShaderChunk:C})=>{C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',rolloff)})
// B1303, B1304: or AgX or ACES with a little colour given back, or none, as chosen in the settings (tone.js).
T.everywhere(({ShaderChunk:C})=>{C.tonemapping_pars_fragment=patch(C.tonemapping_pars_fragment).chunk})
renderer.toneMapping=toneMapping();renderer.toneMappingExposure=tone.exposure // view.js sets the exposure each frame
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.05,1100)
scene.background=new T.Color(0x86d6ff);scene.fog=new T.Fog(0xcce6eb,58,365)
share({canvas,renderer,scene,camera})
const sun=lights();headlamp()
function size(){
  renderer.setPixelRatio(finePixels(pixels())) // B1385: fewer on a slow graphics card, B1582: and within the pixel budget
  renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
window.onresize=size;size()
await document.fonts.load('900 18px DM')
const plugins=await loadPlugins()
const spawn={...local(10.65,6.1),a:-Math.PI/4-.18,y:.1}
const stats=wallet(arm({health:100,ammo:90})) // B1496: stats.money is a view of the server-held purse (purse.js)
const p={...spawn,room:'city',look:0,name:'',ride:'',carry:false,moving:false,get health(){return stats.health}}
share({plugins,spawn,stats,p})
// B1703: the scene and the city root stay put, so the walk recomposes only what moves inside them (freeze.js). A
// minigame that shifts the city round its own floor calls outside.updateMatrix().
const outside=hold(group(hold(scene))),town=city(outside,plugins,warming)
const wreck=wrecks(outside,sound.thud,sound.boom)
share({outside,town,wreck})
const saved=load()
const skipped=await join({p,scene,town,renderer,camera,sun,skip:!!saved})
const net=connect(p,runEvent,receiveContact,toast)
bindNet(net,{notice:toast,name:()=>p.name})
bindProgress(net,{name:()=>p.name}) // B1622: missions, collections and records per identity on the server
bindGear(net,{stats,purse,notice:toast,resumed:()=>skipped}) // B1623: weapons, rounds and the vest per identity; a resumed tab keeps its own
const bubbles=pops(outside)
const drawTags=paintWalls(outside,net)
const damageMarks=scars(outside),comments=salonReactions(),skids=skidMarks(outside)
share({net,bubbles,drawTags,damageMarks,comments,skids})
const {keys,actors,parked,blocks,reactions}=G
const inRoom=roommates() // B1982
const w={outside,p,stats,ground:({x,z})=>floor(x,z),boostUntil:0,fists:true,net,toast,keys,scene,root:outside,game:null,wanted:0,crime:'',back:null,solids:[],distance,
  get others(){return inRoom(net.players,net.id,p.room,this.game)},
  get members(){return [net.id,...this.others.map(q=>q.id)].sort((a,b)=>a-b)},
  get state(){return net.state},
  change:(...args)=>net.change(...args),emit:e=>net.emit(e),now:net.now,
  prompt(key,label,fn,brief=false){G.action={key,label,fn,brief}},
  wall(x,z,width,depth,h,c){if(c!==null)box(this.root,c,x,h/2,z,width,h,depth);this.solids.push(solid(x,z,width,depth,h))},
  get gunIndex(){return armed()}, // B2289: which weapon it is, for screen-state.js
  get rounds(){return copter.flying?stats.bombs:G.rifle&&!this.game?'∞':roundsOf(stats,armed())}, // B1511: the tower rifle's own rounds
  get weapon(){return copter.flying?'Droon · pommid':w.game?.manifest.peaceful?'':w.fists&&!w.game?(pad.on?'Rusikad · '+glyph('Weapon')+' relv':'0 · Rusikad · 1–4 relv'):(armed()+1)+' · '+gun().name+(w.game||!stats.grenades?'':' · Q granaat '+stats.grenades)+(w.game||!stats.drone?'':' · 6 droon')},
  warp(x,z,a=0){Object.assign(p,{x,z,a,y:0});G.vy=G.kick=0;G.pitch=.126},
  name:id=>net.players.find(q=>q.id===id)?.name||'P'+id,
  damage,shoot,events:new EventTarget()}
share({w})
const cab=w.taxi=taxis({p,stats,town,floor,root:outside,toast,
  ready:()=>w.game?'Takso sõidab ainult linnas':p.ride||p.seat?'Tule enne sõidukist välja':p.carry?'Pane enne kast käest':down()||G.rescue?'Praegu ei saa':''})
share({cab})
const ui=hud(w,town,plugins)
const help=airlift(w)
const jobs=courier(w)
share({ui,help,jobs})
// A stolen Takso can take fares (fares.js). p.cab draws it as a taxi for everyone: B1616 a ride-hailing car or the green
// Takso by its paint (bolt-rules.js).
const fares=w.fares=taxiJob({p,stats,town,root:outside,toast,street:town.street,
  driving:()=>!w.game&&p.ride==='Car'&&!!p.cab&&!cab.riding&&!p.seat,rides:()=>G.rides})
share({fares})
const phoneApp=phone(w)
const seats=passengers({p,net,actors,toast,name:w.name,others:()=>w.others,players:()=>net.players,
  blocked:(x,z,y)=>G.walls.some(b=>inside(b,x,z)&&b.h>y+.3),reset:()=>{G.vehicleLook=G.vy=G.kick=0},
  rolled:id=>G.rolled.get(id)?.o,jump:(v,s)=>seatJump(v,s), // B1809
  alight:(...a)=>G.alight?.(...a),may:(...a)=>G.mayAlight?.(...a)||'',free:q=>!isTrial((q.heli||q.boat)&&pilotOf(net.state,q.id,q.heli?'heli':'boat')?.id)}) // B2079; B2344, B2345: a test flight or ride is for one
share({phoneApp,seats})
// Ski slopes (slopes.js): the hut and lifts, and gliding on skis or a snowboard.
const slope=slopes({p,w,net,toast,floor,solids:()=>G.walls,inside,on:(kind,detail)=>G.onSki?.(kind,detail)})
share({slope})
// Session resume (resume.js): a reload of this tab continues from the saved spot and stats.
const tilt={get:()=>G.pitch,set:v=>{G.pitch=v}},weapon={get:()=>G.selected,set:v=>{G.selected=v}}
if(skipped){restore(saved,{p,stats,w,net,spawn,pitch:tilt,weapon,toast});if(saved.bus&&!saved.spawn)reseat(saved.bus);if(saved.deck&&!saved.spawn&&!saved.bus)reboard(saved.deck);if(saved.dive&&!saved.spawn&&!saved.bus)submerge(saved.dive);else if(saved.berth&&!saved.spawn&&!saved.bus)rejoin(saved.berth)}
else if(started)net.spread=false // B1482: a start chosen on the welcome screen (start-map.js) is not shifted
else place() // B1725: the office spawn too stands still until its ground is in
watch({p,stats,w,pitch:tilt,weapon,exit,dismount:()=>berth()?0:p.seat?seats.out():dismount(),bus:seated,deck:onBoard,dive:diving,berth}) // B2212: out of a submarine under water nobody steps
// B1620: the spot and look the server kept for this identity (resume.js kept), offered once per page with the who
// reply. Taken only by a page that joined at the office spawn and is still there; a reconnect later changes nothing.
let offered=skipped||started
net.onResume=r=>{
  if(offered)return
  offered=true
  const k=kept(r)
  if(net.moved&&untouched&&r?.name)try{localStorage.setItem('name',p.name=r.name)}catch{} // B2008
  if(k?.look&&(blank||net.moved&&untouched)){
    p.look=k.look.look;p.profile={...k.look.profile};keepLook(p.profile)
    try{localStorage.setItem('look',String(p.look))}catch{}
  }
  if(!k?.spot||w.game||p.ride||p.seat||p.room!=='city'||Math.hypot(p.x-spawn.x,p.z-spawn.z)>8)return
  arrive(k.spot,p);net.spread=false
  toast('Jätkad sealt, kus pooleli jäi')
}
// B878: no player can hurt another who has just joined or woken up, or who is
// still waiting for the ambulance.
share({cover:covers({p,net,toast,w,resumed:skipped})})
makeArms()
share({acts:acting(outside,(x,z,y)=>!G.walls.some(b=>inside(b,x,z)&&b.h>y+.3),car=>{for(const o of G.parked.values())if(Math.hypot(o.position.x-car.x,o.position.z-car.z)<1.2&&o.parent)return o;return null})})
w.eat=eat
// Street conversations hold a pedestrian locally, like reactions do after a hit.
share({talk:talker({w,town,camera,reactions,ui,markers:plugins.map(g=>({name:g.manifest.name,...local(...g.manifest.at)}))})})
share({witness:witnesses({w,town,net,toast,held:talk.held,reactions,walls:()=>G.walls,away:()=>down()||!!G.rescue,tell,saw:noticed,learn:report})})
// Feature modules finish their setup (keyboard, mouse, touch, net handlers).
runSetup()
// The engine's own frame steps. Features register theirs with onFrame/onUi
// (game.js) in their own module; the numbers give the order of the frame.
// B1982: the traffic apart from the tiles; half of it decides in each picture (city.js drive()).
onFrame(99.5,bitByBit)
onFrame(100,()=>{if(!w.game)town.update(p.x,p.z,viewNow()/1000,undefined,undefined,true)})
onFrame(100.5,()=>{if(!w.game)town.drive(p.x,p.z,viewNow()/1000,[p,...w.others,...G.officers.map(o=>o.position),...cab.solid],honk)}) // B1187: town cars' horns frighten animals too
onFrame(102,()=>{if(!w.game)makeDoors(town)}) // B1737: after the tiles' builder, whose budget it shares
onFrame(175,()=>{help.tick(net.now())})
onFrame(230,()=>{wreck.update(G.elapsed);acts.update(G.elapsed);G.action=null})
let fare
onFrame(240,dt=>{fare=fares.tick(dt)})
// B1330: the ears are inside when the camera sits in a cabin (a window seat, a train or plane seat, buswalk) or a
// wall has pushed it into the body of the ride; aboard: a passenger of public transport (last frame's camera).
const ears=heard=>{
  const c=camera.position,inBody=!!heard.ride&&Math.hypot(c.x-heard.x,c.z-heard.z)<1.3
  return {view:G.cabin||G.cab?.on||inBody?'inside':'chase',aboard:!!G.passenger||!!G.cabin}
}
onFrame(250,dt=>{const q=seats.heard();sound.update(dt,q,G.grounded,ears(q))})
onFrame(260,dt=>{skids.update(p,!w.game&&enclosed(p.ride),dt)})
// The HUD's objective line. In the city the prompt hooks run here first.
// B1837: they are asked some twelve times a second, a little oftener than the HUD shows the answer
// (lod-rules.js promptEvery), and at once after a key (game.js runKey) or getting in or out of something.
let shown=null,promptAs=null
function prompts(dt){
  const now=performance.now(),as=p.ride||p.seat||G.passenger||G.indoor||p.room,anew=as!==promptAs||!G.promptAt
  // B1982: not in the frame that draws the small map, but in the next: the two together made it 1.5 ms longer. A key or getting in
  // or out of something still asks at once, and all of them; else a round is asked in parts (game.js), and what was shown stays till it is over.
  if(!anew&&(asking()?mapDue():now<G.promptAt||mapDue()&&now<G.promptAt+40)){G.action??=shown;return}
  if(anew||!asking()){promptAs=as;G.promptAt=now+promptEvery(p.ride?p.speed:0)}
  if(runPrompt(anew?1:promptParts(dt),anew))shown=G.action;else G.action??=shown
}
onFrame(300,dt=>{
  if(w.game)G.objective=w.game.tick?.(dt)||'Mine tagasi Tallinna · X',G.goalId='room',G.under=''
  else{if(!copter.flying)prompts(dt);G.objective=G.under='';G.goal('taxi',fare);G.goal('courier',jobs.tick());if(copter.flying)G.goal('drone',copter.status());if(p.seat)G.goal('seat',seats.label())}
})
// B875, B878: a witness's call and the protection override the objective line.
onFrame(305,()=>{if(!w.game){G.goal('away',cover.status());G.goal('witness',witness.status())}})
onFrame(310,()=>{G.minutes=cityMinutes(net.now(),net.epoch)})
onFrame(490,()=>{seats.update()})
onFrame(510,dt=>{talk.update(dt)})
onFrame(512,dt=>{witness.update(dt)})
onFrame(514,()=>{cover.update()})
onFrame(516,()=>{if(!mapDue())ui.betweenMaps()})
onUi(100,()=>{
  if(w.game)return
  drawTags(p,G.cityWalls||G.walls);damageMarks.trim(G.elapsed,G.cityWalls||G.walls)
  G.venueDoor=entrances(town,p,inside)
  G.leader=mayor(town,p,inside,lineDistance)
  if(G.leader&&distance(G.leader)<9)G.leader.actor.rotation.y=headingTo(G.leader,p)
})
const showArea=areaBanner(feelOf,announce) // B941: the town's line of character
onUi(190,()=>{
  const tile=w.game?null:town.current(p.x,p.z)
  showArea(tile,p,G.elapsed)
  if(tile)for(const t of town.tiles.values())signsAhead(t) // B2225
})
onUi(200,()=>{comments.tick(G.elapsed,w,town)})
onUi(300,()=>{ui.update(actionHint(),G.atTable?'':G.objective,G.minutes,briefHint())})
afterUi(300,()=>ui.updateMap())
let last=performance.now(),nextUI=0
// B1982: on a slow processor a picture's work is cut into pieces that fit the screen's frames (slices.js): this goes on
// from where it stopped, until the frame's time is up. usually: what the steps that cannot be cut take.
const usually={},turn={until:0,start:0}
let going=null,spent=0,most=0,frames=0
const over=(need,now=performance.now())=>!fits(now-turn.start,need)
const room=step=>fits(performance.now()-turn.start,usually[step]??3)
function timed(step,f){const t=performance.now();f();usually[step]=usual(usually[step],performance.now()-t)}
function* oneByOne(now,dt){
  while(!runSome(dt,over))yield
  net.stamp=net.clock()
  if(G.elapsed>=nextUI){
    if(!room('ui'))yield
    timed('ui',()=>{runUi();nextUI=G.elapsed+.09})
  }
  ui.preview(renderer)
  thought(now)
  // Building goes with the plan: after a long thinking both wait for the next frame, instead of only the plan.
  if(!fits(performance.now()-turn.start,(usually.plan??3)+1.5))yield
  if(!w.game||live(w))town?.build?.(Math.min(piece.build,turn.until-performance.now()-(usually.plan??3)))
  if(G.stop>now||G.covered)return // B2162: under the big map there is nothing to see
  if(!room('plan'))yield
  timed('plan',plan)
  // The shadows, the first things drawn after them, the rest: each begins where what it usually takes fits.
  for(;;){
    const step=!cut.rest?'shadows':cut.fresh?'first':'more',least=piece.least+3
    if(!fits(performance.now()-turn.start,step==='shadows'?Math.max(least,usually.shadows??0):step==='first'?Math.max(least,usually.first??0):least))yield
    cut.until=turn.until
    let whole
    if(step==='shadows')timed(step,()=>{whole=picture(()=>show(draw))})
    else{
      whole=picture(()=>show(draw))
      if(step==='first')usually.first=usual(usually.first,cut.found+piece.least)
    }
    if(whole)return
    if(step!=='shadows')yield
  }
}
function pieceOf(now,start){
  if(!going){
    if(!halving(G.worked||0,now))return false
    // A picture's work takes several frames here, on a slow computer up to 0.1 s: cut at 0.075 s as below, the city went by in
    // slow motion. Walking and driving go in steps of 1/120 s whatever this is.
    const dt=Math.max(.001,Math.min(.1,(now-last)/1000))*(G.slow||1);last=now;G.elapsed+=dt
    G.after=false;begin();going=oneByOne(now,dt);spent=most=frames=0
  }
  turn.start=start;turn.until=start+piece.budget;frames++
  let whole=true
  try{whole=going.next().done}catch(e){going=null;forget();throw e}
  present(now)
  if(whole){going=null;if(!(G.stop>now||G.covered))runDrawn()}
  const took=performance.now()-start
  spent+=took;most=Math.max(most,took)
  if(whole){G.spent=most;G.worked=spent;G.frames=frames}
  return true
}
// B1982: what the rare jobs of a picture may take together (picture-share.js), less what is known to come in it: the HUD's tick, the small
// map, and first drawings if the last picture had some (gpu-patient.js), for they come in several running.
let hudTakes=0,pace=16
const firsts=()=>(renderer.firsts?.spent??0)*.7
let drawing=8,busy=12 // B1982: ms the drawing usually takes without first drawings, and with all that goes before it
function paint(start){
  const at=performance.now(),{firsts:f}=renderer;f?.room(at-start,drawing,busy)
  show(draw)
  if(f){const took=Math.min(50,performance.now()-at-f.spent);drawing+=(took-drawing)*.1;busy+=(at-start+took-busy)*.05}
}
function loop(now){
  requestAnimationFrame(loop) // B1372: first, so nothing below can end the loop
  const sample=window.test?.sample,start=performance.now()
  if(!going)G.now=now // B1982: the frame's time stamp, for view-clock.js
  if((going||G.begun)&&pieceOf(now,start)){if(sample)sample(now,0,performance.now()-start,renderer.info.render);return} // B1982
  const dt=Math.max(.001,Math.min(.1,(now-last)/1000))*(G.slow||1);pace+=(Math.min(250,now-last)-pace)*.1;last=now;G.elapsed+=dt // B1171: slowmo.js
  G.after=true;begin((G.elapsed>=nextUI?hudTakes:0)+mapCost()+firsts(),pace)
  runFrame(dt)
  net.stamp=net.clock() // B1052: the time of the state the next position message carries (net.js update)
  if(G.elapsed>=nextUI){const t=performance.now();runUi();nextUI=G.elapsed+.09;hudTakes=usual(hudTakes,performance.now()-t)}
  ui.preview(renderer)
  const before=sample&&performance.now()
  if(!(G.stop>now)&&!G.covered&&cardFree(start)){paint(start);runDrawn();handed()} // B1982: card-lag.js; loading.js holds the first frames; B1636: a hit-stop slows the game instead (slowmo.js)
  if(!w.game||live(w))town?.build?.(undefined,performance.now()-start) // B1982: last: what else is there is known by now, and the graphics work meanwhile
  G.worked=G.spent=performance.now()-start // pace.js: the processor's share of the frame
  if(sample)sample(now,before-start,performance.now()-before,renderer.info.render)
}
if(coreWanted())loadCore().then(c=>console.info('tuum:',c?.kind||'ei ole')) // B2295: ?tuum=1, docs/tuum.md
if(location.search==='?test')window.test={unseen:counts,w,copter,town,plugins,actors,renderer,gpu:gpuChoice,camera,blocks,parked,skids,sound,cab,fares,slope,witness,cover,walls:()=>G.walls,...testObject()}
requestAnimationFrame(loop)
