// B1385: how smoothly the game runs in the players' browsers. The last few hundred reports are kept in memory
// and served at /pace without names: a random letter group tells one visit from another.
import {randomBytes} from 'node:crypto'
import {clean,kept} from '../../public/pace-rules.js'

const list=[]
export const paces=()=>list
export const pace={
  pace(m,{now,c}){
    if(now<(c.nextPace||0))return
    const report=clean(m.pace)
    if(!report)return
    c.nextPace=now+20000;c.paceTag??=randomBytes(3).toString('hex')
    list.push({at:new Date(now).toISOString().slice(0,19)+'Z',visit:c.paceTag,...report})
    if(list.length>kept)list.shift()
  }
}
