// B1502: train tickets. The station fast travel (rides.js travel) and a Vikerrong ride (busride.js board) cost a
// fare by the distance, in 2nd or 1st class, after Elron's scale in whole euros: 2nd class €1 plus about 5.5 cents
// a kilometre, 1st class half as much again and at least €2 more. In 1st class you sit at a table; in 2nd class
// the train is full and you stand, unless you clear a seat: a punch (an assault, never in peaceful mode) or a
// beer and loud music until the others move off. A Vikerrong ride without a ticket meets Elron's conductors
// (mupo-rules.js inspect). Pure rules.
export const perKm=.055,base=1,track=1.25,fine=40
// Euros for a trip of metres along the track, by class.
export function fare(metres,cls=2){
  const second=Math.max(1,Math.round(base+perKm*Math.max(0,metres)/1000))
  return cls===1?second+Math.max(2,Math.round(second*.5)):second
}
// A station-to-station fast travel: the straight line times a track factor (rails are not straight).
export const between=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)*track
export const classes=[[2,'2. klass'],[1,'1. klass']]
export const conductors='Elroni' // read as "Elroni piletikontroll" (mupo-rules.js inspect)
// What clearing a seat in a full 2nd class car does: [label, id]. Peaceful mode cannot punch.
export const clear=[['Viruta kellelegi ja võta tema koht','punch'],['Joo õlut ja keera muusika valjuks','beer'],['Jää seisma','stand']]
export function cleared(id,chill=false){
  if(id==='punch')return chill?{ok:false,text:'Rahulikus režiimis ei löö sa kedagi.'}:{ok:true,crime:true,text:'Viruta istujale, ta komberdab vestibüüli. Koht on sinu, aga reisijad vaatavad viltu.'}
  if(id==='beer')return {ok:true,after:8000,text:'Avad õlle ja keerad muusika põhja. Kaheksa sekundi pärast on ümberringi kõik kohad vabad, sest sa oled ebameeldiv.'}
  return {ok:false,text:'Jääd seisma ja hoiad käsipuust kinni.'}
}
