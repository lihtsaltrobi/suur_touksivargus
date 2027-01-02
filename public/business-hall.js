// B2086: the Tõuksihall by Põhja puiestee (business-rules.js hall): a gate with a workshop behind it on the wall of a real metal
// hall, the sign of the player's own firm over it, a board with the others' and the rack where what the server knows is seen: the
// scooters that are ready, held together with tape or broken. And the firm's scooters in the street: they stand while they are let
// out and lie about when their batteries are empty; one that gets a new battery rides home by itself. Everybody sees their own.
import {T,group,box,cyl,lit,sign,batch,dispose,vehicle} from './art.js'
import {LAMP,SIGN} from './lit-rules.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {hall,atHall,spotOf,outside as abroad,places,pickReach,rates,todo} from './business-rules.js'
import {drawSign,colourOf} from './crew-art.js'
import {view,firms,front as other,changed,live,load,left,send,show} from './business.js'
import {rider,onDeck} from './business-people.js'
import {mapMarks,toast} from './hud.js'
import {onFrame,onPrompt,testApi,ask,p,w,net,town,outside} from './game.js'

const steel=0x4b545c,dark=0x20262b,yellow=0xffca28,concrete=0x8d8f8c,wood=0x9a7048,rubber=0x1c1c1e
const wall=-1.1,cos=Math.cos(hall.a),sin=Math.sin(hall.a),at=(u,v)=>({x:hall.x+u*cos+v*sin,z:hall.z-u*sin+v*cos})
const rackAt=i=>({u:4.6+i*.86,v:-.15}),width=rates.most*.86
mapMarks.push({x:hall.x,z:hall.z,color:0x8fd6ff,icon:'Ä',label:hall.name+' · oma äri'})

// ---- What always stands there, by the tile that holds it.
floors.push(t=>{
  if(Math.round(hall.x/300)*300!==t.x||Math.round(hall.z/300)*300!==t.z)return
  const {x,z}=hall,base=t.height(x,z),g=group(t.g,x,base,z,hall.a),low=(u,v)=>{const q=at(u,v);return t.height(q.x,q.z)-base}
  const block=(u,v,w,d,h)=>{const q=at(u,v);t.solids.push(solid(q.x,q.z,w,d,base+h,hall.a))}
  for(const u of [-7,0,7,14]){const q=at(u,1.5);t.keep.push([q.x,q.z,5.5])}
  // The gate: a dark workshop with its lamps on behind an opening, painted steel round it.
  box(g,dark,0,1.75,wall+.06,5,3.7,.1)
  for(const [u,w_] of [[-1.2,1.7],[1.35,1.3]]){lit(g,0xffe2ae,LAMP,u,3.05,wall+.14,w_,.07,.05)}
  box(g,0x3a444c,0,.95,wall+.13,4.6,1.7,.04);box(g,wood,-.6,.98,wall+.2,2.6,.1,.18);box(g,steel,-.6,.5,wall+.18,2.4,.86,.1)
  for(let i=0;i<5;i++)box(g,[0xc9473b,0xd8dde0,0x3f7fb5,yellow,0xd8dde0][i],-1.6+i*.42,1.9+(i%2)*.1,wall+.17,.08,.42,.03)
  for(let i=0;i<3;i++)cyl(g,rubber,1.5,.18+i*.17,wall+.26,.5,.15,.3)
  lit(g,0x7ff0b0,SIGN,1.5,1.6,wall+.17,.7,.42,.03)
  for(const u of [-2.65,2.65]){box(g,yellow,u,1.85,wall+.25,.3,3.9,.4);for(let i=0;i<4;i++)box(g,dark,u,.45+i*.95,wall+.46,.31,.36,.01);block(u,wall+.3,.4,.6,3.8)}
  box(g,steel,0,3.75,wall+.3,5.6,.5,.5);box(g,concrete,0,low(0,.4)-.05,wall+1.1,5.6,.16,2)
  // The rack along the wall: a rail with a charging post for each and a roof over it.
  const mid=rackAt((rates.most-1)/2).u
  box(g,steel,mid,.98,wall+.35,width,.09,.09);box(g,steel,mid,.45,wall+.35,width,.07,.07)
  for(let i=0;i<rates.most;i++){const {u}=rackAt(i);box(g,0x2d8f6a,u,.75,wall+.3,.16,.9,.16);lit(g,0xbff5d8,SIGN,u,1.23,wall+.39,.1,.08,.02)}
  box(g,0x39454d,mid,2.62,wall+.95,width+.5,.1,2.1);box(g,yellow,mid,2.62,wall+2.02,width+.5,.16,.05)
  for(const u of [mid-width/2,mid,mid+width/2]){cyl(g,steel,u,1.3+low(u,.8)/2,wall+1.9,.12,2.7-low(u,.8),.12);block(u,wall+1.9,.25,.25,2.6)}
  lit(g,0xffe2ae,LAMP,mid,2.55,wall+1,width*.8,.04,.08)
  // The board of the firms, a bench, crates of batteries.
  box(g,wood,-6.6,2.1,wall+.1,3.3,2.5,.1);box(g,0x233038,-6.6,2.1,wall+.16,3.1,2.3,.04)
  sign(g,'SIIN TEGUTSEVAD',-6.6,3.03,wall+.2,2.8,.34,'#233038','#ffca28')
  box(g,wood,-9.7,.5+low(-9.7,0),wall+.5,1.9,.1,.5);for(const u of [-10.5,-8.9])box(g,steel,u,.24+low(u,0),wall+.5,.08,.5,.45)
  for(let i=0;i<5;i++)box(g,i%2?0x2d8f6a:0x3f7fb5,-3.6-(i%3)*.05-(i>2?.1:0),.2+(i>2?.4:0)+low(-3.6,0),wall+.4+(i%3)*.44,.6,.38,.4)
  batch(g)
})

