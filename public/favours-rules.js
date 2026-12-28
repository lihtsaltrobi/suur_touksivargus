// B1795 (Andres): small favours for passers-by, for a little money: a lost phone that rings, a car that will not start, a
// kiosk queue to be held. They come from the same residents as the caring tasks (care.js, care-rules.js): the same 100 m
// squares, five minutes at a time, one person in a square at most (shared-people-rules.js), so the streets get no fuller.
// Who asks for what follows from the square's seed, the place, the hour and the weather at the start of its five minutes,
// so every page has the same. The server (server/favours.mjs) judges each step by its own clock and its own copy of the
// player and pays. Pure: the pages, the server and the tests run this. Distances in metres, times in seconds.
import {dice,rolls,seedOf,parse,endOf,kinds as shared} from './shared-people-rules.js'
import {verges,homes} from './care-rules.js'
import {late,finish} from './build-steps.js'
import {cityMinutes,cityEpoch} from './clock.js'
import {seasonal} from './weather-rules.js'
import {steer} from './weather-station-rules.js'
import {strength} from './wind-rules.js'
import {headingOf} from './facing.js'
import {inTallinn} from './chores-rules.js'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const SHARE=.62 // of the residents who need something, how many ask for one of these (the others are care-rules.js')
export const calm={x:0,z:0,r:140} // B1758: the street in front of Toompuiestee 35 stays quiet
export const reach=2.6
// An hour's limits for one identity, the wait between two, and how long one may take before the server forgets it.
export const limits={hour:10,rest:20,longest:15*60}

