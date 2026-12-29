import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {front,build} from './office.js'
import {hall,seats,ask} from './office-rules.js'
import * as home from '../home/index.js'
import {readLayout as readHome,wire} from '../home/layout.js'
import {lived} from '../../rent-room-rules.js'
import {agency,listings,byId,roomOf,readLayout,layoutKey,starter} from './rules.js'
import {homes as houses} from '../../luxury-rules.js'
// B912: Maakler Mõnus on Kaarli puiestee (B2064: on the ground floor of the corner house). One room id serves two places: the agency office (the
// marker's E), where the desk opens the listings, and a bought home, which estate.js picks with
// pick(id) at the home's own door before entering. A home reuses the Korter 62 room (plugins/home)
// with the listing's size and floor plan; its furniture is kept on the server (B1559, estate.js).
export const manifest={name:agency.name,at:along(agency.x,agency.z),icon:'M',color:0x2f9e6e,peaceful:true}
let tour=null // B2071: the broker shows this home (showing.js): follows, talks, sells
let w,mode,next=null,desk,staff=[]
const board=['Tallinn','Tartu','Pärnu'].flatMap(c=>['luksus','keskmine','peldik'].map(k=>listings.find(l=>l.city===c&&l.cls===k))).filter(Boolean).concat(listings.filter(l=>l.city==='Narva').slice(0,1))
export const pick=id=>{next=byId[id]?id:null}
// B926: a home that is not a listing (a self-built house): a listing-like object with id, title, street, w, d.
export const pickHome=l=>{next=l}
// B871: a visit to another player's open home (homelock.js): {id, host, layout} with the owner's furniture to look at.
export const pickGuest=g=>{next=byId[g?.id]?{guest:true,...g}:null}
export const current=()=>mode==='home'?home:null

// Outside: a stone front on the corner house (office.js), its windows full of homes.
export function* scenery(t){yield* front(t,agency,solid,board)}

function office(){
  build(w,board)
  desk=ask
  // B1524: the agent behind the desk, at the laptop, and the one at the reception; now and then a client before the desk, on
  // a sofa or at the table where the contracts are signed.
  const {agent:at,chairs,lounge,meeting,reception}=seats,hire=w.hire
  staff=[hire?.(w,{id:'maakler-vastuvott',role:'frontdesk',staff:reception,look:1,profile:{model:1,gear:0,hair:3,hairColor:2,skin:1,fit:[5,3,1,3,1,2]},
    talk:{x0:4.2,x1:5.9,z0:2.6,z1:6.6},spots:[...lounge,meeting[0],meeting[3]],seated:false,
    toward:{x:at.x,z:at.z},offers:[['Näidake mulle kuulutusi',()=>w?.estate?.()]]}),
  hire?.(w,{id:'maakler',role:'agent',staff:at,look:3,profile:{model:0,gear:4,hair:0,hairColor:4,skin:2,fit:[5,3,1,3,1,2]},spots:chairs,seated:false})]
}
// B2074: a home that is a house of its own in the city (luxury.js): its model has to be there before one stands in it. arrive: 'garage'.
let arrive=null
export const arriveBy=how=>{arrive=how}
function setUp(l){
  const by=arrive;arrive=null
  if(!l.house)return null
  const lux=w.luxury,world=w
  if(lux&&!lux.ready(l.house))lux.prepare().then(()=>{if(w===world&&mode==='home'){lux.ready(l.house);home.rebuild()}})
  return by==='garage'?{...houses[l.house].inGarage,a:Math.PI*1.25}:null
}
export const live=()=>mode==='home'&&home.live()
export const floor=(x,z,y)=>mode==='home'?home.floor(x,z,y):0
export const water=(x,z,y)=>mode==='home'&&home.water(x,z,y)
export const under=c=>mode==='home'&&home.under(c)
export const house=()=>mode==='home'?home.standing():null
export function enter(world){
  w=world
  if(next?.guest){
    const g=next,l=byId[g.id];next=null;mode='home'
    home.enter(w,{guest:true,arrive:setUp(l),id:l.id,room:roomOf(l),sky:l.sky,wear:g.host&&!g.tenant?null:()=>w.rentWear?.(l),
      title:(g.show?'':(g.host||'')+' kodu · ')+l.title+' · '+l.street,
      load:()=>{const v=readHome(g.layout,roomOf(l))||starter(l);return g.tenant?lived(l.id,v,g.tenant):v}})
    if(g.show)tour=w.showGuide?.(w,l,g.show)||null
    if(g.tenant)tour=w.rentRoom?.(w,l,home,true)||null // B2089: a tenant of one's own at home
    return
  }
  const l=next&&(typeof next==='object'?next:byId[next]);next=null
  if(!l){mode='office';office();const {x,z,a}=hall.spawn;return w.warp(x+(w.net.id%5-2)*.5,z,a)}
  mode='home'
  // B1559: a listed home's furniture is on the server (estate.js keeps the copy); a self-built house (B926) keeps its own here.
  const own=byId[l.id]===l&&w.estateHome,store=key=>{try{return localStorage.getItem(key)}catch{return null}}
  home.enter(w,{arrive:setUp(l),wear:own?()=>w.rentWear?.(l):null,id:own?l.id:null,place:own?l.id:'oma',room:roomOf(l),title:l.title+' · '+l.street+(l.floor>1&&!l.house?' · '+l.floor+'. korrus':''),sky:l.sky,
    load:()=>own?own.load(l.id):readLayout(store(layoutKey(w.p.name,l.id)),l,store(layoutKey(w.p.name,l.id)+':more')),
    save:layout=>{
      if(own)return own.save(l.id,layout)
      w.pieces?.hold(layout) // B2075: the bought furniture that stands here
      try{
        const {more,...base}=wire(layout),k=layoutKey(w.p.name,l.id)
        localStorage.setItem(k,JSON.stringify(base));localStorage.setItem(k+':more',JSON.stringify(more))
      }catch{w.toast('Mööbel jääb alles selle mängukorra lõpuni')}
    }})
  if(own)tour=w.rentRoom?.(w,l,home,false)||null // B2089: whoever comes to see it, and the repairs
}
export function tick(dt){
  if(mode==='home'){const said=home.tick(dt);return tour?.tick(dt)||said}
  for(let i=0;i<staff.length;i++)staff[i]?.tick()
  if(Math.hypot(w.p.x-desk.x,w.p.z-desk.z)<desk.r)w.prompt('E','Räägi maakleriga · kuulutused ja soovitused',()=>w.broker?w.broker.greet(staff[1]?.o,()=>w.estate?.()):w.estate?.())
  return agency.name+' · E maakleri laua juures: jutt, kuulutused ja hinnad · uks viib välja · X lahku'
}
export const canDress=()=>mode==='home'&&home.canDress()
export const key=k=>mode==='home'&&home.key(k)
export const view=camera=>mode==='home'&&home.view(camera)
export function pose(body,id){if(mode==='home')home.pose(body,id)} // B2077
// B871: in the office, those in their homes (the same room id) are not standing in it.
export const hidden=q=>mode==='home'?home.hidden(q):!!q.home
export function exit(){
  tour?.exit();tour=null
  if(mode==='home')home.exit()
  for(const a of staff)a?.exit()
  w=desk=mode=null;staff=[]
}
