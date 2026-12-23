// B1177 (M109): ten people of the city who have a day of their own: a home, a job or a school, a lunch, an evening. All made
// up. Eight live in Kalamaja, Telliskivi and Tallinn's Old Town, two in Tartu.
// The plan of a day is a list of slots by the city clock and the weekday: from its time on somebody goes to the slot's place
// and does its act there until the next one begins. Where they are at a moment is a pure function of the shared time
// (where()), so every player sees the same and nothing is sent. The ways between the places are worked out ahead along the
// pavements (tools/pack-residents.mjs, resident-ways.js). A city hour is 112 real seconds, some 150 m of walking, so the
// homes are near.
// What startles one (a shot, a blast, a blow, a car) or a talk takes them off the plan for a while, only on the pages that saw
// it (step()): they run along their own ways, then go to where the plan has them now, never through what they missed.
// Pure, for residents.js and the tests.
import {packed} from './resident-ways.js'
import {headingOf} from './facing.js'
import {daylightAt} from './clock.js'
import {runFor,ease,runSpeed,heed} from './startle-rules.js'

const at=t=>{const [h,m]=t.split(':');return +h*60+ +m}
const day=text=>text.trim().split(/\s*\|\s*/).map(s=>{const [t,place,act]=s.split(' ');return {t:at(t),place,act:act||'in'}})
// A slot: the time they set off, the place, the act there. in: indoors, out of sight. The day begins and ends at home.
// v: their walk in m/s. look: the figure's profile (appearance.js). bed: when the light at home goes out.
export const people=[
  {id:'maret',name:'Maret',what:'tänavakoristaja',v:1.4,bed:'23:20',look:{model:1,hair:1,hairColor:6,skin:0,gear:0,fit:[6,8,1,3,2,2],bag:3,jewel:0},
    wk:day('0:00 home | 4:30 vabriku sweep | 8:00 kopli sweep | 11:20 pink coffee | 13:00 kopli sweep | 14:50 home | 18:20 koor | 21:10 home'),
    sat:day('0:00 home | 9:30 pink coffee | 12:00 home | 15:00 koor | 18:00 home'),
    lines:{hommik:'Tere hommikust! Kell viis on see tänav ainult minu oma.',paev:'Pühin ja pühin. Tuul aitab ka, aga vales suunas.',louna:'Lõuna! Hari puhkab, mina ka.',ohtu:'Mul on täna koor. Seal lehti ei ole, ainult noodilehed.',vaba:'Täna ma ei pühi. Aga seda prahti seal nurgas ma nägin küll.'}},
  {id:'kalju',name:'Kalju',what:'kohvikupidaja',v:1.3,bed:'22:45',look:{model:0,hair:0,hairColor:0,skin:0,gear:4,fit:[4,4,1,2,1,2],bag:3,jewel:0},
    wk:day('0:00 home | 6:30 silt board | 8:20 work | 10:10 silt greet | 10:50 work | 12:20 pink coffee | 13:50 work | 18:00 silt board | 18:40 home'),
    sat:day('0:00 home | 7:45 silt board | 9:30 work | 11:30 silt greet | 12:10 work | 17:00 silt board | 17:40 pink rest | 20:00 home'),
    lines:{hommik:'Silt välja, kohv peale, naeratus ette. Selles järjekorras.',paev:'Kohv on kange ja saiad on pehmed. Eile oli vastupidi.',louna:'Mina söön siis, kui teised on söönud. Ehk siis nüüd!',ohtu:'Silt sisse, jalad seinale.',vaba:'Nädalavahetusel magab linn kauem. Mina ka, tervelt veerand tundi.'}},
  {id:'leida',name:'Leida',what:'lillemüüja',v:1.3,bed:'22:30',look:{model:1,hair:3,hairColor:6,skin:0,gear:0,fit:[7,9,4,8,1,10],bag:3,jewel:2},
    wk:day('0:00 home | 6:00 lett sell | 11:40 kohvik | 13:00 lett sell | 16:30 raamatukogu | 19:15 home'),
    sat:day('0:00 home | 7:30 lett sell | 12:10 kohvik | 13:20 lett sell | 15:30 home'),sun:day('0:00 home | 10:00 raamatukogu | 13:00 home'),
    lines:{hommik:'Värsked lilled! Nemad ärkasid veel enne mind.',paev:'Kas kingituseks või vabanduseks? Vabanduseks võta suurem kimp.',louna:'Lähen supile. Lilled valvavad end ise.',ohtu:'Krimka on pooleli ja mina juba tean, kes süüdi on.',vaba:'Nädalavahetusel ostetakse lilli rohkem. Reede õhtul juhtub asju.'}},
  {id:'endel',name:'Endel',what:'trammivaatleja',v:1.1,bed:'22:15',look:{model:0,hair:0,hairColor:6,skin:0,gear:5,fit:[5,5,1,10,1,10],bag:3,jewel:0},
    wk:day('0:00 home | 7:30 peatus note | 11:40 pink rest | 13:30 peatus note | 15:30 home | 18:30 pink rest | 20:30 home'),
    sat:day('0:00 home | 9:00 pink rest | 11:30 peatus note | 14:00 home | 18:00 pink rest | 20:00 home'),
    lines:{hommik:'Neljane oli täpne. Panin kirja.',paev:'Kolmkümmend aastat vaatan tramme. Igav ei hakka, nad käivad ju edasi-tagasi.',louna:'See pink on minu kontor. Lõunapaus on ka siin.',ohtu:'Trammid saavad nüüd ise hakkama. Mina lähen varsti koju.',vaba:'Nädalavahetusel käib tramme vähem. Mul on ka nagu puhkus.'}},
  {id:'oskar',name:'Oskar',what:'koolipoiss',v:1.5,bed:'21:40',child:true,look:{model:0,hair:0,hairColor:4,skin:0,gear:3,fit:[0,6,0,1,0,4],bag:3,jewel:0},
    wk:day('0:00 home | 6:50 kool | 11:30 ukse phone | 12:30 kool | 14:00 peatus wait | 16:00 ring | 19:10 home'),
    sat:day('0:00 home | 11:00 ring | 14:00 peatus wait | 17:00 home'),
    lines:{hommik:'Ma ei hiline. Kell lihtsalt kiirustab.',paev:'Matemaatika oli. Jäin ellu.',louna:'Sööklas oli jälle makaron. Jess!',ohtu:'Tegime robootikaringis roboti, kes ei taha koristada. Nagu mina.',vaba:'Täna ei ole kooli! Ma kontrollisin kaks korda.'}},
  {id:'riina',name:'Riina',what:'pagar',v:1.4,bed:'21:10',look:{model:1,hair:2,hairColor:3,skin:2,gear:0,fit:[1,4,1,4,0,4],bag:3,jewel:0},
    wk:day('0:00 home | 4:00 work | 7:00 uks cool | 7:40 work | 9:30 uks cool | 10:00 work | 11:20 pink coffee | 13:10 work | 15:30 home | 17:30 pink read | 19:40 home'),
    sat:day('0:00 home | 5:00 work | 8:30 uks cool | 9:10 work | 12:00 pink coffee | 14:00 home'),sun:day('0:00 home | 12:00 pink read | 15:00 home'),
    lines:{hommik:'Mina olen üleval kella neljast. Sai ei oota.',paev:'Tulin välja jahtuma. Ahi on kuumem kui kõige kuumem jutt.',louna:'Pagar sööb lõunaks võileiba. Teiste tehtud leivast, kujutad ette!',ohtu:'Kell üheksa on minu kesköö. Head ööd varsti!',vaba:'Nädalavahetusel küpsetan vähem ja söön rohkem.'}},
  {id:'juhan',name:'Juhan',what:'programmeerija',v:1.45,bed:'23:50',look:{model:0,hair:4,hairColor:2,skin:0,gear:4,fit:[0,3,0,2,0,5],bag:2,jewel:0},
    wk:day('0:00 home | 7:40 work | 11:00 nurk smoke | 11:30 louna | 13:10 work | 15:00 nurk smoke | 15:30 work | 17:20 baar | 21:20 home'),
    sat:day('0:00 home | 13:20 nurk phone | 16:40 baar | 21:30 home'),
    lines:{hommik:'Enne esimest kohvi ma ei kompileeru.',paev:'Viga on leitud. Viga olin mina.',louna:'Söön ruttu, kood jookseb. Loodan, et mitte ära.',ohtu:'Arvuti läks magama, mina lähen inimeste hulka.',vaba:'Täna ma ekraani ei vaata. Ainult ühe korra. Või kaks.'}},
  {id:'hilja',name:'Hilja',what:'kindakuduja',v:1.35,bed:'23:00',look:{model:1,hair:1,hairColor:6,skin:0,gear:1,fit:[9,6,4,5,2,10],bag:3,jewel:1},
    wk:day('0:00 home | 8:00 lett sell | 11:40 kohvik | 13:20 lett sell | 16:50 teater | 20:30 home'),
    sat:day('0:00 home | 8:30 lett sell | 12:10 kohvik | 13:50 lett sell | 17:00 teater | 20:50 home'),sun:day('0:00 home | 10:00 lett sell | 15:00 home'),
    lines:{hommik:'Tere! Kivid on külmad, käpikud on soojad.',paev:'Igal kindal on oma muster. Vahel isegi ühel paaril.',louna:'Lähen saia sööma. Kui keegi kindaid küsib, tulen kohe.',ohtu:'Õhtuti olen teatri garderoobis. Tunnen kõiki mantleid nimepidi.',vaba:'Täna on turiste nagu silmuseid vardal.'}},
  {id:'aino',name:'Aino',what:'üliõpilane',v:1.45,bed:'23:55',look:{model:1,hair:4,hairColor:5,skin:0,gear:4,fit:[7,11,0,1,2,2],bag:2,jewel:1},
    wk:day('0:00 home | 8:20 kool | 11:40 pink read | 13:15 kool | 15:50 kohvik | 18:10 kino | 21:00 home'),
    sat:day('0:00 home | 10:30 kohvik | 13:30 pink read | 15:30 kino | 18:30 home'),
    lines:{hommik:'Akadeemiline veerandtund on minu lemmikaine.',paev:'Õpin semiootikat. Kõik on märk. Ka see, et ma hilinen.',louna:'Raamat on paks, võileib on õhuke.',ohtu:'Kinno! Eksam on alles homme.',vaba:'Nädalavahetusel ma puhkan. Või kirjutan referaati. Või puhkan.'}},
  {id:'volli',name:'Volli',what:'raamatukaupmees',v:1.25,bed:'23:30',look:{model:0,hair:1,hairColor:6,skin:0,gear:5,fit:[5,10,1,2,1,10],bag:3,jewel:0},
    wk:day('0:00 home | 8:00 lett sell | 11:20 kohvik | 13:10 lett sell | 16:20 male rest | 19:20 home'),
    sat:day('0:00 home | 9:00 lett sell | 12:00 kohvik | 13:40 lett sell | 16:00 male rest | 18:40 home'),
    lines:{hommik:'Vanad raamatud, värske õhk. Tule vaata!',paev:'See raamat on sind kakskümmend aastat oodanud. Hind on sama.',louna:'Supp jahtub kiiremini, kui mina loen.',ohtu:'Lähen malet mängima. Vastane olen täna mina ise.',vaba:'Nädalavahetusel loevad inimesed rohkem. Või vaatavad kaasi.'}},
]
export const byId=Object.fromEntries(people.map(r=>[r.id,r]))
export const scared=['Appi! Mis see oli?','Jookseme!','Mina siia ei jää!','Issand jumal!']
export const calmed=['Süda taob veel. Noh, lähme edasi.','Kas nüüd on rahulik? Kell ju ei oota.','Uhh. Sellest räägin ma veel kaua.']

