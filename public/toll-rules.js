// B2135 part 4: Laksu- ja Molliameti molli pool, the customs. A load of the Tamsalu market (smuggle-rules.js, salavedu) taken to a
// border town (Narva, Valga) may be checked by a customs officer beside the dealer. The courier declares it and pays the duty out of
// the sale, or says there is nothing to declare: then the officer may open the crate, take the goods and fine the courier. Tartu
// lies inland: no customs. Whether a run is checked, and whether a bluff is seen through, follow from the run itself (its start
// and town), so a reload or a second try asks the same and gives the same. Pure, for smuggle.js and the tests.
export const customs={
  Narva:{chance:.45,post:'Narva piiripunkt',officer:'Tolliametnik Mall Moll'},
  Valga:{chance:.35,post:'Valga piiripunkt',officer:'Tolliametnik Kai Kviitung'}
}
// The duty of a declared load, a share of what the dealer pays; a bluff seen through costs the goods and a fine of the cost.
export const duty=.3,seen=.55,fine=.5
function hash(text){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296}
// Is this run checked at its border? false for an inland town or a run without a start.
export const checked=run=>!!run&&!!customs[run.town]&&Number.isFinite(run.start)&&hash('toll:'+run.town+':'+run.start)<customs[run.town].chance
// Does the officer see through "nothing to declare"?
export const caught=run=>!!run&&hash('bluff:'+run.town+':'+run.start)<seen
export const dutyOf=paid=>Math.max(0,Math.round(paid*duty))
export const fineOf=run=>Math.max(0,Math.round((run?.cost||0)*fine))
export const words={
  stop:(o,post)=>o+' · '+post+': „Tere päevast! Molli pool, tollikontroll. Kas teil on midagi deklareerida?“',
  declare:n=>'Deklareerin · tollimaks €'+n,
  bluff:'Pole midagi deklareerida',
  paid:n=>'„Aitäh, aus kaupleja! Tollimaks €'+n+' on makstud. Head teed!“',
  through:'„Selge. Head teed!“ Ametnik vaatas kasti poole, aga lasi su läbi.',
  seized:(what,n)=>'„Pole midagi? Vaatame.“ Kast avati: '+what+' konfiskeeriti ja trahv on €'+n+'. Väga viisakalt.',
  warn:'Narvas ja Valgas on piiril toll: deklareeri ja maksa tollimaks või riski kaubaga. Tartus tolli pole.'
}