// ---- The favours. when: at which place, hour (h) and sky it is offered; weight: how likely among those that are.
// n: how many places it needs, far: how far they may lie from the giver; steps: what the server asks before it takes a
// step: at a place (spot: which, home: by the giver, any: at the one that is told) within r metres, and secs since the
// step before; pace: at most so many metres a second on the way there. pay: euros, from what the server itself knows.
const day=(s,a,b)=>s.h>=a&&s.h<b,dry=s=>s.rain<.12
const between=(v,a,b)=>Math.max(a,Math.min(b,v))
export const kinds={
  phone:{who:'Üliõpilane Mirjam',title:'Kadunud telefon',weight:1,when:()=>true,n:[1,1],far:[18,75],
    lines:['Mu telefon on kuskil siinsamas kadunud.','Laenasin sõbra oma ja helistan sellele kogu aeg.','Kuula, kust heliseb, ja too ta mulle. Helina pärast vabandan juba ette.'],
    later:'Pole midagi, ta heliseb veel tükk aega.',thanks:'Ema jõudis juba helistada? Issand. Aitäh sulle!',
    steps:[{spot:0,r:6,secs:4},{home:1,r:7,secs:2}],pay:j=>14+far(j,0)/8},
  push:{who:'Härra Taavet',title:'Lükka auto käima',weight:1,when:()=>true,n:[2,2],far:[8,50],
    lines:['Aku on tühi nagu esmaspäeva hommik.','Lükka mind tagant, ja kui hoog on sees, hüüa „Nüüd!”.','Siis lasen siduri lahti ja ta ärkab. Loodetavasti.'],
    later:'Eks ma istun siin edasi ja kuulan vaikust.',thanks:'Töötab! Nüüd ma ei julge teda enam kunagi seisma jätta.',
    steps:[{spot:0,r:10,secs:6},{spot:1,r:10,secs:6}],pay:()=>24},
  door:{who:'Postiljon Õie',title:'Leia õige uks',weight:1.3,when:s=>s.town&&day(s,8,20),n:[3,6],far:[0,130],
    lines:['Sellel pakil sai silt vihmas märjaks ja majanumber läks laiali.','Saaja saatis numbri asemel mõistatuse. Neid inimesi on.','Lahenda ära ja vii pakk õige ukse taha, eks?'],
    later:'Siis pean vist ise peast arvutama hakkama.',thanks:'Õige uks! Sinust saaks postiljon.',
    steps:[{any:1,r:6,secs:3}],pay:j=>between(28-3*j.wrong,16,28)},
  coffee:{who:'Töödejuhataja Riho',title:'Kohv ehitajale',weight:1.1,when:s=>day(s,7,18),n:[1,1],far:[60,170],
    lines:['Toivo on teisel objektil ja ilma kohvita ta betooni ei sega.','Vii talle see kruus. Joostes loksub ta maha.','Aga ära unele ka jää, külma kohvi pärast on siin ennegi streigitud.'],
    later:'Siis joon ise ära. Kolmas täna.',thanks:'Kuum ja triiki täis! Täna tuleb sirge sein.',
    steps:[{spot:0,r:7,secs:6}],pay:j=>12+Math.round(8*warmth(j)+8*(j.full??100)/100)},
  scooter:{who:'Rendimees Kaspar',title:'Tõuks veest välja',weight:7,when:s=>s.water&&s.season!=='winter',n:[1,1],far:[1,20],
    lines:['Keegi viskas meie renditõuksi vette. Äpp näitab, et ta on siin.','Mul on nöör ja magnet, aga selg on haige.','Viska sisse ja tiri välja, mis külge jääb. Ära nööri katki tõmba!'],
    later:'Olgu, küll ta ise ka ujuma õpib.',thanks:'Sõit kestab neljasajandat päeva! Arve saadan ma kellelegi kindlasti.',
    steps:[{spot:0,r:7,secs:5},{spot:0,r:7,secs:5},{spot:0,r:7,secs:6}],pay:()=>42},
  photo:{who:'Turist Ilze',title:'Pilt turistist',weight:1.1,when:s=>s.city&&day(s,7,24)&&dry(s),n:[0,0],far:[0,0],
    lines:['Tere! Mina tulema Cēsisest. Eesti keel on väga lihtne, ainult sõnad on rasked.','Palun üks pilt: mina ja see tore silt.','Ema muidu ei usu, et ma siin käisin.'],
    later:'Pole häda, ma teen ise. Minu käsi on pikk.',thanks:'Nii ilus! Silt on ka peale jäänud. Paldies, aitäh!',
    steps:[{home:1,r:16,secs:3},{home:1,r:16,secs:3},{home:1,r:16,secs:3}],pay:()=>18},
  gulls:{who:'Pagar Meeli',title:'Kajakad pirukate kallal',weight:1.2,when:s=>s.city&&day(s,7,20)&&dry(s),n:[0,0],far:[0,0],
    lines:['Panin korraks pirukad jahtuma ja nüüd on siin lennujaam.','Tütar toob katte, aga selleks läheb terve igavik ehk nelikümmend sekundit.','Hoia kajakad eemal! Jookse neile peale, suuremat pead käega vehkima.'],
    later:'Siis lähevad täna pirukad lennuga.',thanks:'Kate käes! Näe, kõige tähtsamad pirukad jäid alles.',
    steps:[{home:1,r:22,secs:36}],pay:j=>14+between(j.left??0,0,10)},
  ladder:{who:'Elektrik Uno',title:'Hoia redelit',weight:1,when:s=>s.wind<1.35,n:[0,0],far:[0,0],
    lines:['Pirn on läbi, aga see redel käib nagu paadikaater.','Hoia alt kinni ja suru sinnapoole, kust ta ära vajub.','Ma ei karda kõrgust. Ma kardan maapinda.'],
    later:'Olgu, siis panen homme küünla.',thanks:'Põleb! Ja mina olen ikka veel ühes tükis.',
    steps:[{home:1,r:6,secs:9},{home:1,r:6,secs:9}],pay:()=>21},
  hat:{who:'Härra Albert',title:'Tuulega läinud kübar',weight:3.5,when:s=>s.wind>.7&&day(s,6,24),n:[4,4],far:[5,75],
    lines:['Mu kübar! Tuul viis ta peast otse tervituse ajal.','Ta ootab alati, kuni jõuan kohale, ja lendab siis edasi.','Sina oled kiirem. Või vähemalt kannatlikum.'],
    later:'Las läheb. Tal on noor hing.',thanks:'Hm, see pole küll minu kübar. Aga istub paremini kui minu oma!',
    steps:[{spot:3,r:7,secs:8},{home:1,r:7,secs:2}],pay:j=>17+far(j,3)/12},
  gossip:{who:'Vanaproua Linda',title:'Kott koju, jutt kaasa',weight:1.2,when:s=>s.town&&day(s,8,20)&&s.rain<.5,n:[1,1],far:[40,150],
    lines:['Kas sa viiksid mu koti koduukseni? Seal on neli kilo kartulit ja üks kringel.','Käin aeglaselt, aga räägin kiiresti.','Ja kuula hoolega, pärast ma küsin!'],
    later:'Ah, kartul ootab. Uudised ka.',thanks:'Näe, kuulasidki! Tänapäeval haruldane.',
    steps:[{spot:0,r:9,pace:2.1},{answer:1,r:9,secs:1}],pay:j=>20+far(j,0)/12+(j.right?6:0)},
  queue:{who:'Härra Sulev',title:'Koht järjekorras',weight:1.1,when:s=>s.city&&s.town&&day(s,8,20),n:[0,0],far:[0,0],
    lines:['Hoia palun mu kohta, pean korraks parkimiskella keerama.','Astu ikka teistega kaasa. Vahe jätad, kohe on keegi vahel.','Trügijatele ütle, kus on järjekorra lõpp. Kindlalt, aga viisakalt.'],
    later:'Siis jääb auto trahvi ootama.',thanks:'Tubli! Muide, mida siin müüakse? Nägin järjekorda ja võtsin sappa.',
    steps:[{home:1,r:16,secs:34}],pay:j=>between(23-3*(j.lost??0),11,23)},
  parked:{who:'Majahoidja Aime',title:'Kes siia parkis?',weight:1.1,when:s=>s.town&&day(s,6,24),n:[3,3],far:[9,60],
    lines:['Keegi jättis auto otse värava ette ja prügiauto ei pääse sisse.','Omanik on siinsamas, need kolm vaatavad kõik kahtlaselt mujale.','Piilu autosse ja mõtle välja, kelle oma see on.'],
    later:'Siis hakkan vist käbisid kapotile laduma.',thanks:'Värav vaba! Sul on uurija silm.',
    steps:[{any:1,r:7,secs:3}],pay:j=>between(29-4*j.wrong,17,29)},
}
export const names=Object.keys(kinds)
const far=(j,i)=>gap(j.at,j.spots[i])

