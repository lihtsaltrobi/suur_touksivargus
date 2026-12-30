// B2291: a tyre change of one's own car in Jasper's bay (public/tyre-rules.js), and the song that plays in it afterwards.
// {tyres:{view:true}} answers the driver with what the car has; {tyres:{fit:kind,price}} changes them for the price that was shown;
// {tyres:{song:true|false}} turns the song on or off, by whoever drives. The tyres and the song stand on the car's ride entry, so that
// everybody hears of it once, as a change of the city's state: rubber (the kind), fitted (when, ms), song (when it began, 0: off).
// Only the server writes these three: stamp() puts them back into whatever a page says about a ride.
import {tell} from './money.mjs'
import {isOwn} from '../../public/autod-rules.js'
import {inBay} from '../../public/jasper-rules.js'
import {known,setsOf,cost,change} from '../../public/tyre-rules.js'

const FIELDS=['rubber','fitted','song']
// What a car of one's own takes along when it comes to the city.
export const worn=(car,now)=>({...car.tyre&&{rubber:car.tyre},...car.song!=null&&{song:car.song?now:0}})
export function stamp(w,values,sent,now){
  for(const [key,v] of Object.entries(sent)){
    if(!key.startsWith('ride:')||!v||typeof v!=='object'||Array.isArray(v))continue
    // One that the city no longer knows (it had emptied) as the garage has it.
    const was=values[key]||(isOwn(key.slice(5))&&w.autod?.get(key.slice(5))?worn(w.autod.get(key.slice(5)),now):null)
    if(!FIELDS.some(k=>v[k]!==undefined||was?.[k]!==undefined))continue
    const next={...v}
    for(const k of FIELDS)if(was?.[k]!==undefined)next[k]=was[k];else delete next[k]
    sent[key]=next
  }
}
function write(w,key,more){
  const state=w.room('city')
  state.values={...state.values,[key]:{...state.values[key],...more}};state.rev++
  w.inRoom('city',{key:'city',state})
}
export const tyres={
  tyres(m,{s,p,now,c,w}){
    const o=m.tyres
    if(!o||typeof o!=='object'||!w.autod||!p.uid||now<(c.nextTyres||0))return
    c.nextTyres=now+300
    const values=w.room('city').values,key=p.room==='city'&&p.ride?Object.keys(values).find(k=>k.startsWith('ride:')&&values[k]?.owner===p.id):'',v=key&&values[key]
    const answer=more=>w.send(s,{tyres:more})
    if(typeof o.song==='boolean'){
      if(!v||v.song===undefined)return answer({error:'Selles autos lugu ei ole'})
      write(w,key,{song:o.song?now:0})
      const own=w.autod.get(v.id);if(own?.who===p.uid)w.autod.tune(own.id,o.song) // remembered for the car, by its owner
      return answer({song:o.song})
    }
    const car=v?w.autod.get(v.id):null
    if(!car||car.who!==p.uid)return answer({error:'Rehve vahetame ainult sinu enda autol'})
    const has=()=>{const q=w.autod.get(car.id);return {id:car.id,kind:q.tyre||'',sets:setsOf(q.sets)}}
    if(o.view===true)return answer(has())
    if(!known(o.fit))return
    const no=error=>answer({...has(),error})
    if(!inBay(p))return no('Sõida auto Jasperi boksi')
    if(Math.abs(p.speed||0)>1)return no('Peata auto')
    if(v.fitted>now-change)return no('Oota, rehve juba vahetatakse')
    const price=cost(o.fit,setsOf(car.sets))
    if(o.fit===(car.tyre||''))return no('Need rehvid on juba all')
    if(o.price!==price)return no('Hind on €'+price+' · vaata üle')
    const r=w.autod.fit(p.uid,car.id,o.fit,now)
    if(r.error)return no(r.error)
    // The song begins with its first bar as the last wheel goes on.
    write(w,key,{rubber:o.fit||undefined,fitted:now,song:now+change,tyres:0})
    tell(w,p.uid,r.money)
    return answer({...has(),fitted:now,paid:price})
  }
}
