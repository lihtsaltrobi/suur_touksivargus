// B1561: Lapitalu, the plot farm in Kiili vald (farm-rules.js; the server keeps the sets, server/farm.mjs). Four plot
// sets side by side, each three field beds and two spots on a bench in the glasshouse. E at a free set's post takes
// it (free, one per player); E at your own bed does the next step: dig it up, sow, water, harvest. Crops grow on the
// city clock and in stages you can see; everyone sees everyone's beds. The harvest goes to the pantry (sahver).
import {T,group,box,cyl,orb,spire,sign,dispose} from './art.js'
import {joinSigns} from './prims-art.js'
import {clearings,floors} from './clearings.js'
import {crops,sets,beds,fieldBeds,middle,world,local,glass,bedAt,postAt,signAt,bedNear,postNear,kindOf,stageOf,dry,next,
  status,label,progress,pct,site} from './farm-rules.js'
import {stealable,stealLabel} from './farm-events-rules.js'
import {stock} from './pantry.js'
import {ingredients} from './bake-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,onSetup,testApi,ask,p,w,net,ui,town,outside,distance,floor,afar} from './game.js'
import {releaseMouse} from './input.js'
import {clearGlass,ORDER} from './clear-glass.js' // B1245

// No benches or scooters on the beds, and no trees: every tile the cleared circle touches keeps it.
const clear=[middle.x,middle.z,24] // B1562: wide enough for the paddock, the barn and the Loomaturg stall
clearings.push(clear)
floors.push(t=>{if(Math.abs(t.x-middle.x)<150+clear[2]&&Math.abs(t.z-middle.z)<150+clear[2])t.keep.push(clear)})
mapMarks.push({x:middle.x,z:middle.z,color:0x6b8e23,icon:'T',label:'Lapitalu · põllulapid, Kiili vald'})

let view=null,mine=-1,offset=0,asked=0,pending=0,root=null,drawn=[],names=[],got=null,lastError=''
const now=()=>net.now()+offset
const here=()=>p.room==='city'&&!w.game&&distance(middle)<260
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry

// ---- The crops, low-poly, one look per stage (0 sown … 4 ripe), on a bed w×d (field) or one spot (glass).
const leaf=0x4f9a3a,dark=0x2f6e2a,pale=0x9cc96b,stem=0x5a8a35
function plants(k,s,w,d){
  const g=new T.Group()
  const grid=(cols,rows,f)=>{for(let a=0;a<cols;a++)for(let b=0;b<rows;b++)f((a-(cols-1)/2)*w/cols,(b-(rows-1)/2)*d/rows,a+b)}
  if(s===0){grid(4,2,(x,z)=>box(g,0x4a3424,x,.02,z,.5,.05,.12));return g}
  if(k==='kartul'){
    const r=[0,.18,.32,.42,.42][s]
    grid(4,2,(x,z,i)=>{
      orb(g,s===4?0x9a9a3a:i%2?leaf:dark,x,r*.7,z,r*1.5,r*1.2,r*1.5)
      if(s===3)for(let j=0;j<3;j++)orb(g,j%2?0xffffff:0xb9a3e0,x+(j-1)*.12,r*1.35,z,.07,.07,.07)
      if(s===4)for(let j=0;j<2;j++)orb(g,0xc8a46a,x+(j?.22:-.18),.06,z+.22,.16,.12,.14)
    })
  }else if(k==='porgand'){
    const h=[0,.12,.22,.32,.36][s]
    grid(6,2,(x,z,i)=>{
      for(let j=0;j<3;j++)spire(g,i%2?leaf:pale,x+(j-1)*.07,h*.6,z,.07,h*1.2,.07).rotation.z=(j-1)*.35
      if(s===4)spire(g,0xe8781e,x,.04,z,.12,.14,.12).rotation.x=Math.PI
    })
  }else if(k==='kapsas'){
    const r=[0,.18,.32,.4,.45][s]
    grid(3,1,(x,z)=>{
      for(let j=0;j<5;j++){const a=j/5*Math.PI*2;orb(g,j%2?leaf:dark,x+Math.sin(a)*r*.6,r*.3,z+Math.cos(a)*r*.5,r*.9,r*.35,r*.9)}
      if(s>=3)orb(g,s===4?0xc9e3a0:pale,x,r*.55,z,r*1.15*(s===4?1:.7),r*(s===4?1:.7),r*1.15*(s===4?1:.7))
    })
  }else if(k==='tomat'){
    const h=[0,.35,.8,1.2,1.3][s]
    cyl(g,0xb08a5a,.25,.75,0,.03,1.5,.03) // the stake
    cyl(g,stem,0,h/2,0,.04,h,.04)
    for(let j=0;j<Math.max(2,s*2);j++)orb(g,j%2?leaf:dark,(j%2?.14:-.14),h*(.3+.7*j/Math.max(2,s*2)),(j%3-1)*.08,.24,.14,.2)
    if(s===3)for(let j=0;j<3;j++)orb(g,j?0x8cc04a:0xf2d531,(j-1)*.15,h*.6,.12,.08,.08,.08)
    if(s===4)for(let j=0;j<5;j++)orb(g,0xd8342b,(j%3-1)*.15,h*(.35+.12*j),.14,.13,.13,.13)
  }else{ // kurk: a vine up a string to the roof
    const h=[0,.3,.8,1.3,1.4][s]
    cyl(g,0xe8e2cf,0,.9,0,.01,1.8,.01)
    cyl(g,stem,0,h/2,0,.03,h,.03)
    for(let j=0;j<Math.max(2,s*2);j++)orb(g,j%2?leaf:dark,(j%2?.16:-.16),h*(.25+.75*j/Math.max(2,s*2)),0,.28,.22,.1)
    if(s===3)for(let j=0;j<3;j++)orb(g,0xf2d531,(j-1)*.14,h*.55,.1,.07,.07,.07)
    if(s===4)for(let j=0;j<3;j++)cyl(g,0x3f7a2a,(j-1)*.16,h*(.35+.15*j),.12,.07,.32,.07)
  }
  return g
}