// ---- The places and the ways, unpacked once for each: {line, cum, length}.
const known=new Map()
export function mapOf(id){
  let m=known.get(id)
  if(m)return m
  const {places,ways}=packed[id],out={places:{},ways:{},list:[]}
  for(const k in places){const [kind,x,z,a]=places[k];out.places[k]={kind,x,z,a:headingOf(Math.sin(a),Math.cos(a)),front:a,key:k,roads:[]}} // a: the yaw of a figure that looks out
  for(const k in ways){
    const flat=ways[k],line=[],cum=[0],[from,to]=k.split('-');let x=0,z=0
    for(let i=0;i<flat.length;i+=2){x+=flat[i];z+=flat[i+1];line.push([x/10,z/10]);if(i)cum.push(cum.at(-1)+Math.hypot(flat[i],flat[i+1])/10)}
    const w={key:k,from,to,line,cum,length:cum.at(-1)}
    out.ways[k]=w;out.ways[to+'-'+from]=w;out.list.push(w);out.places[from].roads.push(w);out.places[to].roads.push(w)
  }
  known.set(id,m=out);return m
}
// d metres along a way: x, z and the way it runs there, into `out`.
export function spotOn(w,d,out={}){
  const {cum,line}=w;let lo=0,hi=cum.length-1
  while(lo+1<hi){const m=lo+hi>>1;if(cum[m]<=d)lo=m;else hi=m}
  const [x,z]=line[lo],[u,v]=line[hi],len=cum[hi]-cum[lo]||1,f=Math.max(0,Math.min(1,(d-cum[lo])/len))
  out.x=x+(u-x)*f;out.z=z+(v-z)*f;out.dx=(u-x)/len;out.dz=(v-z)/len
  return out
}

