// The season in Tallinn, by the real date there. Pure, so tests can ask about any day.
export const seasons={winter:'talv',spring:'kevad',summer:'suvi',autumn:'sügis'}
export function season(date=new Date()){
  const month=+new Intl.DateTimeFormat('en',{timeZone:'Europe/Tallinn',month:'numeric'}).format(date)
  return month===12||month<3?'winter':month<6?'spring':month<9?'summer':'autumn'
}
// What the running game shows. The browser sets it once when the page loads, so ice and water
// never change under somebody's feet. Node tests see open water unless they say otherwise.
// B891: localStorage.season (a test override) forces one, as checks of winter streets need.
// B1692: the season the game shows for now whatever the date (rob #21888: spring, enough of winter); null puts it
// back by the date. The Christmas market and gifts go by the date all the same (market-rules.js).
export const chosen='spring'
const forced=typeof document==='undefined'?'summer':localStorage.getItem('season')
export const now={season:seasons[forced]?forced:seasons[chosen]?chosen:season()}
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
