// B2011: every mission of the main story, one line each; the definition is the mission's own file (docs/missions.md).
import {mission as proov} from './missions/proov.js'
import {mission as proovkaks} from './missions/proovkaks.js' // B2012
import {mission as oovahetus} from './missions/oovahetus.js' // B2014: act I
import {mission as kakskymmend} from './missions/kakskymmend.js'
import {mission as poollinna} from './missions/poollinna.js'
import {mission as lumememm} from './missions/lumememm.js'
import {mission as viimanereisija} from './missions/viimanereisija.js'
export const missions=Object.fromEntries([oovahetus,kakskymmend,poollinna,lumememm,viimanereisija,proov,proovkaks].map(m=>[m.id,m]))
export const missionOf=id=>typeof id==='string'&&Object.hasOwn(missions,id)?missions[id]:null
// B2014: THE SWITCH of the main story: so many of its missions, in their order, are open to the players. 0: closed, nothing of
// it is seen anywhere; 4: the first four; 5: the whole act I. A DEBUG server shows them all.
export const RELEASED=0
const story=Object.values(missions).filter(m=>!m.debug&&!m.side)
export const closed=m=>!!m.debug||story.includes(m)&&story.indexOf(m)>=RELEASED
// Those a player may see: the ones for trying the engine out only on a DEBUG server.
export const shown=debug=>Object.values(missions).filter(m=>debug||!closed(m))
