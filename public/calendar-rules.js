// B2025: the game's own calendar (andres #23508; the poll #23511 chose a new season every week). The date is counted from
// one fixed moment of the server's clock, so every page and the server have the same one, over restarts too. A season
// lasts one real week and changes on Saturday at four in the morning in Tallinn; the year is four weeks. Pure.
const day=86400e3
// How long a season lasts: the one number to change for a faster or a slower year.
export const seasonMs=7*day
// The first of March of the first year: the game stood in spring until then (rob #21888) and goes on from it.
export const began=Date.UTC(2026,11,26,2)
export const months=['jaanuar','veebruar','märts','aprill','mai','juuni','juuli','august','september','oktoober','november','detsember']
// The year from its spring: each season's months (1 to 12) and their days. No leap years.
const year=[['spring',[[3,31],[4,30],[5,31]]],['summer',[[6,30],[7,31],[8,31]]],['autumn',[[9,30],[10,31],[11,30]]],['winter',[[12,31],[1,31],[2,28]]]]
// {season, month 1-12, day, next: when the season changes}. The days of a season share its week evenly.
export function dateAt(now){
  const n=Math.floor((now-began)/seasonMs),[season,list]=year[(n%4+4)%4],all=list.reduce((a,[,d])=>a+d,0)
  let d=Math.min(all-1,Math.floor((now-began-n*seasonMs)/seasonMs*all))
  for(const [month,days] of list){if(d<days)return {season,month,day:d+1,next:began+(n+1)*seasonMs};d-=days}
}
export const seasonAt=now=>dateAt(now).season
// 1. märts
export const dateText=({month,day})=>day+'. '+months[month-1]
// The season shown with the climate of server/climate.mjs: one set at a weather station until its time is up, else the date's.
export const shownSeason=(climate,now)=>climate?.chosen&&climate.chosen.until>now?climate.chosen.season:seasonAt(now)
