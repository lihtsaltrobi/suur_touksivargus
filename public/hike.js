// B2321: walking the trails: the boards are read, the pieces walked are remembered with the player until all of a trail is, a word when the foot first
// sinks or a wheel meets the boardwalk, the trail heads on the map and the page „Rajad“ under the books of birds and animals.
import './hike-art.js'
import './hike-plants.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,ui,town,down,seldom,phoneApp} from './game.js'
import {toast,mapMarks} from './hud.js'
import {mapPaint} from './map-view.js'
import {ping} from './sound.js'
import {puff} from './puffs.js'
import {releaseMouse} from './input.js'
import {card,heading,list,row,note,button,bar} from './phone-ui.js'
import * as named from './name-store.js'
import * as R from './hike-rules.js'
import {soft} from './hike-ground.js'
import {shelve,has} from './nature-book.js'
import {books,cap} from './nature-rules.js'

const KEY='rajad'
let state={},owner,was=null,told=false,warned=-99,sunk=0,rolled=0
function load(){const name=p.name||'';if(owner===name&&!named.stale(KEY))return;owner=name;state=named.load(KEY,name,v=>R.clean(v),()=>({}))}
const save=()=>named.save(KEY,owner,state)
const of=t=>state[t.id]??={been:'0'.repeat(R.legs(t)),done:false,read:[]}
const have=t=>state[t.id]||{been:'',done:false,read:[]}
for(const t of R.trails)mapMarks.push({x:t.head.x,z:t.head.z,color:0x3c8a4a,icon:'R',label:t.name})

// On the big map the way itself, from where a metre is not lost in the line.
mapPaint.push((c,X,Y,scale)=>{
  if(scale<.05)return
  c.save();c.strokeStyle='#d9b27a';c.lineWidth=Math.max(2,Math.min(5,2*scale));c.lineJoin='round'
  for(const t of R.trails){if(X(t.box[2],0)<0||X(t.box[0],0)>c.canvas.width||Math.max(Y(0,t.box[1]),Y(0,t.box[3]))<0||Math.min(Y(0,t.box[1]),Y(0,t.box[3]))>c.canvas.height)continue;c.beginPath();for(const [x,z] of t.points)c.lineTo(X(x,z),Y(x,z));c.stroke()}
  c.restore()
})
const free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.ride&&!down()&&!G.passenger
const percent=t=>Math.floor(R.share(t,have(t).been)*100)
const km=m=>(m/1000).toFixed(1).replace('.',',')+' km'
onFrame(493.85,dt=>{
  const t=!w.game&&p.room==='city'&&town.current?.(p.x,p.z),h=t?.hikes
  if(!h){was=null;return seldom}
  if(p.ride){
    was=null
    // Driven against the edge of the boardwalk.
    const pace=Math.abs(p.speed||0),stopped=rolled>1.2&&pace<rolled*.6;rolled=pace
    if(stopped&&G.elapsed>warned+20&&h.pieces.some(q=>{const a=Math.max(0,Math.min(q.l,(p.x-q.x)*q.dx+(p.z-q.z)*q.dz));return Math.hypot(p.x-q.x-q.dx*a,p.z-q.z-q.dz*a)<q.half+3})){warned=G.elapsed;toast('Laudtee on jalakäijatele. Jäta sõiduk siia.')}
    return
  }
  if(!free()){was=null;return}
  const went=was?Math.hypot(p.x-was.x,p.z-was.z):0
  if(went>.5&&soft(t,p.x,p.z)&&p.y<t.height(p.x,p.z)+.5&&!p.swimming){
    sunk+=went;if(sunk>1.1){sunk=0;for(let i=0;i<3;i++)puff('spray',p.x+(i-1)*.15,p.y+.08,p.z+.1,(i-1)*.5,.3,.45)}
    if(!told){told=true;toast('Jalg vajub samblasse. Laudteel on kergem.')}
  }
  if(was&&went<.5)return
  // A leap is no walk.
  if(!was||went>12){was={x:p.x,z:p.z};return}
  was={x:p.x,z:p.z};load()
  for(const q of h.trails){
    if(have(q).done)continue
    const before=have(q).been,been=R.walked(q,before,p.x,p.z);if(been===before||!/1/.test(been))continue
    const o=of(q);o.been=been
    if(R.whole(q,been)){o.done=true;ping();toast(q.name+' läbitud · '+km(q.length)+(o.read.length<q.boards.length?' · tahvleid loetud '+o.read.length+'/'+q.boards.length:' · kõik tahvlid loetud'))}
    save()
  }
})

