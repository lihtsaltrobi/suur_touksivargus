// B1474: the Harju tänav ice rink. In winter: white ice inside the boards on a level bed cut into the lot's
// slope, lights and speakers, the UISULAENUTUS hut renting skates, and loud made-up disco. Out of season the
// ice is gone and the hut is shut. The rules are in rink-rules.js.
import {T,group,box,cyl,sign} from './art.js'
import {grounds,floors,solid} from './city.js'
import {rink,world,local,hut,counter,price,open,onIce,cleared,skate,sprawl,boards,loudness,beat,stepSeconds} from './rink-rules.js'
import {now} from './season.js'
import {stageBus} from './stage-audio.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,net,stats,distance,down,afar,seldom} from './game.js'

const winter=()=>open(now.season)
const state={level:null,worn:false,skated:false,falls:0,aim:0}
const k={x:0,z:0,a:0,vx:0,vz:0}
grounds.push(cleared)
floors.push(t=>{if(Math.round(rink.x/300)*300===t.x&&Math.round(rink.z/300)*300===t.z)build(t)})

const wood=0x7a4a2a,dark=0x2a2f38,iceMat=new T.MeshStandardMaterial({color:0xe9f4ff,roughness:.12,metalness:.05})
const bulbMat=new T.MeshBasicMaterial({color:0xffe7a0}),bulbGeo=new T.SphereGeometry(.09,6,4)
function build(t){
  hutAt(t)
  if(!winter())return
  // The ice is level: as high as the highest ground under it, the low (street) side on a stone bed.
  let top=-Infinity,low=Infinity
  for(let u=-rink.w/2;u<=rink.w/2;u+=3)for(let v=-rink.l/2;v<=rink.l/2;v+=3){const q=world(u,v),h=t.height(q.x,q.z);top=Math.max(top,h);low=Math.min(low,h)}
  const L=state.level=top+.12,g=group(t.g,rink.x,L,rink.z,rink.a),bed=L-low+.4
  box(g,0x9c978c,0,-bed/2-.06,0,rink.w+.8,bed,rink.l+.8)
  const sheet=new T.Mesh(new T.BoxGeometry(rink.w,.1,rink.l),iceMat);sheet.position.y=-.04;sheet.receiveShadow=true;sheet.userData.own=true;g.add(sheet)
  // Painted lines under the ice: a red centre line and two blue ones.
  for(const [v,c] of [[0,0xc8312b],[-rink.l/6,0x2a5cc8],[rink.l/6,0x2a5cc8]])box(g,c,0,.012,v,rink.w-.4,.004,.3)
  t.solids.push(solid(rink.x,rink.z,rink.w+.8,rink.l+.8,L,rink.a))
  // The boards: white with a blue rail and a red kick strip, open on the west side for the gate.
  const side=(u0,v0,u1,v1)=>{
    const len=Math.hypot(u1-u0,v1-v0),mu=(u0+u1)/2,mv=(v0+v1)/2,along=Math.abs(v1-v0)>Math.abs(u1-u0)
    const [sw,sd]=along?[.14,len]:[len,.14]
    box(g,0xf3f5f7,mu,.55,mv,sw,1.1,sd);box(g,0x1d4f9c,mu,1.13,mv,sw+.08,.07,sd+.08);box(g,0xc8312b,mu,.12,mv,sw+.02,.22,sd+.02)
    const q=world(mu,mv);t.solids.push(solid(q.x,q.z,along?.3:len,along?len:.3,L+1.1,rink.a))
  }
  const hw=rink.w/2,hl=rink.l/2
  side(hw,-hl,hw,hl);side(-hw,-hl,hw,-hl);side(-hw,hl,hw,hl);side(-hw,-hl,-hw,-rink.gate);side(-hw,rink.gate,-hw,hl)
  // The arch over the gate.
  for(const d of [-1,1])box(g,dark,-hw-.1,1.6,d*(rink.gate+.15),.16,3.2,.16)
  const name=sign(g,'HARJU UISUVÄLJAK',-hw-.2,3.05,0,3.6,.55,'#1d4f9c','#ffffff');name.rotation.y=-Math.PI/2
  // Light masts at the corners and halfway, with strings of bulbs between them and speakers on the north pair.
  const masts=[[-hw-.6,-hl-.6],[hw+.6,-hl-.6],[hw+.6,hl+.6],[-hw-.6,hl+.6],[hw+.6,0],[-hw-.6,-hl/2],[-hw-.6,hl/2]]
  for(const [u,v] of masts){cyl(g,dark,u,3.4-.2,v,.16,7.2,.16);box(g,0xdfe6ee,u,6.9,v,.6,.25,.4)}
  for(const d of [-1,1]){const sp=group(g,d*(hw+.6),4.4,-hl-.6,Math.PI);box(sp,0x15171c,0,0,0,.7,1,.55);for(const y of [-.22,.22])cyl(sp,0x3a3f48,0,y,.29,.3,.02,.3).rotation.x=Math.PI/2}
  const ring=[[-hw-.6,-hl-.6],[hw+.6,-hl-.6],[hw+.6,0],[hw+.6,hl+.6],[-hw-.6,hl+.6],[-hw-.6,hl/2],[-hw-.6,-hl/2],[-hw-.6,-hl-.6]]
  for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1],[c,d]=ring[i],n=Math.max(2,Math.round(Math.hypot(c-a,d-b)/1.6))
    for(let j=1;j<n;j++){const f=j/n,sag=Math.sin(f*Math.PI)*.8,m=new T.Mesh(bulbGeo,bulbMat);m.position.set(a+(c-a)*f,6.6-sag,b+(d-b)*f);g.add(m)}
  }
  t.keep.push([rink.x,rink.z,rink.l/2+3])
}
// A small timber hut: counter window toward the gate path, skates hanging on the wall; shuttered out of season.
function hutAt(t){
  const y=t.height(hut.x,hut.z),g=group(t.g,hut.x,y,hut.z,hut.a),f=hut.d/2,o=winter()
  box(g,wood,0,1.3,0,hut.w,2.6,hut.d)
  for(let i=0;i<9;i++)box(g,i%2?0x8a5634:0x6f4126,0,.15+i*.29,f+.01,hut.w+.02,.26,.02)
  box(g,0x3b2b25,0,2.75,0,hut.w+.5,.18,hut.d+.6);box(g,0xf5fbff,0,2.88,0,hut.w+.4,.1,hut.d+.5)
  box(g,0x24303a,0,1.55,f+.03,1.8,.9,.04)
  if(o){
    box(g,0xffd88a,0,1.55,f+.04,1.6,.75,.02)
    box(g,0x9a6a40,0,1.08,f+.25,2.1,.08,.5)
    // Rental skates in a row under the window: boots and blades.
    for(let i=0;i<6;i++){const x=-1.25+i*.5;box(g,i%2?0x1c1c22:0xf0f0f0,x,.55,f+.12,.14,.24,.3);box(g,0xc9ced6,x,.4,f+.12,.03,.05,.34)}
  }else for(let i=0;i<4;i++)box(g,0x5a3a22,0,1.2+i*.22,f+.06,1.9,.2,.03)
  sign(g,'UISULAENUTUS',0,2.35,f+.05,2.6,.42,'#1d4f9c','#ffffff')
  sign(g,o?'Uisud €'+price:'SULETUD',0,.75,f+.06,1.2,.3,o?'#ffffff':'#8a1f1a',o?'#1d4f9c':'#ffffff')
  t.solids.push(solid(hut.x,hut.z,hut.w,hut.d,y+2.9,hut.a))
}

