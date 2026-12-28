import {way} from '../../room-door.js'
import {box,group,sign,batch,ink} from '../../art.js'
import {aside} from '../../city.js'
import {along,spot} from '../../venues.js'
import {place} from '../../furniture-model.js'
import * as home from '../home/index.js'
import {agency,listings,byId,roomOf,readLayout,layoutKey,validHomeLayout,starter} from './rules.js'
// B912: Maakler Mõnus on Kaarli puiestee. One room id serves two places: the agency office (the
// marker's E), where the desk opens the listings, and a bought home, which estate.js picks with
// pick(id) at the home's own door before entering. A home reuses the Korter 62 room (plugins/home)
// with the listing's size and floor plan; its furniture is kept on the server (B1559, estate.js).
export const manifest={name:agency.name,at:along(agency.x,agency.z),icon:'M',color:0x2f9e6e,peaceful:true}
let w,mode,next=null,desk,agent
const board=['Tallinn','Tartu','Pärnu'].flatMap(c=>['luksus','keskmine','peldik'].map(k=>listings.find(l=>l.city===c&&l.cls===k))).filter(Boolean).slice(0,8)
const green=0x2f9e6e
export const pick=id=>{next=byId[id]?id:null}
// B926: a home that is not a listing (a self-built house): a listing-like object with id, title, street, w, d.
export const pickHome=l=>{next=l}
// B871: a visit to another player's open home (homelock.js): {id, host, layout} with the owner's furniture to look at.
export const pickGuest=g=>{next=byId[g?.id]?{guest:true,...g}:null}
export const current=()=>mode==='home'?home:null

// Outside: a small glass office with the agency's sign and a board of cards.
export function* scenery(t){
  const g=aside(t,spot(manifest.at),4.2)
  box(g,0x6d747c,0,.1,0,5,.2,3.6)
  box(g,0xeeeae2,0,1.5,-.6,4.6,2.8,2.4)
  box(g,0x9fd3ef,0,1.3,.62,3.2,1.8,.04);box(g,green,0,2.95,0,5,.2,3.8)
  box(g,ink,1.6,1.05,.63,.9,2,.05)
  yield;batch(g);yield
  sign(g,'MAAKLER MÕNUS',0,3.35,1.0,3.6,.6,'#1d5f44','#ffffff')
  for(const [i,l] of listings.slice(0,4).entries()){yield;sign(g,l.city+' · €'+l.price,-1.65+i*1.1,.55,1.0,1,.3,'#ffffff','#1d5f44')}
  const {x,z}=g.position;t.keep.push([x,z,4])
}

