// B2417: the stamps of Hiiumaa's three lighthouses (hiiu-stamp-rules.js; kept by server/hiiu-stamps.mjs): a small red box on the rail of each gallery, the card they go on, and
// the badge Majakavaht for all three, worn on the back like those of whole towns (explorer-badge.js).
import {G,w,p,net,outside,onFrame,onPrompt,onSetup,ask,testApi,seldom} from './game.js'
import {dispose} from './art.js'
import {toast} from './hud.js'
import {thud,ping} from './sound.js'
import {releaseMouse} from './input.js'
import {windowFrame,note,action,actions} from './window-ui.js'
import {track} from './job-registry.js'
import {headingOf} from './facing.js'
import {stampBox} from './hiiu-tasks-art.js'
import * as R from './hiiu-stamp-rules.js'

let view=null,asked=-99,box=null,open=null
const free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.ride&&!G.passenger
// ---- The card: three round stamps, each with its tower; an empty place is a dotted ring.
const tower={
  kopu(c){c.beginPath();c.moveTo(-34,46);c.lineTo(-14,-22);c.lineTo(14,-22);c.lineTo(34,46);c.closePath();c.fill();c.fillRect(-24,18,-16,28);c.fillRect(24,18,16,28);c.fillRect(-10,-40,20,18)},
  ristna(c){c.beginPath();c.moveTo(-15,46);c.lineTo(-9,-20);c.lineTo(9,-20);c.lineTo(15,46);c.closePath();c.fill();c.fillRect(-14,-24,28,5);c.fillRect(-7,-40,14,16)},
  tahkuna(c){c.beginPath();c.moveTo(-13,46);c.lineTo(-7,-28);c.lineTo(7,-28);c.lineTo(13,46);c.closePath();c.fill();c.fillRect(-11,-32,22,5);c.beginPath();c.arc(0,-36,7,Math.PI,0);c.fill()}
}
const INK={kopu:'#2f5f4f',ristna:'#a3281f',tahkuna:'#23456b'}
function card(){
  const c=document.createElement('canvas');c.width=900;c.height=330;c.style.width='calc(100% - 48px)';c.style.marginTop='10px';c.setAttribute('role','img');c.setAttribute('aria-label','Templid: '+R.count(view?.got)+' kolmest')
  const g=c.getContext('2d');g.fillStyle='#f1ead6';g.fillRect(0,0,900,330);g.textAlign='center';g.textBaseline='middle'
  R.stamps.forEach((s,i)=>{
    const at=view?.got?.[s.id],ink=INK[s.id];g.save();g.translate(160+i*290,160);g.lineWidth=at?7:3;g.strokeStyle=at?ink:'#a89f86';g.fillStyle=at?ink:'#a89f86'
    if(at)g.rotate([-.13,.07,-.05][i]);else g.setLineDash([9,9]);g.beginPath();g.arc(0,0,118,0,7);g.stroke()
    if(at){g.lineWidth=2.5;g.beginPath();g.arc(0,0,106,0,7);g.stroke();g.save();g.translate(0,-8);g.scale(1.05,1.05);tower[s.id](g);g.restore()}
    g.font='800 28px DM, Arial, sans-serif';g.fillText(s.name.toUpperCase(),0,at?-72:-6);g.font='600 22px DM, Arial, sans-serif';g.fillText(at?R.day(at):'koht ootab',0,at?66:28);g.restore()
  })
  return c
}
export function show(){
  releaseMouse();open?.close();const got=view?.got||{},n=R.count(got),next=R.stamps.find(s=>!got[s.id])
  const d=open=windowFrame({title:'Kolm majakat',id:'majakad',draw:()=>{const whole=R.whole(view?.got);return [card(),...R.stamps.filter(s=>view?.got?.[s.id]).map(s=>note(s.name+': '+s.about)),
    note(whole?'Kõik kolm käes. Sinu märk on Majakavaht.':'Tempel ripub iga majaka rõdul käsipuu küljes. '+(next?next.name+': '+next.side+'.':'')),
    whole&&actions(action(view.worn?'Võta märk seljast':'Kanna märki',()=>net.send({hiiu:{o:'wear',on:!view.worn}}))),
    !whole&&next&&actions(action('Näita teed: '+next.name,()=>{w.trip?.load();w.trip?.choose({kind:'place',name:next.name+' tuletorn',x:next.w.x,z:next.w.z});d.close()}))]},onShut:()=>{d.remove();if(open===d)open=null}})
  d.win.open();if(n===0&&!view)ask4()
}
const ask4=()=>{asked=G.elapsed;net.send({hiiu:{o:'stamps'}})}
function receive(o){
  if(o.error)return toast(o.error)
  view={got:o.got,worn:o.worn};G.hiiuBadge=o.worn?R.badge:undefined;if(o.worn&&!p.badge)p.badge=R.badge;else if(!o.worn&&p.badge===R.badge)delete p.badge
  if(o.new){const s=R.stampOf(o.new);thud(1.6);show();toast(s.got);if(o.whole)setTimeout(()=>{ping();toast('Kolm majakat, kolm templit. Sa oled nüüd Majakavaht.',6000)},2600)}
  else if(open)open.win.draw()
}
onSetup(()=>{net.onStamps=receive})
onPrompt(227.453,()=>{
  if(!box||!free())return false
  const s=R.boxBy(p.x,p.z,p.y-R.foot[box.id]);if(!s)return false
  if(!view){if(G.elapsed-asked>5)ask4();return false}
  return view.got[s.id]?ask('E','Vaata templikaarti',show):ask('E','Löö tempel: '+s.name,()=>{if(G.elapsed-asked<1)return;asked=G.elapsed;net.send({hiiu:{o:'stamp',id:s.id}})})
})
onFrame(493.883,()=>{
  const s=p.room==='city'&&!w.game?R.stamps.find(s=>Math.abs(s.x-p.x)<70&&Math.abs(s.z-p.z)<70):null
  if(box&&box.id!==s?.id){dispose(box.g);box=null}
  if(s&&!box){const g=stampBox(outside);g.position.set(s.x-s.dx*.12,R.foot[s.id]+s.y+1.02,s.z-s.dz*.12);g.rotation.y=headingOf(s.dx,s.dz);box={id:s.id,g}}
  if(s&&!view&&G.elapsed-asked>6)ask4()
  return seldom
})
track('majakad',{at:q=>{let b=null,d=Infinity;for(const s of R.stamps)if(!view?.got[s.id]){const e=Math.hypot(s.w.x-q.x,s.w.z-q.z);if(e<d){d=e;b=s}}return b?{x:b.w.x,z:b.w.z,label:b.name+' tuletorn'}:{x:R.stamps[0].w.x,z:R.stamps[0].w.z,label:'Kõpu tuletorn'}},
  start:()=>{if(!view)ask4()},step:()=>view&&R.whole(view.got)?null:{i:view&&R.count(view.got)?1:0},note:()=>view&&R.whole(view.got)?'Kõik kolm templit on käes':''})
testApi({majakad:{rules:R,get view(){return view},get box(){return box},show}})
