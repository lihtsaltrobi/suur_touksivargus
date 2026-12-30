// B1282: a room behind every window of the shared wall atlas (facades.js). In the glass the wall's shader casts the
// view ray into a box behind the wall, one bay wide (an office or a glass wall: the whole bay, open plan), one storey
// high and a few metres deep, and colours the face it meets: the back wall, the floor, the ceiling, a side wall, or one
// piece of furniture standing in the room. So the room moves against the window frame as the camera passes. Each
// window draws its own room from the same integer hash as its night light (night-rules.js windowSeed). Pure: the numbers,
// the picks (mirrored here for the tests) and the GLSL that lit-windows.js puts into the walls' material patch.
import {facadeRows,windowSeed} from './night-rules.js'
import {STRIP} from './housing-rules.js'
import {PAIR} from './facade-kits-rules.js'
import {BEND} from './mirror-rules.js'

export const NONE=0,HOME=1,SHOP=2,OFFICE=3
// What a row of the atlas holds behind its glass, from its night-light weights [home, shop, office, windows a bay]:
// the same test the glow uses for its office colour.
export function kindOf(row){
  const [h=0,s=0,o=0]=row||[]
  if(h+s+o<=0)return NONE
  return o>h+s?OFFICE:s>h?SHOP:HOME
}
// Metres: a bay of the atlas (facades.js rounds walls to 3.3 m bays), the room's depth by its kind, the storey by the
// strip (the housing types' own, housing-rules.js), 3.35 m for the general looks.
export const BAY=3.3
export const DEPTH={[HOME]:4.2,[SHOP]:5,[OFFICE]:6}
const STOREY={[STRIP.brick5]:2.75,[STRIP.panel9]:2.8,[STRIP.boards]:3.1,[STRIP.stoneGround]:3.1,[STRIP.stair]:3.1,
  [STRIP.battens]:2.9,[STRIP.plaster30]:3.2,[STRIP.cladding]:3.15,[STRIP.curtain]:3.15,[STRIP.barn]:3.6,[STRIP.ribbon]:3.5}
