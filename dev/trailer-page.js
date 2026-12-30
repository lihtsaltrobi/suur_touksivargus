// B1960: plays the trailer's shots in the running game (dev/trailer.mjs). A shot moves everything by its own time t in
// seconds: the camera, and the figures and vehicles it brings, who are made as other players are, so the game's own code
// walks them, seats them and turns their wheels. The town's traffic, walkers, sea and clouds go by the game's clock.
import {all as bystanders} from '/folk.js'
import {G,onFrame,p,w,net,town,scene,camera,renderer,floor} from '/game.js'
import {T} from '/art.js'
import {headingOf} from '/facing.js'
import {tracks,track} from '/interp.js'
import {pose as posed,size as many} from '/vilks-poses.js'
import {pinned} from '/clock.js'
import {wardrobe} from '/crowd.js'
import {siren} from '/callout.js'
import {core} from '/loading-rules.js'

export const shots={}
const {actors}=G,v=window.__vt,fps=window.__fps||30,{max,min,abs,sin,cos,PI,hypot}=Math
// ---- Small sums for the shots.
export const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,k)=>a+(b-a)*k
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
export const ease=x=>{x=clamp(x);return x<.5?2*x*x:1-2*(1-x)*(1-x)}
// What the game's own people and parked rides stand on (movement.js, rides.js): the drawn road and pavement lie 6 to 9 cm
// over the bare floor(). B1964: the shots used that, so scooters and shoes stood in the paving.
export const y=(x,z,near)=>floor(x,z,near)+.09
// A path of points: where one is after s metres, and the way it goes there. Corners are rounded by `soft` metres.
export function path(points,soft=2){
  const at=[0];for(let i=1;i<points.length;i++)at.push(at[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const raw=s=>{let i=1;while(i<points.length-1&&at[i]<s)i++;const a=points[i-1],b=points[i],k=(s-at[i-1])/(at[i]-at[i-1]);return [mix(a[0],b[0],k),mix(a[1],b[1],k)]}
  const soften=s=>{let x=0,z=0;for(let i=-3;i<=3;i++){const q=raw(s+i*soft/3);x+=q[0];z+=q[1]}return [x/7,z/7]}
  return {length:at.at(-1),at(s){const a=soften(s-.4),b=soften(s+.4),q=soften(s);return {x:q[0],z:q[1],a:headingOf(b[0]-a[0],b[1]-a[1])}}}
}
// ---- Who the shot brings.
const cast=new Map();let mine=null,kept=null,serial=9000
const free=[]
export function actor(name,o={}){
  let q=cast.get(name)
  if(!q){
    q={id:++serial,room:'city',x:0,y:0,z:0,a:0,look:0,name:'',profile:{},ride:'',health:100,swimming:false,wear:0,tyres:0,dirt:0,weapon:0,aim:false,climb:false,cab:false,patrol:false,fall:0,carry:false,moving:false,t:0,speed:0}
    cast.set(name,q);tracks.set(q.id,track({behind:0,tau:.0001}))
  }
  return Object.assign(q,o)
}
export const known=()=>[...cast].map(([name,q])=>[name,q.g||actors.get(q.id)]) // whoever and whatever the shot brought
export const seen=name=>actors.get(cast.get(name)?.id)
// Along a path: s metres on it. lean: how much it banks into the bend.
export function along(name,way,s,o={}){
  const q=way.at(s),b=way.at(s+2),turn=Math.atan2(sin(b.a-q.a),cos(b.a-q.a)),side=o.side||0
  const {side:_,lift=0,...rest}=o,x=q.x+cos(q.a)*side,z=q.z-sin(q.a)*side
  return actor(name,{x,z,a:q.a,y:y(x,z,rest.near)+lift,moving:true,lean:clamp(turn*1.3,-.4,.4),...rest})
}
export const dress=(seed,o={})=>({...wardrobe(seed),...o})
// Anything of the game's art put in the world for this shot only.
export function thing(name,make){
  let q=cast.get('#'+name);if(q)return q.g
  const g=new T.Group();scene.add(g);make(g);g.traverse(m=>{if(m.isMesh&&!m.userData.flat){m.castShadow=m.receiveShadow=true}});cast.set('#'+name,{g});return g
}
// A pose of the Vilks clips on a figure of the town, or the twenty numbers of one (vilks-poses.js names).
const figures=new Map(),nums=new Float32Array(many)
export function strike(name,pose,t=v.at/1000,k=1){figures.set(name,{pose,t,k})}
function take({pose,t,k},o){
  const j=o?.body?.userData.joints;if(!j)return
  if(typeof pose==='string')posed(pose,t,nums);else nums.set(pose);const n=nums,set=(b,x,yy,z)=>{if(!b)return;if(x!=null)b.rotation.x=mix(b.rotation.x,x,k);if(yy!=null)b.rotation.y=mix(b.rotation.y,yy,k);if(z!=null)b.rotation.z=mix(b.rotation.z,z,k)}
  set(j.body,n[0],n[1],n[2]);o.body.position.y+=n[3]*k;set(j.head,n[4],n[5])
  set(j.arms[0],n[6],0,-n[7]);set(j.arms[1],n[8],0,n[9]);set(j.forearms[0],n[10],0,-n[12]);set(j.forearms[1],n[11],0,n[13])
  if(!o.style?.ride){set(j.legs[0],n[14],0,-n[18]);set(j.legs[1],n[15],0,n[19]);set(j.shins[0],n[16]);set(j.shins[1],n[17])}
}
const lit=new Set()
export function sirens(name,on=true){const o=seen(name);if(o){if(!lit.has(o)){siren(o,on);lit.add(o)}}}
function clear(){
  for(const [k,q] of cast)if(q.g)q.g.removeFromParent();else tracks.delete(q.id)
  cast.clear();figures.clear();marks.clear();lit.clear();for(const f of free.splice(0))try{f()}catch(e){console.error(e)}
}
export const onLeave=f=>free.push(f)

// ---- The camera: at [x,y,z], look [x,y,z], fov in degrees (across the picture's height), roll.
let shot=null,time=0,lens=null
const eye=new T.Vector3(),to=new T.Vector3(),m=new T.Matrix4(),e=new T.Euler(0,0,0,'YXZ')
function aim(){
  if(!shot)return
  lens=shot.cam(time,time/shot.secs)
  eye.set(...lens.at);to.set(...lens.look);m.lookAt(eye,to,camera.up);e.setFromRotationMatrix(m,'YXZ')
  Object.assign(debug.fly,{x:eye.x,y:eye.y,z:eye.z,yaw:e.y,pitch:-e.x})
}
// A move from one view to another; k already eased or not.
export const between=(a,b,k)=>({at:a.at.map((q,i)=>mix(q,b.at[i],k)),look:a.look.map((q,i)=>mix(q,b.look[i],k)),fov:mix(a.fov||40,b.fov||40,k),roll:mix(a.roll||0,b.roll||0,k)})
// nudge: the part of a pixel this sub-picture is moved by (B1965): laid over each other they have smooth edges, also where
// nothing moves.
let nudge=null
const wide=()=>{
  if(!shot||!lens)return
  camera.fov=lens.fov||40;camera.near=lens.near||.05
  if(nudge){const {width,height}=renderer.domElement;camera.setViewOffset(width,height,nudge[0],nudge[1],width,height)}else if(camera.view)camera.clearViewOffset()
  camera.updateProjectionMatrix()
}
// Nobody's name, bubble or quest mark (a sprite with a sign's canvas) in the picture, nor the masked dealer or whom shot.hide names.
let quietAt=0
const marks=new Set()
const masked=/Kahtlane|^Kuller|^Tantsija/,smoke='Suits ja tolm',unwanted=n=>n&&(masked.test(n)||shot?.hide?.test(n))
function hush(){
  if(G.elapsed-quietAt<.2&&G.elapsed>=quietAt)return;quietAt=G.elapsed
  scene.traverse(o=>{
    if(o.isSprite){if(!o.userData.keep&&(o.scale.x>o.scale.y*1.35||o.material.map?.isCanvasTexture&&o.scale.y>.3&&o.scale.y<1&&abs(o.scale.x/o.scale.y-.85)<.2)){o.visible=false;marks.add(o)}}
    else if(o.name&&(o.type==='Group'?unwanted(o.name):o.name===smoke||shot?.hide?.test(o.name))){o.visible=false;marks.add(o)}
  })
}
// The town's own cars where the shot's vehicles go: shot.empty is a list of [x,z,radius] or [path,half width].
const onWay=(way,x,z,wide)=>{way.dots??=Array.from({length:Math.ceil(way.length/6)+1},(_,i)=>way.at(i*6));return way.dots.some(q=>hypot(q.x-x,q.z-z)<wide)}
const spotted=new T.Vector3();let sky=0
function road(){
  for(const e of bystanders)if(unwanted(e.name))e.body.visible=false
  if(!shot?.empty)return
  const taken=(x,z)=>shot.empty.some(e=>e.length===3?hypot(x-e[0],z-e[1])<e[2]:onWay(e[0],x,z,e[1]))
  if(shot.alone)for(const e of bystanders)if(e.body?.visible){e.body.getWorldPosition(spotted);if(taken(spotted.x,spotted.z))e.body.visible=false}
  if(shot.alone)for(const v of town.transit?.live||[])if(v.parts.some(o=>taken(o.getWorldPosition(spotted).x,spotted.z)))v.g.visible=false // B1999: nor a tram or bus of the timetable
  for(const t of town.tiles.values())for(const c of [...t.cars||[],...shot.alone?t.walkers||[]:[]]){const q=c.actor?.position;if(q&&taken(q.x,q.z))c.actor.visible=false}
}
// How fast each rides: without it the game holds every one of them for standing, with the brake lamps lit.
function pace(q){
  const o=q.was,far=o?hypot(q.x-o.x,q.z-o.z):0,dt=o?time-o.t:0
  if(q.ride&&dt>0&&dt<.2&&far<8)q.speed=far/dt
  if(!o||dt)q.was={x:q.x,z:q.z,t:time}
}
let alive=true
const hook=(n,f)=>onFrame(n,dt=>{if(alive&&shot)f(dt)})
export async function enter(){
  for(const s of (await import('/__trailer/__V__-shots.js')).shots)shots[s.name]=s
  kept=net.players||[]
  Object.defineProperty(net,'players',{configurable:true,get:()=>shot?[...(mine?[mine]:[]),...[...cast.values()].filter(q=>!q.g)]:kept,set:q=>{kept=q}})
  hook(2,()=>{
    if(v.on){pinned.seconds=sky+time;shot.act?.(time,time/shot.secs); // the drops and the clouds go by the pinned weather's clock
      for(const q of cast.values())if(!q.g){q.t=net.clock();pace(q)}}
  })
  // dev/debug.js holds the picture for a moment after a tile was built; here the clock has waited for it.
  hook(998,()=>{if(v.on&&debug.ready())G.stop=0})
  hook(499.5,aim);hook(500.5,wide);hook(505.5,()=>{wide();if(lens?.roll)camera.rotation.z=lens.roll})
  hook(471,()=>{
    for(const q of cast.values()){const o=actors.get(q.id);if(o)for(const k of ['tag','bar','fame','stars'])if(o[k])o[k].visible=false}
    for(const [n,f] of figures)take(f,seen(n))
    shot.after?.(time);hush();road()
  })
  // An umbrella still folded is so thin that its stick cannot be seen and the cloth hangs in the air: it shows when it opens.
  // The splashes (509) show themselves again after 507.
  hook(512,()=>{for(const o of marks)o.visible=false;for(const o of scene.children)if(o.name==='umbrella'&&o.scale.x<.3*o.scale.y)o.visible=false})
  hook(513,()=>shot.late?.(time)) // joints that the game's own gaze (eyes.js) would turn back
  hook(507,()=>{road();for(const o of marks)o.visible=false;const me=actors.get('me');if(me)me.visible=!!shot.me})
}
export function leave(){alive=false;shot=null;clear()}

// ---- Filming.
const rest=ms=>new Promise(r=>v.later(r,ms)),frame=()=>new Promise(r=>v.later(()=>{window.requestAnimationFrame(()=>r())},0))
const quiet=()=>{const c=window.__cut;if(c?.active())c.stop('trailer')}
async function built(ms=60000){
  const t0=v.real();let same=0
  while(v.real()-t0<ms){
    if(v.on){v.step(.01);await rest(4)}else await frame()
    quiet();same=debug.ready()&&!debug.landing?same+1:0
    if(same>=(v.on?3:12))return true
  }
  return false
}
// B1999: a layer from an outside service (loading-rules.js words) that has not come by now is not waited for: as long as one
// is missing dev/debug.js holds the picture, and a shot began with black. Gives what was let go.
const forgive=()=>[...town.tiles.values()].flatMap(t=>(t.layers||[]).filter(l=>!t.arrived?.has(l)&&!core.includes(l)).map(l=>(t.arrived?.add(l),t.x+','+t.z+' '+l)))
const board=document.createElement('canvas'),pen=board.getContext('2d',{alpha:false})
// The sub-pictures are summed as numbers: laid over each other with a growing alpha each step was rounded to 8 bits, and
// with more than eight of them the last ones no longer counted. B1999: on the graphics card, in a context of our own that
// adds each picture into half floats; fetching every one of them to the processor took longer than drawing it.
let adder=null
function sum(W,H){
  if(adder?.W===W&&adder.H===H)return adder
  const c=adder?.c||document.createElement('canvas'),gl=adder?.gl||c.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});c.width=W;c.height=H
  if(!gl.getExtension('EXT_color_buffer_float'))throw Error('no float pictures')
  const program=(body)=>{const q=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,'#version 300 es\nout vec2 at;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;at=p;gl_Position=vec4(p*2.-1.,0,1);}'],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec2 at;out vec4 o;uniform sampler2D m;uniform float k;void main(){'+body+'}']]){const h=gl.createShader(type);gl.shaderSource(h,src);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(q,h)}
    gl.linkProgram(q);return {q,k:gl.getUniformLocation(q,'k')}}
  const texture=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t}
  const sheet=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null)
  const into=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,into);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sheet,0)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('no half float sheet')
  const picture=adder?.picture||texture(),add=adder?.add||program('o=vec4(texture(m,at).rgb,1.);'),show=adder?.show||program('o=vec4(texture(m,at).rgb*k,1.);')
  gl.viewport(0,0,W,H);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
  return adder={c,gl,W,H,sheet,into,picture,add,show}
}
function lay(k){
  const {gl,into,picture,add}=sum(board.width,board.height)
  gl.bindTexture(gl.TEXTURE_2D,picture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,renderer.domElement)
  gl.bindFramebuffer(gl.FRAMEBUFFER,into);if(!k){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
  gl.useProgram(add.q);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,3)
}
function develop(n){
  const {gl,sheet,show,c}=adder
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,sheet);gl.useProgram(show.q);gl.uniform1f(show.k,1/n);gl.drawArrays(gl.TRIANGLES,0,3)
  pen.drawImage(c,0,0)
}
const send=(q=.94)=>new Promise(r=>board.toBlob(async b=>{const a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));await window.__frame(btoa(s));r()},'image/jpeg',q))
// name: the shot; at: only these parts of it (0..1); w: the picture's width, 0 the full one; blur: pictures laid over each
// other within half a frame, as an open shutter does.
export async function film(name,{at=null,w:width=0,blur=0}={}){
  window.__cut??=await import('/cutscene.js')
  const s=shots[name],size=s.size||[1920,1080];if(!s)throw Error('no shot '+name)
  v.hold(false);clear();shot=null
  board.width=width||size[0];board.height=Math.round(board.width*size[1]/size[0])
  const big=s.over??1;renderer.setPixelRatio(1);renderer.setSize(size[0],size[1],false);camera.aspect=size[0]/size[1]
  if(s.stage||s.clip)return stage(s,at)
  shot=s;time=0;mine={id:net.id,room:'city',name:''}
  if(test.dust)test.dust.on=false // specks of dust look like dead pixels in a still camera's picture
  debug.freeze({clock:s.time||'20:20',weather:s.weather||'clear'});if(s.sky!=null)pinned.seconds=s.sky
  sky=pinned.seconds
  const here=s.player||[s.cam(0,0).at[0],s.cam(0,0).at[2]]
  aim();debug.flyMode(true,{x:debug.fly.x,y:debug.fly.y,z:debug.fly.z,yaw:debug.fly.yaw,pitch:debug.fly.pitch})
  // The town's tiles on the clock of this shot, and the player near it, out of the picture.
  const far=!s.near;if(far){const f={...debug.fly};shot=null;debug.flyMode(true,{x:f.x,y:400,z:f.z-6000,yaw:0,pitch:0});for(let i=0;i<4;i++)await frame();shot=s;aim();debug.flyMode(true,{...debug.fly})}
  let ok=await built(s.wait)
  debug.teleport(here[0],here[1],0);await frame();ok=await built(s.wait)&&ok
  const owed=ok?[]:forgive()
  if(owed.length)ok=await built(s.wait)
  v.hold(true)
  debug.freeze({run:1e6,pace:1})
  if(s.before)await s.before()
  if(s.settle)for(let i=0;i<90;i++){v.step(33);await rest(40)} // a season's ground and textures come over the net after the first look
  // Once through in quarter seconds, so that every tile, street sign, picture and shader is there when it is needed.
  for(let i=0;i<=s.secs*4;i++){time=i/4;v.step(50);await rest(25);for(let k=0;!debug.ready()&&k<150;k++){if(k===75)owed.push(...forgive());await rest(8);v.step(.01)}}
  // A run-up, so the traffic, springs, cloth and eye are settled when the picture starts.
  const lead=s.lead??1.5
  if(s.warm)for(let i=0;i<s.warm*20;i++){time=-lead;v.step(50);if(i%10===0)await rest(0)}
  for(let i=0;i<lead*fps;i++){time=i/fps-lead;v.step(1000/fps);if(i%5===0)await rest(0)}
  const frames=Math.round(s.secs*fps),want=at&&new Set(at.map(k=>Math.min(frames-1,Math.round(k*frames)))),most=max(1,blur||(at?1:s.blur||8)),open=min(.5,s.shutter||.5)
  // A tile that does not come at all is waited for once, not at every sub-picture.
  let wait=800;const late=[]
  for(let i=0;i<frames;i++){
    if(want&&i>Math.max(...want))break
    const take=!want||want.has(i)
    const n=take?most:1
    for(let k=0;k<n;k++){
      // The shutter is open for half the frame or less (shot.shutter): n steps of open/n, then the rest at once.
      time=i/fps+(n>1?k*open/(n*fps):0)
      nudge=n>1?[(k*.7548776662)%1-.5,(k*.5698402910)%1-.5]:null
      let held=0,drawn=renderer.info.render.frame
      v.step(k?1000/fps*open/n:1000/fps*(1-(n-1)*open/n))
      // Not before every tile is built and the game has really drawn: it skips a picture while it holds one.
      while(!debug.ready()&&held++<wait){await rest(8);v.step(.01);if(debug.ready())drawn=renderer.info.render.frame,v.step(.01)}
      if(held>=wait&&wait>9){wait=2;late.push(time.toFixed(2)+' '+[...town.tiles.values()].filter(t=>!t.built).map(t=>t.x+','+t.z).join(' '))}else if(debug.ready())wait=800
      for(let i=0;i<40&&renderer.info.render.frame===drawn;i++){await rest(4);v.step(.01)}
      quiet()
      if(take)lay(k)
    }
    if(take){
      develop(n);s.paint?.(pen,board.width,board.height,time);await send()}else if(i%8===0)await rest(0)
  }
  const note=()=>(ok?'':'NOT built: '+(debug.landing?'landing, ':'')+[...town.tiles.values()].filter(t=>!t.built||t.dirty).map(t=>t.x+','+t.z).join(' '))+(owed.length?' without '+owed.join('; '):'')
  const me=camera.position.y-floor(camera.position.x,camera.position.z)
  v.hold(false);debug.freeze({clock:s.time||'20:20',weather:s.weather||'clear'});shot=null;nudge=null;camera.clearViewOffset();clear()
  if(test.dust)test.dust.on=true
  return {frames,note:note()+(late.length?' waited in vain at '+late.join('; '):'')+(me<.1?' camera '+me.toFixed(2)+' m over the ground':'')}
}
// A clip of the game's own Vilks app, drawn by its own renderer at the size given.
async function stage(s,at){
  const art=await import('/vilks-art.js'),{clips}=await import('/vilks-clips.js'),{script,state}=await import('/vilks-rules.js')
  window.__stage??=document.createElement('canvas')
  if(!await art.open(window.__stage))throw Error('no Vilks stage')
  // Its view stands 6 % to the left, for the app's buttons: drawn wider and cut, the middle is the middle again.
  const [wide,high]=s.size,c=s.clip||clips.find(q=>q.id===s.stage);art.size(Math.round(wide/.88),high);const made=art.load({script:c});await art.compile();board.width=wide;board.height=high
  const frames=Math.round(s.secs*fps),list=at?at.map(k=>Math.min(frames-1,Math.round(k*frames))):Array.from({length:frames},(_,i)=>i)
  for(const i of list){
    const t=s.from+i/fps*(s.speed||1);art.draw(t);pen.drawImage(window.__stage,0,0)
    const say=state(c.beats.filter(b=>b.say!==undefined),t)?.say;if(say){const px=Math.round(wide*.078);pen.font='900 '+px+'px DM';pen.textAlign='center';pen.lineJoin='round';say.split('\n').forEach((l,n)=>{pen.lineWidth=px*.28;pen.strokeStyle='#10131a';pen.strokeText(l,wide/2,high*(s.say??.2)+n*px*1.15);pen.fillStyle='#fff';pen.fillText(l,wide/2,high*(s.say??.2)+n*px*1.15)})}
    await send()
  }
  return {frames}
}
