// B1594: Pärnu, the summer capital. In summer the town is full, most of all the beach, the beach promenade and the
// riverside, and about half of the people there are Finnish tourists: in bobble hats and caps, talking in pairs and
// asking the player in Finnish for the karaoke bar or long drink. In winter the town is quiet: the beach is empty,
// a few people walk about the spas, and restaurant owners stand at their doors sighing that there are no customers.
// Spring and autumn lie in between. Everything is decided from the season (passed in, season.js now.season in the
// game), the place and a hash of each walker or spot, so every player sees the same. Pure, for road-art.js,
// chats-rules.js, talk.js, person-art.js, parnu.js and the tests. Names and lines: parody-names.js parnu and finns.
import {hash} from './valka-rules.js'
import {parnu as names,finns} from './parody-names.js'

const frac=n=>(n>>>0)/4294967296
export const lines=names.lines
export const brand=finns.brands.find(b=>b.kind==='lonkero').name
export const fill=(text,vars)=>text.replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m)

// ---- Where. World metres (+z south). The town round its centre; the beach promenade (the map's "Pärnu
// rannapromenaad", drawn west to east and carried on a little past both ends along the beach), the sand on its sea
// side; the river's south bank from the yacht club (Jahtklubi) up the river; Vallikäär, the old moat park; the old
// town round Rüütli; and the spa hotels of the map's places.
export const town={x:-12300,z:117900,r:2300}
export const promenade=[[-12517,118666],[-12364,118742],[-12279,118783],[-12187,118825],[-12052,118893],[-11950,118943],[-11822,119006]]
export const river=[[-13150,117360],[-12950,117260],[-12780,117200],[-12500,117110],[-12200,117050],[-11800,117060],[-11450,117150]]
export const vallikaar={x:-12700,z:117470,r:150}
export const centre={x:-12300,z:117560,r:420}
export const spas=[
  {name:'Tervise Paradiis',x:-11783,z:118757},{name:'Estonia Medical Spa',x:-12632,z:118123},{name:'Estonia Resort',x:-12374,z:118254},
  {name:'Hedon Spa',x:-12646,z:118499},{name:'Wasa Resort',x:-12647,z:118264},{name:'Strand',x:-11185,z:118756},
  {name:'Tervis',x:-13162,z:117756},{name:'Viiking',x:-13036,z:117539}
]
// The karaoke bar the Finns are sent to: the map's Coco Loco Karaoke Baar (place 156832) on Rüütli.
export const bar={id:156832,name:names.bar,x:-12184,z:117502}
export const near={beach:160,river:130,spa:170}

// The distance from x,z to a line, and how far along it the nearest point is.
export function toLine(line,x,z){
  let best=Infinity,at=0,run=0
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz)
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(l*l))),d=Math.hypot(x-ax-dx*f,z-az-dz*f)
    if(d<best){best=d;at=run+f*l}
    run+=l
  }
  return {d:best,at}
}
export const inParnu=(x,z)=>Math.hypot(x-town.x,z-town.z)<town.r
// Which parts of Pärnu x,z lies in (several may hold), or null outside the town.
export function zones(x,z){
  if(!inParnu(x,z))return null
  return {
    beach:toLine(promenade,x,z).d<near.beach,
    river:toLine(river,x,z).d<near.river||Math.hypot(x-vallikaar.x,z-vallikaar.z)<vallikaar.r,
    centre:Math.hypot(x-centre.x,z-centre.z)<centre.r,
    spa:spas.some(s=>Math.hypot(x-s.x,z-s.z)<near.spa)
  }
}

