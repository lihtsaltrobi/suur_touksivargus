// Stable indices are shared by saved profiles, the join screen and the server.
// Append new entries at the end so saved profiles keep their look.
export const cuts=['Lühike','Bob','Hobusesaba','Krunn','Pikad sirged','Lokid','Kaks patsi','Kaks krunni']
export const dyes=[
  ['Pruun',0x4b3130],['Must',0x241d2c],['Kastan',0x994836],['Karamell',0xb17b47],
  ['Blond',0xffd479],['Vask',0xe26028],['Hõbe',0xe6e1f4],['Roosa',0xff5494],
  ['Lilla',0x8955e1],['Sinine',0x217cd3]
]
export const wear={
  // B857: ready-made sets, now presets that fill the clothing slots below.
  outfit:['Pusa ja teksad','Kleit','Seelik ja topp','Pikk mantel','Kombinesoon','Pintsak ja püksid','Pintsak ja seelik','Särk ja lühikesed'],
  gear:['Puudub','Tutimüts','Päikeseprillid','Nokamüts','Prillid','Barett','Päikesekübar'],
  bag:['Rinnakott','Käekott','Õlakott','Puudub'],
  jewel:['Puuduvad','Kõrvarõngad','Kaelakee','Kõrvarõngad ja kee']
}
// B857: separate slots, each with a colour. Synced as fit=[top,topColor,bottom,bottomColor,shoes,shoeColor].
export const tops=['Pusa','T-särk','Topp','Maika','Särk','Pintsak','Jakk','Kampsun','Kleit','Pikk mantel','Kombinesoon']
export const bottoms=['Teksad','Püksid','Lühikesed püksid','Seelik','Pikk seelik']
export const shoes=['Tossud','Kingad','Saapad','Kontsad','Sandaalid']
// Colour 0 is the player's jacket colour, so friends still tell each other apart.
export const shades=[['Jaki värv'],['Teksas',0x38354b],['Must',0x2b2433],['Tumesinine',0x31375a],['Valge',0xeeeae2],['Hall',0x8a8d96],
  ['Punane',0xd13637],['Beež',0xd8c3a0],['Roheline',0x3f7a4a],['Roosa',0xe58fb0],['Pruun',0x6b4630],['Kollane',0xf2c14e]]