// ---- The plan.
export const planOf=(r,weekday)=>weekday===7?r.sun||r.sat:weekday===6?r.sat:r.wk
export const perMinute=v=>v*45*60/1440 // metres in a city minute
export const walkOf=(r,from,to)=>from===to?0:mapOf(r.id).ways[from+'-'+to].length/perMinute(r.v) // city minutes
const swing=2.4 // m a sweeper goes to either side of the place
// Where resident r is at `minutes` (city clock) of a weekday, into `out`: {x, z, a (rotation.y), walking, inside, act (while at
// the place), place (going to or at), since (city minutes at the place), way, d (metres along it, from its own start)}.
export function where(r,minutes,weekday,out={}){
  const plan=planOf(r,weekday),m=mapOf(r.id);let i=plan.length-1
  while(i>0&&plan[i].t>minutes)i--
  const slot=plan[i],from=i?plan[i-1].place:slot.place,gone=minutes-slot.t,q=m.places[slot.place]
  out.place=slot.place;out.slot=i;out.way=null
  if(from!==slot.place){
    const w=m.ways[from+'-'+slot.place],went=gone*perMinute(r.v)
    if(went<w.length){
      const on=w.from===from,d=on?went:w.length-went
      spotOn(w,d,out);out.a=on?headingOf(out.dx,out.dz):headingOf(-out.dx,-out.dz)
      out.way=w;out.d=d;out.walking=true;out.inside=false;out.act='';out.since=0
      return out
    }
    out.since=gone-w.length/perMinute(r.v)
  }else out.since=gone
  out.x=q.x;out.z=q.z;out.a=q.a;out.walking=false;out.inside=q.kind==='door';out.act=slot.act
  if(slot.act==='sweep'){
    // To and fro along the kerb, from a standstill at the place and back to one before setting off.
    const left=(i+1<plan.length?plan[i+1].t:1440)-minutes,k=Math.max(0,Math.min(1,out.since/6,left/6)),s=out.since*.33,o=k*swing*Math.sin(s)
    out.x+=Math.cos(q.front)*o;out.z-=Math.sin(q.front)*o
    out.a+=Math.cos(s)*.9*k;out.walking=k>.05
  }
  return out
}
// Whether the stall or the board of `place` stands out: from the first arrival there to the last leaving, that day.
export function setOut(r,place,minutes,weekday){
  const plan=planOf(r,weekday);let first=Infinity,last=-1
  plan.forEach((s,i)=>{if(s.place!==place)return;first=Math.min(first,s.t+walkOf(r,plan[i-1].place,place));last=Math.max(last,(plan[i+1]?.t??1440))})
  return minutes>=first+2&&minutes<last-3
}
// The light in the window at home: in the dark, while they are at home and up.
export function lightOn(r,minutes,weekday){
  if(daylightAt(minutes)>.55)return false
  const plan=planOf(r,weekday),up=plan[1].t-50
  if(minutes<plan[1].t)return minutes>=up
  let i=plan.length-1;while(i>0&&plan[i].t>minutes)i--
  return plan[i].place==='home'&&minutes>=plan[i].t+walkOf(r,plan[i-1].place,'home')+1&&minutes<at(r.bed)
}
export function partOf(minutes){
  const h=minutes/60
  return h>=4&&h<10?'hommik':h>=10&&h<11.5||h>=13.5&&h<16.5?'paev':h>=11.5&&h<13.5?'louna':'ohtu'
}
export const lineAt=(r,minutes,weekday,n=0)=>weekday>5&&n%2===0?r.lines.vaba:weekday>5?hello[partOf(minutes)]:r.lines[partOf(minutes)]
const hello={hommik:'Ilusat hommikut! Kuhu sa nii vara lähed?',paev:'Ilus päev jalutamiseks, eks ole?',louna:'Kas sul on juba kõht täis? Minul varsti.',ohtu:'Mõnusat õhtut! Homme jälle.'}

