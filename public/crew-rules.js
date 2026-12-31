// B1740: players' own gangs. Pure rules shared by the server (server/crew.mjs, server/msg/crew.mjs), the page (crew*.js)
// and the tests. In the code a players' gang is a "crew": the gangs of the map's characters keep the word gang.
// Everything works for a crew of one; more members make it quicker, never necessary.
import {capOf} from './earn-rules.js'
export const R={
  most:12,                 // members
  crews:400,               // crews on the server
  fee:100,                 // euros to make one, from the maker's purse (gone for good)
  makeGap:10*60e3,         // ms between two crews made by one identity
  inviteLife:10*60e3,inviteGap:3e3,again:60e3,refused:10*60e3,pending:5, // invitations: how long, how often, how many wait
  keep:250,                // the starting cash stays in the purse: new accounts bring no money into a till
  tillMost:200000,
  lead:1000,take:200,      // the most euros out of the till in 24 h: the leader, a member the leader lets
  day:24*3600e3,
  idle:30,                 // days without anybody playing after which the hideout goes back (its price to the till)
  asleep:14,               // days after which a district may pass to whoever is next
  gone:180,                // days after which the crew ends
  active:10*60,            // seconds of play that make a day count for the crew (decay and the day's payment)
  hold:30,lose:20,lead2:3, // influence that takes a free district, below which it is lost, by how much a rival must lead
  most1:100,floor:10,      // the most influence in one district; a rival's gains never push a crew below the floor
  decay:5,                 // a played day without anything done in that district
  daily:30,                // euros a held district brings the till on a played day
  say:200,sayGap:500,lines:30, // the crew's chat: as private messages
  locker:{rounds:360,grenades:12} // shared things: rounds of the pistol and grenades
}
// Tallinn's districts by the names the map gives (areas.json.gz), short names and the anchor of their label.
export const districts={
  kesklinn:{full:'Kesklinna linnaosa',name:'Kesklinn',in:'Kesklinnas',at:[1500,500]},
  pohja:{full:'Põhja-Tallinna linnaosa',name:'Põhja-Tallinn',in:'Põhja-Tallinnas',at:[-2400,-1500]},
  lasnamae:{full:'Lasnamäe linnaosa',name:'Lasnamäe',in:'Lasnamäel',at:[6000,900]},
  mustamae:{full:'Mustamäe linnaosa',name:'Mustamäe',in:'Mustamäel',at:[-3500,4200]},
  kristiine:{full:'Kristiine linnaosa',name:'Kristiine',in:'Kristiines',at:[-1700,2200]},
  haabersti:{full:'Haabersti linnaosa',name:'Haabersti',in:'Haaberstis',at:[-7200,2300]},
  nomme:{full:'Nõmme linnaosa',name:'Nõmme',in:'Nõmmel',at:[-2800,7000]},
  pirita:{full:'Pirita linnaosa',name:'Pirita',in:'Pirital',at:[6500,-4200]}
}
const byFull=new Map(Object.entries(districts).map(([k,d])=>[d.full,k]))
export const districtBy=labels=>labels?.[1]==='Tallinn'&&byFull.get(labels[2])||'' // Tartu and Kohtla-Järve have districts of the same names

// What the server itself sees or judges, how much influence it brings in the district where it happened and how many times
// a day it counts for one crew. text: what the app says.
export const deeds={
  spray:{n:3,day:4,text:'Pihusta seinale grafiti'},
  insure:{n:8,day:3,text:'Kindlusta pood (poes K)'},
  parcel:{n:5,day:4,text:'Vii kulleriga pakk kohale'},
  burglary:{n:6,day:3,text:'Too korterist saaki'},
  rob:{n:5,day:2,text:'Röövi teist mängijat'},
  thief:{n:8,day:1,text:'Vii poevaras politseisse'},
  mob:{n:12,day:2,text:'Aita Kopli jõuk laiali lüüa'},
  job:{n:20,day:2,text:'Tee ära jõugu ühine töö'},
  pere:{n:8,day:2,text:'Tee ära perekonna töö'} // B2110: a job of the waste firm's mafia road
}
export const gainOf=(kind,done=0)=>Object.hasOwn(deeds,kind)&&done<deeds[kind].day?deeds[kind].n:0
// A gain in a district: mine grows, the holder (when it is another crew) loses half as much, never below the floor.
export const grow=(n,d)=>Math.min(R.most1,n+d)
export const shrink=(n,d)=>n<=R.floor?n:Math.max(R.floor,n-Math.ceil(d/2))
export const fade=n=>Math.max(0,n-R.decay)
// Who holds a district: rows [{crew,n}], now: the crew that holds it (or 0), asleep(crew): nobody played for long.
export function holder(rows,now=0,asleep=()=>false){
  const best=rows.filter(r=>r.n>=R.hold&&!asleep(r.crew)).sort((a,b)=>b.n-a.n||a.crew-b.crew)[0]
  const mine=rows.find(r=>r.crew===now)
  if(!mine||mine.n<R.lose||asleep(now))return best?.crew||0
  return best&&best.crew!==now&&best.n>=mine.n+R.lead2?best.crew:now
}

