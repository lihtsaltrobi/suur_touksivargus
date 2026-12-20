// B1280: the signs of the generic shop fronts and the street plates on the houses (public/shop-sign-rules.js): kinds and
// names (made up, no brand), which fronts get a fascia, a blade, a cross and stickers, keeping clear of what is on the
// wall, the fade, the opening hours of the stickers, the plates and the shared atlas; and that it is all the same in
// every game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {KINDS,kindIndex,weightsOf,pickKind,kindOfPlace,hoursText,openTable,PALETTES,glowOf,colours,nameOf,branded,SIGN,
  shownAt,unitsOf,freeRuns,fascia,awningBoard,AWNING,roofBoard,bladeOf,crossBeside,adPierOf,glassOf,stickersOf,planWall,
  addressPlate,cornerPlate,plateWidth,PLATE,atlasTexts,atlasLayout,ATLAS,GLOW} from '../public/shop-sign-rules.js'
import {signWords,signNames,chains,shops,banks,keep} from '../public/parody-names.js'
import {keepClear,fits} from '../public/utility-rules.js'
import {RANGES} from '../public/facade-kits-rules.js'
import {facades} from '../public/facades.js'

const ratio=t=>.62*[...t].length+.25
const rise=3.35
const storeys=(strip,floors=5,bays=6)=>Array.from({length:floors},(_,j)=>({low:j*rise,high:(j+1)*rise,strip:j?strip:6,bays}))
const overlaps=(r,u0,u1,y0,y1)=>r[0]<u1&&r[1]>u0&&r[2]<y1&&r[3]>y0

test('B1280 kinds and names: every kind has a word, names, colours and a place in the open table; Estonian letters kept',()=>{
  assert.deepEqual(KINDS,Object.keys(signWords))
  for(const k of KINDS){
    assert.ok(signNames[k]?.length>=2,k+' has names');assert.ok(PALETTES[k]?.length,k+' has colours')
    assert.equal(kindIndex(k),KINDS.indexOf(k))
  }
  assert.ok(KINDS.length<=32,'the shader table holds them all')
  const all=[...Object.values(signWords),...Object.values(signNames).flat()]
  assert.ok(all.some(n=>/[õäöü]/i.test(n)),'õäöü in the names')
  assert.equal(new Set(Object.values(signNames).flat()).size,Object.values(signNames).flat().length,'no name twice')
  for(const ex of ['Kodune Pood','Lillepood Moon','Juuksur Säde','Kingaparandus','Apteek'])assert.ok(all.includes(ex),ex)
})

test('B1280 no real brand on a shop sign: not a chain of parody-names.js, not a known shop, not a name used elsewhere',()=>{
  for(const n of [...Object.values(signWords),...Object.values(signNames).flat()]){
    assert.ok(!branded(n),n+' looks like a brand')
    assert.ok(!chains.some(c=>c.name===n)&&!Object.values(shops).includes(n)&&!Object.values(banks).includes(n)&&!keep.includes(n),n)
  }
  // The check itself catches them.
  for(const b of ['Rimi','Selver','Apotheka','Benu Apteek','R-Kiosk','Hesburger','Rahva Raamat','Euronics'])assert.ok(branded(b),b)
  assert.ok(!branded('Kapsa Kauplus')&&!branded('Seebipood'),'a word that only contains a brand is fine')
})

test('B1280 the kind: from a mapped shop when there is one, else by the district; deterministic',()=>{
  assert.equal(kindOfPlace({kind:'pood',shop:'apteek'}),'apteek')
  assert.equal(kindOfPlace({kind:'pood',shop:'lilled'}),'lilled')
  assert.equal(kindOfPlace({kind:'apteek'}),'apteek')
  assert.equal(kindOfPlace({kind:'toitlustus',type:'kohvik'}),'kohvik')
  assert.equal(kindOfPlace({kind:'toitlustus',type:'baar ja pubi'}),'baar')
  assert.equal(kindOfPlace({kind:'muuseum'}),null)
  const count=(tags,k)=>{let n=0;for(let i=0;i<2000;i++)if(pickKind(i/2000,tags)===k)n++;return n}
  assert.ok(count(['tallinn','lasnamae'],'toit')>count(['tallinn','kesklinn'],'toit'),'more food shops in Lasnamäe')
  assert.ok(count(['tallinn','vanalinn'],'kohvik')>count(['tallinn','lasnamae'],'kohvik'),'more cafés in the Old Town')
  assert.equal(count(['tallinn','vanalinn'],'raud'),0,'no hardware store in the Old Town')
  assert.ok(Object.values(weightsOf(['country'])).every(w=>w>=0))
  for(const k of KINDS)for(const r of [0,.3,.99])assert.ok(signNames[k].includes(nameOf(k,r)))
})