// ---- The farm: field beds with posts, the glasshouse with its benches, the name board. Plants are rebuilt when a
// bed's look changes.
const wood=0x8b6a43,soilWet=0x3d2a1e,soilDry=0x7a5a3c,grass=0x6f9a45,white=0xe8ecef
// B2318: the panes are one sheet, one draw. tris: the corners of its triangles.
function pane(tris,x,y,z,w,h,a=0,tilt=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,a,0,'YXZ')).setPosition(x,y,z),at=(u,v)=>new T.Vector3(u*w/2,v*h/2,0).applyMatrix4(m).toArray()
  tris.push(...at(-1,1),...at(-1,-1),...at(1,1),...at(-1,-1),...at(1,-1),...at(1,1))
}
function house(g){
  const {x0,x1,z0,z1,h,ridge,door}=glass,xc=(x0+x1)/2,zc=(z0+z1)/2,W=x1-x0,D=z1-z0
  const gh=group(g,0,0,0);gh.name='Kasvuhoone'
  box(gh,0xb7ada0,xc,.03,zc,W,.06,D) // gravel floor
  // The frame: posts along the long walls, eave rails, the ridge and the rafters.
  for(let x=x0;x<=x1+.01;x+=2.5)for(const z of [z0,z1]){box(gh,white,x,h/2,z,.08,h,.08);cyl(gh,white,x,(h+ridge)/2,(z+zc)/2,.06,Math.hypot(D/2,ridge-h)+.05,.06).rotation.x=(z<zc?1:-1)*Math.atan2(D/2,ridge-h)}
  for(const z of [z0,z1])box(gh,white,xc,h,z,W,.08,.08)
  box(gh,white,xc,ridge,zc,W,.08,.08)
  for(const x of [x0,x1])for(const z of [zc-door/2,zc+door/2])box(gh,white,x,h/2,z,.08,h,.08)
  // Glass: the long walls, the ends either side of the door, the roof slopes and the gables.
  const tris=[]
  for(const z of [z0,z1])pane(tris,xc,h/2,z,W,h)
  const side=(D-door)/2,slope=Math.hypot(D/2,ridge-h),tilt=Math.atan2(ridge-h,D/2)
  for(const x of [x0,x1])for(const s of [-1,1])pane(tris,x,h/2,zc+s*(door+side)/2,side,h,Math.PI/2)
  for(const s of [-1,1])pane(tris,xc,(h+ridge)/2,zc+s*D/4,W,slope,0,-s*(Math.PI/2-tilt))
  for(const x of [x0,x1])tris.push(x,h,z0,x,h,z1,x,ridge,zc)
  const sheet=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(tris,3));sheet.computeVertexNormals()
  const panes=new T.Mesh(sheet,clearGlass(true));panes.renderOrder=ORDER;gh.add(panes)
  // The benches along the north and south walls.
  for(const z of [z0+.8,z1-.8]){
    box(gh,wood,xc,.78,z,W-1.2,.08,1.2)
    for(let x=x0+.8;x<=x1-.7;x+=2.2)for(const dz of [-.5,.5])box(gh,wood,x,.38,z+dz,.08,.76,.08)
  }
  return gh
}
function build(){
  const g=group(outside,middle.x,floor(middle.x,middle.z),middle.z)
  g.name='Lapitalu'
  for(let i=0;i<sets;i++){
    for(let k=0;k<beds;k++){const b=bedAt(i,k),o=group(g,b.x,0,b.z);o.name='Peenar'+i+'-'+k}
    const q=postAt(i),post=group(g,q.x,0,q.z);post.name='Post'+i
    box(post,wood,0,.6,0,.1,1.2,.1)
  }
  house(g)
  const s=group(g,signAt.x,0,signAt.z)
  for(const x of [-1,1])box(s,wood,x,.9,0,.1,1.8,.1)
  sign(s,site.name+' · põllulapid',0,1.5,.06,2.4,.42,'#3f5d2a','#f4ffe8')
  sign(s,'Võta oma lapp posti juures (tasuta)',0,1.08,.06,2.4,.26,'#f4ead4','#3f3020')
  joinSigns(s)
  sign(g,site.name,0,4.6,0,1.8,.5,'#3f5d2a','#f4ffe8',true)
  return g
}
const setName=i=>view?.sets?.[i]?.name||''
// Soil colour and the plant model follow each bed; the post carries its holder's name.
function show(){
  const t=now()
  for(let i=0;i<sets;i++){
    const nm=i===mine?'Sinu lapp':setName(i)||'Vaba lapp · '+(i+1)
    if(names[i]!==nm){
      names[i]=nm
    }
    for(let k=0;k<beds;k++){
      const q=view?.sets?.[i]?.beds?.[k]??null,b=bedAt(i,k)
      const key=q===null?'-':!q.k?'t':q.k+stageOf(q,t)+(dry(q,t)?'d':'w')
      const id=i*beds+k
      if(drawn[id]===key)continue
      drawn[id]=key
      const o=root.getObjectByName('Peenar'+i+'-'+k)
      for(const n of ['Muld','Taim'])o.getObjectByName(n)&&dispose(o.getObjectByName(n))
      const y=b.glass?.82:0,color=q===null?(b.glass?soilDry:grass):q.k&&!dry(q,t)?soilWet:soilDry
      box(o,color,0,y+.08,0,b.w,q===null&&!b.glass?.06:.16,b.d).name='Muld'
      if(q?.k){const m=plants(q.k,stageOf(q,t),b.w,b.d);m.position.y=y+.16;m.name='Taim';o.add(m)}
    }
  }
  nameBoards()
}
// The names on the posts, in one draw (B2318): made anew when one changes or the ground under a post is known better.
let boards=null,said=''
function nameBoards(){
  const ys=names.map((_,i)=>root.getObjectByName('Post'+i).position.y),key=names.map((n,i)=>n+'/'+ys[i].toFixed(2)+(i===mine?'m':setName(i)?'s':'')).join('|')
  if(key===said)return
  said=key;if(boards)dispose(boards)
  boards=group(root,0,0,0);boards.name='Sildid'
  names.forEach((n,i)=>{const q=postAt(i);sign(boards,n,q.x,ys[i]+1.32,q.z+.07,1.5,.3,i===mine?'#3f5d2a':setName(i)?'#5d4630':'#888888','#ffffff')})
  joinSigns(boards)
}
// Each bed and post stands on the ground under it (the farmyard is not quite flat).
function settle(){
  if(!town.current?.(middle.x,middle.z))return
  const base=floor(middle.x,middle.z)
  root.position.y=base
  for(let i=0;i<sets;i++){
    for(let k=0;k<fieldBeds;k++){const b=bedAt(i,k),q=world(b.x,b.z);root.getObjectByName('Peenar'+i+'-'+k).position.y=floor(q.x,q.z)-base}
    const o=postAt(i),q=world(o.x,o.z);root.getObjectByName('Post'+i).position.y=floor(q.x,q.z)-base
  }
  if(names.length)nameBoards()
}

