import {limits as casino} from './casino-rules.js'
// B1624: the caps of each kind of earning the client reports (public/earn.js), checked by the server
// (server/money.mjs) on top of the identity's overall caps. each: the most one credit may bring (euros);
// hour: the most that kind may bring an hour (a bucket that fills at hour/h, up to hour). Set from the
// largest payout in the code with some room (the B1624 survey); a reason not listed (an untagged
// stats.money write is 'game') has only the overall caps.
export const caps={
  arena:{each:20,hour:600},      // a round won; a solo round vs the bot takes seconds
  benefit:{each:20,hour:40},     // B1698: a visit to the Töötukassa, once in at least a game day in the game (server only)
  blocks:{each:40,hour:800},     // +10 a point, +40 a match
  business:{each:500,hour:500},  // B2086: taken out of the till of one's own firm (server/business.mjs, server only)
  project:{each:1000,hour:1000}, // B2090: earned with a part of a shared project (server/project.mjs, server only)
  canvass:{each:25,hour:60},     // once a day
  burglary:{each:40,hour:120},   // B871: an NPC flat's loot (burglary-rules.js most), one per door in 30 min
  care:{each:25,hour:250},
  casino:casino.won,             // B2070: won from the casino's house, what the cashier changes back beyond one's own money (server only)
  'casino-mates':casino.mates,   // B2070: the same, won from other players
  chores:{each:20,hour:300},
  cider:{each:45,hour:300},
  clip:{each:20,hour:40},        // B1798: others' likes and views of one's clip, €20 a day (vilks-rules.js R.money, server only)
  codriver:{each:20,hour:120},   // B1953: a run with the co-driver, by its mark (codriver-rules.js pays)
  crewday:{each:240,hour:240}, // B1740: a day's payment of the held districts, to a crew's till (server/crew.mjs)
  crewjob:{each:160,hour:640}, // B1740: a crew's crate brought back, to each who was there and to the till (server/crew-job.mjs)
  kilekott:{each:40,hour:40}, // B913: the cake shop's card out of the plastic bag, once (kilekott-rules.js)
  ctf:{each:40,hour:600},        // +10 a capture, +40 a round
  diamond:{each:45,hour:600},
  duel:{each:30,hour:600},
  errand:{each:60,hour:400},     // goods back plus pay
  event:{each:5,hour:100},
  exam:{each:100,hour:100},      // B1946: half of the school's exam right, once per identity (exam-rules.js)
  favour:{each:60,hour:450},     // B1795: a favour for a passer-by, paid by the server (favours-rules.js: 10-60, ten an hour)
  finns:{each:10,hour:150},
  fishing:{each:8,hour:900},
  gang:{each:15,hour:600},
  gift:{each:20,hour:400},       // envelopes waiting at a join
  glider:{each:20,hour:120},       // B1944: a points flight, by its score (server/glider-course.mjs)
  haul:{each:900,hour:900},      // B2113, B2115: a haul by lorry, by distance, load, state and time, up to twice that with a lorry of one's own (haul-rules.js payFor, server only)
  kaup:{each:150,hour:150},      // B2255: goods sold to the city on the market of goods; what is over waits in the market's box (server/goods.mjs, server only)
  kaubamuuk:{each:500,hour:600}, // B2255: the same, sold to other players
  salakaup:{each:900,hour:900},  // B2324: the gain of a sale at a smugglers' market, by the shared prices (server/turg.mjs, server only)
  hitch:{each:15,hour:400},
  hobuvaras:{each:30,hour:60},  // B1800: the neighbour's horse brought (horse-thief-rules.js)
  island:{each:20,hour:80},     // B2031: one of the six works of the islands (island-work-rules.js), each once in ten minutes
  nightplough:{each:60,hour:480}, // B2280: a street cleared in the night, by the metre (night-plough-rules.js)
  lumi:{each:30,hour:240},      // B2099: a path cleared of snow, by the snow moved (lumi-rules.js payFor, server only)
  plates:{each:5000,hour:5000},   // B2223: the prizes of the number plate game, 60 to 5000, each once a town (server/plate-hunt.mjs)
  nature:{each:250,hour:600},   // B2100, B2103: a bird or a beast seen for the first time 4-25, each book's prizes 25, 60, 250, each once (server/nature.mjs)
  zoo:{each:175,hour:200,own:true}, // B2104, B2249: the stolen bucket once a city day, all the zoo's boards read, once (zoo-rules.js reward, server/zoo.mjs)
  vabaohu:{each:20,hour:40},    // B1802: the axe brought home 8, the whole museum seen 20, once (vabaohu-rules.js)
  sorting:{each:45,hour:240},   // B2323: a trailer or one's own load sorted at a waste station (waste-station-rules.js payFor)
  waste:{each:120,hour:300},    // B2107: a round of the bin lorry, by the weight on the bridge (waste-rules.js payFor, server only)
  laksuamet:{each:45,hour:270},  // B2135: a receipt brought back to counter 4 of Laksu- ja Molliamet (laks-job-rules.js payFor)
  vargamae:{each:10,hour:40},   // B1801: a job for Andres or Pearu, 5 for a witness (vargamae-rules.js)
  horse:{each:20,hour:200},      // B968: a game won in the room; 5 a basket at Varbola and Võsu
  jaakeegel:{each:15,hour:300},
  kapajev:{each:150,hour:1500},  // one car part
  kevadtuli:{each:25,hour:50},   // B883: once for each fire, three a day (server/kevadtuli.mjs)
  kutse:{each:35,hour:200},
  laulupidu:{each:30,hour:100},
  lembitu:{each:30,hour:600},
  mission:{each:600,hour:1200,own:true}, // B2011: a mission of the main story, by the server, once for each run (mission-rules.js payFor)
  tale:{each:600,hour:600,own:true},     // B2249: a long story brought to its end (tale-rules.js, server/tales.mjs); own: a page may not say it
  deal:{each:300,hour:900,own:true},     // B2317: a good end of a deal of the bank, three a day (deal-rules.js sums, server/deals.mjs)
  parcel:{each:150,hour:1200},
  pickup:{each:30,hour:600},
  police:{each:3,hour:200},
  race:{each:50,hour:1000},
  santa:{each:20,hour:140},      // B1937: a gift from Santa every ten minutes, 23–27 December (server/santa.mjs)
  seaboss:{each:900,hour:900},   // once every 2 h
  singalong:{each:10,hour:100},  // B1928: a song in the hall, by one's own part and the hall's (plugins/rahvamaja/rules.js, server only)
  rap:{each:20,hour:120},          // B1654: on the stage of the rap battle, once a show, two shows a city day, server only
  standup:{each:5,hour:10},      // B1908: one's own words in the morning ring of the office, once a city day, server only
  smuggle:{each:250,hour:1000},  // the gross sale
  taxi:{each:100,hour:1200},
  tunnel:{each:10,hour:1200},
  turniir:{each:15,hour:60},     // B2034: a bout won at the tournament by the Viru Gate (turniir-rules.js, server only)
  varbola:{each:40,hour:150},
  varvitehas:{each:30,hour:600},
  vosu:{each:25,hour:100},
  work:{each:40,hour:1000}
  // rob is bounded only by the overall caps: a victim's cash has no fixed top.
}
export const capOf=why=>Object.hasOwn(caps,why)?caps[why]:null
// B1633: the minigames' prizes (plugins duel, arena, ctf, blocks, race), each within its reason's caps above. Paid by the
// server (server/minigames.mjs) to a page that says games:1 when the game's mode is on, else by the page itself.
export const prizes={duel:30,arena:20,ctf:{capture:10,round:40},blocks:{point:10,match:40},race:[50,20,10]}