// ---- When and where.
// The moment a square's person came: everything about them is chosen by how it was then.
export const bornAt=k=>{const q=parse(k);return endOf(q.kind,q.cx,q.cz,q.n)-shared[q.kind].slot}
// The sky at a moment of the shared cycle, or of the weather somebody chose at a weather station (climate.weather).
export function skyAt(ms,{season='spring',weather=null}={},epoch=cityEpoch){
  const seconds=Math.max(0,ms-epoch)/1000,f=seasonal(seconds,season),on=weather&&ms<weather.until&&ms>=weather.until-12*60e3
  return on?steer(f,weather.kind,1,season,seconds):f
}
// s: what the choice looks at. at: a point of the square; town: enough houses about; water: open water near.
export function scene(k,at,{climate={},town=true,water=false,epoch=cityEpoch}={}){
  const ms=bornAt(k),sky=skyAt(ms,climate,epoch),minutes=cityMinutes(ms,epoch)
  return {h:minutes/60%24,season:climate.season||'spring',rain:sky.rain,cloud:sky.cloud,wind:strength(sky,minutes),city:inTallinn(at.x,at.z),town,water}
}
export const fits=(kind,s)=>Object.hasOwn(kinds,kind)&&!!kinds[kind].when(s)
// The favours in the order this person thinks of them: the first one that has room there is asked for.
export function wishes(seed,s){
  return names.filter(n=>fits(n,s)).map(n=>[dice(seed,60+names.indexOf(n))**(1/kinds[n].weight),n]).sort((a,b)=>b[0]-a[0]).map(q=>q[1])
}
export const wants=seed=>dice(seed,9)<SHARE

