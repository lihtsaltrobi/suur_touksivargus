// B2011: every mission of the main story, one line each; the definition is the mission's own file (docs/missions.md).
import {mission as proov} from './missions/proov.js'
import {mission as proovkaks} from './missions/proovkaks.js' // B2012
import {mission as oovahetus} from './missions/oovahetus.js' // B2014: act I
import {mission as kakskymmend} from './missions/kakskymmend.js'
import {mission as poollinna} from './missions/poollinna.js'
import {mission as lumememm} from './missions/lumememm.js'
import {mission as viimanereisija} from './missions/viimanereisija.js'
import {mission as raskekast} from './missions/raskekast.js' // B2109: the story of one's own waste firm
import {mission as kotlet} from './missions/kotlet.js'
import {mission as juubel} from './missions/juubel.js'
import {mission as kviitung} from './missions/kviitung.js'
import {mission as talgud} from './missions/talgud.js'
import {mission as istung1} from './missions/istung1.js' // B2110: that story's road into the family
import {mission as kaovad} from './missions/kaovad.js'
import {mission as pohi} from './missions/pohi.js'
import {mission as istung2} from './missions/istung2.js'
import {mission as kaitse} from './missions/kaitse.js'
import {mission as lepe} from './missions/lepe.js'
import {mission as istung3} from './missions/istung3.js'
import {mission as reetur} from './missions/reetur.js'
import {mission as hange} from './missions/hange.js' // B2111: its honest road, and the last evening of both
import {mission as oovalve} from './missions/oovalve.js'
import {mission as ajaleht} from './missions/ajaleht.js'
import {mission as plaan} from './missions/plaan.js'
import {mission as streik} from './missions/streik.js'
import {mission as torm} from './missions/torm.js'
import {mission as laulupidu} from './missions/laulupidu.js'
import {mission as viimane} from './missions/viimane.js'
import {mission as tuli} from './missions/tuli.js'
import {mission as kaup} from './missions/kaup.js'
import {mission as lambad} from './missions/lambad.js'
import {mission as linad} from './missions/linad.js'
import {mission as ristid} from './missions/ristid.js'
import {mission as saar} from './missions/saar.js'
import {mission as eksam} from './missions/eksam.js' // B2394: „Valetuli“, the story of Hiiumaa
import {waits} from './series-rules.js' // B2394
export const missions=Object.fromEntries([oovahetus,kakskymmend,poollinna,lumememm,viimanereisija,raskekast,kotlet,juubel,kviitung,talgud,istung1,kaovad,pohi,istung2,kaitse,lepe,istung3,reetur,hange,oovalve,ajaleht,plaan,streik,torm,laulupidu,viimane,eksam,tuli,kaup,lambad,linad,ristid,saar,proov,proovkaks].map(m=>[m.id,m]))
export const missionOf=id=>typeof id==='string'&&Object.hasOwn(missions,id)?missions[id]:null
// B2014: THE SWITCH of the main story: so many of its missions, in their order, are open to the players. 0: closed, nothing of
// it is seen anywhere; 4: the first four; 5: the whole act I. A DEBUG server shows them all.
export const RELEASED=5
const story=Object.values(missions).filter(m=>!m.debug&&!m.side)
export const closed=m=>!!m.debug||waits(m)||story.includes(m)&&story.indexOf(m)>=RELEASED
// B2109: a mission with `owner` is one of somebody's own story: whether it is open to this player, or done, waste-story.js says on the page and
// server/waste-story.mjs on the server.
export const own={open:()=>false,done:()=>false}
export const mayBegin=(m,debug)=>!m.owner||debug||own.open(m.id)
// Those a player may see: the ones for trying the engine out only on a DEBUG server.
export const shown=debug=>Object.values(missions).filter(m=>debug||!closed(m)&&(!m.owner||own.open(m.id)||own.done(m.id)))
