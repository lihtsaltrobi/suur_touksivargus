import {way} from '../../room-door.js'
import {box,cyl,orb,group,sign,form,bake,batch,dispose,ink} from '../../art.js'
import {solid} from '../../city.js'
import {along as inMarker} from '../../venues.js'
import * as sound from '../../sound.js'
import {works} from '../../idavirumaa-rules.js'
import {colors,sort,fresh,expire,front,press,settle,reward,along} from './rules.js'
import {earn} from '../../earn.js'
import {over} from '../../screen.js'
// B898: Sillamäe värvitehas. An abstract, made-up works in the Sillamäe industrial area: coloured
// blocks ride a belt and the player sorts each into its bin with 1–4 or a click. The belt speeds up;
// a finished 45 s shift pays once by its score.
export const manifest={named:true,name:'Värvitehas',at:inMarker(works.x,works.z),icon:'▦',color:0x2fae5c,peaceful:true,bus:true,city:'Sillamäe'}
let w,round=null,blocks=null,pad=null,last='',skipped=0
const now=()=>w.now()/1000+skipped,t=()=>now()-round.start
const bins=colors.map((c,k)=>({...c,x:-2.7+k*1.8,z:.4}))
const belt={x0:-7,x1:-.2,z:-1.6,y:1.12}

// B1432: a painted rooftop mascot, part of the factory tile. The yard stays clear.
function mascot(g){
  const pink=0xf32975,gold=0xffcc18
  for(const x of [-5,1])box(g,ink,x,8.35,6.45,.28,3.8,.32)
  box(g,ink,-2,9.85,6.45,8.2,.98,.44)
  const model=group(g,-2,11.85,6.45)
  model.rotation.z=-.12
  orb(model,gold,-.7,0,0,5.6,3.2,3.2)
  for(const d of [-1,1]){
    box(model,pink,2.4,d*.66,0,2,.8,.42).rotation.z=d*.52
    box(model,ink,3.22,d*1.1,0,.24,.8,.46).rotation.z=d*.52
  }
  cyl(model,ink,1.3,0,0,2.23,.41,2.23).rotation.z=Math.PI/2
  // Cheerful face and a splash of paint on each side.
  for(const d of [-1,1]){
    for(const x of [-1.4,-.54]){
      orb(model,ink,x,.3,d*1.46,.32,.59,.22)
      orb(model,0xffffff,x-.04,.42,d*1.555,.1,.13,.07)
    }
    for(let i=-3;i<=3;i++)
      orb(model,ink,-.97+i*.18,-.46+i*i*.028,d*1.47,.26,.18,.21)
    orb(model,pink,.29,-.13,d*1.4,.46,.24,.28)
  }
}

// Outside: a long hall with a saw-tooth roof in pastel stripes, north of the marker.
export function scenery(t){
  const x=works.x,z=works.z-11,y=t.height(x,z),g=group(t.g,x,y,z)
  box(g,0x8d8a82,0,.15,0,22.4,.3,14.4)
  box(g,0xe9e4da,0,3.4,0,22,6.4,14)
  for(let i=0;i<5;i++){const r=box(g,[0xe5483d,0x2f74d0,0xf3c428,0x2fae5c,0x9b6bd1][i],-8.8+i*4.4,7.3,0,4.6,.2,14.2);r.rotation.z=.42;box(g,0x9fd0e0,-6.9+i*4.4,7.3,0,.1,1.6,13.6)}
  // A wedge under each sawtooth, rising towards the strip of glass.
  const bays=group(g)
  for(let i=0;i<5;i++){
    const bay=group(bays,-8.8+i*4.4,0,0,Math.PI/2)
    form(bay,0xe9e4da,[[6.55,13.964,3.604,.04],[8.045,13.964,.009,1.84]],-4)
  }
  bake(bays,'paint-factory-bays')
  box(g,0x3b4048,0,1.6,7.02,4,3.2,.08);for(let i=0;i<8;i++)box(g,0x5a626b,0,.3+i*.4,7.06,4,.05,.03)
  for(const [i,c] of colors.entries())box(g,c.color,-8+i*1.6,5.6,7.03,1.2,1.2,.06)
  cyl(g,0xc9c4ba,8,9,-3,1.4,12,1.4);box(g,0xe5483d,8,14.4,-3,1.5,.8,1.5)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const x=s*(4+i*2.62)
      box(g,ink,x,2.568,7.049,2.253,2.867,.13)
      for(const d of [-1,1])for(let j=0;j<3;j++)box(g,0x92bcd3,x+d*.529,1.695+j*.867,7.131,.981,.788,.058)
      box(g,0xa0a19d,x,1.117,7.14,2.389,.127,.361)
    }
    box(g,0xe44c32,s*2.24,1.69,7.1,.212,3.38,.191)
    for(let i=0;i<4;i++)box(g,0xffce42,s*2.24,.491+i*.777,7.208,.214,.338,.046)
  }
  box(g,ink,0,4.136,7.366,5.01,.209,.837)
  box(g,0xffe6a8,0,4.009,7.555,4.708,.061,.137)
  for(const y of [8.14,10.53,12.92])cyl(g,ink,8,y,-3,1.594,.159,1.594)
  mascot(g)
  batch(g)
  sign(g,'TUUMAPOMM · MAKETT',-2,9.85,6.7,8,.94,'#242333','#ffda34').name='paint-mascot'
  sign(g,'SILLAMÄE VÄRVITEHAS',2,5.6,7.08,8.6,.9,'#1f2a38','#ffffff')
  sign(g,'SORTEERIJA OTSITAKSE · TASU VAHETUSE LÕPUS',0,3.55,7.1,4.6,.34,'#2fae5c','#ffffff')
  t.solids.push(solid(x,z,22.4,14.4,y+6.6,0))
  t.keep.push([x,z,13],[works.x,works.z,3])
}

