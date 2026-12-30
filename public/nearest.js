// B1156 (M087): one chooser for the things close by that a prompt points at (nearest-rules.js): the doors and gates
// (doors.js), the loose things of the street (grab.js F and breakables.js E alike), the rooms' doors and the gun
// counters (prompts.js). Each kind has its own; a choice is made at most every `every` seconds and only among things
// within `range` metres, the walls between walked only for those that could win. A small marker (the lock-on corners,
// white) sits on the thing the shown E prompt will use.
import {choose,every,range} from './nearest-rules.js'
import {inside} from './shapes.js'
import {crossing} from './police.js'
import {G,p,ui,w,camera,onSetup,onDrawn,testApi} from './game.js'
import {T} from './art.js'
import {over} from './screen.js'

const kinds=new Map()
const clock=()=>performance.now()/1000
const keyOf=c=>c.key??c
// Solid ground between the player and a thing: the walls near by (fences too, a gate is in one), at chest height.
function hitter(){
  const a={x:p.x-range,z:p.z-range},b={x:p.x+range,z:p.z+range}
  const near=crossing(G.walls||[],a,b,p.y+1)
  return near.length?(x,z)=>near.some(q=>inside(q,x,z,.01)):null
}
// chooser(name).pick(list, {reach, walls}) (walls false: no sight line, for spots that stand in a house): the chosen one of list ({x, z, y?, prio?, key?}) or null.
export function chooser(name){
  if(kinds.has(name))return kinds.get(name)
  const k={name,prev:null,at:-Infinity,picked:0,changes:0,
    pick(list,{reach=range,walls=true}={}){
      const t=clock()
      if(t-k.at<every){
        if(k.prev==null)return null
        const same=list.find(c=>keyOf(c)===k.prev)
        if(same&&Math.hypot(same.x-p.x,same.z-p.z)<=reach)return same
      }
      k.at=t;k.picked++
      const c=choose(list,{x:p.x,z:p.z,a:p.a},k.prev,{hit:walls&&list.length?hitter():null,reach:Math.min(reach,range)})
      const key=c?keyOf(c):null
      if(key!==k.prev&&key!=null&&k.prev!=null)k.changes++
      k.prev=key
      return c
    }}
  kinds.set(name,k)
  return k
}

// The marker: what the shown prompt will use, put there by its hook right after ask() (ask(...)&&mark(c)), every
// frame it is shown; another prompt shown instead takes it away.
let marker=null,marked=null
export function mark(c,y=p.y){marked={x:c.x,y:c.y??y,z:c.z,action:G.action};return true}
const v=new T.Vector3()
onSetup(()=>{
  marker=document.createElement('div')
  marker.id='pickMark';marker.hidden=true;marker.setAttribute('aria-hidden','true')
  over(marker)
})
onDrawn(521,()=>{
  if(!marker)return
  const m=marked
  if(!m||!G.action||m.action!==G.action||w.game||ui.modal){if(!marker.hidden)marker.hidden=true;return}
  const q=v.set(m.x,m.y+.6,m.z).project(camera)
  if(q.z>1){if(!marker.hidden)marker.hidden=true;return}
  if(marker.hidden)marker.hidden=false
  const d=Math.hypot(m.x-p.x,m.z-p.z),size=Math.max(18,Math.min(48,520/Math.max(d,1)))
  marker.style.width=marker.style.height=size.toFixed(0)+'px'
  marker.style.transform='translate('+((q.x+1)/2*innerWidth).toFixed(1)+'px,'+((1-q.y)/2*innerHeight).toFixed(1)+'px) translate(-50%,-50%)'
})
testApi({nearest:{
  get marked(){return marked&&!marker?.hidden?{x:+marked.x.toFixed(2),z:+marked.z.toFixed(2)}:null},
  kinds:()=>Object.fromEntries([...kinds.values()].map(k=>[k.name,{picked:k.picked,changes:k.changes}])),
}})
