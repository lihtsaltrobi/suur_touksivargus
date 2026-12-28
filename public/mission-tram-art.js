// B2014: how a fight in the aisle (tram-fight.js) looks and feels on a page: the men in the tram's own metres, the shove, the
// driver's bell, and the flight forward of whoever does not hold on.
import {dispose} from './art.js'
import {foe} from './mission-art.js'
import {sample,posed,speakers} from './mission-cast.js'
import {stepNpc} from './npc-motion.js'
import {cabin,toWorld} from './buswalk-rules.js'
import {standing,fling,block} from './buswalk.js'
import {A} from './tram-fight.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,net} from './game.js'
// A figure at x, z of the tram, turned by a, y over its floor.
export const place=(g,v,c,x,z,a,y=0)=>{const q=toWorld(c,v.boxes,x,z);g.position.set(q.x,q.y+y,q.z);g.rotation.y=q.a+a}
export const men=[] // {i, z}: where they are on this page, for the prompt
export const heldTill={t:0}
export function aisleArt({d,m}){
  const cast=[];let last=0,shoved=-1,flew=-1,bell=false,open=false
  men.length=0;speakers(i=>cast[i]?.g)
  // Nobody walks through anybody: not past the first of them.
  block((from,to)=>{for(let i=0;i<men.length;i++)if(men[i].on&&men[i].z<from+.3&&to<men[i].z+.62)to=Math.max(to,Math.min(from,men[i].z+.62));return to})
  return {
    cast:()=>cast.filter(Boolean).map(c=>({i:c.i,x:0,z:men[c.i]?.z,st:c.st})),from:i=>cast[i]?.g.position,
    draw(s,now,time){
      const dt=Math.min(.2,Math.max(0,time-last));last=time
      const v=G.passenger,c=v?.r.special?cabin(v.body):null,me=m()
      const push=s.push[me];if(shoved<0)shoved=push?.t||0;if(flew<0)flew=s.fly
      if(c&&standing()){
        if(push&&push.t>shoved&&push.t!==s.fly){shoved=push.t;fling(push.by);G.shake=Math.max(G.shake,.35);sound.thud(4)}
        if(s.fly>flew){
          flew=s.fly;sound.thud(9)
          if(push?.t===s.fly){shoved=push.t;fling(push.by);G.shake=1.1;toast('Lendasid ette. Kui Helve helistab, hoia postist!')}else{G.shake=Math.max(G.shake,.35);toast('Hoidsid kinni. Nemad mitte.')}
        }
        if(s.bell&&!bell){sound.clang(0);setTimeout(()=>sound.clang(0),260)}
        if(s.open!==open&&s.open)sound.ping()
      }
      bell=s.bell;open=s.open
      let made=false
      for(let i=0;i<s.gone.length;i++){
        const q=sample(i,now,dt),o=men[i]??={i,z:0,on:false,down:false,weak:false}
        o.on=!!q&&!s.gone[i];o.down=!!s.down[i];if(q){o.z=q.z;o.weak=s.weak[i]>now||q.st==='work'}
        if(!cast[i]){if(made||!q)continue;made=true;cast[i]=foe(d.name||'Tuhina mees',i,null,false,'tuhin',null);cast[i].i=i;if(i<(d.heavy||0))cast[i].g.scale.set(1.16,1.05,1.16)}
        const f=cast[i];f.g.visible=o.on&&!!c;if(!f.g.visible)continue
        f.st=q.st;place(f.g,v,c,q.x,q.z,q.a,0)
        // Down in the aisle, sitting up again by himself.
        f.lie=(f.lie||0)+((q.st==='down'?1:0)-(f.lie||0))*Math.min(1,dt*7)
        f.g.rotation.order='YXZ';f.g.rotation.x=f.lie*1.45;f.g.position.y+=f.lie*.22
        stepNpc(f.pose,time,i);if(q.st!=='down')posed(f.actor,q,time,now,i,true)
      }
    },
    clear(){speakers(()=>null);block(null);men.length=0;for(const c of cast)if(c)dispose(c.g);cast.length=0}
  }
}
// What E does there. t: as of mission-tricks-ui.js.
export const aisleDoes=(t,ask)=>({
  line(s){
    if(s.bell)return net.now()<heldTill.t?'hoiad kinni':'HELVE HELISTAB, HOIA POSTIST'
    return 'maha aidatud '+s.out+'/'+s.n+(s.open?' · uks on lahti, aita nad välja':'')+(s.grab>.4?' · nad kisuvad 0471, '+Math.max(0,Math.ceil(s.most-s.grab))+' s':'')
  },
  prompt(s,d){
    const me=standing();if(!me)return false
    const now=net.now()
    if(s.bell&&now>=heldTill.t-700)return ask('E','Hoia postist kinni',()=>{heldTill.t=net.now()+A.hold+A.bell*1000;t.act({do:'hold'})})
    let k=-1,l=A.reach
    for(let i=0;i<men.length;i++)if(men[i].on){const by=Math.abs(men[i].z-me.z);if(by<l){l=by;k=i}}
    if(k>=0&&s.open&&men[k].weak)return ask('E','Aita trammist välja',()=>t.act({do:'off',i:k}))
    if(k>=0&&!men[k].down)return ask('E','Lükka',()=>t.act({do:'push',i:k}))
    for(let i=0;i<d.ask.length;i++)if(Math.abs(d.ask[i].z-me.z)<A.reach&&s.asked[i]<now)for(const o of men)if(o.on&&Math.abs(o.z-d.ask[i].z)<A.ask)return ask('E','Ütle: „Neil ei ole piletit!“',()=>t.act({do:'ask',i}))
    return false
  }
})
