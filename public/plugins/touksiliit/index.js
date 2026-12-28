import {way} from '../../room-door.js'
import {progress} from '../../progress.js'
import {dispose,T,box,cyl,orb,group,sign,pedestrian,batch,white,ink} from '../../art.js'
import {along} from '../../venues.js'
import {wardrobe} from '../../crowd.js'
import * as sound from '../../sound.js'
import {door,normal,marker,party,green,deep,fee,innocent,hush,says,handover,permits,nextPermit,readHeld} from './rules.js'
import {logoCanvas} from './logo.js'
// B974: Tõukside Liit on Narva maantee, where envelopes change hands day and night. The party is made up.
const mint=0x59f7ac,dark=0x0b3d2c,wood=0xb98a5e
export const manifest={name:party+' · kontor',at:along(marker.x,marker.z),icon:'T',color:mint,peaceful:true}
let w,pairs,held,board,quiet,shown

// A square plate with the logo, both sides readable when asked for.
function logo(g,x,y,z,size,a=0,both=false){
  const map=new T.CanvasTexture(logoCanvas());map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map,transparent:true}));m.userData.own=true
  m.position.set(x,y,z);m.rotation.y=a;g.add(m)
  if(both){const b=new T.Mesh(new T.PlaneGeometry(size,size),m.material);b.userData.own=true;b.position.set(x,y,z);b.rotation.y=a+Math.PI;b.translateZ(.03);m.translateZ(.03);g.add(b)}
  return m
}
// The scooter of the party: mint with dark wheels.
function scooter(g,x,y,z,a,s=1){
  const o=group(g,x,y,z,a);o.scale.setScalar(s)
  box(o,mint,0,.16,0,1,.07,.2);box(o,mint,.52,.62,0,.07,1,.07).rotation.z=.14;box(o,ink,.45,1.12,0,.08,.07,.56)
  for(const u of [-.5,.58]){const c=cyl(o,ink,u,.11,0,.24,.08,.24);c.rotation.x=Math.PI/2}
}

// Outside: the door, a mint band with the name, the logo above it and on a blade sign along the street.
export function scenery(t){
  const g=group(t.g,door.x,t.height(door.x,door.z),door.z,door.a)
  box(g,dark,0,1.35,.04,2.5,2.7,.1);box(g,0x9fd3ef,-.58,1.25,.1,1,2.2,.05);box(g,0x9fd3ef,.58,1.25,.1,1,2.2,.05);box(g,white,.08,1.15,.16,.05,.5,.05)
  for(const s of [-1,1]){box(g,dark,s*3.1,1.5,.04,2.9,1.9,.1);box(g,0xbfe6f5,s*3.1,1.5,.1,2.6,1.6,.04)}
  box(g,mint,0,3.05,.4,9.4,.18,.9);box(g,dark,4.85,4.6,.55,.08,.08,1.1)
  batch(g)
  sign(g,'TÕUKSIDE LIIT',0,3.62,.2,6.4,.86,green,deep)
  logo(g,0,5.75,.2,2.9);logo(g,4.85,3.9,.95,1.2,Math.PI/2,true)
  sign(g,'Igale tõuksile oma tee!',-3.1,1.95,.14,2.4,.34,green,deep);sign(g,'LOAD 24/7',3.1,1.95,.14,1.9,.4,'#ffffff',deep)
  sign(g,'Ümbrikud vastu võetakse ukse kõrval',3.1,1.25,.14,2.4,.24,'#ffffff',deep)
  for(const d of [1.5,6])t.keep.push([door.x+normal.x*d,door.z+normal.z*d,4.2])
}

