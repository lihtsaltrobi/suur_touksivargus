// B1473: Raeapteek, the Town Hall Pharmacy on Raekoja plats (in business since at least 1422), and its dried
// crocodile. Pure rules: where the door is, what the counter sells and the player's curio shelf.

// The address point of Raekoja plats 11 (server/addresses.bin) and the plaza-facing wall of the old-town house
// around it (server/oldtown.json.gz, the LoD2 footprint from (678.1,75.5) to (651.9,79)). The house's other
// walls face the yard and Saiakang, so the door goes on this one, towards its Saiakang end as on the real house.
export const address={street:'Raekoja plats',number:'11',x:661.01,z:67.58}
export const wall=[[678.1,75.5],[651.9,79]]
const along=.8 // share of the wall from its east end
export const door=(()=>{
  const [[x0,z0],[x1,z1]]=wall,dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len
  // shop-art.js stands a front 1.1 m out from its wall and faces local +z to the street.
  return {x:x0+dx*along-nx*1.1,z:z0+dz*along-nz*1.1,a:Math.atan2(-nx,-nz)}
})()
// The museum place at the same house (server/places.json.gz) has its generic door replaced by this one.
export const museum=95081
// Curios: things to own and show off, no use beyond that. Kept per player name (name-store.js).
export const curios={krokodill:{name:'Kuivatatud krokodill',most:99},mesilased:{name:'Põletatud mesilased',most:99},kabjad:{name:'Täku kabjad',most:99},
  siilid:{name:'Kõrvetatud siilid',most:99},ussiõli:{name:'Vihmaussiõli',most:99},fekaalid:{name:'Valgeks pleegitatud koerafekaalid',most:99},
  praamike:{name:'Puust praam',most:99},majakas:{name:'Kõpu tuletorn pudelis',most:99}} // B2421: from the shop on the ferries
export const fresh=()=>({})
export function revive(o){
  const out={}
  for(const k of Object.keys(curios))if(Number.isInteger(o?.[k])&&o[k]>0)out[k]=Math.min(o[k],curios[k].most)
  return out
}
export function add(shelf,k){
  if(!curios[k]||(shelf[k]||0)>=curios[k].most)return false
  shelf[k]=(shelf[k]||0)+1;return true
}
export const list=shelf=>Object.entries(shelf).map(([k,n])=>curios[k].name+' × '+n).join(' · ')