test('B1280 the hours sticker and AVATUD/SULETUD follow the opening hours of the kind (daypart-rules.js)',()=>{
  assert.equal(hoursText('toit'),'E–R 08–22\nL 08–22\nP 08–22')
  assert.match(hoursText('apteek'),/^E–R 09–20\nL 10–18\nP 10–16$/)
  assert.match(hoursText('baar'),/E–R 14–02/,'after midnight')
  const noon=openTable(12*60,3),night=openTable(3*60,3),sunday=openTable(12*60,7)
  assert.equal(noon.length,KINDS.length)
  assert.equal(noon[kindIndex('toit')],1);assert.equal(night[kindIndex('toit')],0)
  assert.equal(openTable(60,4)[kindIndex('baar')],1,'Wednesday night into Thursday 01:00')
  assert.equal(openTable(23*60,3)[kindIndex('lilled')],0)
  assert.equal(sunday[kindIndex('toit')],1)
})

test('B1280 glow after dark: shares as given, pharmacies and food shops light boxes, cafés and bars lean to neon',()=>{
  const share=(kind,g)=>{let n=0;for(let i=0;i<1000;i++)if(glowOf(kind,i/1000)===g)n++;return n/1000}
  assert.ok(Math.abs(share('riided','none')-GLOW.none.share)<.01)
  assert.ok(share('apteek','box')>=.55&&share('apteek','neon')===0)
  assert.ok(share('baar','neon')>share('riided','neon'))
  assert.ok(GLOW.neon.gain>GLOW.letters.gain&&GLOW.box.gain===0&&GLOW.none.gain===0)
  const c=colours('kohvik','neon',.3);assert.equal(c.paint,'#1b1e24');assert.match(c.ink,/^#/)
  assert.deepEqual(colours('apteek','box',0),{paint:'#0b8f6c',ink:'#ffffff'})
})

test('B1280 units of a wall: two or three bays each between the margins; a corner plate gets its end',()=>{
  const u=unitsOf(20,6,5)
  assert.ok(u.length>=2&&u.length<=3)
  assert.ok(u[0].u0>=SIGN.margin-1e-9&&u.at(-1).u1<=20-SIGN.margin+1e-9)
  for(let i=1;i<u.length;i++)assert.ok(Math.abs(u[i].u0-u[i-1].u1)<1e-9,'no gaps, no overlaps')
  assert.equal(unitsOf(7,2,5).length,1,'a short wall is one shop')
  assert.equal(unitsOf(20,6,5,[SIGN.corner,SIGN.margin])[0].u0,SIGN.corner)
  assert.deepEqual(unitsOf(2.5,1,5),[])
  assert.deepEqual(unitsOf(20,6,5),unitsOf(20,6,5),'the same every time')
})

test('B1280 the fascia keeps clear of the windows, balconies and pipes on the wall; else it stands on the awning',()=>{
  for(const style of [0,1,2,3,5,8,9,10,11,13]){
    const rects=keepClear(20,{storeys:storeys(style),style})
    rects.push([.0,.35,0,17,'pipe'],[19.7,20.1,0,17,'pipe'])
    for(const unit of unitsOf(20,6,3)){
      const b=fascia(unit,rects,rise,ratio('Kodune Pood'))
      assert.ok(b,'style '+style+' has a sign')
      assert.ok(b.u-b.w/2>=unit.u0-1e-6&&b.u+b.w/2<=unit.u1+1e-6,'within its shop')
      assert.ok(b.text.w<=b.w-SIGN.board.pad*.8+2e-3&&b.text.h<=b.h,'the letters fit the board')
      if(b.awning){assert.ok(b.y+b.h<rise+.2&&b.y>rise-AWNING.valance,'on the awning');continue}
      assert.ok(b.y>=rise&&b.h>=SIGN.board.low&&b.h<=SIGN.board.high+1e-9)
      assert.ok(fits(rects,b.u-b.w/2,b.u+b.w/2,b.y,b.y+b.h),'style '+style+': clear of '+JSON.stringify(rects.find(r=>overlaps(r,b.u-b.w/2,b.u+b.w/2,b.y,b.y+b.h))))
    }
  }
  // The plain walls get theirs over the awning, the walls with windows down to it on the awning.
  assert.ok(!fascia({u0:1,u1:9},keepClear(20,{storeys:storeys(0),style:0}),rise,6).awning)
  assert.ok(fascia({u0:1,u1:9},keepClear(20,{storeys:storeys(13),style:13}),rise,6).awning)
  assert.equal(awningBoard({u0:1,u1:2},rise,6),null,'too narrow')
  assert.deepEqual(freeRuns([[2,3,0,9,'x']],0,10,1,2),[[3,10],[0,2]])
})

test('B1280 blades and crosses: beside the board, their mount clear of the wall\'s things and of the adverts\' blade',()=>{
  const rects=keepClear(20,{storeys:storeys(0),style:0}),unit={u0:1,u1:9.5}
  const board=fascia(unit,rects,rise,ratio('Juuksur Säde'))
  const b=bladeOf(unit,board,rects)
  assert.ok(b&&(b.u>board.u+board.w/2||b.u<board.u-board.w/2),'beside the board')
  assert.ok(fits(rects,b.u-SIGN.blade.mount/2,b.u+SIGN.blade.mount/2,board.y,board.y+SIGN.blade.h))
  assert.equal(bladeOf(unit,board,rects,[b.u,2*board.u-b.u]),null,'never where the adverts\' blade hangs')
  // ad-sites-rules.js: the pier of the adverts' blade on that wall.
  assert.ok(adPierOf(10,20,20,0)>0)
  // A pharmacy always shows its cross: on the wall, or on the awning.
  for(const style of [0,5,10,13]){
    const r=keepClear(20,{storeys:storeys(style),style})
    for(const u of unitsOf(20,6,9)){
      const bd=fascia(u,r,rise,ratio('Siili Apteek')),c=bd&&crossBeside(u,bd,r,ratio('Siili Apteek'))
      if(!bd)continue
      assert.ok(c,'style '+style+' cross')
      const s=SIGN.cross.flat
      assert.ok(c.u-s/2>=u.u0-1e-6&&c.u+s/2<=u.u1+1e-6||c.awning)
      if(!c.awning)assert.ok(fits(r,c.u-s/2,c.u+s/2,bd.y+bd.h/2-s/2,bd.y+bd.h/2+s/2))
    }
  }
  const plan=planWall({len:20,bays:6,rise,floors:5,flat:true,top:17,rects,seed:1,tags:[],places:[{u:5,kind:'apteek'}]},ratio)
  const ph=plan.find(p=>p.kind==='apteek')
  assert.ok(ph&&ph.text==='APTEEK'&&(ph.blade||ph.flat),'the mapped pharmacy: its word and its cross')
})

test('B1280 stickers sit on the glass of the shop window, and only shops with sales get a sale',()=>{
  const g=glassOf(1,3.3,rise)
  assert.ok(g.y0>.3&&g.y1>2.5&&g.u1-g.u0>2.5)
  let saw=new Set()
  for(let s=0;s<200;s++){
    const r=j=>((s*7919+j*104729)%1000)/1000
    for(const kind of ['riided','apteek']){
      for(const q of stickersOf(kind,g,r)){
        saw.add(q.cell)
        assert.ok(q.u-q.w/2>=g.u0&&q.u+q.w/2<=g.u1&&q.y-q.h/2>=g.y0&&q.y+q.h/2<=g.y1,'on the glass: '+q.cell)
        if(q.cell==='-50%'||q.cell==='-30%')assert.equal(kind,'riided')
        if(q.cell==='AVATUD')assert.equal(q.mode,1);if(q.cell==='SULETUD')assert.equal(q.mode,2)
      }
    }
  }
  for(const c of ['AVATUD','SULETUD','#card','#disc','-50%',hoursText('apteek')])assert.ok(saw.has(c),c)
  assert.deepEqual(stickersOf('toit',{u0:0,u1:.8,y0:.4,y1:2.8},()=>0),[],'no room')
})

test('B1280 the fade: stickers go first, the fascia letters before the kits flatten, all scaled with the quality range',()=>{
  assert.equal(shownAt('sticker',5),1);assert.equal(shownAt('sticker',25),0)
  assert.equal(shownAt('fascia',40),1);assert.equal(shownAt('fascia',90),0)
  assert.ok(SIGN.fade.sticker[1]<SIGN.fade.blade[1]&&SIGN.fade.blade[1]<SIGN.fade.fascia[1]&&SIGN.fade.fascia[1]<RANGES[0]*.78)
  assert.ok(SIGN.fade.roof[1]<RANGES[0],'the roof letters before the boards themselves go')
  assert.ok(shownAt('fascia',60,.6)<shownAt('fascia',60,1),'a slower card fades them nearer')
})

test('B1280 a service building: big letters of its kind on the roof edge, over its coping',()=>{
  const b=roofBoard(18,4.2,ratio('TOIDUKAUBAD'))
  assert.ok(b.y>4.2+.07&&b.w<=18*.8&&b.w<=SIGN.roof.most)
  assert.equal(roofBoard(2.5,4,ratio('TOIDUKAUBAD')),null)
  const one=planWall({len:18,bays:5,rise:4.2,floors:1,flat:true,top:4.41,rects:[],seed:2,tags:['lasnamae'],roof:true},ratio)
  assert.equal(one.length,1);assert.ok(one[0].roof&&Object.values(signWords).includes(one[0].text))
  // A pitched single storey: boards on the awning, no blades.
  const low=planWall({len:18,bays:5,rise:4.2,floors:1,flat:false,top:4.2,rects:[],seed:2,tags:[]},ratio)
  assert.ok(low.length&&low.every(p=>p.board.awning&&!p.blade))
  // Two storeys in a housing estate: some get the roof word too.
  let roofs=0
  for(let s=0;s<100;s++)roofs+=planWall({len:20,bays:6,rise,floors:2,flat:true,top:7,rects:keepClear(20,{storeys:storeys(0,2)}),seed:s,tags:['lasnamae'],roof:true},ratio).filter(p=>p.roof).length
  assert.ok(roofs>30&&roofs<90,roofs)
})

test('B1280 planWall is the same every time and the shops of a wall do not overlap',()=>{
  const rects=keepClear(24,{storeys:storeys(1,5,7),style:1}),w={len:24,bays:7,rise,floors:5,flat:true,top:17,rects,seed:42,tags:['kesklinn']}
  const a=planWall(w,ratio),b=planWall(w,ratio)
  assert.deepEqual(a,b)
  const boards=a.map(p=>p.board).sort((p,q)=>p.u-q.u)
  for(let i=1;i<boards.length;i++)assert.ok(boards[i].u-boards[i].w/2>=boards[i-1].u+boards[i-1].w/2-1e-6)
})

test('B1280 street plates: the address plate shows its street, the corner plate goes to the end by another street',()=>{
  const plate={x:10,z:-.09,y:2.18,nx:0,nz:-1,text:'12',w:1.03,h:.68}
  const a=addressPlate(plate,'Telliskivi')
  assert.equal(a.street,'Telliskivi');assert.equal(a.text,'12');assert.ok(a.w>=plate.w&&a.w<=1.9)
  assert.equal(addressPlate(null,'x'),null)
  const line=[[0,0],[20,0],[20,10],[0,10],[0,0]]
  const names=[[30,-8,'Telliskivi',0],[22,-6,'Kopli',0],[-40,-6,'Kopli',0]]
  const c=cornerPlate(line,plate,'Telliskivi',names,1)
  assert.ok(c&&c.corner&&c.text==='Telliskivi'&&c.end===1,'at the end by Kopli')
  assert.ok(c.x>20-PLATE.corner.gap-c.w-1e-6&&c.x<20,'on the wall by its corner')
  assert.equal(c.y,1+PLATE.corner.y);assert.equal(c.w,plateWidth(10))
  assert.equal(cornerPlate(line,plate,'Telliskivi',[[30,-8,'Telliskivi',0]],1),null,'no other street near')
  assert.equal(cornerPlate(line,{...plate,x:50},'Telliskivi',names,1),null,'not on this house')
  assert.equal(cornerPlate(line,plate,'Telliskivi',names,1,4).y,5,'a shop\'s in its fascia band')
})

test('B1280 the shared atlas: every text and picture a sign shows has its place, none overlap, the size is bounded',()=>{
  const {texts,cells}=atlasTexts(),L=atlasLayout()
  assert.ok(L.width===ATLAS.w&&L.height<=2048,'one 2048 px wide 8-bit atlas, '+L.height+' high')
  for(const t of [...texts,...cells])assert.ok(L.at.has(t),t)
  for(const k of KINDS){assert.ok(L.at.has(signWords[k]));for(const n of signNames[k])assert.ok(L.at.has(n));assert.ok(L.at.has(hoursText(k)))}
  const boxes=[...L.at.values()]
  for(let i=0;i<boxes.length;i++){
    const p=boxes[i];assert.ok(p.x>=0&&p.y>=0&&p.x+p.w<=L.width&&p.y+p.h<=L.height)
    for(let j=i+1;j<boxes.length;j++){const q=boxes[j];assert.ok(p.x+p.w<=q.x||q.x+q.w<=p.x||p.y+p.h<=q.y||q.y+q.h<=p.y)}
  }
})

test('B1280 facades.js: a shop house gets its boards as kit boxes, low (they give way to kept spots), clear of its windows',()=>{
  const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  const boxes=[],list=[]
  const k={places:[],wall:[],count:0,house(){},frame(){return true},
    slab(x,y,z,n,w,h,d,colour,opts={}){boxes.push({x,y,z,w,h,d,colour,opts});return true},
    solid(c,X,Y,Z,w,h,d,colour,opts={}){boxes.push({x:c[0],y:c[1],z:c[2],w,h,d,colour,opts});return true},
    signs:{ratio,quad(...a){list.push(a)},list:[]}}
  const f=facades(k);f.streets(()=>2)
  let shops=0
  for(let i=0;i<40;i++){const x=i*40;f.add([[x,0],[x+20,0],[x+20,12],[x,12],[x,0]],0,10+i%4*3,[x+10,6,'Narva mnt','5','retail',''])
    if(f.last.shop)shops++}
  assert.ok(shops===40&&k.signs.list.length>=40,'signs on the shop houses: '+k.signs.list.length)
  const paints=new Set(Object.values(PALETTES).flat().map(p=>p[0]))
  const ours=boxes.filter(b=>paints.has(b.colour)&&b.opts.low&&(b.d===SIGN.board.depth||b.d===AWNING.board.depth))
  assert.ok(ours.length>=k.signs.list.length*.9)
  assert.ok(list.some(q=>q[4]==='AVATUD')&&list.some(q=>q[4]==='SULETUD'),'the stickers as quads')
  // Not a house that is no shop.
  const before=k.signs.list.length
  f.add([[0,100],[20,100],[20,112],[0,112],[0,100]],0,12,[10,106,'Kopli','3','apartments',''])
  assert.equal(k.signs.list.length,before)
})

test('B1280 wired in: city.js finishes the tile\'s sign mesh with its kits, night.js runs the stickers\' clock',async()=>{
  const {readFileSync}=await import('node:fs'),read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const city=read('city.js')
  assert.match(city,/parts\.signs=signQuads\(\)/);assert.match(city,/t\.kits\.signs\.finish\(t\.g,t\.keep\)/)
  assert.match(city,/addressPlate\(plate,address\[2\]\)/);assert.match(city,/cornerPlate\(/)
  assert.match(read('night.js'),/signClock\(G\.minutes/)
  assert.match(read('facades.js'),/shopSigns\(kits,/)
  assert.match(read('addresses.js'),/street\|\|corner/)
})