// ---- Where everything of a favour stands. o: {ways, ok(x,z), doors, labels, water(x,z), height(x,z), x, z (the middle
// of the square)}. Gives {at, a, spots, …} or null when there is no room for it here.
const line=(ok,a,b,n=5)=>{for(let i=1;i<=n;i++)if(!ok(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
const quiet=q=>Math.hypot(q.x-calm.x,q.z-calm.z)>calm.r
// Somebody on a verge, u along the street and n away from it.
// B1982: all of it in steps (favouring()): to look through one square took 3 to 7 ms of one picture on a console.
function* choose(list,r,ok){
  const s=Math.floor(r()*list.length)
  for(let i=0;i<list.length;i++){if(late())yield;const q=list[(s+i)%list.length];if(ok(q))return q}
  return null
}
function* stand(o,r,more=()=>true){
  const q=yield* choose(verges(o.ways,o.x,o.z,0,42),r,q=>quiet(q)&&o.ok(q.x,q.z)&&more(frame(q)))
  return q&&frame(q)
}
function frame(q){
  const d=Math.hypot(q.x-q.cx,q.z-q.cz)||1,n={x:(q.x-q.cx)/d,z:(q.z-q.cz)/d},u={x:-n.z,z:n.x}
  const at=(s,out)=>({x:q.x+u.x*s+n.x*out,z:q.z+u.z*s+n.z*out})
  return {x:q.x,z:q.z,n,u,at,a:headingOf(-n.x,-n.z)} // a: the heading that looks at the street (0 along -z)
}
const clear=(o,f,list)=>list.every(([s,out])=>{const q=f.at(s,out);return o.ok(q.x,q.z)})
const pack=(f,spots=[],more)=>({at:{x:f.x,z:f.z},a:f.a,n:f.n,u:f.u,spots,...more})
function* spotAway(o,r,f,[a,b],more=()=>true){const q=yield* choose(verges(o.ways,f.x,f.z,a,b),r,q=>quiet(q)&&o.ok(q.x,q.z)&&more(q));return q&&{x:q.x,z:q.z}}
const streetNear=(o,q)=>{let best='',d=60;for(const w of o.ways)if(w.name)for(const [x,z] of w.line){const e=Math.hypot(x-q.x,z-q.z);if(e<d){d=e;best=w.name}}return best}
const plans={
  *phone(o,r){const f=yield* stand(o,r),q=f&&(yield* spotAway(o,r,f,[24,62]));return q&&pack(f,[q])},
  // The car stands half on the verge of a straight piece of street and rolls along it.
  *push(o,r){
    const runs=[]
    for(const w of o.ways)if(w.width>=4&&w.width<=10&&w.line)for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],len=Math.hypot(bx-ax,bz-az)
      if(len<50)continue
      const u={x:(bx-ax)/len,z:(bz-az)/len}
      for(let s=6;s<len-44;s+=4)for(const d of [1,-1])runs.push({w,ax,az,len,u,s,d,off:w.width/2+.35})
    }
    const q=yield* choose(runs.map(R=>{ // d: which way along and so which side: always the right-hand one
      const from=R.d>0?R.s:R.len-R.s,u={x:R.u.x*R.d,z:R.u.z*R.d},n={x:-u.z,z:u.x},x=R.ax+R.u.x*from+n.x*R.off,z=R.az+R.u.z*from+n.z*R.off
      return {w:R.w,x,z,u,n}
    }),r,R=>{
      if(!quiet(R)||Math.abs(R.x-o.x)>40||Math.abs(R.z-o.z)>40)return false
      for(let s=-5;s<=46;s+=3)for(const v of [-.9,.9])if(!o.ok(R.x+R.u.x*s+R.n.x*v,R.z+R.u.z*s+R.n.z*v,R.w))return false
      return o.ok(R.x+R.n.x*1.7,R.z+R.n.z*1.7,R.w)
    })
    if(!q)return null
    const on=s=>({x:q.x+q.u.x*s,z:q.z+q.u.z*s})
    return {at:{x:q.x+q.n.x*1.55+q.u.x*.4,z:q.z+q.n.z*1.55+q.u.z*.4},a:headingOf(-q.n.x,-q.n.z),n:q.n,u:q.u,spots:[on(16),on(34)],car:{x:q.x,z:q.z,a:headingOf(q.u.x,q.u.z)}}
  },
  *door(o,r){
    const f=yield* stand(o,r)
    if(!f)return null
    const list=[]
    for(const d of homes(o.doors,f,8,85)){
      if(!o.ok(d.x+d.nx*.9,d.z+d.nz*.9))continue
      let best=null,e=22
      for(const l of o.labels)if(l.length===6&&l[2]&&l[3]){const m=Math.hypot(l[0]-d.x,l[1]-d.z);if(m<e){e=m;best=l}}
      if(best&&!list.some(q=>q.street===best[2]&&q.no===String(best[3])))list.push({x:d.x,z:d.z,nx:d.nx,nz:d.nz,street:best[2],no:String(best[3])})
    }
    // The right one has a plain number, and the others are in the same street first.
    const good=list.filter(q=>/^\d{1,3}$/.test(q.no)&&+q.no>=2)
    if(!good.length)return null
    const right=good[Math.floor(r()*good.length)],rest=list.filter(q=>q!==right).sort((a,b)=>(a.street!==right.street)-(b.street!==right.street)||gap(a,right)-gap(b,right)).slice(0,4)
    if(rest.length<2)return null
    const i=answerOf(o.seed,rest.length+1),spots=[...rest.slice(0,i),right,...rest.slice(i)]
    return pack(f,spots,{street:right.street,riddle:riddle(+right.no,dice(o.seed,33),dice(o.seed,34))})
  },
  *coffee(o,r){const f=yield* stand(o,r),q=f&&(yield* spotAway(o,r,f,[70,140]));return q&&pack(f,[q])},
  // On the bank: dry under the feet, water four and seven metres on.
  *scooter(o,r){
    for(let i=0;i<70;i++){
      if(late())yield
      const q={x:o.x+(r()-.5)*96,z:o.z+(r()-.5)*96},a0=r()*6.283
      if(!quiet(q)||!o.ok(q.x,q.z)||o.water(q.x,q.z))continue
      for(let k=0;k<12;k++){
        const a=a0+k*Math.PI/6,out={x:-Math.sin(a),z:-Math.cos(a)},p=m=>[q.x+out.x*m,q.z+out.z*m]
        if(!o.water(...p(4))||!o.water(...p(7))||!o.water(...p(9.5))||o.water(...p(.8))||!o.ok(...p(1)))continue
        const u={x:-out.z,z:out.x},at={x:q.x+u.x*2.4-out.x*.6,z:q.z+u.z*2.4-out.z*.6}
        if(o.water(at.x,at.z)||!o.ok(at.x,at.z)||Math.abs(o.height(at.x,at.z)-o.height(q.x,q.z))>.7||!o.ok(q.x-out.x*2,q.z-out.z*2)||o.water(q.x-out.x*2,q.z-out.z*2))continue
        // Metres to the edge of the water, where what he pulls out comes ashore.
        let edge=.8;while(edge<4&&!o.water(...p(edge)))edge+=.2
        return {at,a:headingOf(out.x,out.z),n:{x:-out.x,z:-out.z},u,spots:[q],out,edge}
      }
    }
    return null
  },
  *photo(o,r){const f=yield* stand(o,r,f=>clear(o,f,[[1.1,0],[0,1]])&&[-3,-5,-7,-9].every(n=>{const q=f.at(.5,n);return o.ok(q.x,q.z,true)}));const street=f&&streetNear(o,f);return street?pack(f,[],{street}):null},
  *gulls(o,r){const f=yield* stand(o,r,f=>clear(o,f,[[-1.2,0],[1.2,0],[0,.9],[0,2],[-6,0],[6,0]]));return f&&{...pack(f),at:f.at(0,.85)}}, // the table is between her and the street
  *ladder(o,r){const f=yield* stand(o,r,f=>clear(o,f,[[1,.6],[-1,.6],[0,1.3]]));return f&&pack(f)},
  // Along the street, each time a little further from him.
  *hat(o,r){
    const f=yield* stand(o,r)
    if(!f)return null
    const spots=[];let was=f
    for(let i=0;i<4;i++){
      const q=yield* spotAway(o,r,was,i?[8,17]:[6,12],q=>gap(q,f)>gap(was,f)+3&&line(o.ok,was,q))
      if(!q)return null
      spots.push(was=q)
    }
    return pack(f,spots)
  },
  *gossip(o,r){
    const f=yield* stand(o,r)
    if(!f)return null
    const list=homes(o.doors,f,48,115).filter(q=>o.ok(q.x+q.nx*.9,q.z+q.nz*.9))
    if(!list.length)return null
    // Three doors by the dice, and of them the highest one: her home is always up the hill.
    const three=[0,1,2].map(()=>list[Math.floor(r()*list.length)]).sort((a,b)=>o.height(b.x,b.z)-o.height(a.x,a.z)),d=three[0]
    return pack(f,[{x:d.x,z:d.z,nx:d.nx,nz:d.nz}],{story:Math.floor(dice(o.seed,35)*stories.length)})
  },
  // The kiosk at one end, the queue along the street; he stands at its tail.
  *queue(o,r){
    const f=yield* stand(o,r,f=>clear(o,f,[[1.2,0],[2.4,0],[3.6,0],[4.8,0],[6,0],[6,1.6],[6,2.6],[7.4,1.6],[4.7,1.6],[-1.2,0]]));return f&&pack(f)
  },
  *parked(o,r){
    const f=yield* stand(o,r,f=>clear(o,f,[[2.6,.2],[4.4,.2],[6.4,.2],[4.4,1.5]]))
    if(!f)return null
    const spots=[]
    for(let i=0;i<3;i++){const q=yield* spotAway(o,r,f,[13,48],q=>spots.every(s=>gap(s,q)>8));if(!q)return null;spots.push(q)}
    const c=f.at(4.4,.2)
    return pack(f,spots,{car:{x:c.x,z:c.z,a:headingOf(-f.u.x,-f.u.z)},cast:suspects(o.seed)})
  },
}
export const planOf=(kind,seed,o)=>finish(planning(kind,seed,o))
function* planning(kind,seed,o){
  const q=yield* plans[kind]({...o,seed},rolls(seed,40)),K=kinds[kind]
  if(!q||!quiet(q.at)||q.spots.some(s=>{const d=gap(s,q.at);return d<K.far[0]||d>K.far[1]}))return null
  return {kind,...q}
}
// The whole choice for one square: {k, seed, kind, …} or null when its resident wants something else (care.js).
export const favourAt=(k,o,s)=>finish(favouring(k,o,s))
export function* favouring(k,o,s){
  const seed=seedOf(k)
  if(!wants(seed)||s.h<6&&dice(seed,12)<.5)return null // at night there is less to choose from: every other one wants something of care.js
  for(const kind of wishes(seed,s)){const q=yield* planning(kind,seed,o);if(q)return {k,seed,...q};if(late())yield}
  return null
}

// ---- The words.
export const answerOf=(seed,n)=>Math.floor(dice(seed,31)*n)
// The number of the house without saying it. a, b: dice.
export function riddle(n,a,b){
  const small=2+Math.floor(b*7)
  if(n%2===0&&a<.34)return 'Pool minu majast on '+n/2+'. Terve maja on minu number.'
  if(n>9&&a<.67||n<5)return 'Vanaema on '+(n+60)+', tema kilpkonn '+60+'. Võta kilpkonn vanaemast maha.'
  const k=Math.min(small,n-1)
  return 'Naabril on '+(n-k)+' kana, mul '+k+'. Kokku ongi maja number.'
}
export const wrongDoor=['Siin elab Priit. Priit pole midagi tellinud, aga võtaks küll.','Vale uks! Aga kui seal on kringel, siis õige uks.','Kas pitsa? Ei? Siis head päeva.','Ma arvasin, et ämm tuli. Jumal tänatud, vale uks!']
export const rightDoor='Minu pakk! Ootasin seda jaanipäevast saati.'
export const stories=[
  {told:['Valdur kolmandast trepikojast ostis trompeti. Mängib ainult öösiti.','Naaber Ruth pani rõdule kolm kurgitaime ja nüüd on tal põllumajandus.','Ja postkasti peal elab tuvi, kellele tuleb rohkem kirju kui mulle.'],
    ask:'Noh, kas sa kuulasid ka? Mida Valdur ostis?',right:'Trompeti',wrong:['Trummi','Mootorratta']},
  {told:['Meie maja lift sõidab nüüd ainult üles. Alla peab ise saama.','Esimehe koer sõi koosoleku protokolli ära. Nüüd pole midagi otsustatud.','Keldrist leiti moosipurk aastast üheksakümmend kaks. Maitses hästi.'],
    ask:'Noh, kas sa kuulasid ka? Mida esimehe koer ära sõi?',right:'Protokolli',wrong:['Kringli','Moosi']},
  {told:['Helju käis Hiiumaal kadakaid loendamas. Jäi üks puudu.','Tema mees värvis aia siniseks, sest rohelist oli liiga palju. Looduses.','Nüüd on naabrid solvunud ja sirel kasvab teisele poole.'],
    ask:'Noh, kas sa kuulasid ka? Mis värvi on nüüd aed?',right:'Sinine',wrong:['Roheline','Kollane']},
]
// The three answers in the order they are shown; the right one stands where the server expects it.
export function answersOf(seed,story){
  const s=stories[story],i=answerOf(seed,3),out=[...s.wrong];out.splice(i,0,s.right);return out
}
export const gossipWrong='Oh, sa oled nagu minu Valdur, ei kuula kunagi. Aga kott on kohal, aitäh!'
export const people=[
  {who:'Trompetist Paul',clue:'Tagaistmel on noodid ja pooleli pirukas.',line:'Kiire on, kell üks algab orkestri proov!'},
  {who:'Kalamees Tiit',clue:'Istmel on lauad all ja õng peal, ja lõhnab ahvena järele.',line:'Täna võttis hästi. Kolm ahvenat ja üks kummik.'},
  {who:'Treener Kersti',clue:'Esiistmel on vile ja kakskümmend jalgpallisärki.',line:'Poisid jooksevad juba ringe, mina hingan nende eest.'},
  {who:'Maaler Olev',clue:'Rool on üleni sinist värvi täis.',line:'See lagi ei värvi ennast ise. Sinine veel pealegi.'},
  {who:'Aednik Helve',clue:'Kõrvalistmel istub turvavööga kinnitatud tomatitaim.',line:'Tomat tahab sooja ja häid sõnu. Nagu igaüks.'},
]
// Three of them; the car is the one's at the place the server expects.
export function suspects(seed){
  const left=people.map((_,i)=>i),out=[];for(let i=0;i<3;i++)out.push(left.splice(Math.floor(dice(seed,36+i)*left.length),1)[0]);return out
}
export const notMine=['Minu? Mina käin bussiga, kümnendat aastat!','Mul on ainult jalgratas ja sellelgi pole pedaale.']
export const mineIs='Oi! Ma olin ju ainult kaks minutit. Või kaks tundi.'
export const pushing=['Köh-köh-köh… Oi. Süüde oli väljas. Veel üks kord!','Hüüa „Nüüd!”, kui hoog on sees!']
export const cutters=['Mul on ainult üks küsimus!','Ma seisin siin juba eile.','Ma ainult vaatan, ausõna!']
export const toCutter='Vabandust, järjekorra lõpp on seal.'
export const seller=['Järgmine, palun!','Ei, seda meil pole. Seda ka mitte.','Järgmine! Ja kes köhis?']
export const photos=['Oi! Ma pilgutasin. Veel üks, palun kaugemalt!','Nüüd oli tuvi ees. Või sinu sõrm. Palun hästi lähedalt!']
export const ladderCalls=['Ohoo! Mitte nii viltu!','Tere, ema! Ei, ma ei saa praegu. Ma olen kõrgel ametikohal.']
export const catches=['Kummik. Vasak. Parema leidsin eelmisel aastal.','Valimisplakat! Lubas, et ujub alati pinnal.','Tõuks! Ja sõit kestab ikka veel!']
export const phoneCall=['Ema','Kus sa oled, miks sa vastu ei võta? Kas sa sõid midagi?',['Ma olen ausa leidja, mitte Mirjam','Söön kohe, ema'],['Aus leidja! Siis söö sina ka midagi, hääl on nii näljane.','See pole ju Mirjam! Aga tubli, et sööd.']]
export const coffeeSays={cold:'Jääkohv! Noh, ütleme, et see on moes.',spilled:'Pool kruusi ja märg varrukas. Aitäh ikka, vend.',sugar:'Riho pani jälle suhkrut. Aga hea on.'}
export const wait='Oota, oota! Ma pole enam kaheksakümnene!'
export const asides={
  pace:'Hoogu juurde! Tubli!',again:'Lükka, lükka! Seekord on süüde sees.',boss:'Appi, see on Direktor! Tema jooksmist ei karda, vehi kätega!',
  soon:'Tütar juba tuleb! Veel natuke!',up:'Ohoo, nüüd olen kõrgel. Hoia kindlalt!',sorry:'Ah nii… Ma arvasin, et see ongi lõpp.',
}
export const gone='Aitäh, täna saan juba ise hakkama.' // to whoever did the same favour last
// For the voices (tools/voice-lines.mjs): who says what.
const women=/Mirjam|Õie|Ilze|Meeli|Linda|Aime|Kersti|Helve|saaja|müüja|ema$/
export const voiced=[
  ...names.flatMap(n=>{const k=kinds[n];return [...k.lines,k.later,k.thanks].map(text=>({who:k.who,text}))}),
  ...wrongDoor.map(text=>({who:'Vale uks',text})),{who:'Paki saaja',text:rightDoor},
  ...stories.flatMap(s=>[...s.told,s.ask].map(text=>({who:kinds.gossip.who,text}))),{who:kinds.gossip.who,text:gossipWrong},{who:kinds.gossip.who,text:wait},
  ...people.map(q=>({who:q.who,text:q.line})),...notMine.map(text=>({who:'Kahtlusalune',text})),{who:'Autoomanik',text:mineIs},
  ...pushing.map(text=>({who:kinds.push.who,text})),...cutters.map(text=>({who:'Trügija',text})),...seller.map(text=>({who:'Kioski müüja',text})),
  ...photos.map(text=>({who:kinds.photo.who,text})),...ladderCalls.map(text=>({who:kinds.ladder.who,text})),...catches.map(text=>({who:kinds.scooter.who,text})),
  {who:kinds.push.who,text:asides.pace},{who:kinds.push.who,text:asides.again},{who:kinds.gulls.who,text:asides.boss},{who:kinds.gulls.who,text:asides.soon},
  {who:kinds.ladder.who,text:asides.up},{who:'Trügija',text:asides.sorry},
  {who:'Mirjami ema',text:phoneCall[1]},...phoneCall[3].map(text=>({who:'Mirjami ema',text})),...Object.values(coffeeSays).map(text=>({who:'Ehitaja Toivo',text})),
].map(q=>({...q,voice:women.test(q.who)?'w':'m'}))

// ---- The coffee: degrees after so many seconds, and how much of it still counts as hot (0..1).
export const cup={start:84,hot:62,cold:36,loss:{winter:.85,other:.55},spill:7,jump:12}
export const heat=(s,season)=>Math.max(8,cup.start-s*(season==='winter'?cup.loss.winter:cup.loss.other))
const warmth=j=>between((heat(j.took??0,j.season)-cup.cold)/(cup.hot-cup.cold),0,1)

// ---- The server's judging. A job: {kind, k, seed, at, spots, step, from, last (ms and place of the step before), …}.
const num=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e6
const point=q=>Array.isArray(q)&&q.length===2&&q.every(num)?{x:q[0],z:q[1]}:null
// What a page asks: {o:'begin',k,kind,at,spots}, {o:'step',n,…}, {o:'drop'}; made anew, null for anything else.
export function clean(m){
  if(!m||typeof m!=='object')return null
  if(m.o==='drop')return {o:'drop'}
  if(m.o==='step'){
    if(!Number.isInteger(m.n)||m.n<0||m.n>9)return null
    const out={o:'step',n:m.n}
    for(const f of ['i','full','left','lost'])if(m[f]!==undefined){if(!Number.isInteger(m[f])||m[f]<0||m[f]>100)return null;out[f]=m[f]}
    return out
  }
  if(m.o!=='begin'||parse(m.k)?.kind!=='c'||typeof m.kind!=='string'||!Object.hasOwn(kinds,m.kind)||!Array.isArray(m.spots)||m.spots.length>6)return null
  const at=point(m.at),spots=m.spots.map(point)
  return at&&spots.every(Boolean)?{o:'begin',k:m.k,kind:m.kind,at,spots}:null
}
// Why this favour cannot be begun there and then, or ''. q: the player, s: scene() as the server sees it, free: a test server.
export function refused({k,kind,at,spots},q,s,now,free=false){
  const K=kinds[kind],key=parse(k),cell=shared.c.cell,c={x:(key.cx+.5)*cell-150,z:(key.cz+.5)*cell-150},end=endOf('c',key.cx,key.cz,key.n)
  if(q.room!=='city'||q.dead>0)return 'Siin ei saa'
  if(gap(q,at)>12)return 'Oled liiga kaugel'
  if(Math.abs(at.x-c.x)>cell*.7||Math.abs(at.z-c.z)>cell*.7||!quiet(at))return 'Siin pole kedagi'
  if(!free&&(now<end-shared.c.slot-5e3||now>end+90e3))return 'Siin pole enam kedagi'
  if(!free&&!(wants(seedOf(k))&&fits(kind,{...s,town:true,water:true})))return 'Praegu pole seda vaja'
  if(spots.length<K.n[0]||spots.length>K.n[1]||spots.some(p=>{const d=gap(p,at);return d<K.far[0]-.1||d>K.far[1]+.1}))return 'Nii ei saa'
  return ''
}
export const start=({k,kind,at,spots},now,season)=>({k,kind,seed:seedOf(k),at,spots,season,step:0,wrong:0,from:now,last:now,place:at})
// One step: {error}, {wrong:true} (the job goes on) or {step} and, at the end, {done:true, pay}. Changes the job.
export function judge(j,m,q,now){
  const K=kinds[j.kind],S=K.steps[j.step]
  if(m.n===j.step-1)return {step:j.step} // B2138: taken already, the page has not heard the answer
  if(!S||m.n!==j.step)return {error:'Vales järjekorras'}
  if(q.room!=='city'||q.dead>0||q.ride)return {error:'Tule jalgsi'}
  if(now-j.from>limits.longest*1e3)return {error:'Liiga kaua läks',over:true}
  if(S.any!==undefined&&!j.spots[m.i]||S.answer&&!(m.i<3))return {error:'Nii ei saa'}
  const to=S.any?j.spots[m.i]:S.spot!==undefined?j.spots[S.spot]:S.answer?j.place:j.at
  if(gap(q,to)>S.r+(S.answer?14:4))return {error:'Mine lähemale'}
  // Nobody is faster than this, whatever they ride: the way there, and the least the step itself takes.
  const least=Math.max(S.secs||0,Math.max(0,gap(j.place,to)-S.r)/(S.pace||22))*1e3
  if(now-j.last<least-400)return {error:'Nii kiiresti ei saa'}
  if(S.any&&m.i!==answerOf(j.seed,j.spots.length)){j.wrong++;j.last=now;return {wrong:true}}
  if(S.answer)j.right=m.i===answerOf(j.seed,3)
  if(j.kind==='coffee'){j.took=(now-j.from)/1e3;j.full=Math.min(100,m.full??0)}
  if(j.kind==='gulls')j.left=Math.min(10,m.left??0)
  if(j.kind==='queue')j.lost=m.lost??9
  j.step++;j.last=now;j.place=to
  return j.step<K.steps.length?{step:j.step}:{step:j.step,done:true,pay:payOf(j)}
}
// Between 10 and 60 euros whatever happens.
export const payOf=j=>between(Math.round(kinds[j.kind].pay(j)),10,60)
