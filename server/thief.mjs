// B1521: the shared shoplifter at the Pelgulinn corner shop (public/thief-rules.js). One thief for everyone:
// the server owns his phase, who caught him and when the next one comes, and pays the reward itself, once.
//   stealing → caught (by one player's identity, near him) → handed over at a police station → gone
//   gone → stealing again after 10–15 min; caught but never handed over (or the catcher left) → stealing again.
// Nothing is stored: a server restart puts a thief back at the shop.
import {nearShop,stationNear,respawn,escapeAfter,reward} from '../public/thief-rules.js'

export function thiefRun({stations=[],rand=Math.random,now=Date.now()}={}){
  let s={phase:'stealing',round:1,since:now,uid:'',with:0,name:'',back:0}
  const fresh=(t,escaped=false)=>{s={phase:'stealing',round:s.round+1,since:t,uid:'',with:0,name:'',back:0,escaped}}
  return {
    get state(){return {...s}},
    // What every client gets: the phase, which connection leads him and when the next one comes.
    view:()=>({phase:s.phase,round:s.round,since:s.since,with:s.with,name:s.name,back:s.back,escaped:s.escaped||undefined}),
    // p: the server's copy of the player ({id,uid,name,room,x,z}). Returns an error text or null.
    catch(p,t){
      if(s.phase==='caught')return s.uid===p.uid?'Ta on juba sinu käes':'Keegi teine juba talutab teda'
      if(s.phase!=='stealing')return 'Varast pole praegu poe juures'
      if(!p.uid)return 'Oota, ühendus alles käib'
      if(p.room!=='city'||!nearShop(p.x,p.z))return 'Varas on liiga kaugel'
      s={...s,phase:'caught',since:t,uid:p.uid,with:p.id,name:p.name||''}
      return null
    },
    // The hand-over: only the catcher's identity, only at a police station, and only once per thief.
    // Returns {reward,station,round} or an error text; the caller pays the reward.
    handover(p,t){
      if(s.phase!=='caught')return 'Sul pole kedagi üle anda'
      if(s.uid!==p.uid)return 'Ta pole sinu kinni võetud'
      const at=p.room==='city'&&stationNear(stations,p.x,p.z)
      if(!at)return 'Vii ta politseijaoskonna ukse ette'
      const round=s.round
      s={...s,phase:'gone',since:t,back:t+respawn(rand())}
      return {reward,station:at.name,round}
    },
    // Once in a while: the next thief comes, a forgotten one gets away. present(id): that connection is still on.
    // Returns true when the view changed.
    tick(t,present=()=>true){
      if(s.phase==='gone'&&t>=s.back){fresh(t);return true}
      if(s.phase==='caught'&&(t-s.since>=escapeAfter||!present(s.with))){fresh(t,true);return true}
      return false
    },
    // A test server may bring the next one at once.
    back(t){if(s.phase!=='stealing'){fresh(t);return true}return false}
  }
}
