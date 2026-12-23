// B1698: work and health insurance (server/tookassa.mjs). The page gets its state after its identity and whenever it
// changes: {tookassa:{view, mail?, error?, did?, paid?}}; every tab of the identity the same. It may ask:
//   {tookassa:{car:true}}       it sits in the boss's car (the server also sees that itself, tookassaTick)
//   {tookassa:{apply:true}}     hired again, at a desk of Industry62
//   {tookassa:{register:true}}, {tookassa:{visit:true}}   at a Töötukassa's counter, by the server's own copy of the position
// Nothing a page says makes it insured or gives it a job: work is counted where the server judges or pays it (worked).
import {tell} from './money.mjs'
import {atDesk} from './desk.mjs'
import {isAway} from '../../public/away-rules.js'
import {bossCar} from '../../public/bosscar-rules.js'
import {posts} from '../../public/work-rules.js'
import {atOffice,RULES} from '../../public/tookassa-rules.js'

const far='Mine Töötukassa letti'
export function show(w,uid,now,extra={}){
  const view=w.tookassa?.view(uid,now)
  if(view)for(const [t,q] of w.peers)if(q.uid===uid)w.send(t,{tookassa:{...extra,view}})
}
export const tookassaField={
  tookassa(m,{s,p,now,c,w}){
    const o=m.tookassa,{tookassa:book}=w
    if(!o||typeof o!=='object'||!book||!p.uid)return
    c.credits-=1
    if(now<(c.nextTookassa||0))return
    c.nextTookassa=now+250
    const uid=p.uid,no=error=>w.send(s,{tookassa:{error,view:book.view(uid,now)}})
    if(o.test&&typeof o.test==='object'){if(w.testState){book.set(uid,o.test,now);show(w,uid,now)}return}
    if(o.car===true){const mail=book.car(uid,now);return mail.length?show(w,uid,now,{mail}):undefined}
    if(o.apply===true){
      if(!atDesk(p))return no('Mine Industry62 arvuti taha')
      return book.rehire(uid,now)?show(w,uid,now,{did:'hired'}):no('Ülemus ei võta veel avaldusi vastu')
    }
    if(o.register!==true&&o.visit!==true)return
    if(!atOffice(p))return no(far)
    if(o.register===true)return book.register(uid,now)?show(w,uid,now,{did:'registered'}):no('Teil on juba töökoht või olete arvel')
    const r=book.visit(uid,now)
    if(r!=='ok')return no(r==='early'?'Visiidi aeg pole veel käes':'Te ei ole arvel')
    const money=w.money.earn(uid,RULES.benefit,now,'benefit')
    if(money)tell(w,uid,money)
    show(w,uid,now,{did:'visited',paid:money?RULES.benefit:0})
  }
}
// A finished piece of work the server has judged ('desk', 'courier') or paid (an earning's reason). A 'work' earning is the
// run of one of the two posts: the one the player is by.
export function worked(w,p,what,now){
  const book=w.tookassa
  if(!book||!p.uid)return
  if(what==='work'){
    const far=id=>Math.hypot(posts[id].x-p.x,posts[id].z-p.z)
    what=p.room==='city'&&Object.keys(posts).filter(id=>far(id)<250).sort((a,b)=>far(a)-far(b))[0]
  }
  else if(what==='parcel')what='courier' // a page from before B1945 pays its parcels itself
  if(!what)return
  const was=JSON.stringify(book.view(p.uid,now)),mail=book.work(p.uid,what,now)
  if(mail.length||JSON.stringify(book.view(p.uid,now))!==was)show(w,p.uid,now,mail.length?{mail}:{})
}
export const paidWork=['taxi','care','work','parcel']
// The identity said who it is: its record, from the old progress on first sight.
export function tookassaHello(w,s,p,now){
  const book=w.tookassa
  if(!book)return
  const old=()=>w.progress?.view(p.uid,now)?.v?.tookoht
  book.open(p.uid,now,old,!w.progress||w.progress.migrated(p.uid,now))
  w.send(s,{tookassa:{view:book.view(p.uid,now)}})
}
export function tookassaLate(w,uid,now){
  if(w.tookassa?.late(uid,w.progress?.view(uid,now)?.v?.tookoht,now))show(w,uid,now)
}
export function tookassaGone(w,p,now){
  if(p.uid&&![...w.peers.values()].some(q=>q!==p&&q.uid===p.uid))w.tookassa?.leave(p.uid,now)
}
// Every few seconds: the time of everyone who is really there, and who sits in the boss's car.
export function tookassaTick(w,now){
  const seen=new Set(),driver=w.room('city').values['ride:'+bossCar.id]?.owner
  for(const p of w.peers.values()){
    if(!p.uid)continue
    if(driver===p.id&&p.ride){const mail=w.tookassa.car(p.uid,now);if(mail.length)show(w,p.uid,now,{mail})}
    if(seen.has(p.uid)||isAway(p.active,now,w.awayAfter))continue
    seen.add(p.uid)
    const r=w.tookassa.tick(p.uid,now)
    if(r)show(w,p.uid,now,r.mail.length?{mail:r.mail}:{})
  }
}
