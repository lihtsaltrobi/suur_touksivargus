// B1598: Valge daam in the Haapsalu castle yard (public/daam-rules.js). Where she is comes from the shared clock;
// the server keeps only what a catch changes: since when and until when she is gone, who caught her, and which
// identities have had their €50 this city day. Nothing is stored: a server restart brings her back at once.
import {present,caught,respawn,dayOf,pay,spits} from '../public/daam-rules.js'

export function daamRun({rand=Math.random,epoch}={}){
  let s={round:0,gone:0,by:'',line:0}
  const paid=new Map() // identity -> the city day of its last catch
  return {
    view:now=>({round:s.round,gone:s.gone>now?s.gone:0,by:s.by,line:s.line}),
    // p: the server's copy of the player ({uid,name,room,x,z}). Returns {pay,line} or an error text; the caller
    // pays. force (a test server only): skips where she is, not the once-a-day rule.
    catch(p,now,force=false){
      if(!p.uid)return 'Oota, ühendus alles käib'
      if(now<s.gone)return 'Daami pole praegu siin'
      if(!force){
        if(p.room!=='city'||!Number.isFinite(p.x)||!Number.isFinite(p.z))return 'Daam on liiga kaugel'
        if(!present(now,epoch))return 'Daami pole praegu siin'
        if(!caught(p.x,p.z,now))return 'Daam on liiga kaugel'
      }
      const day=dayOf(now,epoch)
      if(paid.get(p.uid)===day)return 'already'
      paid.set(p.uid,day)
      s={round:s.round+1,gone:now+respawn(rand()),by:p.name||'',line:(s.round+1)%spits.length}
      return {pay,line:s.line}
    },
    // Identities whose catch was before today are forgotten.
    prune(now){const d=dayOf(now,epoch);for(const [k,v] of paid)if(v!==d)paid.delete(k)}
  }
}
