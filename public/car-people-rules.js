// B2426: who sits in a vehicle of the traffic. One rule from the vehicle's id, so whoever is seen behind the glass (car-shine.js) is the one
// who is pulled out of the door (carjack.js), who stands by the car after a crash (accident.js) and whom the police meet there: the same
// skin, hair and clothes for everybody and every time. Pure; the ferries' cars and the tests read it too.
//
// A person is one whole number below 256: coat 0-7 + 8 x hair 0-3 + 32 x skin 0-3 + 128 for a woman with long hair. That is all the glass
// shows; build, trousers and shoes come from the same number. Those beside the driver have numbers made out of the driver's.
// What goes to the glass is one whole number below 4096: the driver's number + 256 x the seats taken (SEATS).
import {capacity} from './seats.js'

// The coats (0xrrggbb): the first is the dark blue of the police and the municipal police. VEST: the one that looks like the police's yellow vest over it.
export const coats=[0x31375a,0x3f6b4a,0xb5403c,0x8a8d96,0xd8c3a0,0xd8d23e,0x2b2433,0x5f93c4]
// Hair: the colour and its index in appearance.js dyes. Skin: as person-art.js has it, by the profile's skin.
export const VEST=5
export const hairs=[0x4b3130,0x241d2c,0xffd479,0xe6e1f4],dye=[0,1,4,6]
export const skins=[0xffad73,0x9c5e40,0xffc28d,0xc58254]
export const numberOf=({coat=0,hair=0,skin=0,woman=0})=>coat+8*hair+32*skin+128*woman
export const partsOf=n=>({coat:n&7,hair:n>>3&3,skin:n>>5&3,woman:n>>7&1})
// The seats, as bits: the driver, beside them, behind on the left and on the right. TIMES: how a passenger's number is made of the driver's.
export const SEATS={driver:1,front:2,left:4,right:8},PLACES=Object.keys(SEATS),TIMES=[[1,0],[5,77],[13,151],[29,211]]
export const beside=(n,seat)=>{const [k,add]=TIMES[PLACES.indexOf(seat)];return (n*k+add)%256}
export const codeOf=(n,seats)=>n+256*seats
// Nobody knows who drives it: a dark coat, as all of them wore before.
export const SOMEBODY=codeOf(numberOf({hair:1,skin:3}),SEATS.driver)

// A vehicle's id without what its stay with the players put before it.
export const bare=id=>String(id).replace(/^traffic:/,'')
// Even draws of 0-1 from a text, the same everywhere.
export function draws(text){
  let h=0x811c9dc5;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),0x01000193)
  return ()=>{h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);h^=h>>>15;return (h>>>0)/4294967296}
}
// Where people sit: {x, z} of the seat in the vehicle's frame is in seats.js; row: the front or the back door.
const rear=type=>capacity(type)>=3&&type!=='Van'&&type!=='BinLorry'&&type!=='Bus'&&type!=='Troll'
// Who sits in the vehicle car {id, type, taxi, police, mupo}: [{seat, n, role}], the driver first. role: 'driver', 'cabbie', 'trucker',
// 'officer', 'mupo', 'fare' (who pays the taxi) or 'rider'.
const heavy=new Set(['Van','Truck','Rig','Timber','BinLorry','Dozer','Tractor','Bus','Troll'])
export function peopleOf(car){
  const draw=draws('inimesed '+bare(car.id)),{type}=car,police=!!car.police,mupo=!!car.mupo
  let n=Math.floor(draw()*256)
  if(police||mupo)n&=~7 // in the dark blue
  const role=police?'officer':mupo?'mupo':car.taxi?'cabbie':heavy.has(type)?'trucker':'driver',out=[{seat:'driver',n,role}]
  const a=draw(),b=draw(),c=draw(),add=(seat,role)=>out.push({seat,n:beside(n,seat),role})
  if(police||mupo||!capacity(type))return out
  if(car.taxi){
    // Who pays sits behind, on the kerb's side; now and then there are two.
    if(a<.7)add('right','fare')
    if(a<.18)add('left','fare')
    return out
  }
  if(a<(heavy.has(type)?.16:.3))add('front','rider')
  if(rear(type)){if(b<.13)add('left','rider');if(c<.13)add('right','rider')}
  return out
}
export const seatsOf=people=>people.reduce((n,q)=>n+SEATS[q.seat],0)
// The number for the glass, of all or of those who are still inside.
export const glassOf=(car,inside=peopleOf(car))=>codeOf(peopleOf(car)[0].n+(car.police?VEST:0),seatsOf(inside))

// The figure of a person: look and profile as figure() of person-art.js takes them.
// duty: in the trousers and shoes of an officer.
export function personOf(n,duty=false){
  const {coat,hair,skin,woman}=partsOf(n),draw=draws('keha '+n),pick=list=>list[Math.floor(draw()*list.length)]
  const top=woman?pick([0,5,7,9]):pick([0,0,5,6,7]),bottom=woman&&top!==9?pick([0,1,3]):pick([0,1]),shoes=pick([0,1])
  return {look:n&3,profile:{model:woman,hair:woman?pick([1,4]):0,hairColor:dye[hair],skin,gear:0,coat:coats[coat],fit:duty?[0,0,0,2,0,2]:[top,0,bottom,pick([1,2,3,5,10]),shoes,pick([2,4,10])],bag:3,jewel:woman,
    ...bodyOf(woman,draw)}}
}
function bodyOf(woman,draw){
  const tall=(woman?3:5)+Math.floor(draw()*3)-1,mass=(woman?4:7)+Math.floor(draw()*6)-2
  return {...tall!==(woman?3:5)&&{tall},...mass!==(woman?4:7)&&{mass}}
}
// The number that looks most like a player, for the glass of the car they drive. coat, hair and skin: their colours.
const apart=(a,b)=>((a>>16&255)-(b>>16&255))**2+((a>>8&255)-(b>>8&255))**2+((a&255)-(b&255))**2
const nearest=(list,c)=>list.reduce((m,v,i)=>apart(v,c)<apart(list[m],c)?i:m,0)
export const likest=({coat,hair,skin,woman})=>numberOf({coat:nearest(coats,coat),hair:nearest(hairs,hair),skin:nearest(skins,skin),woman:woman?1:0})

// How a person takes it when somebody pulls them out: 'scared', 'angry', 'pleading', or 'holds' (the door shut, then the wheel) and
// 'fights'. About one driver in six does not give in; of cabbies and lorry drivers one in three; an officer always. A passenger never
// fights. armed is for who carries something in the cab, which is rare.
export function temper(id,who){
  if(who.role==='officer'||who.role==='mupo')return 'fights'
  const draw=draws('meel '+bare(id)+who.seat),u=draw(),v=draw(),tough=who.role==='cabbie'||who.role==='trucker'
  if(who.seat==='driver'&&u<(tough?1/3:1/6))return v<.5?'holds':'fights'
  return v<.44?'scared':v<.78?'angry':'pleading'
}
