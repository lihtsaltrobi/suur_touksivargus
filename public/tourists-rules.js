// B1470: tourist groups on Raekoja plats. Three groups, German, Chinese and American, each behind a guide with a
// flag, walk a loop round the square and stop at the sights. The same clock moves them for everyone. Near by
// their talk is heard in the rhythm and melody of their language, but no word can be made out (babble.js).

// The loop, clockwise from the north-west, measured from the game's walls round the square: clear of the
// houses, of the town hall and of the Christmas market's ring of stalls (market-rules.js, r 10 about 623.5, 126.6).
// A named point is a stop where the guide talks.
export const loop=[
  {x:594,z:101,stop:'Kaupmeeste majad'},{x:624,z:98},{x:650,z:100,stop:'Raeapteek'},{x:654,z:122},
  {x:642,z:138,stop:'Raekoda'},{x:624,z:142.5},{x:603,z:140.5,stop:'Vana Toomas'},{x:587,z:122}
]
export const speed=.6,stay=40,around=160
// The corners are rounded off (three rounds of cutting each corner a quarter of the way in), so that people
// walking two abreast round a corner keep their distance.
function round(points,times){
  let list=points
  for(let n=0;n<times;n++)list=list.flatMap((a,i)=>{const b=list[(i+1)%list.length];return [{x:a.x*.75+b.x*.25,z:a.z*.75+b.z*.25},{x:a.x*.25+b.x*.75,z:a.z*.25+b.z*.75}]})
  return list
}
const path=round(loop,3)
const legs=path.map((a,i)=>{const b=path[(i+1)%path.length],len=Math.hypot(b.x-a.x,b.z-a.z);return {a,b,len,dx:(b.x-a.x)/len,dz:(b.z-a.z)/len}})
let sum=0
for(const leg of legs){leg.from=sum;sum+=leg.len}
export const length=sum
// The stops, at the point of the rounded loop nearest to each.
export const stops=loop.filter(q=>q.stop).map(q=>{
  const leg=legs.reduce((best,l)=>Math.hypot(l.a.x-q.x,l.a.z-q.z)<Math.hypot(best.a.x-q.x,best.a.z-q.z)?l:best)
  return {name:q.stop,s:leg.from}
}).sort((a,b)=>a.s-b.s)
export const cycle=length/speed+stops.length*stay

// The point s metres round the loop and its direction of travel.
export function along(s){
  s=((s%length)+length)%length
  const leg=legs.find(q=>s<q.from+q.len)||legs.at(-1),d=s-leg.from
  return {x:leg.a.x+leg.dx*d,z:leg.a.z+leg.dz*d,dx:leg.dx,dz:leg.dz}
}

export const groups=[
  {lang:'de',flag:0xf2c230,size:8,seed:11},
  {lang:'zh',flag:0xd9302c,size:9,seed:23},
  {lang:'en',flag:0x2f6fd8,size:7,seed:37}
]
// Where group i is at time t (seconds): s round the loop, the stop it stands at, and walk from 1 (walking)
// to 0 (gathered round the guide). The groups are a third of the cycle apart, so they never meet.
export function groupAt(i,t){
  let u=((t+i*cycle/groups.length)%cycle+cycle)%cycle
  for(const [k,stop] of stops.entries()){
    const here=along(stop.s-.01)
    // Gathered after three seconds, and back in line three seconds before walking on.
    if(u<stay)return {s:stop.s,stop:stop.name,walk:1-Math.max(0,Math.min(1,u/3,(stay-u)/3)),dx:here.dx,dz:here.dz}
    u-=stay
    const next=stops[(k+1)%stops.length],gap=((next.s-stop.s)%length+length)%length||length,walked=u*speed
    if(walked<gap){const q=along(stop.s+walked);return {s:stop.s+walked,stop:'',walk:1,dx:q.dx,dz:q.dz}}
    u-=gap/speed
  }
  return {s:stops[0].s,stop:stops[0].name,walk:0,dx:0,dz:-1}
}
// A member k (0 is the guide) of group i at time t: x, z and the direction faced (dx, dz).
// Walking they follow the guide along the loop two abreast; at a stop they stand in a fan behind the
// guide, who turns round to face them.
export function memberAt(i,k,t){
  const g=groupAt(i,t),lead=along(g.s)
  const sway=k?Math.sin(t*.37+k*1.9)*.12:0
  if(k===0){
    const turn=g.walk<.5?-1:1
    return {x:lead.x,z:lead.z,dx:g.dx*turn,dz:g.dz*turn,walk:g.walk}
  }
  const row=Math.ceil(k/2),side=k%2?1:-1,back=.8+row*1.05
  const p=along(g.s-back),wx=p.x-p.dz*side*.55,wz=p.z+p.dx*side*.55
  // Gathered, the rows close up and spread out into a fan behind the guide. Each keeps its side and its
  // row, so nobody's way crosses another's while they gather.
  const deep=1.7+(row-1)*.75,wide=side*(.75+(row-1)*.55)
  const ax=lead.x-g.dx*deep-g.dz*wide+sway,az=lead.z-g.dz*deep+g.dx*wide
  const w=g.walk,x=ax+(wx-ax)*w,z=az+(wz-az)*w
  // Walking: along the way; standing: towards the guide.
  const fx=w>.5?p.dx:lead.x-x,fz=w>.5?p.dz:lead.z-z,f=Math.hypot(fx,fz)||1
  return {x,z,dx:fx/f,dz:fz/f,walk:w}
}

