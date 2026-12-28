import {dispose,box,cyl,orb,spire,group,sign,batch,white} from '../../art.js'
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {now as today} from '../../season.js'
import * as sound from '../../sound.js'
import {tee,hack,hog,back,side,house,radius,teamNames,teePower,launch,swing,slide,frameTime,start,teamOf,teamToThrow,thrower,admit,thrown,settle,computer,count,pay,ends,perTeam,turnTime} from './rules.js'
import {earn} from '../../earn.js'
// B892: curling on the ice of Šnelli tiik in winter. Two teams throw in turn; alone you play the computer.
const here={x:158.5,z:65}
export const manifest={name:'Jääkeegel',at:along(here.x,here.z),icon:'◎',color:0x7fd3f2,peaceful:true}
const colors=[0xd8343d,0xffc61a],shades=['#d8343d','#ffc61a']
let w,meshes,hud,aim,spin,held,shot,seen,board,shown,paid,busy,melt,leave
const now=()=>w.now()/1000,game=()=>w.state.curl
export function scenery(t){
  const x=here.x+3.2,z=here.z-2.2,y=t.height(x,z),g=group(t.g,x,y,z,-.6)
  for(const s of [-1,1])box(g,0x5f452c,s*1.1,.9,0,.12,1.8,.12);for(const [i,c] of colors.entries())stone(group(g,-.5+i,0,.5),c)
  const b=box(g,0x8a6139,1.35,.8,.1,.04,1.6,.04);b.rotation.z=-.2;box(g,0x2f74c0,1.5,.05,.1,.34,.1,.14)
  batch(g);sign(g,'JÄÄKEEGEL',0,1.45,.08,2,.5,'#163c78','#ffffff');t.keep.push([x,z,2.2])
}
function stone(g,color){
  cyl(g,0x8f979f,0,.09,0,radius*2,.15,radius*2);cyl(g,color,0,.18,0,radius*1.5,.04,radius*1.5);box(g,color,0,.26,.0,.05,.05,.2);box(g,color,0,.22,.08,.05,.1,.05)
}
function rink(){
  const g=group(w.root)
  box(g,0xe9f3f8,0,-.36,0,120,.5,120);box(g,0xbfe2f0,0,-.05,0,26,.1,50);box(g,0xdff2fa,0,-.01,-1,side*2,.04,38)
  // The house: rings round the tee, then the lines across and along.
  for(const [i,[r,c]] of [[house,0x2f74c0],[1.22,white],[.61,0xd8343d],[.18,white]].entries())cyl(g,c,0,.012+i*.004,tee,r*2,.012,r*2)
  for(const z of [tee,hog,back+.35])box(g,z===hog?0xd8343d:0x26323f,0,.03,z,side*2,.006,.05)
  box(g,0x26323f,0,.03,-1,.03,.006,30)
  for(const s of [-1,1]){box(g,0x26323f,s*.2,.06,hack+.6,.14,.1,.3);for(let z=-18;z<=16;z+=4)box(g,(z/4)%2?0xffffff:0x163c78,s*(side+.18),.14,z,.14,.28,4)}
  box(g,0x163c78,0,.14,back-.45,side*2+.5,.28,.14)
  // Snow banks, firs, lanterns and benches around the ice.
  for(let i=0;i<34;i++){const a=i/34*Math.PI*2,x=Math.cos(a)*(15+i%3),z=Math.sin(a)*(27+i%4);orb(g,0xf7fbfd,x,.1,z,5+i%3,1.6+i%2*.5,5);if(i%2){const h=4+i%5,X=x*1.35,Z=z*1.2;cyl(g,0x5b4330,X,.6,Z,.3,1.4,.3);for(let k=0;k<3;k++)spire(g,k?0x2f5d46:0x284f3c,X,1.4+h*(.2+k*.25),Z,2.8-k*.7,h*.42,2.8-k*.7)}}
  for(const s of [-1,1])for(const z of [-12,0,12]){cyl(g,0x2b3440,s*6,1.6,z,.1,3.2,.1);orb(g,0xffe9a8,s*6,3.3,z,.4,.4,.4);box(g,0x8a6139,s*4.6,.42,z+4,.5,.08,2.2);for(const k of [-.8,.8])box(g,0x2b3440,s*4.6,.2,z+4+k,.4,.4,.08)}
  for(const s of [-1,1])for(const z of [-12,0,12]){
    const x=s*4.6
    for(const d of [-1,1]){
      box(g,0x2b3440,x+s*.212,.739,z+4+d*.81,.065,.745,.065)
      box(g,0xf7fbfd,x,.468,z+4+d*.91,.485,.047,.388)
    }
    for(const h of [.772,.971])box(g,0x865335,x+s*.206,h,z+4,.077,.161,2.2)
    box(g,white,x+s*.206,1.069,z+4,.108,.053,2.229)
    cyl(g,0x263346,s*6,.312,z,.287,.625,.287)
    cyl(g,0x263346,s*6,3.124,z,.473,.109,.473)
    spire(g,0x263346,s*6,3.528,z,.661,.244,.661)
    for(const d of [-1,1])box(g,0x263346,s*6+d*.187,3.299,z,.032,.388,.042)
  }
  for(const s of [-1,1])box(g,0x2b3440,s*3.3,1.7,back-2.4,.14,3.4,.14)
  batch(g)
  for(const s of [-1,1])w.solids.push(solid(s*12,0,.4,52,3));for(const z of [-24,20])w.solids.push(solid(0,z,26,.4,3))
}
// The scores over the far end and, on screen, aim, spin and the power bar.
function scores(g){
  const text=g?'PUNANE '+g.score[0]+' : '+g.score[1]+' KOLLANE':'JÄÄKEEGEL',small=g?(g.over?'mäng läbi':(g.end+1)+'. voor / '+ends):'2 vooru · '+perTeam+' kivi kummalgi'
  if(text+small===shown)return
  for(const s of board||[])dispose(s)
  shown=text+small;board=[sign(w.root,text,0,3,back-2.3,6.4,.8,'#14202e','#ffffff'),sign(w.root,small,0,2.35,back-2.3,3.4,.4,'#1f3b5c','#ffe27a')]
}
function panel(){
  const d=document.createElement('div');d.id='curl';d.lang='et'
  const narrow=innerWidth<760
  d.style.cssText='position:fixed;box-sizing:border-box;'+(narrow?'right:10px;top:165px;width:min(340px,76vw)':'left:50%;top:'+(innerHeight<500?118:120)+'px;transform:translateX(-50%);width:368px')+';padding:10px 14px;border-radius:10px;background:#172233e8;color:#fff;font:600 14px DM,system-ui,sans-serif;display:none;z-index:5;pointer-events:none'
  const at=(teePower*100).toFixed(0)
  d.innerHTML='<b></b><span style="float:right"></span><div style="position:relative;margin:8px 0 6px;height:18px;background:#2b3b52;border-radius:4px;overflow:hidden"><div style="position:absolute;left:'+(at-7)+'%;width:14%;top:0;bottom:0;background:#3c8f2b"></div><div style="position:absolute;left:0;top:0;bottom:0;width:0;background:#7fd3f2b0"></div></div><div style="font-weight:400"></div>'
  document.body.append(d);return d
}
function place(list){
  list.forEach((s,i)=>{
    const m=meshes[i]||(meshes[i]=group(w.root));m.visible=!!s;if(!s)return
    if(m.userData.team!==s[2]){m.clear();stone(m,colors[s[2]]);batch(m);m.userData.team=s[2]}
    m.position.set(s[0],.02,s[1])
  })
  meshes.forEach((m,i)=>{if(i>=list.length)m.visible=false})
}
const leader=()=>w.members[0]===w.net.id
// Every client plays the same slide from the same throw. Whoever is first in the room moves the game on.
function moving(g){
  const key=g.throw.at
  if(shot?.key!==key){shot={key,team:g.throw.team,...slide(g.stones,g.throw),teams:[...g.stones.map(s=>s[2]),g.throw.team],heard:0};sound.thud(2)}
  const t=now()-key,i=Math.min(shot.frames.length-1,Math.max(0,t/frameTime)),a=shot.frames[Math.floor(i)],b=shot.frames[Math.min(shot.frames.length-1,Math.ceil(i))],f=i%1
  place(a.map((p,k)=>p&&[...(b[k]?[p[0]+(b[k][0]-p[0])*f,p[1]+(b[k][1]-p[1])*f]:p),shot.teams[k]]))
  while(shot.hits[shot.heard]?.t<=t)sound.clang(6-Math.min(5,shot.hits[shot.heard++].v*2))
  shot.lead=a.at(-1)||shot.lead
  return t
}
const commit=patch=>{if(busy)return;busy=true;w.change({curl:patch},()=>{busy=false},()=>{busy=false})}
function release_(){
  const g=game();if(held==null||!g||g.throw||thrower(g,w.members)!==w.net.id){held=null;return}
  const power=swing(now()-held);held=null;commit(thrown(g,launch(aim,power,spin),now()))
}
export function enter(world){
  w=world;leave=w.leave;meshes=[];aim=0;spin=1;held=shot=board=null;seen='';shown='';paid=0;busy=false;melt=today.season!=='winter'
  rink();hud=panel();w.warp(3.4,hack+1.5,0)
}
export function key(code){if(code==='KeyF'&&held==null&&game()&&!game().throw&&!game().over&&thrower(game(),w.members)===w.net.id)held=now();if(code==='KeyQ')spin=spin===1?-1:1}
export function release(code){if(code==='KeyF')release_()}
// The thrower looks down the sheet; everyone follows the stone that slides.
export function view(camera){
  const g=game();if(!g||g.over)return false
  if(g.throw&&shot?.lead){const z=Math.max(tee+5,shot.lead[1]+5.5);camera.position.set(1.1,3.1,z+1);camera.lookAt(shot.lead[0]*.4,0,z-7.5);return true}
  if(!g.throw&&thrower(g,w.members)===w.net.id){camera.position.set(.9,2.1,hack+5);camera.lookAt(.45+aim*14,.4,hack-12);return true}
  return false
}
let line
function aimLine(on){
  line||=null
  if(!line||line.parent!==w.root){line=group(w.root,0,.03,hack);for(let i=1;i<=9;i++)box(line,0x163c78,0,0,-i*1.5,.07,.01,.7)}
  line.visible=on;line.rotation.y=-Math.atan(aim)
}
export function pose(body,id){
  const g=game(),j=body.userData.joints;body.position.y=0
  if(!g||g.throw||g.over||thrower(g,w.members)!==id)return
  body.position.y=-.42;j.body.rotation.x=-.35;j.legs[0].rotation.x=1.5;j.shins[0].rotation.x=-1.9;j.legs[1].rotation.x=-.3;j.shins[1].rotation.x=-1.2;j.arms[1].rotation.x=1.1;j.forearms[1].rotation.x=.2
}
export function tick(dt){
  if(melt){melt=false;w.toast('Šnelli tiik on sula · jääkeeglit mängitakse talvel');leave();return ' '}
  const g=game(),members=w.members,t=now(),me=w.net.id;scores(g)
  if(!g){hud.style.display='none';aimLine(false);w.prompt('E','Alusta mängu',()=>commit(start(w.members,now())));return 'Jääkeegel · '+(members.length>1?members.length+' mängijat':'üksi mängid arvuti vastu')+' · X tagasi'}
  const join=leader()&&admit(g,members);if(join)commit(join)
  const mine=teamOf(g,me),turn=thrower(g,members),mineNow=turn===me&&!g.throw&&!g.over,name=teamNames[teamToThrow(g)]
  const row=g.score[0]+' : '+g.score[1]
  if(g.throw){
    const gone=moving(g)
    if(gone>shot.seconds+1&&(leader()||gone>shot.seconds+4))commit(settle(g,shot.stones,now()))
  }else{shot=null;place(g.stones)}
  if(!g.throw&&!g.over&&t-g.since>(turn?turnTime:2)&&(leader()||t-g.since>turnTime+4))commit(thrown(g,computer(g),t))
  const turnKey=g.since+':'+g.turn
  if(mineNow){
    if(seen!==turnKey){seen=turnKey;aim=0;held=null;w.toast('Sinu kord · '+name.toLowerCase()+' kivi')}
    const k=c=>w.keys.has(c)?1:0;aim=Math.max(-.1,Math.min(.1,aim+(k('KeyD')+k('ArrowRight')-k('KeyA')-k('ArrowLeft'))*dt*.04))
    Object.assign(w.p,{x:-.35,z:hack+.75,a:0,moving:false})
    if(held!=null&&t-held>8)release_()
    const [title,left,bar,hint]=[hud.children[0],hud.children[1],hud.children[2].children[1],hud.children[3]]
    hud.style.display='block';title.textContent='Kivi '+(Math.floor(g.turn/2)+1)+' / '+perTeam;title.style.color=shades[teamToThrow(g)];left.textContent=Math.max(0,Math.ceil(turnTime-(t-g.since)))+' s'
    bar.style.width=(held==null?0:swing(t-held)*100)+'%';hint.textContent=(w.plain||String)('A ja D sihivad · Q pööre '+(spin>0?'paremale ↷':'vasakule ↶')+' · hoia F, lase lahti rohelisel')
  }else hud.style.display='none'
  aimLine(mineNow)
  if(g.over){
    const won=g.score[0]===g.score[1]?-1:+(g.score[1]>g.score[0])
    if(paid!==g.over){paid=g.over;const sum=t-g.over<20?pay(g,me):0;if(sum){earn(w.stats,sum,'jaakeegel');sound.ping()}w.toast(won<0?'Viik '+row:teamNames[won]+' võitis '+row+(sum?' · +€'+sum:''))}
    w.prompt('E','Uus mäng',()=>commit(start(w.members,now())))
    return (won<0?'Viik':teamNames[won]+' võitis')+' · '+row+' · X tagasi'
  }
  const c=count(g.stones),near=c.team<0?'':' · majas juhib '+teamNames[c.team].toLowerCase()
  return (g.end+1)+'. voor · '+row+' · '+(g.throw?name+' kivi libiseb':mineNow?'sinu kord':(turn?w.name(turn):'Arvuti')+' viskab')+near+(mine<0?' · vaatad pealt':'')
}
export function exit(){hud?.remove();w=meshes=hud=board=shot=line=null}
