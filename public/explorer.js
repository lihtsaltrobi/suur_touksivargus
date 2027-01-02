// B2102: Avastaja, the explorer: how much of Estonia and of each of its towns one has been to, street by street. The server
// finds the streets (server/explorer.mjs); here is the phone's app, the switch that colours them on the big map, the
// words when a mark is reached. The badge of who knows a whole town is explorer-badge.js.
import {onSetup,onUi,p,w,net,phoneApp,testApi} from './game.js'
import {el,mount,card,figure,facts,row,list,empty,heading,note,button,bar,segmented,input,redraw,keyed,select} from './phone-ui.js'
import {toast} from './hud.js'
import {mapPaint,mapSwitches} from './map-view.js'
import {share,prized,prizeOf,titleOf,nearest} from './explorer-rules.js'

const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const whole=n=>String(n).replace(/\B(?=(\d{3})+$)/g,' ')
const open=()=>phoneApp.open&&phoneApp.app==='explorer'
const stored='explorerMap'
let box=null,view=null,towns=null,asking=null,page='home',at=-1,q='',tab='towns',week=false,where=-1,shown=80,boards=new Map(),painted=false
try{painted=localStorage.getItem(stored)==='1'}catch{}

// ---- What the server keeps: the settlements once, the streets of each when they are looked at.
const got=new Map() // k -> {streets, has:Set, seen: Path2D, not: Path2D} or 'asked'
const read=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path+' '+r.status);return r.json()}
export function ask(){net.send({explorer:{get:true}})}
export const state=()=>view
async function loadTowns(){
  if(towns||asking)return
  asking=read('explorer/towns'+(view?'?v='+view.v:''))
  try{towns=(await asking).towns.map(([name,county,of,x0,z0,x1,z1],k)=>({k,name,county,of,x0,z0,x1,z1,plain:fold(name)}))}catch{setTimeout(()=>{asking=null;loadTowns()},8000);return}
  asking=null;own();if(open())draw()
}
async function loadTown(k){
  if(got.has(k)||!view)return
  got.set(k,'asked')
  try{got.set(k,{streets:(await read('explorer/'+k+'?v='+view.v)).streets,has:null});if(open())draw()}
  catch{setTimeout(()=>got.delete(k),8000)}
}
const has=k=>view?.found[k]||[]
const town=k=>typeof got.get(k)==='object'?got.get(k):null
function sets(k){const t=town(k);if(!t)return null;const list=has(k);if(t.n!==list.length){t.n=list.length;t.has=new Set(list);t.seen=t.not=null}return t}

// The page shows one's own badge from what the server said.
// B2411: or a county's title (sights.js); a town's badge put on takes that one off.
export function own(){if(view?.worn>=0)w.sightTitle='';p.badge=w.sightTitle?'pilt:'+w.sightTitle:view&&towns?towns[view.worn]?.name:undefined}
function heard(m){
  if(m.view){
    if(view&&view.v!==m.view.v){towns=null;got.clear()} // a new map since
    view=m.view;own();loadTowns();for(const [k] of view.last)loadTown(k)
    if(open())draw()
  }
  if(m.board){boards.set(m.board.k+'|'+m.board.week,m.board);if(open())draw()}
  if(m.new){
    const n=m.new
    if(view){(view.found[n.k]??=[]).push(n.i);view.n=n.n;view.last=[[n.k,n.i],...view.last].slice(0,6);if(n.done)view.done.push([n.k,n.done.first]);loadTown(n.k)}
    if(n.done)toast('🏅 '+n.town+' on avastatud: kõik '+n.of+' tänavat!'+(n.done.first?' Oled esimene.':'')+(n.done.prize?' +€'+whole(n.done.prize):''))
    else if(n.mark)toast('🧭 '+n.town+': '+(n.mark===100?'kõik tänavad käidud':n.mark+' % tänavatest käidud'))
    else if(n.round)toast('🧭 Avastaja: '+whole(n.round)+' tänavat käidud')
    if(open())draw()
  }
}

