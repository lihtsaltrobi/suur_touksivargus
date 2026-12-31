// B1574: which on-screen buttons a phone shows, per situation. A few big buttons on the right,
// small chips above them only for what the player has or can do right now, the yellow action
// button only when something is near, and everything else in the ☰ menu (menu-rules.js).
// Pure: input.js gathers the state, touch.js draws the result.

// The prompt's key letter as a key code: 'E' is KeyE, '6' is Digit6, 'Space' stays Space,
// 'Shift' is the left Shift (the helicopter and plane read ShiftLeft).
export const keyCode=k=>/^\d$/.test(k)?'Digit'+k:k==='Shift'?'ShiftLeft':k.length===1?'Key'+k:k
// Extra keys a room needs on a phone. Poker, the gym and the sing-along hall bring their own buttons.
// B2272: a room that is not here has none of its own: what E does there is on the yellow button.
export const roomKeys={blocks:['F','E'],horse:['E','F'],skate:['Q','F','E','R'],home:['E'],boutique:['E'],kasiino:[],jaakeegel:['F','Q'],touksiliit:['E','G'],gym:[],rahvamaja:[],salong:['F'],
  band:['F'],bar:['G'],hiphop:['F'],laulupidu:['F'],tehvandi:['F']}

// B1639: the driving stick only steers: how far the thumb is to the side, past a small dead zone, from -1 to 1.
// Gas and brake (reverse) come only from the Gaas and Pidur buttons, so the two thumbs never fight.
export function steerVector(dx,radius,dead=.12){
  const reach=Math.max(-1,Math.min(1,dx/radius)),a=Math.abs(reach)
  return a>dead?Math.sign(reach)*(a-dead)/(1-dead):0
}
// B2272: at most this many small ones; the rest of what one has is in ☰ → Tegevused (actions.js), in the order below.
export const CHIPS=3
// s: {mode:'foot'|'drive'|'ski'|'seat'|'drone'|'craft'|'boat', room:'' or the room id, fists, armed (may use a weapon),
//   weapon (its short label), grenades, drone (owned), empty (the gun has no rounds), snack, passenger (bus or tram),
//   wreck (the vehicle is one: there is only the way out of it), fight (a fist fight is on: then there is a kick),
//   post, next, rider (B2212, in a submarine: the place one is at, what R goes on to, whether another steers),
//   tool (B2106: what the button of a plough does, or ''), umbrella ('open' or 'shut' while it rains and one can be held, B1787), skip (a ride can be fast-forwarded), voice (another player is within talking range, B1518), exit (key code or null), prompt ([key,label] or null)}
// A main button: {id,label,big?,hold:'fire'|'aim'} or {id,label,big?,key}; key buttons hold the key while pressed.
// A chip: {id,label,key} or {id,label,step:true} (the weapon: next weapon, fists at the end).
// count (B2289): the button also carries the rounds left; the number is not here, touch.js writes it by itself.
export function layout(s){
  const city=!s.room,main=[],chips=[]
  const fire=label=>({id:'fire',label,big:true,hold:'fire'})
  const jump={id:'jump',label:'Hüppa',key:'Space'}
  if(s.mode==='drone')main.push({id:'fire',label:'Pomm',big:true,hold:'fire',count:true},{id:'up',label:'Üles',key:'Space'},{id:'down',label:'Alla',key:'KeyZ'})
  // B2212: at a place aboard its own button; who only rides along has none until then.
  else if(s.mode==='sub'&&s.post==='grab')main.push({id:'grab',label:'Haarats alla',big:true,key:'Space'})
  else if(s.mode==='sub'&&s.post==='sonar'){if(s.rider)main.push({id:'call',label:'Ütle kaptenile',big:true,key:'Space'})}
  else if(s.mode==='sub'&&s.rider);
  else if(s.mode==='sub')main.push({id:'up',label:'Üles',big:true,key:'Space'},{id:'down',label:'Alla',big:true,key:'ShiftLeft'}) // B2092
  else if(s.mode==='craft')main.push({id:'up',label:'Üles',big:true,key:'Space'},{id:'down',label:'Alla',key:'ShiftLeft'})
  // B1887: on skis the stick steers, skates and brakes, and in the air it spins and flips.
  else if(s.mode==='ski')main.push({...jump,big:true},{id:'nose',label:'Haare 1',key:'KeyQ'},{id:'tail',label:'Haare 2',key:'KeyF'},...(s.armed&&!s.fists?[{id:'fire',label:'Tulista',small:true,hold:'fire'}]:[]))
  else if(s.mode==='drive'){
    // B2272: out of a wreck there is only the way out.
    if(!s.wreck)main.push({id:'gas',label:'Gaas',big:true,key:'KeyW'},{id:'brake',label:'Pidur',key:'KeyS'},{id:'handbrake',label:'Käsi\u00adpidur',small:true,key:'Space'},...(s.tool?[{id:'tool',label:s.tool,small:true,key:'KeyG'}]:s.armed&&!s.fists?[{id:'fire',label:'Tulista',small:true,hold:'fire'}]:[]))
  }
  // B2114: a lorry whose gears are changed by hand (cab.js).
  if(s.mode==='drive'&&s.lorry?.gears&&!s.wreck)main.push({id:'gearup',label:'Käik +',small:true,key:'ShiftLeft'},{id:'geardown',label:'Käik −',small:true,key:'KeyZ'})
  else if(s.mode==='seat'){if(s.armed&&!s.fists)main.push(fire('Tulista'))}
  else if(s.mode==='foot'&&s.fence)main.push(fire('Löö'),{id:'guard',label:'Tõrju',key:'KeyZ'},jump) // B2034: sword and shield
  else if(s.mode==='foot'){
    if(s.armed)main.push(fire(s.fists?'Löö':'Tulista'),...(s.fists&&!s.fight?[]:[{id:'aim',label:s.fists?'Jalahoop':'Siht',hold:'aim'}]))
    main.push(jump)
  }
  // A key that the yellow button presses just now needs no second one.
  const keys=(s.room?roomKeys[s.room]||[]:[]).filter(k=>k!==s.prompt?.[0])
  // B1570: viis miinust at Varbola brings its own keys while a game is on.
  if(city&&s.court)for(const k of s.court)if(!keys.includes(k))keys.push(k)
  for(const k of keys)chips.push({id:'room'+k,label:k,key:keyCode(k)})
  if(s.voice&&s.mode!=='drone')chips.push({id:'talk',label:'Räägi',key:'Backquote',title:'Hoia all ja räägi'}) // B1518
  if(city&&s.song)chips.push({id:'song',label:s.song==='on'?'Lugu ära':'Lugu',key:'KeyY',title:'Lugu autos sisse või välja'}) // B2291
  if(city&&s.mode==='drive'&&s.lorry&&!s.wreck)chips.push({id:'left',label:s.lorry.left?'◀ välja':'◀ Vasak',key:'KeyQ',title:'Vasak suunatuli'},{id:'right',label:s.lorry.right?'Parem ▶ välja':'Parem ▶',key:'KeyT',title:'Parem suunatuli'},{id:'retard',label:'Aeglusti '+(s.lorry.retard||''),key:'KeyB'}) // B2114
  if(city&&s.skip)chips.push({id:'skip',label:'Kiirkeri',key:'KeyK'})
  // A boat eats the other keys; 8 (and B) still raise the binoculars there.
  if(city&&(s.mode==='boat'||s.mode==='foot'&&s.birds))chips.unshift({id:'bino',label:'Kiikar',key:'Digit8'}) // B2100: on foot when there are birds
  if(city&&s.mode==='sub'){
    if(s.next)chips.unshift({id:'post',label:s.next,key:'KeyR'})
    if(s.deep||!s.rider)chips.unshift({id:'bino',label:s.post==='lamp'?'Tagasi':s.deep?'Ninaaken':'Periskoop',key:'KeyB'})
  }
  if(city&&!s.passenger&&!s.fists&&s.mode!=='drone'&&s.empty)chips.push({id:'ammo',label:'Padrunid',key:'KeyR',title:'Osta padruneid'})
  // B1650: with bare hands in a car or a seat there is nothing to pick; ☰ → Tegevused draws the gun.
  if(city&&!s.wreck&&!s.fence&&(s.mode==='foot'||['drive','seat','ski'].includes(s.mode)&&!s.fists)&&s.weapon)chips.push({id:'weapon',label:s.weapon,step:true,title:'Järgmine relv',...!s.fists&&{count:true}})
  if(city&&s.mode==='foot'&&!s.fence&&s.grenades)chips.push({id:'grenade',label:'Granaat '+s.grenades,key:'KeyQ'})
  if(s.snack&&!s.passenger&&s.mode!=='ski'&&!keys.includes('F'))chips.push({id:'snack',label:'Amps',key:'KeyF'})
  // B1787: while it rains; held down it opens the choice (umbrella.js).
  if(city&&s.umbrella)chips.push({id:'umbrella',label:s.umbrella==='open'?'Sule vari':'Ava vari',key:'Slash',title:'Vihmavari, hoia all ja vali'})
  if(city&&s.mode==='foot'&&!s.fence&&s.drone)chips.push({id:'drone',label:'Droon',key:'Digit6'})
  // The yellow button already leaves the vehicle when its key is the exit key.
  const exit=s.exit&&!(s.prompt&&keyCode(s.prompt[0])===s.exit)?{key:s.exit,label:s.exit==='KeyE'?'Välju':'Lahku'}:null
  // A room's keys are its game: all of them are there.
  const most=Math.max(CHIPS,keys.length)
  // B2289: a weapon in the hand is always among them, the lowest: it says what is left in it.
  const gun=chips.findIndex(c=>c.count);if(gun>=0)chips.splice(Math.min(most,chips.length)-1,0,...chips.splice(gun,1))
  return {main,chips:chips.slice(0,most),more:chips.slice(most),exit,act:s.prompt||null}
}
// What a layout lets the thumbs press: key codes, 'fire' and 'aim', 'step' for the weapon chip,
// plus what a long press on the fist button holds (guard, Z).
export function reachable(s){
  const {main,chips,more,exit,act}=layout(s),out=new Set()
  for(const b of [...main,...chips,...more]){out.add(b.hold||b.key||(b.step?'step':''))}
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
  ['Aim / Kick','aim','Siht with a gun, Jalahoop in a fist fight.'],
  ['⟳ next weapon','step','Tap the weapon chip above the buttons: next weapon, after the last one fists.'],
  ['✊ / 🔫 fists or gun','step','The same weapon chip: fists come after the last weapon, a tap on fists takes the gun.'],
  ['Z (guard with fists)','KeyZ','Keep holding Löö: after a moment it guards until you let go.'],
  ['Z (drone down)','KeyZ','Alla on a drone.'],
  ['J (courier)','menu','☰ → Tegevused → Alusta or Katkesta kulleritöö; a parcel to pick up or deliver shows as the yellow button.'],
  ['Q, 6, R, F, ⏩, room keys','chips','Small chips above the buttons, only while you have or need them, at most three; the others in ☰ → Tegevused.'],
  ['Exit / Leave','exit','Red button under ☰ at the top left; hidden when the yellow button already leaves (E).'],
  ['Map, Style, Help, Phone, Stats, Sound, Viga','menu','☰ menu: Kaart, Riietus, Seaded, Telefon, Statistika, Heli, Viga (+ Muusika and Tegevused). The minimap still opens the map.'],
  ['Yellow action (E …)','act','Right side above the chips, only when something can be done here; the general street list is ☰ → Tegevused.']
]
