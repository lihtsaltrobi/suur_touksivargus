// B892, B1943: fishing. Pure rules for the page, the server (server/fishing.mjs) and the tests.
// Twelve waters: Šnelli tiik (its jetty, a hole in the ice in winter), the sea off the Linnahall quay, the Emajõgi in
// Tartu and since B2105 nine more all over Estonia. What bites follows from the place, how far or deep one casts, the hour, the season and the sky; signs on the
// water show where fish are right now, the same for everybody. The server draws the fish and judges it; the page plays the
// fight. Metres, kilograms, seconds; hours of the city's clock.
import {frame} from './venues.js'
import {dice} from './shared-people-rules.js'
import {quay} from './boat-rules.js'
import {skyAt} from './favours-rules.js'
import {cityMinutes,cityEpoch} from './clock.js'
import {strength as windAt} from './wind-rules.js'
import {dateAt} from './calendar-rules.js'

// ---- The jetty on the level north shore of the pond. Its frame's +z points out over the water.
export const jetty=frame(92.3,67.2,.121),size={w:2.2,d:6.4}
// Nobody on the jetty is swimming.
export const onJetty=(x,z)=>{const q=jetty.local(x,z);return Math.abs(q.x)<size.w/2+.25&&Math.abs(q.z)<size.d/2+.25}
export const stand=jetty.world(0,2.4),float=jetty.world(.3,6.2)
// Carts half out of the water in spring: places in the pond's northern arm.
export const carts=[[84,74,.4],[101,71,2.1],[118,70,4],[73,79,1.2],[58,104,5],[57,128,.2]]

