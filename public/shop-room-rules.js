// B1442: the rooms of the shops on the map (tools/pack-shops.mjs, server/shops.json.gz). Pure: the kinds of shop, the
// sizes a room can take in its house (interior-rules.js tries the largest that fits) and the floor plan of each kind:
// shelves, fridges, racks, tables, buckets and the till, the staff behind it and where customers stand.
//
// Room-local metres as in places.js furnish: x across, z towards the street door at +z. The walls are 0.4 m thick; a
// size gives the outer half width and the outer back (the front is always the street wall, outer face at 7.7).
export const front=7.3 // the inner face of the street wall
export const sizes=[{half:7.2,back:-7.7},{half:6.2,back:-4.7},{half:5.2,back:-2.7},{half:4.2,back:-1.2},{half:3.4,back:.3}]
export const inner=({half,back})=>({X:+(half-.4).toFixed(2),zb:+(back+.4).toFixed(2),zf:front})

// layout: the floor plan; type: the word on the map and the door; tone: walls, floor and trim; stock: the colours of the
// goods. Flags for the drawing (shop-room-art.js): fridges, bottles, shoes, drawers, cases, display, screens, books.
// dress: E at the mirror changes the outfit, as in the boutique (hud.js).
export const types={
  toit:{type:'Toidupood',layout:'aisles',long:true,fridges:true,tone:[0xf3f0e6,0xc9c4b5,0x2f8f4e],stock:[0xd8232a,0xf2c230,0x3a7bd5,0x56a845,0xf08a24,0xffffff]},
  kiosk:{type:'Kiosk',layout:'counter',tone:[0xfff4d6,0xb98c5a,0x1d5fa8],stock:[0xe23b3b,0x2b6fb3,0xffd23f,0x2fae66,0x9b59b6]},
  riided:{type:'Riidepood',layout:'racks',dress:true,tone:[0xf6efe9,0xd9cbbd,0x7a3f62],stock:[0x23395d,0xb04a5a,0xe9e2d0,0x4f6d4a,0x111111,0xd9a24a]},
  kingad:{type:'Kingapood',layout:'racks',shoes:true,dress:true,tone:[0xf2ede4,0xa9805b,0x5b3a29],stock:[0x2a1d14,0x8a5a3b,0xffffff,0xc8312a,0x2b4c7e]},
  apteek:{type:'Apteek',layout:'counter',drawers:true,tone:[0xf4fbf8,0xd3e3dc,0x0b8f6c],stock:[0xffffff,0x5fc9a8,0xe8f2ff,0xf27b7b,0x7aa7e8]},
  ilu:{type:'Ilupood',layout:'counter',cases:true,dress:false,tone:[0xfbf1f4,0xe7d3da,0xb4456e],stock:[0xf7c6d9,0xd94f86,0xffffff,0xc9a14a,0x6a3d7a]},
  elektroonika:{type:'Elektroonikapood',layout:'tables',screens:true,tone:[0xeef1f4,0x9aa3ab,0x1c4f9c],stock:[0x1c1f26,0x3a3f47,0xdfe4ea,0x2b74d8,0xe9452f]},
  raud:{type:'Ehituspood',layout:'aisles',tone:[0xeceae3,0xa7a296,0xe46b1c],stock:[0xe46b1c,0x8a8d91,0x2c5e8f,0xf2c230,0x6b4a2c,0x3f7a3a]},
  sisustus:{type:'Sisustuspood',layout:'tables',tone:[0xf4efe6,0xb59b7a,0x58704f],stock:[0xd9c2a0,0x58704f,0xc77c5a,0xeae3d6,0x3d4b5c]},
  pagar:{type:'Pagariäri',layout:'counter',display:true,tone:[0xfbf0dc,0xb47a46,0x8a4b25],stock:[0xc98b45,0xe2b66f,0x8a4b25,0xf4e3c1,0x6b3a1f]},
  lilled:{type:'Lillepood',layout:'buckets',tone:[0xf3f6ee,0xb6a58a,0x3f7f4a],stock:[0xe8435a,0xf7c84a,0xffffff,0xb04ac9,0xf29c38,0xff8fb1]},
  raamat:{type:'Raamatupood',layout:'tables',books:true,tone:[0xf5efe2,0x8f6a45,0x6b2f3a],stock:[0x721836,0xe89228,0x14283b,0x2f6e4f,0xe9e2d0,0x3e5ea8]},
  alko:{type:'Alkoholipood',layout:'aisles',long:true,bottles:true,tone:[0xf1ece4,0x6e5440,0x5a1f2c],stock:[0x5a1f2c,0x2f5a2a,0xd9c48a,0x8a2b1a,0xe9e2d0]},
  kalts:{type:'Taaskasutuspood',layout:'racks',dress:true,tone:[0xf0ebe0,0xa48f72,0x5f7a3a],stock:[0x8b6a4a,0x5f7a3a,0xc0504d,0xe0c27a,0x4a6a8a,0xd8d0c0]},
  loom:{type:'Lemmikloomapood',layout:'aisles',tone:[0xf4f1e8,0xb9a88a,0x2f7d8a],stock:[0xd8a03a,0x2f7d8a,0xc8312a,0x6b4a2c,0xffffff]},
  sport:{type:'Spordipood',layout:'racks',dress:true,tone:[0xeef3f6,0x9fb0bd,0x1d6fd8],stock:[0x1d6fd8,0xe23b3b,0x111111,0xf2c230,0xffffff,0x2fae66]},
  // The ground floor gallery of Kristiine keskus (tools/pack-shops.mjs mall): one size, behind the landmark's own door
  // (fixed), its kiosk island selling the kiosk's goods (wares).
  keskus:{type:'Kaubanduskeskus',layout:'gallery',fixed:true,wares:'kiosk',sizes:[{half:6.8,back:-40}],
    tone:[0xeceeed,0xd9d6cf,0x4f575d],stock:[0xb0263a,0x24508f,0x2f7d4a,0xf2a516,0x1d2a36,0xffffff]},
}
// The shop units along the gallery and the food hall at its end: made-up names, as on the landmark's own sign bands.
export const units=[['KINGAKUUBIK','#ffffff','#24508f'],['KODUKOLLI','#f2a516','#1d2a36'],['KAMPSUNIKAMBER','#ffffff','#b0263a'],
  ['PRILLIPOOD PRILLE','#1d2a36','#ffd23f'],['VIDINAVABRIK','#2b74d8','#ffffff'],['RAAMATUVÕLV','#6b2f3a','#ffe7b8'],
  ['MÄNGUKÄKK','#ffd23f','#1d2a36'],['APTEEK SIILIKE','#0b8f6c','#ffffff']]