// ---- The app: all of Estonia, a settlement, the tables.
const go=(to,k=-1)=>{page=to;at=k;shown=80;if(k>=0)loadTown(k);if(to==='tables')askBoard();draw();phoneApp.refresh()}
const askBoard=()=>net.send({explorer:{board:at,week}})
const townRow=t=>{const n=has(t.k).length;return keyed(row({lead:'towns',title:t.name,sub:t.county,value:share(n,t.of),under:n+' / '+t.of,fn:()=>go('town',t.k)}),'t'+t.k)}
function here(){
  const c=p.room==='city'?p:w.back;if(!c||!towns)return -1
  let best=-1,size=Infinity
  for(const t of towns)if(c.x>=t.x0&&c.x<=t.x1&&c.z>=t.z0&&c.z<=t.z1){
    // The boxes overlap: of the settlements whose streets are read the one with the nearest street, else the smallest box.
    const o=town(t.k);loadTown(t.k)
    const d=o?Math.min(...o.streets.map(s=>nearest(s[2],c.x,c.z)[0])):1e6+(t.x1-t.x0)*(t.z1-t.z0)
    if(d<size){size=d;best=t.k}
  }
  return best
}
const metres=d=>d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1).replace('.',',')+' km'
function near(k,most){
  const t=sets(k),c=p.room==='city'?p:w.back;if(!t||!c)return []
  return t.streets.map(([name,,lines],i)=>t.has.has(i)?null:{i,name,at:nearest(lines,c.x,c.z)}).filter(Boolean).sort((a,b)=>a.at[0]-b.at[0]).slice(0,most)
}
const nearRow=o=>keyed(row({lead:'route',title:o.name,value:metres(o.at[0]),fn:()=>{w.trip?.load();w.trip?.choose({kind:'place',name:o.name,x:o.at[1],z:o.at[2]});toast('📍 '+o.name);phoneApp.close()}}),'n'+o.i)
const mapSwitch=()=>keyed(button(painted?'Kaardil värvitud':'Värvi kaardil',()=>{paint(!painted);draw()},painted?'go':'','towns'),'map')
function home(){
  const some=Object.keys(view.found).map(k=>towns[k]).filter(Boolean),find=input({type:'search',placeholder:'Otsi linna või küla',value:q,maxLength:40},'Otsi linna või küla')
  keyed(find,'find');find.oninput=()=>{q=find.value;draw()}
  const plain=fold(q.trim()),hits=plain?towns.filter(t=>t.plain.startsWith(plain)).concat(towns.filter(t=>!t.plain.startsWith(plain)&&t.plain.includes(plain))):some.sort((a,b)=>has(b.k).length-has(a.k).length)
  const last=view.last.map(([k,i])=>{const s=town(k)?.streets[i];return s&&row({lead:'check',title:s[0],sub:towns[k]?.name})}).filter(Boolean)
  const next=where>=0?near(where,4):[]
  return [
    card(figure('Eesti tänavatest käidud',share(view.n,view.total),whole(view.n)+' / '+whole(view.total)),bar(view.n/view.total),mapSwitch()),
    keyed(button('Edetabelid',()=>go('tables')),'tables'),
    ...next.length?[heading('Käimata lähedal','vajuta, siis juhatan'),list(...next.map(nearRow))]:[],
    ...last.length?[heading('Viimati avastatud'),list(...last)]:[],
    heading('Linnad ja külad'),find,
    hits.length?list(...hits.slice(0,shown).map(townRow)):plain?empty('towns','Sellist kohta ei leidnud'):empty('towns','Ühtegi tänavat pole veel käidud','Mine jala, auto või bussiga mööda tänavat. Lennates ja teleportides ei loe.'),
    hits.length>shown&&keyed(button('Näita rohkem',()=>{shown+=80;draw()},'plain'),'more')]
}
function townPage(){
  const t=towns[at],o=sets(at),n=has(at).length,first=view.done.find(d=>d[0]===at),prize=prizeOf(t.name,t.of)
  const top=card(figure(t.county,share(n,t.of),n+' / '+t.of+' tänavat'),bar(n/t.of),
    first&&prized(t.name)?keyed(button(view.worn===at?'Võta märk seljast':'Pane märk selga',()=>net.send({explorer:{wear:view.worn===at?-1:at}}),view.worn===at?'':'go'),'wear')
      :prize?note('Kui kõik on käidud: linna märk seljale, nimi „'+titleOf(t.name)+'“ ja €'+whole(prize)+'.'):null,
    first?.[1]&&note('Avastasid selle esimesena.','good'))
  const tables=keyed(button('Edetabel',()=>go('tables',at)),'tables')
  if(!o)return [top,tables,note('Laen tänavaid…')]
  const missing=near(at,shown),seen=o.streets.filter((s,i)=>o.has.has(i))
  return [top,tables,segmented([{id:'towns',text:'Käimata',sub:String(t.of-n)},{id:'seen',text:'Käidud',sub:String(n)}],tab,v=>{tab=v;shown=80;draw()},{label:'Tänavad'}),
    tab==='seen'?seen.length?list(...seen.slice(0,shown).map(s=>row({lead:'check',title:s[0]}))):empty('towns','Siin pole sa veel käinud'):missing.length?list(...missing.map(nearRow)):empty('check','Kõik tänavad on käidud'),
    (tab==='seen'?seen.length:t.of-n)>shown&&keyed(button('Näita rohkem',()=>{shown+=80;draw()},'plain'),'more')]
}
function tables(){
  const b=boards.get(at+'|'+week),t=towns[at]
  return [segmented([{id:false,text:'Kokku'},{id:true,text:'Sel nädalal'}],week,v=>{week=v;askBoard();draw()},{label:'Aeg'}),
    heading(t?t.name:'Kogu Eesti'),
    b?.first&&card(row({lead:'star',title:b.first,sub:'Avastas kõik esimesena'})),
    !b?note('Laen…'):b.top.length?list(...b.top.map((r,i)=>row({lead:el('span','ph-rank',i+1),title:r.name,sub:r.you&&'sina',value:whole(r.n),under:share(r.n,b.of),cls:r.you?'on':''}))):empty('scores','Siin pole veel kedagi','Käi mõnel tänaval, siis oled esimene.'),
    b?.mine&&b.mine.rank>10&&card(row({lead:'star',title:'Sina',value:whole(b.mine.n),under:b.mine.rank+'. koht'})),
    !t&&note('Ühe linna tabeli leiad linna lehelt.')]
}
function draw(){
  if(!box)return
  if(!view||!towns)return redraw(box,empty('towns','Laen…'))
  redraw(box,...page==='town'?townPage():page==='tables'?tables():home())
}