const clamp=(v,a,b)=>v<a?a:v>b?b:v,gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// ---- Where. x, z: the middle of the place to stand, out: the way over the water, half: how far to each side one may
// stand; reach: the nearest and the farthest cast; deep: the depth there, metres; snag: what a hooked fish makes for, and
// on which side of the angler (-1 left, 1 right); man: where the old angler stands, from the middle along the shore and
// out; hole: the way to the hole in the ice; deck: how high one stands over the ground. law: whose sizes and closed days
// hold there: the sea, a river that runs into it, Peipus, Võrtsjärv, the Emajõgi, any other inland water (docs/fishing.md).
const pondOut=(()=>{const a=jetty.world(0,0),b=jetty.world(0,1);return {x:b.x-a.x,z:b.z-a.z}})()
export const spots={
  tiik:{name:'Šnelli tiik',water:'tiik',law:'sise',...stand,out:pondOut,half:.95,back:2.2,reach:[3.2,10.5],deep:[.8,3.2],snag:'pilliroog',side:-1,man:[-2.5,-6.6],hole:[-.3,3.8],
    who:'Tiigi-Jaan'},
  meri:{name:'Linnahalli kai',water:'meri',law:'meri',x:quay.pier.x,z:quay.pier.z-quay.pier.l/2+.9,out:{x:0,z:-1},half:1.8,back:1.6,deck:quay.pier.top,reach:[4,20],deep:[2.5,9],snag:'kai vaiad',side:1,man:[-1.5,-3.4],
    who:'Kai-Kustas'},
  jogi:{name:'Emajõgi, Tartu',water:'jõgi',law:'ema',x:117715.2,z:114740,out:{x:1,z:0},half:4.5,back:2.2,reach:[4,17],deep:[1,4.2],snag:'pilliroog',side:-1,man:[-6.4,-1.2],
    who:'Emajõe Eevald'},
  // B2105: chosen on the measured shore: dry where one stands, water all over the cast. lon, lat in docs/fishing.md.
  peipsi:{name:'Peipsi järv, Mustvee',water:'järv',law:'peipsi',x:128612.4,z:62405.4,out:{x:0,z:-1},half:1.8,back:2.2,reach:[4,17],deep:[1.2,4.5],snag:'pilliroog',side:-1,man:[4.4,-1.2],
    who:'Mustvee Makar'},
  vorts:{name:'Võrtsjärv, Valma',water:'järv',law:'vorts',x:73476.3,z:117576.2,out:{x:0,z:1},half:1.8,back:2.2,reach:[4,17],deep:[.8,2.8],snag:'pilliroog',side:-1,man:[4.4,-1.2],
    who:'Valma Villem'},
  parnu:{name:'Pärnu jõgi, Sindi',water:'jõgi',law:'merejogi',x:-3247.4,z:114351.1,out:{x:.3826834,z:.9238795},half:1.8,back:2.2,reach:[4,16],deep:[.8,2.6],snag:'kivid',side:1,man:[-4.4,-1.2],
    who:'Vimma-Villu'},
  narva:{name:'Narva jõgi, Narva-Jõesuu',water:'jõgi',law:'merejogi',x:187594.4,z:-9519.1,out:{x:1,z:0},half:1.8,back:2.2,reach:[4,18],deep:[1.5,6],snag:'kai vaiad',side:-1,man:[4.4,-1.2],
    who:'Silmu-Sergei'},
  haapsalu:{name:'Haapsalu laht',water:'meri',law:'meri',x:-68148.9,z:54484.9,out:{x:-.3826834,z:-.9238795},half:1.8,back:2.2,reach:[4,17],deep:[.6,1.9],snag:'pilliroog',side:1,man:[-4.4,-1.2],
    who:'Viigi-Volli'},
  sorve:{name:'Sõrve säär, Saaremaa',water:'meri',law:'meri',x:-156993.6,z:168821.4,out:{x:-1,z:0},half:1.8,back:2.2,reach:[4,18],deep:[1,5],snag:'kivid',side:1,man:[-4.4,-1.2],
    who:'Sääre Sass'},
  ahja:{name:'Ahja jõgi, Taevaskoja',water:'jõgi',law:'sise',x:137929.7,z:144022.6,out:{x:-.9238795,z:-.3826834},half:1.4,back:2.2,reach:[2.6,8],deep:[.5,1.7],snag:'kivid',side:1,man:[4.2,-1.2],
    who:'Taevaskoja Toivo'},
  nikerjarv:{name:'Nikerjärv, Aegviidu',water:'järv',law:'sise',x:51097.5,z:17529.9,out:{x:.7071068,z:-.7071068},half:1.8,back:2.2,reach:[3.5,14],deep:[.9,5],snag:'pilliroog',side:-1,man:[-4.4,-1.2],
    who:'Nikri Nigul'},
  kasmu:{name:'Käsmu laht',water:'meri',law:'meri',x:66937.1,z:-19806,out:{x:1,z:0},half:1.8,back:2.2,reach:[4,19],deep:[1.2,6],snag:'kai vaiad',side:-1,man:[4.4,-1.2],
    who:'Kapten Käsmu Kaarel'},
}
export const spotIds=Object.keys(spots)
// A point of a place: u metres along the shore to the angler's right, v out over the water; and back.
export const world=(s,u,v)=>({x:s.x-s.out.z*u+s.out.x*v,z:s.z+s.out.x*u+s.out.z*v})
export const local=(s,q)=>{const x=q.x-s.x,z=q.z-s.z;return {u:-x*s.out.z+z*s.out.x,v:x*s.out.x+z*s.out.z}}
export const onSpot=(s,q,more=0)=>{const {u,v}=local(s,q);return Math.abs(u)<=s.half+more&&v<=.95+more&&v>=-s.back-more}
export const spotAt=(q,more=0)=>spotIds.find(id=>onSpot(spots[id],q,more))||null
export const icy=(id,season)=>season==='winter'&&!!spots[id]?.hole
export const holeOf=s=>world(s,...s.hole)
export const aimMost=.6 // radians to each side of straight out
// How far out of the reach a point lies, 0 near .. 1 far, and the water's depth there.
export const farness=(s,q)=>clamp((local(s,q).v-s.reach[0])/(s.reach[1]-s.reach[0]),0,1)
export const depthAt=(s,r)=>s.deep[0]+(s.deep[1]-s.deep[0])*r
// While the key is held the mark runs out and back: 0 near .. 1 far.
export const chargeTime=1.5
export const charge=t=>{const k=(Math.max(0,t)/chargeTime)%2;return k<=1?k:2-k}
export const target=(s,from,a,r)=>{ // a: to the angler's right
  const d=s.reach[0]+(s.reach[1]-s.reach[0])*r,c=Math.cos(a),n=Math.sin(a),q=local(s,from)
  return world(s,q.u+d*n,q.v+d*c)
}

