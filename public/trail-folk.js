// B1812: skiers (in winter) and joggers on the fitness trails near the player, back and forth along a piece each, and one
// lad dressed for the other season who says so (trail-folk-rules.js). Local to each browser, like the street walkers.
import {group,figure,box,sign,dispose} from './art.js'
import {stand} from './bystanders.js'
import {folk as real} from './folk.js'
import {near,snowy} from './trails.js'
import {folk,seen,speed,kit,boasts,pace,pointAt,length,facing} from './trail-folk-rules.js'
import {onFrame,testApi,p,w,net,outside,floor,seldom} from './game.js'

let crowd=[],where=null,season=null,said=0
function clear(){for(const c of crowd)dispose(c.g);crowd=[];where=null}
function skis(g){
  for(const s of [-1,1]){box(g,0x1568c9,s*.12,.03,-.2,.08,.03,1.7);box(g,0x2b3140,s*.38,.55,0,.03,1.1,.03)} // skis and poles
}
function make(list,winter){
  const pieces=list.map(line=>({line,len:length(line)})).filter(q=>q.len>60)
  if(!pieces.length)return
  const seed=Math.floor(where.x*7+where.z*13)>>>0
  for(let k=0;k<folk;k++){
    const q=pieces[(seed+k*3)%pieces.length],wrong=k===folk-1,mode=winter?'ski':'jog'
    const look=wrong?kit.wrong(winter):kit[mode](seed+k)
    const g=group(outside,0,0,0),o=group(g)
    const actor=stand(figure(o,(seed+k)%4,{model:(seed+k)%2,hair:(seed+k)%8,hairColor:(seed+k*3)%10,skin:(seed+k)%4,bag:3,jewel:0,...look}),true)
    if(winter&&!wrong)skis(o)
    real(o,{name:winter&&!wrong?'Suusataja':'Jooksja',model:actor,lines:wrong?boasts[winter?'winter':'summer']:['Hoia rada vaba!','Veel kolm ringi!','Tule kaasa, siin on mõnus.']}) // B1920
    crowd.push({g,o,actor,line:q.line,len:q.len,from:(seed*31+k*97)%Math.max(1,q.len),v:wrong?1.4:speed[mode]*(.85+(k%3)*.1),
      phase:k,wrong,mode:wrong?'walk':mode,bubble:null})
  }
}
onFrame(327.5,dt=>{
  const out=p.room!=='city'||!!w.game
  if(out){if(crowd.length)clear();return seldom}
  const winter=snowy(),list=near(p.x,p.z)
  if(where&&(Math.hypot(where.x-p.x,where.z-p.z)>seen||season!==winter))clear()
  if(!where){
    if(!list.length)return seldom
    where={x:p.x,z:p.z};season=winter
    make(list.map(t=>t.line),winter)
  }
  const t=net.now()/1000
  for(const c of crowd){
    const {d,dir}=pace(c.len,c.from,c.v,t),at=pointAt(c.line,d),dx=at.dx*dir,dz=at.dz*dir
    c.g.position.set(at.x,floor(at.x,at.z),at.z);c.g.rotation.y=facing(dx,dz)
    c.phase+=dt*(c.mode==='ski'?3.2:c.mode==='jog'?9:5)
    const legs=c.actor.userData.joints?.legs,arms=c.actor.userData.joints?.arms,amp=c.mode==='ski'?.45:c.mode==='jog'?.8:.4
    if(legs)legs.forEach((l,i)=>{l.rotation.x=Math.sin(c.phase+i*Math.PI)*amp})
    if(arms)arms.forEach((a,i)=>{a.rotation.x=c.mode==='ski'?-.4-Math.max(0,Math.sin(c.phase))*.9:Math.sin(c.phase+i*Math.PI+Math.PI)*amp})
    // The lad of the wrong season says his piece now and then when the player is close.
    if(c.wrong&&Math.hypot(at.x-p.x,at.z-p.z)<14&&net.now()>said){
      const lines=boasts[season?'winter':'summer'],text=lines[Math.floor(net.now()/9000)%lines.length]
      if(c.bubble)dispose(c.bubble)
      c.bubble=sign(c.o,text,0,2.3,0,Math.min(5,.13*text.length+.6),.34,'#ffffff','#172537',true);said=net.now()+9000
    }else if(c.bubble&&net.now()>said-4000){dispose(c.bubble);c.bubble=null}
  }
})
testApi({trailFolk:{get crowd(){return crowd.map(c=>({x:c.g.position.x,z:c.g.position.z,a:c.g.rotation.y,mode:c.mode,wrong:c.wrong,said:!!c.bubble}))},clear}})