export const slots=[tops,shades,bottoms,shades,shoes,shades]
// The old outfit values, in order, as slot values; saved profiles with only outfit load as these.
export const presets=[[0,0,0,1,0,6],[8,0,3,3,1,2],[2,0,3,3,1,2],[9,0,0,1,0,6],[10,0,1,0,0,6],[5,2,1,2,1,2],[5,3,3,3,3,2],[4,4,2,7,4,10]]
const validFit=f=>Array.isArray(f)&&f.length===6&&f.every((v,i)=>Number.isInteger(v)&&v>=0&&v<slots[i].length)
export const fitOf=profile=>validFit(profile?.fit)?[...profile.fit]:[...presets[choice(profile?.outfit,presets.length)]]
export const presetOf=fit=>presets.findIndex(p=>p.every((v,i)=>v===fit[i]))
export const hats=[1,3,5,6]
// B2082: what cannot be bought, only won: the golden cap of the casino's wheel of fortune, a gear after those of wear.gear. The server lets only its owner
// wear it (server/msg/position.mjs); outfit.js offers it to who has it. It has the shape of the cap.
export const CAP=3,GOLDCAP=wear.gear.length,wonGear=['Kuldne nokamüts']
export const shapeOfGear=gear=>gear===GOLDCAP?CAP:gear
// Women keep the earrings they always had unless they take them off.
export const jewelFor=model=>model===1?1:0
// B863: gym clothes, [name, top, bottoms, sleeveless]. Index 0 means the player's own outfit.
export const kits=[['Oma riided'],['Punane dress',0xd8343a,0x25262e],['Sinine dress',0x2f6fd8,0x1d2440],['Must maika',0x26272d,0x55606e,true],['Saunalina',0xf6f2e8,0xf6f2e8,true]]
// B1389: the gym and the wardrobe offer only the training kits; the last one is the sauna towel (shops.js).
export const TRAINING=4,TOWEL=4
// Completed workouts fill out the arms, shoulders and chest: an ease-out to +15 % at 20 workouts, no further.
export const BRAWN=.15,FULL=20
export const brawn=n=>{const k=Math.min(Math.max(0,Number(n)||0),FULL)/FULL;return 1+BRAWN*(1-(1-k)**2)}
const choice=(value,count,fallback=0)=>Number.isInteger(value)&&value>=0&&value<count?value:fallback
export function appearance(profile,look=0){
  const skin=choice(profile?.skin,4,look),model=choice(profile?.model,2)
  return {model,skin,hair:choice(profile?.hair,cuts.length),
    gear:choice(profile?.gear,wear.gear.length+wonGear.length,look),hairColor:choice(profile?.hairColor,dyes.length,skin===3?0:skin),
    fit:fitOf(profile),bag:choice(profile?.bag,wear.bag.length),
    jewel:choice(profile?.jewel,wear.jewel.length,jewelFor(model)),
    // Only set when non-zero, so untrained players keep their old profile (and cached models).
    ...gymFields(profile),...bodyFields(profile),...profile?.mask===1&&{mask:1}} // B2122: the mask, over any face and hat
}
export function gymFields(profile){
  const gym=choice(profile?.gym,10000),kit=choice(profile?.kit,kits.length)
  return {...gym&&{gym},...kit&&{kit}}
}
// B1074, B1078: height, weight and body shape, for a man or a woman alike. Indices into these lists, like the rest of
// the look. The defaults are a man of 180 cm and 80 kg and a woman of 170 cm and 65 kg; a profile carries a field only
// when it differs from its model's default, so profiles saved before keep their look (and cached models).
export const statures=[155,160,165,170,175,180,185,190,195,200],masses=[45,50,55,60,65,70,75,80,85,90,95,100,105,110,115,120,125,130,135,140]
export const shapes=['Tavaline','Kurvikas','Sportlik']
export const body={tall:statures.map(n=>n+' cm'),mass:masses.map(n=>n+' kg'),shape:shapes}
export const bodyDefaults=[{tall:5,mass:7,shape:0},{tall:3,mass:4,shape:0}]
// Every body field of a profile, its model's default where it has none.
export function bodyOf(profile){
  const d=bodyDefaults[choice(profile?.model,2)]
  return {tall:choice(profile?.tall,statures.length,d.tall),mass:choice(profile?.mass,masses.length,d.mass),shape:choice(profile?.shape,shapes.length,d.shape)}
}
export function bodyFields(profile){
  const b=bodyOf(profile),d=bodyDefaults[choice(profile?.model,2)],o={}
  for(const k of ['tall','mass','shape'])if(b[k]!==d[k])o[k]=b[k]
  return o
}
// How the figure is drawn: h scales it whole against its model's default height; girth widens the torso and the limbs
// by the body mass index against the default's (square root, so twice the index is 1.41 times as wide).
export function frameOf(profile){
  const b=bodyOf(profile),d=bodyDefaults[choice(profile?.model,2)]
  const cm=statures[b.tall],kg=masses[b.mass],bmi=kg/(cm/100)**2,base=masses[d.mass]/(statures[d.tall]/100)**2
  return {h:cm/statures[d.tall],girth:Math.min(1.45,Math.max(.8,Math.sqrt(bmi/base))),shape:b.shape}
}
// The figure's scale before height: a man 0.9 all round; a woman was drawn 0.95 tall, taller than a man (B1074 checked
// the default proportions), and is now 170/180 of a man's height and a little narrower.
export const baseScale=[[.9,.9,.9],[.832,.85,.868]]
// The torso's width and depth at height y (model metres) for a shape: curvy is fuller at the hips and the seat and a
// little narrower at the waist (B1078); athletic is broader at the shoulders and narrower at the waist.
export function shapeAt(shape,y){
  if(shape===1)return y<1?[1.1,1.16]:y<1.2?[.95,.98]:[1,1]
  if(shape===2)return y>1.25?[1.1,1.04]:y>=1&&y<=1.2?[.94,.96]:[1,1]
  return [1,1]
}
// How much thicker each limb is drawn: thighs, shins, upper arms, forearms.
export function limbsOf(f){
  const g=f.girth
  return {legs:g**.85*(f.shape===1?1.1:1),shins:g**.5,arms:g**.6*(f.shape===2?1.06:1),forearms:g**.5}
}
// B858: the apartment wardrobe changes the clothes and the gym kit, nothing else of the look.
export const clothes=['fit','gear','bag','jewel']
// A new profile object (so every client rebuilds the model) with the picked clothes and kit.
export function dressed(profile,pick){
  const {gym,kit,outfit,...rest}=profile||{}
  rest.fit=fitOf(profile)
  for(const k of clothes)if(k==='fit'?validFit(pick?.fit):Number.isInteger(pick?.[k]))rest[k]=k==='fit'?[...pick.fit]:pick[k]
  return {...rest,...gymFields({gym,kit:pick&&'kit' in pick?pick.kit:kit})}
}