export const storeyOf=strip=>STOREY[strip]??3.35
// Rooms a bay: an office floor and a glass curtain wall are one open room a bay behind two or four panes.
const OPEN=new Set([4,STRIP.curtain,STRIP.ribbon])
// The glass of one window, in pixels of the strip's 128 px bay: [left, width, top, height] (facades.js draws them).
const GENERAL_W=[64,54,76,45,115,84,104,0,51,59,38,47,94,83]
export function windowPixels(strip){
  if(strip===4)return [8,49,9,79] // two a bay, each in its 64 px half
  if(strip===STRIP.curtain)return [0,32,0,108]
  if(strip===STRIP.brick5)return [38,52,32,60]
  if(strip===STRIP.panel9)return [30,68,34,56]
  if(strip===STRIP.boards||strip===STRIP.battens)return [40,48,26,74]
  if(strip===STRIP.stoneGround)return [42,44,30,58]
  if(strip===STRIP.stair)return [52,24,52,46]
  if(strip===STRIP.plaster30)return [18,92,40,50]
  if(strip===STRIP.cladding)return [16,96,12,104]
  if(strip===STRIP.ribbon)return [0,64,34,58] // two a bay, one band
  if(strip===STRIP.barn)return [40,48,22,26]
  if(strip===STRIP.logs)return [43,42,35,52] // B2262
  if(strip===STRIP.planks||strip===STRIP.sheet)return null
  if(strip<14&&strip!==7&&GENERAL_W[strip]){
    const w=GENERAL_W[strip],shop=strip===6
    return [64-w/2,w,shop?22:strip===12?30:25,shop?90:strip===12?32:strip>=10?81:69]
  }
  return null
}
// The strip's 128 px storey is drawn between MARGIN and 1-MARGIN of its row (facades.js wall()).
export const MARGIN=.02
// A row's room: [kind, rooms a bay, depth/room width, depth/storey] and the window's glass in its own slot of the bay,
// as fractions [left, right, bottom, top] (bottom 0 the storey's floor, 1 its ceiling): curtains and blinds hang there.
// B1713: shift, the share of its slot a paired strip's glass stands right in an even bay and left in an odd one
// (facade-kits-rules.js PAIR). Churches (strip 16) and the unlit rows (plinth, roofs, balcony fronts) have none.
export function roomRow(strip,row){
  const kind=strip===16?NONE:kindOf(row),px=windowPixels(strip)
  if(!kind||!px)return NO_ROOM
  const perBay=row[3]||1
  return roomOf(kind,px,{perBay,cells:OPEN.has(strip)?1:perBay,storey:storeyOf(strip),shift:perBay===1?(PAIR[strip]||0)*perBay/128:0})
}
export const NO_ROOM={room:[0,1,1,1],glass:[0,1,0,1],shift:0}
// B1245: the same for any wall picture: px as windowPixels in a bay of 128 px, bay and storey in metres, margin the share of
// the row left out above and below the storey.
export function roomOf(kind,[x,w,y,h],{perBay=1,cells=perBay,bay=BAY,storey=3.35,shift=0,margin=MARGIN}={}){
  if(!kind)return NO_ROOM
  const slot=128/perBay,depth=DEPTH[kind],f=v=>+v.toFixed(4),up=py=>(128*(1-margin)-py)/(128*(1-2*margin))
  return {room:[kind,cells,f(depth/(bay/cells)),f(depth/storey)],
    glass:[f((x%slot)/slot),f(((x%slot)+w)/slot),f(Math.max(0,up(y+h))),f(Math.min(1,up(y)))],shift:f(shift)}
}
// B1245: the rows of the Old Town's wall picture (oldtown.js paintWalls), by the names of oldtown-rules.js row: the glass of a
// 128 px bay, in houses of 2.9 m bays and 3.3 m storeys. A row not named here (a church, a loft, plain wall) has no rooms.
const OLD={sash:[45,38,30,66],hood:[44,40,28,72],cross:[42,44,37,50],shutter:[50,28,34,58],door:[46,36,43,50],shop:[20,88,30,74]}
export const oldTownRooms=(names,weights)=>names.map((name,k)=>OLD[name]?roomOf(kindOf(weights[k]),OLD[name],{bay:2.9,storey:3.3}):NO_ROOM)
export const roomRows=strips=>facadeRows(strips).map((row,k)=>roomRow(k,row))

// Rooms show near by and fade to the painted window between FADE.near and FADE.far metres, where a room would be a few
// pixels; on the low graphics setting (quality.js level 2 and up) they stay off.
export const FADE={near:45,far:75}
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
export const fadeAt=d=>1-smooth((d-FADE.near)/(FADE.far-FADE.near))
export const roomsOn=level=>!((level??0)>=2)
// The painted glass (its reflections) over the room: some of it face on, nearly all of it at a grazing angle (the
// angle term of Schlick's Fresnel). cos: of the angle between the view ray and the wall's normal.
// An office's glass is coated and mirrors more of the sky (office: its base).
export const FRESNEL={base:.24,office:.42,power:3}
export const reflection=(cos,kind=HOME)=>{const b=kind===OFFICE?FRESNEL.office:FRESNEL.base;return b+(1-b)*(1-clamp(cos))**FRESNEL.power}
// B1245: the glass bends the look into the room (mirror-rules.js BEND). How far the back wall of a room, depth metres behind the glass, seems moved along the wall by that, for the angle's cosine.
export function bendShift(cos,depth=1){
  const sin=Math.sqrt(1-cos*cos),inside=sin/BEND
  return depth*(sin/Math.max(cos,1e-4)-inside/Math.sqrt(1-inside*inside))
}
// The shelves along a shop's side walls: up to high of the storey, from so far behind the glass on, rows and columns of goods.
export const SIDE={high:.62,from:.16,rows:3,columns:11}
// The painted glass near by, where a room shows: what an orange "lit" pane becomes by day.
export const PANE_TONE=[.2,.27,.34]
// By day a room is darker than the street: the face it shows keeps DIM of its colour, less at the back.
export const DIM={front:.5,back:.24}

