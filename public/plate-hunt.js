// B2223: the game of number plates on the page (plate-hunt-rules.js): which numbers in the picture one has read (plates.js inView), the picture taken with
// the phone's camera (snaps.js), the people who play too and know of a yard, and the app: how far one is in each town, the next prize, the album.
// Which car has which number is the server's (server/plate-hunt.mjs). The album's pictures stay in this browser.
import {T} from './art.js'
import {G,p,w,net,ui,town,camera,phoneApp,onSetup,onFrame,onPrompt,ask,distance,testApi,seldom,inTime} from './game.js'
import {toast} from './hud.js'
import {task} from './screen.js'
import {ping,blip} from './sound.js'
import {releaseMouse} from './input.js'
import {headingOf} from './facing.js'
import {lineOfSight} from './police.js'
import {mount,el,card,row,list,heading,note,button,empty,bar} from './phone-ui.js'
import {inView,given} from './plates.js'
import {nearCars} from './near-cars.js'
import {plateOf,textOf} from './plates-rules.js'
import {carKey} from './stickers-rules.js'
import {onSnap} from './snaps.js'
import {looks,person,drop,live} from './vargamae-people.js'
import * as R from './plate-hunt-rules.js'

const kept='plateHunt',home=()=>p.room==='city'&&!w.game
let on=false,book={},known=false,tip=null,box=null,line=null,said=''
try{on=localStorage.getItem(kept)==='1'}catch{}
const here=()=>home()?R.townAt(p.x,p.z):null,next=k=>(book[k]||0)+1
export const found=()=>({n:Object.values(book).reduce((n,k)=>n+(k||0),0),of:R.last}) // B2412
const set=v=>{on=v;try{localStorage.setItem(kept,v?'1':'0')}catch{};if(v)net.send({plates:{o:'book'}});draw()}

// ---- Numbers the server gave to cars, and the yards whose car has one: the one of its bays that is taken most hours, kept there while the tip holds.
const yards=new Map()
function hold(y){
  if(y.bay&&y.tile&&town.tiles.get(y.tile.x/300+','+y.tile.z/300)===y.tile)return
  for(const t of town.tiles.values()){
    if(!t.built||!t.bays?.length||Math.abs(t.x-y.x)>200||Math.abs(t.z-y.z)>200)continue
    let best=null
    for(const q of t.bays)if(Math.hypot(q.x-y.x,q.z-y.z)<R.yard&&(!best||q.rank<best.rank))best=q
    if(best){y.bay=best;y.tile=t;best.held=true;t.baysAt=undefined;given[carKey(best.id)]=y.n;return}
  }
}
function give(rows){
  for(const [key,n,x,z] of rows){
    if(x===undefined)given[key]=n
    else{const y=yards.get(key)||{x,z};y.n=n;y.until=G.elapsed+R.tip.keeps/1000;yards.set(key,y);if(y.bay)given[carKey(y.bay.id)]=n;hold(y)}
  }
}

// ---- Reading: four times a second, whichever numbers are large enough in the picture and behind nothing.
const v=new T.Vector3(),read=new Set(),fresh=[],soon=[]
const inPicture=(q,part=1)=>{v.set(q.x,q.y,q.z).project(camera);return v.z<1&&Math.abs(v.x)<part&&Math.abs(v.y)<part}
const open=q=>lineOfSight(camera.position,q,G.walls)
let at=0,sent=0
onFrame(585.2,()=>{
  const k=on&&here();if(!k||next(k)>R.last)return seldom
  if(G.elapsed<at)return inTime(at-G.elapsed)
  at=G.elapsed+.25
  const tan=Math.tan(camera.fov*Math.PI/360)
  for(const q of inView){const key=carKey(q.id);if(!read.has(key)&&R.readable(q,tan,camera.aspect)&&inPicture(q)&&open(q)){read.add(key);if(read.size>4000)read.delete(read.values().next().value);fresh.push(q.id);if(q.n===next(k))spot(q)}}
  if(!fresh.length||G.elapsed<sent)return
  sent=G.elapsed+2;soon.length=0
  for(const n of nearCars()){const id=n.q?n.q.id:n.car?n.car.id:n.id;if(soon.length<12&&!read.has(carKey(id))&&!inView.some(q=>q.id===id&&R.readable(q,tan,camera.aspect)))soon.push(id)}
  if(soon.length<12)for(const t of town.tiles.values())if(t.built&&Math.abs(t.x-p.x)<250&&Math.abs(t.z-p.z)<250)for(const c of [...t.cars||[],...t.standing||[]]){
    if(soon.length>=12)break
    const o=c.actor?.position||c,d=Math.hypot(o.x-p.x,o.z-p.z);if(d>40&&d<150&&!c.stolen&&!c.off&&!read.has(carKey(c.id)))soon.push(c.id)
  }
  net.send({plates:{o:'read',ids:fresh.splice(0,40),soon}})
})
function spot(q){blip();toast('Seal ta on: '+textOf(q)+'! Tee telefoniga pilt')}

