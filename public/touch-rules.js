// B1574: which on-screen buttons a phone shows, per situation. A few big buttons on the right,
// small chips above them only for what the player has or can do right now, the yellow action
// button only when something is near, and everything else in the ☰ menu (menu-rules.js).
// Pure: input.js gathers the state, touch.js draws the result.

// The prompt's key letter as a key code: 'E' is KeyE, '6' is Digit6, 'Space' stays Space,
// 'Shift' is the left Shift (the helicopter and plane read ShiftLeft).
export const keyCode=k=>/^\d$/.test(k)?'Digit'+k:k==='Shift'?'ShiftLeft':k.length===1?'Key'+k:k
// Extra keys a room needs on a phone. Poker, the gym and the sing-along hall bring their own buttons.
export const roomKeys={blocks:['F','E'],horse:['E','F'],skate:['Q','F','E','R'],home:['E'],boutique:['E'],kasiino:[],jaakeegel:['F','Q'],touksiliit:['E','G'],gym:[],rahvamaja:[]}

// B1639: the driving stick only steers: how far the thumb is to the side, past a small dead zone, from -1 to 1.
// Gas and brake (reverse) come only from the Gaas and Pidur buttons, so the two thumbs never fight.
export function steerVector(dx,radius,dead=.12){
  const reach=Math.max(-1,Math.min(1,dx/radius)),a=Math.abs(reach)
  return a>dead?Math.sign(reach)*(a-dead)/(1-dead):0
}
// s: {mode:'foot'|'drive'|'ski'|'seat'|'drone'|'craft'|'boat', room:'' or the room id, fists, armed (may use a weapon),
//   weapon (its short label), grenades, drone (owned), empty (the gun has no rounds), snack, passenger (bus or tram),
//   umbrella ('open' or 'shut' while it rains and one can be held, B1787), skip (a ride can be fast-forwarded), voice (another player is within talking range, B1518), exit (key code or null), prompt ([key,label] or null)}
// A main button: {id,label,big?,hold:'fire'|'aim'} or {id,label,big?,key}; key buttons hold the key while pressed.
// A chip: {id,label,key} or {id,label,step:true} (the weapon: next weapon, fists at the end).
export function layout(s){
  const city=!s.room,main=[],chips=[]
  const fire=label=>({id:'fire',label,big:true,hold:'fire'})
  const jump={id:'jump',label:'Hüppa',key:'Space'}
  if(s.mode==='drone')main.push({id:'fire',label:'Pomm',big:true,hold:'fire'},{id:'up',label:'Üles',key:'Space'},{id:'down',label:'Alla',key:'KeyZ'})
  else if(s.mode==='sub')main.push({id:'up',label:'Üles',big:true,key:'Space'},{id:'down',label:'Alla',big:true,key:'ShiftLeft'}) // B2092
  else if(s.mode==='craft')main.push({id:'up',label:'Üles',big:true,key:'Space'},{id:'down',label:'Alla',key:'ShiftLeft'})
  // B1887: on skis the stick steers, skates and brakes, and in the air it spins and flips.
  else if(s.mode==='ski')main.push({...jump,big:true},{id:'nose',label:'Haare 1',key:'KeyQ'},{id:'tail',label:'Haare 2',key:'KeyF'},...(s.armed&&!s.fists?[{id:'fire',label:'Tulista',small:true,hold:'fire'}]:[]))
  else if(s.mode==='drive'){
    main.push({id:'gas',label:'Gaas',big:true,key:'KeyW'},{id:'brake',label:'Pidur',key:'KeyS'},{id:'handbrake',label:'Käsipidur',small:true,key:'Space'})
    if(s.armed&&!s.fists)main.push({id:'fire',label:'Tulista',small:true,hold:'fire'})
  }
  else if(s.mode==='seat'){if(s.armed&&!s.fists)main.push(fire('Tulista'))}
  else if(s.mode==='foot'){
    if(s.armed)main.push(fire(s.fists?'Löö':'Tulista'),{id:'aim',label:s.fists?'Jalahoop':'Siht',hold:'aim'})
    main.push(jump)
  }
  const keys=s.room?roomKeys[s.room]??['E','F']:[]
  // B1570: viis miinust at Varbola brings its own keys while a game is on.
  if(city&&s.court)for(const k of s.court)if(!keys.includes(k))keys.push(k)
  if(s.voice&&s.mode!=='drone')chips.push({id:'talk',label:'🎙 Räägi',key:'Backquote',title:'Hoia all ja räägi'}) // B1518
  if(city&&s.skip)chips.push({id:'skip',label:'⏩',key:'KeyK',title:'Kiirkeri'})
  // B1650: with bare hands in a car or a seat there is nothing to pick; ☰ → Tegevused draws the gun.
  if(city&&(s.mode==='foot'||['drive','seat','ski'].includes(s.mode)&&!s.fists)&&s.weapon)chips.push({id:'weapon',label:s.weapon,step:true,title:'Järgmine relv'})
  if(city&&s.mode==='foot'&&s.grenades)chips.push({id:'grenade',label:'💣 '+s.grenades,key:'KeyQ',title:'Granaat'})
  if(city&&s.mode==='foot'&&s.drone)chips.push({id:'drone',label:'Droon',key:'Digit6'})
  if(city&&!s.passenger&&!s.fists&&s.mode!=='drone'&&s.empty)chips.push({id:'ammo',label:'Padrunid',key:'KeyR',title:'Osta padruneid'})
  if(s.snack&&!s.passenger&&s.mode!=='ski'&&!keys.includes('F'))chips.push({id:'snack',label:'Amps',key:'KeyF'})
  // B1787: while it rains; held down it opens the choice (umbrella.js).
  if(city&&s.umbrella)chips.push({id:'umbrella',label:s.umbrella==='open'?'☂ Sule vari':'☂ Ava vari',key:'Slash',title:'Vihmavari, hoia all ja vali'})
  // A boat eats the other keys; 8 (and B) still raise the binoculars there.
  if(city&&s.mode==='boat')chips.push({id:'bino',label:'🔭 Kiikar',key:'Digit8'})
  if(city&&s.mode==='sub')chips.push({id:'bino',label:s.deep?'Aken':'Periskoop',key:'KeyB'})
  for(const k of keys)chips.push({id:'room'+k,label:k,key:keyCode(k)})
  // The yellow button already leaves the vehicle when its key is the exit key.
  const exit=s.exit&&!(s.prompt&&keyCode(s.prompt[0])===s.exit)?{key:s.exit,label:s.exit==='KeyE'?'Välju':'Lahku'}:null
  return {main,chips,exit,act:s.prompt||null}
}
// What a layout lets the thumbs press: key codes, 'fire' and 'aim', 'step' for the weapon chip,
// plus what a long press on the fist button holds (guard, Z).
export function reachable(s){
  const {main,chips,exit,act}=layout(s),out=new Set()
  for(const b of [...main,...chips]){out.add(b.hold||b.key||(b.step?'step':''))}
  if(s.mode==='foot'&&s.fists&&s.armed&&!s.room)out.add('KeyZ')
  if(exit)out.add(exit.key)
  if(act)out.add(keyCode(act[0]))
  out.delete('')
  return out
}
// Where every button of the old phone layout went (B844 … B1490).
export const moved=[
  ['Fire / Punch','fire','The big red button on the right: Tulista with a gun, Löö with fists, Pomm on a drone; a small Tulista in a car with a gun.'],
  ['Jump','Space','Hüppa on foot, Üles on a drone or helicopter, Käsipidur in a vehicle.'],
  ['Brake (in a vehicle)','Space','Käsipidur; Gaas (W) and Pidur (S) are new big buttons, the stick still steers and drives.'],
  ['Aim / Kick','aim','Siht with a gun, Jalahoop with fists.'],
  ['⟳ next weapon','step','Tap the weapon chip above the buttons: next weapon, after the last one fists.'],
  ['✊ / 🔫 fists or gun','step','The same weapon chip: fists come after the last weapon, a tap on fists takes the gun.'],
  ['Z (guard with fists)','KeyZ','Keep holding Löö: after a moment it guards until you let go.'],
  ['Z (drone down)','KeyZ','Alla on a drone.'],
  ['J (courier)','menu','☰ → Tegevused → Alusta or Katkesta kulleritöö; a parcel to pick up or deliver shows as the yellow button.'],
  ['Q, 6, R, F, ⏩, room keys','chips','Small chips above the buttons, only while you have or need them.'],
  ['Exit / Leave','exit','Red button under ☰ at the top left; hidden when the yellow button already leaves (E).'],
  ['Map, Style, Help, Phone, Stats, Sound, Viga','menu','☰ menu: Kaart, Riietus, Seaded, Telefon, Statistika, Heli, Viga (+ Muusika and Tegevused). The minimap still opens the map.'],
  ['Yellow action (E …)','act','Right side above the chips, only when something can be done here; the general street list is ☰ → Tegevused.']
]