// ---- What lives there. in: how common in each water; r: how far out (0 near .. 1 far, at the hole: how deep); at: how
// keen at dawn, by day, at dusk and by night; season: in spring, summer, autumn, winter; sky: what it likes; kg; k: the
// fish's build (Fulton: 100 g/cm³), so that the length follows from the weight; least: under so many cm it goes back;
// vigour: how hard it fights for its weight; sign: what it does to the water; bite: what it does to the float; say: the
// old angler's word. of: the case after "püüdsid". B2105: least is one number, or one for a law or a water with `else` for
// the rest; closed: [first day, last day, laws or waters], a day as month*100+day; barred: never kept, anywhere (true) or
// in those waters. What may not be kept is let go again, letGo() below; the real rules and where they stand: docs/fishing.md.
export const kinds={
  'särg':{of:'särje',in:{tiik:30,jogi:24,peipsi:20,vorts:18,parnu:14,narva:12,haapsalu:14},r:[.1,.6],at:[1.2,1,1,.3],season:[1.2,1,1,.7],sky:'sun',kg:[.05,.9],k:1.2,vigour:.7,sign:'rings',bite:'tremble',
    say:'Särg hoiab parve ja näksib pealmist vett. Kork ainult väriseb.'},
  ahven:{of:'ahvena',in:{tiik:26,meri:18,jogi:22,peipsi:22,vorts:16,parnu:10,narva:10,haapsalu:20,nikerjarv:22,kasmu:12},r:[0,.45],at:[1.3,1.1,1,.1],season:[1,1,1.2,1.6],kg:[.06,1.6],k:1.35,least:{meri:21},vigour:1,sign:'rings',bite:'dip',
    say:'Ahven passib lähedal, posti või serva ääres. Päeva ajal, öösel ta magab.'},
  linask:{of:'linaski',in:{tiik:13,nikerjarv:16,vorts:4},r:[.2,.65],at:[1.8,.4,1.7,.8],season:[.7,1.7,.8,0],sky:'dull',kg:[.3,3.4],k:1.5,least:30,vigour:1.3,sign:'bubbles',bite:'lift',
    say:'Linask tuhnib mudas, peened mullid näitavad. Suvel koidikul ja õhtul, ja ta tõstab korki, mitte ei vea.'},
  haug:{of:'haugi',in:{tiik:10,jogi:12,meri:4,peipsi:5,vorts:8,parnu:6,haapsalu:10,nikerjarv:8,ahja:4},r:[0,.55],at:[1.6,1,1.4,.2],season:[1.3,.7,1.6,1.1],sky:'dull',kg:[.5,9.5],k:.75,least:50,closed:[[301,430,['meri']],[401,505,['peipsi']],[315,430,['sise','merejogi','ema','vorts']]],vigour:1.2,sign:'swirl',bite:'run',
    say:'Haug luurab roo ääres. Kui vesi korra keerdub, viska sinna, sügisel pilves ilmaga eriti.'},
  karpkala:{of:'karpkala',in:{tiik:7,nikerjarv:3},r:[.55,1],at:[1.3,.6,1.6,1.4],season:[.6,1.8,.9,0],kg:[1.2,11],k:1.75,vigour:1.5,sign:'bubbles',bite:'run',
    say:'Karpkala käib kaugel sügavas, soojal õhtul ja öösel. Mullid reas, ja siis hoia õngest kinni.'},
  latikas:{of:'latika',in:{jogi:24,peipsi:14,vorts:20,parnu:6},r:[.6,1],at:[1.5,.6,1.3,1.5],season:[1.5,1.2,.9,.3],sky:'dull',kg:[.25,4.5],k:1.15,least:{peipsi:35,ema:35},vigour:.7,sign:'bubbles',bite:'lift',
    say:'Latikas on põhjas ja kaugel. Kork kerkib ja jääb külili, siis võta.'},
  koha:{of:'koha',in:{jogi:10,meri:3,peipsi:10,vorts:12,parnu:4},r:[.5,1],at:[1,.3,1.8,2],season:[.6,1.2,1.4,.7],kg:[.4,7],k:.95,least:{vorts:51,else:46},closed:[[515,715,['meri']],[505,610,['sise','merejogi','ema','vorts','peipsi']]],vigour:1,sign:'swirl',bite:'dip',
    say:'Koha tuleb hämaras ja öösel sügavast välja. Päeval on ta pahur.'},
  'säinas':{of:'säina',in:{jogi:9,parnu:8,haapsalu:14},r:[.25,.75],at:[1.3,1,1.4,.5],season:[1.7,1,.9,.5],kg:[.3,3.2],k:1.2,least:{meri:38,merejogi:38},vigour:1.2,sign:'rings',bite:'run',
    say:'Säinas liigub kevadel voolus, mitte ääres ega päris keskel.'},
  luts:{of:'lutsu',in:{jogi:9,peipsi:6,vorts:4},r:[.45,1],at:[.6,.05,.9,2],season:[.4,.05,1.2,2.4],sky:'rain',kg:[.2,3],k:.75,least:40,closed:[[110,210,['peipsi']]],vigour:.8,sign:'bubbles',bite:'tremble',
    say:'Luts on hull: talvine öö ja vastik ilm, siis tema alles ärkab.'},
  'räim':{of:'räime',in:{meri:34,sorve:30,kasmu:24},r:[.4,1],at:[1.4,1,1.3,.7],season:[2.2,.6,1.2,.7],kg:[.02,.09],k:.75,vigour:.5,sign:'rings',bite:'tremble',
    say:'Räim tuleb kevadel parvega. Vesi kihab väikestest ringidest, sinna sisse!'},
  tuulehaug:{of:'tuulehaugi',in:{meri:13,sorve:16,kasmu:8,haapsalu:4},r:[.45,1],at:[1,1.6,1,.1],season:[2,1.1,.1,0],sky:'sun',kg:[.2,1.1],k:.17,vigour:1.9,sign:'swirl',bite:'run',
    say:'Tuulehaug tuleb koos sireliõitega, päikese ja soojaga, ja hüppab nagu hull.'},
  meriforell:{of:'meriforelli',in:{meri:7,sorve:6,kasmu:8,narva:3,parnu:2},r:[.35,.95],at:[1.8,.6,1.6,.7],season:[1.6,.3,1.5,1.4],sky:'wind',kg:[.6,7.5],k:1.1,least:50,closed:[[901,1130,['merejogi','sise']]],barred:['parnu'],vigour:1.9,sign:'swirl',bite:'run',
    say:'Meriforell armastab külma vett ja tuult. Koidikul, ja siis ta sul kätte ei jää, kui kange oled.'},
  lest:{of:'lesta',in:{meri:16,sorve:24,kasmu:8},r:[.6,1],at:[1,.9,1.2,1.4],season:[.8,1.4,1.3,.4],kg:[.08,1.1],k:1.15,least:{sorve:21,else:18},closed:[[215,515,['sorve','haapsalu']],[215,531,['meri','kasmu']]],vigour:.8,sign:'bubbles',bite:'lift',
    say:'Lest lamab kaugel põhjas ja teeb näo, et teda pole.'},
  'ümarmudil':{of:'ümarmudila',in:{meri:20,sorve:7},r:[0,.35],at:[1,1.3,1.1,.6],season:[1.1,1.4,1.1,.4],kg:[.03,.3],k:1.5,vigour:.6,sign:'bubbles',bite:'tremble',
    say:'Kai ääres on ümarmudil. Kutsumata külaline, aga pannil täitsa viisakas.'},
  // B2105: sixteen more, each where it really lives.
  'rääbis':{of:'rääbise',in:{peipsi:18},r:[.5,1],at:[1.3,.9,1.4,1],season:[.4,1.9,.9,.3],kg:[.01,.12],k:.75,least:12,closed:[[821,620,['peipsi']]],vigour:.5,sign:'rings',bite:'tremble',
    say:'Rääbis käib suvel parves ja sügavas. Suu on tal pehme, tõmba viisakalt.'},
  'peipsi tint':{of:'peipsi tindi',in:{peipsi:26},r:[.2,.8],at:[1.2,1,1.2,1.1],season:[1.8,.3,.9,2.2],kg:[.003,.016],k:.6,vigour:.4,sign:'rings',bite:'tremble',
    say:'Tint lõhnab nagu värske kurk. Talvel ja jäämineku ajal on teda järv täis.'},
  siig:{of:'siia',in:{peipsi:8,kasmu:10,narva:4},r:[.5,1],at:[1.5,.8,1.5,.8],season:[1.2,.5,1.8,1],sky:'dull',kg:[.2,2.6],k:1.05,least:{peipsi:40,sise:40,else:35},closed:[[1101,1130,['peipsi']]],vigour:1.2,sign:'rings',bite:'dip',
    say:'Siig tuleb kaldale, kui vesi jahtub. Sügisel, hämaras ja kaugelt.'},
  angerjas:{of:'angerja',in:{vorts:14,sorve:5,narva:5,jogi:3},r:[.5,1],at:[.4,.1,1.4,2.2],season:[.8,1.8,1.1,.05],kg:[.12,2.2],k:.19,least:{meri:35,peipsi:55,vorts:55,ema:55,else:50},closed:[[901,331,['meri']]],vigour:1.5,sign:'bubbles',bite:'run',
    say:'Angerjas liigub soojal ööl põhja mööda. Hoia kinni, ta oskab end sõlme keerata.'},
  vimb:{of:'vimma',in:{parnu:26,narva:14},r:[.4,.9],at:[1.3,1,1.4,.6],season:[2.2,.8,.9,.2],kg:[.15,1.6],k:1.1,least:30,closed:[[510,620,['parnu']]],vigour:1,sign:'bubbles',bite:'lift',
    say:'Vimb tõuseb kevadel jõkke, siis on ta must ja punane nagu peokuues. Hoia sööt põhjas.'},
  'lõhe':{of:'lõhe',in:{narva:7,kasmu:5,parnu:4},r:[.5,1],at:[1.7,.6,1.5,.7],season:[.8,1.3,1.8,.4],sky:'rain',kg:[1,14],k:1.05,least:60,closed:[[901,1130,['merejogi','sise']]],barred:['parnu'],vigour:1.6,sign:'swirl',bite:'run',
    say:'Lõhe tuleb merest koju, sinna, kus ta koorus. Kui ta jookseb, siis jookseb ta päriselt.'},
  silm:{of:'silmu',in:{narva:18,parnu:4},r:[.3,.8],at:[.4,.05,1.2,2.3],season:[.5,.1,2,1.2],kg:[.03,.12],k:.19,closed:[[301,630,['merejogi']]],vigour:.5,sign:'bubbles',bite:'tremble',
    say:'Silm sööta ei võta. Ta imeb end tina külge kinni ja tuleb sügisöösel lihtsalt kaasa.'},
  'jõeforell':{of:'jõeforelli',in:{ahja:26},r:[.2,.8],at:[1.7,.7,1.6,.6],season:[1.6,1,1,.5],kg:[.06,2.4],k:1.1,least:36,closed:[[915,131]],vigour:1.6,sign:'swirl',bite:'run',
    say:'Jõeforell seisab kivi taga ja näeb sind enne, kui sina teda. Tasa kaldal!'},
  koger:{of:'kogre',in:{nikerjarv:28},r:[.1,.7],at:[1.3,1,1.4,.6],season:[1.2,1.8,.7,0],kg:[.05,1.4],k:1.9,vigour:.9,sign:'bubbles',bite:'tremble',
    say:'Koger elab seal, kus teised ei taha. Talve magab mudas ja suvel näksib laisalt.'},
  'hõbekoger':{of:'hõbekogre',in:{nikerjarv:10,haapsalu:8},r:[.2,.8],at:[1.2,1.1,1.3,.5],season:[1.2,1.8,.7,0],kg:[.1,1.8],k:1.8,vigour:1,sign:'bubbles',bite:'lift',
    say:'Hõbekoger on kaugelt tulnud ja jäi. Kui üks on käes, on teine kohe järel.'},
  'roosärg':{of:'roosärje',in:{haapsalu:18,vorts:7},r:[.05,.5],at:[1,1.4,1.2,.2],season:[1,1.8,.8,.05],sky:'sun',kg:[.05,1.1],k:1.3,vigour:.8,sign:'rings',bite:'tremble',
    say:'Roosärg on särje moodi, ainult punaste uimede ja kuldse küljega. Päikesega, roo ääres.'},
  kiisk:{of:'kiisa',in:{peipsi:18,vorts:14,jogi:5},r:[.3,1],at:[1,1,1.1,.9],season:[1,.8,1.1,1.7],kg:[.008,.11],k:1.25,vigour:.4,sign:'bubbles',bite:'tremble',
    say:'Kiisk on okkaline ja limane ja sööb kõik ära. Aga supp on temast parim.'},
  turb:{of:'turva',in:{ahja:14,parnu:10},r:[.1,.7],at:[1.1,1.3,1.2,.2],season:[1.2,1.7,1,.3],sky:'sun',kg:[.15,3],k:1.25,vigour:1.1,sign:'rings',bite:'run',
    say:'Turb passib pinnal putukaid. Üks vari vee peal, ja läinud ta on.'},
  harjus:{of:'harjuse',in:{ahja:9},r:[.3,.9],at:[1.1,1.3,1.2,.1],season:[.8,1.2,1.7,.8],kg:[.08,1],k:.95,barred:true,vigour:1.3,sign:'rings',bite:'dip',
    say:'Harjusel on seljauim nagu puri. Kaitsealune, vaata, imesta ja lase minna.'},
  'tõugjas':{of:'tõugja',in:{jogi:3,vorts:3},r:[.4,1],at:[1.4,1.2,1.4,.1],season:[1.3,1.7,1,.1],kg:[.6,6],k:.95,barred:true,vigour:1.4,sign:'swirl',bite:'run',
    say:'Kui pinnal käib laks nagu aerulöök, on see tõugjas. Kaitsealune, tema läheb tagasi.'},
  'säga':{of:'säga',in:{jogi:2,vorts:2},r:[.7,1],at:[.5,.1,1.5,2.2],season:[.5,2,.6,0],kg:[3,38],k:.75,barred:true,vigour:.9,sign:'bubbles',bite:'run',
    say:'Säga on Emajõe vanim elanik ja kõige suurem suu. Kaitsealune, tervita ja lase lahti.'},
}
export const names=Object.keys(kinds)
// What somebody threw in: only from close by. Shopping carts come out when the ice melts.
export const junk={
  kummik:{of:'kummiku',in:{tiik:5,meri:4,jogi:4},pay:1},
  'tõuksi käepide':{of:'tõuksi käepideme',in:{tiik:3,meri:3,jogi:2},pay:2},
  'ostukäru':{of:'ostukäru',in:{tiik:1},pay:5,spring:7},
}
export const known=name=>Object.hasOwn(kinds,name)?kinds[name]:Object.hasOwn(junk,name)?junk[name]:null
export const signs={rings:'Väikesed ringid',bubbles:'Mullid',swirl:'Suur keeris'}

