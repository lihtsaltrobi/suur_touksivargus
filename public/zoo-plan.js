// B2104: the zoo's plan, on its boards and in the hand of who has a ticket: the fence, paths and ponds drawn in little with the enclosures as
// numbers, a list of them, and who is fed when. A choice leads there. The paths are the city map's own (zoo-place.js: the rest).
import {enclosures,boundary,gate,base} from './zoo-place.js'
import {main,feedings,clock,timeOf,isOut} from './zoo-rules.js'
import {windowFrame,entry,note} from './window-ui.js'
import {p,town} from './game.js'
import {releaseMouse} from './input.js'

const X=[-4760,-3590],Z=[1405,2675],W=880,H=Math.round(W*(Z[1]-Z[0])/(X[1]-X[0]))
const at=(x,z)=>[(x-X[0])/(X[1]-X[0])*W,(z-Z[0])/(Z[1]-Z[0])*H]
const path=(c,line)=>{c.beginPath();line.forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](...at(x,z)))}
function draw(canvas,o){
  canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');c.fillStyle='#cfdcb6';c.fillRect(0,0,W,H);c.lineJoin=c.lineCap='round'
  path(c,boundary);c.closePath();c.fillStyle='#e6ecd2';c.fill()
  const seen=new Set();c.strokeStyle='#cdb98a'
  for(const t of town.tiles.values())for(const w of t.ways||[])if(w.line&&w.width<=6&&!seen.has(w.line)&&w.line.some(([x,z])=>x>X[0]&&x<X[1]&&z>Z[0]&&z<Z[1])){seen.add(w.line);c.lineWidth=Math.max(3,w.width*1.2);path(c,w.line);c.stroke()}
  path(c,boundary);c.strokeStyle='#3d5a45';c.lineWidth=4;c.stroke()
  c.font='bold 25px sans-serif';c.textAlign='center';c.textBaseline='middle'
  enclosures.forEach((q,i)=>{path(c,q.ring);c.closePath();c.fillStyle='#c9a868';c.fill();c.strokeStyle='#6e4a2c';c.lineWidth=2.5;c.stroke();if(q.pool){path(c,q.pool);c.closePath();c.fillStyle='#7fb0c6';c.fill()}
    const [x,y]=at(q.centre.x,q.centre.z);c.beginPath();c.arc(x,y,19,0,7);c.fillStyle=o.goal===q.id?'#d8231f':o.signs.includes(q.id)?'#3f7d4a':'#fffdf4';c.fill();c.strokeStyle='#26352b';c.lineWidth=2;c.stroke();c.fillStyle=o.goal===q.id||o.signs.includes(q.id)?'#fff':'#26352b';c.fillText(i+1,x,y+1)})
  c.font='bold 23px sans-serif';for(const [q,t] of [[gate,'VÄRAV'],[base,'KÖÖK']]){const [x,y]=at(q.x,q.z);c.lineWidth=6;c.strokeStyle='#fffdf4';c.strokeText(t,x+(t==='KÖÖK'?52:0),y-(t==='KÖÖK'?0:20));c.fillStyle='#26352b';c.fillText(t,x+(t==='KÖÖK'?52:0),y-(t==='KÖÖK'?0:20));c.fillRect(x-6,y-6,12,12)}
  const [x,y]=at(p.x,p.z);c.save();c.translate(x,y);c.rotate(-(p.a||0));c.beginPath();c.moveTo(0,-20);c.lineTo(13,15);c.lineTo(0,7);c.lineTo(-13,15);c.closePath();c.fillStyle='#1d62c9';c.fill();c.lineWidth=3;c.strokeStyle='#fff';c.stroke();c.restore()
}
let frame=null
// o: {signs, goal, T, season, go(id), stop()}
export function open(o){
  frame?.win.shut();frame?.remove();releaseMouse()
  const far=q=>Math.round(Math.hypot(q.sign.x-p.x,q.sign.z-p.z)/10)*10+' m',go=id=>{frame.win.shut();o.go(id)}
  frame=windowFrame({title:'Loomaaia plaan',id:'zooPlan',tabs:[['map','Plaan'],['list','Loomad'],['food','Söögiajad']],draw(tab){
    const stop=o.goal&&entry('Lõpeta teejuhatus','',()=>{frame.win.shut();o.stop()})
    if(tab==='map'){
      const canvas=document.createElement('canvas');canvas.style.cssText='display:block;margin:0 auto;max-width:100%;max-height:56vh;border-radius:8px;cursor:pointer';canvas.setAttribute('aria-label','Loomaaia plaan');draw(canvas,o)
      canvas.onclick=e=>{const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;let best=70,id='';for(const q of enclosures){const [u,v]=at(q.centre.x,q.centre.z),d=Math.hypot(u-x,v-y);if(d<best){best=d;id=q.id}}if(id)go(id)}
      return [stop,canvas,note('Loetud silte '+o.signs.length+' / '+enclosures.length+'. Vajuta numbrile ja tee juhatatakse kätte.')]
    }
    if(tab==='list')return [stop,...enclosures.map((q,i)=>entry((i+1)+' · '+main(q).name,far(q),()=>go(q.id),{help:(o.signs.includes(q.id)?'Silt loetud. ':'Silt lugemata. ')+(isOut(q,o.T,o.season)?'Praegu väljas.':'Praegu oma majas.')}))]
    const now=timeOf(o.T)
    return [stop,...feedings.map(f=>{const q=enclosures.find(e=>e.id===f.id),on=now>=f.m&&now<f.m+40;return entry(clock(f.m)+' · '+main(q).name,on?'praegu':now>f.m?'homme':far(q),()=>go(q.id),{help:'Menüüs: '+main(q).menu+'.'})})]
  }})
  frame.win.open()
}