// Each kind's looks: wall colours (8), floors (4, [colour, plank lines 0..1]), furniture (4 boxes in the room:
// [x0,y0,z0, x1,y1,z1, shelves 0/1], z 0 the glass, 1 the back wall), furniture colours (8), curtain colours (8).
export const LOOKS={
  [HOME]:{walls:['#d9cfb4','#c3d0b4','#b5c7d6','#dcbca6','#e4dfd0','#cbb391','#b9a5b6','#d6c98f'],
    floors:[['#8a5c38',1],['#6b4a30',1],['#a2966c',0],['#7a4a43',0]],
    furniture:[[.1,0,.74,.72,.26,1,0],[.6,0,.8,.94,.8,1,0],[.26,0,.38,.74,.27,.68,0],[.06,0,.84,.44,.74,1,1]],
    colours:['#6e4b3a','#3f5a74','#8b3f39','#5d6b45','#a37b4e','#4a4550','#c2a376','#2f3d3a'],
    curtains:['#b4473c','#e9dfc6','#6d8a5a','#3f5f8a','#d8b54a','#8c5a7a','#f1ece0','#c77a3e']},
  [SHOP]:{walls:['#ecebe6','#e8e2d4','#dfe6e8','#ece4e4','#ecebe6','#f2efe6','#e4e9e0','#ecebe6'],
    floors:[['#c9c5bb',0],['#b9b2a2',0],['#a7aaa8',0],['#cfc8b6',0]],
    furniture:[[.04,0,.78,.96,.66,1,1],[.04,0,.78,.96,.5,1,1],[.5,0,.34,.96,.24,.56,0],[.04,0,.7,.6,.6,1,1]],
    colours:['#d9573f','#e8b13c','#4b8a4f','#3d6fa8','#efe3c2','#b5487a','#f08a3a','#5bb0b8'],
    curtains:['#ecebe6','#ecebe6','#ecebe6','#ecebe6','#ecebe6','#ecebe6','#ecebe6','#ecebe6']},
  [OFFICE]:{walls:['#dcdcd6','#cfd5d8','#e2ded4','#d4d8cc','#dcdcd6','#c9cfd6','#e6e4de','#d8d2c8'],
    floors:[['#6d7378',0],['#7d7a70',0],['#5d6670',0],['#8c8478',0]],
    furniture:[[.08,0,.5,.92,.23,.82,0],[.08,0,.56,.62,.23,.86,0],[.4,0,.5,.92,.23,.8,0],[.06,0,.86,.5,.6,1,1]],
    colours:['#e8e4da','#b59a74','#5c6066','#e8e4da','#9a8466','#d6d2c8','#4f5a66','#c9b28c'],
    curtains:['#d8d8d2','#c8ccd0','#e4e0d6','#b8bec4','#d8d8d2','#c8ccd0','#e4e0d6','#b8bec4']}
}
// B1281: a shop front of the map shows its own kind of shop: the kinds of shop-place-rules.js in groups, each with its own
// walls, goods and furniture. The furniture's last number: 1 shelves of goods in a grid, 2 of upright things (clothes on
// a rail, books). The group travels with the wall in the fraction of its room number: room + group/GOODS,
// below a half, so rounding still gives the room.
export const FOOD=4,CHEMIST=5,CLOTHES=6,BOOKS=7,EATING=8,FLOWERS=9,GOODS=32
const groups={[FOOD]:'toit kiosk alko loom',[CHEMIST]:'apteek optika ilu juuksur',[CLOTHES]:'riided kingad kalts sport',[BOOKS]:'raamat',
  [EATING]:'kohvik restoran baar pagar',[FLOWERS]:'lilled'}