// ---- The talk. A seeded random generator, so that a test can repeat a phrase.
export function random(seed){
  let a=seed>>>0
  return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
const pick=(rnd,list)=>list[Math.floor(rnd()*list.length)]
const weighted=(rnd,table)=>{let r=rnd()*Object.values(table).reduce((a,b)=>a+b,0);for(const [k,w] of Object.entries(table))if((r-=w)<0)return k;return ''}
// Each language: its vowels as the first two formants (Hz), how often a syllable opens with which sound,
// and its rhythm. s, sh and ch are hissed (high, middle and low noise), p a stop, n a nasal, r the American r.
export const tongues={
  // German: stress-timed, long stressed and short unstressed syllables, many hissed and stopped sounds,
  // rounded front vowels (ü, ö), a level tune that falls at the end.
  de:{vowels:[[730,1090],[530,1840],[270,2290],[300,870],[400,800],[250,1750],[370,1500],[460,1650]],
    onsets:{s:.1,sh:.16,ch:.12,p:.22,n:.16,'':.24},stress:[.22,.26],weak:[.09,.12],syllables:[5,11]},
  // Mandarin: syllable-timed, even lengths, every syllable with one of the four tones, open syllables.
  zh:{vowels:[[750,1200],[450,1900],[280,2250],[300,800],[450,850],[350,1300],[500,1500]],
    onsets:{sh:.24,s:.1,ch:.06,p:.18,n:.18,'':.24},stress:[.19,.23],weak:[.17,.2],syllables:[4,10]},
  // American English: stress-timed with reduced vowels, gliding vowels, the r, a wide tune that often rises.
  en:{vowels:[[660,1700],[640,1190],[300,2200],[570,840],[500,1400],[400,1100],[700,1250]],
    onsets:{s:.18,sh:.05,ch:0,p:.2,n:.16,r:.14,'':.27},stress:[.2,.3],weak:[.07,.1],syllables:[4,12]},
  // B1334, for the talk on the pavements. Estonian: words of two or three syllables stressed on the first, some
  // stressed syllables overlong, nine clear vowels (õ, ä, ö, ü too), few hissed sounds, a flat tune falling at the end.
  et:{vowels:[[700,1250],[480,1850],[290,2250],[450,850],[320,750],[460,1400],[650,1650],[450,1550],[290,1700]],
    onsets:{s:.16,sh:.02,ch:0,p:.24,n:.18,r:.12,'':.28},stress:[.2,.28],weak:[.1,.14],syllables:[5,12],words:[2,3]},
  // Russian: free stress with a rise and fall on it, the vowels around it reduced, many hissed sounds (sh, ch),
  // a tune that drops at the end of a statement.
  ru:{vowels:[[700,1300],[500,1900],[300,2300],[500,850],[330,800],[320,1500]],
    onsets:{s:.15,sh:.11,ch:.08,p:.2,n:.14,r:.1,'':.22},stress:[.22,.3],weak:[.07,.1],syllables:[5,13],words:[1,4]},
  // B1519, for the pairs over from Valka. Latvian: stressed on the first syllable like Estonian, long and short
  // a, e, i, u and the open e, more hissed sounds (š, ž, č) than Estonian, a tune that falls at the end.
  lv:{vowels:[[720,1250],[480,1850],[600,1750],[290,2250],[320,750],[450,850]],
    onsets:{s:.15,sh:.08,ch:.05,p:.22,n:.17,r:.11,'':.22},stress:[.2,.28],weak:[.1,.13],syllables:[5,12],words:[2,3]},
  // B1594, for the Finnish tourists in Pärnu. Finnish: stressed on the first syllable, long words, the eight vowels with
  // y, ä and ö, long vowels and doubled consonants (an overlong stressed syllable now and then), hardly a hiss but s,
  // many open syllables, a flat tune that sinks at the end.
  fi:{vowels:[[730,1250],[480,1850],[290,2250],[450,850],[320,750],[280,1800],[680,1650],[460,1500]],
    onsets:{s:.12,sh:0,ch:0,p:.26,n:.2,r:.1,'':.32},stress:[.2,.29],weak:[.1,.14],syllables:[6,13],words:[2,4]}
}
// Mandarin tones as pitch over the syllable, high level, rising, dipping and falling.
export const tones=[[1.25,1.25,1.25],[.95,1.1,1.3],[.92,.72,1],[1.35,1.05,.78]]
// One phrase of a voice whose plain pitch is f0: syllables {at, d, f0:[start, middle, end], v:[F1,F2],
// v2 (the vowel glided to), c (the opening sound), level}, and its total length in seconds.
export function phrase(lang,rnd,f0){
  const T=tongues[lang],n=T.syllables[0]+Math.floor(rnd()*(T.syllables[1]-T.syllables[0]+1)),list=[]
  const rise=(lang==='en'||lang==='ru')&&rnd()<(lang==='ru'?.25:.35)
  let at=0,word=0,stressAt=0
  for(let k=0;k<n;k++){
    // B1334: Estonian and Russian go by words: Estonian (and Latvian, B1519, and Finnish, B1594) stresses the first syllable, Russian any one of them.
    if(T.words&&!word){word=T.words[0]+Math.floor(rnd()*(T.words[1]-T.words[0]+1));stressAt=lang==='et'||lang==='lv'||lang==='fi'?word:word-Math.floor(rnd()*word)}
    const strong=lang==='zh'?true:lang==='de'?k%2===0:T.words?word--===stressAt:rnd()<.42,last=k===n-1
    const [lo,hi]=strong?T.stress:T.weak,d=lo+rnd()*(hi-lo)+(last?.06:0)+((lang==='et'||lang==='fi')&&strong&&rnd()<.25?.08:0)
    let v=pick(rnd,T.vowels),v2=v,contour
    if(lang==='zh')contour=pick(rnd,tones)
    else if(lang==='et')contour=last?[1,.86,.72]:strong?[1.1,1.07,1]:[.97,.96,.95]
    else if(lang==='lv')contour=last?[1.02,.88,.74]:strong?[1.12,1.04,.98]:[.98,.97,.96]
    else if(lang==='fi')contour=last?[1,.84,.7]:strong?[1.1,1.04,.97]:[.97,.96,.95]
    else if(lang==='ru'){
      contour=last?(rise?[1,1.12,1.4]:[1.08,.86,.7]):strong?[1,1.24,1.02]:[.96,.95,.94]
      if(!strong&&rnd()<.6)v=[500,1450] // the reduced vowel
    }
    else if(lang==='de')contour=last?[1,.9,.76]:strong?[1.12,1.14,1.05]:[1,.99,.97]
    else{
      contour=last?(rise?[1,1.15,1.42]:[1.2,1,.78]):strong?pick(rnd,[[1.1,1.32,1.2],[1.3,1.15,.98]]):[1,.98,.96]
      if(!strong)v=[500,1450] // the reduced vowel
      else if(rnd()<.45)v2=pick(rnd,T.vowels) // a gliding vowel
    }
    const c=weighted(rnd,T.onsets)
    list.push({at,d,f0:contour.map(q=>q*f0),v,v2,c,level:strong?1:.72})
    at+=d+(lang==='zh'?.015:.005)
  }
  return {syllables:list,length:at}
}
// A guide talks most at a stop, the tourists among themselves while walking.
export const turn=(guide,walking)=>guide?(walking?.18:.75):(walking?.42:.14)

// ---- Hearing it. Loud close by, gone at `far` metres; the far ones are muffled too.
export const near=2,far=70
export const loudness=m=>m>=far?0:Math.min(1,1/(1+Math.max(0,m-near)/6))*Math.min(1,(far-m)/15)
export const muffle=m=>400+7000/(1+m/12)
// Left -1 to right 1 for a listener looking along (fx, fz), with some sound in both ears.
// +x is east and +z south, so the right hand of someone looking north (0,-1) points east.
export function pan(fx,fz,sx,sz){
  const f=Math.hypot(fx,fz)||1,s=Math.hypot(sx,sz)
  if(s<.01)return 0
  return Math.max(-1,Math.min(1,(-fz/f*sx+fx/f*sz)/s))*.85
}
// From behind a little quieter than from in front.
export const behind=(fx,fz,sx,sz)=>fx*sx+fz*sz<0?.8:1
