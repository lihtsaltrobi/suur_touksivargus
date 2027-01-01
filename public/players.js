// B1040: who is online, beside the big map (M): colour dot as on the map, where, what they do, how far.
// A click centres the map on that player. Rows are kept by id so a click never hits a rebuilt row.
import {onSetup,onUi,testApi,p,w,net,town,plugins} from './game.js'
import {colors} from './art.js'
import {local} from './city.js'
import {distanceText as metres} from './distance-rules.js'
import {doing,townAt,placeAt,roster} from './players-rules.js'

const $=id=>document.getElementById(id)
const fill=q=>colors[q.look]==null?'#5cf5ff':'#'+colors[q.look].toString(16).padStart(6,'0')
const rows=new Map()
let box,list,count,tick=0
// Where the big map draws q: a game's door, a venue's address, else the snapshot position.
const gameOf=q=>plugins.find(g=>g.id===q.room)
const at=q=>{const g=gameOf(q);return g?local(...g.manifest.at):q.venue||q}
const from=()=>p.room==='city'?p:w.back
function where(q,x,z){
  const data=w.trip?.data,tile=town.current(x,z)
  // Exact streets only where the tiles are loaded; elsewhere the nearest named place, then the town.
  const near=q.venue||!tile?.ways?.length?placeAt(data?.places,x,z,q.venue?8:250):town.street(x,z)
  const big=townAt(data?.towns,x,z)
  return [near,big].filter((s,i,a)=>s&&a.indexOf(s)===i).join(' · ')||'—'
}
function row(id){
  const li=document.createElement('li'),b=document.createElement('button')
  b.type='button';b.innerHTML='<i></i><b></b><span></span><small></small>'
  b.onclick=()=>{const r=rows.get(id);if(r?.x!=null)w.map.see({x:r.x,z:r.z},Math.max(+$('big').dataset.zoom||4,.2))}
  li.append(b);return {li,b,dot:b.children[0],name:b.children[1],far:b.children[2],what:b.children[3]}
}
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
function update(){
  const all=roster(net.players,net.id,from(),at),seen=new Set()
  set(count,String(all.length+1))
  for(const [i,{q,x,z,d}] of all.entries()){
    let r=rows.get(q.id)
    if(!r)rows.set(q.id,r=row(q.id))
    seen.add(q.id);r.x=x;r.z=z
    r.dot.style.background=fill(q)
    set(r.name,w.name(q.id));set(r.far,metres(d))
    set(r.what,doing(q,gameOf(q),w.name)+' · '+where(q,x,z))
    r.b.title=r.name.textContent+' · '+r.what.textContent
    if(list.children[i]!==r.li)list.insertBefore(r.li,list.children[i]||null)
  }
  for(const [id,r] of rows)if(!seen.has(id)){r.li.remove();rows.delete(id)}
  box.classList.toggle('alone',!all.length)
}
onSetup(()=>{
  box=document.createElement('div');box.id='who';box.lang='et'
  box.innerHTML='<button type="button" id="whoHead" aria-controls="whoList"><span>Mängijad</span><b id="whoCount">1</b></button><ol id="whoList"></ol><p id="whoAlone">Ainult sina</p>'
  $('big').after(box)
  list=$('whoList');count=$('whoCount')
  // Open beside a wide map, folded on a phone until tapped; the choice is remembered.
  let open=false // B2435: the map is whole until one asks
  try{const k=localStorage.getItem('who');if(k)open=k==='1'}catch{}
  const show=v=>{open=v;box.classList.toggle('shut',!v);$('whoHead').setAttribute('aria-expanded',v)}
  show(open)
  $('whoHead').onclick=()=>{show(!open);try{localStorage.setItem('who',open?'1':'0')}catch{}}
  // Fresh rows the moment the map opens, then a few times a second.
  $('atlas').addEventListener('toggle',()=>{if($('atlas').open)update()})
  testApi({who:{update,rows}})
})
onUi(620,()=>{if($('atlas')?.open&&++tick%3===0)update()})