// ---- When. now: {h, season, rain, cloud, wind}: the same at one moment for every page and the server.
// day: the game's date (calendar-rules.js) as month*100+day; in a season chosen at a weather station, that season's middle.
const middle={spring:415,summer:715,autumn:1015,winter:115}
export function nowAt(ms,climate={},epoch=cityEpoch){
  const sky=skyAt(ms,climate,epoch),minutes=cityMinutes(ms,epoch)
  const d=dateAt(ms),season=climate.season||'spring'
  return {h:minutes/60%24,season,day:d.season===season?d.month*100+d.day:middle[season],rain:sky.rain,cloud:sky.cloud,wind:windAt(sky,minutes)}
}
const parts=['dawn','day','dusk','night'],yearOf=['spring','summer','autumn','winter']
export const partOf=h=>h>=4&&h<9?'dawn':h>=9&&h<17?'day':h>=17&&h<22?'dusk':'night'
const skyLikes=(f,n)=>{
  const on={sun:n.cloud<.45&&n.rain<.05,dull:n.cloud>.5||n.rain>.05,rain:n.rain>.12,wind:n.wind>.7}[f.sky]
  return f.sky?on?1.5:.8:1
}
export const keen=(f,n)=>f.at[parts.indexOf(partOf(n.h))]*f.season[yearOf.indexOf(n.season)]*skyLikes(f,n)
export function reachFit(f,r){const d=r<f.r[0]?f.r[0]-r:r>f.r[1]?r-f.r[1]:0;return Math.max(.01,Math.exp(-((d/.15)**2)))}
// How likely each kind takes the bait r out at a place: [[name, share]], the likeliest first. sign: of the fish it fell among.
export function chances(id,r,n,sign=null){
  const list=[]
  for(const [name,f] of Object.entries(kinds))if(f.in[id]){const v=f.in[id]*keen(f,n)*reachFit(f,r)*(sign?f.sign===sign?7:.35:1);if(v>0)list.push([name,v])}
  const near=Math.max(0,1-r*1.6)*(sign?.2:1)
  for(const [name,f] of Object.entries(junk))if(f.in[id]&&near)list.push([name,(n.season==='spring'&&f.spring||f.in[id])*near])
  const all=list.reduce((s,q)=>s+q[1],0)
  return list.map(([name,v])=>[name,v/all]).sort((a,b)=>b[1]-a[1])
}