// B913: what a held district gives every member of the gang, wherever they are (the police one only in the district itself):
// one small thing each, never anything in a fight with another player. cost: a price of that kind (policy.js), [by, plus]
// and at least 0; the courier's pay and the ambulance are the server's (msg/crew.mjs perk), under the caps they have anyway.
export const perks={
  kesklinn:{k:'drink',text:'kohv ja joogid €1 odavamad',cost:[1,-1]},
  pohja:{k:'police',text:'patrull vaatab seal mujale: pisipattu märgatakse poole lähemalt'},
  lasnamae:{k:'bus',text:'linna buss, troll ja tramm on tasuta',cost:[0,0]},
  mustamae:{k:'repair',text:'auto remont €5, mitte €15',cost:[1,-10]},
  kristiine:{k:'courier',text:'kulleritöö toob 10% rohkem'},
  haabersti:{k:'food',text:'söök poodides viiendiku odavam',cost:[.8,0]},
  nomme:{k:'ambulance',text:'kiirabi €5, mitte €15',cost:[1,-10]},
  pirita:{k:'wash',text:'autopesula on tasuta',cost:[0,0]}
}
const byKind=Object.fromEntries(Object.entries(perks).map(([d,o])=>[o.k,{...o,d}]))
export const perkDistrict=k=>Object.hasOwn(byKind,k)?byKind[k].d:''
// hold: district -> the crew that holds it. Whether the crew has the perk k; at: the district they are in, for the one
// that counts only there.
export const hasPerk=(hold,crew,k)=>!!crew&&!!perkDistrict(k)&&hold?.[perkDistrict(k)]===crew
export const perkCost=(on,k,n)=>on&&n>0&&byKind[k]?.cost?Math.max(0,Math.round(n*byKind[k].cost[0]+byKind[k].cost[1])):n
export const courierPay=(on,n)=>on?Math.max(n,Math.min(capOf('parcel').each,Math.floor(n*1.1))):n
export const blind=.5 // the share of the distance from which the police notice a small thing in Põhja-Tallinn (wanted: police-play.js offend)

