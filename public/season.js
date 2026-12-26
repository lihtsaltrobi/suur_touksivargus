import {seasonAt} from './calendar-rules.js'

// The season in Tallinn, by the real date there. Pure, so tests can ask about any day.
export const seasons={winter:'talv',spring:'kevad',summer:'suvi',autumn:'sügis'}
export function season(date=new Date()){
  const month=+new Intl.DateTimeFormat('en',{timeZone:'Europe/Tallinn',month:'numeric'}).format(date)
  return month===12||month<3?'winter':month<6?'spring':month<9?'summer':'autumn'
}
// What the running game shows: the season of the game's own date (B2025, calendar-rules.js), which the server's clock
// and a weather station may change (climate.js). Node tests see open water unless they say otherwise.
// B891: localStorage.season (a test override) forces one, as checks of winter streets need.
// The Christmas market and gifts go by the real date all the same (market-rules.js).
const forced=typeof document==='undefined'?'summer':globalThis.localStorage.getItem('season')
export const now={season:seasons[forced]?forced:seasonAt(Date.now())}
// B1727: the server's shared climate (weather stations, server/climate.mjs) changes it while the game runs. Each of
// onSeason's functions hears the new season after now.season holds it (snow, ice, trees: winter.js, climate.js).
// A test override (localStorage.season) stays put.
const heard=[]
export const onSeason=fn=>{heard.push(fn)}
export function setSeason(s){
  if(!seasons[s]||s===now.season||seasons[forced])return false
  const was=now.season;now.season=s
  for(const fn of heard)try{fn(s,was)}catch(e){console.warn('season',e)}
  return true
}