// ---- Talking to the server.
// B1562: the animals (farm-animals.js) read the same sets and hear the same answers.
// B1563: the machines (farm-machines.js) too; ready() says whether a step may go now (no answer is awaited).
// B1565: postItems: functions (i)=>[[label, run, off]…] for the own post's menu (farm-events.js: guards, PÕRIA).
export const lapitalu={get view(){return view},get mine(){return mine},get root(){return root},now,send,setName:i=>setName(i),hear:[],
  ready:()=>net.now()>=pending,look:()=>look(),postItems:[]}
function receive(m){
  for(const f of lapitalu.hear)f(m)
  if(Array.isArray(m.sets)){view={sets:m.sets,bales:Array.isArray(m.bales)?m.bales:[]};mine=Number.isInteger(m.mine)?m.mine:-1;if(Number.isFinite(m.at))offset=m.at-net.now();pending=0;if(root)show()}
  if(m.error){lastError=m.error;toast(m.error);pending=0}
  if(m.got){
    got=m.got
    const n=m.got.n,c=m.got.crop
    if(ingredients[c])stock(c,n)
    sound.ping()
    toast('+'+n+' '+(ingredients[c]?.name||c)+' sahvrisse · küpseta korteri köögis')
  }
}
function look(){if(!net.online||net.now()<asked)return;asked=net.now()+10000;net.send({farm:{view:true}})}
function send(o){
  if(net.now()<pending)return
  pending=net.now()+2500;sound.blip()
  net.send({farm:o})
}
function sowMenu(k){
  releaseMouse()
  const kind=kindOf(k),list=Object.entries(crops).filter(([,c])=>c.where===kind)
  ui.choose(kind==='glass'?'Kasvuhoone':'Põld','Mida külvata?',[
    ...list.map(([id,c])=>[c.name+' · kasvab '+(c.grow/1440).toFixed(1).replace('.0','').replace('.',',')+' päeva',()=>send({sow:k,crop:id})]),
    ['Sulge',()=>{}],
  ],{here:true})
}
function step(k){
  const q=view.sets[mine].beds[k],t=now(),s=next(q,k,t)
  if(s==='till')send({till:k})
  else if(s==='sow')sowMenu(k)
  else if(s==='water')send({water:k})
  else if(s==='harvest')send({harvest:k})
  else toast(status(q,k,t)+' · muld on veel märg')
}
function leave(i){
  releaseMouse()
  ui.choose('Põllulapp '+(i+1),'Kui loobud, jääb lapp tühjaks, peenrad kaovad ja sinu loomad lähevad tagasi Loomaturule.',[['Loobu põllulapist',()=>send({release:true})],['Jää',()=>{}]],{here:true})
}
// B1565: the own post's menu: what farm-events.js offers (guards, PÕRIA), then giving the set up.
function postMenu(i){
  const items=lapitalu.postItems.flatMap(f=>f(i))
  if(!items.length)return leave(i)
  releaseMouse()
  ui.choose('Sinu põllulapp '+(i+1),'Mida teha?',[...items,['Loobu põllulapist…',()=>leave(i)],['Sulge',()=>{}]],{here:true})
}

