// B2089: what one meets in a home of one's own that is not the one lived in. Offered to tenants: whoever would like to live there stands in it and talks,
// and tells more than on the phone. Before that a bucket by the door: the repairs, a room at a time. Let: the tenant opens the door and is at
// home with their thing and their pet; what they want is settled on the spot. plugins/maakler calls room() as it opens the home; nothing is sent
// but the acts themselves (rent.js). Who stands where: rent-room-rules.js.
import {pedestrian,group,cyl,box,batch,dispose} from './art.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import {headingTo} from './facing.js'
import {asking} from './question.js'
import {folk} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {condWord,moodWord,signCost,slotOf} from './rent-rules.js'
import {questions,events,chat,moved,refused} from './rent-lines.js'
import {say} from './business-rules.js'
import {byId} from './plugins/maakler/rules.js'
import {spots} from './rent-room-rules.js'
import {view,changed,of,now,send,pays,onIn,letTo,load} from './rent.js'
import {roomName} from './rent-page.js'
import {enter,exit} from './rooms.js'
import {toast} from './hud.js'
import {G,p,w,ui,plugins,onSetup,testApi} from './game.js'

const eur=n=>'€'+n.toLocaleString('et-EE')
let cur=null
function room(world,l,home,visit){
  let list=[],want=[],bucket=null,key='',rooms='',out=false,said=0
  const c=cur={l,visit,get people(){return list},get bucket(){return bucket&&{x:bucket.position.x,z:bucket.position.z}},talk:n=>talk(list.find(f=>f.q.n===n)),fix}
  const answer=(f,title,text,answers)=>{clearBubbles(f.o);ui.choose(title,text,answers,{who:f.o})}
  // Somebody who would like to live here.
  function applicant(f){
    const h=of(l.id),q=h?.people?.find(k=>k.n===f.q.n);if(!q)return toast('Leidis juba teise kodu')
    const ask=Object.keys(questions).filter(k=>!q.said[k]),cost=signCost(l)
    answer(f,q.name,f.heard||q.hello+' '+q.said[q.tells],[...ask.map(k=>[questions[k],()=>send('ask',{home:l.id,n:q.n,what:k},()=>{f.heard=of(l.id)?.people?.find(o=>o.n===q.n)?.said[k];applicant(f)})]),
      ['Anna võtmed · üür '+say(h.rent)+' päevas · tasu '+eur(cost),()=>{const go=()=>{if(!out)send('let',{home:l.id,n:q.n,...pays(cost)},()=>{toast(q.first+': „'+moved[q.n%moved.length]+'“')})};answer(f,q.name,'Kas ma tõesti võin siia kolida?',[['Jah, võtmed on sinu',go],['Mõtlen veel',()=>{}]])}],
      ['Täna mitte',()=>{bubble(f.o,refused,3,f.o,true,true)}]])
  }
  function tenant(f){
    const t=letTo(l.id);if(!t)return
    const e=t.ev,ev=e&&events[e.id],done=way=>()=>{const f2=list[0];if(f2)answer(f2,t.name,ev.done[way],[['Selge',()=>{}]])}
    if(ev)return answer(f,t.name,ev.line,[...ev.kohal?[[ev.kohal+(e.cost.kohal?' · '+eur(e.cost.kohal):''),()=>send('answer',{home:l.id,ev:e.id,way:'kohal',...pays(e.cost.kohal||0)},done('kohal'))]]:[],
      ...Object.entries(ev.ways).map(([k,name])=>[name+(e.cost[k]?' · '+eur(e.cost[k]):''),()=>send('answer',{home:l.id,ev:e.id,way:k,...pays(e.cost[k]||0)},done(k))]),['Mõtlen veel',()=>{}]])
    const lines=chat[t.mood>=65?'glad':t.mood>=38?'fine':'low'];answer(f,t.name,lines[said++%lines.length],[['Ela rahus!',()=>{}]])
  }
  const talk=f=>f&&(visit?tenant(f):applicant(f))
  // The bucket: which room, then how.
  function fix(){
    const h=of(l.id);if(!h)return
    const todo=h.rooms.filter(r=>r.hea>0||r.odav>0),at=()=>bucket&&{x:bucket.position.x,y:0,z:bucket.position.z,h:.9},how={who:at}
    if(!todo.length)return toast('Siin on kõik korras')
    const one=r=>ui.choose('Remont',roomName(r.k)+' on '+condWord(r.c)+'. Kuidas teeme?',[...r.hea>0?[['Korralikult · '+eur(r.hea),()=>send('fix',{home:l.id,room:r.k,how:'hea',price:r.hea,...pays(r.hea)})]]:[],...r.odav>0?[['Odavalt, kulub kiiremini · '+eur(r.odav),()=>send('fix',{home:l.id,room:r.k,how:'odav',price:r.odav,...pays(r.odav)})]]:[],['Mitte praegu',()=>{}]],how)
    if(todo.length===1)return one(todo[0])
    ui.choose('Remont','Mis tuba teeme korda? Ise tehes on see neljandiku võrra odavam.',[...todo.slice(0,5).map(r=>[roomName(r.k)+' · '+condWord(r.c),()=>one(r)]),['Mitte praegu',()=>{}]],how)
  }
  function plan(){
    const h=of(l.id);if(!h)return
    if(visit!==!!h.tenant&&!out){out=true;setTimeout(()=>{if(w.game&&cur===c){toast(visit?'Üürnik kolis välja':'Siin elab nüüd '+h.tenant.first+' · koputa, kui külla tuled');exit()}},visit?0:900);return}
    want=visit?[h.tenant]:h.mode==='list'?h.people:[]
    const k=want.map(q=>q.n).join()+(visit||view.live===l.id||!h.rooms.some(r=>r.hea>0)?'':'b'),r=h.rooms.map(q=>q.c+':'+q.q).join()
    if(rooms&&r!==rooms)home.rebuild();rooms=r
    if(k===key)return
    key=k;const at=spots(l,home.items(),5)
    for(const f of list)if(!want.some(q=>q.n===f.q.n)){dispose(f.o)}
    list=list.filter(f=>want.some(q=>q.n===f.q.n))
    if(bucket){dispose(bucket);bucket=null}
    want.forEach((q,i)=>{const f=list.find(f=>f.q.n===q.n);if(f)f.q=q;else if(at[i])list.push({q,at:at[i],o:null})})
    if(k.endsWith('b')&&at.length){
      // Nearest to the door of what is left.
      const s=at.slice(want.length).sort((a,b)=>Math.hypot(a.x,a.z-l.d/2)-Math.hypot(b.x,b.z-l.d/2))[0];if(!s)return
      bucket=group(world.root,s.x,0,s.z,.4);cyl(bucket,0x3f86c6,0,.17,0,.34,.34,.34);cyl(bucket,0xf4efe2,0,.345,0,.3,.01,.3);box(bucket,0xb98a55,.06,.5,0,.03,.46,.03);box(bucket,0xc9402f,.06,.76,0,.2,.09,.08);cyl(bucket,0xe8b23a,.36,.1,.1,.24,.2,.24);cyl(bucket,0xf4efe2,.36,.205,.1,.21,.01,.21);batch(bucket)
    }
  }
  changed.push(plan);plan();let ask=now()+500 // once the server knows one is here: repairs cost less, and all is told
  return {
    tick(dt){
      if(ask&&now()>ask){ask=0;load(true)}
      const f0=list.find(f=>!f.o)
      if(f0){const o=f0.o=pedestrian(world.root,1,f0.q.profile,true);o.position.set(f0.at.x,0,f0.at.z);o.rotation.y=headingTo(o.position,p);folk(o,{name:f0.q.name,talk:false});f0.hi=now()+700}
      let best=null,d=1.9
      for(const f of list){
        if(!f.o)continue
        const a=headingTo(f.o.position,p);f.o.rotation.y+=Math.atan2(Math.sin(a-f.o.rotation.y),Math.cos(a-f.o.rotation.y))*Math.min(1,dt*4)
        if(stepNpc(f.o,G.elapsed))f.o.userData.eyes?.blink(G.elapsed)
        const n=Math.hypot(p.x-f.o.position.x,p.z-f.o.position.z);if(n<d){d=n;best=f}
      }
      const first=list[0]
      if(first?.hi&&now()>first.hi&&!asking()){first.hi=0;const t=visit&&letTo(l.id),s=visit?t?.ev?events[t.ev.id].line:chat[(t?.mood??50)>=65?'glad':(t?.mood??50)>=38?'fine':'low'][slotOf(now())%3]:first.q.hello;if(s)bubble(first.o,s,1.6+s.length*.06,first.o,true,true)}
      if(best)world.prompt('E','Räägi · '+best.q.name,()=>talk(best))
      else if(bucket&&Math.hypot(p.x-bucket.position.x,p.z-bucket.position.z)<1.4)world.prompt('E','Remondi seda kodu',fix)
      const t=visit&&letTo(l.id);return t?'Külas · '+t.name+' · '+moodWord(t.mood)+' · uks viib välja · X lahku':''
    },
    exit(){for(const f of list)if(f.o)clearBubbles(f.o);const i=changed.indexOf(plan);if(i>=0)changed.splice(i,1);cur=null}
  }
}
onIn(({id,layout})=>{
  const game=plugins.find(g=>g.id==='maakler'),t=letTo(id);if(!game||w.game||!t||!byId[id])return
  game.pickGuest({id,layout,host:t.first,tenant:t});enter(game)
})
onSetup(()=>{w.rentRoom=room;w.rentVisit=()=>!!cur?.visit}) // at the tenant's they say it themselves
testApi({rentRoom:{get now(){return cur&&{id:cur.l.id,visit:cur.visit,bucket:cur.bucket,people:cur.people.map(f=>({n:f.q.n,name:f.q.name,x:f.at.x,z:f.at.z,there:!!f.o}))}},talk:n=>cur?.talk(n),fix:()=>cur?.fix()}})
