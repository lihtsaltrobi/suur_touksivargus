import {registerWalls} from './occlusion.js'
import {T} from './art.js'
import {finish,late} from './build-steps.js'
import {snowy} from './winter.js'
import {maskFor,glowing} from './lit-windows.js'
import {facadeRows} from './night-rules.js'
import {roomRows} from './room-rules.js'
import {STRIP} from './housing-rules.js'
import {pairShift} from './facade-kits-rules.js'
import {grimy} from './grime.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {worn} from './wear.js'
import {relieved} from './relief.js'
import {stands} from './stand-in.js'
import {FACADE} from './relief-rules.js'
import {paper,brief,dry} from './paper.js'
import {facades as wallsOf,STRIPS} from './facade-walls.js'
export * from './facade-walls.js'

// Each strip repeats horizontally. The window count follows the wall length,
// so a corner always lands between two windows. One shared atlas for all tiles.
let walls=null
export const atlas=()=>walls // B2154: the pictures of the walls and of their glass, once there are houses
// B1982: painted a strip a step: all of them at once held a console some 40 ms, with the first houses of a game.
export function* wallLook(){
  if(material)return material
  const c=paper(512,STRIPS*128),light=maskFor(c),painted=[c,light] // B1224: where the glass is
  if(late())yield
  yield* paintStreet(c,light)
  const own=streetAtlas(painted);if(late())yield
  return material??=stands(relieved(worn(varied(wetted(grimy(own),'building'),'building'),'wall',STRIPS),FACADE,STRIPS),'wall') // B1229: joints and boards in relief
}
function streetAtlas([c,light]){
  const map=new T.CanvasTexture(c),glow=light.texture();map.wrapS=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  walls={map,glow}
  brief([map,glow],()=>{light.blank();finish(paintStreet(c,light))}) // B1982
  return glowing(snowy(new T.MeshStandardMaterial({map,side:T.DoubleSide,flatShading:true,vertexColors:true}),'roof'),glow,facadeRows(STRIPS),roomRows(STRIPS),6) // B891: snow on roofs; B1282: rooms
}
function* paintStreet(c,light){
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
    if(late()){dry(ctx);dry(light.g);yield}
    ctx.save();ctx.translate(0,strip*128);light.g.save();light.g.translate(0,strip*128)
    // B1713: the red and green roofs (14, 15) in the palette's terracotta and copper (docs/art-direction.md).
    const color=['#ce7760','#ede0bb','#98bdb3','#e6b461','#8da6c2','#d3c3b4','#676477','#52586e',
      '#5d9393','#c37352','#f4bd8d','#ebdda6','#9aabb5','#c6cdc0','#b8523a','#5f9a83','#ddd5c3',
      '#f3f1ec','#eeeeea','#ebe9e4','#f6f3ec','#efede8','#eeebe4','#f6f3ec','#f5f3ee','#3d4044','#59636b','#f1efe9','#f2f0ea','#f0f0ee','#ece8e1','#e9e4db'][strip]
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
    if(strip===STRIP.sheet){
      // B2262: corrugated roofing: ribs down the slope, the sheets' ends across it every 1.6 m, a little moss.
      if(!i){
        for(let k=0;k<512;k+=8){rect('#0000001e',k,0,3,128);rect('#ffffff30',k+4,0,2,128)}
        for(let y=24;y<128;y+=26){rect('#00000026',0,y,512,1);rect('#ffffff1a',0,y+1,512,1)}
        for(let k=0;k<14;k++)rect('#3c43301a',k*37%500,(k*53)%120,22+k%5*9,4+k%3*3)
      }
    }
    if(strip===STRIP.planks){
      // Upright planks, each a shade of its own, a rail's shadow under the eaves; a plank door in one bay of four, a hatch in another.
      for(let k=0;k<128;k+=9){rect(['#0000000e','#ffffff14','#00000018','#00000006'][(k/9+i*3)%4],x+k,0,9,128);rect('#00000040',x+k,0,1,128)}
      rect('#00000016',x,120,128,8)
      if(i===1){rect('#00000055',x+36,26,56,102);rect('#8d8478',x+39,29,50,99);for(let k=0;k<50;k+=10)rect('#0000003a',x+39+k,29,1,99);rect('#0000004a',x+39,46,50,5);rect('#0000004a',x+39,100,50,5);rect('#2b2724',x+80,74,4,9)}
      if(i===3){rect('#d9d4c8',x+48,40,32,28);pane(x+51,43,26,22,'#d9d4c8',[[x+63,43,2,22]])}
    }
    if(strip===STRIP.logs){
      // Round logs with their moss between them, a small six-pane window.
      if(!i)for(let y=0;y<128;y+=11){rect('#ffffff24',0,y+2,512,3);rect('#00000014',0,y+6,512,3);rect('#0000004a',0,y+9,512,2)}
      rect('#f4f1e8',x+38,30,52,62)
      pane(x+43,35,42,52,'#f4f1e8',[[x+62,35,4,52],[x+43,52,42,3],[x+43,69,42,3]])
      sill(x+42,92,44,'#cfc8ba')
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
// B1982: the lists of facade-walls.js with their mesh.
export function facades(kits=null){
  return Object.defineProperties(wallsOf(kits),Object.getOwnPropertyDescriptors({
    finish(root){finish(this.meshes(root))},
    // B1734: as steps of the tile's build.
    *meshes(root){
      const made=yield* this.geometry()
      if(!made)return
      const geo=new T.BufferGeometry()
      geo.setIndex(new T.BufferAttribute(made.index,1))
      for(const [name,size,array] of made.attributes)geo.setAttribute(name,new T.BufferAttribute(array,size))
      yield
      // B1238: each house its own; B1234, B1235: streaks, moss, chalky paint and worn corners by its kind.
      const look=yield* wallLook();if(late())yield
      const m=new T.Mesh(geo,look)
      m.castShadow=m.receiveShadow=m.userData.tileGeometry=true;root.add(m)
      registerWalls(root,m,made.edges)
    }
  }))
}