const groupOf=new Map(Object.entries(groups).flatMap(([g,list])=>list.split(' ').map(s=>[s,+g])))
export const goodsOf=sign=>groupOf.get(sign)||0
export const roomWith=(room,goods)=>room+(goods||0)/GOODS
export const goodsIn=v=>Math.round((v-Math.floor(v))*GOODS)
Object.assign(LOOKS,{
  [FOOD]:{walls:['#f1f3ee','#e6eee6','#eef1f2','#f1f3ee','#f4efdf','#e6eee6','#eef1f2','#f1f3ee'],
    floors:[['#cfd0cc',0],['#d8d6cc',0],['#bfc3c4',0],['#cfd0cc',0]],
    furniture:[[.03,0,.6,.97,.74,1,1],[.05,0,.3,.95,.44,.52,1],[.03,0,.72,.97,.8,1,1],[.05,0,.42,.7,.5,.62,1]],
    colours:['#d9573f','#e8b13c','#4b9a4f','#3d6fa8','#f2ead0','#f08a3a','#c93434','#7fb848']},
  [CHEMIST]:{walls:['#f6f9f8','#eaf4f0','#f6f9f8','#eef4f8','#f6f9f8','#eaf4f0','#f6f9f8','#eef4f8'],
    floors:[['#dfe4e4',0],['#d3dcda',0],['#dfe4e4',0],['#c9d2d4',0]],
    furniture:[[.04,0,.8,.96,.72,1,1],[.12,0,.4,.88,.3,.58,0],[.04,0,.8,.96,.6,1,1],[.3,0,.44,.96,.3,.6,0]],
    colours:['#f7faf9','#4fae7c','#e9f1f4','#7cc2d6','#f7faf9','#8ccfae','#dfe8ec','#d98a9a']},
  [CLOTHES]:{walls:['#ece6dd','#e2d8cc','#f0ece6','#d9d4d0','#ece6dd','#e8dcd8','#f0ece6','#dcdce0'],
    floors:[['#a9855f',1],['#8f6c4a',1],['#b9b4aa',0],['#a9855f',1]],
    furniture:[[.06,.14,.42,.94,.62,.56,2],[.06,.14,.26,.6,.58,.4,2],[.34,.14,.3,.94,.6,.44,2],[.06,.14,.6,.94,.7,.8,2]],
    colours:['#2f3b55','#b5487a','#e6dfd0','#6d7f5c','#8a2f36','#3f3f46','#c9a15a','#5f86a8']},
  [BOOKS]:{walls:['#e6dcc6','#d8ccb0','#e6dcc6','#d0c6b4','#e6dcc6','#d8ccb0','#e6dcc6','#dcd4c4'],
    floors:[['#7f5a3b',1],['#6b4a30',1],['#7f5a3b',1],['#8a6a4c',1]],
    furniture:[[.02,0,.72,.98,.84,1,2],[.08,0,.34,.92,.34,.5,2],[.02,0,.72,.98,.84,1,2],[.02,0,.6,.7,.7,.8,2]],
    colours:['#8b3f39','#3f5a74','#d8b54a','#5d6b45','#efe3c2','#6b3f5c','#c0693a','#2f3d3a']},
  [EATING]:{walls:['#c98f5e','#a8674a','#d9b98a','#7e8f76','#c98f5e','#b5785a','#d9b98a','#8a6a52'],
    floors:[['#7a5236',1],['#6b4a30',1],['#8a6a4a',1],['#7a5236',1]],
    furniture:[[.14,0,.24,.56,.3,.46,0],[.46,0,.3,.88,.3,.52,0],[.06,0,.6,.94,.4,.74,0],[.3,0,.26,.72,.3,.46,0]],
    colours:['#6e4b3a','#8a5a36','#4a3a32','#b07a48','#5a4434','#94613a','#3f4a44','#a3703f']},
  [FLOWERS]:{walls:['#eef0e2','#e2ead6','#eef0e2','#f2e8e4','#eef0e2','#e2ead6','#eef0e2','#f2e8e4'],
    floors:[['#b9b2a2',0],['#a7aaa0',0],['#b9b2a2',0],['#a9855f',1]],
    furniture:[[.04,0,.3,.96,.52,.56,2],[.04,0,.5,.96,.66,.9,2],[.04,0,.24,.62,.48,.5,2],[.38,0,.3,.96,.56,.6,2]],
    colours:['#4b8a4f','#d8475f','#5f9a48','#f2c53d','#3f7a45','#e88ab0','#6aa552','#f4efe2']}
})
for(const g of [FOOD,CHEMIST,CLOTHES,BOOKS,EATING,FLOWERS])LOOKS[g].curtains=LOOKS[SHOP].curtains
// The k-th 4-bit part of a seed 0..1 (k 0..5): exact in float32 as well, so the shader picks the same.
export const nibble=(a,k)=>Math.floor((a*16**(k+1))%16)
// A room's look: picked from the hash of its room cell (col: the cell's place along the wall, room: its wall's number).
export function roomLook(kind,col,room){
  const a=windowSeed(col+5003,room),n=k=>nibble(a,k)
  return {wall:n(0)%8,floor:n(1)%4,furniture:n(2)%4,colour:n(3)%8,picture:n(4)}
}
// A window's curtains or blinds, from the hash of the window itself (its night light's col): style 0 none, 1 drapes
// at the sides (amount: the share of the width each covers), 2 a blind down from the top (amount: of the height),
// 3 office slats down from the top. Shops show their goods.
export function curtainOf(kind,col,room){
  const b=windowSeed(col+9001,room),s=nibble(b,0),m=nibble(b,1),colour=nibble(b,2)%8
  if(kind===HOME){
    if(s<5)return {style:0,amount:0,colour}
    if(s<12)return {style:1,amount:.1+.03*(m%6),colour}
    if(s<14)return {style:1,amount:.34+.01*(m%6),colour}
    return {style:2,amount:.2+.03*(m%8),colour}
  }
  if(kind===OFFICE&&s>=6)return {style:3,amount:.12+.04*(m%9),colour}
  return {style:0,amount:0,colour}
}

