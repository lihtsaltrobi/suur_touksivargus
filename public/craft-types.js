// B2069: the helicopters and boats of one's own, one row each, as car-types.js has the cars: made-up makes, no real ones.
// Pure and without imports: the server reads it too. They are sold where salon-rules.js sales says (B2344, B2345), the submarines in the phone (autod-rules.js),
// and their prices stand only here.
// type   its name in the code and on the wire, never changed later; a boat's is its name in boat-rules.js boats
// kind   'heli' or 'boat'
// price, line   as a car's in car-types.js
// paints the colours it is sold in (0xrrggbb), the first one is offered first
// fly    how a helicopter flies (heli-rules.js stepHeli): speed, back and climb in m/s, turn in rad/s, spinUp the seconds the
//        rotor takes, crash the speed against a wall that wrecks it
// size   a helicopter's rotor radius in metres: how much open ground it needs; eye: how far behind it the camera is
export const rows=[
  {type:'saask',kind:'heli',make:'Sääsk S-2',price:22000,line:'Kerge ja kärme. Põriseb nagu nimigi.',paints:[0xf2a900,0xc8102e,0x2e7d32,0xf5f5f7],
   fly:{speed:26,back:10,climb:6,sink:5,turn:1.5,spinUp:1.8,ceiling:120,land:3,skid:6,bump:9,crash:11,flare:6},size:3.7,eye:14},
  {type:'kiil5',kind:'heli',make:'Kiil K-5',price:38000,line:'Perekopter: rahulik, avar, kindel.',paints:[0x0072ce,0xc8102e,0xf5f5f7,0x1d1d1f],
   fly:{speed:38,back:9,climb:7,sink:5.5,turn:1.15,spinUp:2.6,ceiling:150,land:3,skid:6,bump:9,crash:13,flare:7},size:4.8,eye:18},
  {type:'kotkas',kind:'heli',make:'Kotkas VIP',price:68000,line:'Kõige kiirem tee suvilasse.',paints:[0x1d1d1f,0xf5f5f7,0x5b2a86,0x8a8d91],
   fly:{speed:52,back:9,climb:9,sink:6,turn:.95,spinUp:3.4,ceiling:150,land:3,skid:6,bump:9,crash:14,flare:9},size:5.6,eye:21},
  {type:'rib',kind:'boat',make:'Kummipaat Hüljes',price:2200,line:'Kerge kummipaat, pöörab kohapeal.',paints:[0xf2a900,0xc8102e,0x8a8d91,0x1d1d1f]},
  {type:'kala',kind:'boat',make:'Kalapaat Räim',price:4800,line:'Aeglane, aga miski seda ei murra.',paints:[0xc0452f,0x0072ce,0x2e7d32,0xf5f5f7]},
  {type:'purje',kind:'boat',make:'Purjekas Tuulelind',price:7500,line:'Tuul on tasuta. R tõstab purjed.',paints:[0x2e6b57,0x0072ce,0xc8102e,0x1d1d1f]},
  {type:'kaater',kind:'boat',make:'Kaater Nool',price:14500,line:'Aegnale veerand tunniga.',paints:[0xf5f5f7,0xc8102e,0x0072ce,0x1d1d1f]},
  // B2092: submarines (sub-rules.js), boats while they float; the shapes of the yard at Noblessner (sub-art.js); a colour is that of the upper hull.
  {type:'vaatleja',kind:'boat',sub:true,make:'Allveelaev Vaatleja',price:120000,line:'Suur klaasnina: kalad vaatavad sisse.',paints:[0xffc21a,0xc8102e,0x2e7d32,0xf5f5f7]},
  {type:'aknalaev',kind:'boat',sub:true,make:'Allveelaev Aknalaev',price:185000,line:'Pikk rida aknaid ja kõige pikem hingamine.',paints:[0xf26a3d,0x0072ce,0x5b2a86,0xf5f5f7]},
  {type:'kuldkala',kind:'boat',sub:true,make:'Allveelaev Kuldkala',price:290000,line:'Kiireim ja sügavaim. Uimed on kullakarva.',paints:[0x18508a,0x1d1d1f,0x7d1f2b,0xf5f5f7]},
  // B2079: a ship to live on and walk about on while it goes (yacht-rules.js).
  {type:'merineitsi',kind:'yacht',make:'Jaht Merineitsi',price:450000,line:'52 meetrit merd, mullivann ja kopteriplats.',paints:[0xf5f5f7,0x1d2b44,0x7d1f2b,0x2b3038]}
]
