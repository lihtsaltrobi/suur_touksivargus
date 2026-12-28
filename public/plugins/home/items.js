// The furniture one can put into a home (B2068), one line an item. Pure: the server, the tests and tools/scripts read it too.
//
// key: the item's name in what players have saved. A key is never changed and never taken out: a home would lose the item.
// name: what the player reads. kind: a key of `kinds`. words: more words the search finds it by.
// w, d: the place it takes, metres across and deep; h: how high it stands and stops one who walks.
// at: 'floor' (when nothing is said), 'wall', 'ceiling' or 'top' (on a table or a shelf). flat: lies on the floor under the rest.
// top: things may stand on it, this high. piece: the model of furniture-rules.js (when nothing is said, the one named as the
// key), with scale, colours; parts: plain boxes besides or instead, [colour, x, y, z, width, height, depth].
// A new line also wants its picture: node dev/item-photos.mjs (tests/furnish.test.mjs tells when one is missing).
export const kinds={istu:'Istumiseks',laud:'Lauad',magama:'Magamistuppa',kook:'Kööki',hoid:'Kapid ja riiulid',valgus:'Valgus',ilu:'Kaunistused',tehnika:'Tehnika'}
export const catalog={
  sofa:{name:'Diivan',kind:'istu',w:2,d:1,h:.9,words:'sohva'},
  armchair:{name:'Tugitool',kind:'istu',w:1,d:1,h:.9},
  bed:{name:'Suur voodi',kind:'magama',w:1.5,d:2,h:.6,words:'voodi magama'},
  table:{name:'Laud',kind:'laud',w:1.5,d:1,h:.75,top:.75},
  cafe:{name:'Kohvikulaud',kind:'laud',w:1,d:1,h:.75,top:.75,words:'ümmargune'},
  dining:{name:'Tammepuust söögilaud',kind:'laud',w:2.5,d:1,h:.76,top:.76},
  glass:{name:'Klaasist diivanilaud',kind:'laud',w:1.5,d:.5,h:.42,top:.42},
  low:{name:'Madal jaapani laud',kind:'laud',w:1,d:1,h:.35,top:.34},
  trestle:{name:'Pukklaud',kind:'laud',w:2,d:1,h:.9,words:'töölaud'},
  side:{name:'Väike kõrvallaud',kind:'laud',w:.5,d:.5,h:.55,top:.55,words:'öökapp'},
  chair:{name:'Tool',kind:'istu',w:.5,d:.5,h:.9},
  counter:{name:'Köögikapp kraanikausiga',kind:'kook',w:1,d:.5,h:.92,words:'valamu tööpind'},
  stove:{name:'Pliit',kind:'kook',w:.5,d:.5,h:.92,words:'ahi'},
  fridge:{name:'Külmkapp',kind:'kook',w:1,d:.5,h:1.85,words:'külmik'},
  tv:{name:'Teler kapiga',kind:'tehnika',w:1.5,d:.5,h:1.1,words:'televiisor telekas'},
  lamp:{name:'Põrandalamp',kind:'valgus',w:.5,d:.5,h:1.6},
  plant:{name:'Toataim',kind:'ilu',w:.5,d:.5,h:1.1,words:'lill pott'},
  rug:{name:'Vaip',kind:'ilu',w:2,d:1.5,h:0,flat:true},
  shelf:{name:'Raamaturiiul',kind:'hoid',w:1,d:.5,h:1.85},
  desk:{name:'Kirjutuslaud',kind:'laud',w:1.5,d:.5,h:.76,words:'töölaud arvuti'},
  wardrobe:{name:'Riidekapp',kind:'hoid',w:1.5,d:.5,h:2,words:'riided garderoob'},
  picture:{name:'Maal merest',kind:'ilu',at:'wall',w:1.2,d:.06,h:.8,words:'pilt seinapilt',parts:[[0x8a5636,0,.4,0,1.2,.8,.05],[0xf4efe2,0,.4,.02,1.08,.68,.03],[0xa9d3e6,0,.5,.03,.94,.36,.02],[0x3f7f9e,0,.24,.031,.94,.2,.02],[0xf2c14a,.24,.52,.035,.14,.14,.02],[0xc9382f,-.18,.33,.036,.24,.05,.02],[0xfffaf0,-.18,.45,.036,.1,.2,.02]]},
  mirror:{name:'Peegel',kind:'ilu',at:'wall',w:.62,d:.05,h:1.35,scale:.63},
  walltv:{name:'Seinateler',kind:'tehnika',at:'wall',w:1.6,d:.08,h:.95,piece:'wallscreen',scale:[1.5,1.5,1.5],words:'televiisor telekas'},
  wallshelf:{name:'Seinariiul',kind:'hoid',at:'wall',w:1,d:.28,h:.2,top:.2,parts:[[0xb4794a,0,.18,0,1,.04,.28],[0x2b3140,-.36,.08,-.12,.04,.16,.04],[0x2b3140,.36,.08,-.12,.04,.16,.04],[0x2b3140,-.36,.14,0,.04,.04,.24],[0x2b3140,.36,.14,0,.04,.04,.24]]},
  pendant:{name:'Rippvalgusti',kind:'valgus',at:'ceiling',w:.5,d:.5,h:.82,scale:[.8,.65,.8],words:'laelamp'},
  hangplant:{name:'Amppel taimega',kind:'ilu',at:'ceiling',w:.5,d:.5,h:.9,piece:'potted',scale:1.3,words:'lill',parts:[[0xd8c39a,-.13,.6,0,.012,.6,.012],[0xd8c39a,.13,.6,0,.012,.6,.012],[0xd8c39a,0,.6,.13,.012,.6,.012],[0x8a5636,0,.89,0,.3,.02,.3]]},
  tablelamp:{name:'Laualamp',kind:'valgus',at:'top',w:.3,d:.3,h:.55,piece:'lamp',scale:[.7,.35,.7]},
  pottedplant:{name:'Potilill',kind:'ilu',at:'top',w:.3,d:.3,h:.35,piece:'potted',words:'taim'},
  books:{name:'Raamatud',kind:'ilu',at:'top',w:.3,d:.2,h:.26},
  laptop:{name:'Sülearvuti',kind:'tehnika',at:'top',w:.36,d:.32,h:.24,words:'arvuti läpakas'},
  mug:{name:'Kohvikruus',kind:'kook',at:'top',w:.12,d:.12,h:.1,words:'tass'}
}
for(const c of Object.values(catalog))c.at??='floor'
// Letters without their dots, so that "kulmkapp" finds Külmkapp.
const bare=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const text=new Map(Object.entries(catalog).map(([t,c])=>[t,bare(c.name+' '+(c.words||'')+' '+kinds[c.kind])]))
// The keys of a kind ('' is every one) that have all the words of what was typed.
export function find(kind='',typed=''){
  const words=bare(typed).split(/\s+/).filter(Boolean)
  return Object.keys(catalog).filter(t=>(!kind||catalog[t].kind===kind)&&words.every(s=>text.get(t).includes(s)))
}
// The picture's address; its key changes when the line does.
export function pictureKey(t){
  let h=5381
  const {name,kind,words,...look}=catalog[t]
  for(const c of JSON.stringify(look))h=(h*33^c.charCodeAt(0))>>>0
  return h.toString(36)
}
export const picture=t=>'/items/'+t+'.webp?'+pictureKey(t)