// ---- On the big map: where one has been is mint, the rest of the settlements in sight gold.
function paint(on){painted=on;try{localStorage.setItem(stored,on?'1':'0')}catch{}if(on&&!view)ask()}
function path(streets,pass){
  const out=new Path2D()
  streets.forEach(([, ,lines],i)=>{if(pass(i))for(const f of lines){let x=f[0],z=f[1];out.moveTo(x,z);for(let k=2;k<f.length;k+=2)out.lineTo(x+=f[k],z+=f[k+1])}})
  return out
}
mapPaint.push((c,X,Y,scale)=>{
  if(!painted||!view||!towns)return
  const W=c.canvas.width,H=c.canvas.height,left=-X(0)/scale,top=-Y(0)/scale,right=left+W/scale,low=top+H/scale
  const sight=towns.filter(t=>t.x1>left&&t.x0<right&&t.z1>top&&t.z0<low&&(has(t.k).length||scale>.04)).sort((a,b)=>has(b.k).length-has(a.k).length||b.of-a.of).slice(0,60)
  c.translate(X(0),Y(0));c.scale(scale,scale);c.lineCap=c.lineJoin='round'
  for(const t of sight){
    const o=sets(t.k);if(!o){loadTown(t.k);continue}
    if(scale>.04){o.not??=path(o.streets,i=>!o.has.has(i));c.globalAlpha=.5;c.lineWidth=Math.max(3,1.6/scale);c.strokeStyle='#ffca28';c.stroke(o.not)}
    o.seen??=path(o.streets,i=>o.has.has(i));c.globalAlpha=1;c.lineWidth=Math.max(9,4/scale);c.strokeStyle='#72f6ad';c.stroke(o.seen)
  }
})
mapSwitches.push({id:'streets',sign:'∿',name:'Käidud',on:()=>painted,turn:()=>paint(!painted)})

onSetup(()=>{
  ({box}=mount('explorer','Avastaja'))
  phoneApp.addApp('explorer',{title:'Avastaja',el:box,page:()=>page==='town'?towns?.[at]?.name:page==='tables'?'Edetabelid':undefined,
    back:()=>{if(page==='home')return false;go(page==='tables'&&at>=0?'town':'home',page==='tables'?at:-1);return true},
    show:on=>{if(on){ask();draw();setTimeout(()=>{where=here();if(open())draw()},700)}else page='home'}})
  net.onExplorer=heard
  setTimeout(ask,painted?3000:9000) // one's own badge, and what the map colours
})
let looked=0
onUi(459.7,()=>{const t=performance.now();if(!open()||t-looked<4000)return;looked=t;const k=here();if(k!==where||page==='home'){where=k;if(!box.contains(document.activeElement)||document.activeElement.tagName!=='INPUT')draw()}})
testApi({explorer:{get view(){return view},get towns(){return towns},go,heard,paint,here,town}})
