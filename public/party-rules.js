// B2011: a party ("brigaad"): one to six players who play the story together for an evening. Not a players' gang (crew.js),
// which is for good, has a till and districts; one may be in both. Free, made by the first invitation or by the first
// mission. Kept by server/party.mjs, asked through server/msg/party.mjs, shown by party.js. Pure.
export const P={
  most:6,
  invite:120e3,again:20e3,refused:60e3,pending:3, // how long an invitation stands, when it may be sent again, how long a "no" holds, how many wait
  held:5*60e3,       // a place is kept this long for somebody whose connection is gone
  evening:8*3600e3,  // and a party without a mission ends this long after it was made
  fresh:10*60e3,     // a party saved by a stopped server is taken up again within this time
  gap:200,inviteGap:1500
}
// One colour for each place in the party, on the map and in the list.
export const colours=['#ffd34d','#5fe0c0','#ff9b6a','#9db7ff','#f58fd0','#b6e36a']
export const colourOf=m=>colours[((m||1)-1)%colours.length]
export const words={
  self:'Iseennast ei saa kutsuda',away:'Seda mängijat ei ole praegu mängus',other:'See mängija on juba teises brigaadis',full:'Brigaadis on juba '+P.most+' inimest',
  refused:'Ta ütles just ei. Küsi natukese aja pärast uuesti.',invited:'Kutse juba ootab vastust',many:'Tal on praegu liiga palju kutseid',gone:'See kutse enam ei kehti',
  mine:'Sa oled juba brigaadis',none:'Sa ei ole brigaadis',lead:'Seda saab teha ainult brigaadi vanem',busy:'Oota hetk'
}
