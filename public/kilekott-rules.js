// B913: "Pink, mida pole", a small story of three short parts about a bench that exists only on paper. An invented deputy mayor,
// an invented official and an invented park; no real person, office or case. Parts: 1 Leili sits on what is not there,
// 2 the official in charge of benches forgets a plastic bag, 3 the deputy mayor and the paper both want it. The choice at the
// end stays with the player and shows in the street by the bench's place: a bench, a hole in the road, or a sign. The server
// (server/kilekott.mjs) judges the places and the order and keeps it; members of the gang near by come along through the
// first two parts, but everybody makes their own choice. Pure rules for both sides and the tests.
export const S={reach:4,slack:2.5,crew:40,far:160,keep:40}
export const steps=['leili','bag','give']
export const choices=['paper','keep','back']
export const people={
  leili:{name:'Leili',role:'ootab pinki'},
  tempel:{name:'Urmo Tempel',role:'pingispetsialist'},
  pidulint:{name:'Velmar Pidulint',role:'abilinnapea, avamised'},
  reporter:{name:'Tiiu Kajakas',role:'Tõuksi Tõde'}
}
// The park between Lembitu and Vambola in Kesklinn. a: which way they look; hole: on Vambola, by the bench's place.
export const places={
  bench:{x:1210.4,z:815,a:1.571},leili:{x:1210.7,z:817.2,a:1.571},tempel:{x:1223,z:887,a:2.16},bag:{x:1223.2,z:885.8,a:2.16},
  pidulint:{x:1163,z:755,a:-.99},reporter:{x:1164,z:756.6,a:-1.25},hole:{x:1216.9,z:822.2,a:-2.456}
}
export const placeOf=step=>places[['leili','bag','pidulint'][step]]
export const near=(q,step,slack=S.slack)=>Math.hypot(q.x-placeOf(step).x,q.z-placeOf(step).z)<=S.reach+slack
// Why q may not do `what` now, or ''. s: {step, choice}.
export function refuse(s,q,what,choice){
  const i=steps.indexOf(what)
  if(i<0||i!==s.step||s.choice)return 'order'
  if(what==='give'&&!choices.includes(choice))return 'order'
  if(q.room!=='city'||q.dead>0||q.ride||q.seat||!Number.isFinite(q.x)||!Number.isFinite(q.z)||!near(q,i))return 'far'
  return ''
}
export const title='Pink, mida pole'
export const words={
  prompt:['Räägi Leiliga','Küsi pingi kohta','Räägi kilekotist'],
  goal:['Leili · pink, mida pole','Urmo Tempel · pingispetsialist','Velmar Pidulint · abilinnapea'],
  leili:{text:'Istu ka. Pink on siin kolmandat aastat, linna paberil. Mina istun paberi järgi, aga põlved ei usu enam. Küsi pingispetsialist Tempelilt, kus ta on.',go:'Küsin järele',no:'Mul on kiire'},
  leiliNow:{1:'Kas Tempel leidis pingi üles? Ma hoian kohta.',2:'Kilekotis? Pink ei mahu kilekotti. Vaata ikka järele.',paper:'Istun. Kolm aastat harjutasin.',keep:'Nüüd on siin vähemalt silt. Sildi najale saab nõjatuda.',back:'Pinki ei ole, aga auk on väga korralik.'},
  tempelText:'„Pink on olemas, mul on tempel. Pinki kohapeal ei ole, sellel ei ole templit.” Urmo Tempel läheb lõunale. Kilekott jääb maha.',
  bag:{text:'Kotis on neli polti ja arve: pingi avamine, lint 12 meetrit, tort 40 inimesele, pink 0 tükki.',go:'Võta kott',no:'Pane tagasi'},
  give:{text:'Abilinnapea Pidulint: „See on minu kott, seal on minu lint.” Reporter Kajakas: „See on minu lugu, seal on teie tort.” Põhjas on veel tordipoe kinkekaart, €'+S.keep+'.',
    paper:'Anna ajalehele',keep:'Jäta endale',back:'Anna tagasi',no:'Mõtlen veel'},
  done:{
    paper:'Tõuksi Tõde trükkis arve ära. Tunni pärast oli pink kohal, tort oli juba söödud.',
    keep:'Kinkekaart läks rahaks, +€'+S.keep+'. Linn pani pingi kohale sildi: pink on remondis.',
    back:'Pidulint tänas ja avas samal päeval uue augu. Lindist jätkus.'
  },
  pidulintNow:{paper:'Mina olen alati olnud pinkide poolt. Üks on isegi olemas.',keep:'Kas keegi on näinud mu kinkekaarti? Küsin sõbra jaoks.',back:'Järgmisel nädalal avan augu teise poole.'},
  sign:{keep:['PINK ON REMONDIS','valmib paberil'],back:['AUK','avas abilinnapea V. Pidulint'],paper:['PINK','see siin, päriselt']},
  crew:n=>n+' võttis su loosse kaasa',
  errors:{order:'See osa on juba tehtud',far:'Mine lähemale, jala',money:'Kaardi raha ei tulnud praegu, proovi hiljem'}
}
// B2308: who says what in which of the four voices (m, w, m2, w2), for tools/voice-lines.mjs.
const by=(who,voice,...texts)=>texts.map(text=>({who,voice,text}))
export const voiced=[...by('leili','w2',words.leili.text,...Object.values(words.leiliNow)),...by('tempel','m',words.tempelText),
  ...by('pidulint','m2','„See on minu kott, seal on minu lint.”',...Object.values(words.pidulintNow)),...by('reporter','w','„See on minu lugu, seal on teie tort.”')]