// Renting and giving back. The money stays with the player; the skates go back to the hut by themselves.
function rent(){
  if(stats.money<price)return toast('Uiskude laenutus maksab €'+price)
  stats.money-=price;state.worn=true;state.skated=false;sound.ping()
  toast('Uisud jalas · mine väravast jääle · W tõukab, S pidurdab, kiire pööre võib pikali visata')
}
function giveBack(why='Uisud tagastatud'){
  if(!state.worn)return
  state.worn=state.skated=false;k.vx=k.vz=0;toast(why)
}
const skating=()=>state.worn&&state.skated&&!p.ride&&!w.game&&p.room==='city'&&state.level!=null
// movement.js asks this before walking: true while the blades move the player.
G.skate=(dt,{forward,side,arrow})=>{
  if(!state.worn||p.ride||w.game||p.room!=='city'||state.level==null)return false
  if(!state.skated){
    if(!onIce(p.x,p.z,-.6))return false
    state.skated=true;Object.assign(k,{x:p.x,z:p.z,a:p.a,vx:0,vz:0});state.aim=p.a
  }
  // Moved by something else (a warp, a respawn): start again from there, or give the skates back off the ice.
  if(Math.hypot(p.x-k.x,p.z-k.z)>.5){
    if(!onIce(p.x,p.z)){giveBack('Uisud tagasi laenutusse');return false}
    Object.assign(k,{x:p.x,z:p.z,a:p.a,vx:0,vz:0});state.aim=p.a
  }
  // The mouse turns where one wants to face; the body follows as fast as the blades allow.
  state.aim+=Math.atan2(Math.sin(p.a-k.a),Math.cos(p.a-k.a))+arrow*dt*2
  state.aim=k.a+Math.max(-1.6,Math.min(1.6,state.aim-k.a))
  const r=skate(k,{forward,side},state.aim,dt)
  const out=boards(k)
  Object.assign(p,{x:k.x,z:k.z,a:k.a,y:state.level});G.vy=0;G.air=0;G.grounded=true;G.wall=null
  p.moving=forward>0||!!side
  if(out==='out'){giveBack('Uisud tagasi laenutusse');p.y=Math.max(p.y,state.level);return true}
  if(r.fell){
    // Down on the ice for about a second (game.js counts 1.65 s from p.fall).
    state.falls++;p.fall=net.now()-650;p.fallAngle=Math.atan2(-k.vx,-k.vz);sound.thud(2);net.update()
    toast('Kukkusid! Liiga järsk pööre')
  }
  return true
}
// While down the body slides on.
onFrame(221,dt=>{
  if(!state.worn)return seldom
  if(!skating()||!down())return
  sprawl(k,dt);boards(k);p.x=k.x;p.z=k.z;p.y=state.level;state.aim=k.a=p.a
})
// Leaving the ice any other way, or walking off with unused skates, returns them too.
onFrame(342,()=>{
  if(!state.worn)return seldom
  if(p.room!=='city'||w.game||p.ride||!winter())return giveBack()
  if(state.skated&&!onIce(p.x,p.z,.6)&&!down())return giveBack('Uisud tagasi laenutusse')
  if(distance(rink)>45)giveBack('Uisud viidi laenutusse tagasi')
})
onPrompt(158.7,()=>{
  if(p.room!=='city'||w.game||p.ride||p.seat||p.carry||distance(counter)>2.4)return
  if(!winter())return ask('E','Uisulaenutus · suletud, jää tuleb detsembris',()=>toast('Uisuväljak on avatud detsembrist veebruarini'))
  if(state.worn)return ask('E','Tagasta uisud',()=>giveBack())
  return ask('E','Laenuta uisud · €'+price,rent)
})

// The disco: on the server clock, so everyone at the rink hears the same bar.
const bus=stageBus('rink',.5),song={key:'rink',from:0,step:stepSeconds,events:beat}
onFrame(337,()=>{
  const d=p.room==='city'&&!w.game&&winter()?distance(rink):1e9
  bus.play(d<140?song:null,loudness(d,G.minutes),net.now()/1000)
  return afar(d,140)
})
testApi({rink:{rink,hut,counter,price,world,local,
  get open(){return winter()},get level(){return state.level},get worn(){return state.worn},get skating(){return state.worn&&state.skated},
  get falls(){return state.falls},get speed(){return Math.hypot(k.vx,k.vz)},get gain(){return bus.gain}}})