// ---- Names, colours, signs.
// Cleaned as a player's name (server/state.mjs playerName): no control characters, one space, 16 letters.
export function crewName(s){
  if(typeof s!=='string')return ''
  const t=[...s.replace(/\p{C}/gu,'').replace(/\s+/g,' ').trim()].slice(0,16).join('').trim()
  return /^[\p{L}\p{N} '.!&-]{3,16}$/u.test(t)&&/\p{L}/u.test(t)?t:''
}
export const nameKey=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
export const colours=['#ff5a4f','#ff9d2e','#ffd93b','#6fdc5c','#35d0ba','#4fa8ff','#a78bff','#ff7ac8']
export const signs={viiner:'Viiner',kilu:'Kilu',kummik:'Kummik',kartul:'Kartul',kruvi:'Kruvi',tass:'Kohvitass',kass:'Kass',kroon:'Kroon'}
export const signKeys=Object.keys(signs)
export const validColour=c=>Number.isInteger(c)&&c>=0&&c<colours.length
export const validSign=s=>typeof s==='string'&&Object.hasOwn(signs,s)

// ---- Hideouts: real houses on the map (a point in the house: places.js puts the door on its wall), free for one crew each.
export const hideoutKind='peidik'
export const hideouts=[
  {id:-1740001,x:-4526.7,z:-3003.2,name:'Kopli laoruum',address:'Kopli',price:1200},
  {id:-1740002,x:5672.9,z:2019.1,name:'Sõjamäe garaaž',address:'Suur-Sõjamäe põik, Lasnamäe',price:1200},
  {id:-1740003,x:-4201,z:3507.2,name:'Kadaka töökoda',address:'Kadaka tee, Mustamäe',price:1200},
  {id:-1740004,x:-2027.1,z:2818,name:'Mänsaku garaaž',address:'Mänsaku, Kristiine',price:1200},
  {id:-1740005,x:1903.4,z:1085.1,name:'Gildi tagatuba',address:'Gildi, Kesklinn',price:2000},
  {id:-1740006,x:-905.4,z:8294.9,name:'Männiku kuur',address:'Männiku tee, Nõmme',price:900},
  {id:-1740007,x:5055.2,z:-3181.3,name:'Pirita paadikuur',address:'Purje, Pirita',price:1500},
  {id:-1740008,x:-5144.3,z:3973.4,name:'Astangu kuur',address:'Astangu, Haabersti',price:900}
].map(o=>({...o,kind:hideoutKind,type:'Peidik',board:'EI OLE SIIN MIDAGI',sign:['#2b2f36','#c9ced6','box'],source:'OpenStreetMap',date:'2026-12-16'}))
export const hideoutBy=id=>hideouts.find(h=>h.id===id)||null
export const roomOf=id=>'place-'+id
export const reach=45 // m from the hideout's point: its door is on the house's wall and the room is behind it
export const atHideout=(q,id)=>{const h=hideoutBy(id);return !!h&&(q.room===roomOf(id)||q.room==='city'&&Math.hypot(q.x-h.x,q.z-h.z)<=reach)}

// ---- The till.
// How much may leave the till now: past: euros this member took in the last 24 h; hidden: the crew has a hideout and the
// member is not at it (then the till is not at hand).
export function mayTake({leader,allowed,till,past}){
  if(!leader&&!allowed)return 0
  return Math.max(0,Math.min(till,(leader?R.lead:R.take)-past))
}
export const mayPut=({cash,owed=0,till=0})=>owed>0?0:Math.max(0,Math.min(cash-R.keep,R.tillMost-till))
export const whole=n=>Number.isSafeInteger(n)&&n>0

// ---- The pile of loot in the hideout: 0–5 heaps by all the influence together.
export const heaps=total=>Math.min(5,Math.floor(total/30))

// ---- What the app proposes next, one line for the state it is in (view of server/crew.mjs).
export function nextStep(v){
  if(!v)return ''
  const held=Object.values(v.infl||{}).filter(d=>d.mine).length
  if(v.job&&!v.job.result)return 'Jõugu töö käib. Suund on kaardil.'
  if(!v.hideout){
    const cheap=Math.min(...hideouts.filter(h=>!v.taken?.includes(h.id)).map(h=>h.price))
    if(!Number.isFinite(cheap))return 'Kõik peidikud on võetud. Kogu mõjuvõimu, kuni mõni vabaneb.'
    return v.till>=cheap?'Kassas on peidiku jagu raha. '+(v.leader?'Vali peidik.':'Juht saab peidiku valida.'):'Koguge kassasse €'+cheap+' ja ostke peidik. Puudu on €'+(cheap-v.till)+'.'
  }
  if(!held)return v.jobWait>0?'Tehke linnas asju, mis tõstavad mõjuvõimu. Linnaosa saab '+R.hold+' punktiga.':'Mine peidikusse ja vali laua juures jõugu töö.'
  if(v.members.length<2)return 'Linnaosa on teie. Kutsu keegi kampa, siis läheb töö kiiremini.'
  return 'Hoidke linnaosa: tehke seal iga päev midagi.'
}

// ---- Words.
export const words={
  none:'Sul ei ole jõuku',far:'Mine peidikusse',leader:'Seda saab ainult juht',short:'Raha ei jätku',keep:'Rahakotti peab jääma €'+R.keep,
  loan:'Enne maksa laen tagasi',till:'Kassas pole nii palju',limit:'Tänane piir on täis',name:'Nimi: 3–16 tähte või numbrit',taken:'Selle nimega jõuk on juba olemas',
  has:'Sa oled juba jõugus',full:'Jõuk on täis',gone:'Kutse on aegunud',invited:'Kutse on juba saadetud',refused:'Ta ei taha praegu liituda',
  other:'Ta on juba jõugus',away:'Mängijat ei leitud',busy:'Oota hetk',many:'Tal on liiga palju kutseid',crews:'Praegu ei saa uut jõuku teha',
  home:'Teil on juba peidik',sold:'See peidik on juba võetud',purse:'Rahakott pole veel valmis',self:'Seda ei saa iseendaga teha',locker:'Kapis pole ruumi või asja',
  allowed:'Juht pole sulle luba andnud',nocrew:'Seda jõuku ei ole enam',same:'Nii juba on',soon:'Nende jõuguga saab midagi muuta kuue tunni pärast' // B2121
}
