import {T,box,cyl,orb,group,batch,dispose,white,ink} from '../../art.js'
import {solid} from '../../city.js'
import {catalog,room,maxItems,flatPrice,fresh,snap,rotate,bounds,canPlace,validLayout} from './layout.js'
import {panel} from './panel.js'
import {wardrobe} from './wardrobe.js'
import {toward,linearRate} from '../../frame-rules.js'
import {korter,validHome} from '../../homelock-rules.js'

// Your own flat behind the KORTER door in the office. main.js sells the key
// (the only payment); the first entry with it claims an empty flat on the
// server. The server keeps one layout per browser key. Everyone in the room
// sees only their own flat, so other players' flats stay private.
export const manifest={name:'Korter',at:[-5.3,7],door:true,price:flatPrice,icon:'⌂',color:0xbb7eff,peaceful:true}
// B912: a bought home from the estate agency (plugins/maakler) reuses this room with its own size,
// title and storage: opts={room,title,load,save}; without opts it is Korter 62 on the server.
let opts=null,rm=room
let w,layout,status,flat,shell,things,plate,ghost,ui,design,holding,turn,selected,drag,undo,timer,dirty,asked,seen,netId,yaw,turned,distance,stand,cam,buying,robe
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0),pointer=new T.Vector2()
let sessionKey
// B871: the door's lock (homelock.js, reached as w.homelock so this file still loads in node). lockId: the home whose
// door this is, for its owner; visitor: in someone else's open home (homelock.js visit), only to look: no design,
// wardrobe, kitchen or saving. pending: Korter 62's visit, for enter.
let lockId=null,visitor=false,lamp=null,pending=null,doorNet=null,guestNet=null
const door=()=>w?.homelock
export function guest(o){pending=o}
const doorAt=()=>({x:0,z:rm.depth/2-.6})
// A random key made once and kept in this browser. It never leaves it except to this server.
function secret(){
  const make=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g,'-').replace(/\//g,'_')
  try{
    let k=localStorage.getItem('flatKey')
    if(!/^[\w-]{22,64}$/.test(k||'')){k=make();localStorage.setItem('flatKey',k)}
    return k
  }catch{return sessionKey||=make()}
}
const send=msg=>w.net.send({apartment:{open:secret(),...msg}})

