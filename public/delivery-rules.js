// B1615: ordering food on the phone (foodapp.js). Pure rules: the made-up dishes the eateries of the map deliver, each
// place's menu and prices by its kind and name, the brands' delivery fees, the courier's times and what a cancelled
// order gives back. Money is whole euros (the purse, B1496). The dishes are food keys "kuller:<n>" (foods.js), eaten
// bite by bite like any other food in the hand (snack.js), so the index of a dish never changes: add new ones last.
import {brands,brandIds} from './delivery-brands.js'
import {isOpen,hoursText} from './daypart-rules.js'

// kind: the kitchen it belongs to; price: € before the place's own round; heal: health over all bites; boost: seconds
// of the faster sprint; look: how food-art.js draws it in the hand.
export const dishes=[
  {kind:'pizza',name:'Pitsa Margherita',price:11,heal:45,look:'pizza'},
  {kind:'pizza',name:'Pepperoni pitsa',price:13,heal:50,look:'pizza'},
  {kind:'pizza',name:'Kilupitsa',price:12,heal:45,look:'pizza'},
  {kind:'pizza',name:'Hawaii pitsa',price:12,heal:45,look:'pizza'},
  {kind:'burger',name:'Juustuburger',price:9,heal:40,look:'burger'},
  {kind:'burger',name:'Topeltburger',price:13,heal:60,look:'double'},
  {kind:'burger',name:'Kanaburger',price:10,heal:42,look:'burger'},
  {kind:'burger',name:'Friikartulid',price:4,heal:15,look:'fries'},
  {kind:'sushi',name:'Lõherullid, 8 tk',price:12,heal:40,look:'sushi'},
  {kind:'sushi',name:'Kalifornia rullid',price:11,heal:38,look:'sushi'},
  {kind:'sushi',name:'Misosupp',price:5,heal:20,look:'bowl'},
  {kind:'kebab',name:'Kebab pitaleivas',price:8,heal:40,look:'sandwich'},
  {kind:'kebab',name:'Kebabikarp friikatega',price:10,heal:50,look:'bowl'},
  {kind:'kebab',name:'Falafelirull',price:8,heal:35,look:'pasty'},
  {kind:'asian',name:'Pad thai',price:12,heal:45,look:'bowl'},
  {kind:'asian',name:'Kana wokis',price:11,heal:42,look:'bowl'},
  {kind:'asian',name:'Ramen',price:12,heal:48,look:'bowl'},
  {kind:'asian',name:'Kevadrullid',price:6,heal:20,look:'pasty'},
  {kind:'home',name:'Seljanka',price:7,heal:32,look:'bowl'},
  {kind:'home',name:'Kotletid kartulipudruga',price:10,heal:50,look:'plate'},
  {kind:'home',name:'Räimeleib',price:6,heal:25,look:'sandwich'},
  {kind:'home',name:'Pelmeenid hapukoorega',price:9,heal:42,look:'bowl'},
  {kind:'cafe',name:'Kaneelisai',price:4,heal:15,look:'roll'},
  {kind:'cafe',name:'Kanavõileib',price:7,heal:28,look:'sandwich'},
  {kind:'cafe',name:'Sõõrik',price:3,heal:10,boost:10,look:'donut'},
  {kind:'cafe',name:'Latte',price:4,boost:35,look:'cup'},
  {kind:'drink',name:'Kali',price:3,boost:20,look:'soda'},
  {kind:'drink',name:'Rabarberilimonaad',price:3,boost:20,look:'soda'},
  {kind:'pub',name:'Küüslauguleivad',price:6,heal:22,look:'fries'},
  {kind:'pub',name:'Kanatiivad',price:9,heal:35,look:'fish'},
]
export const keyOf=i=>'kuller:'+i
// The dish behind a food key, or null.
export function dishOf(key){
  const m=/^kuller:(\d{1,3})$/.exec(String(key))
  return m?dishes[+m[1]]||null:null
}

