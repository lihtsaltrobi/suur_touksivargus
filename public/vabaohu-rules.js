// B1802: the Open Air Museum as plain rules (tests/vabaohu-rules.test.mjs): the ticket and the guard who notices who has none, the
// round of the things to see, the axe that is lent from farm to farm, the village swing and the lesson at Kuie school. What a player
// has done is saved per name; vabaohu.js and vabaohu-school.js play it. The words of the place are in vabaohu-talk.js.
import {sights} from './vabaohu-place.js'
export const store='vabaohu',reason='vabaohu'
export const price=4,fine=3 // euros: the ticket, and what the guard adds for the fence
export const day=2*3600 // seconds a ticket holds
export const pay=8,prize=20 // euros: the axe brought home, the whole round seen (once)
export const again=20*60 // seconds until the axe has been lent out again
export const ids=sights.map(s=>s.id)

export const fresh=()=>({until:0,seen:[],round:false,step:0,at:0,axes:0,marks:[],best:0})
const whole=(v,most)=>Math.max(0,Math.min(most,Math.floor(+v)||0))
export function revive(o){
  const s=fresh();if(!o||typeof o!=='object')return s
  s.until=whole(o.until,4e9);s.at=whole(o.at,4e9);s.step=whole(o.step,3);s.axes=whole(o.axes,9999);s.best=whole(o.best,180);s.round=o.round===true
  s.seen=ids.filter(id=>Array.isArray(o.seen)&&o.seen.includes(id));s.marks=Array.isArray(o.marks)?o.marks.map(m=>whole(m,5)).filter(m=>m>=2).slice(-9):[]
  return s
}
// ---- The ticket. now: seconds.
export const valid=(s,now)=>s.until>now&&s.until<=now+day
export function buy(stats,s,now,more=0){
  if(valid(s,now))return {ok:false,text:'Pilet on sul juba olemas'}
  const cost=price+more;if(!(stats.money>=cost))return {ok:false,text:'Pilet maksab €'+cost+', sul on €'+(Math.floor(stats.money)||0)}
  stats.money-=cost;s.until=Math.floor(now)+day;return {ok:true,cost,text:'Pilet · €'+cost+' · plaan on kaasas'}
}
// ---- The guard. Whoever walks about without a ticket is noticed after a while; he comes, catches up or gives up.
export const guard={notice:22,speed:4.1,reach:2.1,give:75,rest:150,from:34}
export const watch=()=>({t:0,on:false,rest:0})
// o: {inside, ticket, foot, d: metres to him}. Returns 'come', 'caught', 'lost' or ''.
export function step(g,dt,o){
  if(g.rest>0){g.rest-=dt;return ''}
  if(!o.inside||o.ticket){const was=g.on;g.on=false;g.t=0;if(was)g.rest=o.ticket?0:20;return was?'lost':''}
  if(!o.foot&&!g.on)return ''
  g.t+=dt
  if(!g.on){if(g.t<guard.notice)return '';g.on=true;g.t=0;return 'come'}
  if(o.foot&&o.d<guard.reach){g.on=false;g.t=0;g.rest=guard.rest;return 'caught'}
  if(g.t>guard.give){g.on=false;g.t=0;g.rest=guard.rest;return 'lost'}
  return ''
}
// ---- The round. True when it is new.
export function see(s,id){if(!ids.includes(id)||s.seen.includes(id))return false;s.seen.push(id);return true}
export const complete=s=>s.seen.length===ids.length
export function reward(s){if(s.round||!complete(s))return 0;s.round=true;return prize}
// ---- The axe: Kusti of Kolga has lent it to Pulga, Pulga to Sassi-Jaani. step: 0 nothing, 1 to Pulga, 2 to Sassi-Jaani, 3 home with it.
export const legs=['','pulga','sassi','kolga']
export const ready=(s,now)=>s.step===0&&(!s.at||now-s.at>=again||s.at>now)
export function ask(s,now){if(!ready(s,now))return false;s.step=1;return true}
export function next(s,who,now){
  if(!s.step||legs[s.step]!==who)return 0
  if(s.step<3){s.step++;return -1}
  s.step=0;s.at=Math.floor(now);s.axes++;return pay
}
export function drop(s){if(!s.step)return false;s.step=0;return true}
// ---- The swing: stiff poles, so it can go right over. th: radians from hanging, v: radians a second.
export const swing={g:9.81,l:4.1,near:.34,push:.36,first:.8,rest:.55,cross:2.1,most:3.35}
export const still=()=>({th:0,v:0,t:9,over:false,top:0,peak:0})
export function sway(w,dt){
  // Small steps, so that a slow frame does not add height.
  for(let left=Math.min(dt,.2);left>0;left-=.01){const h=Math.min(.01,left),was=w.v;w.v-=swing.g/swing.l*Math.sin(w.th)*h;w.v*=1-.035*h;w.th+=w.v*h;if(was*w.v<=0)w.peak=Math.abs(w.th);if(Math.abs(w.th)>Math.PI)w.over=true}
  w.t+=dt;w.top=Math.max(w.top,Math.min(Math.PI,Math.abs(w.th)));return w
}
// A push of the knees: worth most at the lowest point, and it brakes when it comes at the wrong time.
export function pump(w){
  if(w.t<swing.rest)return 'soon'
  w.t=0
  if(Math.abs(w.v)<.12&&Math.abs(w.th)<.12){w.v=swing.first;return 'start'}
  const k=1-Math.abs(w.th)/swing.near;if(k<=0){w.v*=.86;return 'late'}
  w.v+=Math.sign(w.v)*swing.push*(.45+.55*k);w.v=Math.max(-swing.most,Math.min(swing.most,w.v));return k>.6?'good':'ok'
}
export const degrees=th=>Math.round(Math.abs(th)*180/Math.PI)
export function best(s,w){const d=Math.min(180,degrees(w.top));if(d<=s.best)return false;s.best=d;return true}
// ---- The lesson: three questions; each wrong answer costs a mark and a while in the corner.
export const corner=7 // seconds
export function lesson(pool,r=Math.random){const list=pool.map((q,i)=>i),out=[];while(out.length<3)out.push(list.splice(Math.floor(r()*list.length)%list.length,1)[0]);return {list:out,i:0,wrong:0,until:0}}
export const asked=l=>l.i<l.list.length?l.list[l.i]:-1
export function answer(l,pool,k,now){
  const q=pool[asked(l)];if(!q||now<l.until)return ''
  if(k===q.right){l.i++;return l.i===l.list.length?'done':'right'}
  l.wrong++;l.until=now+corner;return 'corner'
}
export const mark=l=>Math.max(2,5-l.wrong)
export function marked(s,l){if(asked(l)>=0)return 0;const m=mark(l);s.marks=[...s.marks,m].slice(-9);return m}
// What the player reads in the corner of the picture.
export const line=s=>s.step?'Vabaõhumuuseum · '+['','küsi Pulga peremehelt kirvest','küsi Sassi-Jaani perenaiselt kirvest','vii kirves Kolga Kustile'][s.step]:''