function room(){
  const g=w.root,wall=0xeef6f0
  box(g,0xc9a27a,0,-.1,0,16,.2,12);for(let z=-5.75;z<6;z+=.5)box(g,0xb08a63,0,.002,z,16,.004,.02)
  w.wall(0,-6.1,16.4,.2,4.2,wall);w.wall(0,6.1,16.4,.2,4.2,wall);w.wall(-8.1,0,.2,12,4.2,wall);w.wall(8.1,0,.2,12,4.2,wall)
  box(g,mint,0,.14,-5.97,16,.28,.05);for(const s of [-1,1])box(g,mint,s*7.97,.14,0,.05,.28,12)
  box(g,0xf7fbf8,0,4.3,0,16.4,.2,12.4);for(const x of [-5,0,5])box(g,0xfffbe6,x,4.18,-.6,.5,.04,5);box(g,mint,0,3.9,-5.97,16,.18,.05);box(g,0x1f5c45,0,.008,3.4,3,.016,3.6)
  // The adviser's counter with a stamp, a bell and a very full in-tray.
  w.wall(0,-3.1,4.4,.9,1.05,dark);box(g,wood,0,1.09,-3.1,4.6,.07,1.1);box(g,mint,0,.6,-2.63,4.2,.1,.03)
  for(let i=0;i<9;i++)envelope(g,-1.5+i%2*.03,1.15+i*.035,-3.1,.2*(i%3-1));cyl(g,0xb8383f,1.5,1.2,-3,.12,.16,.12);orb(g,0xd8b04a,1,1.16,-2.9,.18,.1,.18)
  // Two high tables for the talks.
  for(const [x,z] of [[-4.8,-.2],[4.8,-.2]]){w.wall(x,z,.2,.2,1.05,ink);cyl(g,wood,x,1.08,z,1.25,.07,1.25);cyl(g,ink,x,.03,z,.8,.06,.8);cyl(g,white,x+.3,1.18,z+.25,.14,.14,.14)}
  // The oil corner: drums, cans and a scooter on a stand.
  for(const [x,z] of [[6.9,-4.9],[6,-5.2]]){w.wall(x,z,.72,.72,1.05,0x1f9d66);cyl(g,0x1f9d66,x,.55,z,.8,1.1,.8);for(const y of [.3,.8])cyl(g,dark,x,y,z,.83,.05,.83);cyl(g,ink,x+.15,1.13,z,.14,.08,.14)}
  for(let i=0;i<3;i++){cyl(g,0xd8b04a,5.2+i*.34,.16,-4.6,.22,.32,.22);box(g,0xd8b04a,5.32+i*.34,.36,-4.6,.18,.04,.04)}
  box(g,0x3a4b44,-6.3,.2,-4.6,2.2,.4,1.2);w.wall(-6.3,-4.6,2.2,1.2,.4,0x3a4b44);scooter(g,-6.3,.4,-4.6,0,1.35)
  // Binders of promises: the shelf of kept ones holds a single thin folder.
  w.wall(-7.75,3,.5,3.4,2.2,wood)
  for(let i=0;i<22;i++)box(g,[mint,0x2f8f6a,white][i%3],-7.46,1.02+(i%2)*.62,1.55+Math.floor(i/2)*.28,.3,.5,.2)
  box(g,0xe9c46a,-7.46,.42,1.6,.3,.44,.07);box(g,0x6d4a35,-7.46,.15,3,.4,.05,3.2)
  for(const x of [-2.7,2.7]){cyl(g,0xcd6a46,x,.2,5.3,.4,.4,.4);orb(g,0x339758,x,.85,5.3,.7,1,.7)}
  // B1837: the walls and the counter (w.wall) in the same draw as the rest, and the signs of a wall in one.
  batch(g)
  logo(g,3.5,2.6,-5.95,2);sign(g,'Nõunik · luba ühe ümbrikuga',0,.78,-2.61,3.4,.3,green,deep)
  const back=group(g),left=group(g),right=group(g)
  sign(back,'TÕUKSIDE LIIT',-4.3,2.75,-5.95,4.6,.6,green,deep);sign(back,'Õlitame asjad ära',-4.3,2.05,-5.95,3.6,.42,'#ffffff',deep)
  sign(back,'ÕLI',6.45,1.95,-5.95,1.4,.5,'#d8b04a',deep)
  const side=(text,y,z,wide,bg='#ffffff')=>{sign(left,text,-7.42,y,z,wide,.24,bg,deep).rotation.y=Math.PI/2}
  side('LUBADUSED',2.35,3,2.2,green);side('TÄIDETUD',.68,2.5,1.1)
  sign(right,'Homme teeme korda',7.95,2.3,2.8,3.4,.5,green,deep).rotation.y=-Math.PI/2;sign(right,'Homme oleks ka homme',7.95,1.65,2.8,3,.36,'#ffffff',deep).rotation.y=-Math.PI/2
  for(const signs of [back,left,right])batch(signs)
}
function envelope(g,x,y,z,a=0){const e=group(g,x,y,z,a);box(e,0xf6efdc,0,0,0,.34,.025,.22);box(e,0xb8383f,0,.016,0,.06,.01,.06);return e}
// Somebody from the party: the street wardrobe with a mint scarf. Figures face −z.
function member(x,z,tx,tz,seed){
  const g=group(w.root,x,0,z,Math.atan2(x-tx,z-tz)),actor=pedestrian(g,seed%4,wardrobe(seed)),j=actor.userData.joints
  const scarf=group(j.body);box(scarf,mint,0,1.42,-.02,.4,.1,.34);box(scarf,mint,.1,1.22,-.2,.1,.36,.03);batch(scarf)
  return {g,j,x,z,seed}
}
function people(){
  const letter=()=>{const e=envelope(w.root,0,0,0);batch(e);return e}
  const pair=(a,b,seed)=>({two:[member(...a,...b,seed),member(...b,...a,seed+5)],env:letter(),bubble:null,said:''})
  pairs=[pair([-5.75,-.2],[-3.85,-.2],3),pair([5.75,-.2],[3.85,-.2],12),pair([-.6,-4.5],[.75,-4.5],21)]
}
function speak(pair,text,who){
  if(pair.said===text+who)return
  if(pair.bubble)dispose(pair.bubble)
  const m=pair.two[who];pair.said=text+who
  const wide=Math.min(4.4,.105*text.length+.5),b=pair.bubble=sign(w.root,text,m.x*.94,2.5,m.z,wide,.36,'#ffffff',deep,true)
  // Close to the camera a bubble shrinks, so that it never covers the screen.
  b.onBeforeRender=(r,s,camera)=>{const k=Math.min(1,Math.max(.2,camera.position.distanceTo(b.position)/6.5));b.scale.set(wide*k,.36*k,1)}
}
// B1622: the permits held, per identity on the server (progress.js; this browser's copy was 'touksiliit.load.'+name).
function wall(){
  const text=held.length+'/'+permits.length
  if(shown===text)return
  if(board)dispose(board)
  shown=text;const rows=['SINU LOAD · '+text,...held.slice(-6).map(i=>'Luba '+permits[i])]
  board=group(w.root);rows.forEach((r,i)=>{sign(board,r,7.95,2.7-i*.36,-2.2,4,i?.28:.4,i?'#ffffff':green,deep).rotation.y=-Math.PI/2});batch(board)
}
function grease(){
  const i=nextPermit(held)
  if(i===null)return w.toast('Kõik load on käes · nõunik pakub sulle hoopis kohta nimekirjas')
  if(w.stats.money<fee)return w.toast('Ümbrikusse on vaja €'+fee)
  w.stats.money-=fee;held.push(i);sound.blip()
  progress.set('touksiliit',w.p.name,held)
  w.toast('Asi on õlitatud · luba '+permits[i]+' ('+held.length+'/'+permits.length+')');wall()
}
const snap=()=>{quiet=performance.now()+hush*1000;sound.blip()}
export function enter(world){
  w=world;quiet=0;board=null;shown='';try{held=readHeld(JSON.stringify(progress.get('touksiliit',w.p.name)??[]))}catch{held=[]}
  room();way(w,0,6,Math.PI,{half:.75,high:2.4,leaf:dark,label:'TÄNAVALE'});people();wall();w.warp(0,4.4,0)
}
export function key(code){if(code!=='KeyG'||performance.now()<quiet)return;snap();w.emit({pilt:1})}
export function receive(e,by){if(e.pilt===1){snap();w.toast(w.name(by)+' tegi pilti · kõik on äkki väga süütud')}}
export function tick(){
  const t=w.now()/1000,calm=performance.now()<quiet
  pairs.forEach((pair,i)=>{
    const [a,b]=pair.two,q=handover(i,t),s=says(i,t)
    if(calm)speak(pair,innocent[(i*2+s.n)%innocent.length],s.n%2);else speak(pair,s.text,s.who)
    const dx=b.x-a.x,dz=b.z-a.z,k=.27+q*.46
    pair.env.visible=!calm;pair.env.position.set(a.x+dx*k,1.24+.1*Math.sin(q*Math.PI),a.z+dz*k)
    // Whoever has the envelope holds it out; both look at the ceiling while somebody takes a picture.
    ;[a,b].forEach((m,n)=>{
      const holds=n?q:1-q,talking=(calm?s.n%2:s.who)===n
      m.j.arms[0].rotation.x=calm?.1:.25+holds*1.05;m.j.arms[1].rotation.x=calm?.1:talking?.9+.25*Math.sin(t*5+n):.1
      m.j.body.rotation.x=calm?-.1:.04*Math.sin(t*1.7+m.seed);m.g.position.y=0
    })
  })
  const {x,z}=w.p
  if(Math.abs(x)<2.6&&z>-2.7&&z<-1.1)w.prompt('E',held.length<permits.length?'Õlita asja · €'+fee:'Küsi veel lubasid',grease)
  return 'E letis: ümbrik nõunikule, vastu luba · G tee pilti · uks viib välja · X lahku'
}
export function exit(){w=pairs=board=held=null}