// ---- Off the plan, on this page only. s: {mode, way, d or place, …}; null: on the plan.
//   run:  away from (fx, fz) along a way of their own, as the passers-by run (startle-rules.js)
//   wait: on the spot until `until` (getting their breath, talking, lying on the ground)
//   back: on foot to where the plan has them now, faster than they walk (at a trot when it is far); there the plan takes over
export const catchUp=[2.4,3.4],breath=3.5,talkFor=5.5
const other=(w,k)=>w.from===k?w.to:w.from
// The ways on from where one stands: [way, metre, direction].
function exits(m,s){
  if(s.way)return [[s.way,s.d,1],[s.way,s.d,-1]]
  return m.places[s.place].roads.map(w=>w.from===s.place?[w,0,1]:[w,w.length,-1])
}
const stand=(q,mode,more)=>({mode,way:q.way||null,d:q.way?q.d:0,place:q.way?null:q.place,...more})
const probe={}
// A fright at (fx, fz) for one who is at q (where(), or its own state). Those indoors hear nothing.
export function startle(r,q,fx,fz,now){
  const m=mapOf(r.id),s=stand(q,'run',{t0:now,until:now+runFor+ease});let best=-Infinity
  for(const [w,d,dir] of exits(m,s)){
    const to=Math.max(0,Math.min(w.length,d+dir*14)),o=spotOn(w,to,probe),far=Math.hypot(o.x-fx,o.z-fz)+Math.min(14,Math.abs(to-d))*.3
    if(far>best){best=far;s.go=[w,d,dir]}
  }
  ;[s.way,s.d,s.dir]=s.go;delete s.go;s.place=null
  return s
}
export const hold=(q,now,secs,why)=>stand(q,'wait',{until:now+secs,why})
// How far it is on foot from s to the plan's q, by the ways of r, and the first piece of it: {length, way, dir, end}.
export function routeTo(r,s,q){
  const m=mapOf(r.id)
  if(s.way&&s.way===q.way)return {length:Math.abs(q.d-s.d),way:s.way,dir:q.d>=s.d?1:-1,end:q.d}
  // Metres from every place to q.
  const rest=k=>{
    if(!q.way)return k===q.place?0:m.ways[k+'-'+q.place].length
    const by=e=>(e===q.way.from?q.d:q.way.length-q.d)+(k===e?0:m.ways[k+'-'+e].length)
    return Math.min(by(q.way.from),by(q.way.to))
  }
  if(!s.way&&!q.way&&s.place===q.place)return {length:0,way:null,dir:0,end:0}
  let best=null
  for(const [w,d,dir] of exits(m,s)){
    const end=dir>0?w.length:0
    // Setting off from a place along the very way the plan has them on.
    if(w===q.way&&(q.d-d)*dir>=0){const L=Math.abs(q.d-d);if(!best||L<best.length)best={length:L,way:w,dir,end:q.d};continue}
    const L=Math.abs(end-d)+rest(dir>0?w.to:w.from)
    if(!best||L<best.length)best={length:L,way:w,dir,end}
  }
  return best
}
// One step of dt seconds; q: where the plan has them now; unseen(x, z): nobody looks there. Returns the new state, null once
// back on the plan. Somebody far behind it who is out of sight, with the plan's place out of sight too, is simply there.
export function step(r,s,q,now,dt,unseen=()=>false){
  if(!s)return null
  if(s.mode==='run'){
    const t=now-s.t0,v=t<runFor?runSpeed:Math.max(r.v,runSpeed*(1-(t-runFor)/ease))
    // The end of a way: a door is no place to stop in, so they stay before it (or where they were on its step already).
    const e=mapOf(r.id).places[s.dir>0?s.way.to:s.way.from],stop=e.kind==='door'?porch:0,L=s.way.length
    s.d=s.dir>0?Math.min(Math.max(s.d,L-stop),s.d+v*dt):Math.max(Math.min(s.d,stop),s.d-v*dt)
    if(now>=s.until){s.mode='wait';s.until=now+breath;s.why='breath'}
    return s
  }
  if(s.mode==='wait'){if(now>=s.until)s.mode='back';return s}
  const o=routeTo(r,s,q);s.left=o.length
  if(o.length<.35)return null
  if(o.length>12&&unseen(q.x,q.z)){const u=spotOf(r,s,probe);if(unseen(u.x,u.z))return null}
  const go=Math.min(o.length,catchUp[+(o.length>25)]*dt)
  if(s.way!==o.way){s.d=o.dir>0?0:o.way.length;s.way=o.way;s.place=null}
  s.dir=o.dir
  const room=Math.abs(o.end-s.d)
  if(go<room)s.d+=o.dir*go
  else{
    s.d=o.end
    if(o.end===0||o.end===o.way.length){s.place=o.end?o.way.to:o.way.from;s.way=null}
  }
  return s
}
export const porch=2.9 // m of a way at a door that are its doorstep and the last step in
export function spotOf(r,s,out={}){
  if(s.way){spotOn(s.way,s.d,out);const f=s.dir<0?-1:1;out.a=headingOf(out.dx*f,out.dz*f)}
  else{
    // At a door: on the inner step, where its ways begin.
    const q=mapOf(r.id).places[s.place],w=q.kind==='door'&&q.roads[0];out.x=q.x;out.z=q.z;out.a=q.a
    if(w)[out.x,out.z]=w.from===s.place?w.line[0]:w.line.at(-1)
  }
  return out
}
export {heed}
