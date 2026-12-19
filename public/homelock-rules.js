// B871: the door of a player's home and what the player sees before leaving the game. Pure: the page (homelock.js,
// leave.js, plugins/home) and the server (server/homelock.mjs, server/msg/homelock.mjs) share these rules.
//
// Homes: Korter 62 behind the KORTER door at the office ('korter') and each Maakler Mõnus home (its listing id). Each
// is an instance of its own: before B871 nobody could ever enter another player's home. Now the owner locks and
// unlocks the door from inside; a locked home (the default, so nothing changes for anyone who never touches it) lets
// nobody else in, an unlocked one lets a visitor in through its street door while the owner is at home. A visitor only
// looks: no furniture, wardrobe, kitchen or saving, and there is nothing to take, so a home can never be stolen from.
// Locking puts any visitor out at once, and so does the owner leaving or logging out.
import {validId,byId} from './plugins/maakler/rules.js'
import {spot} from './venues.js'

export const korter='korter'
export const homeRooms=['home','maakler']
export const validHome=id=>id===korter||validId(id)
export const titleOf=id=>id===korter?'Korter 62':byId[id]?.title||''
// The KORTER door at the office (plugins/home manifest.at, in the office frame).
export const korterDoor=spot([-5.3,7])
// How far from a home's door a visitor may stand when asking in: the office door, or within reach of the listing's
// building point (its street door is at most 40 m from it, maakler/rules.js placementError).
export const visitReach={korter:6,estate:48}
export function nearDoor(id,x,z){
  if(id===korter)return Math.hypot(x-korterDoor.x,z-korterDoor.z)<=visitReach.korter
  const l=validId(id)&&byId[id]
  return !!l&&Math.hypot(x-l.x,z-l.z)<=visitReach.estate
}
// A missing row is a locked door.
export const isLocked=(locks,id)=>!(locks&&locks[id]===false)
// The public instance tag of a player inside a home (p.home on the wire): its kind and home, never the owner's identity.
export const tagKind=tag=>typeof tag!=='string'?'':tag.startsWith('k:')?korter:tag.startsWith('e:')?tag.slice(2).split(':')[0]:''

// What the player sees before leaving (the menu's line and the Lahku dialog). o: {homes: [{id, title}] owned, locks:
// {id: false when open}, online, purse: {ready, pending, cash}, gear: {on, pending}, ride: the vehicle driven or '',
// stars: the wanted stars, room}. Returns {safe, lines: [{ok, icon, text}], short: one line for the menu}.
export function protection({homes=[],locks={},online=false,purse=null,gear=null,ride='',stars=0,room='city'}={}){
  const lines=[]
  const add=(ok,icon,text,short)=>lines.push({ok,icon,text,short})
  if(!homes.length)add(true,'🏠','Sul pole kodu · pole midagi lukustada','kodu pole')
  for(const h of homes){
    const locked=isLocked(locks,h.id),title=h.title||titleOf(h.id)
    add(locked,locked?'🔒':'🔓',title+(locked?': uks on lukus · keegi teine sisse ei pääse':': uks on lahti · külalised pääsevad sisse, kui oled kodus (varastada ei saa)'),
      locked?null:title+' lahti')
  }
  const open=homes.filter(h=>!isLocked(locks,h.id)).length
  if(!online)add(false,'💶','Ühendus puudub · raha ja varustus pole praegu serveris','ühendus puudub')
  else{
    const cash=Number.isFinite(purse?.cash)?' (€'+Math.round(purse.cash)+')':''
    if(purse?.ready&&!purse.pending)add(true,'💶','Raha on serveris'+cash,'raha serveris')
    else add(false,'💶','Raha salvestub alles · oota hetk','raha salvestub')
    if(gear?.on&&!gear.pending)add(true,'🎒','Relvad ja varustus on serveris','varustus serveris')
    else if(gear?.on)add(false,'🎒','Varustus salvestub alles · oota hetk','varustus salvestub')
    else add(false,'🎒','Varustus on ainult selles brauseris','varustus brauseris')
  }
  if(ride)add(false,'🚗','Sõidad · lahkudes jääb sõiduk tänavale','sõiduk tänaval')
  else add(true,'🅿️','Sõiduk on pargitud','sõiduk pargitud')
  if(stars>0)add(false,'🚨','Oled tagaotsitav ('+stars+'★) · tähed jäävad 30 min alles','tagaotsitav')
  add(true,'👤','Tegelane kaob maailmast ja jätkab hiljem '+(room==='city'?'samast kohast':'viimasest kohast linnas'),null)
  const safe=lines.every(l=>l.ok)
  const shortLine=(safe?'✅ Kõik on kaitstud':'⚠️ '+lines.filter(l=>!l.ok).map(l=>l.short).filter(Boolean).join(' · '))+
    (homes.length&&!open?' · 🔒 kodu lukus':'')
  return {safe,open,lines,short:shortLine}
}