function hall(){
  const g=group(w.root)
  box(g,0x9a9ea3,0,-.1,0,18,.2,13)
  for(let x=-8;x<=8;x+=2)box(g,0xf3c428,x,.005,3.2,1,.01,.12)
  w.wall(0,-6.5,18.4,.2,6,0xe9e4da);w.wall(0,6.5,18.4,.2,6,0xe9e4da);w.wall(-9.1,0,.2,13,6,0xdcd6ca);w.wall(9.1,0,.2,13,6,0xdcd6ca)
  box(g,0xcfd3d6,0,6.05,0,18.4,.1,13.4)
  for(const x of [-6,-2,2,6]){box(g,0x3b4048,x,5.8,0,.3,.3,13);box(g,0xfff3c4,x,5.62,0,.6,.06,9)}
  // The belt: frame, rollers and the moving top.
  box(g,0x3b4048,(belt.x0+belt.x1)/2,.5,belt.z,belt.x1-belt.x0+.4,1,1.1)
  box(g,0x23262c,(belt.x0+belt.x1)/2,belt.y-.11,belt.z,belt.x1-belt.x0,.06,.9)
  for(let x=belt.x0;x<=belt.x1;x+=.5)cyl(g,0x8d949b,x,belt.y-.16,belt.z,.12,.95,.12).rotation.x=Math.PI/2
  box(g,0x5a626b,belt.x0-1,1.6,belt.z,1.6,3.2,1.6);box(g,0x23262c,belt.x0-.19,1.5,belt.z,.02,.7,.8)
  // Four bins with their key, and the grey reject chute past the belt's end.
  for(const [,b] of bins.entries()){
    box(g,b.color,b.x,.45,b.z,1.2,.9,1);box(g,ink,b.x,.91,b.z,1.05,.02,.85)
  }
  box(g,0x7c848c,.6,.35,belt.z,.9,.7,1)
  batch(g)
  for(const [k,b] of bins.entries())sign(w.root,String(k+1),b.x,1.3,b.z+.52,.5,.5,b.hex,'#ffffff')
  sign(w.root,'PRAAK',.6,.95,belt.z+.52,.8,.26,'#3b4048','#ffffff')
  sign(w.root,'SILLAMÄE VÄRVITEHAS · SORTEERIMISLIIN',0,4.2,-6.38,7,.7,'#1f2a38','#ffffff')
  sign(w.root,'IGA KLOTS OMA VÄRVI KASTI',-4.5,2.6,-6.38,4.4,.42,'#f3c428','#1f2a38')
}
// One block per item of the round; hidden until it is on the belt.
function deal(){
  if(blocks)dispose(blocks)
  blocks=group(w.root)
  for(const it of round.items){const b=box(blocks,colors[it.c].color,0,0,0,.42,.42,.42);b.visible=false;it.mesh=b}
}
function draw(){
  const s=t()
  for(const it of round.items){
    const m=it.mesh
    if(it.at>s||(it.done&&s-it.t>.45)){m.visible=false;continue}
    m.visible=true
    if(!it.done){m.position.set(belt.x0+(belt.x1-belt.x0)*along(it,s),belt.y+.1,belt.z);m.rotation.y=0;continue}
    // A sorted block flies in an arc to its bin; a missed one tips into the chute.
    const f=Math.min(1,(s-it.t)/.4),from={x:belt.x1,z:belt.z},to=it.done==='miss'?{x:.6,z:belt.z}:bins[it.bin]
    m.position.set(from.x+(to.x-from.x)*f,belt.y+.1+Math.sin(f*Math.PI)*.8-f*.5,from.z+(to.z-from.z)*f);m.rotation.y=f*4
  }
}
function panel(){
  pad=document.createElement('div')
  pad.id='sortPad'
  pad.style.cssText='position:fixed;left:50%;bottom:74px;transform:translateX(-50%);display:flex;gap:8px;z-index:5;font:700 15px DM,Arial'
  for(const [k,c] of colors.entries()){
    const b=document.createElement('button')
    b.textContent=(k+1)+' · '+c.name;b.dataset.bin=k
    b.style.cssText='background:'+c.hex+';color:#fff;border:0;border-radius:8px;padding:12px 16px;font:inherit;cursor:pointer;text-shadow:0 1px 2px #0008'
    b.onclick=e=>{e.stopPropagation();hit(k)}
    pad.append(b)
  }
  pad.hidden=true;over(pad)
}
export function start(){
  if(round&&!round.over)return false
  round=fresh((Math.random()*2**32)>>>0,now());deal();last=''
  sound.blip?.()
  return true
}
export function hit(k){
  if(!round||round.over)return null
  const r=press(round,k,t())
  if(r)(r.ok?sound.ping:sound.blip)?.()
  return r
}
export function enter(world){
  w=world;round=null;blocks=null;skipped=0;last=''
  hall();way(w,4.2,6.4,Math.PI,{half:.8,leaf:0x4d5560,label:'ÕUE',bg:'#1f2a38'});panel();w.warp(4.2,2.6,Math.PI/2)
  document.exitPointerLock?.()
}
export function key(code){
  const n=/^(?:Digit|Numpad)([1-4])$/.exec(code)
  if(n)hit(+n[1]-1)
}
export function tick(){
  const on=!!round&&!round.over;if(pad.hidden===on)pad.hidden=!on // B2272: nothing to sort yet
  if(!round||round.over&&round.paid){
    w.prompt('E',round?'Uus vahetus':'Alusta vahetust',start)
    return round?'Alusta uut vahetust · '+last+' · X lahku':'Alusta vahetust: sorteeri värvid neljale teele · X lahku'
  }
  const s=t()
  expire(round,s);draw()
  const pay=settle(round,s)
  if(round.over){
    if(pay){earn(w.stats,pay,'varvitehas');sound.ping?.()}
    if(pay&&round.score>0)w.score?.('varvitehas',round.score) // B966: once, when the shift pays
    last='Vahetus läbi · '+round.score+' punkti · '+round.right+' õiget · €'+reward(round.score)
    w.toast(last)
    return last
  }
  const it=front(round,s)
  return 'Sorteeri'+(it?' järgmine: '+colors[it.c].name:' klotsid')+' · '+round.score+' punkti'+(round.streak>1?' · '+round.streak+' järjest':'')+' · aega '+Math.max(0,Math.ceil(sort.seconds-s))+' s'
}
// The camera stands behind the bins and looks along the belt.
export function view(camera){
  camera.position.set(1.2,4.4,6.6);camera.lookAt(-2,.9,-1.4)
  return true
}
export const busy=()=>!!round&&!round.over
export function exit(){pad?.remove();pad=null;blocks=null;round=null;w=null}
// For the browser check.
export const state=()=>round&&{score:round.score,right:round.right,wrong:round.wrong,missed:round.missed,over:round.over,paid:round.paid,front:w&&front(round,t())?.c,t:t()}
export const skip=s=>{skipped+=s}
