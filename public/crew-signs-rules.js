// B913: the gang's job "Sildid": in one district the rivals have put up five signs of theirs. The gang puts its own in their
// place, on foot, in any order; meanwhile the rivals ride their round on a scooter and take down what is not theirs. Somebody
// of the gang beside a sign keeps them from stopping (peaceful players too), and a blow leaves them sitting for half a minute.
// All five up at one moment and it is over; when the time is up it is paid by how many are. Pure rules shared by the server,
// the page (crew-job-art.js) and the tests. The way of the round is data: crew-signs-data.js.
import {common,rivals,clampPlayers,gap,onFoot} from './crew-job-common.js'
import {J} from './crew-job-rules.js'
import {headingOf} from './facing.js'
import {rounds as raw} from './crew-signs-data.js'
export const S={...common,len:9*60e3,farthest:5200,
  signs:5,reach:3.5,gap:1200, // metres to a sign on foot; ms between two by one player
  speed:4.4,more:.35,        // m/s of the scooter, and for each player at the start
  stop:5000,guard:6,         // ms they need at a sign; metres within which one of the gang keeps them off
  hp:40,down:30e3            // what the pair bears, and how long they sit
}
export const rounds=raw.map(o=>{
  const line=[],to=[0];let x=0,z=0
  for(let i=0;i<o.line.length;i+=2){line.push([(x+=o.line[i])/10,(z+=o.line[i+1])/10]);if(i)to.push(to.at(-1)+Math.hypot(line.at(-1)[0]-line.at(-2)[0],line.at(-1)[1]-line.at(-2)[1]))}
  const signs=o.signs.map(([x,z,a])=>({x,z,a}))
  return {d:o.d,line,to,length:to.at(-1),at:o.at,signs,x:signs.reduce((n,s)=>n+s.x,0)/signs.length,z:signs.reduce((n,s)=>n+s.z,0)/signs.length}
})
export const pairs=players=>clampPlayers(players)>2?2:1
export const speedOf=players=>S.speed+S.more*clampPlayers(players)
// Metres along the round at a moment, and the place and heading there.
export const along=(s,r,now)=>(r.d+(r.stop||r.down?0:s.speed*Math.max(0,now-r.t)/1000))%rounds[s.spot].length
export function on(round,d){
  const {to,line}=round;let a=0,b=to.length-1
  while(b-a>1){const m=(a+b)>>1;if(to[m]<=d)a=m;else b=m}
  const f=(d-to[a])/Math.max(.01,to[b]-to[a]),dx=line[b][0]-line[a][0],dz=line[b][1]-line[a][1]
  return {x:line[a][0]+dx*f,z:line[a][1]+dz*f,a:headingOf(dx,dz)}
}
export const placeOf=(s,r,now)=>on(rounds[s.spot],along(s,r,now))
export const up=s=>s.signs.filter(Boolean).length
export function mayStick(s,q,i,now){
  const o=Number.isInteger(i)?rounds[s.spot].signs[i]:null
  if(!o||s.signs[i])return 'none'
  if(!onFoot(q))return 'foot'
  if(now-(s.last[q.id]??-Infinity)<S.gap*.85)return 'soon'
  return gap(q,o)<=S.reach+S.slack?'ok':'far'
}
export function strike(s,q,i,kind,now){
  const k=Object.hasOwn(J.kinds,kind)?J.kinds[kind]:null,r=Number.isInteger(i)?s.riders[i]:null
  if(!k||!r||r.down)return 'none'
  if(q.room!=='city'||q.chill||q.dead>0)return 'calm'
  if(gap(q,placeOf(s,r,now))>k.range+(kind==='shot'?15:5))return 'far'
  const tag=kind+'#'+q.id
  if(now-(s.last[tag]??-Infinity)<k.gap*.85)return 'soon'
  s.last[tag]=now;r.hp-=k.dmg
  if(r.hp<=0){r.d=along(s,r,now);r.t=now;r.stop=0;r.i=-1;r.down=now+S.down}
  return 'ok'
}
// The next sign of the gang's between two looks: the one passed first, or -1.
export function passed(s,from,to){
  const {at,length}=rounds[s.spot];let best=-1,near=Infinity
  at.forEach((d,i)=>{const ahead=(d-from+length)%length;if(s.signs[i]&&ahead>0&&ahead<=to&&ahead<near){near=ahead;best=i}})
  return best
}
export const job={
  id:'sildid',name:'Sildid',line:'viis silti enne kapsaid',len:S.len,
  pick:(home,r,last)=>{
    const ok=rounds.map((o,i)=>i).filter(i=>gap(rounds[i],home)<=S.farthest),free=ok.length>1?ok.filter(i=>i!==last):ok
    return free[Math.floor(r*free.length)]??rounds.map((o,i)=>i).sort((a,b)=>gap(rounds[a],home)-gap(rounds[b],home))[0]
  },
  begin:({players,spot,now})=>({signs:Array(S.signs).fill(0),speed:speedOf(players),last:{},
    riders:Array.from({length:pairs(players)},(_,i)=>({d:rounds[spot].length*i/2,t:now,stop:0,i:-1,hp:S.hp,down:0}))}),
  act(s,q,o,now){
    if(o.do==='stick'){const why=mayStick(s,q,o.i,now);if(why==='ok'){s.signs[o.i]=1;s.last[q.id]=now};return why}
    if(o.hit)return strike(s,q,o.hit.i,o.hit.k,now)
    return 'none'
  },
  tick(s,mine,now){
    const {signs,at}=rounds[s.spot],kept=i=>mine.some(q=>onFoot(q)&&gap(q,signs[i])<=S.guard),out=[]
    for(const r of s.riders){
      if(r.down){if(now>=r.down)Object.assign(r,{down:0,hp:S.hp,t:now}),out.push({changed:true});continue}
      if(r.stop){
        const scared=kept(r.i)
        if(!scared&&now<r.stop)continue
        if(!scared)s.signs[r.i]=0
        out.push({changed:true});Object.assign(r,{stop:0,i:-1,t:now});continue
      }
      const d=along(s,r,now),i=passed(s,r.d,s.speed*(now-r.t)/1000)
      if(i>=0&&!kept(i))Object.assign(r,{d:at[i],t:now,stop:now+S.stop,i}),out.push({changed:true})
      else Object.assign(r,{d,t:now})
    }
    if(up(s)===S.signs)out.push({share:1})
    return out
  },
  late:s=>up(s)/S.signs,
  left:()=>false,
  view:s=>({signs:[...s.signs],speed:s.speed,riders:s.riders.map(r=>({d:Math.round(r.d*10)/10,t:r.t,stop:r.stop,i:r.i,down:r.down}))}),
  places:s=>[...rounds[s.spot].signs],
  district:s=>rounds[s.spot].d
}
export const words={
  start:(n,where)=>'Kapsad on '+where+' oma sildid üles pannud. Pane viis korraga üles oma silti. Nad sõidavad tõuksiga ringi ja võtavad neid maha.',
  stick:'Pane oma silt peale',lost:'Kapsad võtsid ühe teie sildi maha',stop:'Kapsad peatusid teie sildi juures. Mine silma alla, siis nad ei julge.',
  bar:n=>'Teie silte üleval '+n+'/5 · seisa sildi juures, siis kapsad ei peatu',
  won:'Viis silti viiest. Nüüd teab terve linnaosa, kelle käes silditrükk on.',part:n=>'Aeg läbi. Üles jäi '+n+' silti viiest.',late:'Aeg läbi, kõik sildid on jälle kapsaste omad',gone:'Kedagi ei jäänud, sildid jäid neile',
  foot:'Silti saab vahetada jalgsi',far:'Mine sildi juurde',soon:'Üks silt korraga',sit:'Kapsad istuvad natuke aega maas'
}