function office(){
  const g=group(w.root),wall=0xf2efe8
  box(g,0xc9a27a,0,-.1,0,12,.2,10)
  for(let z=-4.75;z<5;z+=.5)box(g,0xb08a63,0,.002,z,12,.004,.02)
  w.wall(0,-5.1,12.4,.2,3.2,wall);w.wall(0,5.1,12.4,.2,3.2,wall);w.wall(-6.1,0,.2,10,3.2,wall);w.wall(6.1,0,.2,10,3.2,wall)
  box(g,green,0,3.1,-4.98,12,.2,.05)
  // The desk with a laptop and the client chairs; the board of listings on the back wall.
  w.wall(0,-1.6,3,1.1,.74,null);place(g,'officedesk',{z:-1.6,a:Math.PI,scale:[1,.91,1.08],colours:{top:0xb4794a,panel:0x8a5a3c}})
  place(g,'laptop',{x:.6,y:.78,z:-1.72,a:Math.PI});place(g,'mug',{x:-.55,y:.78,z:-1.9});place(g,'pile',{x:-1.05,y:.78,z:-1.6,a:.3})
  for(const x of [-.7,.7])place(g,'chair',{x,z:-.4,a:Math.PI,scale:[1.12,1,1.12],colours:{seat:0x2f6f9e}})
  place(g,'officechair',{z:-2.62,scale:1.05,colours:{seat:0x3a4150}})
  // B1559: the board shows one home of each class in the three big towns, the rest are in the panel.
  board.forEach((l,i)=>{
    const x=-4.5+(i%4)*3,y=i<4?2.4:1.55
    sign(g,l.title,x,y,-4.95,2.6,.34,'#1d5f44','#ffffff')
    sign(g,l.city+' · '+l.m2+' m² · €'+l.price,x,y-.36,-4.95,2.6,.3,'#ffffff','#1d5f44')
  })
  sign(g,'MAAKLER MÕNUS · KODUD ÜLE EESTI',0,2.75,4.95,5,.5,'#1d5f44','#ffffff').rotation.y=Math.PI
  place(g,'bigplant',{x:5.2,z:-4.2,colours:{pot:0xcd6a46}});place(g,'bigplant',{x:-5.2,z:4.2,a:2,scale:.9,colours:{pot:0xcd6a46}})
  way(w,0,5,Math.PI,{label:'TÄNAVALE'});place(g,'rug',{x:-4,z:2,scale:[1.25,1,1.07],colours:{edge:green,field:0xf2efe8,inner:0x1d5f44}})
  batch(g)
  desk={x:0,z:-.6}
  // B1524: the agent on the chair behind the desk, at the laptop; now and then a client on one of the chairs in front.
  agent=w.hire?.(w,{id:'maakler',role:'agent',staff:{x:0,z:-2.62,a:Math.PI,sit:-.31},look:3,profile:{model:0,hair:1,hairColor:4,skin:2,fit:[5,3,1,3,1,2]},
    spots:[{x:-.7,z:-.42,a:Math.PI,sit:-.36},{x:.7,z:-.42,a:Math.PI,sit:-.36}],seated:false})
}
export function enter(world){
  w=world
  if(next?.guest){
    const g=next,l=byId[g.id];next=null;mode='home'
    return home.enter(w,{guest:true,id:l.id,room:roomOf(l),sky:l.sky,title:(g.host||'')+' kodu · '+l.title+' · '+l.street,
      load:()=>validHomeLayout(g.layout,l.id)||starter(l)})
  }
  const l=next&&(typeof next==='object'?next:byId[next]);next=null
  if(!l){mode='office';office();return w.warp(0,3.5,0)}
  mode='home'
  // B1559: a listed home's furniture is on the server (estate.js keeps the copy); a self-built house (B926) keeps its own here.
  const own=byId[l.id]===l&&w.estateHome,store=key=>{try{return localStorage.getItem(key)}catch{return null}}
  home.enter(w,{id:own?l.id:null,room:roomOf(l),title:l.title+' · '+l.street+(l.floor>1?' · '+l.floor+'. korrus':''),sky:l.sky,
    load:()=>own?own.load(l.id):readLayout(store(layoutKey(w.p.name,l.id)),l),
    save:layout=>{
      if(own)return own.save(l.id,layout)
      try{localStorage.setItem(layoutKey(w.p.name,l.id),JSON.stringify(layout))}catch{w.toast('Mööbel jääb alles selle mängukorra lõpuni')}
    }})
}
export function tick(dt){
  if(mode==='home')return home.tick(dt)
  agent?.tick()
  if(Math.hypot(w.p.x-desk.x,w.p.z-desk.z)<1.8)w.prompt('E','Kuulutused · vali kodu',()=>w.estate?.())
  return agency.name+' · E laua juures näitab kuulutusi · uks viib välja · X lahku'
}
export const canDress=()=>mode==='home'&&home.canDress()
export const key=k=>mode==='home'&&home.key(k)
export const view=camera=>mode==='home'&&home.view(camera)
// B871: in the office, those in their homes (the same room id) are not standing in it.
export const hidden=q=>mode==='home'?home.hidden(q):!!q.home
export function exit(){
  if(mode==='home')home.exit()
  agent?.exit()
  w=desk=mode=agent=null
}
