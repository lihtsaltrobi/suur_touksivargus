// B893: Helmi Neoon plays the Rapla night club every hour at :45, and Rasmus Rändpill turns up with his
// guitar at a station square a few times an hour. Both run on the server clock, so everyone sees and
// hears the same; both play through the stage bus (V, the music volume in H, N hushed).
import {headingTo} from './facing.js'
import {sway} from './hinge.js'
import {T,box,cyl,orb,group,sign,pedestrian,ink,dispose} from './art.js'
import {G,w,p,net,scene,town,stats,onFrame,onPrompt,testApi,ask,distance,afar} from './game.js'
import {toast} from './hud.js'
import {folk,isDown} from './folk.js'
import {wardrobe} from './crowd.js'
import {dance} from './plugins/bar/party.js'
import {enter} from './rooms.js'
import {extras,visit} from './places.js'
import {boostUntil} from './shop-rules.js'
import * as sound from './sound.js'
import {stageBus} from './stage-audio.js'
import {clubId,club,artist,concert,concertBeat,stepSeconds,nextConcert,roamer,roaming,roamBeat,roamStep,roamLine,roamLevel,tipRange,tip,moodSeconds} from './concerts.js'

const now=()=>net.now()/1000
const live={forced:null,roam:null,stage:null,tips:0,lastTip:0,amount:3}
const inClub=()=>w.game?.id==='place-'+clubId
const clock=s=>new Date(s*1000).toLocaleTimeString('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit'})

// Unlit meshes with their own geometry, freed with the room.
function glow(g,c,x,y,z,sx,sy,sz){
  const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:c,fog:false}))
  m.userData.own=true;m.position.set(x,y,z);g.add(m);return m
}
// The stage in front of the DJ booth: riser, singer with a microphone, a synth, spotlights and a screen.
function stage(world){
  const g=group(world.root),y=.35
  world.wall(0,-3.4,4.4,1.8,y,0x1b1b2e)
  const edge=glow(g,artist.light,0,y-.04,-2.48,4.4,.06,.04)
  const f=group(g,0,y,-3.2,Math.PI),singer=pedestrian(f,1,wardrobe(893)).userData.joints
  cyl(g,ink,0,y+.75,-2.75,.04,1.5,.04);orb(g,0x333344,0,y+1.5,-2.75,.09,.12,.09)
  box(g,0x22222c,1.5,y+.85,-3.6,1.1,.08,.4);box(g,0xeeeeee,1.5,y+.9,-3.52,1,.02,.14)
  for(const x of [1.1,1.9])cyl(g,ink,x,y+.42,-3.6,.04,.84,.04)
  const beams=[-2.4,0,2.4].map(x=>{
    const pivot=group(g,x,6.7,-1.5)
    const cone=new T.Mesh(new T.ConeGeometry(.9,5.6,16,1,true).translate(0,-2.8,0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.15,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}))
    cone.userData.own=true;pivot.add(cone);pivot.cone=cone;return pivot
  })
  const c=document.createElement('canvas');c.width=640;c.height=170
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const screen=new T.Mesh(new T.PlaneGeometry(6,1.6),new T.MeshBasicMaterial({map,fog:false}))
  screen.userData.own=true;screen.position.set(0,5.4,-7.05);g.add(screen)
  return {g,f,singer,edge,beams,led:{c,map,key:''}}
}
function paint(led,top,bottom,color){
  const key=top+'|'+bottom
  if(led.key===key)return
  led.key=key
  const {c}=led,x=c.getContext('2d')
  x.fillStyle='#08070f';x.fillRect(0,0,c.width,c.height)
  x.textAlign='center';x.textBaseline='middle'
  x.fillStyle=color;x.font='900 56px DM, Arial';x.fillText(top,c.width/2,56,c.width*.92)
  x.fillStyle='#ffffff';x.font='700 32px DM, Arial';x.fillText(bottom,c.width/2,124,c.width*.92)
  led.map.needsUpdate=true
}
function show(q,t){
  const c=concert(t,live.forced),on=!!c?.live,b=on?c.t*artist.bpm/60:0,pulse=1-(b%1)*.7
  q.f.visible=!!c
  if(c){
    dance(q.singer,on?2:0,b*.5);q.singer.body.position.y=0
    q.singer.arms[0].rotation.set(1.9,0,.2);q.singer.forearms[0].rotation.x=1.2
  }
  q.edge.material.color.setHex(on?artist.light:0x333344).multiplyScalar(on?.4+.6*pulse:.5)
  q.beams.forEach((p,i)=>{
    p.visible=on;if(!on)return
    p.rotation.x=.35+.15*Math.sin(b*Math.PI/8+i);p.rotation.z=(i-1)*.3+.12*Math.sin(b*Math.PI/4+i*2)
    p.cone.material.color.setHex([0xff5fd2,0xffffff,artist.light][i]);p.cone.material.opacity=.06+.07*pulse
  })
  if(!c)paint(q.led,artist.name,'Kontsert iga tund :45 · järgmine '+clock(nextConcert(t)),artist.color)
  else if(!on)paint(q.led,artist.name+' · '+artist.song,'Algab '+Math.ceil(-c.t)+' s pärast',artist.color)
  else paint(q.led,artist.name,c.line||'♪ '+artist.song,artist.color)
  return c
}
extras.push((world,place)=>{
  if(place.id!==clubId)return
  const q=live.stage=stage(world)
  return {
    tick(t){
      const c=show(q,t)
      return !c?artist.name+' iga tund :45 · järgmine '+clock(nextConcert(t)):!c.live?artist.name+' algab '+Math.ceil(-c.t)+' s pärast':'♫ '+artist.name+(c.line?' · „'+c.line+'“':'')
    },
    exit(){if(live.stage===q)live.stage=null}
  }
})