// ---- The firm's own sign and the names on the board: canvases, drawn again when they change.
export function picture(W,H){const c=document.createElement('canvas');c.width=W;c.height=H;const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return {c:c.getContext('2d'),map,W,H}}
let front=null
export const letters=(c,s,x,y,most,size,ink,align='left')=>{
  do{c.font='1000 '+size+'px DM, Arial';size-=2}while(size>12&&c.measureText(s).width>most)
  c.fillStyle=ink;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)
}
const firm=()=>view||other
function paint(){
  if(!front)return
  const {big,list}=front,{c,W,H}=big,view=firm() // one's own, or the one whose people are seen
  c.fillStyle='#172233';c.fillRect(0,0,W,H);c.fillStyle=view?colourOf(view.colour):'#ffca28';c.fillRect(0,H-14,W,14)
  if(view){drawSign(c,view.sign,view.colour,H*.47,H*.46,H*.38);letters(c,view.name,H*.95,H*.47,W-H*1.1,H*.6,'#ffffff')}
  else letters(c,'TÕUKSIHALL',W/2,H*.47,W*.9,H*.6,'#ffffff','center')
  big.map.needsUpdate=true
  const l=list.c;l.fillStyle='#233038';l.fillRect(0,0,list.W,list.H)
  if(!firms.length)letters(l,'Ole esimene',list.W/2,list.H/2,list.W*.8,54,'#ffffff','center')
  firms.slice(0,6).forEach((f,i)=>{const y=(i+.5)*list.H/6;drawSign(l,f.sign,f.colour,44,y,30);letters(l,f.name,92,y,list.W-110,46,'#ffffff')})
  list.map.needsUpdate=true
}
// B2087: the equipment one has bought, each in its own place before the hall.
const kitAt={big:[18.55,-.55],cart:[3.4,3],bench:[-4.4,1.9],corner:[-10,1.7]}
const kitArt={
  big(g){
    box(g,0x2b3138,0,1.05,0,1.15,2.1,.62);box(g,0x39454d,0,1.05,.3,1.02,1.94,.04)
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){box(g,yellow,-.32+i*.32,.36+j*.46,.33,.26,.34,.05);lit(g,j*3+i<9?0x7ff0b0:0xffb340,SIGN,-.32+i*.32,.36+j*.46+.1,.365,.12,.05,.02)}
    box(g,yellow,0,2.14,0,1.25,.1,.72)
  },
  cart(g){
    vehicle(group(g,0,0,0,Math.PI*.42),'Cargo',0xffca28)
  },
  bench(g){
    for(const u of [-.75,.75])for(const v of [-.22,.22])box(g,steel,u,.42,v,.08,.84,.08)
    box(g,wood,0,.87,0,1.8,.09,.62);box(g,0xc9473b,-.62,1.02,-.05,.42,.22,.26);box(g,0x2b3138,-.62,1.15,-.05,.3,.04,.05);box(g,steel,.3,.95,.1,.5,.05,.06);box(g,0xd8dde0,.1,.95,-.14,.34,.04,.05)
    const w=group(g,.62,1.22,0);w.rotation.x=Math.PI/2;cyl(w,rubber,0,0,0,.5,.08,.5);cyl(w,0xa7adb3,0,.01,0,.3,.09,.3)
    for(let i=0;i<4;i++)cyl(g,rubber,1.25,.07+i*.13,.05,.46,.12,.46)
  },
  corner(g){
    cyl(g,steel,0,1.2,0,.07,2.4,.07);cyl(g,0xc9473b,0,2.32,0,2.7,.1,2.7);cyl(g,0xf0ebe0,0,2.42,0,1.8,.12,1.8);cyl(g,0xc9473b,0,2.52,0,.9,.12,.9)
    cyl(g,wood,0,.7,0,1,.06,1);cyl(g,steel,0,.35,0,.1,.7,.1);cyl(g,0xd8dde0,.2,.85,.1,.2,.24,.2);box(g,0xd8dde0,.34,.88,.1,.1,.04,.04);for(const [x,z] of [[-.2,.2],[-.1,-.25]])cyl(g,0x3f7fb5,x,.78,z,.1,.12,.1)
    for(const [x,z] of [[-.95,.1],[.9,.35],[.1,-.95]]){cyl(g,0x3f7fb5,x,.45,z,.42,.07,.42);cyl(g,steel,x,.22,z,.07,.44,.07)}
  }
}
const flags=[] // the firm's colour on a scooter
function scooter(g,x,y,z,a,how){
  const view=firm()
  const o=group(g,x,y,z,a),turn=group(o),bike=vehicle(turn,'Bolt'),c=colourOf(view.colour);void bike
  box(turn,new T.Color(c).getHex(),0,.62,-.44,.2,.26,.05)
  if(how==='tape')for(const h of [.5,.72,.9])box(turn,0xc9ccd0,0,h,-.47,.12,.09,.12)
  if(how==='broken'||how==='flat'){turn.rotation.z=1.42;turn.position.y=.12}else turn.rotation.z=.09
  let tag=null // an empty battery beside it, standing on the floor
  if(how==='flat'){tag=group(o,.62,0,-.1,.5);box(tag,0x2b2f36,0,.2,0,.34,.4,.16);box(tag,0xee5f69,0,.06,.07,.26,.05,.04);for(const d of [0,Math.PI])sign(tag,'0%',0,.25,d?-.085:.085,.3,.17,'#ee5f69','#ffffff').rotation.y=d}
  return {o,turn,tag}
}
function rack(){
  for(const f of flags)dispose(f);flags.length=0
  if(!front||!firm())return
  const b=view?live():other,n=[...Array(b.good).fill('ok'),...Array(b.tape).fill('tape'),...Array(b.broken).fill('broken')]
  n.slice(0,rates.most).forEach((how,i)=>{
    const {u,v}=rackAt(i),q=at(u,v+(how==='broken'?.15:0)),y=town.height(q.x,q.z)
    flags.push(scooter(outside,q.x,y,q.z,hall.a+(how==='broken'?.5:0),how).o)
  })
  for(const k of b.kit)if(kitArt[k]){const [u,v]=kitAt[k],q=at(u,v),g=group(outside,q.x,town.height(q.x,q.z),q.z,hall.a);kitArt[k](g);batch(g);flags.push(g)}
}
function buildFront(){
  const y=town.height(hall.x,hall.z),g=group(outside,hall.x,y,hall.z,hall.a),big=picture(1024,192),list=picture(512,360)
  const plate=(pic,w_,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w_,h),new T.MeshStandardMaterial({map:pic.map,roughness:.8,emissive:0xffffff,emissiveMap:pic.map,emissiveIntensity:.35}));m.position.set(x,y,z);g.add(m);return m}
  box(g,dark,0,4.75,wall+.3,8.2,1.62,.3)
  const planes=[plate(big,8,1.5,0,4.75,wall+.47),plate(list,2.9,1.85,-6.6,1.93,wall+.2)]
  front={g,big,list,planes};painted=racked='';fresh()
}
function dropFront(){
  for(const f of flags)dispose(f);flags.length=0
  for(const m of front.planes){m.removeFromParent();m.material.map.dispose();m.material.dispose();m.geometry.dispose()}
  dispose(front.g);front=null
}

