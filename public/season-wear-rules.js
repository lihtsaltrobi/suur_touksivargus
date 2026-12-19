// B873: a set of clothes for each season, by choice (karl.s #19472): with none the clothes are the same all year;
// the wardrobe saves a set for winter, spring, summer or autumn, and the game puts on the set of its season
// (season.js). Only the worn look is synced, so the server sees nothing new. Pure, for season-wear.js and the tests.
import {clothes,dressed} from './appearance.js'
export const keys=['winter','spring','summer','autumn'],all='all'
export const names={all:'Kõik aastaajad',winter:'Talv',spring:'Kevad',summer:'Suvi',autumn:'Sügis'}
// The clothes of a profile, which is all a season's set keeps.
export const clothesOf=profile=>Object.fromEntries(clothes.filter(k=>profile?.[k]!==undefined).map(k=>[k,Array.isArray(profile[k])?[...profile[k]]:profile[k]]))
// Only the seasons, each a plain object (dressed() drops whatever a slot does not know).
export const validSets=o=>Object.fromEntries(keys.filter(k=>o&&typeof o[k]==='object'&&o[k]&&!Array.isArray(o[k])).map(k=>[k,clothesOf(o[k])]))
// Which set is worn in a season: its own, or the everyday clothes.
export const active=(sets,season)=>sets?.[season]?season:all
// The look worn in a season: the everyday look with that season's clothes, if it has a set.
export const wornIn=(base,sets,season)=>sets?.[season]?dressed(base,sets[season]):base
// Saving a worn look into a set: 'all' keeps it all as the everyday look; a season keeps its clothes for itself and
// the rest (the hair and the like) for the everyday look, whose clothes stay as they were.
export function keep(worn,base,sets,key){
  if(key===all)return {base:worn,sets}
  return {base:{...worn,...clothesOf(base??worn)},sets:{...sets,[key]:clothesOf(worn)}}
}
export function drop(sets,key){const {[key]:_,...rest}=sets||{};return rest}
