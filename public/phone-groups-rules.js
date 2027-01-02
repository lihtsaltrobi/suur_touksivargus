// B2442 (rob): the phone had some thirty apps on its home screen. Now there are at most MOST tiles: apps that belong together share one, and
// their pages stand on a strip under the header. An app keeps its name, its screen and phoneApp.use(name): only the way to it is new. Pure.
// A new app needs a place here (tests/phone-groups.test.mjs). apps: [name, the word on the strip]; the first one is what the tile opens and
// gives it its colour and, without one named here (icon), its icon. More than one book: [[names], word], a strip of their own under the strip. alone: a tile without a strip.
export const MOST=12
export const groups=[
  {id:'sonumid',name:'Sõnumid',apps:[['messages','Sõnumid'],['chat','Vestlus']]},
  {id:'inimesed',name:'Inimesed',icon:'friends',apps:[['friends','Sõbrad'],['jouk','Jõuk'],['brigaad','Brigaad']]},
  {id:'too',name:'Töö',apps:[['work','Tööd'],['jobs','Tööotsad'],['firma','Firmad'],['veod','Veod'],['jasper','Jasper']]},
  {id:'pank',name:'Pank',apps:[['bankapp','Konto'],['kulud','Kulud'],['bourse','Börs'],['insure','Kindlustus'],['elaks','e-Laks']]},
  {id:'mina',name:'Mina',apps:[['mina','Mina'],['maine','Maine'],['scores','Edetabelid'],['explorer','Avastaja'],['towns','Linnad'],['plates','Numbrid'],
    [['bird','beast','fish','wreck','sight'],'Raamatud'],['otsitav','Otsitav']]},
  {id:'vara',name:'Vara',icon:'house',apps:[['autod','Sõidukid'],['uksematt','Kodud'],['codriver','Kaardilugeja']]},
  {id:'kaamera',name:'Kaamera',apps:[['camera','Kaamera'],['wall','Pildisein'],['vilks','Vilks']]},
  {id:'uudised',name:'Uudised',apps:[['news','Uudised'],['events','Sündmused'],['alerts','Hoiatused'],['election','Valimised']]},
  {id:'takso',name:'Takso',apps:[['taxi','Takso']]},
  {id:'toit',name:'Toit',apps:[['food-bolt','Bolt Food'],['food-wolt','Wolt']]},
  {id:'post',name:'Post',apps:[['post','Post']]},
  {id:'proovi',name:'Proovi',apps:[['proovi','Mida proovida'],['math','Peastarvutus'],['kohver','Kohver']]}
]
const flat=q=>Array.isArray(q[0])?q[0]:[q[0]]
export const appsOf=g=>g.apps.flatMap(flat)
export const groupOf=app=>groups.find(g=>appsOf(g).includes(app))||null
// What may be opened now: on(name) says so of an app (it is there and its tile is not hidden).
export const open=(g,on)=>appsOf(g).filter(on)
// The strip under the header for the app that is open: [{name, word, on}], and the second one where it is one of several books. None for one page alone.
export function strips(app,on){
  const g=groupOf(app);if(!g)return []
  const first=g.apps.map(q=>{const l=flat(q).filter(on);return l.length?{name:l.includes(app)?app:l[0],word:q[1],on:l.includes(app),all:l}:null}).filter(Boolean)
  const books=first.find(q=>q.on&&q.all.length>1)
  return [first.length>1?first:null,books?books.all.map(name=>({name,on:name===app,all:[name]})):null].filter(Boolean)
}
// What a tile opens: the page with something new on it, else its first.
export const landing=(g,on,marks)=>{const l=open(g,on);return l.find(n=>marks(n)>0)||l[0]||null}
// The page beside it, for LB and RB: by 1 on, by -1 back, round the end.
export function beside(app,by,on){
  const g=groupOf(app);if(!g)return app
  const l=open(g,on),i=l.indexOf(app);return i<0?app:l[(i+by+l.length)%l.length]
}
// The way to a page in words, for texts that send one there: 'Pank › Kulud'.
export function wayTo(app){const g=groupOf(app);if(!g)return '';const q=g.apps.find(q=>flat(q).includes(app));return g.apps.length>1?g.name+' › '+q[1]:g.name}