// GLSL. sRGB colours to the linear light the shader works in.
const lin=c=>{const v=parseInt(c.slice(1),16),ch=k=>{const x=(v>>k&255)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4};return [ch(16),ch(8),ch(0)]}
const n3=v=>`vec3(${v.map(x=>(+x).toFixed(4)).join(',')})`,n4=v=>`vec4(${v.map(x=>(+x).toFixed(4)).join(',')})`
const arr=(type,name,list)=>`const ${type} ${name}[${list.length}]=${type}[${list.length}](${list.join(',')});`
const kinds=[HOME,SHOP,OFFICE,FOOD,CHEMIST,CLOTHES,BOOKS,EATING,FLOWERS]
// rows: roomRows(strips). Returns the declarations (after lit-windows.js's windowSeed) and the lines that run in the
// glass before the glow: they change diffuseColor and set roomGlow, the light pattern the lit window's glow takes.
// B1245: live: the rows come as uniforms (lit-windows.js) and not as constants, so walls whose windows differ in size share one
// program; margin as in roomOf.
export function roomGlsl(rows,{live=false,margin=MARGIN}={}){
  const n=rows.length,f=v=>(+v).toFixed(4)
  const head=[
    'uniform float uRoomsOn;',
    live?`uniform vec4 uRoomA[${n}];uniform vec4 uRoomB[${n}];`:arr('vec4','uRoomA',rows.map(r=>n4(r.room)))+'\n'+arr('vec4','uRoomB',rows.map(r=>n4(r.glass))),
    arr('float','uRoomShift',rows.map(r=>f(r.shift||0))),
    arr('vec3','uRoomWall',kinds.flatMap(k=>LOOKS[k].walls.map(c=>n3(lin(c))))),
    arr('vec4','uRoomFloor',kinds.flatMap(k=>LOOKS[k].floors.map(([c,p])=>n4([...lin(c),p])))),
    arr('vec4','uRoomBoxA',kinds.flatMap(k=>LOOKS[k].furniture.map(b=>n4([b[0],b[1],b[2],b[6]])))),
    arr('vec3','uRoomBoxB',kinds.flatMap(k=>LOOKS[k].furniture.map(b=>n3([b[3],b[4],b[5]])))),
    arr('vec3','uRoomStuff',kinds.flatMap(k=>LOOKS[k].colours.map(c=>n3(lin(c))))),
    arr('vec3','uRoomCloth',kinds.flatMap(k=>LOOKS[k].curtains.map(c=>n3(lin(c))))),
    // m: 16 to the k-th power, so the product stays exact.
    'float roomNib(float a,float m){return floor(fract(a*m)*16.);}'
  ].join('\n')
  const body=`
      // B1282: the room behind the glass (room-rules.js). The derivatives first, outside any branch.
      vec3 roomGlow=vec3(1.);float roomPainted=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      {
        vec3 rP=-vViewPosition,rDx=dFdx(rP),rDy=dFdy(rP);vec2 rUx=dFdx(vMapUv),rUy=dFdy(vMapUv);
        float rFade=uRoomsOn*(1.-smoothstep(${f(FADE.near)},${f(FADE.far)},length(rP)));
        float rRow=(1.-vMapUv.y)*${n}.;int ri=clamp(int(rRow),0,${n-1});vec4 ra=uRoomA[ri];
        if(rFade>0.&&vRoom>.5&&ra.x>.5){
          float rGlass=smoothstep(.2,.45,paneAt.r);
          if(rGlass>0.){
            vec4 rb=uRoomB[ri];float rPer=uWindowRows[ri].w,rId=floor(vRoom+.5);int rk=int(ra.x+.5)-1;
            int goods=int(max(vRoom-rId,0.)*${GOODS}.+.5);if(rk==1&&goods>3)rk=goods-1; // B1281
            float fy=clamp((1.-fract(rRow)-${f(margin)})/${f(1-2*margin)},0.,1.),cu=vMapUv.x*4.*ra.y;
            // The wall's frame in view space: its normal towards the eye, up, and along it the way its u grows.
            vec3 V=normalize(rP),N=normalize(cross(rDx,rDy));N=dot(N,V)>0.?-N:N;
            vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,B=normalize(up-N*dot(up,N)),Tu=cross(B,N);
            Tu*=dot(Tu,rDx)*rUx.x+dot(Tu,rDy)*rUy.x<0.?-1.:1.;
            // B1245: bent by the glass. The ray in the room's own units: x a room's width, y a storey, z the depth (1 the back wall).
            vec3 along=(V-N*dot(V,N))*${f(1/BEND)};
            vec3 rd=vec3(dot(along,Tu)*ra.z,dot(along,B)*ra.w,sqrt(1.-dot(along,along))),rs=step(0.,rd),ir=(rs*2.-1.)/max(abs(rd),vec3(1e-4));
            vec3 p0=vec3(fract(cu),fy,0.),tw=(rs-p0)*ir;float t=min(min(tw.x,tw.y),tw.z);vec3 h=p0+rd*t;
            float a=windowSeed(floor(cu)+5003.,rId);
            vec3 wallC=uRoomWall[rk*8+int(roomNib(a,1.))%8];vec4 floorC=uRoomFloor[rk*4+int(roomNib(a,16.))%4];
            int fi=rk*4+int(roomNib(a,256.))%4;vec4 ba=uRoomBoxA[fi];vec3 bb=uRoomBoxB[fi];
            vec3 stuff=uRoomStuff[rk*8+int(roomNib(a,4096.))%8];
            // The face of the box room the ray meets.
            vec3 alb=wallC*.8;float lamp=0.;
            if(tw.z<=t+1e-5){
              alb=wallC;
              float px=.25+.5*roomNib(a,65536.)/15.;
              if(rk==0&&abs(h.x-px)<.09&&abs(h.y-.62)<.08)alb=abs(h.x-px)<.075&&abs(h.y-.62)<.065?stuff*1.3:vec3(.12,.1,.09);
              if(rk==2&&abs(h.x-.5)<.24&&abs(h.y-.58)<.12)alb=vec3(.85);
            }else if(tw.y<=t+1e-5){
              if(rd.y<0.)alb=floorC.rgb*(1.-.14*floorC.w*step(.5,fract(h.x*7.)));
              else{alb=vec3(.78,.77,.74);if(rk==2&&abs(h.x-.5)<.3&&abs(h.z-.45)<.18){alb=vec3(.95);lamp=1.;}}
            }else if((rk==1||rk>2&&rk!=7)&&h.y<${f(SIDE.high)}&&h.z>${f(SIDE.from)}){
              // B1245: a shop has its goods along the side walls too: they are what one sees at a slant.
              float up=h.y*${f(SIDE.rows/SIDE.high)},shelf=floor(up);
              alb=fract(up)<.16?stuff*.6:uRoomStuff[rk*8+int(floor(h.z*${f(SIDE.columns)})+shelf*3.+roomNib(a,1048576.)+rs.x*5.)%8]*.85;
            }
            // One piece of furniture: a box from the floor, its faces shaded apart; shelves carry goods or books.
            vec3 b0=ba.xyz,ta=(b0-p0)*ir,tb=(bb-p0)*ir,tn3=min(ta,tb),tf3=max(ta,tb);
            float tn=max(max(tn3.x,tn3.y),tn3.z),tf=min(min(tf3.x,tf3.y),tf3.z);
            if(tn<tf&&tn>0.&&tn<t){
              h=p0+rd*tn;lamp=0.;
              alb=stuff*(tn3.y>=tn?1.15:tn3.x>=tn?.72:.92);
              if(ba.w>.5&&tn3.z>=tn){
                float band=fract(h.y/max(bb.y,.01)*3.),hi=(h.y-b0.y)/max(bb.y-b0.y,.01),slim=floor(h.x*34.);
                // Upright things of unlike height, under the rail or on the shelf.
                if(ba.w>1.5){float own=fract(sin(slim*12.9898+roomNib(a,1048576.))*43758.5453);alb=(b0.y>.05?hi<.32*own:fract(hi*3.)>.72+.24*own)?vec3(.09,.08,.07):uRoomStuff[rk*8+int(own*7.99)]*(.8+.2*step(.18,fract(h.x*34.)));}
                else alb=band<.18?stuff*.6:uRoomStuff[rk*8+int(floor(h.x*9.)+floor(h.y/max(bb.y,.01)*3.)*3.+roomNib(a,1048576.))%8];
              }
            }
            // Curtains and blinds just behind the glass of this window (its own seed, like its light).
            float sw=vMapUv.x*4.*rPer,su=fract(sw)-uRoomShift[ri]*(mod(floor(sw),2.)<.5?1.:-1.),qx=(su-rb.x)/max(rb.y-rb.x,1e-3),qy=(fy-rb.z)/max(rb.w-rb.z,1e-3);
            float c=windowSeed(floor(sw)+9001.,rId),cs=roomNib(c,1.),cm=roomNib(c,16.),cloth=0.;
            if(rk==0){
              float side=cs<5.?0.:cs<12.?.1+.03*mod(cm,6.):cs<14.?.34+.01*mod(cm,6.):0.;
              cloth=side>0.?max(step(qx,side),step(1.-side,qx)):0.;
              if(cs>=14.)cloth=step(1.-(.2+.03*mod(cm,8.)),qy);
            }else if(rk==2&&cs>=6.)cloth=step(1.-(.12+.04*mod(cm,9.)),qy)*(.82+.18*step(.3,fract(qy*16.)));
            vec3 clothC=uRoomCloth[rk*8+int(roomNib(c,256.))%8];
            // Day: what the room shows, darker inside and towards the back. Night: the glow takes the lamp's pattern.
            vec3 roomDay=alb*mix(${f(DIM.front)},${f(DIM.back)},clamp(h.z,0.,1.));
            vec3 lampAt=h-vec3(.5,.96,.5);float fall=1./(1.+4.*dot(lampAt,lampAt));
            vec3 roomNight=alb*(.5+1.9*fall)*1.5+lamp*1.2;
            if(cloth>0.){float fold=.88+.12*step(.5,fract(qx*10.));roomDay=mix(roomDay,clothC*.62*fold,cloth);roomNight=mix(roomNight,clothC*1.15*fold,cloth);}
            float rCos=abs(dot(V,N)),rBase=rk==2?${f(FRESNEL.office)}:${f(FRESNEL.base)},refl=rBase+(1.-rBase)*pow(1.-rCos,${f(FRESNEL.power)});
            float show=rGlass*rFade;
            // A shop of a known kind: the goods painted on the glass for afar give way to its own.
            // B1245: and so does the orange paint of a "lit" pane, which by day hid the room it stood for.
            if((goods>3&&rk>2)||diffuseColor.r>diffuseColor.b){diffuseColor.rgb=mix(diffuseColor.rgb,${n3(PANE_TONE)},show);roomPainted=mix(roomPainted,.36,show);}
            diffuseColor.rgb=mix(diffuseColor.rgb,roomDay,show*(1.-refl));
            roomGlow=mix(vec3(1.),roomNight,show*(1.-.5*refl));
          }
        }
      }`
  return {head,body}
}
