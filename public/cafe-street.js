// B2088: the café in the street: the owner's name over the front (one's own, else that of the owner the server names), and the tables outside once
// the owner has bought them, with somebody at them while the café is open and the weather is dry. The front itself is plugins/kohvik/room.js.
import {T,group,box,cyl,batch,dispose,pedestrian} from './art.js'
import {cafe,isOpen} from './cafe-rules.js'
import {goods} from './cafe-lines.js'
import {view,front,changed,load} from './cafe.js'
import {fascia,chair} from './plugins/kohvik/room.js'
import {place} from './furniture-model.js'
import {picture,letters} from './business-hall.js'
import {drawSign,colourOf} from './crew-art.js'
import {wardrobe} from './crowd.js'
import {folk,isDown} from './folk.js'
import {bite} from './diners-rules.js'
import {looks} from './food-art.js'
import {stepNpc} from './npc-motion.js'
import {solid} from './city.js'
import {mapMarks} from './hud.js'
import {today} from './weather.js'
import {now as calendar} from './season.js'
import {G,onFrame,testApi,p,net,town,scene} from './game.js'

const A=cafe.a,C=Math.cos(A),S=Math.sin(A),at=(u,v)=>({x:cafe.x+u*C+v*S,z:cafe.z-u*S+v*C})
const tables=[-3.2,3.2].map(u=>({u,v:1.35})),seats=tables.flatMap(t=>[-1,1].map(s=>({u:t.u+s*.72,v:t.v,a:s*Math.PI/2})))
const terrace=b=>!!b?.kit?.includes('terrass')
let set=null,next=0,asked=0
const boxes=[]
const firm=()=>view||front,metres=()=>p.room==='city'?Math.hypot(p.x-cafe.x,p.z-cafe.z):1e9
mapMarks.push({x:cafe.x,z:cafe.z,color:0xf0a35e,icon:'K',label:cafe.name+' · oma äri'})
function build(){
  const y=town.height(cafe.x,cafe.z),g=group(scene,cafe.x,y,cafe.z,A),pic=picture(1024,108)
  const m=new T.Mesh(new T.PlaneGeometry(fascia.w,fascia.h),new T.MeshStandardMaterial({map:pic.map,roughness:.8,emissive:0xffffff,emissiveMap:pic.map,emissiveIntensity:.4}));m.userData.own=true;m.position.set(0,fascia.y,fascia.z+.05);g.add(m)
  set={g,y,pic,m,key:'',out:null,outKey:'',people:[],dishes:[],peopleKey:''};look()
}
function drop(){for(const o of set.people)dispose(o);set.m.material.dispose();set.pic.map.dispose();dispose(set.g);set=null;boxes.length=0}
function paint(b){
  const {c,map,W,H}=set.pic;c.fillStyle='#17444a';c.fillRect(0,0,W,H);c.fillStyle=b?colourOf(b.colour):'#c99a4b';c.fillRect(0,H-9,W,9)
  if(b){drawSign(c,b.sign,b.colour,60,48,38);letters(c,b.name,118,50,W-150,74,'#f8efdc')}else letters(c,'KOHVIK KÕRVETIS',W/2,50,W-60,72,'#f8efdc','center')
  map.needsUpdate=true
}
function look(){
  if(!set)return
  const b=firm(),k=b?b.name+b.colour+b.sign:'-';if(k!==set.key){set.key=k;paint(b)}
  const on=terrace(b)?'t':'';if(on!==set.outKey){set.outKey=on;if(set.out){dispose(set.out);set.out=null}boxes.length=0;if(on)lay()}
  const busy=on&&isOpen(b,net.now())&&!(today.rain>.35)&&calendar.season!=='winter'?'p'+Math.floor(net.now()/9e5):'';if(busy!==set.peopleKey){set.peopleKey=busy;for(const o of set.people)dispose(o);for(const d of set.dishes)dispose(d);set.people.length=set.dishes.length=0;if(busy)sit(b)}
}
function lay(){
  const g=set.out=group(set.g)
  for(const t of tables){
    const q=at(t.u,t.v),h=town.height(q.x,q.z)-set.y,o=group(g,0,h,0);place(o,'cafe',{x:t.u,z:t.v,colours:{top:0xe9d9bb,edge:0xb07a48,iron:0x3a2a20}});cyl(o,0xb07a48,t.u,1.3,t.v,.06,2.5,.06)
    for(let i=0;i<4;i++)cyl(o,i%2?0xf3e7d0:0xc9633f,t.u,2.3+i*.11,t.v,2.5-i*.62,.1,2.5-i*.62)
    for(const s of seats)if(Math.abs(s.u-t.u)<1)chair(o,{x:s.u,z:s.v,a:s.a});cyl(o,0x1f5a5e,t.u+.2,.81,t.v+.15,.07,.12,.07)
    boxes.push({...solid(q.x,q.z,1.1,.8,set.y+h+.8,A),base:set.y+h-.2,ref:'kohvik',slot:boxes.length})
  }
  batch(g)
}
// Three of the four chairs, by the quarter of an hour.
function sit(b){
  const n=Math.floor(net.now()/9e5),l=Object.keys(b.menu)
  seats.forEach((s,i)=>{
    if(i===n%4||!l.length)return
    const q=at(s.u,s.v),o=pedestrian(scene,i%4,wardrobe(n%977*5+i*31),true);o.position.set(q.x,town.height(q.x,q.z)-.36,q.z);o.rotation.y=A+s.a;o.userData.seed=i*3+n%50
    const d=group(set.g,s.u-Math.sin(s.a)*.55,town.height(q.x,q.z)-set.y+.77,s.v);cyl(d,0xf4f1ea,0,.01,0,.24,.02,.24);const f=group(d,0,.1,0);looks[goods[l[(n+i)%l.length]].look](f,.8);f.scale.setScalar(.7);batch(d)
    set.dishes.push(d);folk(o,{name:'Kohviku külaline'});set.people.push(o)
  })
}
// Whoever walks or drives meets the tables (rides.js).
G.cafeSolids=out=>{if(boxes.length&&metres()<40)for(const o of boxes)out.push(o)}
onFrame(304.55,()=>{
  const ms=performance.now()
  if(ms>next){
    next=ms+600;const d=metres()
    if(d<170&&!set&&town.current?.(cafe.x,cafe.z)?.built)build();else if(d>210&&set)drop()
    if(set){const y=town.height(cafe.x,cafe.z);if(y!==set.y){set.y=y;set.g.position.y=y}look();if(!view&&ms>asked){asked=ms+30000;load(true)}}
  }
  if(!set||!set.people.length||metres()>60)return
  const t=net.now()/1000
  for(let i=0;i<set.people.length;i++){
    const o=set.people[i];if(isDown(o)||!stepNpc(o,G.elapsed))continue
    const j=o.userData.joints,k=bite(o.userData.seed,t);o.userData.eyes?.blink(G.elapsed)
    for(let n=0;n<2;n++){j.legs[n].rotation.set(1.5,0,(n?1:-1)*.08);j.shins[n].rotation.set(-1.5,0,0)}
    j.arms[0].rotation.set(.38,0,-.1);j.forearms[0].rotation.set(.85,0,0);j.arms[1].rotation.set(.38+.72*k,0,.1-.12*k);j.forearms[1].rotation.set(.85+1.15*k,0,0)
  }
})
changed.push(look)
testApi({kohvikTanav:{get set(){return set&&{key:set.key,out:set.outKey,people:set.people.length,boxes:boxes.length}},at}})
