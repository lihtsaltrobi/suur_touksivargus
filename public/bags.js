// B1917: the bags dead players leave in the city (rules in bag-rules.js; the server keeps them: server/bags.mjs). Everybody
// sees the same bags in the same place, late comers too. E opens one: the owner gets everything back, somebody else gets
// what the server gives. The cash moves in the server's purses (purse.js shows it); the loose rounds and grenades are
// taken out of and put into this page's gear here, as the server has done in its record.
import {box,cyl,group,sign,dispose,bake} from './art.js'
import {inside} from './city.js'
import {toast,mapMarks} from './hud.js'
import {bag,words,listed,mayTake,without,withThings,cleanThings,empty} from './bag-rules.js'
import {gearOf} from './gear-rules.js'
import {gear as kit} from './gear.js'
import {report} from './bank.js'
import * as sound from './sound.js'
import {G,p,w,net,stats,town,outside,down,onSetup,onFrame,onPrompt,ask,testApi,distance,inTime} from './game.js'

const bags=new Map(),shown=new Map(),applied=new Set(),said=[]
let listedOnce=false,scan=0,asked=-9
const say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
const alive=b=>b.until>net.now()
const flatAt=b=>town.height(b.x,b.z,b.y+.5)
// Beside the one who lies there, not under them: the first free side by a fixed order, so it is the same for everybody.
function beside(b){
  const t=town.current(b.x,b.z)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+.6,x=b.x+Math.sin(a)*.95,z=b.z+Math.cos(a)*.95
    if(!t?.solids?.some(s=>inside(s,x,z,.3))&&!town.water(x,z)&&Math.abs(town.height(x,z,b.y+.5)-flatAt(b))<.35)return {x,z}
  }
  return {x:b.x,z:b.z}
}
function model(b){
  const at=b.at=beside(b),o=group(outside,at.x,0,at.z,b.x),k=group(o)
  const cloth=0x35506e,dark=0x1e2a3a,strap=0xe0a53a
  const roll=cyl(k,cloth,0,.2,0,.36,.78,.36);roll.rotation.z=Math.PI/2
  for(const x of [-.4,.4]){const end=cyl(k,dark,x,.2,0,.37,.03,.37);end.rotation.z=Math.PI/2}
  for(const x of [-.2,.2]){const band=cyl(k,strap,x,.2,0,.385,.05,.385);band.rotation.z=Math.PI/2}
  box(k,dark,0,.385,0,.62,.02,.05) // the zip
  for(const z of [-.07,.07]){box(k,strap,0,.52,z,.3,.03,.03);for(const x of [-.17,.17])box(k,strap,x,.45,z,.03,.16,.03)}
  bake(k,'b1917-bag')
  sign(o,b.mine?words.own:words.tag(b.name||'?'),0,1.02,0,1.5,.26,b.mine?'#1f7a4d':'#152032','#ffffff',true)
  o.position.y=flatAt(b)
  return o
}
const mark=b=>({x:b.x,z:b.z,color:0x1f7a4d,icon:'€',label:words.own})
function drop(id){
  const b=bags.get(id),o=shown.get(id)
  if(o){dispose(o);shown.delete(id)}
  if(b?.mark){const i=mapMarks.indexOf(b.mark);if(i>=0)mapMarks.splice(i,1)}
  bags.delete(id)
}
function add(b){
  if(!b||typeof b.id!=='string'||![b.x,b.y,b.z,b.until].every(Number.isFinite)||bags.has(b.id))return
  b={...b,name:String(b.name||'').slice(0,24)}
  if(b.mine)mapMarks.push(b.mark=mark(b))
  bags.set(b.id,b);scan=0
}
const change=fn=>{Object.assign(stats,fn(gearOf(stats)));kit.report(true)}
function leave(id,t){
  if(applied.has(id))return
  applied.add(id);t=cleanThings(t)
  if(!empty(t))change(g=>without(g,t))
}
const put=t=>{t=cleanThings(t);if(!empty(t))change(g=>withThings(g,t).gear);return t}
function receive(m){
  if(Array.isArray(m.list)){
    for(const id of [...bags.keys()])drop(id)
    // A connection that broke just as this player fell: what went into the bag still leaves the pockets, once. A page
    // that has only now opened took its gear from the server and has that behind it.
    for(const b of m.list){add(b);if(b.mine){if(listedOnce)leave(b.id,b.things);else applied.add(b.id)}}
    listedOnce=true
  }
  if(m.add)add(m.add)
  if(m.gone)drop(m.gone)
  if(m.left){const {id,n,things}=m.left;leave(id,things);say(words.left(listed(n,cleanThings(things))));report(true)}
  if(m.got){
    const {n,things,name,own}=m.got,list=listed(n,put(things))
    sound.blip();say(own?words.back(list):words.got(name||'?',list));report(true)
  }
  if(m.lost){say(words.lost(m.lost.name||'?',listed(m.lost.n,cleanThings(m.lost.things))));report(true)}
  if(m.again)put(m.again.things)
  if(m.home){const list=listed(m.home.n,put(m.home.things));if(list)say(words.home(list));report(true)}
  if(m.error){if(m.error==='gone')drop(m.id);toast(words[m.error]||words.gone)}
}
const me=()=>({...p,room:p.room,heli:G.heli,boat:G.boat})
// The nearest one drawn, one's own first; how far it is counts from where it is drawn (the server allows for that).
const far=b=>distance(b.at||b),before=(a,b)=>!b||!!a.mine!==!!b.mine?!b||a.mine:far(a)<far(b)
const near=()=>{let best=null;for(const b of bags.values())if(alive(b)&&Math.abs(b.y-p.y)<=bag.up&&far(b)<=bag.reach&&before(b,best))best=b;return best}
function take(b){
  if(!net.online)return toast('Pole ühendust')
  const why=mayTake(me(),{...b,...b.at},!!b.mine,0)
  if(why!=='ok')return toast(words[why])
  if(G.elapsed-asked<.6)return
  asked=G.elapsed
  net.send({pos:p,gear:kit.wire(G.selected),bag:{take:b.id}})
}
onSetup(()=>{
  net.onBag=receive
  for(const m of net.bagsEarly||[])receive(m)
  net.bagsEarly=[]
})
onFrame(312,()=>{
  if(G.elapsed<scan)return inTime(scan-G.elapsed)
  scan=G.elapsed+.5
  const here=!w.game&&p.room==='city'
  for(const [id,b] of bags){
    if(b.until+5000<net.now()){drop(id);continue} // the server's word did not come
    const want=here&&alive(b)&&distance(b)<120,o=shown.get(id)
    if(want&&!o)shown.set(id,model(b))
    else if(!want&&o){dispose(o);shown.delete(id)}
    else if(o)o.position.y=flatAt(b) // the ground may have come after the bag
  }
})
// Before the pickups (76) and a robbery (196).
onPrompt(75.7,()=>{
  if(!bags.size||w.game||p.room!=='city'||p.ride||p.seat||p.bus||p.carry||p.swimming||G.passenger||G.heli||G.boat||down())return false
  const b=near()
  return b&&(b.mine||!p.chill)&&ask('E',b.mine?words.mine:words.other(b.name||'?'),()=>take(b))
})
testApi({bags:{get list(){return [...bags.values()].map(({mark,at,...b})=>({...b,shown:shown.has(b.id)}))},said,spec:bag,take:id=>take(bags.get(id))}})
