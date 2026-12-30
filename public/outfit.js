import {wear,wonGear,GOLDCAP,kits,TRAINING,dressed,fitOf,gymFields} from './appearance.js'
import {gymRecord,saveGym,fitFields} from './hair.js'
import {keepLook} from './season-wear.js'

// B2082: the golden cap that is won at the casino's wheel. The page remembers that it is owned (the server has the last word about wearing it).
export const goldCap=GOLDCAP
const saved=()=>{try{return localStorage.getItem('kuldmuts')==='1'}catch{return false}}
export function ownCap(yes){try{if(yes)localStorage.setItem('kuldmuts','1');else localStorage.removeItem('kuldmuts')}catch{}}
export const gears=profile=>[...wear.gear,...saved()||profile?.gear===GOLDCAP?wonGear:[]]
// The apartment and the C panel read the same outfit. The caller decides
// whether to put a draft on the player or only on the preview models.
export function outfitFields(form,p){
  const grid=form.querySelector('.appearance'),profile=p.profile,rec=gymRecord(p.name)
  function add(name,title,choices,at){
    const label=document.createElement('label'),select=document.createElement('select')
    select.name=name
    choices.forEach((text,i)=>select.add(new Option(text,i,false,i===at)))
    label.append(title,select);grid.append(label)
    return select
  }
  const look=add('look','Jaki värv',['Päike','Roos','Münt','Meri'],p.look)
  const fit=fitFields(look.parentElement,fitOf(profile))
  const gear=add('gear','Peas',gears(profile),profile.gear)
  const bag=add('bag','Kott',wear.bag,profile.bag)
  const jewel=add('jewel','Ehted',wear.jewel,profile.jewel)
  const kit=(rec.n>0||rec.kit>0)&&add('kit','Trenniriided',kits.slice(0,TRAINING).map(k=>k[0]),profile.kit<TRAINING?profile.kit:0)
  return ()=>{
    const pick={fit:fit(),gear:+gear.value,bag:+bag.value,jewel:+jewel.value}
    if(kit)pick.kit=+kit.value
    return {look:+look.value,profile:dressed(profile,pick)}
  }
}
// B873: into the set key (by default the one worn now); returns the look to wear now.
export function saveOutfit(p,key){
  const {gym,kit,...plain}=p.profile,rec=gymRecord(p.name)
  const worn=keepLook(plain,key)
  try{localStorage.setItem('look',String(p.look))}catch{}
  if(rec.n>0||rec.kit>0)saveGym(p.name,{...rec,kit:kit||rec.kit,keep:!!kit})
  return {...worn,...gymFields({gym,kit})}
}