// ---- In the street.
const street=new Map(),leaving=[] // spot -> {o, turn, flat}
let streetKey=''
// The empty ones on both maps.
function marks(){
  for(let i=mapMarks.length-1;i>=0;i--)if(mapMarks[i].firm)mapMarks.splice(i,1)
  if(view?.out?.flat)for(const q of left())mapMarks.push({x:q.x,z:q.z,color:0xee5f69,icon:'0',label:'Tühi tõuks',firm:true})
}
function clearStreet(){for(const s of street.values())dispose(s.o);street.clear();streetKey=''}
// Gets a new battery and goes; whoever of the staff saw to it rides along.
function off(s,i){
  if(s.tag)s.tag.visible=false
  const r=rider(i);if(r){s.o.add(r);r.position.set(0,.2,.12);r.rotation.y=0;onDeck(r)}
  leaving.push({...s,t:0,a:Math.atan2(p.x-s.x,p.z-s.z)})
}
function streets(){
  const b=live(),o=b?.out,q=o&&places[o.place]
  // The last one home rides off too; the van and the MUPO take theirs along.
  if(!o&&p.room==='city'&&streetKey.endsWith('true')&&b&&b.ended!=='van'&&b.ended!=='tow')for(const [i,s] of street){street.delete(i);if(Math.hypot(p.x-s.x,p.z-s.z)<170)off(s,i);else dispose(s.o)}
  if(!o||p.room!=='city'||Math.hypot(p.x-q.x,p.z-q.z)>420)return void(street.size&&clearStreet())
  const flat=!!o.flat,key=o.place+flat;if(key!==streetKey){clearStreet();streetKey=key}
  for(let i=0;i<abroad(b);i++){
    const s=spotOf(o.place,i),here=street.get(i),near=Math.hypot(p.x-s.x,p.z-s.z)<170&&!o.got.includes(i)
    if(here&&!near){street.delete(i);if(o.got.includes(i))off(here,i);else dispose(here.o)}
    else if(here){const y=town.height(s.x,s.z);if(here.o.position.y!==y)here.o.position.y=y} // the ground gets finer as its tile comes
    else if(!here&&near)street.set(i,{i,x:s.x,z:s.z,...scooter(outside,s.x,town.height(s.x,s.z),s.z,i*2.4,flat?'flat':i<o.tape?'tape':'ok')})
  }
}
let painted='',racked='',nextLook=0
const signKey=()=>{const f=firm();return JSON.stringify([f?.name,f?.colour,f?.sign,firms])},rackKey=()=>{const b=view?live():other;return b?[b.good,b.tape,b.broken,b.colour,b.kit].join():''}
// Drawn again only when something is different.
function fresh(){
  if(!front)return
  const a=signKey(),b=rackKey();if(a!==painted){painted=a;paint()}if(b!==racked){racked=b;rack()}
}
changed.push(()=>{fresh();streets();marks()})
let next=0
onFrame(304.7,dt=>{
  // One with a new battery gets up, beeps and rides off, slowly at first.
  for(let i=leaving.length-1;i>=0;i--){
    const s=leaving[i];s.t+=dt
    const up=Math.min(1,s.t/.6);s.turn.rotation.z=1.42*(1-up)+.05*Math.sin(s.t*9)*up;s.turn.position.y=.12*(1-up)
    if(s.t>.6){const v=Math.min(6,(s.t-.6)*4)*dt;s.o.rotation.y=s.a;s.o.position.x-=Math.sin(s.a)*v;s.o.position.z-=Math.cos(s.a)*v;s.o.position.y=town.height(s.o.position.x,s.o.position.z)}
    if(s.t>4.5){dispose(s.o);leaving.splice(i,1)}
  }
  const t=performance.now();if(t<next)return;next=t+700
  const d=p.room==='city'?Math.hypot(p.x-hall.x,p.z-hall.z):1e9
  if(d<220&&!front&&town.current?.(hall.x,hall.z)?.built)buildFront();else if(d>260&&front)dropFront()
  if(front){fresh();if(!view&&t>nextLook){nextLook=t+30000;load(true)}}
  if(view){
    if(view.out||street.size)streets()
  }
})
onPrompt(174.35,()=>{
  if(p.room!=='city'||w.game||p.ride||p.seat||p.dead)return
  if(atHall(p)&&Math.hypot(p.x-hall.x,p.z-hall.z)<5){
    const b=live(),t=b&&todo(b,net.now())
    return ask('E',b?b.name+' · '+(t.k==='go'?'saada tõuksid linna':b.broken?'paranda ja vaata seisu':'vaata seisu'):hall.name+' · hakka ärimeheks',()=>{load();show('now')})
  }
  if(!view?.out||!street.size)return
  let best=null,d=pickReach
  for(const s of street.values()){const n=Math.hypot(p.x-s.x,p.z-s.z);if(n<d){d=n;best=s}}
  if(!best)return
  if(!live().out?.flat)return ask('E','Sinu tõuks · sõidab veel',()=>toast('See on rendis. Tühjaks saab ta hiljem.'))
  return ask('E','Vaheta aku',()=>send('pick',{i:best.i}))
})
testApi({firmaHall:{get front(){return !!front},get street(){return [...street.values()].map(s=>({i:s.i,x:s.x,z:s.z}))},rack:()=>flags.length,things:()=>flags,leaving:()=>leaving.length}})