// ---- The picture: of the numbers in it the next one, if it is there and good enough; else the largest.
onSnap.add(shot=>{
  const k=on&&here();if(!k||!shot)return
  const tan=Math.tan(camera.fov*Math.PI/360),seen=inView.filter(q=>q.face>=.2&&inPicture(q,R.sharp.middle)&&open(q)),want=next(k)
  const q=seen.find(q=>q.n===want)||seen.sort((a,b)=>a.d-b.d)[0];if(!q)return
  if(!R.goodPicture(q,tan,camera.aspect)){if(q.n===want)toast(q.face<R.sharp.face?'Numbrit on näha liiga viltu, mine otse ette':'Number jäi liiga väikeseks, mine lähemale');return}
  v.set(q.x,q.y,q.z).project(camera);last={shot,x:v.x*.5+.5,y:.5-v.y*.5,text:textOf(q)}
  net.send({plates:{o:'take',id:q.id,n:q.n}})
})
let last=null
// The album: small pictures in this browser's own database.
const memory=new Map()
const store=()=>new Promise((ok,no)=>{const r=indexedDB.open('numbrid',1);r.onupgradeneeded=()=>r.result.createObjectStore('pildid');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
async function keep(key,url){memory.set(key,url);try{const db=await store();db.transaction('pildid','readwrite').objectStore('pildid').put(url,key);db.close()}catch{}}
async function album(k){
  let rows=[]
  try{const db=await store();rows=await new Promise((ok,no)=>{const out=[],r=db.transaction('pildid').objectStore('pildid').openCursor(IDBKeyRange.bound(k+':',k+':~'),'prev');r.onsuccess=()=>{const c=r.result;if(c&&out.length<60){out.push([c.key,c.value]);c.continue()}else ok(out)};r.onerror=()=>no(r.error)});db.close()}catch{}
  return rows.length?rows:[...memory].filter(([q])=>q.startsWith(k+':')).reverse()
}
function crop({shot,x,y},done){
  const img=new Image();img.onload=()=>{
    const c=document.createElement('canvas'),W=c.width=200,H=c.height=120,a=Math.max(0,Math.min(img.width-W,x*img.width-W/2)),b=Math.max(0,Math.min(img.height-H,y*img.height-H/2))
    c.getContext('2d').drawImage(img,a,b,W,H,0,0,W,H);done(c.toDataURL('image/jpeg',.75))
  };img.src=shot
}
function hear(m){
  if(m.book){book=m.book;known=true}
  if(m.give)give(m.give)
  if(m.error){toast(m.error);said=m.error}
  if(m.tip){tip=m.tip;said=tipText();const k=here();if(k)talk(true)}
  if(m.got){
    const {town:k,n,pay,all}=m.got;ping();if(tip?.n===n)tip=null
    toast(R.three(n)+' on käes!'+(pay?' · +€'+pay:'')+(all?' · Oled '+R.towns[k].name+' '+R.title.toLowerCase()+'!':' · järgmine '+R.three(n+1)))
    if(last){const l=last;last=null;crop(l,url=>{keep(k+':'+R.three(n)+':'+l.text,url);draw()})}
  }
  draw()
}
const wayTo=q=>{const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);return (Math.round(d/50)*50||50)+' m '+['põhja','kirde','itta','kagusse','lõunasse','edelasse','läände','loodesse'][Math.round(8-headingOf(dx,dz)/Math.PI*4)%8]}
const tipText=()=>tip?'Nägin numbrit '+R.three(tip.n)+' hoovis: '+(tip.street||'nime ei tea')+', siit umbes '+wayTo(tip)+'. Kauaks ta sinna ei jää.':''

// ---- The app.
function draw(){
  line&&show()
  if(!box||!(phoneApp.open&&phoneApp.app==='plates'))return
  const k=here(),found=Object.entries(book).filter(([,n])=>n>0)
  if(!on)return box.replaceChildren(empty('star','Numbrijaht','Leia linnas autonumbrid 001 kuni 999, ükshaaval ja järjekorras, ja tee igast pilt.'),button('Alusta',()=>set(true),'go'))
  const kids=[]
  if(k){
    const n=book[k]||0,prize=R.nextPrize(n)
    kids.push(card(row({lead:'star',title:n>=R.last?R.towns[k].name+' on koos!':'Järgmine: '+R.three(n+1),sub:R.towns[k].name+(prize?' · auhind €'+prize[1]+', kui käes on '+prize[0]:''),value:n+'/'+R.last}),bar(n/R.last)))
    if(tip&&tip.n===n+1)kids.push(note(tipText()))
    else if(n<R.last){const h=R.hunters.find(h=>h.town===k);if(h)kids.push(note('Vihjeid jagab '+h.name+', kes mängib sama mängu.'),button('Näita, kus ta on',()=>{w.trip?.load();w.trip?.choose({kind:'place',name:h.name,x:h.x,z:h.z});toast(h.name+' on kaardil')},'','route'))}
  }else kids.push(note('Numbreid saab koguda linnades: '+Object.values(R.towns).map(t=>t.name).join(', ')+'.'))
  if(found.length)kids.push(heading('Linnad'),list(...found.map(([q,n])=>row({title:R.towns[q]?.name||q,sub:n>=R.last?R.title:'järgmine '+R.three(n+1),value:n+'/'+R.last}))))
  const pictures=el('div','plate-album');kids.push(heading('Album'),pictures,button('Lõpeta jaht',()=>set(false),'bad'))
  box.replaceChildren(...kids)
  const of=k||found[0]?.[0];if(!of)return pictures.append(note('Siia tulevad sinu pildid.'))
  album(of).then(rows=>{pictures.replaceChildren(...rows.length?rows.map(([key,url])=>{const i=el('img');i.src=url;i.alt=key.split(':')[2];return el('figure','',i,el('figcaption','',i.alt))}):[note('Siia tulevad sinu pildid.')])})
}
const show=()=>{const k=on&&here(),n=k?book[k]||0:0,text=k&&n<R.last?'Otsi numbrit '+R.three(n+1)+(tip?.n===n+1&&tip.street?' · '+tip.street:''):'';line.hidden=!text;if(line.textContent!==text)line.textContent=text}

// ---- Those who play too: one in each town, there while somebody is near.
R.hunters.forEach((h,i)=>{looks['number'+i]={look:h.look%4,at:{model:i%2,hair:i%3,hairColor:(i*2)%5,skin:0,gear:0,bag:i%2?1:3,tall:3+i%5,mass:3+i*2%9,fit:[[4,5,1,5,2,10],[4,7,1,10,2,2],[6,5,1,2,2,10],[4,4,4,5,2,10]][i%4]},name:h.name,dress:()=>({})}})
let man=null,which=-1,check=0
const byMan=()=>man&&home()&&!p.ride&&!p.seat&&!p.carry&&distance(R.hunters[which])<2.6
const lines=['Mina olen numbriga 412 hätta jäänud, aga sina paistad alles alustavat.','Kolm aastat olen kogunud. Naine ütleb, et auto võiks ka olla.','Reegel on üks: järjekorras. Kes vahele jätab, see petab ennast.']
function talk(answer=false){
  if(!byMan())return
  const h=R.hunters[which],n=next(h.town);releaseMouse()
  ui.choose(h.name,answer&&said?'„'+said+'“':lines[Math.floor(G.elapsed/9)%lines.length],[
    ...!on?[['Hakkan ka koguma',()=>{set(true);said='Tubli! Alusta numbrist '+R.three(n)+'. Pilt tee telefoniga.';talk(true)}]]:n<=R.last?[['Kas oled näinud numbrit '+R.three(n)+'?',()=>net.send({plates:{o:'tip'}})]]:[],
    ['Head jahti!',()=>{said=''}]],{who:man})
}
onPrompt(78.27,()=>byMan()?ask('E','Räägi · '+R.hunters[which].name,()=>talk()):false)
onFrame(493.86,dt=>{
  if((check+=dt)>=1){
    check=0;show();for(const [k,y] of yards)if(y.until<G.elapsed){if(y.bay){y.bay.held=false;delete given[carKey(y.bay.id)]}yards.delete(k)}else hold(y)
    const i=home()?R.hunters.findIndex(h=>distance(h)<70&&town.current?.(h.x,h.z)?.built):-1
    if(i!==which){if(man)drop(man);man=null;which=i;if(i>=0)man=person('number'+i,{x:R.hunters[i].x,z:R.hunters[i].z,a:i})}
  }
  if(!man)return seldom
  live(man,dt,{see:distance(R.hunters[which])<9?p:null,pose:distance(R.hunters[which])<9?'':'fold'})
})
onSetup(()=>{
  net.onPlates=hear
  line=document.createElement('div');line.id='plateLine';line.hidden=true;task(line,'plates')
  box=mount('plates','Numbrijaht').box
  phoneApp.addApp('plates',{title:'Numbrijaht',el:box,show:now=>{if(now){net.send({plates:{o:'book'}});draw()}}})
})
let asked=-9
// Asked until it is told: the server answers once it knows who one is.
onFrame(493.87,()=>{if(!on||known||!net.online||G.elapsed-asked<4)return seldom;asked=G.elapsed;net.send({plates:{o:'book'}});return seldom})
testApi({plateHunt:{set,state:()=>({on,book,tip,town:here(),read:read.size,yards:[...yards.values()].map(y=>({x:y.x,z:y.z,n:y.n,bay:y.bay&&{x:y.bay.x,z:y.bay.z,a:y.bay.a,off:y.bay.off,id:y.bay.id}}))}),wish:n=>net.send({plates:{o:'wish',n}}),talk,man:()=>man?.g.position.toArray(),text:()=>box?.textContent||'',textOf:id=>textOf(plateOf(id,given))}})
