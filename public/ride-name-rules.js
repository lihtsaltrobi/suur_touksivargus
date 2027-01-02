// B2224: the name of what one drives comes up when one gets in and goes away by itself (ride-name.js); the key's sign
// beside a free vehicle says only what the key does, and what is worth knowing before it. Pure.
import {cars} from './parody-names.js'
import {table} from './car-types.js'
import {isBolt,brand} from './bolt-rules.js'
import {rareName} from './jasper-rules.js'

export const SHOWN=3.2,AGAIN=120 // seconds the name stays, and how long the same one is not shown again

const bodies={hatch:'Luukpära',coupe:'Kupee',suv:'Maastur',estate:'Universaal',saloon:'Sedaan',pickup:'Pikap'}
const kinds={...table(c=>bodies[c.body]),Van:'Kaubik',Moto:'Mootorratas',Sidecar:'Külgkorviga mootorratas',Bike:'Jalgratas',Cargo:'Kastiratas',Quad:'ATV',Skate:'Rula',Solo:'Ühe rattaga laud',
  Truck:'Veoauto',Rig:'Rekka',Timber:'Metsaveok',BinLorry:'Prügiauto',Bus:'Liinibuss',Troll:'Trollibuss',Dozer:'Buldooser',Tank:'Tank',Tractor:'Traktor'}
// {title, line} of a vehicle of the street: its type and what stands in the player's own data. line: its kind, or whose it is.
export function rideName({type,id='',cab=false,color,patrol=false,mupo}={}){
  if(!type)return null
  if(type==='Bolt')return {title:brand.name,line:'Tõukeratas'}
  const title=rareName(id)||cars[type],kind=kinds[type]||''
  const line=cab?isBolt(true,color)?brand.name+' takso':'Takso':patrol?'Politseiauto':mupo?'MUPO auto':kind
  return title?{title,line}:line?{title:line,line:''}:null
}

// What E does beside a free vehicle v, in as few words as it takes.
const verbs={Bolt:'Võta tõuks',Bike:'Võta jalgratas',Cargo:'Võta kastiratas',Quad:'Istu ATV-le',Skate:'Võta rula',Solo:'Võta ühe rattaga laud',Moto:'Istu mootorrattale',Sidecar:'Istu külgkorviga rattale',
  Van:'Istu kaubikusse',Truck:'Istu veoautosse',Rig:'Istu rekkasse',Timber:'Istu metsaveokisse',BinLorry:'Istu prügiautosse',Bus:'Istu bussi rooli',Troll:'Istu trolli rooli',Dozer:'Istu buldooserisse',Tank:'Istu tanki',Tractor:'Istu traktorisse'}
export const takeLabel=(v,{boss=false}={})=>v.taxi?'Istu taksosse · L taksotöö':v.police?'Istu politseiautosse':v.mupo?'Istu MUPO autosse':boss?'Võta ülemuse auto':verbs[v.type]||'Istu autosse'

// shown(key, now): whether the name of the vehicle one is in now is to be shown. key '' on foot. Out and straight back
// into the same one says nothing new.
export function names(){
  let key=''
  const last=new Map()
  return (next,now)=>{
    if(next===key)return false
    if(key)last.set(key,now)
    key=next
    if(last.size>40)for(const [k,at] of last)if(now-at>=AGAIN)last.delete(k)
    return !!next&&!(now-last.get(next)<AGAIN)
  }
}
