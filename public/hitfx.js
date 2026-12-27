// B879: hit effects on your own screen only: off, modest (the B770 flash) or a strong
// stylised burst with a short shake and hit-stop. Chosen in Controls (H, or Help on touch).
import {levels,labels,known,effect} from './hitfx-rules.js'
import {held} from './slowmo-rules.js'
import {releaseMaterial} from './material-release.js'
import {T,dispose} from './art.js'
import {toast} from './hud.js'
import {rumble} from './rumble.js'
import * as sound from './sound.js'
import {G,onFrame,onSetup,net,w,scene,testApi,seldom} from './game.js'

let level='modest'
try{level=known(localStorage.getItem('hitfx'))}catch{}
const log=[],bursts=[]
export function choose(l){
  level=known(l)
  try{localStorage.setItem('hitfx',level)}catch{}
  mark()
}
// The row added to the Controls panel each time it opens.
const row=()=>'<p class=hitfx>Tabamusefektid: '+levels.map(l=>'<button data-hitfx='+l+'>'+labels[l]+'</button>').join(' ')+'</p>'
function mark(){for(const b of document.querySelectorAll('[data-hitfx]'))b.setAttribute('aria-pressed',String(b.dataset.hitfx===level))}
onSetup(()=>{
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-hitfx]')
    if(b){choose(b.dataset.hitfx);toast('Tabamusefektid: '+labels[level])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings') // B1076: the settings row of the H panel
    if(box&&!box.querySelector('.hitfx'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
// B1168: the hit marker over the crosshair, four short strokes that flash and fade (style.css #hitmark).
let marker=null
function markHit(kind){
  if(!marker){
    marker=document.createElement('div');marker.id='hitmark'
    marker.innerHTML='<svg viewBox="-15 -15 30 30"><path d="M-12-12l6 6M12-12l-6 6M-12 12l6-6M12 12l-6-6"/></svg>'
    document.body.append(marker)
  }
  marker.className='';void marker.offsetWidth;marker.className='on '+kind
}
const shard=new T.BoxGeometry(.1,.1,.5),star=new T.OctahedronGeometry(.3)
const mats=new Map()
const mat=c=>mats.get(c)||mats.set(c,new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,depthTest:false})).get(c)
// A ring of coloured shards and spinning stars flying out from where the hit landed.
function burst(at,fx){
  const g=new T.Group(),parts=[]
  g.position.set(at.x,(at.y||0)+1.25,at.z)
  const n=fx.shards+fx.stars
  for(let i=0;i<n;i++){
    const isStar=i<fx.stars,m=new T.Mesh(isStar?star:shard,mat(fx.colors[i%fx.colors.length]).clone())
    const a=i*2.39996,up=Math.cos(i*1.7)*.8+.4,speed=(isStar?2.2:3.4+i%3)*fx.size
    m.userData={v:[Math.sin(a)*speed,up*speed,Math.cos(a)*speed],spin:isStar?8:3}
    m.renderOrder=9;g.add(m);parts.push(m)
  }
  scene.add(g);bursts.push({g,parts,born:G.elapsed});flying()
}
const flying=onFrame(216,()=>{
  if(!bursts.length)return seldom
  for(let i=bursts.length;i--;){
    const b=bursts[i],t=G.elapsed-b.born,fade=Math.min(1,Math.max(0,1.6-t/.4))
    for(const m of b.parts){
      const [vx,vy,vz]=m.userData.v
      m.position.set(vx*t,vy*t-4*t*t,vz*t);m.rotation.set(t*m.userData.spin,t*m.userData.spin*.7,0)
      m.material.opacity=fade;m.scale.setScalar(1+t)
    }
    if(t>.65){for(const m of b.parts)releaseMaterial(m.material);dispose(b.g);bursts.splice(i,1)}
  }
})
// Plays one hit and returns its parameters; callers use .flash for the vignette.
function play(kind,at,head){
  const fx=effect(level,kind,head)
  log.push({kind,level:fx.level,shards:fx.shards,mark:fx.mark,at:G.elapsed});if(log.length>20)log.shift()
  if(fx.mark)markHit(fx.mark)
  if(fx.tick)sound.tick(head)
  if(!fx.shards)return fx
  if(at)burst(at,fx)
  G.shake=Math.max(G.shake,fx.shake)
  // B1636: the game runs at 5 % for fx.stop ms (slowmo.js, view-clock.js), from the very next frame; the drawing goes on.
  G.hitStop=Math.max(G.hitStop||0,performance.now()/1000+fx.stop/1000);G.slow=Math.min(G.slow??1,held)
  return fx
}
// B881: other modules size their own hit effects by this viewer's setting.
export const fxLevel=()=>level
const me=()=>G.actors.get('me')?.position
// You were hit: the burst is on your own character.
export const took=head=>{rumble(head?.9:.7,head?220:160);return play('taken',me(),head)} // B1591: the pad shakes
// You hit something at a position or a player by id.
export const landed=(target,head)=>(rumble(.3,80),play('landed',target?.id!=null?w.others.find(q=>q.id===target.id)||target:target,head))
testApi({hitfx:{get level(){return level},choose,log,get bursts(){return bursts.length},took,landed,me:()=>net.id}})
