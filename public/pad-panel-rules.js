// B2140: what each button of the controller does in each state, in a word or two, for the picture in the Controls window
// (pad-panel.js). Read from the same tables the game plays by, so the picture cannot say another thing than the button does. Pure.
import {B,moved,swapped,movable} from './pad-buttons.js'
import {streetKey} from './pad-street-rules.js'

export const states=[['foot','Jalgsi'],['drive','Autos ja tõuksil'],['seat','Sõitjana'],['boat','Paadis'],['sub','Allveelaevas'],['plane','Lennukis'],['heli','Kopteris ja jetpackiga'],['drone','Drooniga'],['horse','Hobusel'],['ski','Suuskadel'],['window','Akendes ja telefonis'],['map','Kaardil']]
const common={KeyE:'tee, mida vihje pakub',KeyX:'jäta pooleli',Tab:'menüü',KeyO:'telefon, hoides kaart',KeyM:'kaart',Digit0:'rusikad või relv',KeyR:'lae relv',Comma:'vaheta vaadet',ShiftLeft:'jookse'}
const words={
  foot:{Space:'hüppa, roni',KeyF:'haara või pane maha',Quote:'varju katte taha',Semicolon:'lukusta sihtmärk',KeyQ:'granaat',KeyZ:'kaitse'},
  drive:{Space:'käsipidur',KeyE:'välju'},
  horse:{Space:'hüppa',KeyE:'maha',ShiftLeft:'galopp'},
  ski:{Space:'hüppa',KeyX:'suusad jalast',KeyQ:'haare',KeyF:'haare'},
  seat:{Space:'',KeyE:'valikud ja väljumine',KeyK:'keri edasi',KeyT:'sihtpeatus',KeyG:'püsti või istu',KeyC:'vaheta vaadet'},
  boat:{Space:'',KeyE:'astu maale',KeyB:'kiikar',KeyR:'purjed'},
  sub:{Space:'üles, haarats alla, kaja kaptenile',KeyE:'tõuse pinnale, astu maale',KeyB:'periskoop või ninaaken',KeyR:'sonar, haarats, tagasi',ShiftLeft:'alla'},
  plane:{Space:'nina üles',KeyE:'välju',ShiftLeft:'nina alla'},
  heli:{Space:'üles',KeyE:'välju',ShiftLeft:'alla'},
  drone:{Space:'üles',KeyQ:'viska pomm',Digit6:'kutsu tagasi',ShiftLeft:'alla'}
}
// What no key stands behind: the sticks, the triggers, and LB with its wheel.
const more={
  foot:{[B.r2]:'tulista või löö',[B.l2]:'sihi, rusikaga jalahoop',[B.l1]:'järgmine relv, hoides valikuratas'},
  drive:{[B.r2]:'gaas',[B.l2]:'pidur',[B.l1]:'püsikiirus, hoides valikuratas',[B.r1]:'tulista',[B.right]:'järgmine relv'},
  horse:{[B.r2]:'tulista',[B.l1]:'järgmine relv, hoides valikuratas'},
  ski:{[B.r2]:'tasasel edasi',[B.l2]:'pidur'},
  seat:{[B.l1]:'sihtpeatus, hoides valikuratas'},
  boat:{[B.r2]:'gaas',[B.l2]:'tagurpidi',[B.l1]:'hoides valikuratas'},
  sub:{[B.r2]:'üles',[B.l2]:'alla',[B.l1]:'hoides valikuratas'},
  plane:{[B.r2]:'gaas juurde',[B.l2]:'gaas maha',[B.l1]:'hoides valikuratas'},
  heli:{[B.r2]:'üles',[B.l2]:'alla',[B.l1]:'hoides valikuratas'},
  drone:{[B.r2]:'üles',[B.l2]:'alla',[B.l1]:'hoides valikuratas'},
  window:{[B.cross]:'vali',[B.square]:'vali, telefonis vihje',[B.circle]:'tagasi, sulge',[B.up]:'üles',[B.down]:'alla',[B.left]:'vasakule',[B.right]:'paremale',[B.l1]:'eelmine või vähem',[B.r1]:'järgmine või rohkem',[B.options]:'sulge või saada',[B.create]:'telefon kinni'},
  map:{[B.cross]:'vali see, mis ristil',[B.square]:'lisa teele',[B.circle]:'tagasi, sulge',[B.up]:'järgmine koht üleval',[B.down]:'järgmine koht all',[B.left]:'järgmine koht vasakul',[B.right]:'järgmine koht paremal',[B.triangle]:'minu juurde',[B.l1]:'missioonide nimekiri',[B.r1]:'filtrid, otsing ja takso',[B.l2]:'kaugemale',[B.r2]:'lähemale'},
}
const stick={
  foot:['kõnni','vaata ringi'],drive:['rool','vaata ringi'],horse:['suund ja kiirus','vaata ringi'],ski:['kurv','vaata ringi'],seat:['','vaata ringi'],boat:['tüür','vaata ringi'],sub:['gaas ja tüür','vaata ringi'],
  plane:['kallutab ja tõstab nina','vaata ringi'],heli:['edasi ja pööre','vaata ringi'],drone:['edasi ja pööre','vaata ringi'],window:['liigu valikutel, telefoniga kõnni','keri'],map:['liiguta kaarti','liiguta kaarti']
}
// What the action i (its usual place on the pad) does in a state: '' nothing.
export function does(state,i){
  const own=more[state]?.[i];if(own!==undefined)return own
  if(state==='window'||state==='map')return ''
  const code=streetKey(i,state);if(!code)return ''
  return words[state]?.[code]??common[code]
}
// The same for a button of the pad itself, with the player's own order; a stick says what it does pushed, then pressed.
export function at(state,button){
  const press=does(state,moved.indexOf(button)),s=button===B.l3?stick[state][0]:button===B.r3?stick[state][1]:''
  return s?press?s+' · vajutus: '+press:s:press
}
// The order in which button `to` of the pad does what button `from` did, and the other way round; null when one of them stays.
export function traded(from,to){
  const a=moved.indexOf(from),b=moved.indexOf(to)
  return from===to||!movable(from)||!movable(to)||!movable(a)||!movable(b)?null:swapped(moved,a,b)
}
export const sides=[[B.l2,B.l1,B.create,B.l3,B.up,B.left,B.right,B.down],[B.r2,B.r1,B.options,B.triangle,B.square,B.circle,B.cross,B.r3]]