// ---- The signs on the water: two at a time, each for `stays` seconds, from the shared clock and the place alone.
// {sign, r, x, z, until (ms), key}; at the hole in the ice there is none to see, but the fish stand at a certain depth, r.
export const stays=56,among=2.4,level=.13
const hash=(id,n,k)=>(spotIds.indexOf(id)*7919+n*104729+k*31337)%2147483647
export function schools(id,ms,n){
  const s=spots[id],out=[]
  for(const k of [0,1]){
    const slot=Math.floor((ms/1000+k*stays/2)/stays),seed=hash(id,slot,k),r=.04+.94*dice(seed,1)
    let left=dice(seed,2)
    const by=chances(id,r,n).filter(([name])=>kinds[name]),sum=by.reduce((t,q)=>t+q[1],0),name=by.find(q=>(left-=q[1]/sum)<0)?.[0]||by[0]?.[0]
    if(!name)continue
    const a=(dice(seed,3)-.5)*.85
    out.push({...target(s,s,a,r),r,sign:kinds[name].sign,key:id+slot+'/'+k,until:((slot+1)*stays-k*stays/2)*1000})
  }
  return out
}
export const schoolAt=(id,q,ms,n)=>schools(id,ms,n).find(s=>gap(s,q)<=among)||null
export const schoolDeep=(id,r,ms,n)=>schools(id,ms,n).find(s=>Math.abs(s.r-r)<=level)||null

