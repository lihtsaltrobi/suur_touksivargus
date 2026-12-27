import {edge as wallEdge,registerWalls} from './occlusion.js'
import {T} from './art.js'
import {vertexNormals} from './vertex-normals.js'
import {late,finish} from './build-steps.js'
import {snowy} from './winter.js'
import {maskFor,glowing} from './lit-windows.js'
import {own,facadeRows} from './night-rules.js'
import {roomRows,roomWith,goodsOf} from './room-rules.js'
import {STRIP,publicKind,stairGable} from './housing-rules.js'
import {hipped,inset} from './townhouse-rules.js'
import {within} from './roadway.js'
import {PASS,openings,open,pierced,lining} from './underpass-rules.js'
import {grimy} from './grime.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {worn} from './wear.js'
import {wallKind,code as wearCode} from './wear-rules.js'
import {seedOf} from './material-variety-rules.js'
import {strength} from './grime-rules.js'
import {relieved} from './relief.js'
import {FACADE} from './relief-rules.js'
import {blankPlan,oldTown as inOldTown,GABLE} from './gable-rules.js'
import {kitFor,clearOfPlaces,MOST,pairShift} from './facade-kits-rules.js'
import {wallDetails,houseDetails,balconyColumn,coping,roofVents,chimney,sidesOf} from './facade-details.js'
import {houseUtilities,roofUtilities} from './utilities.js'
import {houseStories} from './story-props.js'
import {frontsOn,shopDoors} from './shop-place-rules.js'
import {shopSigns,boxSign} from './shop-signs.js'
import {skirtBottom,PLINTH} from './contact-rules.js'
import {paper,brief} from './paper.js'
import {Pile,floats,indexed} from './piles.js'

// B1456: churches get stone walls with tall arched windows (strip 16) under a steep dark roof, never balconies.
export const churchKinds=new Set(['church','cathedral','chapel'])
const homeKinds=new Set(['apartments','residential','dormitory','house','detached'])
export const STRIPS=29 // B1444: 17-28 are the housing types' walls (housing-rules.js STRIP); B1609: 27 the farm building's; B1793: 28 a school's
// The general styles that look like homes: balconies (5, 13) or flower boxes (1, 8, 9).
export const homeStyles=new Set([1,5,8,9,13])
export function architecture(line,h,address){
  const [x,z]=line[0],seed=Math.abs(Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663))
  const kind=address?.[4],material=address?.[5],use=address?.[6]
  const oldTown=inOldTown(x,z)
  let style=[0,1,2,3,5,8,9,10,11][seed%9]
  if(churchKinds.has(kind))return {style:16,shop:false,roof:7,pitched:true,church:true}
  // B1279: a building=service or power one is a transformer house, in the works' cladding (utilities.js adds its sign).
  if(kind==='industrial'||kind==='warehouse'||kind==='garage'||kind==='service'||kind==='power')style=12
  // B1540: a high block of flats keeps the look (and the evening lights) of a home, not an office's.
  else if(kind==='office'||material==='glass'||h>30&&!homeKinds.has(kind))style=4
  else if(material==='wood')style=8+seed%2
  else if(material==='brick')style=0
  else if(oldTown)style=10+seed%2
  else if(kind==='apartments'||material==='concrete'||h>=15)style=seed%2?5:13
  else if(kind==='house'||kind==='detached')style=[0,1,3,8,9][seed%5]
  // B1902: a shop front only where the map has a shop in the house (shop-place-rules.js), or its tag says it is one. A
  // commercial house and one untagged house in five had them along every wall, so flats stood over rows of made-up shops.
  const shop=kind==='retail'||!!use?.shops?.length&&!['teach','works'].includes(use.kind)
  const was=style
  // B1786, B1793: no balconies and flower boxes on a works, an office, a shop or a school.
  if(homeStyles.has(style)&&material!=='wood'&&publicKind(kind,use)){
    if(use?.kind==='works'||/^(garages|hangar|parking)$/.test(kind))style=12
    else if(use?.kind==='office'||h>=15&&use?.kind!=='teach'&&!/^(school|university|college|hospital|kindergarten)$/.test(kind))style=4
    else style=[0,2,3][seed%3]
  }
  return {style,shop,roof:oldTown?14:[14,15,7][seed%3],pitched:h>=4&&h<15&&![4,5,12,13].includes(was)&&![4,12].includes(style)&&seed%5!==0}
}

// Use a ridge only on a near-rectangular plan. Sample the same two
// slopes for the character's feet; complex footprints keep their flat roof.
// B1444: lift is the measured rise (LoD2: the top over the eaves), else it follows the width.
export function pitchedRoof(points,h,top,steep=false,lift){
  if(points.length!==4)return
  let [a,b,c,d]=points
  if(a.distanceTo(b)>a.distanceTo(d))[a,b,c,d]=[b,c,d,a]
  const width=a.distanceTo(b),length=a.distanceTo(d)
  if(width<4||length>50||a.clone().add(c).sub(b).sub(d).length()>.24)return
  const dx=(b.x-a.x)/width,dz=(b.y-a.y)/width
  if(Math.abs((d.x-a.x)*dx+(d.y-a.y)*dz)>.2)return
  const rise=lift??(steep?Math.min(width*.4,h*.4):Math.min(width*.17,2.7,h*.29))
  const left=a.clone().lerp(b,.5),right=c.clone().lerp(d,.5)
  const height=(x,z)=>top-rise*Math.min(1,Math.abs((x-left.x)*dx+(z-left.y)*dz)*2/width)
  return {height,eaves:top-rise,triangles:[[a,b,left],[d,c,right],[a,left,d],[left,right,d],[b,c,left],[left,c,right]]}
}

