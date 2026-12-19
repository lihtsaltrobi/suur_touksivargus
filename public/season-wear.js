// B873: the season's set of clothes kept in the browser next to the everyday look (localStorage appearance, hair.js),
// as seasonWear {winter:{fit,gear,bag,jewel},...}. The join screen, the C panel, the salon and the wardrobe save through
// here, so a change to what is worn goes to the set that is worn.
import {saveProfile} from './hair.js'
import {now} from './season.js'
import {validSets,active,wornIn,keep,drop,all} from './season-wear-rules.js'

const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
export const sets=()=>validSets(read('seasonWear'))
const saveSets=s=>{try{Object.keys(s).length?localStorage.setItem('seasonWear',JSON.stringify(s)):localStorage.removeItem('seasonWear')}catch{}}
// The set the game puts on now.
export const wornKey=()=>active(sets(),now.season)
// The saved everyday look as worn this season (null without one).
export const wearing=profile=>profile?wornIn(profile,sets(),now.season):profile
// Saves a worn look into a set (by default the one worn now) and returns the look to wear now.
export function keepLook(worn,key=wornKey()){
  const k=keep(worn,read('appearance'),sets(),key)
  saveProfile(k.base);saveSets(k.sets)
  return wornIn(k.base,k.sets,now.season)
}
// Takes a season's set away: that season goes back to the everyday clothes.
export function dropSet(key){saveSets(drop(sets(),key));return wornIn(read('appearance'),sets(),now.season)}
export {all}
