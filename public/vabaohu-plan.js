// B1802: the plan of the Open Air Museum, on the board and in the hand: ways, houses, ponds and shore drawn in little, the things to
// see as dots (a filled one has been seen), and the way to the one that is chosen. One's own drawing from vabaohu-place.js.
import {sights,houses,ponds,boundary,parts,mills} from './vabaohu-place.js'
import {ui,p} from './game.js'
import {releaseMouse} from './input.js'

const X=[-6000,-5040],Z=[30,915],W=960,H=Math.round(W*(Z[1]-Z[0])/(X[1]-X[0]))
const at=(x,z)=>[(x-X[0])/(X[1]-X[0])*W,(z-Z[0])/(Z[1]-Z[0])*H]
const path=(c,line)=>{c.beginPath();line.forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](...at(x,z)))}
let ways=[]
export function draw(canvas,seen,goal){
  canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');c.fillStyle='#e9e3cf';c.fillRect(0,0,W,H);c.lineJoin=c.lineCap='round'
  c.strokeStyle='#cbb98d';for(const [wide,...line] of ways){c.lineWidth=Math.max(3,Math.min(9,wide*1.1));path(c,line);c.stroke()}
  c.fillStyle='#8fb4c0';for(const q of ponds){path(c,q);c.fill()}
  c.strokeStyle='#8a7a5a';c.lineWidth=2;c.setLineDash([7,6]);path(c,boundary);c.stroke();c.setLineDash([])
  c.fillStyle='#7a5a44';for(const h of houses){c.save();c.translate(...at(h.x,h.z));c.rotate(-h.a);c.fillRect(-h.l/2,-h.d/2,h.l,h.d);c.restore()}
  c.strokeStyle='#3a2e24';c.lineWidth=2.5;for(const m of mills){const [x,y]=at(m.x,m.z);c.beginPath();c.moveTo(x-9,y-9);c.lineTo(x+9,y+9);c.moveTo(x+9,y-9);c.lineTo(x-9,y+9);c.stroke()}
  c.font='bold 19px sans-serif';c.textAlign='center';c.textBaseline='middle'
  sights.forEach((s,i)=>{const [x,y]=at(s.x,s.z);c.beginPath();c.arc(x,y,14,0,7);c.fillStyle=goal===s.id?'#d8231f':seen.includes(s.id)?'#3f7d4a':'#fffdf4';c.fill();c.lineWidth=2;c.strokeStyle='#3a2e24';c.stroke();c.fillStyle=goal===s.id||seen.includes(s.id)?'#fff':'#3a2e24';c.fillText(i+1,x,y+1)})
  // Oneself, an arrow.
  const [x,y]=at(p.x,p.z);c.save();c.translate(x,y);c.rotate(-(p.a||0));c.beginPath();c.moveTo(0,-17);c.lineTo(11,13);c.lineTo(0,6);c.lineTo(-11,13);c.closePath();c.fillStyle='#1d62c9';c.fill();c.lineWidth=2.5;c.strokeStyle='#fff';c.stroke();c.restore()
}
export function nearest(px,py,r=44){let best=r,id='';for(const s of sights){const [x,y]=at(s.x,s.z),d=Math.hypot(x-px,y-py);if(d<best){best=d;id=s.id}}return id}
// o: {seen, goal, go(id), stop()}
export function open(o){
  releaseMouse();const box=document.createElement('div'),canvas=document.createElement('canvas'),note=document.createElement('p');box.append(canvas,note)
  canvas.style.cssText='display:block;width:100%;max-height:52vh;object-fit:contain;border-radius:8px;cursor:pointer';canvas.setAttribute('aria-label','Vabaõhumuuseumi plaan');note.style.margin='.5em 0 0'
  note.textContent='Nähtud '+o.seen.length+'/'+sights.length+'. Vajuta plaanil numbrile või vali kant.';draw(canvas,o.seen,o.goal)
  if(!ways.length)import('./vabaohu-ways.js').then(m=>{ways=m.ways;draw(canvas,o.seen,o.goal)}).catch(()=>{})
  const list=Object.entries(parts).map(([id,name])=>[name,()=>part(id,o)])
  if(o.goal)list.unshift(['Lõpeta teejuhatus',o.stop])
  const buttons=ui.choose('Vabaõhumuuseumi plaan',box,[...list,['Sulge',()=>{}]])
  canvas.onclick=e=>{const r=canvas.getBoundingClientRect(),k=Math.min(r.width/W,r.height/H),id=nearest((e.clientX-r.left-(r.width-W*k)/2)/k,(e.clientY-r.top-(r.height-H*k)/2)/k);if(id){buttons.at(-1).click();o.go(id)}}
}
function part(id,o){
  const list=sights.map((s,i)=>[s,i]).filter(([s])=>s.part===id).map(([s,i])=>[(i+1)+' · '+s.name+(o.seen.includes(s.id)?' ✓':'')+' · '+Math.round(Math.hypot(s.x-p.x,s.z-p.z)/10)*10+' m',()=>o.go(s.id)])
  releaseMouse();ui.choose(parts[id],'Kuhu lähed? Tee näidatakse kaardil ja maas.',[...list,['Tagasi plaani juurde',()=>open(o)]])
}
