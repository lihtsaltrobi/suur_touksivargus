// B2184: how the computer plays billiards: it looks for a ball that has a clear way to a pocket, tries the best few on the table itself (sim.js) and then hits
// with the hand of its strength. Runs where the game runs: on the server, or in the page of somebody who is alone.
import {Table,A,B,R,GRID,TURN,LINE,pockets} from './sim.js'
import {kindOf,judge} from './rules.js'

export const levels={1:{name:'Algaja Aadu',say:'eksib tihti',off:2600,tries:0,pick:4},2:{name:'Klubimees Kaarel',say:'tabab lihtsad löögid',off:800,tries:3,pick:2},3:{name:'Meister Meinhard',say:'eksib harva',off:160,tries:6,pick:1}}
const turnOf=(u,v)=>Math.round(Math.atan2(v,u)/(2*Math.PI)*TURN+TURN)%TURN
const far=(a,b,c,d)=>Math.hypot(c-a,d-b)
// Whether a ball can go from one place to another without touching those of `list` other than i and j.
function clear(b,u,v,x,y,i,j){
  const p=x-u,q=y-v,l=p*p+q*q;if(l<1e-9)return true
  for(let k=1;k<16;k++){
    if(k===i||k===j||!b[k])continue
    let t=((b[k].u-u)*p+(b[k].v-v)*q)/l;t=Math.max(0,Math.min(1,t));if(far(u+p*t,v+q*t,b[k].u,b[k].v)<2*R*.995)return false
  }
  return true
}
const strong=(run,way)=>Math.max(16,Math.min(88,Math.round(13+17*run+15*way)))
const mine=(t,b)=>{const g=t.groups[t.turn.side],out=[];for(let i=1;i<16;i++)if(b[i]&&i!==8&&(g===null||kindOf(i)===g))out.push(i);if(!out.length&&b[8])out.push(8);return out}
// Every straight shot from cu, cv: [{ball, pocket, a, p, worth}], the best first.
function shots(b,list,cu,cv){
  const out=[]
  for(const i of list)for(let k=0;k<6;k++){
    const c=pockets[k],gu=c.u===0?0:c.u-Math.sign(c.u)*.03,gv=c.v-Math.sign(c.v)*(c.u===0?.02:.03),run=far(b[i].u,b[i].v,gu,gv),nu=(gu-b[i].u)/run,nv=(gv-b[i].v)/run
    if(c.u===0&&Math.abs(nv)<.55)continue // too flat for a side pocket
    const u=b[i].u-nu*2*R,v=b[i].v-nv*2*R;if(Math.abs(u)>A-R*.9||Math.abs(v)>B-R*.9)continue
    const d=far(cu,cv,u,v),cut=d<1e-6?0:((u-cu)*nu+(v-cv)*nv)/d;if(cut<.2)continue
    if(!clear(b,b[i].u,b[i].v,gu,gv,i,0)||!clear(b,cu,cv,u,v,i,0))continue
    out.push({ball:i,pocket:k,a:turnOf(u-cu,v-cv),p:strong(run/Math.max(.35,cut),d),worth:cut*cut/((d+.25)*(run+.25))})
  }
  return out.sort((q,w)=>w.worth-q.worth)
}
// Where to lay the white ball: straight behind the easiest one, else anywhere free.
export function lays(t,rand){
  const b=read(t.b),ok=(u,v)=>Math.abs(u)<=A-R&&Math.abs(v)<=B-R&&(t.hand!=='line'||u<=LINE)&&b.every((q,k)=>!k||!q||far(u,v,q.u,q.v)>2*R+.002)
  if(t.hand==='line')return {u:Math.round((LINE-.06)*GRID),v:Math.round((rand()-.5)*.3*GRID)}
  let best=null
  for(const i of mine(t,b))for(const c of pockets){
    const run=far(b[i].u,b[i].v,c.u,c.v),nu=(c.u-b[i].u)/run,nv=(c.v-b[i].v)/run
    for(const d of [.3,.45,.18]){const u=b[i].u-nu*d,v=b[i].v-nv*d;if(!ok(u,v))continue;const s=shots(b,[i],u,v)[0];if(s&&(!best||s.worth>best.worth))best={u,v,worth:s.worth}}
  }
  for(let n=0;n<200&&!best;n++){const u=(rand()*2-1)*(A-R),v=(rand()*2-1)*(B-R);if(ok(u,v))best={u,v}}
  return {u:Math.round((best?.u??0)*GRID),v:Math.round((best?.v??0)*GRID)}
}
const read=l=>Array.from({length:16},(_,i)=>l[i*2]==null?null:{u:l[i*2]/GRID,v:l[i*2+1]/GRID})
const table=new Table()
export function plays(t,rand){
  const L=levels[t.level]||levels[1],b=read(t.b),{u,v}=b[0],bell=()=>(rand()+rand()+rand()-1.5)/1.5
  if(!t.shots){const f=b.filter(Boolean).slice(1).reduce((q,w)=>w.u<q.u?w:q,{u:9});return {a:(turnOf(f.u-u,f.v-v)+Math.round(bell()*L.off*.4)+TURN)%TURN,p:Math.round(78+rand()*16),x:0,y:0}}
  const list=mine(t,b),all=shots(b,list,u,v),test=s=>{table.lay(t.b).strike(s);table.run();return judge(t,{first:table.first,down:table.down})}
  let s=null
  if(L.tries){
    for(const q of all.slice(0,L.tries))for(const y of L.tries>5?[0,-25]:[0]){const r=test({...q,x:0,y});if(r.foul||r.lost||!r.again&&!r.won)continue;s={...q,y};break}
    // Nothing straight goes in: at least a ball of one's own is touched first, by a cushion if need be.
    for(let n=0;n<(L.tries>5?26:16)&&!s;n++){const i=list[n%list.length],q=n<list.length*3?{a:(turnOf(b[i].u-u,b[i].v-v)+Math.round((rand()-.5)*2400)+TURN)%TURN,p:30+Math.floor(rand()*20)}:{a:Math.floor(rand()*TURN),p:45+Math.floor(rand()*30)},r=test({...q,x:0,y:0});if(!r.foul&&!r.lost)s=q}
  }else s=all[Math.floor(rand()*Math.min(L.pick,all.length))]
  if(!s){const i=list[Math.floor(rand()*list.length)]||0;s={a:i?turnOf(b[i].u-u,b[i].v-v):0,p:42}}
  return {a:(s.a+Math.round(bell()*L.off)+TURN)%TURN,p:Math.max(8,Math.min(100,Math.round(s.p*(1+bell()*.12*(4-t.level)/2)))),x:0,y:s.y||0}
}
