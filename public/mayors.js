import {project} from './projection.js'
import {stops} from './rail.js'
import {pedestrian,sign,box,dispose} from './art.js'
import {folk} from './folk.js'
import {anyAt} from './shapes.js'

// OSM town halls, councils and municipal offices in the rail destinations.
// Paldiski uses the meeting address Rae 38. Dialogue and characters are fictional.
export const halls=[
  ['Tallinn',24.751709,59.437158,'Vanad linnamüürid on parim koht, kust katuseid lugeda. Mina sain iga kord uue vastuse.'],
  ['Tartu',26.721724,58.380018,'Emajõgi jagab linna kaheks. Igal sillal on oma parim vaade.'],
  ['Narva',28.198822,59.379339,'Jõe ääres jalutades tasub pilk üles tõsta. Siit näeb kahte linnust.'],
  ['Viljandi',25.601733,58.362896,'Lossimägedest näed järve. Kui kuuled lõõtsa, on keegi juba folgiks valmis.'],
  ['Elva',26.417737,58.223775,'Verevi järve äärde jõudes jäta tõuks puhkama ja kuula mände.'],
  ['Jõgeva',26.396696,58.745927,'Külmalinnas on sall ametiketi järel tähtsuselt teine aksessuaar.'],
  ['Jõhvi',27.409768,59.356848,'Kontserdimaja poole minnes võid sammudele ise rütmi anda.'],
  ['Keila',24.424735,59.308114,'Pärast istungit teen alati tiiru jõepargis. Seal tulevad head mõtted.'],
  ['Paldiski',24.056102,59.352752,'Pakri poolsaarel on tuul nii tugev, et ametikett hoiab mind maa peal.'],
  ['Põlva',27.057337,58.053433,'Meie järve kaldal on parim koht päikeseloojangut vaadata.'],
  ['Rakvere',26.360464,59.347939,'Vallimäel on suur tarvas. Linna kõige kannatlikum poseerija!'],
  ['Rapla',24.793507,59.005638,'Kahe torniga kirik on hea orientiir, kui linnas suuna kaotad.'],
  ['Tapa',25.963173,59.262266,'Raudteesõlmest algab nii mõnigi seiklus. Minul algab sealt tööpäev.'],
  ['Türi',25.433068,58.807858,'Kevadpealinnas käib kõige suurem arutelu selle üle, kellel esimene krookus õitseb.'],
  ['Valga',26.031147,57.776458,'Siit saab jalutades Valkasse. Naabrile võid öelda nii tere kui ka sveiki!']
].map(([name,lon,lat,line],i)=>{
  const [x,z]=project([lon,lat])
  return {x,z,name,line,i,station:stops.find(s=>s.name===name)}
})

// Choose a free spot next to the building after nearby footprints have loaded.
export function meetingPoint(h,solids,ways,inside,distance){
  for(let r=1;r<=55;r+=1.5)for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=h.x+Math.sin(a)*r,z=h.z+Math.cos(a)*r
    if(anyAt(solids,x,z,1.35))continue
    if(ways.some(w=>w.width>=3&&distance(w.line,x,z)<w.width/2+.5))continue
    return {x,z,a}
  }
}

export function mayor(town,p,inside,distance){
  const h=halls.find(o=>Math.hypot(o.x-p.x,o.z-p.z)<180)
  const t=h&&town.current(h.x,h.z)
  if(!t?.built)return
  const nearby=[...town.tiles.values()].filter(o=>Math.abs(o.x-h.x)<210&&Math.abs(o.z-h.z)<210)
  if(t.mayor&&nearby.length===t.mayorSources.length&&nearby.every((o,i)=>o.solids===t.mayorSources[i]))return t.mayor
  if(t.mayor)dispose(t.mayor.actor)
  t.mayor=null;t.mayorSources=nearby.map(o=>o.solids)
  const spot=meetingPoint(h,t.mayorSources.flat(),nearby.flatMap(o=>o.ways),inside,distance)
  if(!spot)return
  const {x,z,a}=spot,y=town.height(x,z)
  const actor=pedestrian(t.dynamic,3,{model:h.i%2,skin:h.i%4,hair:h.i%8,hairColor:h.i%7})
  actor.position.set(x,y,z);actor.rotation.y=a+Math.PI
  actor.name='Linnapea · '+h.name
  box(actor,0xffcb53,0,1.23,-.216,.1,.56,.05).rotation.z=.62
  folk(actor,{name:actor.name,role:true}) // B1920
  sign(actor,actor.name,0,2.4,0,3.8,.56,'#49307d','#ffec93',true)
  return t.mayor={...h,x,z,y,actor}
}