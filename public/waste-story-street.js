// B2109: the places of the waste firm's story in the city (waste-story-places.js), built while one is near, and its people at them for an
// owner whose story has begun: Vanahärra at his back table, Leida at her summer house, Sääsk with her cup by the firm's gate, Virve on the
// yard's steps when she stayed. What they say is what they remember (waste-story-rules.js). In a mission they stand where it wants them
// (mission-talk.js), and nobody stands twice.
import {dispose,figure,group} from './art.js'
import {folk,isDown} from './folk.js'
import {pose} from './cutscene.js'
import {seated,swing} from './venue-people.js'
import {headingTo} from './facing.js'
import {clearings,floors} from './clearings.js'
import {setExtras,slab} from './props-rules.js'
import {releaseMouse} from './input.js'
import {site} from './waste-story-art.js'
import {sites,solids,at} from './waste-story-places.js'
import {inYard} from './waste-firm-places.js'
import {cast} from './waste-story-people.js'
import {memory,side} from './waste-story-rules.js'
import {story} from './waste-story.js'
import {inside as busy} from './mission.js'
import {G,w,p,ui,town,outside,scene,distance,down,onFrame,onPrompt,ask,seldom,testApi} from './game.js'

const open=Object.entries(sites).flatMap(([id,s])=>[-1,0,1].flatMap(i=>[-1,0,1].map(j=>{const q=at(id,i*s.r*.7,j*s.r*.7);return [q.x,q.z,s.r*.5]})))
clearings.push(...open)
floors.push(t=>{for(const q of open)if(Math.max(Math.abs(q[0]-t.x),Math.abs(q[1]-t.z))<150+q[2])t.keep.push(q)}) // the woods of the land cover ask the tile's own list (verges.js)
// What shines there at night (night.js): u, v, how high.
const lights={jaam:[[-3.6,-1,6.2],[3.6,-1,6.2],[-6.4,8.6,4.6],[6.4,8.6,4.6]],sadam:[[8.6,-5.9,6.8]],terrass:[[-1.9,-1.5,2.1],[2.3,1.2,2.5]],suvila:[[1,1,2.9],[1,6,2.9],[-2.4,-3.2,2.5]]}
const dark=o=>{for(const q of o.lamps){const i=o.tile.lamps?.indexOf(q);if(i>=0)o.tile.lamps.splice(i,1)}}
const NEAR=190,FAR=230,built=new Map()
function places(){
  const on=p.room==='city'
  for(const [id,s] of Object.entries(sites)){
    const o=built.get(id),d=on?distance(s):1e9,t=d<NEAR&&town.current?.(s.x,s.z)
    if(o&&(d>FAR||t&&t.built&&t!==o.tile)){dispose(o.g);dark(o);built.delete(id);setExtras('waste-story-'+id,[])}
    if(!built.has(id)&&t?.built){
      const low=town.height(s.x,s.z),y=(u,v)=>{const q=at(id,u,v);return town.height(q.x,q.z)-low},g=site(outside,id,y)
      g.name=s.name;g.position.set(s.x,low,s.z);g.rotation.y=s.a;
      const lamps=(lights[id]||[]).map(([u,v,h])=>{const q=at(id,u,v);return [q.x,town.height(q.x,q.z)+h,q.z]});(t.lamps??=[]).push(...lamps);built.set(id,{g,tile:t,lamps})
      setExtras('waste-story-'+id,solids[id].map(([u,v,w,d,h])=>{const q=at(id,u,v);return slab(q.x,q.z,w,d,town.height(q.x,q.z)+h,s.a)}))
      return // one a time
    }
  }
}
// ---- Who is where now.
const gate=(u,v,a)=>{const q=inYard(u,v);return {x:q.x,z:q.z,a:1.91+a}}
const spots={
  vanahaerra:{at:at('terrass',-1.9,-2.35,Math.PI),sit:true,up:.08,after:'raskekast',when:c=>!c.lopp&&!c.aeg,line:'Kotlet on täna hea. Istu, kui aega on.'},
  // B2110: he bakes at the hatch once there is sugar, unless he was the one who talked and is gone.
  kenno:{at:at('terrass',3.2,-1.7,Math.PI/2),after:'pohi',when:(c,s)=>!(s.pere?.named?.true==='kenno'&&s.pere.named.fate!=='andeks'),line:'Ahi on kuum. Ära ütle onule, et ma naeratan.'},
  leida:{at:at('suvila',2.6,-1.6,Math.PI-.4),after:'juubel',when:c=>!c.aeg,line:'Kartulisalatit on veel. Viis kaussi.'},
  saask:{at:gate(4,17.2,0),after:'kotlet',line:'Ma lihtsalt joon siin kohvi. Avalik tänav.'},
  virve:{at:gate(.9,-8.6,Math.PI),after:'kviitung',when:c=>c.virve==='jaab',line:'Raamat klapib. Esimest korda elus on see ainult üks raamat.'},
  // B2111: the Swan in her rented yard, and by the gate whoever the last evening left there.
  asta:{at:at('sadam',4.6,1.4,Math.PI),after:'oovalve',line:'Minu kastid on nüüd puhtad. Päriselt. See võtab kole palju aega.'},
  villem:{at:gate(-5.6,14.4,Math.PI),after:'oovalve',when:c=>c.villem==='palka'||c.ots==='kuningas',line:'Mina valvan väravat. Kellel värav on lahti, selle lasen läbi.'},
  arvo:{at:gate(-5.4,13.6,Math.PI-.2),after:'viimane',when:c=>c.ots==='aukodanik',line:'Meie aukodanik! Teie, teie... ma kohe ütlen. See on keele peal.'},
  kolk:{at:gate(-4.6,-9.2,Math.PI),after:'viimane',when:c=>c.ots==='labidas',line:'Tõin saia. Pool on sinu. Teise poole sõin tee peal.'}
}
const people=new Map()
let next=0
const wants=(s,id)=>s.done.includes(spots[id].after)&&(!spots[id].when||spots[id].when(s.chose,s))
const heightOf=q=>town.height(q.at.x,q.at.z)+(q.up||0)-(q.sit?.34:0)
function folkHere(){
  const s=story.view,on=!!s&&p.room==='city'&&!w.game&&!busy()
  for(const id of Object.keys(spots)){
    const q=spots[id],o=people.get(id),want=on&&wants(s,id)&&distance(q.at)<(o?70:60)
    if(o&&!want){dispose(o.g);people.delete(id)}
    if(o)o.g.position.y=heightOf(q)
    if(!o&&want&&town.current?.(q.at.x,q.at.z)?.built){
      const c=cast[id],g=group(scene,q.at.x,heightOf(q),q.at.z,q.at.a),body=figure(g,c.look,c.profile)
      g.name=c.name;folk(g,{name:c.name,model:body,role:true,talk:false});people.set(id,{g,body,q,id,n:people.size});return
    }
  }
}
function talk(o){
  releaseMouse();const s=story.view,l=memory(s.chose,o.id),t=l.at(-1)||o.q.line,last=l.length>1&&l.at(-2)
  ui.choose(cast[o.id].name,'„'+t+'“',[...last?[['Mis veel?',()=>setTimeout(()=>ui.choose(cast[o.id].name,'„'+last+' '+o.q.line+'“',[['Selge',()=>{}]],{who:o.g}),50)]]:[],['Head päeva',()=>{}]],{who:o.g})
}
const speak=()=>{
  if(!people.size||p.room!=='city'||w.game||down()||p.ride||p.seat||p.carry||busy())return false
  for(const o of people.values())if(!isDown(o.g)&&distance(o.g.position)<(o.q.sit?3.1:2.5))return ask('E','Räägi · '+cast[o.id].name,()=>talk(o))
  return false
}
// B2111: whoever stands beside one comes before a mission that can only be done once more there (mission.js), not before the next one.
onPrompt(75.449,()=>!story.view?.open&&speak())
onPrompt(78.374,speak)
onFrame(304.66,()=>{
  if(performance.now()>next){next=performance.now()+500;places();folkHere()}
  if(!people.size)return seldom
  for(const o of people.values()){
    if(isDown(o.g))continue
    pose(o,G.elapsed+o.n,false)
    if(o.q.sit)seated(o.body.userData.joints,o.n+2,G.elapsed)
    else swing(o.g,distance(o.g.position)<8?headingTo(o.g.position,p):o.q.at.a,.08)
  }
})
testApi({wasteStoryStreet:{built,people,spots,side:()=>side(story.view?.chose)}})