// ---- How many. The walkers a stretch of street starts with (road-art.js), against one everywhere else; the share of
// them that are Finnish; the share of pavement spots with a talking pair (chats-rules.js, .34 elsewhere). By season and
// part of town; where several parts meet, the busiest counts.
export const crowds={
  summer:{beach:2.5,river:2,centre:2,spa:1.4,town:1.3},
  spring:{beach:1.1,river:1.1,centre:1.2,spa:1,town:1},
  autumn:{beach:1,river:1.1,centre:1.2,spa:1,town:1},
  winter:{beach:.06,river:.25,centre:.35,spa:1,town:.45}
}
export const finnish={
  summer:{beach:.5,river:.5,centre:.45,spa:.5,town:.2},
  spring:{beach:.2,river:.2,centre:.2,spa:.3,town:.08},
  autumn:{beach:.2,river:.2,centre:.2,spa:.3,town:.08},
  winter:{beach:.1,river:.1,centre:.1,spa:.4,town:.03}
}
export const talking={
  summer:{beach:.6,river:.55,centre:.6,spa:.45,town:.4},
  spring:{beach:.36,river:.36,centre:.4,spa:.34,town:.34},
  autumn:{beach:.34,river:.36,centre:.4,spa:.34,town:.34},
  winter:{beach:0,river:.1,centre:.15,spa:.3,town:.12}
}
// The value of a table for x,z in a season, or `outside` (also for an unknown season).
function busiest(table,x,z,season,outside){
  const z0=table[season]&&zones(x,z)
  if(!z0)return outside
  const parts=['beach','river','centre','spa'].filter(k=>z0[k])
  return parts.length?Math.max(...parts.map(k=>table[season][k])):table[season].town
}
export const crowd=(x,z,season)=>busiest(crowds,x,z,season,1)
export const finnShare=(x,z,season)=>busiest(finnish,x,z,season,0)
export const pairShare=(x,z,season)=>busiest(talking,x,z,season,null)
// Walkers on a stretch of street `len` metres long about x,z: one outside Pärnu, as before; in Pärnu the crowd, and
// on the long stretches by the beach more for the length. seed: the walker number (road-art.js index).
export const most=5
export function walkers(x,z,len,season,seed){
  const c=crowd(x,z,season)
  if(c===1&&!inParnu(x,z))return 1
  const want=c*(c>1&&zones(x,z)?.beach?Math.min(3,Math.max(1,len/40)):1)
  return Math.min(most,Math.floor(want)+(frac(hash('crowd:'+seed+':'+Math.round(x)+','+Math.round(z)))<want%1?1:0))
}
// The most traffic a tile takes (road-art.js stops adding at 18): more in a busy Pärnu.
export const busy=(x,z,season)=>Math.round(18*Math.min(1.8,Math.max(1,crowd(x,z,season))))
// Whether the walker id (road-art.js "tileX,tileZ,seed") starting at x,z is a Finnish tourist.
export const finn=(id,x,z,season)=>frac(hash('suomi:'+id))<finnShare(x,z,season)
// How a Finn dresses (person-art.js profile): a cap, a sun hat or a bobble hat in summer, mostly bobble hats the rest
// of the year (gear 3, 6, 1), and some a blue and white scarf (scarf 2).
export function dress(profile,id,season){
  const h=hash('lakki:'+id),summer=season==='summer'
  const gear=summer?[3,3,6,1][h%4]:[1,1,1,3][h%4]
  return {...profile,gear,...((h>>>4)%(summer?6:3)===0&&{scarf:2})}
}
export const blue=0x1b4fa0

// ---- Pairs on the beach promenade: chats-rules.js also puts them beside the footways along the beach (`path`: a way
// no wider than 3 m), in seasons with people on the beach.
export const path=w=>w.width<=3
export const onBeach=(x,z)=>!!zones(x,z)?.beach
// What a Finnish pair says: the summer talk, or in winter on the way to the spa.
export const chatLines=season=>season==='winter'?lines.fi.cold:lines.fi.chat

