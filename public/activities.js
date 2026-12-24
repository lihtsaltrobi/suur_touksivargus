// B1003: in a place's room E away from its counter does the kind's activity (activities-rules.js): a line of its own
// each time; a rest at a hotel. The Energia avastuskeskus has a plasma ball with live lightning and a static
// electricity generator that makes the hair stand up for a few seconds.
import {extras} from './places.js'
import {menuFor,atCounter} from './eatery.js'
import {typeOf} from './shop-room-rules.js'
import {acts,actOf,lineOf,cool,lab,isLab,standAt} from './activities-rules.js'
import {T,group,box,cyl,orb,dispose} from './art.js'
import {dyes} from './appearance.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,stats,testApi} from './game.js'

const count=new Map(),said=[]
let next=0,rested=0,spikes=null
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
function run(act,place,now){
  if(now<next)return
  next=now+cool
  if(act.price){if(stats.money<act.price)return say(act.label+' maksab €'+act.price);stats.money-=act.price}
  const n=count.get(place.kind)||0;count.set(place.kind,n+1)
  let text=lineOf(act,n)
  if(act.heal){
    if(now>=rested){stats.health=Math.min(100,stats.health+act.heal);rested=now+act.rest;text+=' +'+act.heal+' elu'}
    else text+=' (puhkasid just)'
  }
  sound.ping?.();say(text)
}
// The lab's two stands, drawn in the room; the lightning moves every frame.
function buildLab(root){
  const g=group(root)
  const {plasma:a,static:b}=lab
  cyl(g,0x2b2f3a,a.x,.5,a.z,.5,1,.5);cyl(g,0x15171c,a.x,1.02,a.z,.36,.06,.36)
  const glass=new T.Mesh(new T.SphereGeometry(.34,18,12),new T.MeshBasicMaterial({color:0xb28cff,transparent:true,opacity:.22,depthWrite:false}))
  glass.position.set(a.x,1.4,a.z);g.add(glass)
  const core=new T.Mesh(new T.SphereGeometry(.07,10,8),new T.MeshBasicMaterial({color:0xffd9ff}));core.position.copy(glass.position);g.add(core)
  const n=7,pos=new Float32Array(n*4*2*3),bolts=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xe39cff}))
  bolts.geometry.setAttribute('position',new T.BufferAttribute(pos,3));bolts.position.copy(glass.position);g.add(bolts)
  cyl(g,0x3c4250,b.x,.75,b.z,.22,1.5,.22);orb(g,0xc9ccd2,b.x,1.62,b.z,.5,.5,.5);cyl(g,0x22252c,b.x,.05,b.z,.6,.1,.6)
  const v=new T.Vector3()
  return {g,animate(t,toward){
    let i=0
    for(let k=0;k<n;k++){
      const dir=v.set(Math.sin(k*2.4+t*.7)*Math.cos(k),Math.cos(k*1.7+t*.5),Math.sin(k*1.3-t*.6)).normalize()
      if(toward&&k<3)dir.copy(toward).normalize()
      let px=0,py=0,pz=0
      for(let s=1;s<=4;s++){
        const r=.32*s/4,j=s<4?.05:0
        const nx=dir.x*r+(Math.random()-.5)*j,ny=dir.y*r+(Math.random()-.5)*j,nz=dir.z*r+(Math.random()-.5)*j
        pos.set([px,py,pz,nx,ny,nz],i);i+=6;px=nx;py=ny;pz=nz
      }
    }
    bolts.geometry.attributes.position.needsUpdate=true
  },dispose:()=>dispose(g)}
}
// Hair standing up: thin tufts on the player's head for a few seconds, in the hair's colour.
function hairUp(now){
  const body=G.actors?.get('me')?.body?.userData?.joints?.body
  if(!body)return
  if(spikes){dispose(spikes.g)}
  const g=group(body),c=dyes[p.profile?.hairColor??0]?.[1]??0x4b3130
  for(let i=0;i<11;i++){const a=i/11*Math.PI*2,r=.12+(i%2)*.05,t=box(g,c,Math.sin(a)*r,2.05,Math.cos(a)*r,.035,.26,.035);t.rotation.set(Math.cos(a)*.6,0,-Math.sin(a)*.6)}
  spikes={g,until:now+lab.hair}
}
extras.push((w,place)=>{
  const act=actOf(place,!!typeOf(place))
  if(!act)return null
  const menu=menuFor(place),stands=isLab(place)?buildLab(w.root):null,to=new T.Vector3()
  return {
    tick(now){
      if(spikes&&now>=spikes.until){dispose(spikes.g);spikes=null}
      const {x,z}=w.p
      if(stands){
        const k=standAt(x,z)
        stands.animate(now,k==='plasma'?to.set(x-lab.plasma.x,0,z-lab.plasma.z):null)
        if(k){const s=lab[k];w.prompt('E',s.label,()=>{sound.ping?.();say(s.line);if(k==='static')hairUp(now)});return 'E · '+s.label.toLowerCase()}
      }
      if(menu&&atCounter(menu,x,z))return ''
      if(G.action)return '' // B1972: somebody to talk to comes before the room's own thing to do (the girls in a club were never heard)
      w.prompt('E',act.label,()=>run(act,place,now))
      return 'E · '+act.label.toLowerCase()
    },
    exit(){stands?.dispose();if(spikes){dispose(spikes.g);spikes=null}}
  }
})
testApi({activities:{said:()=>[...said],get spikes(){return !!spikes},acts}})
