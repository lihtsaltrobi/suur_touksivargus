// B1615: the food delivery brands in one place, so that they can be renamed later. No logos: the names as text and
// the colours, on the couriers' cube backpacks (couriers.js) and on the phone's apps (foodapp.js).
// id: the key in orders and on the phone; name: the company, food: the app's name; color: the brand's own colour,
// dark: its text and the bag's straps; icon: the phone tile's emoji.
export const brands={
  bolt:{id:'bolt',name:'Bolt',food:'Bolt Food',color:'#34d186',dark:'#0b4f33',icon:'🍔'},
  wolt:{id:'wolt',name:'Wolt',food:'Wolt',color:'#009de0',dark:'#003a57',icon:'🍕'}
}
export const brandIds=Object.keys(brands)
export const brandOf=id=>brands[id]||null
// '#34d186' as the number three.js takes.
export const hex=c=>parseInt(String(c).slice(1),16)