// ---- The beach. Spots every `step` m along the promenade, in rows from `sand[0]` to `sand[1]` m out on its sea side;
// in each a sunbather by the season's share: lying on the back or the front, sitting, or standing with an ice cream.
export const step=6,rows=[18,26,34,42,50,58,66],sand=[10,82]
export const bathing={summer:.32,spring:.03,autumn:.02,winter:0}
const lengths=[0]
for(let i=1;i<promenade.length;i++)lengths.push(lengths[i-1]+Math.hypot(promenade[i][0]-promenade[i-1][0],promenade[i][1]-promenade[i-1][1]))
export const length=lengths.at(-1)
// The point s metres along the promenade, u metres out to sea (to the right going east, +z is south), and the way.
export function shore(s,u=0){
  s=Math.max(0,Math.min(length,s))
  let i=1
  while(i<lengths.length-1&&lengths[i]<s)i++
  const [ax,az]=promenade[i-1],[bx,bz]=promenade[i],l=lengths[i]-lengths[i-1],f=(s-lengths[i-1])/l,dx=(bx-ax)/l,dz=(bz-az)/l
  return {x:ax+(bx-ax)*f-dz*u,z:az+(bz-az)*f+dx*u,dx,dz}
}
export const kinds=['back','back','back','front','sit','stand']
// The sunbathers within r m of x,z in a season: [{key, x, z, a, kind, seed, towel, shade}].
export function sunbathers(season,x,z,r){
  const share=bathing[season]||0,out=[]
  if(!share||toLine(promenade,x,z).d>r+sand[1])return out
  for(let s=0;s<=length;s+=step)rows.forEach((u,k)=>{
    const h=hash('rand:'+s+':'+u)
    if(frac(h)>=share)return
    const q=shore(s+((h>>>8)%5-2)*.8,u+((h>>>12)%7-3)*.7)
    if(Math.hypot(q.x-x,q.z-z)>r)return
    out.push({key:s+':'+u,x:q.x,z:q.z,a:Math.atan2(q.dx,q.dz)+((h>>>16)%2?0:Math.PI)+((h>>>18)%9-4)*.08,kind:kinds[(h>>>20)%kinds.length],
      seed:h%9973,towel:(h>>>24)%6,shade:(h>>>27)%4===0})
  })
  return out
}
export const towels=[0xe8434a,0x2f8fd8,0xf2c230,0x3aa65a,0xf08ab0,0xffffff]
// The ice cream stall on the promenade's sea side, open in summer.
export const kiosk={...shore(330,7),name:names.kiosk}
export const kioskOpen=season=>season==='summer'

// ---- In winter, restaurant owners at the doors of a few restaurants in the old town and by the beach (the map's places),
// by day on the city clock, sighing in bubbles that there are no customers.
export const restaurants=[248626,248110,248093,248140,248719,248065]
export const daytime=minutes=>{const h=((minutes%1440)+1440)%1440/60;return h>=9&&h<18}
export const owners=(season,minutes)=>season==='winter'&&daytime(minutes)?restaurants:[]
// An owner's line at t seconds: a sigh for four seconds in every twelve, now and then left out.
export const span=12
export function moan(id,t){
  const n=Math.floor(t/span),h=hash('ohe:'+id+':'+n)
  return t-n*span<4&&h%4?lines.et.moan[(h>>>4)%lines.et.moan.length]:''
}

// ---- E on a Finn (talk.js): he asks for the karaoke bar or long drink in Finnish, the player answers in Estonian
// and he answers that. ctx.bar: {dist, dir} of the way to the bar, dir a compass point 0..7 (talk.js compass).
export const quests=['karaoke','longero']
export function ask(person,count=0){
  const quest=quests[(person.seed+count)%2],list=lines.fi.ask[quest],vars={bar:bar.name,brand}
  return {quest,say:fill(list[((person.seed>>>3)+count)%list.length],vars),
    choices:lines.et.reply[quest].map((text,i)=>({kind:'fi'+i,text:fill(text,vars)}))}
}
export function answer(s,i,ctx={}){
  const pool=lines.fi.answer[s.quest]?.[i]
  if(!pool||s.done)return s
  const b=ctx.bar,say=fill(pool[(s.person.seed>>>5)%pool.length],{bar:bar.name,brand,dist:b?.dist??'',dir:b?lines.fi.dirs[b.dir]:''})
  return {...s,step:s.step+1,asked:[...s.asked,'fi'+i],say:say.replace(/\s+\?/,'?').replace(/\s{2,}/g,' '),done:true,choices:[],hurry:false,
    sing:i===1&&s.quest==='karaoke',sent:i===0}
}