// The club's sound: full inside, faint at its door in the city.
const clubBus=stageBus('club',.55),roamBus=stageBus('roamer',.5)
onFrame(337,()=>{
  const t=now(),c=concert(t,live.forced)
  const level=inClub()?1:p.room==='city'&&distance(club)<40?.15:0
  clubBus.play(c?.live&&{key:c.start,from:c.start,step:stepSeconds,events:concertBeat},level,t)
  if(!level)return afar(distance(club),40)
})

// The street singer: drawn when near, he faces the closest listener (you) and strums in time.
let figure=null,heard=''
function build(r){
  const y=town.height(r.x,r.z),g=group(scene,r.x,y,r.z),f=group(g),singer=pedestrian(f,2,wardrobe(77)),j=singer.userData.joints
  folk(f,{name:roamer.name,model:singer,lines:['Laul lohutab, eks?']}) // B1920
  const guitar=group(j.body,0,1.05,-.22,0)
  box(guitar,0x9a5a2a,.05,0,0,.42,.5,.12);cyl(guitar,ink,.05,.02,-.07,.12,.02,.12).rotation.x=Math.PI/2
  box(guitar,0x5a3416,-.35,.18,0,.55,.06,.05).rotation.z=.35
  cyl(g,0x3b2a1e,.7,.05,-.5,.24,.1,.24);cyl(g,0x3b2a1e,.7,.02,-.5,.36,.02,.36)
  sign(g,roamer.name+' · E jootraha',0,2.5,0,2.6,.38,'#3b2a1e','#ffe2b0',true)
  return {g,f,j,town:r.town,start:r.start}
}
onFrame(338,()=>{
  const t=now(),r=roaming(t,live.roam),d=r&&p.room==='city'?distance(r):1e9
  if(figure&&(!r||figure.start!==r.start||figure.town!==r.town||d>220)){dispose(figure.g);figure=null}
  if(r&&d<200&&!figure)figure=build(r)
  if(figure){
    const b=r.into*roamerBeats(),j=figure.j
    figure.g.position.y=town.height(r.x,r.z)
    figure.f.rotation.y=headingTo(r,p)
    sway(j.body,.04*Math.sin(b*Math.PI*2/3))
    j.arms[1].rotation.set(.9+.25*Math.abs(Math.sin(b*Math.PI)),0,-.3);j.arms[0].rotation.set(1.1,0,.5)
  }
  // Players nearby hear that he has started.
  if(r&&d<200&&heard!==r.town+r.start){heard=r.town+r.start;if(!w.game)toast('♪ '+roamer.name+' laulab '+r.label+' juures · E viskab kübarasse')}
  roamBus.play(r&&{key:r.town+r.start,from:r.start,step:roamStep,events:roamBeat},p.room==='city'?roamLevel(d):0,t)
  return afar(d,220)
})
const roamerBeats=()=>roamer.bpm/60

function doTip(){
  const t=performance.now()
  if(t-live.lastTip<350)return
  live.lastTip=t
  const r=tip(stats.money,live.amount)
  toast(r.text)
  if(!r.ok)return
  stats.money=r.money;live.tips++
  w.boostUntil=boostUntil(w.boostUntil||0,t,moodSeconds)
  live.amount=1+Math.floor(Math.random()*5)
  sound.blip();net.update()
}
onPrompt(157,()=>{
  if(p.room!=='city'||p.ride||p.seat)return
  const r=roaming(now(),live.roam)
  return r&&distance(r)<tipRange&&!isDown(figure?.f)&&ask('E','€'+live.amount+' kübarasse · '+roamer.name+' · '+roamLine(r.into),doTip)
})

testApi({concerts:{club,artist,roamer,
  force(start){live.forced=start},
  roam(town,start){live.roam=town?{town,start}:null},
  enterClub:()=>enter(visit(club)),
  get concert(){return concert(now(),live.forced)},
  get roaming(){return roaming(now(),live.roam)},
  get singer(){const q=live.stage;return q&&q.g.parent?{visible:q.f.visible,led:q.led.key}:null},
  get figure(){return figure&&{town:figure.town,start:figure.start,x:figure.g.position.x,z:figure.g.position.z}},
  get gain(){return clubBus.gain},
  get roamGain(){return roamBus.gain},
  get tips(){return live.tips},
  get prompt(){return G.action?.label}
}})