onFrame(487.6,()=>{
  const on=here()
  if(root)root.visible=on
  if(!on)return afar(distance(middle),260)
  root??=build()
  if(!view)look()
  if(performance.now()-(root.userData.at||0)>1000){root.userData.at=performance.now();settle();show()}
})
onPrompt(259.61,()=>{
  if(!free()||!root?.visible||!view||distance(middle)>24)return false
  const q=local(p),i=postNear(q)
  if(i>=0){
    if(i===mine)return ask('E','Sinu põllulapp '+(i+1),()=>postMenu(i))
    if(!setName(i))return mine<0?ask('E','Võta põllulapp '+(i+1)+' (tasuta)',()=>send({claim:i})):ask('E','Vaba põllulapp · sul on juba üks',()=>{})
    return ask('E',setName(i)+' põllulapp',()=>{})
  }
  const at=bedNear(q)
  if(!at)return false
  const [s,k]=at,bed=view.sets[s].beds[k],t=now()
  if(s!==mine){
    if(!setName(s)&&mine<0)return ask('E','Võta põllulapp '+(s+1)+' (tasuta)',()=>send({claim:s}))
    // B1565: another's ripe crop: the thief's E (farm-events.js hears the loot).
    if(setName(s)&&stealable(bed,t))return ask('E',stealLabel(bed)+' · '+setName(s)+' peenar',()=>send({steal:[s,k]}))
    return ask('E',(setName(s)?setName(s)+' · ':'Vaba lapp · ')+status(bed,k,t),()=>{})
  }
  const n=next(bed,k,t)
  return ask('E',(n==='wait'?'':label(k,n)+' · ')+status(bed,k,t),()=>step(k))
})
onSetup(()=>{net.onFarm=receive})

// Test hooks: world spots, the server's sets, steps without the menu and the farm clock moved forward (test servers).
testApi({farm:{middle,world,
  bed:(i,k)=>{const b=bedAt(i,k),q=b.glass?b.stand:b;return world(q.x,q.z)},post:i=>{const q=postAt(i);return world(q.x,q.z)},
  get view(){return view},get mine(){return mine},get got(){return got},get error(){return lastError},get built(){return !!root},prompt:()=>G.action?.label,
  now,status:(i,k)=>status(view?.sets?.[i]?.beds?.[k]??null,k,now()),progress:(i,k)=>pct(progress(view?.sets?.[i]?.beds?.[k],now())),
  look(){asked=0;look()},send(o){pending=0;send(o)},skip(min){net.send({farm:{skip:min}})}}})
