// B1134 (M052): first and third person. On foot the eyes are at 1.6 m, as in the first-person rooms; in a vehicle
// the camera sits on the bonnet, since the cars have no inside to look out of; on two wheels over the handlebars.
// Pure rules for first-person.js and view.js.
export const eyes=1.6
// Where the camera sits in a vehicle: ahead of its middle and above the road, in metres.
export function bonnet(type,enclosed,bulk=0){
  if(!enclosed)return {ahead:.25,up:1.55}
  return {ahead:.8+bulk*.25,up:1.38+bulk*.35}
}
// Who may be in first person: not a passenger, a seated rider, the drone or the binoculars, which have views of
// their own.
export const allowed=({passenger=false,seated=false,drone=false,bino=false})=>!passenger&&!seated&&!drone&&!bino
// B1135: the , key goes round three views: third person, first person, the cinematic camera (cinema.js).
export const views=['third','first','cine']
export const next=v=>views[(views.indexOf(v)+1)%views.length]
const names={third:'Kolmanda isiku vaade',first:'Esimese isiku vaade',cine:'Kinokaamera'}
export const label=v=>names[v===true?'first':v===false?'third':v]||names.third
