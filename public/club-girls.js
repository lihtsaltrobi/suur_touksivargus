// B1576: the girls who always stand together in the clubs (club-girls-rules.js). Three of them on a ring off the dance
// floor, a glass in hand, swaying a little and turned to each other; E by them opens the talk: first always "Mul on kutt
// olemas." or a variation, then one to three things to try, each turned down. Now and then the boyfriend, a big made-up
// guy, turns up beside them for a line or two and stays a while. The dialog speaks the lines (hud.js ui.choose → voice.js:
// the clip if there is one, silent otherwise). Built with the room's root, so it goes with the room. The map clubs get
// it through places.js extras, Triinu baar (plugins/bar) through w.clubGirls, as minigames reach w.hire.
import {headingTo,faceToward} from './facing.js'
import {group,cyl,pedestrian} from './art.js'
import {sway} from './hinge.js'
import {wardrobe} from './crowd.js'
import {extras as placeExtras} from './places.js'
import {group as layout,seedOf,talk,say,near,stays,titles,prompt,buttons} from './club-girls-rules.js'
import {releaseMouse} from './input.js'
import * as sound from './sound.js'
import {testApi,onSetup,net,ui,down,w as game} from './game.js'

let shown=null,last=null
const glassOf=(o,c)=>{const h=group(o.userData.joints.forearms[1],0,-.42,-.06);cyl(h,c,0,0,0,.09,.2,.09);cyl(h,0xf2f6ff,0,.11,0,.1,.02,.1)}
const drinks=[0xe94f8a,0x46c6e8,0xf2c14e]

function gather(w,id,kind){
  const g=group(w.root),plan=layout(id,kind),seed=seedOf(id)
  const girls=plan.girls.map((q,k)=>{
    const o=pedestrian(g,q.seed%4,{...wardrobe(q.seed|1),model:1},true) // odd seeds dress as women (crowd.js)
    o.position.set(q.x,0,q.z);o.rotation.y=q.a
    glassOf(o,drinks[k%drinks.length])
    return {...q,o}
  })
  // The boyfriend: broad and tall, waiting out of sight until he comes.
  const f=plan.fellow,big=pedestrian(g,2,{...wardrobe(f.seed&~1),model:0,hair:0},true)
  big.scale.set(1.22,1.14,1.22);big.position.set(f.x,0,f.z);big.visible=false
  const room={w,id,g,seed,plan,girls,fellow:{...f,o:big},n:0,until:0,talking:-1}
  return room
}
function pose(room,t){
  const me=room.w.p
  room.girls.forEach((q,k)=>{
    const o=q.o,j=o.userData.joints
    o.userData.animate?.(t,false)
    // Turned to the middle, the one who answers to the player; a slow sway, the glass up now and then.
    const to=room.talking===k?headingTo(q,me):q.a
    o.rotation.y=to+.08*Math.sin(t*.7+k*2)
    sway(j.body,.04*Math.sin(t*1.1+k))
    j.arms[1].rotation.set(.75+(Math.sin(t*.4+k*1.9)>.85?.8:0),0,.12);j.forearms[1].rotation.set(1.1,0,0)
    j.arms[0].rotation.set(.2,0,-.12+.05*Math.sin(t*1.3+k));j.forearms[0].rotation.set(.3,0,0)
  })
  const b=room.fellow.o
  b.visible=room.until>t
  if(b.visible){
    b.userData.animate?.(t,false)
    // Arms folded, looking at the player.
    const j=b.userData.joints
    faceToward(b,me.x,me.z)
    for(let i=0;i<2;i++){j.arms[i].rotation.set(1.05,0,(i?-1:1)*.55);j.forearms[i].rotation.set(1.2,0,(i?1:-1)*.6)}
  }
}
// ---- The talk.
function chat(room){
  releaseMouse();sound.blip?.()
  const q=talk(room.seed,room.n++),girl=room.girls[q.who]
  room.talking=q.who
  last={room:room.id,who:girl.name,first:q.first,options:q.options.map(o=>o[0]),come:q.come,tried:null,no:null,fellow:[]}
  ui.choose(titles.girls,say(girl.name,q.first),q.options.map(([mine,no])=>[mine,()=>refuse(room,q,girl,mine,no)]),{who:girl.o})
}
function refuse(room,q,girl,mine,no){
  last.tried=mine;last.no=no
  if(!q.come)return ui.choose(titles.girls,say(girl.name,no),[[buttons.after,()=>{room.talking=-1}]],{who:girl.o})
  ui.choose(titles.girls,say(girl.name,no),[[buttons.uh,()=>arrive(room,q)]],{who:girl.o})
}
function arrive(room,q){
  const f=room.fellow,[a,b]=q.fellow,title=f.name+' · '+titles.fellow
  room.until=net.now()/1000+stays;room.talking=-1
  last.fellow.push(a)
  const leave=[buttons.leave,()=>{}]
  ui.choose(title,say(f.name,a),b?[[buttons.mhm,()=>{last.fellow.push(b);ui.choose(title,say(f.name,b),[leave],{who:f.o})}]]:[leave],{who:f.o})
}
// A room's group: its tick shows E by the group and poses them, exit lets go of it.
export function girlsIn(w,id,kind='club'){
  const room=gather(w,id,kind)
  shown=room
  return {
    tick(){
      const t=net.now()/1000
      pose(room,t)
      if(!ui.modal)room.talking=-1
      if(!ui.modal&&!down()&&near(room.plan,w.p))w.prompt('E',prompt,()=>chat(room))
      return ''
    },
    exit(){if(shown===room)shown=null}
  }
}
placeExtras.push((w,place)=>place.kind==='ooklubi'?girlsIn(w,'place-'+place.id,'club'):null)
onSetup(()=>{game.clubGirls=girlsIn})
testApi({clubGirls:{
  get room(){return shown&&{id:shown.id,x:shown.plan.x,z:shown.plan.z,girls:shown.girls.map(q=>({name:q.name,x:q.o.position.x,z:q.o.position.z})),
    fellow:{name:shown.fellow.name,visible:shown.fellow.o.visible}}},
  get last(){return last},
  chat:()=>shown&&chat(shown)
}})