// ---- The places. An eatery of the map (a tile's places, kind 'toitlustus') with its name and type.
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,0x85ebca6b);return (h^h>>>13)>>>0}
const idOf=place=>place.id??(place.name+'@'+Math.round(place.x)+','+Math.round(place.z))
// Which kitchen a place has, from its name first, then its type.
export function cuisineOf(place){
  const n=(place?.name||'').toLowerCase(),t=(place?.type||'').toLowerCase()
  if(/pizz|pits/.test(n))return 'pizza'
  if(/sushi|jaapan|japan|ramen/.test(n))return 'sushi'
  if(/burger|purks|grill|mcdonald|hesburger|kfc/.test(n))return 'burger'
  if(/kebab|kebap|döner|doner|shawarma|falafel/.test(n))return 'kebab'
  if(/thai|wok|hiina|china|vietnam|pho|india|nepal|noodle|asia/.test(n))return 'asian'
  if(/kohvik|café|cafe|coffee|kohv|pagar|kondiit|bakery|sai/.test(n)||t==='kohvik')return 'cafe'
  if(/pubi|pub\b|baar|bar\b|kõrts/.test(n)||t==='baar ja pubi')return 'pub'
  if(t==='tänavatoit')return hash(idOf(place))%2?'kebab':'burger'
  return 'home'
}
// Whether a place is on a brand's app: most are on both, the rest on one of them, never on none.
export function carries(place,brand){
  const h=hash(idOf(place)),bolt=h%10<7,wolt=(h>>>4)%10<7
  if(!bolt&&!wolt)return brand===(h>>>8&1?'bolt':'wolt')
  return brand==='bolt'?bolt:brand==='wolt'?wolt:false
}
// The menu of a place: its kitchen's dishes and a drink, each at the place's own price (a euro or two either way).
// [{i, name, price, heal, boost, look}]
export function menuOf(place){
  const kind=cuisineOf(place),h=hash(idOf(place)),out=[]
  dishes.forEach((d,i)=>{
    if(d.kind===kind||d.kind==='drink'&&(i+h)%2===0)out.push({i,name:d.name,price:Math.max(2,d.price+((h>>>(i%20))%3)-1),heal:d.heal||0,boost:d.boost||0,look:d.look})
  })
  return out
}
// How long the kitchen takes, in seconds of play: 20–45.
export const prepOf=place=>20+hash(idOf(place)+'#prep')%26

// ---- Delivery. Metres a second: a courier seen on the streets, and one still far off (out of every tile) on its way.
export const speed={near:5.2,far:8.5}
// How much longer the way along the streets is than the straight line.
export const detour=1.3
// Fees in whole euros: a base and a euro for each step of the straight distance, at most `most`.
export const fees={bolt:{base:2,step:700,most:6},wolt:{base:3,step:1000,most:6}}
export function feeFor(brand,metres){
  const f=fees[brand]
  return f?Math.min(f.most,f.base+Math.floor(Math.max(0,metres)/f.step)):0
}
// The places the apps list: eateries within `reach` m, nearest first, at most `count`, those of the brand only.
export const reach=1500,count=14
export function eateries(places,x,z,brand,{minutes=720,day=3}={}){
  const seen=new Set(),out=[]
  for(const q of places){
    if(q?.kind!=='toitlustus'||!Number.isFinite(q.x)||!Number.isFinite(q.z)||!q.name)continue
    const id=idOf(q),d=Math.hypot(q.x-x,q.z-z)
    if(d>reach||seen.has(id)||!carries(q,brand))continue
    seen.add(id)
    out.push({id,name:q.name,type:q.type||'',x:q.x,z:q.z,d,open:isOpen(q,minutes,day),hours:hoursText(q,day),cuisine:cuisineOf(q),fee:feeFor(brand,d),
      eta:Math.round((prepOf(q)+d*detour/speed.far)/60)+1})
  }
  return out.sort((a,b)=>b.open-a.open||a.d-b.d).slice(0,count)
}
// An order of one dish ({i, price} from menuOf) from a place ({id, name, x, z}) to a player at x, z, placed at `now`
// (ms of the shared clock). null when something does not add up, so a forged pick cannot set its own price.
export function order(brand,place,dish,x,z,now){
  if(!brands[brand]||!place||!dish)return null
  const menu=menuOf(place),item=menu.find(m=>m.i===dish.i)
  if(!item||item.price!==dish.price)return null
  const d=Math.hypot(place.x-x,place.z-z),fee=feeFor(brand,d)
  return {brand,place:{id:idOf(place),name:place.name,x:place.x,z:place.z},dish:item.i,name:item.name,price:item.price,fee,total:item.price+fee,
    at:now,ready:now+prepOf(place)*1000,phase:'prep'}
}
// Seconds until the courier is at the door: what the kitchen still needs, then the way at its speed.
export function etaOf(o,now,metres,near=false){
  const prep=Math.max(0,(o.ready-now)/1000)
  return Math.round(prep+Math.max(0,metres)*(near?1.15:detour)/(near?speed.near:speed.far))
}
export const etaText=s=>s<45?'kohe kohal':s<90?'~1 min':'~'+Math.round(s/60)+' min'
// What a cancelled order gives back: everything while the kitchen has not started the ride, half the dish once the
// courier is on the way (the fee is spent), and all of it when the courier gave up waiting for someone it could not
// reach. Never more than was paid.
export function refundOf(o,why='cancel'){
  if(!o)return 0
  if(why==='timeout'||o.phase==='prep')return o.total
  return Math.min(o.total,Math.floor(o.price/2))
}
// ---- Handing over. The courier waits while the player is somewhere it cannot ride to; that long at most.
export const waitMost=180
export const handover={reach:2.4,still:1.6}
export const brandList=()=>brandIds.map(id=>brands[id])