let said=''
const show=(title,text,answers)=>{releaseMouse();said=text;return ui.choose(title,text,answers)}
const openBook=book=>{if(!phoneApp.open)phoneApp.toggle?.();phoneApp.use(book)}
function read(t,b){
  load();const o=of(t);if(!o.read.includes(b.i)){o.read.push(b.i);save()}
  const answers=[['Selge',()=>{}]]
  if(b.book)answers.push([books[b.book[0]].title+': '+books[b.book[0]].rules.kinds[b.book[1]].name+(has(...b.book)?', nähtud':', veel nägemata'),()=>openBook(b.book[0])])
  show(b.title,b.text,answers)
}
function head(t){
  load();const o=have(t),next=t.boards.find(b=>!o.read.includes(b.i))
  show(t.name,t.say+' '+(t.round?'Ring on ':'Ühe otsa pikkus on ')+km(t.length)+'. '+(o.done?'Oled selle raja läbinud.':percent(t)?'Käidud on '+percent(t)+'%.':'Läbitud saab ta siis, kui oled käinud otsast lõpuni.'),
    [['Lähen rajale',()=>{}],...next?[['Juhata järgmise tahvlini',()=>lead(next,next.title)]]:[]])
}
const lead=(q,name)=>{w.trip?.load();w.trip?.choose({kind:'place',name,x:q.x,z:q.z})}
onPrompt(227.42,()=>{
  if(!free()||p.carry)return false
  const h=town.current?.(p.x,p.z)?.hikes;if(!h)return false
  for(const t of h.trails){
    if(Math.hypot(t.head.x-p.x,t.head.z-p.z)<R.READ+.6)return ask('E','Loe rajatahvlit',()=>head(t))
    for(const b of t.boards)if(Math.abs(b.x-p.x)<R.READ&&Math.abs(b.z-p.z)<R.READ&&Math.hypot(b.x-p.x,b.z-p.z)<R.READ&&Math.abs(p.y-town.height(b.x,b.z))<1.6)return ask('E','Loe tahvlit: '+b.title,()=>read(t,b))
  }
  return false
})

// ---- The page under the books.
const met=(t,what)=>[...new Set((t[what]||[]).map(q=>q[0]))]
const names=(t,what,book)=>met(t,what).map(k=>books[book].rules.kinds[k].name+(has(book,k)?' (nähtud)':'')).join(', ')
shelve({title:'Rajad',
  sub:()=>{load();const n=R.trails.filter(t=>have(t).done).length;return n?'Läbitud '+n+' '+(n===1?'rada':'rada')+', kokku '+km(R.trails.filter(t=>have(t).done).reduce((s,t)=>s+t.length,0)):'Õppe- ja matkarajad üle Eesti'},
  value:()=>R.trails.filter(t=>have(t).done).length+'/'+R.trails.length,
  page(){
    load()
    return [heading('Rajad'),...R.trails.map(t=>{const o=have(t),b=names(t,'birds','bird'),a=names(t,'beasts','beast');return card(row({lead:'route',title:t.name,sub:t.where+' · '+km(t.length)+(t.round?' · ring':''),value:o.done?'Läbitud':percent(t)+'%'}),bar(o.done?1:R.share(t,o.been)),
      note(t.say),note('Tahvleid loetud '+o.read.length+'/'+t.boards.length+(b||a?'. Siin elab: '+[b,a].filter(Boolean).join(', '):'')+'.'),button('Juhata raja algusesse',()=>lead(t.head,t.name),'','route'))})]
  },
  of(book,kind){const l=R.trails.filter(t=>met(t,book==='bird'?'birds':'beasts').includes(kind));return l.length?[note('Rada, kus teda kohata: '+l.map(t=>t.name).join(', ')+'.')]:[]}
})
testApi({hike:{rules:R,get state(){return state},get said(){return said},load,save,read:(id,i)=>{const t=R.trailOf(id);read(t,t.boards[i])},head:id=>head(R.trailOf(id)),put(o){state=R.clean(o);save()}}})
