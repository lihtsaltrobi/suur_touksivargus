// B1828: the pieces of the furniture collection (public/models/furniture.glb, tools/blender/furniture.py): the size of each
// in metres (width, height, depth) and the colours of its areas. A room gives its own colours for the areas it wants
// (furniture-model.js place), so that one chair serves a café, an office and a station. No three.js here: tests read it.
export const pieces={
  // Homes.
  sofa:{size:[1.9,.89,.89],colours:{leg:0x5a3420,frame:0x4f7fa8,seam:0x436e93,soft:0x6f9cc4,pillow:0xf2a03d}},
  armchair:{size:[.92,.89,.89],colours:{leg:0x5a3420,frame:0xc0603e,seam:0xa34f32,soft:0xd9805e}},
  bed:{size:[1.43,1,1.92],colours:{wood:0x8a5636,panel:0x744628,sheet:0xf4efe2,pillow:0xfffaf0,duvet:0x3f8f8a,fold:0x99dbcf,stripe:0xfff9e9}},
  table:{size:[1.42,.75,.9],colours:{top:0xb4794a,wood:0x8f5b37}},
  dining:{size:[2.4,.76,.94],colours:{top:0xc68b52,wood:0xa66e3e}},
  cafe:{size:[.78,.75,.78],colours:{top:0xf2ede2,edge:0xd8d0c0,iron:0x2b3140}},
  glass:{size:[1.41,.4,.43],colours:{chrome:0xc9d6df,shelf:0x9fb4bf,mag:0xd9583f,mag2:0xf2c14a}},
  low:{size:[.92,.34,.97],colours:{lacquer:0x2a2430,edge:0xa8322a,cushion:0x5b7f9e}},
  trestle:{size:[1.96,1,1.02],colours:{top:0xd9b36a,ply:0xb98f4c,wood:0xb07f49,vice:0x3f6f8f,steel:0xaab6bf,red:0xc9382f}},
  side:{size:[.43,.55,.43],colours:{top:0x3f8f6a,leg:0xe9dcc6}},
  chair:{size:[.43,.91,.44],colours:{wood:0x7d4d2e,seat:0x2f7a62,rail:0x8a5636}},
  counter:{size:[1,1.17,.52],colours:{plinth:0x3a3f4a,body:0xe4ddcd,door:0xf4efe2,steel:0xb4bfc7,top:0x4a4f5a,basin:0x7f8b94}},
  stove:{size:[.5,.91,.54],colours:{dark:0x2b2f38,body:0xf4efe2,ring:0x50555f,plate:0x3a3e47,panel:0xd8dde0,window:0x27313f,steel:0xb4bfc7}},
  fridge:{size:[.72,1.8,.51],colours:{gap:0x6f7780,body:0xf3f1ea,steel:0x9aa6af,note:0xffdf6b,line:0x9a7d2e,magnet:0xd9402f}},
  tv:{size:[1.42,1.25,.44],colours:{wood:0x7d4d2e,door:0x8f5b37,steel:0xb4bfc7,leg:0x5a3420,dark:0x1c2029,screen:0x2f5873,shine:0x3d6a86}},
  lamp:{size:[.41,1.58,.4],colours:{metal:0x8a6a3c,shade:0xf6dfa4,trim:0xd9b56a,bulb:0xfff6d8}},
  plant:{size:[.37,.95,.36],colours:{pot:0xc9704a,soil:0x4a3022,stem:0x5a7a3a,leaf:0x3f9a55,leaf2:0x2f8248}},
  bigplant:{size:[.67,1.53,.72],colours:{pot:0xe4ddcd,soil:0x4a3022,stem:0x6a5a3a,leaf:0x3f9a55,leaf2:0x2f8248}},
  rug:{size:[2,.02,1.5],colours:{edge:0xb5524a,field:0xe0b36a,inner:0xb5524a,fringe:0xf2e6c8}},
  shelf:{size:[.98,1.84,.42],colours:{wood:0x8a5636,back:0x6d4329,book:0xc9443a,book2:0x2f7d8c,book3:0xe0a63a,book4:0x4f8a4a,vase:0xe9e3d2,box:0xb08a5a,label:0xfff6e0}},
  desk:{size:[1.46,1.15,.48],colours:{top:0xb4794a,body:0xb59b74,door:0xf1dfbc,steel:0x9aa6af,dark:0x2b2f38,keys:0x4a5060,screenframe:0x4a5060,screen:0x5fb3cf,mug:0xd9583f,coffee:0x4a2f22,lamp:0x2f7a62,bulb:0xfff6d8}},
  wardrobe:{size:[1.49,1.99,.51],colours:{dark:0x4a2f22,wood:0x8f5b37,door:0xb4794a,panel:0xc68b52,steel:0xd9c08a}},
  // Cafés, bars and shops.
  pubtable:{size:[2,.94,1.34],colours:{top:0xd9a45f,wood:0x7a4a2b}},
  bench:{size:[1.22,.51,.66],colours:{seat:0x14685c,wood:0x7a4a2b,seam:0x0f5449}},
  booth:{size:[1.3,1.05,.51],colours:{base:0x3a2a22,frame:0x7a4a2b,seat:0xb23a34,trim:0x5a3420}},
  plankbench:{size:[.32,.48,1.9],colours:{top:0xc68b52,iron:0x2b3140}},
  planktable:{size:[.8,.79,2],colours:{top:0xd9a45f,iron:0x2b3140}},
  cafetable:{size:[1.4,.76,1],colours:{edge:0xb4794a,top:0xf4efe2,iron:0x3a3f4a}},
  stool:{size:[.46,.47,.46],colours:{seat:0xb23a34,wood:0x8f5b37}},
  barstool:{size:[.46,.84,.45],colours:{metal:0xaab6bf,trim:0xe0b84f,seat:0xb21f3f}},
  shellchair:{size:[.51,.93,.5],colours:{seat:0xe06a28,metal:0x3a3f4a}},
  seats:{size:[.58,.93,1.13],colours:{seat:0xe06a28,metal:0x3a3f4a}},
  seatfoot:{size:[.07,.36,.62],colours:{metal:0x3a3f4a}},
  unit:{size:[1,1,1],colours:{plinth:0x3a2a22,body:0x7a4a2b,top:0xe4ddcd,trim:0xd9a45f,panel:0x8a5636}},
  unitend:{size:[.07,1,1.02],colours:{body:0x7a4a2b,top:0xe4ddcd}},
  till:{size:[.57,.45,.43],colours:{dark:0x2b2f38,metal:0x9aa6af,screen:0x7fc6d9,back:0x4a5060,keys:0xc9d0d6}},
  coffee:{size:[.62,.5,.51],colours:{body:0xc9d0d6,metal:0x8f9aa4,trim:0xb23a34,dark:0x2b2f38,cup:0xfffaf0,foot:0x2b2f38}},
  condiments:{size:[.3,.18,.16],colours:{tray:0x3a2a22,red:0xc9382f,yellow:0xf2c14a,metal:0xaab6bf,paper:0xfffaf0}},
  potted:{size:[.3,.35,.32],colours:{pot:0xe4ddcd,soil:0x4a3022,leaf:0x3f9a55,leaf2:0x2f8248}},
  pendant:{size:[.56,1.26,.55],colours:{dark:0x2b2f38,shade:0x14685c,bulb:0xfff1c0}},
  beers:{size:[.4,.25,.39],colours:{tray:0x3a2a22,beer:0xe8a02e,foam:0xfffaf0}},
  bottle:{size:[.09,.34,.08],colours:{glass:0x2f7d4a,label:0xfff6e0,cap:0xe0b84f}},
  board:{size:[1,.05,.5],colours:{board:0xe4ddcd,rail:0xfffaf0}},
  upright:{size:[.04,1,.55],colours:{frame:0x7a4a2b}},
  backboard:{size:[1,1,.52],colours:{back:0x8a5636,frame:0x7a4a2b,kick:0x3a2a22}},
  cooler:{size:[1.2,2.11,.68],colours:{case:0xe9eef0,vent:0x3a3f4a,head:0x2f6fa8,light:0xfffdf0,board:0xc9d6df,door:0x4a5060,metal:0xd9e0e6}},
  rack:{size:[1.79,1.75,.6],colours:{metal:0x3a3f4a,dark:0x1c2029,wood:0xb4794a}},
  garment:{size:[.1,.92,.63],colours:{metal:0xb4bfc7,cloth:0x3f729b,trim:0xe9e3d2}},
  folded:{size:[.29,.19,.3],colours:{cloth:0x3f729b,cloth2:0xe9e3d2}},
  shoes:{size:[.21,.12,.3],colours:{sole:0xf4efe2,cloth:0x3f729b}},
  step:{size:[1.8,.95,.61],colours:{wood:0xb4794a,frame:0x7a4a2b}},
  cabin:{size:[1.3,2.31,1.3],colours:{wall:0xe4ddcd,metal:0xb4bfc7,cloth:0xb23a5a}},
  mirror:{size:[.95,2.14,.04],colours:{frame:0xb4794a,glass:0xbfdbe6,shine:0xdcecf2}},
  showtable:{size:[1.64,.82,1.04],colours:{top:0xe4ddcd,frame:0x7a4a2b,wood:0xb4794a}},
  vitrine:{size:[1.12,1.05,2.4],colours:{plinth:0x3a2a22,body:0x7a4a2b,panel:0x8a5636,cloth:0xf4efe2,metal:0xd9c08a}},
  bread:{size:[.5,.09,.34],colours:{tray:0x8a5636,bun:0xd9953f}},
  loaf:{size:[.15,.15,.3],colours:{bun:0xc07a34,cut:0xf0cf94}},
  pack:{size:[.2,.26,.12],colours:{paper:0xd9583f,band:0xffe08a,label:0xfffaf0}},
  carton:{size:[.09,.26,.09],colours:{paper:0xf4f7f8,band:0x3f8fc9}},
  can:{size:[.08,.13,.08],colours:{paper:0xc9382f,band:0xf2c14a,metal:0xc9d0d6}},
  books:{size:[.2,.26,.16],colours:{paper:0xb23a34,band:0xe0a63a,paper2:0x2f6f8c}},
  pile:{size:[.28,.13,.35],colours:{paper:0xb23a34,band:0xe0a63a,paper2:0x2f6f8c,label:0xfff6e0}},
  bucket:{size:[.32,.66,.38],colours:{metal:0x9aa6af,dark:0x3a4a3a,stem:0x4f8a4a,flower:0xe25a7f,flower2:0xf6c84a,leaf:0x3f9a55,leaf2:0x2f8248}},
  wallscreen:{size:[1.05,.62,.04],colours:{dark:0x1c2029,screen:0x3fa0c4,shine:0x62b8d6}},
  gadget:{size:[.12,.17,.12],colours:{foot:0xf4efe2,dark:0x1c2029,screen:0x6fc3e0,label:0xffdf6b}},
  laptop:{size:[.34,.24,.3],colours:{dark:0x4a5060,keys:0x2b2f38,screenframe:0x6a7080,screen:0x6fc3e0}},
  basket:{size:[.35,.57,.35],colours:{basket:0xc9382f,dark:0x3a2020,metal:0xb4bfc7}},
  // The office, the pharmacy and the bus station.
  officedesk:{size:[3,.86,1],colours:{top:0xd9b98a,metal:0x4a5060,panel:0x8f9aa4,body:0xe4ddcd,door:0xf4efe2}},
  monitor:{size:[.92,.56,.48],colours:{dark:0x232833,screen:0x17314a,line:0x7fe0b0,line2:0x5fb3cf,keys:0x5a6272}},
  officechair:{size:[.62,1.13,.64],colours:{metal:0x5a6272,dark:0x2b2f38,seat:0x2f6f8c}},
  mug:{size:[.11,.1,.08],colours:{mug:0xd9583f,coffee:0x4a2f22}},
  jar:{size:[.16,.31,.17],colours:{glass:0xf4efe2,band:0x2f6f8c,lid:0x8a5636,label:0xfff6e0}},
  salonchair:{size:[.86,1.44,.71],colours:{metal:0xb4bfc7,seat:0xc0392b,dark:0x2b2f38}},
  ticketmachine:{size:[.9,1.79,.71],colours:{dark:0x1c2029,body:0x24375c,head:0xe06a28,screen:0x9fd6ea,line:0x24375c,line2:0xfffaf0,metal:0xb4bfc7,keys:0xe9eef0}},
  vending:{size:[.8,2,.56],colours:{dark:0x1c2029,body:0xb23a34,light:0xfffdf0,metal:0xaab6bf,good:0xf2c14a,good2:0x3f8fc9,good3:0x4f9a4a,screen:0x7fe0b0,keys:0x2b2f38,head:0xfff1d0}},
  mailboxes:{size:[2.4,1.1,.13],colours:{frame:0x4a5060,door:0x8f9aa4,dark:0x1c2029,label:0xfffaf0,lock:0xe0b84f}},
}
// B1248: how smooth the areas are, so that what stands in a room mirrors its lamps and walls (room-mirror.js): [roughness],
// with a 1 behind it for bare metal. What is not named here is matt: cloth, paper, bread, wood, flat paint.
export const MATT=.92
export const gloss={glass:[.2],plastic:[.38],tin:[.34],enamel:[.34],top:[.3],tile:[.18],screen:[.22],glaze:[.3],steel:[.3,1],chrome:[.2,1],mirror:[.08,1]}
const often={chrome:'chrome',steel:'steel',metal:'steel',glass:'glass',screen:'screen',shine:'screen',basin:'steel',mug:'glaze'}
// Where a piece differs: painted iron is no bare metal, and a tin's print shines.
const iron={metal:'enamel'}
const special={
  glass:{shelf:'glass'},low:{lacquer:'enamel'},counter:{top:'top',door:'enamel'},stove:{body:'enamel',plate:'glass',window:'glass'},
  fridge:{body:'enamel'},tv:{shine:'screen'},barstool:{metal:'chrome',trim:'chrome'},unit:{top:'top'},unitend:{top:'top'},
  shellchair:{seat:'plastic',metal:'enamel'},seats:{seat:'plastic',metal:'enamel'},seatfoot:iron,rack:iron,officedesk:iron,officechair:iron,
  coffee:{body:'steel',trim:'enamel',cup:'glaze'},condiments:{red:'plastic',yellow:'plastic'},beers:{beer:'glass'},
  bottle:{cap:'steel'},jar:{glass:'glaze',band:'glaze'},can:{paper:'tin',band:'tin'},carton:{paper:'plastic',band:'plastic'},
  cooler:{case:'enamel',door:'enamel',head:'plastic',board:'plastic'},mirror:{glass:'mirror',shine:'mirror'},basket:{basket:'plastic'},
  monitor:{screen:'screen'},ticketmachine:{body:'enamel',head:'plastic'},vending:{body:'enamel',dark:'glass'},mailboxes:{door:'enamel',lock:'steel'},
}
export const glossOf=(piece,area)=>special[piece]?.[area]??often[area]??null
// The gloss as one number beside a corner's colour. 1: matt; down to .5 smoother; under .5 bare metal, 0 the smoothest.
export const packGloss=kind=>{const g=gloss[kind];return !g?1:g[1]?g[0]/MATT/2:.5+g[0]/MATT/2}
export const unpackGloss=a=>a<.5?[a*2*MATT,1]:[(a*2-1)*MATT,0]
// Small things far away would glitter as one walks: from FAR.from to FAR.to metres nothing stays smoother than FAR.rough,
// but what is smoother than FAR.large: a floor or a mirror, which is large.
export const FAR={from:5,to:22,rough:.6,large:.19}
export const COAT=.12 // smooth things that are no metal mirror a little more than plain plastic does, as if this much metal
export const METAL=.7 // how much of a metal the bare metal is: a little of its plain colour stays
// Pieces that hang from a wall, a rail or the ceiling, or are boards: their origin is not on the floor.
export const hung=new Set(['garment','pendant','wallscreen','mailboxes','board'])