// ---- The catch.
export const lengthOf=(name,kg)=>Math.round(Math.cbrt(kg*1e5/kinds[name].k)*2)/2
// The least length of a kind at a place, 0 where there is none; without a place, what holds in most waters.
export const leastAt=(name,id)=>{const l=kinds[name]?.least;return !l?0:typeof l==='number'?l:l[id]??l[spots[id]?.law]??l.else??0}
export const under=(name,cm,id)=>cm<leastAt(name,id)
// B2105: the closed days [first, last] of a kind at a place that hold on `day`, or null.
const within=(day,[a,b])=>a<=b?day>=a&&day<=b:day>=a||day<=b
const holds=(list,id)=>!list||list.includes(id)||list.includes(spots[id]?.law)
export const closedAt=(name,id)=>kinds[name]?.closed?.find(c=>holds(c[2],id))||null
export const shut=(name,id,n)=>{const c=n&&closedAt(name,id);return c&&within(n.day??middle[n.season]??0,c)?c:null}
export const barredAt=(name,id)=>{const b=kinds[name]?.barred;return b===true||!!b?.includes(id)}
// Why a fish must go back: 'barred', 'closed', 'under' or null.
export const letGo=(name,cm,id,n)=>barredAt(name,id)?'barred':shut(name,id,n)?'closed':under(name,cm,id)?'under':null
const genitive=['jaanuari','veebruari','märtsi','aprilli','mai','juuni','juuli','augusti','septembri','oktoobri','novembri','detsembri']
const day=d=>d%100+'. '+genitive[Math.floor(d/100)-1]
export const daysOf=([a,b])=>day(a)+'st '+day(b)+'ni'
// The one line the game says then. A barred kind of one river only is no protected species.
export const whyBack=(why,name,id)=>why==='barred'?kinds[name].barred===true?'Kaitsealune liik, läheb tagasi':'Siin on '+kinds[name].of+' püük keelatud':
  why==='closed'?'Püügikeeld '+daysOf(closedAt(name,id)):why==='under'?'Alammõõt on '+leastAt(name,id)+' cm':''
