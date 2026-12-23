// B1784 (Kristiina): two students in love on Tartu's Kaarsild, the only such pair there is: they stand by the railing at the
// middle of the bridge from morning until late evening, talk a little, hug and now and then kiss. When and where they
// are, who speaks and when they kiss comes from the shared clock alone, so every page has the same. Pure: kaarsild-pair.js
// draws them, tests/kaarsild-pair.test.mjs checks them. s, v: metres along and across the bridge (kaarsild-rules.js).
import {world,middle} from './kaarsild-rules.js'

// Between two hangers next to the crown, their sides to the railing. gap: from the one to the other.
export const place={s:28.55,v:3.24,gap:.46}
export const spot=world(place.s,place.v)
export const keys=['l:0,0:0','l:0,0:1'] // for shared-people.js
const boots=2
export const people=[
  {name:'Joosep',profile:{model:0,skin:2,hair:0,hairColor:0,gear:0,bag:3,jewel:0,fit:[6,8,1,3,boots,10]},
    shy:['Tere! Ee… ilus sild, eks?','Me tegelikult kordame eksamiks.','Tervist! Me… lihtsalt vaatame jõge.']},
  {name:'Hanna',profile:{model:1,skin:0,hair:1,hairColor:2,gear:0,bag:3,jewel:0,fit:[9,6,0,1,boots,10]},
    shy:['Oi, tere! Me ei märganudki sind.','Tere! Meil on… õppimise vaheaeg.','Hihii, tere! Kas me oleme jalus?']},
]

// ---- The day, in minutes of the city's clock: they come along the walkway from the town hall's end and leave the same way.
export const hours={from:8*60,to:22*60+30}
const pace=1.2,perSecond=1440/2700 // m a second; city minutes in one
export const walkFor=place.s/pace*perSecond // minutes on the way
const smooth=(x,a=0,b=1)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export const here=m=>m>=hours.from&&m<hours.to+walkFor
// Where the n-th of them is, or null: {s, v, turn: 0 looks towards Ülejõe, π back, walking}. In step side by side on the way.
export function at(n,m){
  if(!here(m))return null
  const side=n?1:-1,come=(m-hours.from)/walkFor,go=(m-hours.to)/walkFor
  if(come>=1&&go<=0)return {s:place.s+side*place.gap/2,v:place.v,turn:n?Math.PI:0,walking:false}
  const back=go>0,left=place.s*(back?go:1-come),k=smooth(left,0,3) // metres from their place; 0 at it, 1 on the way
  const turn=back?n?Math.PI:Math.PI*smooth(left,0,.8):n?Math.PI*(1-smooth(left,0,.8)):0
  return {s:Math.max(0,place.s-left+side*place.gap/2*(1-k)),v:place.v+(middle+side*.32-place.v)*k,turn,walking:true}
}

// ---- What they do, by the shared clock in seconds: a word and its answer, a hug, now and then a short kiss.
export const round=54
export const talks=[
  [[0,'Homme on statistika eksam ja mina loen siin pilvi.'],[1,'Loe edasi, pärast arvutame keskmise.']],
  [[1,'Magistritöö tähtaeg on reedel. Mitu lehte sul on?'],[0,'Tiitelleht on valmis. Väga ilus tuli.']],
  [[0,'Keegi on ühikas jälle mu pelmeenid ära söönud.'],[1,'See olin mina. Armastus nõuab ohvreid.']],
  [[1,'Kas sina julgeksid üle kaare minna?'],[0,'Julgeksin, aga siis peaksin su lahti laskma.']],
]
export const kissAt=30,kissFor=2.4
export function act(t){
  const n=Math.floor(t/round),u=t-n*round,talk=talks[(n%talks.length+talks.length)%talks.length]
  const said=u<5?talk[0]:u>=6&&u<11?talk[1]:null
  const span=(a,b)=>smooth(u,a,a+.8)*(1-smooth(u,b-.8,b))
  return {said:said&&{who:said[0],text:said[1]},kiss:span(kissAt,kissAt+kissFor),hug:Math.max(span(14,26),span(40,52)),river:span(34,39)}
}
// Somebody walks over the arch above them: both look up, and one says something.
export const above=['Vaata, keegi läheb üle kaare!','Hoia tasakaalu! Eksamil kulub see ka ära.','No nüüd on ta päris tartlane.','Mina hoiaks sellist kõrgust ainult hinnetes.']
export function remark(t){const n=Math.floor(t/7);return t-n*7<4.5?{who:n&1,text:above[(n>>1)%above.length]}:null}
export const worry='Oih! Kas said viga?' // to the other one, who lies on the ground
export const wet=m=>m.rain>.06||m.snowfall>.3 // the weather (weather-npc-rules.js) for the umbrella they share