export const anchor=['TOIDUTORN','#2f7d4a','#ffffff']
export const typeOf=place=>types[place?.shop]||null

// The floor plan of a shop of kind key in a room of size s: pieces [{t, x, z, w (along x), d (along z), h, face}] (face:
// where the goods look, [fx, fz], or 'both' for a shelf in the middle), the till {x0,x1,z0,z1} where E pays, the staff
// {x, z, a} behind it, the mirror {x0,x1,z0,z1} where E tries clothes on (null in most kinds) and spots for customers.
// A person looks along -sin a, -cos a (staff-rules.js).
export function layout(key,s=(types[key]?.sizes||sizes)[0]){
  const k=types[key]||types.toit,{X,zb,zf}=inner(s),pieces=[],spots=[]
  const put=(t,x,z,w,d,h,face)=>{if(w>.2&&d>.2||t==='mirror')pieces.push({t,x:+x.toFixed(3),z:+z.toFixed(3),w:+w.toFixed(3),d:+d.toFixed(3),h,face})}
  // A shelf along each side wall from z0 to z1, the goods looking in.
  const sides=(z0,z1,h=1.9,t='shelf',left=z0)=>{
    if(z1-left>1.2)put(t,-X+.3,(left+z1)/2,.55,z1-left,h,[1,0])
    if(z1-z0>1.2)put(t,X-.3,(z0+z1)/2,.55,z1-z0,h,[-1,0])
  }
  // Columns of furniture either side of the middle aisle (1 m each way from the door's line).
  const columns=(room)=>{const free=X-.6-1-room;return free<.9?[]:[-(1+room+free/2),1+room+free/2]}
  let till,staff,mirror=null
  if(k.layout==='aisles'){
    // Shelves along the walls, fridges or more shelves across the back, gondolas in the middle and the till by the door.
    sides(zb+.3,zf-2.6)
    put(k.fridges?'fridge':'shelf',0,zb+.35,2*X-1.8,.65,k.fridges?2.1:1.9,[0,1])
    const span=2*(X-1.95),n=span>=.9?Math.floor((span-.9)/2.2)+1:0,z0=zb+1.9,z1=zf-3.6
    if(z1-z0>1.2)for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*2.2
      put('gondola',x,(z0+z1)/2,.9,z1-z0,1.5,'both')
      spots.push({x:x+(i%2?-.95:.95),z:(z0+z1)/2+.4*(i%3-1),a:i%2?-Math.PI/2:Math.PI/2})
    }
    // B1972: long: a counter one lays the wares on.
    const d=k.long?2.6:1.4
    put('till',X-1.4,zf-.9-d/2,.7,d,.95)
    till={x0:X-3.1,x1:X-1.75,z0:zf-1.2-d,z1:zf-.6}
    staff={x:X-.6,z:zf-(k.long?2:1.6),a:Math.PI/2}
    spots.push({x:X-2.3,z:zf-1.5,a:-Math.PI/2})
  }else if(k.layout==='counter'){
    // The counter across the room, the goods on the back wall behind the staff and along the sides.
    const w=2*Math.min(X-1,3.2)
    put('shelf',0,zb+.3,2*X-.8,.55,2.2,[0,1])
    put(k.display?'display':'counter',0,zb+1.65,w,.8,1.02)
    sides(zb+2.4,key==='ilu'?zf-2.6:zf-1.3,k.cases?1.6:1.9)
    if(k.cases&&zf-1.8-(zb+3.4)>1.5)for(const x of columns(.3))put('case',x,(zb+3.4+zf-1.8)/2,1.1,Math.min(2.4,zf-1.8-(zb+3.4)),1.05)
    till={x0:-w/2,x1:w/2,z0:zb+2.05,z1:zb+3.3}
    staff={x:-.5,z:zb+.95,a:Math.PI}
    spots.push({x:.9,z:zb+2.6,a:0},{x:-1.1,z:zb+2.75,a:.2})
    if(key==='ilu'){mirror={x0:X-1.8,x1:X-.4,z0:zf-2.4,z1:zf-1.2};put('mirror',X-.12,zf-1.8,.06,.9,1.9)}
  }else if(k.layout==='racks'){
    // Shelves along the walls, rails (or low shoe stands) in two columns, the fitting room in the back left corner
    // with a mirror beside it and the till in the back right.
    sides(zb+1.9,zf-1.3,2,'shelf',zb+1.9)
    put('cabin',-X+.7,zb+.7,1.3,1.3,2.3)
    put('mirror',-X+2.1,zb+.06,.9,.06,1.9)
    mirror={x0:-X+.3,x1:-X+3,z0:zb+.2,z1:zb+1.8}
    put('till',X-1.4,zb+1.05,1.5,.7,.95)
    till={x0:X-2.6,x1:X-.4,z0:zb+1.45,z1:zb+2.7}
    staff={x:X-1.4,z:zb+.45,a:Math.PI}
    const cols=columns(.55)
    for(let z=zb+3;z<zf-2.4;z+=2.5)for(const x of cols){
      const w=Math.min(1.8,X-1.6-.6)
      put(k.shoes?'stand':'rail',x,z,w,.6,k.shoes?1.1:1.75)
      spots.push({x,z:z+.85,a:0})
    }
  }else if(k.layout==='tables'){
    // Shelves (books) or screens along the walls, display tables in the middle, the till at the back.
    put('shelf',0,zb+.3,2*X-.8,.55,2,[0,1])
    sides(zb+2.2,zf-1.3,k.screens?2.2:2,k.screens?'screens':'shelf')
    const w=Math.min(2*X-3,3)
    put('till',0,zb+1.35,w,.7,.95)
    till={x0:-w/2,x1:w/2,z0:zb+1.75,z1:zb+2.9}
    staff={x:.4,z:zb+.8,a:Math.PI}
    for(let z=zb+3.4;z<zf-2.2;z+=2.4)for(const x of columns(.5)){
      put('table',x,z,Math.min(1.6,X-1.6-.5),1,.82)
      spots.push({x,z:z+.95,a:0})
    }
  }else if(k.layout==='gallery'){
    // The mall's gallery: shop units behind glass on both sides, 3 m deep, the food hall across the far end, benches
    // and planters down the middle and a kiosk island half way. The units are shut fronts (kick plates block), the
    // walk is the gallery itself.
    const lane=X-3,deep=3
    let n=0
    for(let z=zf-3.2;z-7>zb+6;z-=7.6)for(const s of [-1,1]){
      put('unit',s*(lane+deep/2),z-3.5,deep,7,4.2,[-s,0]);pieces.at(-1).name=n++
      spots.push({x:s*(lane-.9),z:z-3.5+(s>0?1:-1),a:-s*Math.PI/2})
    }
    put('anchor',0,zb+2.5,2*X,5,4.6,[0,1])
    put('counter',0,-14,2.6,1.2,1.05)
    till={x0:-1.6,x1:1.6,z0:-13.3,z1:-12.1}
    staff={x:-.3,z:-14.95,a:Math.PI}
    for(const z of [-4,-24])put('bench',0,z,2.2,.6,.45)
    for(const z of [-8,-20,-30])put('planter',0,z,1.2,1.2,.6)
    spots.push({x:.8,z:-12.6,a:0})
  }else{
    // Flowers: buckets on stepped stands along the walls and a round in the middle, the counter at the back.
    sides(zb+2.2,zf-1.3,1.1,'steps')
    put('shelf',0,zb+.3,2*X-.8,.55,2,[0,1])
    const w=Math.min(2*X-3,3)
    put('counter',0,zb+1.4,w,.8,1)
    till={x0:-w/2,x1:w/2,z0:zb+1.85,z1:zb+3}
    staff={x:-.4,z:zb+.75,a:Math.PI}
    const cols=zf-2.6-(zb+3.6)>1?columns(.2):[],bz=(zb+3.6+zf-2.6)/2
    for(const x of cols){
      put('buckets',x,bz,1.2,Math.min(2.4,zf-2.6-(zb+3.6)),.75)
      spots.push({x:x-Math.sign(x)*1.05,z:bz,a:-Math.sign(x)*Math.PI/2})
    }
    if(!cols.length)spots.push({x:-X+1.25,z:(zb+2.2+zf-1.3)/2,a:Math.PI/2},{x:X-1.25,z:(zb+2.2+zf-1.3)/2+.6,a:-Math.PI/2})
  }
  return {pieces,till,staff,mirror,spots:spots.slice(0,6),X,zb,zf}
}
// The plan for the staff (staff.js hire): who stands where, where customers browse. The talk is at the till's menu.
export function plan(key,s){
  const l=layout(key,s)
  return {staff:l.staff,talk:null,spots:l.spots}
}
// B1972: where the wares stand on the counter of a plan, in the counter's own frame {x,z,a}: a row from..to along its
// front edge at height y, clear of the register at its one end (shop-room-art.js draws it there).
export function wareRow({pieces}){
  const c=pieces.find(q=>q.t==='till'||q.t==='counter'||q.t==='display');if(!c)return null
  const turned=c.w<=c.d,wide=turned?c.d:c.w,deep=turned?c.w:c.d
  return {x:c.x,z:c.z,a:turned?-Math.PI/2:0,row:{y:c.h+.025,z:+(deep/2-.13).toFixed(3),from:.95-wide/2,to:wide/2-.2,most:.6}}
}
// Whether a point (room-local) is in a box {x0,x1,z0,z1}.
export const within=(b,x,z)=>!!b&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1