// Each strip repeats horizontally. The window count follows the wall length,
// so a corner always lands between two windows. One shared atlas for all tiles.
function streetAtlas(){
  const c=paper(512,STRIPS*128),light=maskFor(c) // B1224: where the glass is
  paintStreet(c,light)
  const map=new T.CanvasTexture(c),glow=light.texture();map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  brief([map,glow],()=>{light.blank();paintStreet(c,light)}) // B1982
  return glowing(snowy(new T.MeshStandardMaterial({map,side:T.DoubleSide,flatShading:true,vertexColors:true}),'roof'),glow,facadeRows(STRIPS),roomRows(STRIPS),6) // B891: snow on roofs; B1282: rooms
}
function paintStreet(c,light){
  const ctx=c.getContext('2d')
  // B1229: what is painted over the bare wall (frames, sills, shutters, not the courses, seams and shades, which are
  // see-through or as wide as the strip) keeps the wall's relief off it.
  function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);if(w<512&&(typeof color!=='string'||color.length===7))light.cover(x,y,w,h)}
  function flowers(x,y){
    rect('#4c433b',x-24,y,48,11)
    rect('#b85436',x-23,y,46,8)
    rect('#e27742',x-25,y-1,50,4)
    for(let i=0;i<7;i++){
      const dx=x-21+i*7,dy=y-7-5*(i%3)
      rect(i%2?'#386435':'#6a8a32',dx-4,dy,9,y-dy)
      rect(i%2?'#ffc033':'#ff5740',dx-2,dy-3,6,6)
    }
  }
  // B1713: the ring round the glass a mid grey-blue and the glass itself lighter (it mirrors the sky), so a wall of
  // windows is a quiet rhythm and not a grid of black holes; the shop's warm glass at street level keeps its depth.
  function glass(x,y,w,h,warm){
    rect('#fff4dd',x-6,y-6,w+12,h+16)
    rect(warm?'#2c3044':'#596577',x-6,y-7,w+12,h+13)
    const grad=ctx.createLinearGradient(x,y,x+w/3,y+h)
    grad.addColorStop(0,warm?'#b67048':'#3f5d7c')
    grad.addColorStop(.57,warm?'#ffd389':'#7d9dbb')
    grad.addColorStop(1,warm?'#614454':'#48657f')
    rect(grad,x,y,w,h)
    ctx.fillStyle='#fffbfe29'
    ctx.beginPath();ctx.moveTo(x+w*.6,y);ctx.lineTo(x+w,y);ctx.lineTo(x,y+h);ctx.lineTo(x,y+h*.63);ctx.fill()
    if(warm){
      rect('#663845',x+w*.74,y,2,h*.33)
      rect('#ffce61',x+w*.74-6,y+h*.29,14,7)
      rect('#fff8c4',x+w*.74-3,y+h*.29+6,8,4)
    }else{
      // Reflections of neighbouring roof lines behind the glass.
      for(let j=0;j<6;j++){
        const dy=h*(.12+((j*7+Math.round(x))%5)*.043)
        rect('#0c284830',x+j*w/6,y+h-dy,w/6,dy)
      }
    }
    rect(warm?'#322e41':'#56596a',x,y+h*.31,w,5)
    rect(warm?'#252538':'#4d5062',x+w*.48,y,5,h)
    rect('#101d3c38',x,y,w,9);rect('#0f234428',x,y,5,h)
    light.pane(x,y,w,h,[[x,y+h*.31,w,5],[x+w*.48,y,5,h]])
  }
  for(let strip=0;strip<STRIPS;strip++){
    ctx.save();ctx.translate(0,strip*128);light.g.save();light.g.translate(0,strip*128)
    // B1713: the red and green roofs (14, 15) in the palette's terracotta and copper (docs/art-direction.md).
    const color=['#ce7760','#ede0bb','#98bdb3','#e6b461','#8da6c2','#d3c3b4','#676477','#52586e',
      '#5d9393','#c37352','#f4bd8d','#ebdda6','#9aabb5','#c6cdc0','#b8523a','#5f9a83','#ddd5c3',
      '#f3f1ec','#eeeeea','#ebe9e4','#f6f3ec','#efede8','#eeebe4','#f6f3ec','#f5f3ee','#3d4044','#59636b','#f1efe9','#f2f0ea'][strip]
    rect(color,0,0,512,128)
    // B1713: courses, ribs and seams at most a few per cent apart in value, so they do not shimmer far off.
    if(strip===8||strip===9||strip===0)for(let y=0;y<128;y+=8){
      rect('#311f3416',0,y,512,1)
      if(!strip)for(let x=y%16?0:12;x<512;x+=24)rect('#ffe7c326',x,y,1,8)
    }
    if(strip===12)for(let x=0;x<512;x+=13)rect('#19293c22',x,0,3,128)
    // A panel seam every other bay, with the balconies: two bays read as one unit.
    if(strip===13||strip===5)for(let x=0;x<512;x+=256)rect('#28375150',x,0,4,128)
    if(strip===5||strip===13){
      rect('#45374230',0,1,512,6)
      rect('#fff4d6a0',0,7,512,3)
      rect('#352b3d40',0,113,512,9)
      rect('#fff6dea0',0,114,512,3)
    }
    if(strip===10||strip===11)rect('#fff4cf',0,10,512,7)
    // Church: limestone courses and one tall round-arched window a bay, leaded in small panes.
    if(strip===16){
      for(let y=0;y<128;y+=10){rect('#b9ae9840',0,y,512,1);for(let x=(y/10%2)*20;x<512;x+=40)rect('#b9ae9833',x,y,1,10)}
      for(let i=0;i<4;i++){
        const x=i*128+64,arch=(r,top,bottom)=>{ctx.beginPath();ctx.moveTo(x-r,bottom);ctx.lineTo(x-r,top+r);ctx.arc(x,top+r,r,Math.PI,0);ctx.lineTo(x+r,bottom);ctx.fill()}
        ctx.fillStyle='#bfb49c';arch(21,10,118)
        ctx.fillStyle='#2c3644';arch(15,17,112)
        for(let y=40;y<112;y+=12)rect('#7b8590',x-15,y,30,1)
        rect('#7b8590',x-1,30,2,82)
        light.pane(x-15,32,30,80,[[x-1,32,2,80]])
        rect('#cfc6b0',x-24,112,48,5)
      }
    }
    if(strip===4)officeStrip(rect,light,ctx)
    if(strip===6)shopStrip(rect,light,glass)
    else if(strip!==7&&strip!==4&&strip<14)for(let i=0;i<4;i++){
      // B1713: a paired strip's window stands off the bay's middle (facade-kits-rules.js PAIR), its frame with it.
      const x=i*128,w=[64,54,76,45,115,84,104,0,51,59,38,47,94,83][strip],dx=pairShift(strip,i)
      const y=strip===12?30:25,h=strip===12?32:strip>=10?81:69
      const left=x+64-w/2+dx
      rect('#38213e22',left-7,y-7,w+20,h+20)
      glass(left,y,w,h,i===2&&strip%2)
      rect('#47345330',left-8,y+h+11,w+20,5)
      rect('#fff4da',left-9,y+h+5,w+18,6)
      if(strip===8||strip===9)for(const edge of [x+9+dx,x+100+dx]){
        rect('#f6e5bb',edge,y-5,19,h+10)
        for(let l=0;l<h;l+=7)rect('#a4746a',edge+3,y+l,13,4)
      }
      if(strip===10||strip===11){
        rect('#fff4cf',left-13,y-8,w+26,7);rect('#fff4cf',x+57+dx,y-14,14,18)
      }
      if((strip===5||strip===13)&&i%2){
        rect('#393c51',x+6,76,116,39)
        rect(strip===5?'#d39966':'#5399b4',x+8,80,112,30)
        rect('#ffffff65',x+8,81,112,4)
        rect('#152c4566',x+8,101,112,9)
        for(let j=12;j<118;j+=26)rect('#383048',x+j,78,3,34)
        rect('#f6ecd4',x+4,74,120,4);light.dark([x+4,74,120,41])
        if(i===1)flowers(x+42,80)
      }
      if((strip===8||strip===9||strip===1)&&i===2)flowers(x+64+dx,94)
    }
    if(strip>=17)housingStrip(strip,rect,light,ctx)
    // B1713: the shadow under each floor slab and the light floor line weaker, so the storeys do not stack up as
    // hard bands; the plinth and shop fronts carry the street level instead.
    const shade=ctx.createLinearGradient(0,0,0,128)
    shade.addColorStop(0,'#1b2b5534');shade.addColorStop(.21,'#29355100')
    shade.addColorStop(.96,'#fff6d600');shade.addColorStop(1,'#fff7dd48')
    rect(shade,0,0,512,128)
    ctx.restore();light.g.restore()
  }
}
// B1713: the shop front (strip 6), four bays unlike each other so a row of shops reads as separate addresses: a wide
// window of goods, a glazed door beside a narrow window, a wide window with its blind up, a smaller window in a
// pier. A dark kick plate along the foot; the striped band at the top is neutral white and grey, since the awnings
// over it take each shop's own colour from their vertex tint (canopy()).
function shopStrip(rect,light,glass){
  const goods=(x,w,i)=>{
    for(let j=0;j<2;j++){
      rect('#372734',x,81+j*17,w,4);light.dark([x,81+j*17,w,4])
      for(let k=0;k<Math.floor(w/12);k++)rect(['#ffd576','#db6548','#e6a544','#8fb07a'][(i+j+k)%4],x+2+12*k,71+j*17,9,10)
    }
  }
  const pane=(x,y,w,h,warm)=>{
    rect('#38213e33',x-7,y-7,w+20,h+20);glass(x,y,w,h,warm)
    rect('#47345340',x-8,y+h+11,w+20,5);rect('#e9dcc2',x-9,y+h+5,w+18,6)
  }
  for(let i=0;i<4;i++){
    const x=i*128
    if(i===0){pane(x+12,22,104,90,1);goods(x+14,100,i)}
    if(i===1){
      // The door: a dark frame, glass over a kick panel, a lamp over it.
      rect('#2a2430',x+14,24,46,104);glass(x+20,30,34,64,0);rect('#3a3240',x+20,98,34,26);rect('#c9a24a',x+48,96,3,8)
      rect('#ffe5a0',x+31,22,12,5)
      pane(x+74,34,42,66,1)
    }
    if(i===2){pane(x+12,26,104,84,0);rect('#cfc8b8',x+12,26,104,14);light.dark([x+12,26,104,14]);goods(x+20,88,i)}
    if(i===3){rect('#00000014',x,19,128,109);pane(x+32,36,64,60,1)}
    if(i===0||i===2){rect('#ffe5a0',x+18,32,14,6);rect('#ffe5a0',x+96,32,14,6)}
    rect('#32283b',x,0,128,19)
    for(let k=0;k<8;k++)rect(k%2?'#d6d6d6':'#ffffff',x+16*k,3,16,14)
    rect('#3a3240',x,120,128,8)
  }
}
// B1540: the office and high-rise wall (strip 4): two windows a bay between light piers and a dark spandrel panel
// at each floor slab, so a tower reads as rows and columns of windows from afar. Some have their blinds half down.
// B1713: the spandrel, frames and blinds a few steps nearer the wall and the glass in value, and the piers' light
// and shade only every other bay, where the fins stand (facade-details.js): a tower is larger units, not a grid.
function officeStrip(rect,light,g){
  rect('#c3cfda',0,0,512,128)
  for(let i=0;i<4;i++){
    const x=i*128
    rect('#71839a',x,94,128,34);rect('#ffffff1e',x,94,128,2);rect('#00000020',x,126,128,2)
    if(i%2===0)rect('#0000001c',x,0,4,94);else rect('#ffffff26',x+124,0,4,94)
    for(let k=0;k<2;k++){
      const wx=x+11+k*57,wy=9,ww=49,wh=79
      rect('#5d6b7b',wx-3,wy-3,ww+6,wh+6)
      const grad=g.createLinearGradient(wx,wy,wx+ww*.5,wy+wh);grad.addColorStop(0,'#a9c5dc');grad.addColorStop(.45,'#5e83a6');grad.addColorStop(1,'#48698a')
      rect(grad,wx,wy,ww,wh)
      g.fillStyle='#ffffff1c';g.beginPath();g.moveTo(wx+ww*.55,wy);g.lineTo(wx+ww,wy);g.lineTo(wx+ww*.2,wy+wh);g.lineTo(wx,wy+wh);g.lineTo(wx,wy+wh*.7);g.fill()
      if((i*2+k)%5===1)rect('#adb8c2',wx,wy,ww,24+(i*7%3)*9)
      rect('#5d6b7b',wx,wy+wh*.62,ww,3)
      light.pane(wx,wy,ww,wh,[[wx,wy+wh*.62,ww,3]])
    }
  }
}
// B1444: one storey of a housing type's wall, four bays of 128 px (3.3 m each), drawn pale where facades.js tints it.
function housingStrip(strip,rect,light,g){
  // A window: frame, glass darker at the bottom, its bars; registered for the night lights.
  const pane=(x,y,w,h,frame,bars)=>{
    rect(frame,x-4,y-4,w+8,h+8)
    const grad=g.createLinearGradient(x,y,x+w*.3,y+h);grad.addColorStop(0,'#8ba5ba');grad.addColorStop(.5,'#4c6379');grad.addColorStop(1,'#5a7188')
    rect(grad,x,y,w,h)
    rect('#ffffff1f',x+2,y+2,w*.35,h*.25)
    for(const b of bars)rect(frame,...b)
    light.pane(x,y,w,h,bars)
  }
  const sill=(x,y,w,c='#d9d6cf')=>rect(c,x-6,y,w+12,5)
  const courses=(step,c)=>{for(let y=0;y<128;y+=step)rect(c,0,y,512,1)}
  for(let i=0;i<4;i++){
    const x=i*128
    if(strip===STRIP.brick5){
      // Silicate brick: faint courses, one small two-sash window with a vent pane a bay.
      if(!i)courses(4,'#00000010')
      pane(x+38,32,52,60,'#f7f5f0',[[x+62,32,4,60],[x+38,52,24,3]])
      sill(x+38,96,52,'#c9c6bf')
    }
    if(strip===STRIP.panel9){
      // Large panels: a seam at every bay and at the floor, one window a panel, the panels a shade apart.
      rect(i%2?'#00000009':'#ffffff10',x,0,128,128)
      // B1540: the panel under the windows a shade darker and the reveal's shadow, so the rows read from afar.
      rect('#00000012',x,98,128,26);rect('#ffffff22',x,98,128,2)
      rect('#00000026',x+24,27,80,4);rect('#0000001a',x+24,31,4,62)
      // B1713: the seams every other bay, with the panels' own shade: two panels read as one unit.
      if(i%2===0)rect('#5b5f6440',x,0,3,128);rect('#5b5f6430',0,124,512,4)
      pane(x+30,34,68,56,'#f2f1ee',[[x+62,34,4,56],[x+30,54,32,3]])
      sill(x+30,94,68,'#b8bab9')
    }
    if(strip===STRIP.balcony){
      // A balcony front: a ribbed sheet under a rail cap, the slab edge below.
      for(let k=4;k<124;k+=7)rect('#0000001a',x+k,14,3,100)
      rect('#ffffff',x,4,128,10);rect('#7a7d80',x,114,128,14)
      rect('#00000040',x,0,2,128);rect('#00000040',x+126,0,2,128)
    }
    if(strip===STRIP.boards||strip===STRIP.battens){
      // Weatherboarding, across (Tallinna maja) or upright with battens (a small house), and a tall framed window.
      if(!i)if(strip===STRIP.boards){for(let y=0;y<128;y+=7){rect('#00000016',0,y,512,1);rect('#ffffff1c',0,y+1,512,1)}}
      else for(let k=0;k<512;k+=10)rect('#00000016',k,0,2,128)
      rect('#fbfaf6',x+33,18,62,92);rect('#fbfaf6',x+27,14,74,8)
      pane(x+40,26,48,74,'#fbfaf6',[[x+62,26,4,74],[x+40,50,48,3],[x+40,74,48,3]])
      sill(x+36,102,56,'#f0ede6')
      if(strip===STRIP.boards&&!i)rect('#00000028',0,0,4,128)
    }
    if(strip===STRIP.stoneGround||strip===STRIP.stair){
      // Rubble limestone under plaster: uneven courses; the ground floor's windows, the tower's narrow one between floors.
      for(let y=0,k=0;y<128;y+=11,k++)for(let u=(k*37+i*53)%30-30;u<128;u+=22+(u*7+k)%14)rect('#0000000e',x+u,y,1,11)
      courses(11,'#0000000c')
      if(strip===STRIP.stoneGround){pane(x+42,30,44,58,'#f3f1ea',[[x+62,30,4,58],[x+42,50,44,3]]);sill(x+42,92,44,'#cbc6ba')}
      else{pane(x+52,52,24,46,'#e9e5dc',[[x+52,72,24,3]]);rect('#cbc6ba',x+48,102,32,4)}
    }
    if(strip===STRIP.plaster30){
      // Smooth plaster, a wide three-pane window, a groove band at the floor line.
      rect('#00000012',0,120,512,2);rect('#ffffff30',0,122,512,2)
      pane(x+18,40,92,50,'#f8f7f3',[[x+46,40,3,50],[x+79,40,3,50],[x+18,56,92,2]])
      sill(x+18,94,92,'#d2d0ca')
    }
    if(strip===STRIP.cladding){
      // Dark cladding in long boards, a floor-to-ceiling window every other bay and a narrow one between.
      for(let k=0;k<128;k+=9)rect('#ffffff0c',x,k,128,1)
      if(i%2)pane(x+16,12,96,104,'#26282b',[[x+62,12,4,104]])
      else{pane(x+46,12,36,104,'#26282b',[]);for(let k=4;k<128;k+=12)if(k<40||k>88)rect('#a07c5a40',x+k,0,6,128)}
    }
    if(strip===STRIP.barn){
      // B1609: a cowshed's silicate brick, a small high window in every other bay and a dark plinth.
      if(!i){courses(5,'#0000000d');rect('#00000024',0,112,512,16)}
      if(i%2===0){pane(x+40,22,48,26,'#f2f0ea',[[x+62,22,4,26]]);sill(x+40,50,48,'#c9c6bf')}
    }
    if(strip===STRIP.ribbon){
      // B1793: a school's window band: glass from bay to bay between slim mullions, plain spandrels over and under it.
      rect('#00000010',x,110,128,2);if(i%2===0)rect('#0000000d',x,96,2,32)
      rect('#e9e7e1',x,29,128,68)
      const grad=g.createLinearGradient(x,34,x+40,92);grad.addColorStop(0,'#9db6c9');grad.addColorStop(.5,'#56708a');grad.addColorStop(1,'#647d93')
      rect(grad,x,34,128,58);light.pane(x,34,128,58,[[x,34,4,58],[x+32,34,3,58],[x+64,34,4,58],[x+96,34,3,58],[x,52,128,3]])
      for(const [k,w] of [[0,4],[32,3],[64,4],[96,3]])rect('#e9e7e1',x+k,34,w,58)
      rect('#e9e7e1',x,52,128,3);rect('#bdbab2',x,97,128,4)
    }
    if(strip===STRIP.curtain){
      // A glass curtain wall: mullions every 32 px, a dark spandrel at the floor slab.
      const grad=g.createLinearGradient(x,0,x+128,128);grad.addColorStop(0,'#9bb8cd');grad.addColorStop(.6,'#56728a');grad.addColorStop(1,'#6e8da4')
      rect(grad,x,0,128,108);light.pane(x,0,128,108,[[x,0,3,108],[x+32,0,3,108],[x+64,0,3,108],[x+96,0,3,108]])
      for(let k=0;k<128;k+=32)rect('#4b535c',x+k,0,3,108)
      rect('#56606b',x,108,128,20);rect('#ffffff18',x,108,128,2)
    }
  }
}
let material
// B1713: the awnings' colours (art-direction.md palette: terracotta, copper, slate, ochre plaster, blue-grey, cream),
// linear like the vertex tints; and the street level's shade under the plainer floors over it.
const AWNINGS=['#b8523a','#5f9a83','#4a4f55','#dca684','#adc2cf','#efe6d2'].map(c=>new T.Color(c).toArray())
export const BASE=[.76,.74,.72]
const unitHash=(h,j)=>{let x=Math.imul(h^Math.imul(j+1,0x9e3779b1),0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);return (x^x>>>16)>>>0}
// B960: kits collects the 3D parts of the walls (facade-kits.js); without it (the tests) the walls stay flat.
export function facades(kits=null){
  const xyz=new Pile(),uv=new Pile(),indices=new Pile(),tones=new Pile(),rooms=new Pile(),edges=[],dirt=new Pile(),seeds=new Pile(),wears=new Pile() // B1982: piles.js
  // B1617: the blank ends of the house added last (gable-rules.js): [{a, b, low, high}], for its wall adverts.
  let blank=[],last=null
  const white=[1,1,1],dim=[.48,.57,.72]
  // B1243: the grime at a wall's foot (grime.js): the house's ground height and the wall's strength; near(x,z) gives
  // metres to the nearest street (city.js), Infinity until it is known.
  // B1284: ground(x,z) the ground's height (city.js), so the grime and the plinth's foot follow a slope; null in tests.
  let foot=0,grime=0,near=()=>Infinity,ground=null
  // B1964: the metres from a point to the nearest carriageway, and what a walker stands on there (given a height near it).
  let space=()=>Infinity,footing=null
  // B1238: the house's own seed (material-variety-rules.js): its tone, wear and gloss, its roof's and its parts'.
  let seed=0
  // B1234: the house's kind of wear (wear-rules.js), the top of its walls (the eaves, or a parapet's top) and whether
  // the storey being drawn has another over it, whose rain streaks run on down into it.
  let wearKind=0,wearTop=0,wearAbove=false
  // B960: the outward normal [nx, nz] of the walls being drawn, null where the details are not wanted; skip(k, low)
  // the bays a stairwell or gate takes; free(x, z, n) whether a door of ours may stand there (facade-details.js).
  let facing=null,skip=null,free=null
  // B1713: whole bays the texture of the wall being drawn starts on (a shop front: each house its own first bay).
  let shift=0
  // B1281: the bays of the house's shop fronts, each a quad of its own [its first corner, wall, x, z of its middle], so its
  // window can show what the sign over it sells (sold(), once shop-signs.js has hung them).
  let front=-1
  const bayed=[]
  function sold(i,sign,x,z,half){
    const g=goodsOf(sign)
    if(g)for(const [n,wall,bx,bz] of bayed)if(wall===i&&Math.hypot(bx-x,bz-z)<=half+.05)for(let k=0;k<4;k++)rooms.a[n+k]=roomWith(Math.floor(rooms.a[n+k]),g)
  }
  // A wall quad of strip, bays wide; tint multiplies the texture, the street level of a base wall is shaded cool.
  // v0..v1 is the part of the storey drawn (a parapet takes only the plain top of it).
  function wall(a,b,low,high,strip,bays,base=false,tint=white,v0=0,v1=1,lit=true){
    const top=1-(strip+.02+.96*v0)/STRIPS,bottom=1-(strip+.02+.96*v1)/STRIPS
    const room=lit?1+Math.floor(own(a[0]+b[0]+low*.37,a[1]+b[1])*900):0
    const fa=ground?ground(a[0],a[1]):foot,fb=ground?ground(b[0],b[1]):foot
    const X=b[0]-a[0],Z=b[1]-a[1],wide=Math.sqrt(X*X+Z*Z),wc=wearCode(wearKind,bays,v0===0&&v1===1,wearAbove),parts=strip===6&&front>=0&&Number.isInteger(bays)?bays:1
    for(let q=0;q<parts;q++){
      const s=q/parts,e=(q+1)/parts,n=xyz.length/3,ax=a[0]+(b[0]-a[0])*s,az=a[1]+(b[1]-a[1])*s,bx=a[0]+(b[0]-a[0])*e,bz=a[1]+(b[1]-a[1])*e
      xyz.push(ax,low,az);xyz.push(bx,low,bz);xyz.push(ax,high,az);xyz.push(bx,high,bz)
      // Cool occlusion at street level fades out towards the first floor.
      for(let i=0;i<4;i++)if(base&&i<2)tones.push(dim[0]*tint[0],dim[1]*tint[1],dim[2]*tint[2]);else tones.three(tint)
      const u0=shift+bays/4*s,u1=shift+bays/4*e,f0=fa+(fb-fa)*s,f1=fa+(fb-fa)*e
      uv.push(u0,bottom,u1,bottom);uv.push(u0,top,u1,top);rooms.push(room,room,room,room)
      dirt.push(f0,grime,f1,grime);dirt.push(f0,grime,f1,grime);seeds.push(seed,seed,seed,seed)
      for(let i=0;i<4;i++)wears.push(wearTop,wc,(i&1?e:s)*wide)
      indices.push(n,n+2,n+1);indices.push(n+1,n+2,n+3)
      if(front>=0&&strip===6)bayed.push([n,front,(ax+bx)/2,(az+bz)/2])
    }
    if(kits&&facing&&lit&&v0===0&&v1===1){kits.house(foot,grime,seed);wallDetails(kits,{a,b,low,high,strip,bays,n:facing,tint,foot,skip,free})}
  }
  // B1751: the same wall with the openings of a street under the house in it (cuts, underpass-rules.js openings()) up to
  // the height top: whole bays stand beside them, and what is left up to the opening and over it is plain wall.
  function openWall(cuts,top,a,b,low,high,strip,bays,base=false,tint=white,v0=0,v1=1,lit=true,plain=strip){
    if(!cuts?.length||low>=top)return wall(a,b,low,high,strip,bays,base,tint,v0,v1,lit)
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),at=u=>[a[0]+(b[0]-a[0])*u/len,a[1]+(b[1]-a[1])*u/len],was=[shift,skip]
    for(const q of pierced(len,bays,cuts)){
      if(q.bays){
        shift=was[0]+q.from%4/4;skip=was[1]&&((k,l)=>was[1](k+q.from,l))
        wall(at(q.u0),at(q.u1),low,high,strip,q.bays,base,tint,v0,v1,lit);[shift,skip]=was
      }else{
        const foot=q.open?top:low
        if(foot<high-.01)wall(at(q.u0),at(q.u1),foot,high,plain,.5,base&&!q.open,tint,...(v1-v0<1?[v0,v1]:GABLE.band),false)
      }
    }
  }
  // A flat face of the roof strip (plain colour) through four corners [x,y,z].
  // B1713: wound to face the sky whatever order the corners come in. A roof wound downwards got a normal pointing
  // into the house, so the shadow's normal offset sampled below the roof itself (acne: a fine diagonal moiré that
  // shimmered as the camera moved) and the snow and wet shaders took it for an underside.
  function face(strip,tint,...corners){
    const n=xyz.length/3,[p,q,r]=corners
    if((q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])<0)corners.reverse()
    for(const p of corners){xyz.three(p);uv.push(.5,1-(strip+.5)/STRIPS);tones.three(tint);rooms.push(0);dirt.push(0,0);seeds.push(seed);wears.push(0,0,0)}
    indices.push(n,n+1,n+2);if(corners.length===4)indices.push(n,n+2,n+3)
  }
  // A projecting canopy and front valance. Reuse the striped border of
  // the shop texture so all awnings stay in the shared building draw.
  // B1713: not one awning the length of the house but its shops' own: units of one to three bays, a narrow gap
  // between them, now and then a bay left bare (a door between shops), each unit in its own colour from the palette
  // (the stripes are white and grey; the vertex tint colours them). A short front is one shop in one colour.
  function canopy(a,b,top,width,bays,side){
    const dx=(b[1]-a[1])*side*.67/width,dz=(a[0]-b[0])*side*.67/width,h=Math.floor(seed*1e6)
    const at=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],gap=.25/width
    const one=bays<=4&&h%3===0,c=h%AWNINGS.length,step=1+Math.floor(h/7)%(AWNINGS.length-1)
    for(let k=0,j=0;k<bays;j++){
      const r=unitHash(h,j),len=one?bays:Math.min(bays-k,1+r%3)
      // A bare bay between two shops, never at the ends.
      const bare=!one&&j>0&&len===1&&k+1<bays&&(r>>>4)%3===0
      if(!bare){
        const p=at(k/bays+(k?gap:0)),q=at((k+len)/bays-(k+len<bays?gap:0)),tint=AWNINGS[one?c:(c+j*step)%AWNINGS.length]
        const n=xyz.length/3
        for(const [offset,drop,v,light] of [[0,0,.03,1],[1,.31,.095,.93],[1,.49,.125,.7]]){
          for(const e of [p,q]){
            xyz.push(e[0]+dx*offset,top-drop,e[1]+dz*offset)
            uv.push(e===p?0:len/4,1-(6+v)/STRIPS)
            tones.push(light*tint[0],light*tint[1],light*tint[2]);rooms.push(0);dirt.push(0,0);seeds.push(seed);wears.push(0,0,0)
          }
        }
        for(const i of [n,n+2]){indices.push(i,i+2,i+1);indices.push(i+1,i+2,i+3)}
      }
      k+=len
    }
  }
  // Roof triangles over a ring at height y (flat), with its courtyards.
  // B1732: each corner once. The source often has a ring's first corner twice, and with a courtyard the triangles then
  // left slits in the roof or lay over the yard.
  const once=l=>l.filter((p,i)=>!p.equals(l[i?i-1:l.length-1]))
  function flatRoof(points,yards,y,strip,tint=white){
    points=once(points);yards=yards.map(once)
    const all=[...points,...yards.flat()]
    for(const tri of T.ShapeUtils.triangulateShape(points,yards))face(strip,tint,...tri.map(i=>[all[i].x,y,all[i].y]))
  }
  // B1444: a hipped roof over a plan of any shape (townhouse-rules.js hipped): slopes from the eaves at y to a
  // flat top; null where the plan gives none. Returns the roof's height at a point.
  function hipRoof(line,y,rise,strip,tint){
    const hip=hipped(line,rise,{tols:[.5,1.5],step:.25})
    if(!hip)return null
    const {ring,inner,owner,d,k}=hip,top=y+hip.top,n=ring.length-1
    for(let i=1;i<ring.length;i++){
      const p=[ring[i-1][0],y,ring[i-1][1]],q=[ring[i][0],y,ring[i][1]],r=inner[owner[i%n]],s=inner[owner[i-1]]
      if(owner[i%n]===owner[i-1])face(strip,tint,p,q,[s[0],top,s[1]])
      else face(strip,tint,p,q,[r[0],top,r[1]],[s[0],top,s[1]])
    }
    flatRoof(inner.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)),[],top,strip,tint)
    if(ring!==line)flatRoof(line.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)),[],y-.05,strip,tint)
    return (x,z)=>y+(within(ring,x,z)?Math.min(edgeDistance(ring,x,z),d)*k:0)
  }
  // B1964: half a gable's triangle over a wall's top, from its foot at a up to the ridge over b, in the plain part of strip.
  function gableWall(a,b,low,high,strip,tint){
    const n=xyz.length/3,v=k=>1-(strip+.02+.96*GABLE.band[k])/STRIPS,wide=Math.hypot(b[0]-a[0],b[1]-a[1])
    xyz.push(a[0],low,a[1]);xyz.push(b[0],low,b[1]);xyz.push(b[0],high,b[1]);uv.push(0,v(1),.125,v(1));uv.push(.125,v(0))
    for(let k=0;k<3;k++){tones.three(tint);rooms.push(0);dirt.push(foot,grime);seeds.push(seed);wears.push(high,wearCode(wearKind,1,false,false),k?wide:0)}
    indices.push(n,n+1,n+2)
  }
  // A box of walls (no floor) from low to high on the ground plan a,b,c,d, each face one bay of strip.
  function boxWalls(corners,low,high,strip,tint,v0=0,v1=1,details=false){
    const cx=corners.reduce((s,p)=>s+p[0],0)/4,cz=corners.reduce((s,p)=>s+p[1],0)/4
    for(let i=0;i<4;i++){
      const a=corners[i],b=corners[(i+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1])||1
      let nx=(b[1]-a[1])/len,nz=-(b[0]-a[0])/len
      if(nx*((a[0]+b[0])/2-cx)+nz*((a[1]+b[1])/2-cz)<0){nx=-nx;nz=-nz}
      facing=details?[nx,nz]:null
      wall(a,b,low,high,strip,1,false,tint,v0,v1)
    }
    facing=null
  }
  // B1751: the inside of a street's passage under a house: its side walls down into the ground, pillars where a wall is
  // open for long, and one flat ceiling over the whole plan (inside the house the walls hide it).
  function underside(plan,points,yards,{gaps,top}){
    const {walls,pillars}=lining(plan,gaps),strip=STRIP.plaster30,shade=[.74,.72,.68],low=(p,q)=>Math.min(foot,ground?Math.min(ground(...p),ground(...q)):foot)-.3
    for(const [p,q] of walls)wall(p,q,low(p,q),top,strip,.5,true,shade,...GABLE.band,false)
    for(const [x,z,dx,dz] of pillars){
      const r=PASS.pillar.w/2,c=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([u,v])=>[x+dx*u-dz*v,z+dz*u+dx*v])
      for(let i=0;i<4;i++)wall(c[i],c[(i+1)%4],low(c[0],c[2]),top,strip,.5,true,shade,...GABLE.band,false)
    }
    points=once(points);yards=yards.map(once)
    const all=[...points,...yards.flat()],v=1-(strip+.02+.96*GABLE.band[0])/STRIPS
    for(const tri of T.ShapeUtils.triangulateShape(points,yards)){
      const n=xyz.length/3,[p,q,r]=tri.map(i=>all[i])
      const c=(q.y-p.y)*(r.x-p.x)-(q.x-p.x)*(r.y-p.y)>0?[p,r,q]:[p,q,r] // facing down
      for(const e of c){xyz.push(e.x,top,e.y);uv.push(.03,v);tones.three(shade);rooms.push(0);dirt.push(0,0);seeds.push(seed);wears.push(0,0,0)}
      indices.push(n,n+1,n+2)
    }
  }
  // B1444: the balconies, stair tower, lift rooms and setback storey of a housing type.
  function extras(house,outer,line,y,h,roof,parapet,roofAt,towerOut,floors,rise,side,tint,under){
    const n=outer.length,sides=[]
    for(let i=0;i<n;i++){
      const a=outer[i],b=outer[(i+1)%n],len=a.distanceTo(b)
      if(len<.01)continue
      // The outward normal: the plan is wound clockwise when side is -1.
      const tx=(b.x-a.x)/len,tz=(b.y-a.y)/len
      sides.push({a,b,len,tx,tz,nx:tz*side,nz:-tx*side})
    }
    const longest=sides.reduce((m,s)=>s.len>m.len?s:m,sides[0])
    if(!longest)return
    // The long walls: the longest, then those facing the other way along it.
    const along=sides.filter(s=>s.len>=longest.len*.7&&Math.abs(s.tx*longest.tx+s.tz*longest.tz)>.95)
    const front=house.front?along.reduce((m,s)=>house.front(s)<house.front(m)?s:m,longest):longest
    const at=(s,u,out)=>[s.a.x+s.tx*u+s.nx*out,s.a.y+s.tz*u+s.nz*out]
    const b=house.balconies
    if(b&&floors>=2)for(const s of b.both?along:[front]){
      const bays=Math.max(1,Math.round(s.len/3.3)),step=s.len/bays
      for(let k=1;k<bays-1;k++){
        if((k-1)%b.every)continue
        const u=(k+.5)*step,w=Math.min(b.width,step*b.every-.4)/2,p0=at(s,u-w,0),p1=at(s,u+w,0),q0=at(s,u-w,b.depth),q1=at(s,u+w,b.depth)
        // B960: a slab under each, rail caps, and on a panel block the loggia walls up the column.
        if(under&&[u-w,u,u+w].some(v=>open(under.gaps,...at(s,v,0),.2)))continue // B1751: none over a street's opening
        if(kits)balconyColumn(kits,{at:at(s,u,0),n:[s.nx,s.nz],w,depth:b.depth,rail:b.rail,y,rise,floors,tint,fins:!!kitFor({type:house.type}).fins})
        for(let j=1;j<floors;j++){
          const f=y+j*rise
          wall(q0,q1,f-.18,f+b.rail,STRIP.balcony,1,false,tint,0,1,false)
          wall(p0,q0,f-.18,f+b.rail,STRIP.balcony,b.depth/3.3,false,tint,0,1,false)
          wall(q1,p1,f-.18,f+b.rail,STRIP.balcony,b.depth/3.3,false,tint,0,1,false)
          face(STRIP.balcony,tint,[p0[0],f,p0[1]],[q0[0],f,q0[1]],[q1[0],f,q1[1]],[p1[0],f,p1[1]])
        }
      }
    }
    const tw=house.tower
    if(tw&&front.len>=tw.w+3&&!(under&&open(under.gaps,...at(front,front.len/2,0),tw.w/2+.3))){
      // The stairwell out of the middle of the front wall, up to the eaves. B1964: it stood 2.5 m over them under a pyramid
      // of its own, a row of towers down a wooden street; now a low gable runs back into the house's roof, and under a
      // flat roof the stairwell ends with the parapet.
      const u=front.len/2,w=tw.w/2,out=towerOut??tw.out,c=[at(front,u-w,-.05),at(front,u+w,-.05),at(front,u+w,out),at(front,u-w,out)]
      const tint2=new T.Color(tw.tint).toArray(),r=house.roofTint,g=roofAt&&stairGable(tw,roof,y+h,d=>roofAt(...at(front,u,-d)))
      for(let i=0;i<4;i++)wall(c[i],c[(i+1)%4],y-4,y,7,1)
      // B960: the tower's windows framed from the first floor up; its door is at the foot (facade-details.js).
      for(let j=0;j<floors;j++)boxWalls(c,y+j*rise,y+(j+1)*rise,tw.strip,tint2,0,1,j>0)
      const lid=(q,e)=>[q[0],roof+e,q[1]]
      if(g){
        const tip=lid(at(front,u,out+EAVE),g.rise),back=lid(at(front,u,-g.back),g.rise),mid=at(front,u,out)
        for(const s of [-1,1])face(house.roofStrip,r,lid(at(front,u+s*w,0),0),lid(at(front,u+s*w,out+EAVE),0),tip,back)
        for(const s of [-1,1])gableWall(at(front,u+s*w,out),mid,roof,roof+g.rise,tw.strip,tint2)
      }else{
        boxWalls(c,roof,roof+parapet,tw.strip,tint2,0,.06)
        face(house.roofStrip,r,...c.map(q=>lid(q,parapet)))
      }
      const half=(x,z)=>Math.abs((x-front.a.x)*front.tx+(z-front.a.y)*front.tz-u)/w
      house.solids=[{line:[...c,c[0]],h:roof+(g?g.rise:parapet),roofAt:g?(x,z)=>roof+g.rise*Math.max(0,1-half(x,z)):undefined}]
    }
    if(house.machine){
      // Lift and machine rooms on the roof, one for each 26 m of the block along its middle.
      let cx=0,cz=0
      for(const p of outer){cx+=p.x;cz+=p.y}
      cx/=n;cz/=n
      const count=Math.max(1,Math.floor((longest.len-6)/26))
      for(let k=0;k<count;k++){
        const off=(k-(count-1)/2)*26,mx=cx+longest.tx*off,mz=cz+longest.tz*off
        const c=[[-2,-1.6],[2,-1.6],[2,1.6],[-2,1.6]].map(([u,v])=>[mx+longest.tx*u-longest.tz*v,mz+longest.tz*u+longest.tx*v])
        if(!c.every(p=>within(line,...p)))continue
        boxWalls(c,roof,roof+2.4,house.wall,tint,0,.18)
        face(7,white,...c.map(p=>[p[0],roof+2.4,p[1]]))
        // B960: a concrete lid over the lift room, a little wider than it.
        kits?.solid([mx,roof+2.47,mz],[longest.tx,0,longest.tz],[0,1,0],[-longest.tz,0,longest.tx],4.3,.14,3.5,'#a9aaa6')
      }
    }
  }
  return {
    streets(fn){near=fn},
    grounds(fn){ground=fn},
    pavements(room,floor){space=room;footing=floor},
    get blank(){return blank},
    // B1280: the house added last: whether it is a shop and its storeys (city.js puts its corner plate by them).
    get last(){return last},
    // B951: holes are courtyards, left open in the roof and walled like the outline.
    // B1413: cover holds runs [first edge, count, neighbour's height] of edges against another step of the
    // same house (edges count on from the outline through the holes); look is the house's line, height and
    // address, so all its steps share one style.
    // B1444: house is its housing type (housing.js), or null for the general look.
    // B1734: adding() is the same with pauses in a big house, for the tile build.
    add(...house){return finish(this.adding(...house))},
    // B1751: under is the street that runs through the house ({gaps, top}, city.js), or none.
    *adding(line,y,h,address,holes=[],cover,look,house,under){
      const general=!house&&architecture(look?.line||line,look?.h||h,look?look.address:address)
      seed=seedOf(...(look?.line||line)[0])
      const {style,shop,roof:color,pitched,church}=general||{style:house.wall,shop:false,roof:house.roofStrip,church:false,pitched:house.roof!=='flat'||!!house.eaves}
      const tint=house?new T.Color(house.tint).toArray():white,groundTint=house?.groundTint?new T.Color(house.groundTint).toArray():tint
      if(house)house.roofTint=house.roofStrip===7?white:[.9,.9,.9]
      const hidden=new Map()
      for(let k=0;cover&&k<cover.length;k+=3)for(let e=cover[k];e<cover[k]+cover[k+1];e++)hidden.set(e,cover[k+2])
      const ring=l=>{const p=l.map(([x,z])=>new T.Vector2(x,z));if(p[0].equals(p.at(-1)))p.pop();return p}
      const points=ring(line),yards=holes.map(ring),single=!holes.length&&!cover
      // The house's own roof: the LoD2 eaves when it has them, the type's pitch otherwise; a rectangle gets a gable.
      const steep=church||house?.roof==='steep'
      const lift=house?.eaves&&single?h-house.eaves:undefined
      let slope=pitched&&!holes.length&&pitchedRoof(points,h,y+h,steep,lift),roof=slope?.eaves??y+h,roofAt=slope?.height
      let hip=null
      if(house&&!slope&&pitched&&single&&points.length<=(house.corners||24)){
        const w=house.width||8,rise=lift??(steep?Math.min(w*.4,h*.4):Math.min(w*.17,2.7,h*.29))
        if(rise>=.8&&h-rise>=2.4){
          const closed=[...line];if(String(closed[0])!==String(closed.at(-1)))closed.push(closed[0])
          hip=hipRoof(closed,y+h-rise,rise,color,house.roofTint)
          if(hip){roof=y+h-rise;roofAt=hip}
        }
      }
      // B1609: a low type stays one storey up to its eaves even where no roof could be laid over its plan.
      if(house?.low&&!slope&&!hip&&house.eaves)roof=Math.min(roof,y+house.eaves)
      // B1659: a gable or steep type whose plan takes no pitched roof is drawn flat, and has no parapet of its own: the
      // general one, or its walls and roof edge got NaN heights.
      const parapet=house?.parapet??.21
      // A newer block's top floor stands back behind a terrace.
      const storey=house?.storey??(church?8:3.35)
      let floors=house?.box?1:T.MathUtils.clamp(Math.round((roof-y)/storey),1,60),rise=(roof-y)/floors
      let back=null
      if(house?.setback&&single&&!slope&&!hip&&floors>=4){
        const closed=[...line];if(String(closed[0])!==String(closed.at(-1)))closed.push(closed[0])
        const r=inset(closed,house.setback.d),a=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
        if(r&&a(r)>=a(closed)*.35)back=r
      }
      // B1713: the street level of a house of two storeys or more reads apart from the floors over it: a shade darker
      // where its type has no ground floor of its own (a shop's front and a Tallinna maja's stone floor have one).
      const distinct=shop||house?.groundTint||house&&house.ground!==house.wall
      const baseTint=floors>=2&&!distinct&&!church?groundTint.map((v,k)=>v*BASE[k]):groundTint
      const plainTint=floors>=2&&!house?groundTint.map((v,k)=>v*BASE[k]):groundTint // B1902: the plain bays beside a shop
      const top=roof
      if(back){floors--;roof=y+rise*floors}
      if(!slope&&!hip)flatRoof(points,yards,roof,color,house?.roofTint)
      else if(slope)for(const tri of slope.triangles)face(color,house?.roofTint||white,...tri.map(p=>[p.x,slope.height(p.x,p.y),p.y]))
      // B1902: the bays of a wall that are shop fronts; all of them in a shop building with no shop mapped in it.
      const trade=shop?(look?look.address:address)?.[6]?.shops:null,outer=ring(line)
      const trading=trade?.length?shopDoors(trade,outer.map((p,i)=>({i,a:[p.x,p.y],b:[outer[(i+1)%outer.length].x,outer[(i+1)%outer.length].y]})).filter(w=>!hidden.has(w.i)),line,within,near):null
      const frontage=(i,width,bays)=>trading?frontsOn(width,bays,trading.filter(q=>q.i===i).map(q=>q.u)):[{from:0,to:bays}]
      const side=T.ShapeUtils.isClockWise(outer)?-1:1
      const plan=single&&!shop&&!church?blankPlan(outer.map(p=>[p.x,p.y]),h,house?{type:house.type}:{style}):{edges:[],walls:[]}
      const ends=plan.edges
      // B1243: dirtier on the walls along a street; the extras take the house's nearest wall's.
      const kind=house?{type:house.type}:{style:church?16:style}
      wearKind=wallKind(kind);wearTop=roof+(slope||hip?0:parapet)
      let edge=0,closest=Infinity;foot=y
      const canopied=new Map() // B1280: the outer walls with the shop's awning, for its signs; B1902: and which bays have it
      let walled=null
      // B960: the house's kit of 3D parts (facade-kits-rules.js): its entrances and stairwells first, so its walls'
      // frames leave their bays to them.
      const kit=kits&&!church?kitFor(kind):null,plain=outer.map(p=>[p.x,p.y]),sides=kit?sidesOf(plain,side):[]
      let skipOf=()=>null
      const floor=(x,z)=>footing?footing(x,z,y):ground?ground(x,z):y // B1964
      // B1786, B1793: the entrance of a shop box or a school: on its biggest piece, on a long free wall near a street.
      let portal=null
      if(house?.hall&&(single||(look?look.main===line:!cover))){
        const open=(kit?sides:sidesOf(plain,side)).filter(s=>s.len>=8&&!hidden.has(s.i)),score=house.front||(()=>0)
        if(open.length)portal=open.reduce((m,s)=>score(s)-Math.min(s.len,40)*.5<score(m)-Math.min(m.len,40)*.5?s:m)
      }
      if(kit){
        const closed=[...plain,plain[0]]
        free=(x,z,n)=>clearOfPlaces(x,z,closed,kits.places,within)&&!kits.blocked?.(x+n[0]*1.6,z+n[1]*1.6)&&!(under&&open(under.gaps,x,z,1.3))
        kits.house(y,strength(kind,Math.min(...sides.map(s=>near((s.a.x+s.b.x)/2,(s.a.y+s.b.y)/2)))),seed)
        if((single||portal)&&h>=2.6)skipOf=houseDetails(kits,{house,front:portal,kit,outer:plain,side,line:closed,y,rise,floors,roof,parapet,
          tint,free,space,floorAt:floor,flat:!slope&&!hip,score:house?.front||(s=>near((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4))})
      }
      if(late())yield
      bayed.length=0
      for(const points of [outer,...yards]){
       const turn=(T.ShapeUtils.isClockWise(points)?-1:1)*(points===outer?1:-1)
       for(let i=0;i<points.length;i++){
        if(late())yield
        const a=[points[i].x,points[i].y],b=[points[(i+1)%points.length].x,points[(i+1)%points.length].y]
        const width=points[i].distanceTo(points[(i+1)%points.length]),next=hidden.get(edge++)
        // Against a higher step the wall is inside it; against a lower one only the floors above it show.
        if(width<.01||next>=h)continue
        facing=kit?[(b[1]-a[1])/width*turn,-(b[0]-a[0])/width*turn]:null
        skip=points===outer?skipOf(i):null
        front=kit&&shop&&points===outer?i:-1
        const cuts=under?openings(a,b,under.gaps):null,sky=under?.top
        if(next===undefined&&width>=7&&roof>y+2.6&&!cuts?.length)edges.push(wallEdge(a,b,y-4,roof,width))
        const bays=Math.max(1,Math.round(width/(church?4.5:3.3))),road=near((a[0]+b[0])/2,(a[1]+b[1])/2)
        closest=Math.min(closest,road);grime=strength(kind,road)
        // The plinth: from the base down to below the ground (B1284: a house on a slope shows it on its downhill side).
        if(next===undefined)openWall(cuts,sky,a,b,ground?skirtBottom(y,Math.min(ground(a[0],a[1]),ground(b[0],b[1]))):y-PLINTH.deep,y,7,1)
        if(width<1.6||h<2.6){openWall(cuts,sky,a,b,y,roof,house?style:7,1,false,tint,0,house?.3:1);continue}
        // B1786: a shop box: the ribbed cladding in one piece up to the roof, the glass front in the portal's wall.
        if(house?.box){
          const gate=points===outer&&portal?.i===i&&bays>=3&&!cuts?.length?boxFront(bays,width,rise):null
          const at=k=>[a[0]+(b[0]-a[0])*k/bays,a[1]+(b[1]-a[1])*k/bays]
          const clad=(p,q,low,n)=>wall(p,q,low,roof,style,n,false,tint,...CLAD,false)
          if(cuts?.length)openWall(cuts,sky,a,b,y+Math.max(0,next??0),roof,style,bays,false,tint,...CLAD,false)
          else if(!gate||next!==undefined)clad(a,b,y+Math.max(0,next??0),bays) // over a lower step only what shows
          else{
            const p=at(gate.from),q=at(gate.to)
            if(gate.from>0)clad(a,p,y,gate.from)
            if(gate.to<bays)clad(q,b,y,bays-gate.to)
            clad(p,q,y+gate.high,gate.to-gate.from)
            wall(p,q,y,y+gate.high,STRIP.curtain,gate.to-gate.from)
            if(kits)boxSign(kits,{a:p,b:q,n:facing,y:y+gate.high,room:roof-y-gate.high,trade:house.trade,free})
          }
        }
        // B1617: a blank end in the wall's own plaster, the plain band over the windows stretched over it, unlit.
        else if(points===outer&&next===undefined&&ends.includes(i))openWall(cuts,sky,a,b,y,roof,style,cuts?.length?bays:.5,false,tint,...GABLE.band,false)
        else for(let j=0;j<floors;j++){
          const bottom=y+j*rise
          wearAbove=j<floors-1
          // B1902: the street level in runs of shop front and of plain wall. A wall over a street's opening is all one.
          const runs=j===0&&shop&&!cuts?.length?(points===outer?frontage(i,width,bays):trading?[]:[{from:0,to:bays}]):null
          if(runs&&!(runs.length===1&&runs[0].to-runs[0].from===bays)){
            if(bottom+rise<=y+(next??-1)+.01)continue
            const at=k=>[a[0]+(b[0]-a[0])*k/bays,a[1]+(b[1]-a[1])*k/bays],was=skip,ground=house?house.ground:style
            const lay=(from,to,strip)=>{
              if(to<=from)return
              shift=strip===6?Math.floor(seed*997)%4/4:from%4/4;skip=was&&((k,l)=>was(k+from,l))
              wall(at(from),at(to),bottom,bottom+rise,strip,to-from,true,strip===6?baseTint:plainTint)
              skip=was;shift=0
            }
            let k=0
            for(const r of runs){lay(k,r.from,ground);lay(r.from,r.to,6);k=r.to}
            lay(k,bays,ground)
            continue
          }
          shift=j===0&&shop?Math.floor(seed*997)%4/4:0
          if(bottom+rise>y+(next??-1)+.01)openWall(cuts,sky,a,b,bottom,bottom+rise,j===0?(shop?6:house?house.ground:style):style,bays,j===0,j===0?baseTint:tint,0,1,true,style)
          shift=0
        }
        wearAbove=false
        if(points===outer&&next===undefined&&shop&&width>3&&rise>=3){
          const runs=cuts?.length?[{from:0,to:bays}]:frontage(i,width,bays),at=k=>[a[0]+(b[0]-a[0])*k/bays,a[1]+(b[1]-a[1])*k/bays]
          if(!cuts?.length)for(const r of runs)canopy(at(r.from),at(r.to),y+rise-.08,width*(r.to-r.from)/bays,r.to-r.from,side)
          else for(const q of pierced(width,bays,cuts))if(q.bays){const at=u=>[a[0]+(b[0]-a[0])*u/width,a[1]+(b[1]-a[1])*u/width];canopy(at(q.u0),at(q.u1),y+rise-.08,q.u1-q.u0,q.bays,side)}
          if(runs.length)canopied.set(i,runs)
        }
        // The eaves band, or a flat roof's parapet in the wall's own plain top.
        if(house&&!slope&&!hip)wall(a,b,roof,roof+parapet,style,bays,false,tint,0,.06,false)
        else wall(a,b,roof,roof+(slope||hip?.09:.21),color,1,false,house?.roofTint||white)
        if(kit?.coping&&!slope&&!hip)coping(kits,a,b,facing,roof+parapet)
       }
      }
      facing=skip=null
      grime=strength(kind,closest)
      if(under)underside({line,holes},points,yards,under)
      if(kit&&single)roofThings(kits,kit,{plain,sides,y,h,roof,slope,hip,flat:!slope&&!hip&&!back,house})
      // B1279: the house's pipes, gas pipe, air conditioners, dishes and meter cabinet, and what stands on its flat
      // roof (utilities.js), while the tile's kits have room left for them.
      if(kit&&h>=2.6&&!(kits.count>=MOST*.92)){
        const util={look:house?{type:house.type}:{style,shop},tag:(look?look.address:address)?.[4]}
        if(late())yield
        kits.house(y,grime,seed)
        if(single){
          const ridge=slope?[slope.triangles[1][2].x-slope.triangles[0][2].x,slope.triangles[1][2].y-slope.triangles[0][2].y]:null
          const hu={...util,plain,side,y,roof,top:roof+(slope||hip?0:parapet),flat:!slope&&!hip,
            ridge:ridge&&ridge.map(v=>v/(Math.hypot(...ridge)||1)),floors,rise,ground:shop?6:house?house.ground:style,fronts:shop?canopied:null,upper:style,style,
            doors:skipOf.doors||[],ends,balconies:house?.balconies,free,floorAt:floor,score:house?.front||(s=>near((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4))}
          // B1283: its doormat, mailboxes and notice board, the things on its balconies and in its windows (story-props.js).
          houseStories(kits,hu,walled=houseUtilities(kits,hu)) // B1280: the walls kept, for the shop signs
        }
        // A roof round courtyards too (its things kept off them), and each flat step of a LoD2 house its own.
        if(late())yield
        if(!slope&&!hip&&h>=6){
          const inner=back&&back.slice(0,String(back[0])===String(back.at(-1))?-1:undefined),open=holes.map(r=>String(r[0])===String(r.at(-1))?r:[...r,r[0]])
          roofUtilities(kits,{...util,plain:inner||plain,inside:(l,x,z)=>within(l,x,z)&&!open.some(r=>within(r,x,z)),roof:back?top:roof,vents:!back&&!!kit.vents&&single,
            lifts:!back&&single&&house?.machine?Math.max(1,Math.floor((Math.max(...sides.map(s=>s.len))-6)/26)):0})
        }
      }
      // B1280: a shop's signs over its awnings, clear of what the utilities and stories put on its walls (shop-signs.js).
      if(kit&&shop&&canopied.size&&!(kits.count>=MOST*.95)){
        kits.house(y,grime,seed)
        shopSigns(kits,{plain,side,y,floors,rise,top:roof+(slope||hip?0:.21),flat:!slope&&!hip,upper:style,style,doors:skipOf.doors||[],ends,free,
          score:s=>near((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4),edges:canopied,shops:trading,address,line,sold},walled)
      }
      last={shop:!!shop,floors,rise}
      blank=plan.walls.filter(([a,b])=>!(under&&openings(a,b,under.gaps).length)).map(([a,b])=>({a,b,low:y,high:roof}))
      if(back){
        // The top storey on the inset ring, its own roof and parapet.
        const inner=ring(back),turn=T.ShapeUtils.isClockWise(inner)?-1:1
        wearTop=top+.3
        flatRoof(inner,[],top,color,house.roofTint)
        for(let i=0;i<inner.length;i++){
          const a=[inner[i].x,inner[i].y],b=[inner[(i+1)%inner.length].x,inner[(i+1)%inner.length].y],width=inner[i].distanceTo(inner[(i+1)%inner.length])
          if(width<.01)continue
          facing=kits?[(b[1]-a[1])/width*turn,-(b[0]-a[0])/width*turn]:null
          wall(a,b,roof,top,house.setback.top,Math.max(1,Math.round(width/3.3)),false,white)
          wall(a,b,top,top+.3,color,1,false,house.roofTint)
          if(facing)coping(kits,a,b,facing,top+.3)
        }
        facing=null
        roofAt=(x,z)=>within(back,x,z)?top:roof
      }
      if(house&&single)extras(house,outer,line,y,h,roof,slope||hip?.09:parapet,roofAt,skipOf.out,floors,rise,side,tint,under)
      return roofAt
    },
    finish(root){finish(this.meshes(root))},
    // B1734: as steps of the tile's build.
    *meshes(root){
      if(!xyz.length)return
      const geo=new T.BufferGeometry()
      geo.setIndex(indexed(indices));geo.setAttribute('position',floats(xyz,3))
      geo.setAttribute('color',floats(tones,3))
      geo.setAttribute('room',floats(rooms,1))
      geo.setAttribute('grime',floats(dirt,2));geo.setAttribute('variety',floats(seeds,1))
      geo.setAttribute('wearAt',floats(wears,3)) // B1234; B1229: and the metres along the wall
      geo.setAttribute('uv',floats(uv,2))
      // B1837: they are in the geometry now; the houses' roofAt lives as long as the tile and would keep these lists too.
      for(const l of [xyz,uv,indices,tones,rooms,dirt,seeds,wears])l.clear()
      yield* vertexNormals(geo);yield
      // B1238: each house its own; B1234, B1235: streaks, moss, chalky paint and worn corners by its kind.
      const m=new T.Mesh(geo,material??=relieved(worn(varied(wetted(grimy(streetAtlas()),'building'),'building'),'wall',STRIPS),FACADE,STRIPS)) // B1229: joints and boards in relief
      m.castShadow=m.receiveShadow=m.userData.tileGeometry=true;root.add(m)
      registerWalls(root,m,edges)
    }
  }
}
const EAVE=.14 // B1964: how far a stairwell's gable stands out over its front
// B1786: a shop box's cladding: the ribs of the works' strip over its windows, stretched from the ground to the roof.
const CLAD=[.03,.16]
// Its glass front: up to seven bays (one on a short wall) round the entrance in the wall's middle bay (houseDetails lobby).
export function boxFront(bays,width,rise){
  const mid=Math.floor(bays/2),side=bays>=18?3:bays>=9?2:bays>=5?1:0
  return {from:mid-side,to:mid+side+1,high:Math.min(4.2,rise*.62)}
}
// B960: the vents of a flat roof and the chimney of a pitched one (facade-details.js), by the house's kit.
function roofThings(kits,kit,{plain,sides,y,h,roof,slope,hip,flat,house}){
  const line=[...plain,plain[0]],longest=sides.reduce((m,s)=>!m||s.len>m.len?s:m,null)
  if(!longest)return
  let cx=0,cz=0
  for(const [x,z] of plain){cx+=x;cz+=z}
  cx/=plain.length;cz/=plain.length
  let lo=Infinity,hi=-Infinity
  for(const [x,z] of plain){const v=-(x-cx)*longest.tz+(z-cz)*longest.tx;lo=Math.min(lo,v);hi=Math.max(hi,v)}
  const n=[longest.tx,longest.tz],pick=Math.abs(Math.imul(Math.round(cx*10),73856093)^Math.imul(Math.round(cz*10),19349663))
  if(kit.vents&&flat&&h>=6)roofVents(kits,{c:[cx,cz],longest,roof,line,inside:within,width:hi-lo})
  if(!kit.chimney||h>16||!house&&pick%3===0)return
  if(slope){
    const [l,r]=[slope.triangles[0][2],slope.triangles[1][2]],f=pick%2?.3:.7,off=pick%4<2?.75:-.75
    const len=Math.hypot(r.x-l.x,r.y-l.y)||1,x=l.x+(r.x-l.x)*f+(r.y-l.y)/len*off,z=l.y+(r.y-l.y)*f-(r.x-l.x)/len*off
    chimney(kits,{x,z,n,roofAt:slope.height,ridge:y+h})
  }else if(hip&&within(line,cx,cz)){
    const at=hip(cx,cz)
    if(at!==undefined)chimney(kits,{x:cx,z:cz,n,roofAt:hip,ridge:at})
  }
}
// The distance from a point to the nearest edge of a closed ring.
function edgeDistance(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,f=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}