export const weight=kg=>kg<1?Math.round(kg*1000)+' g':String(Math.round(kg*100)/100).replace('.',',')+' kg'
export const long=cm=>String(cm).replace('.',',')+' cm'
// Euros by size, within the cap of 'fishing' (earn-rules.js). What goes back earns nothing.
export const mostPay=8
export const payOf=(name,kg,cm,id,n)=>junk[name]?junk[name].pay:letGo(name,cm,id,n)?0:clamp(Math.round(1+kg*1.2),1,mostPay)
// What is on the hook. Small fish are common; among the fish one saw, or in its best hour, a kind runs bigger.
export function draw(id,r,n,sign,random=Math.random){
  const list=chances(id,r,n,sign);let left=random()
  const name=(list.find(q=>(left-=q[1])<0)||list[0])[0],f=kinds[name]
  if(!f)return {name,kg:0,cm:0}
  const p=(sign===f.sign?1.9:3.4)-(keen(f,n)>=1.5?.4:0),kg=Math.max(f.kg[0],Math.round((f.kg[0]+(f.kg[1]-f.kg[0])*random()**p)*1000)/1000)
  return {name,kg,cm:lengthOf(name,kg)}
}
export const possible=(id,name,kg)=>!!kinds[name]?.in[id]&&kg>=kinds[name].kg[0]&&kg<=kinds[name].kg[1]
// The bite: when (s after the cast), how long one has, and the nibbles before it, when a pull only scares it away.
export const window=1.5
export function biteOf(name,sign,random=Math.random){
  const at=(sign?1.8:5)+(sign?2.4:6.5)*random(),how=kinds[name]?.bite||'dip',n=how==='lift'?1+Math.floor(random()*2):random()<.35?1:0
  return {at,how,nibbles:Array.from({length:n},(_,i)=>Math.max(.8,at-1.1*(n-i)-.25*random()))}
}
export const manner={dip:'Kork vajub! Tõmba!',tremble:'Kork väriseb! Tõmba!',lift:'Kork kerkis külili! Tõmba!',run:'Kork läheb ära! Tõmba!'}

