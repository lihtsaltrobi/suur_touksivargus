// B2213: the people in the room of a place one walks into (café, bar), and what one says to them. crowd(): the figures; talks(): the staff, whoever
// turned up, the others' places, something to buy. Used by plugins/kohvik/life.js and plugins/nurk/life.js.
import {T,group,dispose} from './art.js'
import {walkerSteps} from './person-art.js'
import {sharer,work} from './picture-share.js'
import {wardrobe} from './crowd.js'
import {bite} from './diners-rules.js'
import {give} from './snack.js'
import {who,comfyOf,onDuty} from './business-staff.js'
import {waiting} from './business-parts.js'
import {said as shared,surprises as rental,good,bad} from './business-lines.js'
import {rates,dayOf,say} from './business-rules.js'
import {vest,staffMenu} from './business-people.js'
import {cardPays} from './business.js'
import {releaseMouse} from './input.js'
import {toast} from './hud.js'
import {ui,net} from './game.js'

// ---- Figures. pool: the customers', used again and again: {o, model, id: whom it plays now, -1: nobody, seed}. want: key -> who should be there
// besides, each made for who they are: {how, name, profile, colour, at: {x,z,a}, y}; cast, seen: those who are. One is made at a time, in small steps.
export const seedOf=i=>i*i*7+i*101+3
export const swing=(o,a,k)=>{o.rotation.y+=Math.atan2(Math.sin(a-o.rotation.y),Math.cos(a-o.rotation.y))*Math.min(1,k)}
// One step towards a spot; how far it was.
export function near(pos,x,z,v){const dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz);if(d>.0001){const k=Math.min(d,v)/d;pos.x+=dx*k;pos.z+=dz*k}return d}
export function seated(j,seed,t){
  for(let i=0;i<2;i++){j.legs[i].rotation.set(1.5,0,(i?1:-1)*.08);j.shins[i].rotation.set(-1.5,0,0)}
  const k=bite(seed,t),nod=Math.sin(t*.7+seed)>.2?.05*Math.sin(t*4+seed):0
  j.arms[0].rotation.set(.38,0,-.1);j.forearms[0].rotation.set(.85,0,0);j.arms[1].rotation.set(.38+.72*k,0,.1-.12*k);j.forearms[1].rotation.set(.85+1.15*k,0,0);j.body.rotation.set(-.04+nod,0,0)
}
function* make(profile,colour,look=1){const g=new T.Group(),o=yield* walkerSteps(g,look,profile);if(colour!=null)vest(o,colour);return o}
export function crowd(parked){
  const turn=sharer(2),pool=[],cast=new Map(),want=new Map(),seen=[];let making=null
  const C={pool,cast,want,seen,hold:0} // hold: until when (performance.now) nobody is taken away
  C.prune=()=>{if(C.hold<performance.now())for(const [k,c] of cast)if(!want.has(k)){dispose(c.o);cast.delete(k)}for(const [k,q] of want){const c=cast.get(k);if(c){c.i=q.i;c.at=q.at}}seen.length=0;seen.push(...cast.values())}
  // dress(q, o): what else one wears or holds.
  C.build=(root,most,dress)=>{
    if(!making){
      for(const [k,q] of want)if(!cast.has(k)){making={k,q,steps:make(q.profile,q.colour)};break}
      if(!making&&pool.length<most)making={steps:make(wardrobe(seedOf(pool.length)),null,pool.length%4)}
      if(!making)return
    }
    const r=work(turn,making.steps,2);if(!r)return
    const {k,q}=making,o=r.value;making=null;root.add(o)
    if(!q){o.visible=false;o.position.set(parked.x,0,parked.z);return void pool.push({o,model:wardrobe(seedOf(pool.length)).model,id:-1,food:null,dish:null,plate:null,seed:pool.length*7+3})}
    if(!want.has(k)||cast.has(k))return dispose(o)
    const {at}=q,c={...q,k,o,t:q.n*1.7||0};o.position.set(at.x,at.y||0,at.z);o.rotation.y=at.a;dress?.(c);cast.set(k,c);C.prune()
  }
  // The figure that plays customer q ({id, look}); take(f, q) when it begins.
  C.figure=(q,take)=>{
    for(const f of pool)if(f.id===q.id)return f
    const n=pool.length;for(let i=0;i<n;i++){const f=pool[(q.look+i)%n];if(f.id<0&&!f.busy){f.id=q.id;f.fresh=true;take(f,q);return f}}
    return null
  }
  C.free=f=>{f.id=-1;f.o.visible=false;f.o.position.set(parked.x,0,parked.z);if(f.plate)f.plate.visible=false}
  C.clear=()=>{for(const f of pool){f.busy=false;dispose(f.o)}for(const c of cast.values())dispose(c.o);making=null;pool.length=0;cast.clear();want.clear();seen.length=0;C.hold=0}
  // Whom a firm's state asks for: the staff on duty and whoever turned up. own: it is one's own firm; at: where the one who turned up stands.
  C.firm=(b,own,F,now,{staffAt,guestAt,looks,skip})=>{
    const c=own&&waiting(b,now),day=dayOf(now);let i=0
    for(const q of b.people){if(c?.n===q.n||q.n===skip||!onDuty(b,q,now,day))continue;const p=who(b,q);want.set('s'+q.n,{n:q.n,how:'staff',i,at:staffAt(i++),name:p.name,profile:p.profile,colour:b.colour})}
    if(c){const q=b.people.find(q=>q.n===c.n);want.set('c'+c.id+c.until,{n:c.n,how:'guest',at:guestAt,name:F.chanceName(b),profile:q?who(b,q).profile:looks[c.id]||wardrobe(7),colour:q?b.colour:null})}
  }
  return C
}

