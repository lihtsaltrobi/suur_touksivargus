// B2011: the lasting perks of the missions (docs/story.md „Tasu“): each once a person, small, four carried at a time. The
// numbers of all of them are here and nowhere else. Pure: the server keeps who has what (server/mission-book.mjs) and both
// sides ask factor(). Not the districts' advantages of a gang (crew-rules.js perks). Rules (Rob #23488):
//   - one changes one thing (`what`), by 15 % at most (tests/mission.test.mjs);
//   - two on the same thing do not add up: the larger counts, also beside the coach's drink (powers.js), which its place
//     in the code has to ask about when it is about the same thing;
//   - none makes money or hits harder;
//   - none counts between players: for QUIET after a player hurt another one, neither of the two has any.
// Built one by one with the missions that give them. A new one is a line here and its factor() where the thing is worked out.
export const most=4,QUIET=60e3,TOP=.15
export const roles={sturdy:'Vastupidav',driver:'Sõitja',sneak:'Hiilija',helper:'Abiline'}
export const perks={
  soup:{name:'Salme supp',role:'sturdy',what:'regen',by:.15,text:'Elu taastub rahulikus kohas kiiremini'}, // health-rules.js regen
  last:{name:'Viimane reisija',role:'helper',what:'help',by:.15,text:'Tõstad kaaslase kiiremini üles'} // server/mission.mjs helpBy
}
// What else a mission may leave one with, once: to look at, never of use.
export const things={
  proov:{name:'Proovimissiooni märk',text:'Selle saab ainult see, kes proovis'},
  latern:{name:'Paruni latern',text:'Põleb ka siis, kui keegi ei vaata. Hoia seda õiget pidi.'} // B2394: the whole of „Valetuli“ (series-rules.js)
}
export const wearable=(id,table=perks)=>typeof id==='string'&&Object.hasOwn(table,id)
// What a page asks to carry: known, owned, none twice, four at most. Null when it may not.
export function choice(list,have,table=perks){
  if(!Array.isArray(list)||list.length>most||new Set(list).size!==list.length)return null
  return list.every(id=>wearable(id,table)&&have.includes(id))?[...list]:null
}
// The factor on `what`: 1 without a perk for it. quiet: until when none counts (ms).
export function factor(worn,what,now=0,quiet=0,table=perks){
  if(now<quiet)return 1
  let by=0
  for(const id of worn||[])if(wearable(id,table)&&table[id].what===what)by=Math.max(by,table[id].by)
  return 1+by
}
