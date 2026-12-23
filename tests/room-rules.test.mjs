import test from 'node:test'
import assert from 'node:assert/strict'
import {NONE,HOME,SHOP,OFFICE,kindOf,roomRow,roomRows,windowPixels,storeyOf,BAY,DEPTH,MARGIN,FADE,fadeAt,roomsOn,FRESNEL,reflection,
  DIM,LOOKS,nibble,roomLook,curtainOf,roomGlsl,goodsOf,roomWith,goodsIn} from '../public/room-rules.js'
import {facadeRows,windowSeed,windowLit,HOME as HOME_ROW,SHOP as SHOP_ROW,DARK} from '../public/night-rules.js'
import {STRIP} from '../public/housing-rules.js'
import {glowing,rooms} from '../public/lit-windows.js'
import {SHOP_KINDS} from '../public/shop-place-rules.js'
import {T} from '../public/art.js'
import {STRIPS} from '../public/facades.js'

test('B1282 a row holds homes, shops or offices by its night-light weights, none where nothing is lit',()=>{
  assert.equal(kindOf(HOME_ROW),HOME)
  assert.equal(kindOf(SHOP_ROW),SHOP)
  assert.equal(kindOf(DARK),NONE)
  assert.equal(kindOf([0,0,1,2]),OFFICE)
  assert.equal(kindOf([.4,0,.6,4]),OFFICE) // the glass curtain wall
  assert.equal(kindOf([.6,.3,0,1]),HOME) // the stair tower
  const rows=roomRows(STRIPS)
  assert.equal(rows.length,STRIPS)
  // Church, plinth, roofs and balcony fronts: no room.
  for(const k of [7,14,15,16,STRIP.balcony])assert.equal(rows[k].room[0],NONE,`strip ${k}`)
  assert.equal(rows[6].room[0],SHOP)
  assert.equal(rows[4].room[0],OFFICE)
  assert.equal(rows[STRIP.panel9].room[0],HOME)
  assert.equal(rows[STRIP.boards].room[0],HOME) // the Kalamaja wooden house
})
test('B1282 a room is a bay wide, a storey high and a few metres deep; offices and glass walls are open a whole bay',()=>{
  const rows=roomRows(STRIPS)
  const home=rows[STRIP.panel9].room
  assert.equal(home[1],1)
  assert.ok(Math.abs(home[2]-DEPTH[HOME]/BAY)<1e-3)
  assert.ok(Math.abs(home[3]-DEPTH[HOME]/storeyOf(STRIP.panel9))<1e-3)
  assert.equal(storeyOf(STRIP.panel9),2.8)
  assert.equal(storeyOf(3),3.35)
  // Two windows (strip 4) or four panes (curtain wall) a bay still look into one room a bay wide.
  assert.equal(facadeRows(STRIPS)[4][3],2);assert.equal(rows[4].room[1],1)
  assert.equal(facadeRows(STRIPS)[STRIP.curtain][3],4);assert.equal(rows[STRIP.curtain].room[1],1)
  for(const k of [HOME,SHOP,OFFICE])assert.ok(DEPTH[k]>=3&&DEPTH[k]<=6.5,'3-6 m deep')
})
test('B1282 every lit row has its window inside its slot, as the atlas draws it',()=>{
  const rows=roomRows(STRIPS),lit=facadeRows(STRIPS)
  for(let k=0;k<STRIPS;k++){
    const {room:[kind],glass:[l,r,b,t]}=rows[k]
    if(!kind)continue
    assert.ok(windowPixels(k),`strip ${k} has a window`)
    assert.ok(0<=l&&l<r&&r<=1,`strip ${k} across ${l} ${r}`)
    assert.ok(0<=b&&b<t&&t<=1,`strip ${k} up ${b} ${t}`)
    assert.ok(lit[k][0]+lit[k][1]+lit[k][2]>0,'only where the night lights some')
  }
  // A panel block's window: 30..98 of the 128 px bay, 34..90 px down the strip drawn between the margins.
  const [l,r,b,t]=rows[STRIP.panel9].glass
  assert.ok(Math.abs(l-30/128)<1e-3&&Math.abs(r-98/128)<1e-3)
  assert.ok(Math.abs(t-(128*(1-MARGIN)-34)/(128*(1-2*MARGIN)))<1e-3&&Math.abs(b-(128*(1-MARGIN)-90)/(128*(1-2*MARGIN)))<1e-3)
  // The shop window is the widest and reaches lowest.
  assert.ok(rows[6].glass[1]-rows[6].glass[0]>.8&&rows[6].glass[2]<.15)
  // The office windows sit in their own half of the bay.
  assert.ok(Math.abs(rows[4].glass[0]-8/64)<1e-3)
})
test('B1282 rooms fade to the painted window far off and stay off on the low graphics setting',()=>{
  assert.equal(fadeAt(0),1);assert.equal(fadeAt(FADE.near),1)
  assert.equal(fadeAt(FADE.far),0);assert.equal(fadeAt(500),0)
  let last=1
  for(let d=FADE.near;d<=FADE.far;d+=2.5){const v=fadeAt(d);assert.ok(v<=last+1e-12);last=v}
  assert.ok(FADE.near>=40&&FADE.far<=90)
  assert.equal(roomsOn(0),true);assert.equal(roomsOn(1),true);assert.equal(roomsOn(undefined),true)
  assert.equal(roomsOn(2),false);assert.equal(roomsOn(3),false)
})
test('B1282 the painted reflection covers the room more at a grazing angle',()=>{
  assert.equal(reflection(1),FRESNEL.base)
  assert.equal(reflection(0),1)
  let last=reflection(1)
  for(let c=.95;c>=0;c-=.05){const v=reflection(c);assert.ok(v>=last);last=v}
  assert.ok(reflection(.95)<.3,'face on the room shows')
  assert.equal(reflection(1,OFFICE),FRESNEL.office);assert.ok(FRESNEL.office>FRESNEL.base&&reflection(0,OFFICE)===1)
  assert.ok(DIM.front<=.6&&DIM.back<DIM.front,'a room is darker than the street, darker at the back')
})
test('B1282 the nibbles of a seed are exact in float32 too, so the shader picks the same look',()=>{
  const f=Math.fround
  for(let i=0;i<300;i++){
    const a=windowSeed(i*7-40,i*13+1)
    for(let k=0;k<6;k++){
      // The shader: floor(fract(a*16^k)*16) in float32.
      const m=f(a*16**k),gl=Math.floor(f(f(m-Math.floor(m))*16))
      assert.equal(nibble(a,k),gl)
      assert.ok(nibble(a,k)>=0&&nibble(a,k)<16)
    }
  }
})
test('B1282 each window its own room, the same in every game; the looks vary along a facade',()=>{
  assert.deepEqual(roomLook(HOME,5,321),roomLook(HOME,5,321))
  const walls=new Set(),floors=new Set(),furniture=new Set(),styles=new Set()
  for(let col=0;col<200;col++){
    const l=roomLook(HOME,col,77);walls.add(l.wall);floors.add(l.floor);furniture.add(l.furniture)
    const c=curtainOf(HOME,col,77);styles.add(c.style)
    if(c.style===1)assert.ok(c.amount>=.1&&c.amount<=.4)
    if(c.style===2)assert.ok(c.amount>=.2&&c.amount<=.45)
  }
  assert.equal(walls.size,8);assert.equal(floors.size,4);assert.equal(furniture.size,4)
  assert.deepEqual([...styles].sort(),[0,1,2])
  // Offices have slats or nothing; shops show their goods.
  for(let col=0;col<60;col++){
    assert.ok([0,3].includes(curtainOf(OFFICE,col,9).style))
    assert.equal(curtainOf(SHOP,col,9).style,0)
  }
  // The look comes from the window's own seed (night-rules.js windowSeed), like whether it is lit.
  assert.equal(nibble(windowSeed(12+5003,40),0)%8,roomLook(HOME,12,40).wall)
  assert.equal(typeof windowLit(12,40,.5),'boolean')
})
test('B1282 each kind has its sets: furniture boxes stand in the room on the floor',()=>{
  for(const k of [HOME,SHOP,OFFICE]){
    const L=LOOKS[k]
    assert.equal(L.walls.length,8);assert.equal(L.floors.length,4);assert.equal(L.furniture.length,4)
    assert.equal(L.colours.length,8);assert.equal(L.curtains.length,8)
    for(const [x0,y0,z0,x1,y1,z1] of L.furniture){
      assert.ok(0<=x0&&x0<x1&&x1<=1);assert.equal(y0,0);assert.ok(y1>0&&y1<1)
      assert.ok(0<z0&&z0<z1&&z1<=1,'behind the glass')
    }
  }
  // Shops: shelves of goods; offices: low desks.
  assert.ok(LOOKS[SHOP].furniture.filter(b=>b[6]).length>=3)
  assert.ok(LOOKS[OFFICE].furniture.slice(0,3).every(b=>b[4]<.3))
})
const physical=()=>({uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader})
const balanced=src=>{let d=0;for(const c of src){if(c==='{')d++;if(c==='}')d--;if(d<0)return false}return d===0}
test('B1282 the walls\' patch puts the room before the glow, wires its switch and keeps its program apart',()=>{
  const m=new T.MeshStandardMaterial()
  glowing(m,null,facadeRows(STRIPS),roomRows(STRIPS))
  const s=physical()
  m.onBeforeCompile(s)
  const f=s.fragmentShader
  assert.equal(s.uniforms.uRoomsOn,rooms.on)
  assert.ok(s.uniforms.uCutN&&s.uniforms.uPanes,'the door cuts and the panes stay')
  assert.ok(f.indexOf('B1282: the room')<f.indexOf('vec3 windowGlow')&&f.indexOf('vec3 windowGlow')>0)
  assert.ok(f.indexOf('float roomNib')>f.indexOf('float windowSeed'),'declared after the seed it uses')
  assert.match(f,/windowGlow=light\*roomGlow\*/)
  assert.match(f,/windowSeed\(floor\(cu\)\+5003\.,rId\)/)
  assert.match(f,/windowSeed\(floor\(sw\)\+9001\.,rId\)/)
  assert.equal(f.split('texture2D(uPanes').length,2,'the panes are read once');assert.ok(f.indexOf('vec4 paneAt=texture2D(uPanes')<f.indexOf('B1282: the room'),'and outside any branch')
  assert.ok(balanced(f))
  assert.match(m.customProgramCacheKey(),/^b1814b1282/)
  // Without rooms (the Old Town's and the townhouses' walls) the glass stays painted.
  const plain=new T.MeshStandardMaterial()
  glowing(plain,null,[HOME_ROW])
  const p=physical();plain.onBeforeCompile(p)
  assert.doesNotMatch(p.fragmentShader,/B1282: the room/)
  assert.match(p.fragmentShader,/vec3 roomGlow=vec3\(1\.\)/)
  assert.ok(balanced(p.fragmentShader))
  assert.doesNotMatch(plain.customProgramCacheKey(),/b1282/)
})
test('B1282 the GLSL tables follow the rows and the looks',()=>{
  const rows=roomRows(STRIPS),{head,body}=roomGlsl(rows)
  assert.match(head,new RegExp(`const vec4 uRoomA\\[${STRIPS}\\]`))
  const looks=Object.keys(LOOKS).length
  assert.match(head,new RegExp(`const vec3 uRoomWall\\[${looks*8}\\]`))
  assert.match(head,new RegExp(`const vec4 uRoomBoxA\\[${looks*4}\\]`))
  assert.match(body,new RegExp(`smoothstep\\(${FADE.near.toFixed(4)},${FADE.far.toFixed(4)}`))
  assert.ok(balanced(head+body))
})
test('B1281 a shop front of the map shows its kind\'s goods: the group rides on the room number and every kind has a look',()=>{
  for(const s of SHOP_KINDS){
    const g=goodsOf(s)
    for(const room of [1,77,900]){
      const v=Math.fround(roomWith(room,g))
      assert.equal(Math.floor(v+.5),room,'the room, its light and its pane stay the same');assert.equal(goodsIn(v),g)
    }
    if(g)assert.ok(LOOKS[g].walls.length===8&&LOOKS[g].floors.length===4&&LOOKS[g].furniture.length===4&&LOOKS[g].colours.length===8&&LOOKS[g].curtains.length===8,s)
  }
  assert.equal(goodsOf(''),0);assert.equal(goodsOf(undefined),0)
  assert.equal(goodsOf('kohvik'),goodsOf('restoran'));assert.notEqual(goodsOf('riided'),goodsOf('toit'));assert.notEqual(goodsOf('raamat'),goodsOf('apteek'))
  for(const g of [...new Set(SHOP_KINDS.map(goodsOf))].filter(Boolean))for(const b of LOOKS[g].furniture)for(let k=0;k<3;k++)assert.ok(b[k]>=0&&b[k]<b[k+3]&&b[k+3]<=1,'furniture inside the room')
})
