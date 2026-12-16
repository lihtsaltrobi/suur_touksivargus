// Stable indices are shared by saved profiles, the join screen and the server.
// Append new entries at the end so saved profiles keep their look.
export const cuts=['Lühike','Bob','Hobusesaba','Krunn','Pikad sirged','Lokid','Kaks patsi','Kaks krunni']
export const dyes=[
  ['Pruun',0x4b3130],['Must',0x241d2c],['Kastan',0x994836],['Karamell',0xb17b47],
  ['Blond',0xffd479],['Vask',0xe26028],['Hõbe',0xe6e1f4],['Roosa',0xff5494],
  ['Lilla',0x8955e1],['Sinine',0x217cd3]
]
export const wear={
  outfit:['Pusa ja teksad','Kleit','Seelik ja topp','Pikk mantel','Kombinesoon'],
  gear:['Puudub','Tutimüts','Päikeseprillid','Nokamüts','Prillid','Barett','Päikesekübar'],
  bag:['Rinnakott','Käekott','Õlakott','Puudub'],
  jewel:['Puuduvad','Kõrvarõngad','Kaelakee','Kõrvarõngad ja kee']
}
export const hats=[1,3,5,6]
// Women keep the earrings they always had unless they take them off.
export const jewelFor=model=>model===1?1:0
// B863: gym clothes, [name, top, bottoms, sleeveless]. Index 0 means the player's own outfit.
export const kits=[['Oma riided'],['Punane dress',0xd8343a,0x25262e],['Sinine dress',0x2f6fd8,0x1d2440],['Must maika',0x26272d,0x55606e,true]]
// Completed workouts fill out the arms, shoulders and chest: an ease-out to +15 % at 20 workouts, no further.
export const BRAWN=.15,FULL=20
export const brawn=n=>{const k=Math.min(Math.max(0,Number(n)||0),FULL)/FULL;return 1+BRAWN*(1-(1-k)**2)}
const choice=(value,count,fallback=0)=>Number.isInteger(value)&&value>=0&&value<count?value:fallback
export function appearance(profile,look=0){
  const skin=choice(profile?.skin,4,look),model=choice(profile?.model,2)
  return {model,skin,hair:choice(profile?.hair,cuts.length),
    gear:choice(profile?.gear,wear.gear.length,look),hairColor:choice(profile?.hairColor,dyes.length,skin===3?0:skin),
    outfit:choice(profile?.outfit,wear.outfit.length),bag:choice(profile?.bag,wear.bag.length),
    jewel:choice(profile?.jewel,wear.jewel.length,jewelFor(model)),
    // Only set when non-zero, so untrained players keep their old profile (and cached models).
    ...gymFields(profile)}
}
export function gymFields(profile){
  const gym=choice(profile?.gym,10000),kit=choice(profile?.kit,kits.length)
  return {...gym&&{gym},...kit&&{kit}}
}
// B858: the apartment wardrobe changes the clothes and the gym kit, nothing else of the look.
export const clothes=['outfit','gear','bag','jewel']
// A new profile object (so every client rebuilds the model) with the picked clothes and kit.
export function dressed(profile,pick){
  const {gym,kit,...rest}=profile||{}
  for(const k of clothes)if(Number.isInteger(pick?.[k]))rest[k]=pick[k]
  return {...rest,...gymFields({gym,kit:pick&&'kit' in pick?pick.kit:kit})}
}
