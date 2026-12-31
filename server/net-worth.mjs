// B2227: what a player's things are worth, by kind, in whole euros: what the game would pay back for them now. Every store reckons its own
// (their worth()), by the same rules as its sale; here they are only added up. Nothing is changed or written by asking.
//   cash   the pocket and the chips      bank   the account        terms  deposits, a risk deposit at its stake
//   shares the Börs: shares, coins, the fund, bonds, euros that wait there
//   homes  sold now without the furniture, the furniture by itself, and the till of the homes let out
//   cars   cars, helicopters, boats, a lorry of one's own less what is owed on it
//   firms  what closing each would bring, with its till             other  shared projects, the capital in a bank's deal, the market of goods (goods.mjs)
//   loan   what is owed, taken off
// Not counted, as the game buys none of it back: garages, plots, weapons, clothes, goods in the boot, a gang's till.
import {validUid} from './identity.mjs'
import {byType} from '../public/autod-rules.js'

export const kinds=['cash','bank','terms','shares','homes','cars','firms','other']

// s: the stores {money, bourse, homes, pieces, rents, cars, hauls, firms, projects, deals, goods}; one that is not there counts for nothing.
// wrecked(id, type): whether a car lies as a wreck in the city.
export function netWorth(s,{wrecked}={}){
  return (who,now)=>{
    const m=s.money.lies(who,now);if(!m)return null
    const homes=s.rents?.worth(who,now),firms=s.firms?.worth(who,now)||[]
    const v={cash:m.cash+m.chips,bank:m.bank,terms:m.terms,shares:s.bourse?.worth(who,now)||0,
      homes:(homes?.sum||0)+(s.pieces?.worth(who,now)||0),cars:(s.cars?.worth(who,wrecked)||0)+(s.hauls?.worth(who)||0),
      firms:firms.reduce((n,f)=>n+f.sum,0),other:(s.projects?.worth(who)||0)+(s.deals?.worth(who)||0)+(s.goods?.worth(who,now)||0),loan:m.loan}
    return {v,total:kinds.reduce((n,k)=>n+v[k],0)-v.loan,cheat:m.cheat,homes:homes?.n||0,firms:firms.map(({id,name})=>({id,name}))}
  }
}
// What one has done, for the paper's stories (server/rich-stories.mjs); it stays on the server. s: the stores {money, cars, hauls, catches, streets, missions, fame}.
export const doings=s=>(who,now)=>({
  work:s.money.earnedBy(who).slice(0,6),cars:s.cars.list(who).slice(0,20).map(c=>byType[c.type]?.name).filter(Boolean),crafts:s.cars.crafts(who).length,haul:s.hauls.past(who),
  fish:s.catches.sum(who),streets:s.streets.sum(who),missions:s.missions.sum(who),fame:s.fame.peek(who,now)
})
// A name, a look and when they last came. s: {ids, players, scores}; here(who): that player's connection now, or none.
export const known=(s,here)=>(who,now)=>{
  if(!validUid(who))return null
  const p=here(who),r=s.players.load(who,now)
  return {name:p?.name||r?.name||s.scores.nameOf(who),look:p?.profile?p.look:r?.look,profile:p?.profile||r?.profile,seen:p?now:s.ids.seenAt(who)}
}