// ---- Words. F: the page (firm-page.js); C: the crowd; S: {rules, goods: what can be had, words: {shut, none, list, ask, own}, food: the folder of give()}.
export function talks(F,C,S){
  let turns=0
  const {rules}=S,{R}=rules,own=()=>!!F.view&&!F.front,at=()=>dayOf(net.now()),here=()=>C.seen.length>0
  const T_={own}
  const buy=(b,g)=>{const price=rules.guestPrice(b,g);F.send('eat',{of:F.of,g,price,card:cardPays(price)||undefined},()=>{give(S.food+':'+g);toast(S.goods[g].name+(S.goods[g].drink?' · joo F-iga':' · söö F-iga'));S.sold?.(g)})}
  T_.shop=(b,l)=>{
    releaseMouse()
    if(!rules.isOpen(b,net.now()))return toast(S.words.shut)
    if(!l.length)return toast(S.words.none)
    ui.choose(b.name,'Mida soovid?',[...l.map(g=>[S.goods[g].name+' · €'+rules.guestPrice(b,g),()=>buy(b,g)]),['Vaatan veel',()=>{}]],{who:C.seen.find(c=>c.how==='staff')?.o})
  }
  T_.others=()=>{releaseMouse();ui.choose(S.words.list,'Kelle juurde astume?',[...F.shops.slice(0,8).map(q=>[q.name+(q.mine?' · sinu oma':''),()=>F.load(true,q.mine?null:q.k)]),...F.view?[]:[[S.words.own+' · €'+R.price.toLocaleString('et-EE'),()=>F.show('now')]],['Jään siia',()=>{}]])}
  // One of the staff: mood is a key of S.said for how it is just now.
  T_.staff=(c,b,mood)=>{
    const q=b.people.find(q=>q.n===c.n),how={who:c.o};if(!q)return
    releaseMouse();const o=who(b,q),g=o.model?'w':'m',said=S.said[mood][g]
    if(!own())return ui.choose(c.name,said,[['Jõudu tööle!',()=>{}]],how)
    const text=q.short===at()?shared.unpaid[g]:q.mood<rates.warn?shared.angry[g]:q.day===at()&&q.count>comfyOf(b)?shared.tired[g]:[said,good[o.good][g],bad[o.bad][g]][turns++%3]
    ui.choose(c.name,text,staffMenu(q,F.send,k=>()=>{if(here())ui.choose(c.name,shared[k][g],[['Selge',()=>{}]],how)}),how)
  }
  T_.guest=(c,b)=>{
    const k=own()&&waiting(b,net.now()),how={who:c.o};if(!k)return
    releaseMouse();const s=S.surprises[k.id]||rental[k.id],q=b.people.find(q=>q.n===k.n),g=q&&(who(b,q).model?'w':'m')
    ui.choose(c.name,s.line||s.lines[g],s.near.map(([label,does,line],i)=>[label+(does.till?' · +'+say(does.till*100):does.bonus?' · '+say(rates.bonus):''),()=>F.send('meet',{id:k.id,way:i},()=>{
      C.hold=performance.now()+8000;if(here())ui.choose(c.name,typeof line==='string'?line:line[g],[['Nägemist!',()=>{}]],how)
    })]),how)
  }
  return T_
}
