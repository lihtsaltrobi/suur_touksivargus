// Stable indices are shared by saved profiles, the join screen and the server.
export const cuts=['Lühike','Bob','Hobusesaba','Krunn','Pikad sirged','Lokid','Kaks patsi','Kaks krunni']
export const dyes=[
  ['Pruun',0x4b3130],['Must',0x241d2c],['Kastan',0x994836],['Karamell',0xb17b47],
  ['Blond',0xffd479],['Vask',0xe26028],['Hõbe',0xe6e1f4],['Roosa',0xff5494],
  ['Lilla',0x8955e1],['Sinine',0x217cd3]
]
const choice=(value,count,fallback=0)=>Number.isInteger(value)&&value>=0&&value<count?value:fallback
export function appearance(profile,look=0){
  const skin=choice(profile?.skin,4,look)
  return {model:choice(profile?.model,2),skin,hair:choice(profile?.hair,cuts.length),
    gear:choice(profile?.gear,4,look),hairColor:choice(profile?.hairColor,dyes.length,skin===3?0:skin)}
}