// B2011: every mission of the main story, one line each; the definition is the mission's own file (docs/missions.md).
import {mission as proov} from './missions/proov.js'
export const missions=Object.fromEntries([proov].map(m=>[m.id,m]))
export const missionOf=id=>typeof id==='string'&&Object.hasOwn(missions,id)?missions[id]:null
// Those a player may see: the ones for trying the engine out only on a DEBUG server.
export const shown=debug=>Object.values(missions).filter(m=>debug||!m.debug)