// ---- The fight. How strong a fish is, 0 (up it comes at once) .. 1.
export const strongFrom=.85
export const strength=(name,kg)=>{const v=kg*(kinds[name]?.vigour||0);return v<strongFrom?0:clamp(.16+.84*Math.sqrt((v-strongFrom)/11),.16,1)}
export const fight={slack:.15,tight:.86,slackFor:1.7,tightFor:.3,step:1/60,longest:150,reel:1.55,landed:1.5}
// s: {d, d0, most (as far as the line goes), side (-1..1: towards the snag is s.to), pull (0..1 the line's strain), tired 0..1, run, warn, left, slack, tight, out}
export function hook({d,power,seed,to=0,ice=false}){
  const s={d,d0:d,most:d+7,power,seed,n:0,to:ice?0:to,ice,side:0,pull:.35,tired:0,run:false,warn:false,left:0,slack:0,tight:0,t:0,out:null}
  s.left=.9;return s
}
// One step of dt. reel: the key is held; steer: -1 left .. 1 right.
export function play(s,{reel=false,steer=0},dt=fight.step){
  if(s.out)return s
  s.t+=dt;s.left-=dt
  const fresh=1-.75*s.tired,P=s.power
  if(s.left<=0){
    if(!s.run&&!s.warn){s.warn=true;s.left=.55-.2*P}
    else if(s.warn){s.warn=false;s.run=true;s.left=(.8+1.7*P*dice(s.seed,s.n*2+1))*(.45+.55*fresh)}
    else{s.run=false;s.n++;s.left=1.5+1.6*dice(s.seed,s.n*2)+.9*s.tired}
  }
  const heave=s.run?.5+.42*P*fresh:.11+.07*P,want=reel?heave+.4+.05*P:heave*(s.run?.62:.5)
  s.pull+=(want-s.pull)*Math.min(1,dt*(want>s.pull?2.6+1.6*P:3))
  if(reel)s.d-=dt*fight.reel*(s.run?.15:1-.35*P*fresh)
  else if(s.run)s.d+=dt*(.7+2.4*P)*fresh
  s.d=Math.min(s.d,s.most)
  s.tired=Math.min(1,s.tired+dt*((s.run?reel?.02:.06:reel?.045:.008)/(.35+P)))
  if(s.to){ // it makes for the snag; the rod held the other way brings it back
    s.side+=dt*(s.to*(s.run?.3+.42*P:.06+.1*P)*fresh+clamp(steer,-1,1)*.62)
    s.side=clamp(s.side,-1.05,1.05)
    if(s.side*s.to>.72)s.pull+=dt*.5
  }
  // At the end of the line it can only pull harder.
  if(s.run&&s.d>=s.most)s.pull+=dt*1.2
  s.pull=clamp(s.pull,0,1)
  s.slack=s.pull<fight.slack?s.slack+dt:Math.max(0,s.slack-dt*2)
  s.tight=s.pull>=.97?s.tight+dt:Math.max(0,s.tight-dt)
  if(s.tight>fight.tightFor)s.out='break'
  else if(s.slack>fight.slackFor)s.out='slack'
  else if(s.to&&s.side*s.to>=1)s.out='snag'
  else if(s.d<=fight.landed)s.out='land'
  else if(s.t>fight.longest)s.out='slack'
  return s
}
// The soonest a fish hooked d metres off can be out, for the server.
export const soonest=d=>Math.max(0,(d-fight.landed)/fight.reel*.9)
export const lostBy={slack:'Nöör läks lõdvaks ja ta raputas end lahti',break:'Pauk! Nöör läks katki',snag:'Ta jõudis varju: ',early:'Liiga vara · kala ujus minema',late:'Kala sõi sööda ära'}
export const back=['tule vanematega tagasi','las kasvab, me ootame','tervitused emale','ta pilgutas silma, ausõna']

// ---- The old angler's word: what is about now, where to cast, and what a sign means.
const place=r=>r<.34?'Viska ligidale.':r<.62?'Viska poolele teele.':'Viska kaugele.'
const deepIn=r=>r<.34?'Hoia sööt kohe jää all.':r<.62?'Lase sööt poolde vette.':'Lase sööt põhja.'
export function best(id,n){
  let top=null
  for(const [name,f] of Object.entries(kinds))if(f.in[id]&&!barredAt(name,id)&&!shut(name,id,n)){const r=(f.r[0]+f.r[1])/2,v=Math.sqrt(f.in[id])*keen(f,n)*(.6+Math.sqrt(f.kg[1]));if(!top||v>top.v)top={name,r,v}}
  return top
}
export function tips(id,n){
  const b=best(id,n),ice=icy(id,n.season),f=kinds[b.name]
  return [f.say,where(b.r,f.sign,ice),big(ice?'':spots[id].snag)]
}
const where=(r,sign,ice)=>ice?deepIn(r)+' Kui õngeots tukub, on nad selles sügavuses.':place(r)+' '+signs[sign]+' vee peal on tema märk.'
const from={pilliroog:'pilliroost','kai vaiad':'kai vaiadest',kivid:'kividest'}
const big=snag=>'Suur kala: kui ta jookseb, anna järele, kui väsib, keri. '+(snag?'Ja hoia ta '+from[snag]+' eemal.':'Lõdvaks ära lase.')
// Every line the old anglers have, for the recorded voices (tools/voice-lines.mjs).
export const voiced=()=>[...Object.values(kinds).map(f=>f.say),...[.2,.5,.8].flatMap(r=>[...Object.keys(signs).map(s=>where(r,s)),where(r,'',true)]),...[...Object.keys(from),''].map(big)]

// ---- One's own book: {name: {n, kg, cm, at}}.
export const gather=(book,name,kg,cm,now)=>{
  const was=book[name],first=!was,record=!was||kg>was.kg
  book[name]={n:(was?.n||0)+1,kg:record?kg:was.kg,cm:record?cm:was.cm,at:record?now:was.at}
  return {first,record}
}