function furniture(g,t){
  const legs=(c,x,z,h,s=.05)=>{for(const i of [-1,1])for(const j of [-1,1])box(g,c,i*x,h/2,j*z,s,h,s)}
  if(t==='sofa'||t==='armchair'){
    const W=t==='sofa'?1.9:.9,c=t==='sofa'?0x4f7fa8:0xc0603e,soft=t==='sofa'?0x6f9cc4:0xd9805e
    box(g,c,0,.24,0,W,.32,.88)
    const seats=t==='sofa'?2:1,span=(W-.4)/seats
    legs(0x5b3e31,W/2-.14,.32,.107,.079)
    box(g,c,0,.61,-.35,W,.57,.18)
    for(let i=0;i<seats;i++){
      const x=(i-(seats-1)/2)*span
      box(g,soft,x,.456,.067,span-.014,.132,.687)
      box(g,soft,x,.698,-.206,span-.014,.374,.16).rotation.x=-.14
      box(g,c,x,.495,.413,span-.029,.012,.013)
      for(const d of [-1,1])box(g,c,x+d*.134,.719,-.127,.027,.027,.017)
    }
    for(const d of [-1,1]){
      box(g,c,d*(W/2-.1),.477,.02,.2,.3,.84)
      box(g,soft,d*(W/2-.1),.633,.04,.204,.062,.81)
    }
    if(seats===2){
      const pillow=group(g,-.511,.68,.009)
      pillow.rotation.set(-.21,0,.27)
      box(pillow,0xf5ab46,0,0,0,.352,.345,.148)
      box(pillow,0xffdb94,0,0,.076,.166,.167,.012).rotation.z=.785
    }
  }else if(t==='bed'){
    box(g,0x8a5a3c,0,.15,0,1.42,.3,1.94)
    box(g,white,0,.38,0,1.34,.18,1.82)
    box(g,0x5aa0a0,0,.49,.3,1.38,.06,1.22)
    for(const s of [-1,1])box(g,white,s*.33,.52,-.66,.5,.12,.32)
    box(g,0x8a5a3c,0,.5,-.93,1.42,1,.08)
    for(let i=-3;i<=3;i++)box(g,0xb77953,i*.187,.738,-.875,.17,.409,.035)
    box(g,0x99dbcf,0,.531,-.197,1.382,.039,.219)
    for(const z of [.63,.703,.776])box(g,white,0,.525,z,1.374,.011,.029)
    for(const d of [-1,1])box(g,0x477f87,d*.69,.411,.308,.037,.205,1.204)
  }else if(t==='table'){
    box(g,0xa8754a,0,.72,0,1.42,.06,.9);legs(0x8a5a3c,.62,.36,.7,.07)
  }else if(t==='cafe'){
    // Marble disc on one black iron column with a cross foot.
    cyl(g,0xeeeae2,0,.73,0,.8,.04,.8);cyl(g,0xb9b4ac,0,.705,0,.78,.01,.78)
    cyl(g,ink,0,.37,0,.06,.66,.06);cyl(g,ink,0,.68,0,.2,.04,.2)
    for(const a of [0,1])box(g,ink,0,.03,0,a?.06:.6,.04,a?.6:.06)
  }else if(t==='dining'){
    // Thick oak top, apron and heavy turned legs: long enough for six.
    box(g,0xc08a4e,0,.725,0,2.4,.07,.94);box(g,0x9a6a3a,0,.64,0,2.2,.1,.78)
    for(const i of [-1,1])for(const j of [-1,1]){
      box(g,0x86592f,i*1.08,.33,j*.38,.1,.62,.1);cyl(g,0x9a6a3a,i*1.08,.42,j*.38,.12,.1,.12)
    }
  }else if(t==='glass'){
    // Chrome frame under a see-through pane, with a magazine shelf.
    legs(0xc8ced6,.68,.2,.4,.03)
    for(const s of [-1,1]){box(g,0xc8ced6,0,.39,s*.2,1.36,.02,.02);box(g,0xc8ced6,s*.68,.39,0,.02,.02,.4)}
    box(g,0x6d747c,0,.1,0,1.3,.02,.38);box(g,0xd04a3a,-.3,.13,0,.3,.04,.22)
    const pane=new T.Mesh(new T.BoxGeometry(1.46,.02,.48),new T.MeshStandardMaterial({color:0x9fe0e8,transparent:true,opacity:.4,roughness:.05}))
    pane.position.y=.41;pane.userData.own=true;g.add(pane)
  }else if(t==='low'){
    // Black lacquer chabudai with red edging and two floor cushions.
    box(g,0x1e1b1b,0,.31,0,.92,.05,.92);box(g,0xa8322a,0,.285,0,.94,.02,.94)
    for(const i of [-1,1])for(const j of [-1,1])box(g,0x2a2424,i*.36,.14,j*.36,.1,.28,.1)
    for(const s of [-1,1])box(g,0x5b7f9e,0,.04,s*.44,.4,.08,.14)
  }else if(t==='trestle'){
    // Plywood board on two splayed A-frame trestles, with a vice and a few tools.
    box(g,0xd8b77c,0,.87,0,1.96,.05,.92)
    for(const x of [-.75,.75]){
      for(const s of [-1,1])box(g,0x8f6a3e,x,.42,s*.19,.07,.88,.07).rotation.x=-s*.42
      box(g,0x8f6a3e,x,.8,0,.08,.06,.86);box(g,0x8f6a3e,x,.3,0,.04,.04,.6)
    }
    box(g,0x3f5a6e,.8,.94,.4,.16,.1,.12);box(g,0x7f8a93,.8,.92,.48,.04,.04,.1)
    box(g,0xd43a2c,-.3,.9,-.15,.3,.02,.06);box(g,0x4a4f58,-.48,.91,-.15,.08,.04,.08)
  }else if(t==='side'){
    // Painted round top on three thin splayed legs.
    cyl(g,0x3f8f6a,0,.53,0,.44,.04,.44)
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3,leg=box(g,0xe9dcc6,Math.sin(a)*.13,.26,Math.cos(a)*.13,.03,.52,.03)
      leg.rotation.set(-Math.cos(a)*.18,0,Math.sin(a)*.18)
    }
  }else if(t==='chair'){
    box(g,0x7d5236,0,.45,0,.42,.05,.42);legs(0x6a432b,.18,.18,.45,.04)
    box(g,0x436d66,0,.497,0,.404,.051,.39)
    for(let j=-2;j<=2;j++)box(g,0x7d5236,j*.094,.68,-.19,.038,.431,.046)
    box(g,0x92623f,0,.871,-.19,.42,.071,.061)
  }else if(t==='counter'){
    box(g,0xe8e4da,0,.43,0,.98,.86,.48)
    box(g,0x3b3f48,0,.885,0,1,.05,.5)
    box(g,0x9aa4ad,-.2,.915,0,.42,.022,.3)
    box(g,0x5a7079,-.2,.928,0,.355,.009,.246)
    box(g,0xd3dadf,-.2,1.02,-.181,.037,.221,.037)
    box(g,0xd3dadf,-.2,1.128,-.094,.037,.031,.2)
    box(g,0xacaba6,0,.49,.241,.011,.73,.01)
    for(let i=0;i<4;i++)box(g,0x878e98,.111+i*.082,.914,0,.029,.012,.285)
    for(const s of [-1,1])box(g,ink,s*.24,.74,.245,.22,.03,.02)
  }else if(t==='stove'){
    box(g,0xd9dcdf,0,.43,0,.48,.86,.48)
    box(g,ink,0,.88,0,.5,.04,.5)
    for(const i of [-1,1])for(const j of [-1,1])cyl(g,0x5a5f68,i*.12,.905,j*.12,.14,.012,.14)
    box(g,0x2b3440,0,.42,.245,.4,.34,.02)
    box(g,0x516374,0,.42,.257,.324,.239,.01)
    box(g,ink,0,.637,.259,.412,.035,.038)
    for(const x of [-.16,-.055,.055,.16])cyl(g,ink,x,.764,.246,.059,.046,.059).rotation.x=1.57
  }else if(t==='fridge'){
    box(g,0xf2f2f0,0,.9,0,.72,1.8,.48)
    box(g,0xb6bcc2,0,1.2,.242,.73,.02,.01)
    const note=group(g,-.149,1.467,.252)
    note.rotation.z=-.12
    box(note,0xffe994,0,0,0,.196,.249,.012)
    for(let i=0;i<3;i++)box(note,0x596687,0,.035-i*.046,.008,.125-i*.019,.009,.007)
    orb(note,0xd54234,0,.094,.018,.062,.062,.031)
    for(const y of [.85,1.45])box(g,0x8d949b,.3,y,.255,.03,.28,.03)
  }else if(t==='tv'){
    box(g,0x5b4636,0,.24,0,1.42,.48,.44)
    box(g,0x3b2e24,0,.5,-.05,.3,.04,.2)
    box(g,0x15181f,0,.9,-.05,1.24,.7,.05)
    box(g,0x2d5a7b,0,.9,-.02,1.14,.6,.01)
  }else if(t==='lamp'){
    cyl(g,ink,0,.02,0,.3,.04,.3)
    cyl(g,0x8d949b,0,.7,0,.04,1.36,.04)
    cyl(g,0xffe7a8,0,1.42,0,.38,.32,.38)
    for(const y of [1.265,1.571])cyl(g,0xc3894b,0,y,0,.391,.024,.391)
    cyl(g,ink,.122,1.14,0,.01,.25,.01)
    orb(g,0xf8b031,.122,1.022,0,.054,.062,.054)
  }else if(t==='plant'){
    cyl(g,0xcd6a46,0,.17,0,.34,.34,.34)
    cyl(g,0xed9b70,0,.309,0,.399,.068,.399)
    cyl(g,0x533527,0,.348,0,.335,.017,.335)
    box(g,0x536b32,0,.43,0,.038,.18,.038)
    for(const s of [-1,0,1])orb(g,s?0x339758:0x72ba3e,s*.1,.72-Math.abs(s)*.12,0,.24,.62,.3).rotation.z=-s*.48
  }else if(t==='rug'){
    box(g,0xb5524a,0,.008,0,2,.016,1.5)
    box(g,0xe0b36a,0,.012,0,1.8,.016,1.3)
    box(g,0xb5524a,0,.016,0,1.5,.016,1)
  }else if(t==='shelf'){
    for(const s of [-1,1])box(g,0x874732,s*.47,.92,0,.05,1.84,.45)
    for(let i=0;i<5;i++){
      box(g,0xae6a43,0,.04+i*.44,0,.94,.04,.45)
      if(i&&i<4)for(let j=0;j<5;j++)box(g,[0xf7ba39,0x16877a,0xcd5851][(i+j)%3],-.3+j*.15,.2+i*.44,0,.11,.28,.36)
    }
  }else if(t==='desk'){
    box(g,0xd7c3a1,0,.74,0,1.46,.05,.48)
    box(g,0xb59b74,.48,.36,0,.46,.72,.46)
    for(const s of [-1,1])box(g,0x6b6f78,-.68,.36,s*.19,.05,.72,.05)
    box(g,0x2b2f38,-.2,.775,.04,.36,.02,.25)
    box(g,0x2b2f38,-.2,.88,-.08,.36,.22,.02)
    box(g,0x3aa4bd,-.2,.88,-.068,.323,.187,.009)
    for(let i=0;i<3;i++){
      box(g,0xf1dfbc,.481,.141+i*.221,.232,.428,.2,.022)
      box(g,ink,.481,.166+i*.221,.244,.114,.019,.016)
      box(g,0x84919d,-.2,.789,-.033+i*.042,.306,.009,.029)
    }
    cyl(g,0xcd602e,.192,.826,-.067,.096,.124,.096)
    cyl(g,0x633f31,.192,.889,-.067,.082,.009,.082)
  }else if(t==='wardrobe'){
    box(g,0x8d6b4f,0,1,0,1.46,1.98,.48)
    box(g,ink,0,1,.242,.02,1.84,.01)
    for(const s of [-1,1])box(g,0xe6d3a8,s*.07,1.05,.25,.03,.26,.03)
  }
}
const shade=(hex,f)=>new T.Color(hex).multiplyScalar(f).getHex()
// B1559: a home's floor plan (plugins/maakler/rules.js plan): partitions with door gaps, the terrace's glass wall
// and deck, the sauna with its benches and stove, and in a peldik the worn wallpaper and a bare bulb.
function drawPlan(plan,H,wall){
  const W=rm.width,D=rm.depth,wood=0xb98a55,dark=0x7d5a36
  for(const b of plan.walls){
    const width=b.w||.12,depth=b.d||.12
    if(b.glass&&!design){
      for(let i=0;i<=Math.round(width/1.5);i++)box(shell,0xdfe5ea,b.x-width/2+Math.min(width,i*1.5),H/2,b.z,.06,H,.08)
      box(shell,0xdfe5ea,b.x,H-.05,b.z,width,.1,.08);box(shell,opts?.sky||0x9fd3ef,b.x,H/2,b.z,width,H,.02)
    }else box(shell,b.wood?wood:wall,b.x,H/2,b.z,width,H,depth)
    w.solids.push(solid(b.x,b.z,width,depth,4))
  }
  if(design)return
  for(const z of plan.zones){
    if(z.kind==='terrass'){
      box(shell,0x9a7350,z.x,.012,z.z,z.w,.024,z.d)
      for(let x=-z.w/2+.15;x<z.w/2;x+=.3)box(shell,dark,z.x+x,.026,z.z,.02,.004,z.d)
    }
    if(z.kind==='saun'){
      const x0=z.x-z.w/2,z0=z.z-z.d/2
      box(shell,wood,z.x,.006,z.z,z.w,.012,z.d)
      // Two tiers of benches along the outer wall, the stove with its stones by the door, a bucket.
      box(shell,wood,x0+.35,.45,z.z,.7,.08,z.d);box(shell,dark,x0+.35,.22,z.z,.66,.44,z.d-.1)
      box(shell,wood,x0+.95,.9,z.z-.2,.5,.08,z.d-.4);box(shell,dark,x0+.95,.45,z.z-.2,.46,.9,z.d-.5)
      box(shell,0x3a3a3c,x0+1.8,.4,z0+.4,.6,.8,.6)
      for(let i=0;i<6;i++)orb(shell,0x8b8b88,x0+1.6+(i%3)*.2,.86,z0+.3+Math.floor(i/3)*.2,.1,.08,.1)
      cyl(shell,0x8a5a3c,x0+1.7,.15,z.z+z.d/2-.5,.25,.3,.25)
      w.solids.push(solid(x0+.65,z.z,1.3,z.d,1),solid(x0+1.8,z0+.4,.6,.6,1))
    }
  }
  if(plan.worn){
    // Worn wallpaper: faded patches and a torn strip on each wall; a bare bulb on its wire.
    const patch=(x,z,a,wd,ht,y,c)=>{const g=group(shell,x,y,z,a);box(g,c,0,0,0,wd,ht,.012)}
    patch(-W/2+.6,-D/2+.01,0,.8,1.1,1.6,0xb9a56f);patch(W/2-.45,-D/2+.01,0,.5,.7,.9,0xe3d6aa)
    patch(-W/2+.01,D/4,Math.PI/2,.7,1,1.5,0xb9a56f);patch(W/2-.01,-D/4,-Math.PI/2,.6,.4,2.1,0xe8dcb4)
    patch(W/2-.01,D/4,-Math.PI/2,.3,1.4,1.2,0xa8925e);patch(-W/2+.7,D/2-.01,Math.PI,.6,.5,2,0xb9a56f)
    box(shell,ink,0,H-.25,0,.01,.5,.01);orb(shell,0xfff2b0,0,H-.55,0,.1,.13,.1)
    // The old radiator under the window.
    box(shell,0xd8d2c4,W>=8?W/4:0,.45,-D/2+.1,.9,.5,.08)
  }
}
function build(){
  if(shell)dispose(shell)
  shell=group(w.root);w.solids.length=0
  const W=rm.width,D=rm.depth,H=design?.3:2.8,wall=new T.Color(layout.wall).getHex(),tint=new T.Color(layout.tint).getHex()
  box(shell,tint,0,-.1,0,W,.2,D)
  const line=shade(tint,.78),f=layout.floor
  if(f==='wood')for(let z=-D/2+.25;z<D/2;z+=.25)box(shell,line,0,.002,z,W,.004,.015)
  if(f==='tile')for(const [n,len,across] of [[W,D,1],[D,W,0]])for(let i=-n/2+.5;i<n/2;i+=.5)box(shell,line,across?i:0,.002,across?0:i,across?.02:len,.004,across?len:.02)
  if(f==='concrete')for(let x=-W/2+2;x<W/2;x+=2)box(shell,line,x,.002,0,.03,.004,D)
  const plan=rm.plan
  // B1222: lamplight (near-light.js) instead of the noon sun over the open top; a terrace has the sky.
  w.shell=design||plan?.terrace?null:{place:{kind:'kodu'},h:H+.4,size:{half:W/2+.4,back:-D/2-.4}}
  for(const [x,z,width,depth,inner] of [[0,-D/2-.1,W+.4,.2,[0,1]],[0,D/2+.1,W+.4,.2,[0,-1]],[-W/2-.1,0,.2,D,[1,0]],[W/2+.1,0,.2,D,[-1,0]]]){
    // B1559: a terrace's outer wall is a railing with the sky above it.
    if(plan?.terrace&&inner[1]===1&&!design){
      box(shell,white,x,.55,z,width,1.1,depth);box(shell,opts?.sky||0x9fd3ef,x,1.1+(H-1.1)/2,z-.05,width,H-1.1,.04)
    }else box(shell,wall,x,H/2,z,width,H,depth)
    box(shell,white,x+inner[0]*.11,.06,z+inner[1]*.11,inner[0]?.02:width,.12,inner[1]?.02:depth)
    w.solids.push(solid(x,z,width,depth,4))
  }
  if(plan)drawPlan(plan,H,wall)
  if(!design){
    // Two windows a quarter in from each side (x=±3 in Korter 62), one in a narrow room; none on a terrace's railing.
    for(const s of plan?.terrace?[]:W>=8?[-1,1]:[0]){
      box(shell,opts?.sky||0x9fd3ef,s*W/4,1.6,-D/2+.01,2,1.3,.03)
      box(shell,white,s*W/4,1.6,-D/2+.03,.06,1.3,.03)
      box(shell,white,s*W/4,.93,-D/2+.08,2.2,.06,.16)
    }
    box(shell,0x8a5a3c,0,1.05,D/2-.01,1,2.1,.03)
    box(shell,0xe6d3a8,.38,1.05,D/2-.04,.05,.05,.05)
  }else box(shell,0xffca28,rm.spawn.x,.003,rm.spawn.z,.5,.006,.5)
  batch(shell)
  // B871: the lock's lamp by the handle: red locked, green open (tick keeps its colour).
  if(!design){
    lamp=new T.Mesh(new T.BoxGeometry(.1,.16,.03),new T.MeshBasicMaterial({color:0xd03030}))
    lamp.position.set(.38,1.3,D/2-.05);lamp.userData.own=true;shell.add(lamp)
  }else lamp=null
  things=layout.items.map((item,i)=>{
    const g=group(shell,item.x,0,item.z,item.r*Math.PI/2),{w:width,d}=bounds(item),spec=catalog[item.t]
    furniture(g,item.t);batch(g);g.userData.i=i;g.userData.t=item.t
    if(!spec.flat)w.solids.push(solid(item.x,item.z,width,d,spec.h))
    return g
  })
}
function changed(){
  build();dirty=true
  clearTimeout(timer);timer=setTimeout(save,600)
}
function save(){
  clearTimeout(timer);timer=null
  if(visitor)return
  if(dirty&&status==='ready'&&opts){opts.save(layout);dirty=false}
  else if(dirty&&status==='ready')send({save:layout})
}
function act(fn){
  undo.push(JSON.stringify(layout));if(undo.length>60)undo.shift()
  fn();changed()
}
function setGhost(t){
  if(ghost)dispose(ghost)
  holding=t;ghost=null;turn=0
  if(t){ghost=group(w.root);ghost.visible=false;furniture(ghost,t);ghost.userData.item=null}
}
function setDesign(on){
  if(on&&robe.on)return
  if(on&&status!=='ready')return w.toast('Opening your flat')
  if(on===design)return
  design=on;selected=null;drag=null
  if(on){
    stand={x:w.p.x,y:w.p.y,z:w.p.z,a:w.p.a}
    if(document.pointerLockElement)document.exitPointerLock()
    w.keys.clear();addEventListener('keydown',designKey,true)
  }else{removeEventListener('keydown',designKey,true);save()}
  document.body.classList.toggle('apt-on',on)
  build();setGhost(null)
}
function rotateIt(){
  if(holding)return turn=(turn+1)%4
  if(selected==null)return
  const next=rotate(layout.items[selected],rm)
  if(!canPlace(next,layout.items.filter((o,i)=>i!==selected),rm))return w.toast('No room to turn it')
  act(()=>{layout.items[selected]=next})
}
function remove(){
  if(selected==null)return w.toast('Select an item first')
  const i=selected;selected=null
  act(()=>layout.items.splice(i,1))
}
function undoLast(){
  if(!undo.length)return w.toast('Nothing to undo')
  layout=JSON.parse(undo.pop());selected=null;changed()
}
const turnView=s=>{yaw+=s*Math.PI/2}
function designKey(e){
  const k=e.code
  if(!design||document.querySelector('dialog[open]')||['KeyX','KeyH','KeyM','KeyV','KeyC'].includes(k))return
  e.stopPropagation()
  if(e.repeat)return
  if(k==='KeyR')rotateIt()
  else if(k==='Delete'||k==='Backspace')remove()
  else if(k==='KeyZ')undoLast()
  else if(k==='KeyQ'||k==='KeyE')turnView(k==='KeyQ'?1:-1)
  else if(k==='Escape'){if(holding)setGhost(null);else if(selected!=null)selected=null;else setDesign(false)}
  else if(k==='KeyB'||k==='Enter')setDesign(false)
  else return
  e.preventDefault()
}
// Where the pointer meets the floor, and which item it is on.
function aim(e){
  if(!cam)return null
  pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1)
  ray.setFromCamera(pointer,cam)
  return ray.ray.intersectPlane(ground,new T.Vector3())
}
function itemAt(){
  for(const hit of ray.intersectObjects(things,true)){
    let o=hit.object
    while(o&&o.userData.i==null)o=o.parent
    if(o)return o.userData.i
  }
  return null
}
function down(e){
  if(!e.isPrimary)return
  const hit=aim(e)
  if(!hit)return
  ui.pad.setPointerCapture(e.pointerId)
  if(holding){
    const item=snap(holding,turn,hit.x,hit.z,rm)
    if(layout.items.length>=maxItems)return w.toast('The flat is full · '+maxItems+' items')
    if(!canPlace(item,layout.items,rm))return w.toast('No room there')
    act(()=>layout.items.push(item))
    selected=layout.items.length-1;setGhost(null)
    return
  }
  selected=itemAt()
  if(selected!=null){
    const item=layout.items[selected]
    drag={i:selected,dx:hit.x-item.x,dz:hit.z-item.z,item}
  }
}
function moved(e){
  const hit=aim(e)
  if(!hit)return
  if(ghost){
    const item=ghost.userData.item=snap(holding,turn,hit.x,hit.z,rm)
    ghost.visible=true;ghost.position.set(item.x,0,item.z);ghost.rotation.y=turn*Math.PI/2
  }
  if(drag){
    const old=layout.items[drag.i]
    drag.item=snap(old.t,old.r,hit.x-drag.dx,hit.z-drag.dz,rm)
    things[drag.i].position.set(drag.item.x,0,drag.item.z)
  }
}
function up(){
  if(!drag)return
  const {i,item}=drag,old=layout.items[i]
  drag=null
  if(item.x===old.x&&item.z===old.z)return
  if(canPlace(item,layout.items.filter((o,j)=>j!==i),rm))act(()=>{layout.items[i]=item})
  else{things[i].position.set(old.x,0,old.z);w.toast('No room there')}
}
function colour(name,value,final){
  if(!/^#[0-9a-f]{6}$/i.test(value)||!design)return
  if(final){
    const before=colour.before||JSON.stringify(layout)
    colour.before=null
    layout[name]=value
    if(before!==JSON.stringify(layout)){undo.push(before);changed()}
  }else{
    colour.before||=JSON.stringify(layout)
    layout[name]=value;build()
  }
}
// B1624: the server charges the key's price when it makes the flat (the door only checks the cash).
function claim(){
  if(buying)return
  buying=true;send({buy:true})
}
export function enter(world,o=null){
  // B871: a visit to someone's Korter 62 comes with its owner's furniture (homelock.js), not this browser's flat.
  if(!o&&pending){const g=pending;o={guest:true,id:korter,title:'Korter 62 · '+(g.host||'')+' kodu',load:()=>validLayout(g.layout)||fresh()}}
  pending=null
  visitor=!!o?.guest;lockId=visitor?null:o?(validHome(o.id)?o.id:null):korter
  opts=o;rm=o?.room||room
  w=world;layout=o?o.load():fresh();status=o?'ready':'loading';flat=null;design=false;holding=null;selected=null;drag=null;undo=[];dirty=false;buying=false
  yaw=turned=0;distance=Math.max(8,Math.min(22,1.3*Math.max(rm.width,rm.depth)));seen=w.net.apartment;netId=w.net.id;cam=null;shell=null
  w.warp(rm.spawn.x,rm.spawn.z)
  build()
  plate=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.45,depthWrite:false}))
  plate.userData.own=true;plate.visible=false;w.root.add(plate)
  ui=panel({design:()=>setDesign(true),pick:t=>{selected=null;setGhost(holding===t?null:t)},rotate:rotateIt,remove,undo:undoLast,
    turn:()=>turnView(1),done:()=>setDesign(false),floor:f=>{if(layout.floor!==f)act(()=>{layout.floor=f})},colour})
  ui.pad.addEventListener('pointerdown',down)
  ui.pad.addEventListener('pointermove',moved)
  ui.pad.addEventListener('pointerup',up)
  ui.pad.addEventListener('pointercancel',up)
  ui.pad.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(8,Math.min(22,distance+e.deltaY*.01))},{passive:false})
  robe=wardrobe(w,rm)
  asked=performance.now()
  doorNet=null;guestNet=w.net.id
  if(!o)send({})
}
// B912: place one item from code (tests and the agency's furnished homes), with the same checks as a click.
export function place(t,x,z,r=0){
  const item=snap(t,r,x,z,rm)
  if(status!=='ready'||!catalog[t]||layout.items.length>=maxItems||!canPlace(item,layout.items,rm))return false
  act(()=>layout.items.push(item));return true
}
export const items=()=>layout?.items.map(o=>({...o}))||[]
// Players in other flats share the room ID but not the flat.
// B871: with a home's tag (homelock.js) those who share it are in, owner and visitors alike.
export const hidden=q=>{const t=door()?.homeTag();return t?q.home!==t:opts?true:!!flat&&q.flat!==flat}
export function key(k){if(k==='KeyB'&&!visitor)setDesign(!design)}
// The design view looks down at the floor plan from one of four corners.
export function view(camera){
  cam=camera
  if(!design)return robe.view(camera)
  const pitch=1.02,a=turned+Math.PI/4
  camera.position.set(Math.sin(a)*Math.cos(pitch)*distance,Math.sin(pitch)*distance,Math.cos(a)*Math.cos(pitch)*distance)
  camera.lookAt(0,0,0)
  return true
}
function reply(a){
  if(a.flat)flat=a.flat
  if(a.op==='open'&&status==='loading'){
    layout=a.layout||fresh();build()
    if(a.layout)status='ready'
    else claim()
  }else if(a.op==='buy'){
    buying=false
    if(a.error||!a.layout){status='none';return w.toast(a.error||'Could not open your flat')}
    if(status!=='ready')w.toast('Your own flat · B to design it')
    status='ready';layout=a.layout;build()
  }else if(a.op==='save'){
    if(a.error)w.toast('Not saved · '+a.error)
    else if(!timer)dirty=false
  }else if(a.error)w.toast(a.error)
}
export function tick(dt){
  const a=w.net.apartment
  if(a&&a!==seen){seen=a;reply(a)}
  // After a reconnect the new socket learns the key again, and unsaved changes go out.
  if(!opts&&w.net.online&&(w.net.id!==netId||status==='loading'&&performance.now()-asked>3000)){
    netId=w.net.id;asked=performance.now()
    send(dirty&&status==='ready'?{save:layout}:{})
  }
  // B871: the server learns which home this is once it is open here (Korter 62: after its key, above), and again after
  // a reconnect; a visit ends with the connection it was granted on.
  if(lockId&&status==='ready'&&w.net.online&&w.net.id!==doorNet){doorNet=w.net.id;door()?.entered(lockId)}
  if(visitor&&w.net.id!==guestNet){guestNet=w.net.id;w.toast('Ühendus katkes · külaskäik lõppes');w.leave?.()}
  ui.show({ready:status==='ready'&&!design&&!visitor,holding,layout})
  turned+=(yaw-turned)*toward(linearRate(8),dt) // B1052
  if(design){
    Object.assign(w.p,stand);w.p.moving=false
    const item=drag?drag.item:holding?ghost?.userData.item:layout.items[selected]
    plate.visible=!!item
    if(item){
      const {w:width,d}=bounds(item),others=drag?layout.items.filter((o,j)=>j!==drag.i):layout.items
      plate.scale.set(width,.03,d);plate.position.set(item.x,.02,item.z)
      plate.material.color.set(!drag&&!holding?0xffca28:canPlace(item,others,rm)?0x23ed91:0xff334a)
    }
    return 'Design · pick furniture, click the floor to place · drag to move · R rotate · Del delete · Z undo · Q/E turn · B done'
  }
  plate.visible=false
  robe.tick()
  const shut=lockId?door()?.locked(lockId)??true:true
  lamp?.material.color.setHex(shut?0xd03030:0x2fbf5a)
  if(robe.on)return 'Riidekapp · vali riided · Enter kinnita · Esc loobu'
  if(status==='none'){
    w.prompt('E','Try again',claim)
    return 'Your flat could not be opened · X leave'
  }
  if(status==='loading')return 'Opening your flat · X leave'
  if(visitor){
    const seat=layout.items.find(o=>['sofa','armchair'].includes(o.t)&&w.distance(o)<1.7)
    if(seat)w.prompt('E','Istu',()=>w.toast('Mõnus'))
    return 'Külas · '+opts.title+' · vaata ringi · X lahku'
  }
  // B871: the door's lock, from inside by the door.
  if(lockId&&w.distance(doorAt())<1.4){
    w.prompt('E',shut?'Ava uks lukust · külalised pääsevad sisse':'Lukusta uks',()=>door()?.setLock(lockId,!shut))
    return (opts?opts.title:'Korter 62')+' · '+(shut?'🔒 uks on lukus · keegi teine sisse ei pääse':'🔓 uks on lahti · külalised pääsevad sisse')+' · X leave'
  }
  const rest=layout.items.find(o=>['sofa','armchair','bed'].includes(o.t)&&w.distance(o)<1.7)
  // B858: the wardrobe opens the clothes panel; its centre is a metre from the front of it.
  const robeAt=layout.items.find(o=>o.t==='wardrobe'&&w.distance(o)<1.6)
  // B862: the kitchen counter or stove opens the baking panel (pantry.js sets w.bake).
  const cook=layout.items.find(o=>(o.t==='counter'||o.t==='stove')&&w.distance(o)<1.4)
  if(robeAt)w.prompt('E','Riidekapp',()=>robe.open(robeAt))
  else if(cook)w.prompt('E','Küpseta',()=>w.bake('kitchen'))
  else if(rest)w.prompt('E',rest.t==='bed'?'Nap':'Sit down',()=>{w.stats.health=Math.min(100,w.stats.health+10);w.toast(rest.t==='bed'?'Rested':'Comfy')})
  return (opts?opts.title:'Your flat')+(lockId?' · '+(shut?'🔒 lukus':'🔓 lahti'):'')+' · '+layout.items.length+' items · B design · X leave'
}
export const canDress=()=>!!w&&!design&&!robe.on
export function exit(){
  if(design){removeEventListener('keydown',designKey,true);design=false}
  robe.close(false)
  save();ui.remove();clearTimeout(timer);door()?.left()
  w=layout=shell=things=plate=ghost=ui=cam=stand=drag=robe=opts=lamp=lockId=null;rm=room;visitor=false
}
